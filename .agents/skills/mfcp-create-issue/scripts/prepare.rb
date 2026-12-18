require 'yaml'
require 'json'
require 'base64'
require 'open3'
require 'optparse'
require 'fileutils'
require 'uri'

REPO = 'missionhub-oss/mfcp'.freeze
REPO_ID = 1428030862
TEMPLATES = %w[00-group.yml 01-task.yml 02-bug.yml 03-improvement.yml 04-question.yml].freeze
PROJECT_LABELS = {'Zephyr' => 'project/zephyr', 'Linux' => 'project/linux', 'Yocto Project' => 'project/yocto', 'Humanize' => 'project/humanize', 'QEMU' => 'project/qemu'}.freeze
GROUP_CATEGORIES = %w[track partner].freeze
GROUP_PARTNER_LABEL = 'group/partner'.freeze
GROUP_METADATA_KEYS = %w[title_zh short_zh short_en category host audience hardware links].freeze
GROUP_LEGACY_FIELD_IDS = %w[category title_zh short_label host].freeze
GROUP_CATEGORY_ALIASES = {
  'track' => 'track',
  'Technical track / 技术专题' => 'track',
  'partner' => 'partner',
  'Joint program / 专项合作与联合培养' => 'partner',
}.freeze

def api(path)
  output, error, status = Open3.capture3('gh', 'api', path)
  raise "GitHub read failed: #{error.strip}" unless status.success?
  JSON.parse(output)
end

def source_file(path, commit)
  result = api("repos/#{REPO}/contents/#{path}?ref=#{commit}")
  raise "Unsupported encoding: #{path}" unless result['encoding'] == 'base64'
  [Base64.decode64(result.fetch('content')).force_encoding('UTF-8'), result.fetch('sha')]
end

def validate_task_year(year, at: Time.now)
  minimum = [2026, at.getlocal('+08:00').year].max
  unless year.is_a?(String) && year.match?(/\A20\d{2}\z/) && year.to_i >= minimum
    raise "Select task year #{minimum} or later and pass --year YYYY; past years are unavailable for new tasks"
  end
end

def task_labels(defaults, answers, catalog, year)
  validate_task_year(year)
  raise "Task year #{year} is not available in the label catalog" unless catalog.include?(year)
  difficulty = /\AL([0-4]) - /.match(answers.fetch('difficulty', '').to_s)
  raise 'Confirm a difficulty from L0 to L4 before preparing a task for publication' unless difficulty
  projects = answers.fetch('project')
  raise 'Confirm at least one project' unless projects.is_a?(Array) && !projects.empty?
  labels = defaults.reject { |name| name.match?(/\A\d{4}\z/) || name.start_with?('difficulty/', 'project/') }
  labels += [year, "difficulty/level#{difficulty[1]}"]
  labels += projects.map { |project| PROJECT_LABELS.fetch(project) }
  raise 'Selected labels are not available in the catalog' unless (labels - catalog).empty?
  labels.uniq
end

def validate_published_rules(year, commit)
  rules = api("repos/#{REPO}/contents/programs/#{year}/rules?ref=#{commit}")
  unless rules.is_a?(Array) && rules.any? { |entry| entry['type'] == 'file' && entry['name'].match?(/\Av\d+\.json\z/) }
    raise 'The selected year has no published rules'
  end
end

def normalize_group_category(value, source)
  raise "#{source} must be track or partner" unless value.is_a?(String)
  GROUP_CATEGORY_ALIASES.fetch(value.strip) do
    raise "#{source} must be track or partner"
  end
end

def resolve_group_category(cli_category, answers)
  cli = cli_category ? normalize_group_category(cli_category, '--category') : nil
  raw_answer = answers['category']
  answer = if raw_answer.nil? || (raw_answer.is_a?(String) && raw_answer.strip.empty?)
    nil
  else
    normalize_group_category(raw_answer, 'answers.category')
  end
  if cli && answer && cli != answer
    raise "--category (#{cli}) conflicts with answers.json category (#{answer})"
  end
  [cli || answer || 'track', !answer.nil?]
end

def normalize_group_link(item)
  if item.is_a?(Hash)
    extra = item.keys - %w[label url]
    raise "Unexpected group link keys: #{extra.join(', ')}" unless extra.empty?
    label = item['label']
    url = item['url']
  elsif item.is_a?(String)
    parts = item.split('|', 2)
    raise 'String group link must use "label | url" format' unless parts.length == 2
    label, url = parts
  else
    raise 'Group links must be {label, url} objects or "label | url" strings'
  end

  raise 'Group link label must be a non-empty single-line string' unless label.is_a?(String)
  label = label.strip
  raise 'Group link label must be a non-empty single-line string' if label.empty? || label.match?(/[\r\n]/)
  raise 'Group link label cannot contain -->' if label.include?('-->')

  raise 'Group link url must be a non-empty single-line string' unless url.is_a?(String)
  url = url.strip
  raise 'Group link url must be a non-empty single-line string' if url.empty? || url.match?(/[\r\n]/)
  raise 'Group link url cannot contain -->' if url.include?('-->')

  uri = URI.parse(url)
  unless uri.is_a?(URI::HTTP) && !uri.host.to_s.empty?
    raise "Group link url must be an http/https URL: #{url}"
  end

  {'label' => label, 'url' => url}
end

def build_group_comment(answers, group_category, explicit_answer_category)
  meta = {}
  GROUP_METADATA_KEYS.each do |key|
    case key
    when 'category'
      if group_category == 'partner'
        meta['category'] = 'partner'
      elsif explicit_answer_category
        meta['category'] = group_category
      end
    when 'links'
      next unless answers.key?('links') && !answers['links'].nil?
      raw_links = answers['links']
      raise 'Group links must be an array' unless raw_links.is_a?(Array)
      links = raw_links.map { |item| normalize_group_link(item) }
      meta['links'] = links unless links.empty?
    else
      next unless answers.key?(key) && !answers[key].nil?
      value = answers[key]
      raise "Group #{key} must be a string" unless value.is_a?(String)
      trimmed = value.strip
      next if trimmed.empty?
      raise "Group #{key} must be one line" if trimmed.match?(/[\r\n]/)
      raise "Group #{key} cannot contain -->" if trimmed.include?('-->')
      meta[key] = trimmed
    end
  end
  return nil if meta.empty?

  yaml = YAML.dump(meta, line_width: -1).sub(/\A---\s*\n/, '').rstrip
  raise 'Group metadata cannot contain -->' if yaml.include?('-->')
  "<!-- mfcp:group\n#{yaml}\n-->"
end

def group_labels(defaults, catalog, year, group_category)
  validate_task_year(year)
  raise "Task year #{year} is not available in the label catalog" unless catalog.include?(year)
  labels = defaults.reject { |name| name.match?(/\A\d{4}\z/) || name.start_with?('difficulty/', 'project/', 'group/') }
  labels << year
  labels << GROUP_PARTNER_LABEL if group_category == 'partner'
  labels.uniq
end

def verify_optional_remote_label(label, catalog)
  unless catalog.include?(label)
    warn "Warning: label '#{label}' is not yet in #{REPO} label catalog; ensure it is synced before publishing"
    return
  end
  api("repos/#{REPO}/labels/#{URI.encode_www_form_component(label)}")
rescue StandardError
  warn "Warning: label '#{label}' does not yet exist on #{REPO}; ensure maintainers create it before publishing"
end

def registered_assignee(login, commit)
  raise 'Use a GitHub username for --assignee' unless login.match?(/\A[a-z0-9](?:[a-z0-9]|-(?=[a-z0-9])){0,38}\z/i)
  user = api("users/#{login}")
  raw, = source_file("participants/#{user.fetch('login').downcase}.json", commit)
  record = JSON.parse(raw)
  unless user['type'] == 'User' && record['github_id'] == user['id'] && record['github_login'].downcase == user['login'].downcase
    raise 'Assignee registration does not match GitHub'
  end
  user.fetch('login')
end

def prepare(options)
  template = options.fetch(:template)
  raise 'Choose a supported template' unless TEMPLATES.include?(template)
  raise '--category applies to 00-group.yml only' if options[:category] && template != '00-group.yml'
  normalize_group_category(options[:category], '--category') if options[:category]
  raise 'Group issues cannot have an assignee' if template == '00-group.yml' && options[:assignee]
  validate_task_year(options[:year]) if %w[00-group.yml 01-task.yml].include?(template) && !options[:inspect]
  repo = api("repos/#{REPO}")
  raise 'Unexpected repository identity' unless repo.fetch('id') == REPO_ID
  branch = repo.fetch('default_branch')
  commit = api("repos/#{REPO}/commits/#{URI.encode_www_form_component(branch)}").fetch('sha')
  path = ".github/ISSUE_TEMPLATE/#{template}"
  raw, form_sha = source_file(path, commit)
  labels_raw, labels_sha = source_file('.github/labels.json', commit)
  catalog = JSON.parse(labels_raw).map { |label| label.fetch('name') }
  form = YAML.safe_load(raw, permitted_classes: [], permitted_symbols: [], aliases: false)
  raise 'Invalid form' unless form.is_a?(Hash) && form['body'].is_a?(Array)
  fields = form.fetch('body').reject { |field| field['type'] == 'markdown' }
  ids = fields.map { |field| field.fetch('id') }
  raise 'Duplicate field IDs' unless ids.uniq == ids
  fields.each do |field|
    raise "Unsupported field type: #{field['type']}" unless %w[input textarea dropdown].include?(field['type'])
    raise 'Unsupported rendered field; inspect the current template' if field.fetch('attributes').key?('render')
    field.fetch('attributes').fetch('label')
  end
  if options[:inspect]
    inspect_payload = {repo: REPO, commit: commit, template: form,
      available_year_labels: catalog.grep(/\A20\d{2}\z/).select { |year| year.to_i >= Time.now.getlocal('+08:00').year }.sort,
      task_metadata: template == '01-task.yml' ? 'Confirm difficulty, project and --year before publication' : nil}
    if template == '00-group.yml'
      inspect_payload[:group_metadata] = {categories: GROUP_CATEGORIES, optional_comment_keys: GROUP_METADATA_KEYS}
    end
    puts JSON.pretty_generate(inspect_payload)
    return
  end
  answers = JSON.parse(File.read(options.fetch(:answers)))
  raise 'Answers must be an object keyed by field ID' unless answers.is_a?(Hash)
  render_fields = template == '00-group.yml' ? fields.reject { |field| GROUP_LEGACY_FIELD_IDS.include?(field['id']) } : fields
  allowed_keys = render_fields.map { |field| field.fetch('id') }
  allowed_keys |= GROUP_METADATA_KEYS if template == '00-group.yml'
  unknown = answers.keys - allowed_keys
  raise "Unknown fields: #{unknown.join(', ')}" unless unknown.empty?

  if template == '00-group.yml'
    group_category, explicit_answer_category = resolve_group_category(options[:category], answers)
    group_comment = build_group_comment(answers, group_category, explicit_answer_category)
  end

  sections = render_fields.map do |field|
    id = field.fetch('id')
    attributes = field.fetch('attributes')
    value = answers[id]
    empty = value.nil? || (value.is_a?(String) && value.strip.empty?) || value == []
    raise "Missing required field: #{id}" if empty && field.fetch('validations', {})['required']
    answer = if empty
      default_value = attributes['value']
      default_value.is_a?(String) && !default_value.strip.empty? ? default_value.strip : '_No response_'
    elsif field['type'] == 'dropdown'
      choices = attributes.fetch('options')
      if attributes['multiple']
        raise "Expected an array: #{id}" unless value.is_a?(Array) && value.all? { |item| item.is_a?(String) }
        raise "Duplicate selections: #{id}" unless value.uniq == value
        raise "Invalid selection: #{id}" unless (value - choices).empty?
        value.join(', ')
      else
        raise "Invalid selection: #{id}" unless value.is_a?(String) && choices.include?(value)
        value
      end
    else
      raise "Expected text: #{id}" unless value.is_a?(String)
      raise "Input must be one line: #{id}" if field['type'] == 'input' && value.match?(/[\r\n]/)
      text = value.strip
      if template == '01-task.yml' && id == 'references' && !text.include?('missionhub-oss.github.io/website/meetings/')
        default_value = attributes['value']
        text = "#{text}\n#{default_value.strip}" if default_value.is_a?(String) && !default_value.strip.empty?
      end
      text
    end
    "### #{attributes.fetch('label')}\n\n#{answer}"
  end
  title = options.fetch(:title).strip
  prefix = form.fetch('title')
  title = prefix + title unless title.start_with?(prefix)
  raise 'Provide a specific single-line title' if title.delete_prefix(prefix).strip.empty? || title.match?(/[\r\n]/)
  raise 'Title exceeds 256 characters' if title.length > 256
  labels = form.fetch('labels')
  raise 'Expected a label array' unless labels.is_a?(Array)
  raise 'Template uses labels outside the catalog' unless (labels - catalog).empty?
  if template == '01-task.yml'
    labels = task_labels(labels, answers, catalog, options[:year])
    validate_published_rules(options.fetch(:year), commit)
  elsif template == '00-group.yml'
    labels = group_labels(labels, catalog, options[:year], group_category)
    validate_published_rules(options.fetch(:year), commit)
  elsif options[:year]
    raise '--year applies to practice tasks and groups only'
  end
  labels.each do |label|
    if template == '00-group.yml' && label == GROUP_PARTNER_LABEL
      verify_optional_remote_label(label, catalog)
    else
      api("repos/#{REPO}/labels/#{URI.encode_www_form_component(label)}")
    end
  end
  body_parts = group_comment ? [group_comment, *sections] : sections
  body = body_parts.join("\n\n") + "\n"
  raise 'Body exceeds GitHub limit' if body.length > 65_536
  payload = {title: title, body: body, labels: labels}
  issue_type = case template
               when '00-group.yml' then 'Group'
               when '01-task.yml' then 'Task'
               else form['type']
               end
  payload[:type] = issue_type if issue_type
  payload[:assignees] = [registered_assignee(options[:assignee], commit)] if options[:assignee]
  output = File.expand_path(options.fetch(:output))
  raise 'Output directory already exists; choose a new directory' if File.exist?(output)
  FileUtils.mkdir_p(output)
  File.write(File.join(output, 'body.md'), body)
  File.write(File.join(output, 'issue.json'), JSON.pretty_generate(payload) + "\n")
  source_meta = {repo: REPO, branch: branch, commit: commit, template: path, template_sha: form_sha,
    labels_sha: labels_sha, selected_labels: labels, selected_year: options[:year], issue_type: payload[:type]}
  source_meta[:group_category] = group_category if template == '00-group.yml'
  File.write(File.join(output, 'source.json'), JSON.pretty_generate(source_meta) + "\n")
  puts "Validated draft: #{output}"
end

if $PROGRAM_NAME == __FILE__
  options = {}
  parser = OptionParser.new do |p|
    p.banner = 'Usage: ruby prepare.rb --template FILE --inspect | --answers FILE --title TEXT [--year YYYY] [--category track|partner] --output DIR'
    p.on('--template FILE') { |v| options[:template] = v }
    p.on('--inspect') { options[:inspect] = true }
    p.on('--answers FILE') { |v| options[:answers] = v }
    p.on('--title TEXT') { |v| options[:title] = v }
    p.on('--year YYYY') { |v| options[:year] = v }
    p.on('--category CATEGORY') { |v| options[:category] = v }
    p.on('--assignee USER') do |v|
      raise 'Choose exactly one assignee' if options.key?(:assignee)
      options[:assignee] = v
    end
    p.on('--output DIR') { |v| options[:output] = v }
  end
  begin
    parser.parse!
    raise 'Unexpected positional arguments' unless ARGV.empty?
    prepare(options)
  rescue StandardError => e
    warn e.message
    exit 1
  end
end

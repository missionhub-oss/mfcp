<template>
  <!-- Hero panel: identity, level and XP, five metrics, ghfind card and owner actions -->
  <Panel class="dossier-hero">
    <PanelHeader variant="band" :level="2">
      <span class="dossier-hero__brand">
        <span class="dossier-hero__sigil" aria-hidden="true"></span>
        MFCP <span class="dossier-hero__slash">//</span> {{ text.file }}
      </span>
      <template #extra>
        <span class="dossier-hero__serial">ID {{ person?.id ?? user?.id ?? '—' }}</span>
      </template>
    </PanelHeader>

    <div class="dossier-hero__grid">
      <div class="dossier-hero__main">
        <section class="dossier-hero__identity" :aria-label="text.identity">
          <Avatar
            class="dossier-hero__avatar"
            size="xl"
            :name="displayName"
            :src="avatarUrl"
            :alt="displayName"
          />
          <div class="dossier-hero__copy">
            <p class="dossier-hero__kicker">{{ person ? text.registered : text.public }}</p>
            <div class="dossier-hero__name-row">
              <h2 class="dossier-hero__name">{{ displayName }}</h2>
              <span class="dossier-hero__handle">@{{ login }}</span>
            </div>
            <div class="dossier-hero__tags">
              <Tag :variant="person ? 'accent' : 'outline'" size="sm">
                {{ person ? t('account.registered') : t('account.unregistered') }}
              </Tag>
              <Tag v-if="person" variant="inverse" size="sm" numeric>
                L{{ person.level }} · {{ t(`level.${person.level}`) }}
              </Tag>
              <Tag v-for="role in person?.roles ?? []" :key="role" variant="muted" size="sm">
                {{ t(`account.role.${role}`) }}
              </Tag>
            </div>
            <p v-if="bio" class="dossier-hero__bio">{{ bio }}</p>
            <div class="dossier-hero__meta">
              <a v-if="githubProfileUrl" class="dossier-hero__link" :href="githubProfileUrl" target="_blank" rel="noopener noreferrer">
                GitHub <span aria-hidden="true">↗</span>
              </a>
              <span v-if="person?.joinedAt">{{ t('account.joined') }} · {{ formatDate(person.joinedAt) }}</span>
              <span v-if="githubId">GITHUB ID · {{ githubId }}</span>
            </div>
          </div>
        </section>

        <section v-if="person && levelBar" class="dossier-hero__level" :aria-label="t('account.levelTrack')">
          <div class="dossier-hero__level-head">
            <ProgressRing :value="levelBar.progressPct" :max="100" :size="88">
              <span class="dossier-hero__ring-value">L{{ person.level }}</span>
            </ProgressRing>
            <div class="dossier-hero__level-copy">
              <p class="dossier-hero__kicker">{{ t('account.levelTrack') }}</p>
              <p class="dossier-hero__level-name">L{{ person.level }} · {{ t(`level.${person.level}`) }}</p>
              <p class="dossier-hero__level-note">{{ levelBar.rightNote }}</p>
              <Progress class="dossier-hero__level-track" :value="levelBar.progressPct" :max="100" size="sm" />
            </div>
          </div>
          <div class="dossier-hero__steps" aria-hidden="true">
            <Tag
              v-for="step in levelBar.steps"
              :key="step.level"
              :variant="stepVariant(step.cls)"
              size="sm"
              numeric
            >
              L{{ step.level }}
            </Tag>
          </div>
          <div v-if="criteria.length" class="dossier-hero__criteria">
            <div v-for="criterion in criteria" :key="criterion.key" class="dossier-hero__criterion">
              <div class="dossier-hero__criterion-head">
                <span>{{ criterionLabel(criterion.key) }}</span>
                <span class="dossier-hero__criterion-value">{{ criterion.current }} / {{ criterion.required }}</span>
              </div>
              <Progress :value="criterion.current" :max="criterion.required" size="sm" />
            </div>
          </div>
        </section>
      </div>

      <aside class="dossier-hero__side" :aria-label="t('ghfind.title')">
        <Panel class="dossier-hero__ghfind">
          <PanelHeader variant="line" :level="4" :extra="text.score">
            <span class="dossier-hero__ghfind-word">ghfind <span aria-hidden="true">↗</span></span>
          </PanelHeader>
          <div class="dossier-hero__ghfind-body">
            <a
              class="dossier-hero__ghfind-card"
              :href="ghfindProfileUrl"
              target="_blank"
              rel="noopener noreferrer"
              :aria-label="t('ghfind.title')"
            >
              <img
                ref="ghfindImg"
                v-show="!ghfindFailed"
                :src="ghfindCardUrl"
                :alt="t('ghfind.cardAlt')"
                width="440"
                height="200"
                decoding="async"
                data-profile-ghfind-img
                @load="ghfindFailed = false"
                @error="ghfindFailed = true"
              >
              <span v-show="ghfindFailed" class="dossier-hero__ghfind-fallback">
                <span class="dossier-hero__ghfind-fallback-word">ghfind</span>
                {{ t('ghfind.cardUnavailable') }}
              </span>
            </a>
            <p class="dossier-hero__ghfind-note">{{ t('ghfind.note') }}</p>
            <div class="dossier-hero__ghfind-action">
              <Button variant="text" size="sm" :href="ghfindProfileUrl" target="_blank" rel="noopener noreferrer">
                {{ t('ghfind.visit') }}
              </Button>
            </div>
          </div>
        </Panel>
      </aside>
    </div>

    <div class="dossier-hero__footer">
      <div v-if="person" class="dossier-hero__stats">
        <Stat
          v-for="item in stats"
          :key="item.label"
          class="dossier-hero__stat"
          :label="item.label"
          :value="item.value"
          :unit="item.unit"
          size="md"
        />
      </div>

      <div class="dossier-hero__actions">
        <Button variant="action" size="sm" data-action="copy-link" @click="copyLink">
          {{ copyLinkLabel || t('account.copyLink') }}
        </Button>
        <template v-if="isOwn">
          <Button variant="control" size="sm" data-action="switch" @click="openDialog">{{ t('account.switch') }}</Button>
          <Button variant="control" size="sm" data-action="refresh" :loading="refreshing" :disabled="refreshing" @click="emit('refresh')">
            {{ refreshing ? text.refreshing : t('account.refresh') }}
          </Button>
          <Button variant="danger" size="sm" data-action="signout" @click="emit('sign-out')">{{ t('account.signOut') }}</Button>
        </template>
      </div>
    </div>
  </Panel>
</template>

<script setup lang="ts">
/*
Hero panel: takes resolved person and level data only; renders identity, metrics, the ghfind image and the owner actions.
Usage example:
  <ProfileHero :person="view.person" :user="view.githubUser" :level-bar="levelBar"
    :mentored-total="12" :mentored-completed="3" :is-own="true" share-path="zevorn/"
    :refreshing="false" @refresh="refreshProfile" @sign-out="signOut" />
*/
import {Avatar, Button, Panel, PanelHeader, Progress, ProgressRing, Stat, Tag} from 'endfield-ui';
import type {TagVariant} from 'endfield-ui';
import type {Participant} from '~~/shared/types';
import type {LevelBar} from './useProfile';

const props = defineProps<{
  person: Participant | null;             // registered profile; empty when unregistered
  user: Record<string, any> | null;       // public GitHub data
  levelBar: LevelBar | null;              // precomputed level progress
  mentoredTotal: number;                  // total mentored tasks
  mentoredCompleted: number;              // completed mentored tasks
  isOwn: boolean;                         // whether to show switch/refresh/sign-out
  sharePath: string;                      // in-site path used by the copy-link action
  refreshing: boolean;                    // busy state of the refresh button
}>();

const emit = defineEmits<{refresh: []; 'sign-out': []}>();
const {t, locale, formatDate} = useI18n();
const {openDialog} = useAccount();
const base = useRuntimeConfig().app.baseURL;

// Public data may be missing or truncated; coerce to strings so the template reads only these values.
const login = computed(() => String(props.user?.login ?? ''));
const avatarUrl = computed(() => String(props.user?.avatar_url ?? ''));
const displayName = computed(() => String(props.user?.name || props.user?.login || ''));
const bio = computed(() => String(props.user?.bio ?? ''));
const githubId = computed(() => props.user?.id ?? null);
const githubProfileUrl = computed(() => String(props.user?.html_url ?? (login.value ? `https://github.com/${login.value}` : '')));

// Profile page microcopy lives in this local bilingual table; site/content.mjs stays untouched.
const text = computed(() => locale.value === 'zh'
  ? {
      file: '操作员档案',
      identity: '身份档案',
      registered: '已登记操作员',
      public: '公开 GitHub 身份',
      refreshing: '刷新中',
      score: '评分卡',
    }
  : {
      file: 'OPERATOR DOSSIER',
      identity: 'Identity record',
      registered: 'Registered operator',
      public: 'Public GitHub identity',
      refreshing: 'Refreshing',
      score: 'SCORE CARD',
    });

// Level criteria come from the build snapshot; translate known keys and pass unknown ones through so no data is lost.
const criteria = computed(() => props.person?.criteria ?? []);
const criterionLabel = (key: string) => {
  const labels: Record<string, {zh: string; en: string}> = {
    experience: {zh: '经验值', en: 'Experience'},
    level2_tasks: {zh: 'L2 验收任务', en: 'L2 accepted tasks'},
    level3_tasks: {zh: 'L3 验收任务', en: 'L3 accepted tasks'},
  };
  return labels[key]?.[locale.value] ?? key;
};

const stepVariant = (cls: string): TagVariant => cls === 'is-current' ? 'accent' : cls === 'is-done' ? 'muted' : 'outline';

// The five metrics keep the old order: XP, tasks, PRs, mentored tasks, completed mentoring.
const stats = computed(() => {
  const person = props.person;
  if (!person) return [];
  return [
    {label: t('account.stats.xp'), value: person.stats.experience, unit: 'XP'},
    {label: t('account.stats.tasks'), value: person.stats.tasks, unit: ''},
    {label: t('account.stats.prs'), value: person.stats.pull_requests, unit: ''},
    {label: t('account.stats.mentored'), value: props.mentoredTotal, unit: ''},
    {label: t('account.stats.mentoredCompleted'), value: props.mentoredCompleted, unit: ''},
  ];
});

// The ghfind card is a cross-site image; on load failure the same card keeps its fallback copy.
const ghfindFailed = ref(false);
const ghfindImg = ref<HTMLImageElement | null>(null);
function syncGhfindState() {
  const image = ghfindImg.value;
  if (image && image.complete && image.naturalWidth === 0) ghfindFailed.value = true;
}
onMounted(syncGhfindState);

const ghfindCardUrl = computed(() => {
  const loginValue = encodeURIComponent(login.value);
  return `https://ghfind.com/api/card/mini/${loginValue}?variant=bars&theme=dark&lang=${locale.value}`;
});
watch(ghfindCardUrl, () => {
  ghfindFailed.value = false;
});
const ghfindProfileUrl = computed(() => `https://ghfind.com/u/${encodeURIComponent(login.value)}`);

// Copy the public profile URL: /login/ when registered, /profile/?user=login otherwise.
const copyLinkLabel = ref('');
const copyLink = async () => {
  if (!props.user) return;
  try {
    await navigator.clipboard.writeText(new URL(`${base}${props.sharePath}`, window.location.href).href);
    copyLinkLabel.value = t('account.linkCopied');
    window.setTimeout(() => { copyLinkLabel.value = ''; }, 1800);
  } catch {}
};
</script>

<style scoped>
.dossier-hero {
  overflow: hidden;
}

.dossier-hero__brand {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  min-width: 0;
  font-family: var(--ef-font-tech);
  letter-spacing: 0.06em;
}

.dossier-hero__sigil {
  width: 0.5rem;
  height: 0.5rem;
  rotate: 45deg;
  background: var(--ef-accent-ink);
}

.dossier-hero__slash {
  color: var(--ef-ink-tertiary);
}

.dossier-hero__serial {
  font-family: var(--ef-font-mono);
  font-size: var(--ef-text-xs);
  letter-spacing: 0.04em;
  white-space: nowrap;
}

.dossier-hero__grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(19rem, 25rem);
  align-items: stretch;
}

.dossier-hero__main {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
  min-width: 0;
  padding: clamp(1rem, 2.4vw, 1.5rem);
  border-right: 1px solid var(--ef-line);
}

.dossier-hero__identity {
  display: flex;
  align-items: flex-start;
  gap: 1.25rem;
  min-width: 0;
}

.dossier-hero__avatar {
  flex-shrink: 0;
  border: 1px solid var(--ef-line);
}

.dossier-hero__copy {
  min-width: 0;
}

.dossier-hero__kicker {
  margin: 0 0 0.35rem;
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--ef-accent-ink);
}

.dossier-hero__name-row {
  display: flex;
  align-items: baseline;
  gap: 0.75rem;
  flex-wrap: wrap;
  min-width: 0;
}

.dossier-hero__name {
  margin: 0;
  font-family: var(--ef-font-display);
  font-size: var(--ef-text-2xl);
  font-weight: 700;
  line-height: 1.1;
  overflow-wrap: anywhere;
}

.dossier-hero__handle {
  font-family: var(--ef-font-mono);
  font-size: var(--ef-text-sm);
  color: var(--ef-ink-secondary);
  overflow-wrap: anywhere;
}

.dossier-hero__tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.375rem;
  margin-top: 0.75rem;
}

.dossier-hero__bio {
  max-width: 60ch;
  margin: 0.75rem 0 0;
  font-size: var(--ef-text-sm);
  line-height: 1.6;
  color: var(--ef-ink-secondary);
}

.dossier-hero__meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.35rem 1rem;
  margin-top: 0.75rem;
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  color: var(--ef-ink-tertiary);
}

.dossier-hero__link {
  color: var(--ef-ink);
  text-decoration: none;
  border-bottom: 1px solid currentColor;
}

.dossier-hero__level {
  display: flex;
  flex: 1;
  flex-direction: column;
  justify-content: center;
  padding: 1rem;
  border: 1px solid var(--ef-line);
  background: var(--ef-surface-sunken);
}

.dossier-hero__level-head {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.dossier-hero__level-copy {
  min-width: 0;
  flex: 1;
}

.dossier-hero__level-name {
  margin: 0;
  font-size: var(--ef-text-lg);
  font-weight: 700;
  line-height: 1.25;
}

.dossier-hero__level-note {
  margin: 0.15rem 0 0.5rem;
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  color: var(--ef-ink-secondary);
}

.dossier-hero__ring-value {
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xl);
  font-weight: 700;
  line-height: 1;
}

.dossier-hero__level-track {
  max-width: 28rem;
}

.dossier-hero__steps {
  display: flex;
  flex-wrap: wrap;
  gap: 0.375rem;
  margin-top: 0.75rem;
}

.dossier-hero__criteria {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 10rem), 1fr));
  gap: 0.75rem 1.25rem;
  margin-top: 1rem;
  padding-top: 0.85rem;
  border-top: 1px solid var(--ef-line);
}

.dossier-hero__criterion-head {
  display: flex;
  justify-content: space-between;
  gap: 0.5rem;
  margin-bottom: 0.35rem;
  font-size: var(--ef-text-xs);
  color: var(--ef-ink-secondary);
}

.dossier-hero__criterion-value {
  font-family: var(--ef-font-tech);
  font-variant-numeric: tabular-nums;
  color: var(--ef-ink);
}

.dossier-hero__footer {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  padding: clamp(1rem, 2.4vw, 1.5rem);
  border-top: 1px solid var(--ef-line);
}

.dossier-hero__stats {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 1rem;
}

.dossier-hero__stat {
  min-width: 0;
}

@media (max-width: 780px) {
  .dossier-hero__stats {
    grid-template-columns: repeat(auto-fit, minmax(7.5rem, 1fr));
  }
}

/* In the narrow two-column layout the fifth item spans both columns, avoiding an empty corner */
@media (max-width: 600px) {
  .dossier-hero__stat:last-child:nth-child(odd) {
    grid-column: span 2;
  }
}

.dossier-hero__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.dossier-hero__side {
  display: flex;
  flex-direction: column;
  padding: clamp(1rem, 2.4vw, 1.5rem);
  background: var(--ef-surface-sunken);
}

.dossier-hero__ghfind {
  display: flex;
  flex: 1;
  flex-direction: column;
  height: 100%;
  border-color: var(--ef-line-strong);
}

.dossier-hero__ghfind-word {
  font-family: var(--ef-font-display);
  font-weight: 700;
  letter-spacing: 0.02em;
}

.dossier-hero__ghfind-body {
  display: flex;
  flex: 1;
  flex-direction: column;
  padding: 1rem;
}

.dossier-hero__ghfind-action {
  margin-top: auto;
  padding-top: 0.25rem;
}

/* Match the 440x200 ghfind mini card ratio so light and dark themes show no letterbox strips */
.dossier-hero__ghfind-card {
  display: block;
  overflow: hidden;
  aspect-ratio: 11 / 5;
  border: 1px solid var(--ef-line);
  background: var(--ef-surface-sunken);
}

.dossier-hero__ghfind-card img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  background: var(--ef-surface-sunken);
}

.dossier-hero__ghfind-fallback {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  width: 100%;
  height: 100%;
  padding: 1rem;
  text-align: center;
  font-size: var(--ef-text-sm);
  color: var(--ef-ink-secondary);
}

.dossier-hero__ghfind-fallback-word {
  font-family: var(--ef-font-display);
  font-size: var(--ef-text-xl);
  font-weight: 700;
  color: var(--ef-ink);
}

.dossier-hero__ghfind-note {
  margin: 0.75rem 0 0.5rem;
  font-size: var(--ef-text-xs);
  line-height: 1.5;
  color: var(--ef-ink-secondary);
}

@media (max-width: 980px) {
  .dossier-hero__grid {
    grid-template-columns: minmax(0, 1fr);
  }

  .dossier-hero__main {
    border-right: 0;
    border-bottom: 1px solid var(--ef-line);
  }
}

@media (max-width: 560px) {
  .dossier-hero__identity {
    flex-direction: column;
    gap: 0.9rem;
  }

  .dossier-hero__level-head {
    align-items: flex-start;
  }

  .dossier-hero__stats {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.9rem;
  }
}
</style>

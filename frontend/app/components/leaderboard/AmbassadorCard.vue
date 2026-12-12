<!--
Hall of fame card: full-width top portrait, name, GitHub handle, role tags, bio, member-since year and social links.
Rendered by LeaderboardHall in a v-for; key and other attrs fall through from the parent onto the root Panel.
Usage: <AmbassadorCard :person="person" />
-->
<template>
  <Panel class="lb-hall-card">
    <div class="lb-hall-portrait">
      <img
        class="lb-hall-photo"
        :src="portrait"
        alt=""
        decoding="async"
      >
    </div>

    <PanelBody class="lb-hall-body">
      <div class="lb-hall-id">
        <h2>
          <a v-if="githubUrl" :href="githubUrl" target="_blank" rel="noopener noreferrer" :tabindex="linkTabIndex">{{ localized(person.name) }}</a>
          <template v-else>{{ localized(person.name) }}</template>
        </h2>
        <p v-if="person.github" class="lb-handle">@{{ person.github }}</p>
        <div class="lb-tags">
          <Tag v-for="tag in person.tags" :key="tag" variant="accent" size="sm">{{ t(`hall.tag.${tag}`) }}</Tag>
        </div>
      </div>

      <p class="lb-bio">{{ localized(person.bio) }}</p>

      <div class="lb-hall-foot">
        <span class="lb-since">
          <span aria-hidden="true">// </span>{{ t('hall.since') }}
          <Tag variant="outline" numeric size="sm">{{ person.since }}</Tag>
        </span>
        <div v-if="githubUrl || person.zhihu" class="lb-social">
          <Button v-if="githubUrl" variant="text" size="sm" :href="githubUrl" target="_blank" rel="noopener noreferrer" :tabindex="linkTabIndex">GitHub</Button>
          <Button v-if="person.zhihu" variant="text" size="sm" :href="person.zhihu" target="_blank" rel="noopener noreferrer" :tabindex="linkTabIndex">{{ t('hall.zhihu') }}</Button>
        </div>
      </div>
    </PanelBody>
  </Panel>
</template>

<script setup lang="ts">
import {Button, Panel, PanelBody, Tag} from 'endfield-ui';
import type {HallOfFameEntry} from '~~/shared/types';

const props = defineProps<{
  person: HallOfFameEntry;   // Hall of fame entry passed in by the parent
  decorative?: boolean;      // True for duplicate marquee copies inside aria-hidden="true" so keyboard tabbing skips them
}>();

const {t, localized} = useI18n();
const asset = useAsset();   // Prefix local portraits with /mfcp/
const linkTabIndex = computed(() => props.decorative ? -1 : undefined);
const githubUrl = computed(() => props.person.github ? `https://github.com/${props.person.github}` : undefined);

// Use the local portrait when present, otherwise fall back to the GitHub avatar endpoint
const portrait = computed(() => props.person.avatar
  ? asset(props.person.avatar)
  : `${githubUrl.value}.png?size=640`);
</script>

<style scoped lang="scss">
.lb-hall-card {
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
  transition:
    border-color var(--ef-duration-fast) var(--ef-ease-standard),
    transform var(--ef-duration-fast) var(--ef-ease-standard);
}

.lb-hall-card:hover {
  border-color: var(--ef-action);
  transform: translateY(-2px);
}

/* Full-bleed square top portrait matching the classic editorial proportion */
.lb-hall-portrait {
  aspect-ratio: 1 / 1;
  width: 100%;
  overflow: hidden;
  border-bottom: 1px solid var(--ef-line);
  background: var(--ef-surface-sunken);
}

.lb-hall-photo {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center top;
}

.lb-hall-body {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 0.75rem;
}

.lb-hall-id {
  min-width: 0;
}

.lb-hall-id h2 {
  margin: 0;
  font-size: var(--ef-text-xl);
  font-weight: 600;
  line-height: 1.25;
  overflow-wrap: anywhere;
}

.lb-hall-id h2 a {
  color: inherit;
  text-decoration: none;
}

.lb-hall-id h2 a:hover {
  color: var(--ef-accent-ink);
}

.lb-handle {
  margin: 0.25rem 0 0;
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  color: var(--ef-ink-secondary);
}

.lb-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.375rem;
  margin-top: 0.625rem;
}

.lb-bio {
  margin: 0;
  flex: 1;
  font-size: var(--ef-text-sm);
  line-height: 1.65;
  color: var(--ef-ink-secondary);
}

.lb-hall-foot {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem 0.75rem;
  margin-top: auto;
  padding-top: 0.875rem;
  border-top: 1px solid var(--ef-line);
}

.lb-since {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  color: var(--ef-ink-secondary);
  white-space: nowrap;
}

.lb-social {
  display: flex;
  flex-wrap: nowrap;
  justify-content: flex-end;
  gap: 0.25rem 0.75rem;
}

@media (max-width: 420px) {
  .lb-hall-foot {
    align-items: flex-start;
    flex-direction: column;
  }

  .lb-social {
    justify-content: flex-start;
  }
}
</style>

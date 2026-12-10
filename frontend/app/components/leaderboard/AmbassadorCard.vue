<!--
Hall of fame card: portrait, name, GitHub handle, role tags, bio, member-since year and social links.
Rendered by LeaderboardHall in a v-for; key and other attrs fall through from the parent onto the root Panel.
Usage: <AmbassadorCard :person="person" />
-->
<template>
  <Panel class="lb-hall-card">
    <PanelBody class="lb-hall-body">
      <div class="lb-hall-head">
        <Avatar size="xl" :src="portrait" :name="localized(person.name)" alt="" />
        <div class="lb-hall-id">
          <h2><a :href="`https://github.com/${person.github}`" target="_blank" rel="noopener noreferrer">{{ localized(person.name) }}</a></h2>
          <p class="lb-handle">@{{ person.github }}</p>
          <div class="lb-tags">
            <Tag v-for="tag in person.tags" :key="tag" variant="accent" size="sm">{{ t(`hall.tag.${tag}`) }}</Tag>
          </div>
        </div>
      </div>

      <p class="lb-bio">{{ localized(person.bio) }}</p>

      <div class="lb-hall-foot">
        <span class="lb-since">
          <span aria-hidden="true">// </span>{{ t('hall.since') }}
          <Tag variant="outline" numeric size="sm">{{ person.since }}</Tag>
        </span>
        <div class="lb-social">
          <Button variant="text" size="sm" :href="`https://github.com/${person.github}`" target="_blank" rel="noopener noreferrer">GitHub</Button>
          <Button v-if="person.zhihu" variant="text" size="sm" :href="person.zhihu" target="_blank" rel="noopener noreferrer">{{ t('hall.zhihu') }}</Button>
        </div>
      </div>
    </PanelBody>
  </Panel>
</template>

<script setup lang="ts">
import {Avatar, Button, Panel, PanelBody, Tag} from 'endfield-ui';
import type {HallOfFameEntry} from '~~/shared/types';

const props = defineProps<{person: HallOfFameEntry}>();   // Hall of fame entry passed in by the parent

const {t, localized} = useI18n();
const asset = useAsset();   // Prefix local portraits with /mfcp/

// Use the local portrait when present, otherwise fall back to the GitHub avatar endpoint; if both fail, Avatar shows the name initial
const portrait = computed(() => props.person.avatar
  ? asset(props.person.avatar)
  : `https://github.com/${props.person.github}.png?size=320`);
</script>

<style scoped lang="scss">
.lb-hall-card {
  height: 100%;
}

.lb-hall-body {
  display: flex;
  height: 100%;
  flex-direction: column;
  gap: 1rem;
}

.lb-hall-head {
  display: flex;
  align-items: flex-start;
  gap: 1rem;
}

/* Avatar 0.1.0 keeps the initial on the same line after the image loads; stack the initial back beneath the image */
.lb-hall-head :deep(.ef-avatar__image) {
  position: relative;
  z-index: 1;
}

.lb-hall-head :deep(.ef-avatar__fallback) {
  position: absolute;
  inset: 0;
}

.lb-hall-id {
  min-width: 0;
  padding-top: 0.25rem;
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
  font-size: var(--ef-text-sm);
  line-height: 1.7;
  color: var(--ef-ink-secondary);
}

.lb-hall-foot {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem 1rem;
  margin-top: auto;
  padding-top: 1rem;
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

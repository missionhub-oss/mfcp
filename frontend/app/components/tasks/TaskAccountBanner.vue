<!--
Task page account line for a signed-in visitor: identity, level, experience and the "my tasks" shortcuts.
Rendered by Tasks.vue only when signed in; the counts come from myTaskCounts in useTasksPage. Selecting a shortcut again clears it.
Usage:
  <TaskAccountBanner v-if="signedIn" :account-user="accountUser" :account-profile="accountProfile"
    :mine="filters.mine" :my-task-counts="myTaskCounts" :profile-href="profileHref" @select-mine="selectMine" />
-->
<template>
  <div id="tasks-account-banner" class="task-account">
    <NuxtLink id="tasks-open-profile" class="task-account__identity" :to="profileHref" :title="t('tasks.accountBanner.profile')">
      <Avatar :name="accountUser?.login || 'GitHub'" :src="accountUser?.avatar_url" size="sm" alt="" />
      <strong>@{{ accountUser?.login }}</strong>
      <Tag v-if="accountProfile" variant="outline" size="sm">L{{ accountProfile.level }} · {{ accountProfile.stats?.experience ?? 0 }} XP</Tag>
      <Tag v-else variant="muted" size="sm">{{ t('account.unregistered') }}</Tag>
    </NuxtLink>

    <div class="task-account__mine" role="group" :aria-label="t('tasks.mine.label')">
      <FilterChip
        v-for="option in options"
        :key="option.value"
        size="sm"
        :data-mine="option.value"
        :selected="mine === option.value"
        @selected-change="emit('selectMine', option.value)"
      >{{ option.label }} <span class="task-account__count">{{ option.count }}</span></FilterChip>
    </div>
  </div>
</template>

<script setup lang="ts">
import {computed} from 'vue';
import {Avatar, FilterChip, Tag} from 'endfield-ui';
import type {Participant} from '~~/shared/types';
import type {MyTaskCounts} from './useTasksPage';
import {taskCopy} from './tasks-copy';

const props = defineProps<{
  accountUser: Record<string, any> | null;
  accountProfile: Participant | null;
  mine: string;
  myTaskCounts: MyTaskCounts;
  profileHref: string;
}>();

const emit = defineEmits<{
  selectMine: [mine: string];
}>();

const {t, localized} = useI18n();

const options = computed(() => [
  {value: 'claimed', label: t('tasks.mine.claimed'), count: props.myTaskCounts.claimed},
  {value: 'completed', label: t('tasks.mine.completed'), count: props.myTaskCounts.completed},
  ...(props.myTaskCounts.mentored ? [
    {value: 'mentored', label: t('tasks.mine.mentored'), count: props.myTaskCounts.mentored},
    {value: 'review', label: localized(taskCopy.myReviews), count: props.myTaskCounts.review},
  ] : []),
]);
</script>

<style scoped lang="scss">
.task-account {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem 1.5rem;
  border-block: 1px solid var(--ef-line);
  padding-block: 0.75rem;
}

.task-account__identity {
  display: inline-flex;
  min-width: 0;
  align-items: center;
  gap: 0.5rem;
  color: var(--ef-ink);
  text-decoration: none;

  strong {
    overflow-wrap: anywhere;
    font-size: var(--ef-text-sm);
  }

  &:hover strong {
    color: var(--ef-accent-ink);
    text-decoration: underline;
    text-underline-offset: 0.2em;
  }

  &:focus-visible {
    outline: 2px solid var(--ef-focus);
    outline-offset: 2px;
  }
}

.task-account__mine {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.task-account__count {
  margin-left: 0.25rem;
  font-family: var(--ef-font-tech);
  font-variant-numeric: tabular-nums;
}
</style>

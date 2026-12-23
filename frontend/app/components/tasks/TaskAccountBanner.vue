<!--
Task page account bar: a sign-in prompt when signed out, and identity, level, experience plus the "my tasks" segments when signed in.
Rendered by Tasks.vue; account data comes from useAccount and the three counts from myTaskCounts in useTasksPage.
Usage:
  <TaskAccountBanner :signed-in="signedIn" :account-user="accountUser" :account-profile="accountProfile"
    :mine="filters.mine" :my-task-counts="myTaskCounts" :profile-href="profileHref"
    @login="openDialog" @select-mine="selectMine" />
-->
<template>
  <Panel id="tasks-account-banner" class="task-account" aria-live="polite">
    <PanelBody class="task-account__body">
      <!-- Signed out: explain what signing in unlocks, leave a single action -->
      <div v-if="!signedIn" id="tasks-account-logged-out" class="task-account__logged-out">
        <p>{{ t('tasks.accountBanner.prompt') }}</p>
        <Button id="tasks-banner-login" variant="action" @click="emit('login')">{{ t('tasks.accountBanner.action') }}</Button>
      </div>

      <!-- Signed in: avatar and identity row, then the my-tasks segment row -->
      <div v-else id="tasks-account-logged-in" class="task-account__logged-in">
        <div id="tasks-account-summary" class="task-account__identity">
          <Avatar :name="accountUser?.login || 'GitHub'" :src="accountUser?.avatar_url" size="lg" alt="" />
          <div class="task-account__who">
            <strong>@{{ accountUser?.login }}</strong>
            <div class="task-account__tags">
              <template v-if="accountProfile">
                <Tag variant="outline" size="sm">L{{ accountProfile.level }} · {{ t(`level.${accountProfile.level}`) }}</Tag>
                <Tag variant="muted" size="sm" numeric>{{ accountProfile.stats?.experience ?? 0 }} XP</Tag>
              </template>
              <Tag v-else variant="muted" size="sm">{{ t('account.unregistered') }}</Tag>
            </div>
          </div>
        </div>

        <div class="task-account__mine" role="group" :aria-label="t('tasks.mine.label')">
          <span class="task-account__mine-label">{{ t('tasks.mine.label') }}</span>
          <FilterChip
            size="sm"
            data-mine="all"
            :selected="mine === 'all'"
            @selected-change="emit('selectMine', 'all')"
          >{{ t('tasks.mine.all') }}</FilterChip>
          <FilterChip
            size="sm"
            data-mine="claimed"
            :selected="mine === 'claimed'"
            @selected-change="emit('selectMine', 'claimed')"
          >{{ t('tasks.mine.claimed') }} <span id="mine-claimed-count" class="task-account__count">{{ myTaskCounts.claimed }}</span></FilterChip>
          <FilterChip
            size="sm"
            data-mine="completed"
            :selected="mine === 'completed'"
            @selected-change="emit('selectMine', 'completed')"
          >{{ t('tasks.mine.completed') }} <span id="mine-completed-count" class="task-account__count">{{ myTaskCounts.completed }}</span></FilterChip>
          <FilterChip
            size="sm"
            data-mine="mentored"
            :selected="mine === 'mentored'"
            @selected-change="emit('selectMine', 'mentored')"
          >{{ t('tasks.mine.mentored') }} <span id="mine-mentored-count" class="task-account__count">{{ myTaskCounts.mentored }}</span></FilterChip>
          <FilterChip
            v-if="myTaskCounts.mentored"
            size="sm"
            data-mine="review"
            :selected="mine === 'review'"
            @selected-change="emit('selectMine', 'review')"
          >{{ localized(taskCopy.myReviews) }} <span class="task-account__count">{{ myTaskCounts.review }}</span></FilterChip>
          <Button
            id="tasks-open-profile"
            variant="text"
            size="sm"
            :as="NuxtLink"
            :to="profileHref"
          >{{ t('tasks.accountBanner.profile') }}<template #icon-end /></Button>
        </div>
      </div>
    </PanelBody>
  </Panel>
</template>

<script setup lang="ts">
import {NuxtLink} from '#components';
import {Avatar, Button, FilterChip, Panel, PanelBody, Tag} from 'endfield-ui';
import type {Participant} from '~~/shared/types';
import type {MyTaskCounts} from './useTasksPage';
import {taskCopy} from './tasks-copy';

defineProps<{
  signedIn: boolean;
  accountUser: Record<string, any> | null;
  accountProfile: Participant | null;
  mine: string;
  myTaskCounts: MyTaskCounts;
  profileHref: string;
}>();

const emit = defineEmits<{
  login: [];
  selectMine: [mine: string];
}>();

const {t, localized} = useI18n();
</script>

<style scoped lang="scss">
.task-account__body {
  display: flex;
  flex-direction: column;
  gap: 0.875rem;
}

.task-account__logged-out {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.875rem 1.5rem;

  p {
    max-width: 68ch;
    margin: 0;
    font-size: var(--ef-text-sm);
    line-height: 1.6;
    color: var(--ef-ink-secondary);
  }
}

.task-account__logged-in {
  display: flex;
  flex-direction: column;
  gap: 0.875rem;
}

.task-account__identity {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  min-width: 0;
}

.task-account__who {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 0.375rem;

  strong {
    overflow-wrap: anywhere;
    font-size: var(--ef-text-base);
    font-weight: 700;
  }
}

.task-account__tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.375rem;
}

.task-account__mine {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  border-top: 1px solid var(--ef-line);
  padding-top: 0.875rem;
}

.task-account__mine-label {
  margin-right: 0.25rem;
  font-family: var(--ef-font-tech);
  font-size: var(--ef-text-xs);
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--ef-ink-secondary);
}

.task-account__count {
  margin-left: 0.25rem;
  font-family: var(--ef-font-tech);
  font-variant-numeric: tabular-nums;
  color: var(--ef-ink-secondary);
}

.task-account__mine :deep(.ef-chip.is-selected) .task-account__count {
  color: inherit;
  opacity: 0.78;
}
</style>

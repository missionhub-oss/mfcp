<template>
  <div class="dossier-page">
    <!-- Page header: shared by every mode; the status tag follows the current session -->
    <PageHeader
      :meta="text.meta"
      :title="t('account.profileTitle')"
      :description="t('account.profilePageDesc')"
      divider
    >
      <template #actions>
        <Tag variant="outline" size="sm">{{ view.person ? text.linked : text.public }}</Tag>
        <Tag v-if="view.person" variant="accent" size="sm" numeric>
          L{{ view.person.level }} · {{ t(`level.${view.person.level}`) }}
        </Tag>
      </template>
    </PageHeader>

    <!-- Signed-out card: shown when there is no GitHub user to display and this is not a public lookup -->
    <ProfileSignIn :hidden="signedIn || isLookup" />

    <!-- Profile body: owner, registered other and unregistered lookup all share this shell -->
    <section class="dossier-dashboard" id="profile-page-dashboard" :hidden="!signedIn && !isLookup">
      <div v-if="view.githubUser" id="profile-page-content" class="dossier-content">
        <ProfileHero
          :person="view.person"
          :user="view.githubUser"
          :level-bar="levelBar"
          :mentored-total="mentoredTotal"
          :mentored-completed="mentoredCompleted"
          :is-own="view.isOwn"
          :share-path="sharePath"
          :refreshing="refreshing"
          @refresh="refreshProfile"
          @sign-out="signOut"
        />
        <div class="dossier-grid">
          <ProfileProjects
            :person="view.person"
            :login="githubLogin"
            :projects="projectItems"
            :moment-count="projectMomentCount"
            :project-path="projectPath"
            :registration-snippet="registrationSnippet"
            :register-url="registerUrl"
          />
          <ProfileTasks
            :tasks="myTasks"
            :tabs="taskTabs"
            :active="activeTaskTab"
            :items="taskSlice"
            :page="taskPageSafe"
            :page-count="taskPageCount"
            :task-href="taskHref"
            @select="selectTaskTab"
            @page="goTaskPage"
          />
          <ProfileContributions
            :items="contributions"
            :slice="contribSlice"
            :page="contribPageSafe"
            :page-count="contribPageCount"
            :history="view.person?.history ?? []"
            :is-moment-kind="isMomentKind"
            :project-name="contributionProject"
            @page="goContribPage"
          />
          <ProfileMentoring
            :tasks="myTasks"
            :tabs="mentorTabs"
            :active="activeMentorTab"
            :items="mentorSlice"
            :page="mentorPageSafe"
            :page-count="mentorPageCount"
            :project-count="mentoredProjectCount"
            :empty-text="mentorEmptyText"
            :task-href="taskHref"
            @select="selectMentorTab"
            @page="goMentorPage"
          />
        </div>
      </div>

      <!-- Lookup loading / missing state: must not fall back to the sign-in card, the visitor is viewing someone else's public profile -->
      <Panel v-else class="dossier-lookup">
        <p>{{ lookupText }}</p>
      </Panel>
    </section>
  </div>
</template>

<script setup lang="ts">
/*
Profile page assembly: chooses the sign-in card or the dossier, then hands useProfile data to the local components.
Usage example:
  <Profile :person="person" :leaderboard-count="count" :rules="rules" />
  <Profile lookup="some-github-user" />
The page shell fetches the initial profile; this file only does mode selection and layout.
*/
import {PageHeader, Panel, Tag} from 'endfield-ui';
import type {Participant, Rules} from '~~/shared/types';
import {useProfile} from './useProfile';
import ProfileSignIn from './ProfileSignIn.vue';
import ProfileHero from './ProfileHero.vue';
import ProfileProjects from './ProfileProjects.vue';
import ProfileTasks from './ProfileTasks.vue';
import ProfileContributions from './ProfileContributions.vue';
import ProfileMentoring from './ProfileMentoring.vue';

const props = defineProps<{
  person?: Participant | null;       // registered profile from the /<login>/ page shell
  leaderboardCount?: number | null;  // leaderboard size from the /<login>/ page shell
  rules?: Rules | null;              // yearly rules from the /<login>/ page shell
  lookup?: string;                   // public lookup name from /profile/?user=
}>();

const {t, locale} = useI18n();
const profile = await useProfile(props);  // all four modes are resolved inside useProfile
const {
  view,
  signedIn,
  lookupState,
  levelBar,
  myTasks,
  mentoredTotal,
  mentoredCompleted,
  mentoredProjectCount,
  projectItems,
  projectMomentCount,
  projectPath,
  contributions,
  isMomentKind,
  contributionProject,
  taskTabs,
  activeTaskTab,
  taskSlice,
  taskPageSafe,
  taskPageCount,
  selectTaskTab,
  goTaskPage,
  mentorTabs,
  activeMentorTab,
  mentorSlice,
  mentorPageSafe,
  mentorPageCount,
  mentorEmptyText,
  selectMentorTab,
  goMentorPage,
  contribSlice,
  contribPageSafe,
  contribPageCount,
  goContribPage,
  taskHref,
  registrationSnippet,
  registerUrl,
  githubLogin,
  sharePath,
  refreshing,
  refreshProfile,
  signOut,
} = profile;

const isLookup = computed(() => Boolean(props.lookup));
const lookupText = computed(() => {
  if (lookupState.value === 'missing') {
    return locale.value === 'zh' ? '没有找到这个 GitHub 用户的公开资料。' : 'No public GitHub profile was found for this user.';
  }
  if (lookupState.value === 'error') {
    return locale.value === 'zh' ? '读取 GitHub 资料失败，请稍后重试。' : 'Could not load the GitHub profile. Try again shortly.';
  }
  return locale.value === 'zh' ? '正在读取 GitHub 公开资料…' : 'Loading the public GitHub profile…';
});

// Page-level microcopy: describes the public state only; site/content.mjs stays untouched.
const text = computed(() => locale.value === 'zh'
  ? {meta: 'MissionHub / MFCP · 贡献者档案', linked: '实时档案', public: '公开档案'}
  : {meta: 'MISSIONHUB / MFCP · CONTRIBUTOR DOSSIER', linked: 'LIVE RECORD', public: 'PUBLIC RECORD'});
</script>

<style scoped>
.dossier-page {
  display: flex;
  flex-direction: column;
  gap: clamp(1.25rem, 3vw, 2rem);
}

.dossier-content {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.dossier-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1rem;
  align-items: stretch;
}

.dossier-lookup {
  padding: clamp(1.5rem, 4vw, 2.5rem);
  color: var(--ef-ink-secondary);
  font-size: var(--ef-text-sm);
}

.dossier-lookup p {
  margin: 0;
}

@media (max-width: 980px) {
  .dossier-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>

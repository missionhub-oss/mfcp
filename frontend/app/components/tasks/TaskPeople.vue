<!--
A row of GitHub people with avatar and login, used for assignees and mentors in the detail drawers.
Usage:
  <TaskPeople :people="task.mentorDetails" />
-->
<template>
  <span class="task-people">
    <a v-for="person in people" :key="person.login" :href="person.url" target="_blank" rel="noopener noreferrer">
      <Avatar :name="person.login" :src="person.avatarUrl" size="sm" alt="" />
      <span>@{{ person.login }}</span>
    </a>
  </span>
</template>

<script setup lang="ts">
import {Avatar} from 'endfield-ui';

defineProps<{
  people: Array<{login: string; avatarUrl: string; url: string}>;
}>();
</script>

<style scoped lang="scss">
.task-people {
  display: inline-flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 0.5rem;

  a {
    display: inline-flex;
    align-items: center;
    gap: 0.25rem;
    color: var(--ef-ink);
    text-decoration: none;

    &:hover {
      color: var(--ef-accent-ink);
      text-decoration: underline;
      text-underline-offset: 0.2em;
    }

    &:focus-visible {
      outline: 2px solid var(--ef-focus);
      outline-offset: 2px;
    }
  }
}
</style>

// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
EventsPage component demo: event schedule, six-card replay carousel and collection link; the component fetches /api/events itself.
Example of a new variant:
  {id: 'default', label: {zh: '...', en: 'Default'}, props: {}}
*/

import EventsPage from './EventsPage.vue';
import type {Demo} from '../../gallery/types';

export const demo: Demo = {
  component: EventsPage,
  group: 'events',
  summary: {
    zh: '活动页：下次活动日程、回放卡片轮播和完整合集链接。用于 /events/。',
    en: 'Events page with the next schedule, replay carousel and collection link. Use for /events/.',
  },
  variants: [
    {
      id: 'default',
      label: {zh: '默认', en: 'Default'},
    },
  ],
};

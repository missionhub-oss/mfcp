// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
EventCard component demo: a single replay card with date, duration, title, replay and slides links.
Example of a new variant:
  {id: 'default', label: {zh: '...', en: 'Default'}, props: data => ({replay: data.events.replays[0]!})}
*/

import EventCard from './EventCard.vue';
import type {Demo} from '../../gallery/types';

export const demo: Demo = {
  component: EventCard,
  group: 'events',
  shared: true,   // replay card: reuses real event data
  canvasOrder: 42,   // event card after the people cards
  summary: {
    zh: '单张活动回放卡片：日期、时长、标题、回放链接和可选幻灯片链接。',
    en: 'A single event replay card: date, duration, title, replay link and optional slides link.',
  },
  variants: [
    {
      id: 'default',
      label: {zh: '默认', en: 'Default'},
      props: data => ({replay: data.events.replays[0]!}),   // gallery sample takes only the first replay
    },
  ],
};

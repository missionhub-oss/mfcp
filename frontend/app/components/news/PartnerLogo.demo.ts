// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
PartnerLogo component demo: shared partner logo slot for news and events.
*/
import PartnerLogo from './PartnerLogo.vue';
import type {Demo} from '../../gallery/types';

export const demo: Demo = {
  component: PartnerLogo,
  group: 'news',
  summary: {zh: '合作方 logo 的统一留白与尺寸容器。', en: 'Shared partner-logo frame with consistent padding and sizing.'},
  variants: [{
    id: 'default',
    label: {zh: '默认', en: 'Default'},
    props: {cover: {src: 'assets/partners/gevico.png', width: 300, height: 120, alt: 'Gevico'}, partner: 'gevico', size: 'card'},
  }],
};

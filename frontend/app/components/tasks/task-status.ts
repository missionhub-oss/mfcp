// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
Task status to endfield Tag variant mapping.
Task cards and the detail dialog share one set of colors so the same status never looks different in two places.
Usage example:
  import {statusVariant} from './task-status'
  <Tag :variant="statusVariant(task.status)">{{ t(`tasks.status.${task.status}`) }}</Tag>
*/

import type {TagVariant} from 'endfield-ui';
import type {TaskItem} from '~~/shared/types';

export function statusVariant(status: TaskItem['status']): TagVariant {
  if (status === 'available') return 'muted';
  if (status === 'claimed') return 'inverse';
  if (status === 'completed') return 'gain';
  return 'outline';
}

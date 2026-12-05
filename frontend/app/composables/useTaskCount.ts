// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
Site-wide claimable task count: the layout initializes it, the task board updates it on live sync, and the header badge reads the same state.
Usage:
  const count = useTaskCount(57)   // layout injects it first, only filling an empty state
  count.value = 1                  // updated after live sync
*/
export function useTaskCount(initial?: number) {
  const count = useState<number | null>('mfcp-task-count', () => initial ?? null);
  if (count.value === null && initial != null) count.value = initial;
  return count;
}

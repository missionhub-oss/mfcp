// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
Claimable tasks of the current program year, shown in the header badge. The header stores the number the layout passes in;
the error page has no site data and keeps showing the last one.
Usage:
  const count = useTaskCount()
  count.value = 57
*/
export function useTaskCount() {
  return useState<number | null>('mfcp-task-count', () => null);
}

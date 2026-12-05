// SPDX-FileCopyrightText: Copyright (c) 2026 Process Mission
// SPDX-License-Identifier: MIT

/*
Events page data: split into groups of 4 replays for the page carousel.
Usage:
  GET /api/events
Grouping happens on the server; the frontend only switches the group index when paging.
 */
export default defineEventHandler(async () => {
  const site = await getSite();
  const groups = [];
  // 4 per group: two columns by two rows on desktop; 7 items become 4+3, never a lone card
  for (let index = 0; index < site.events.replays.length; index += 4) {
    groups.push(site.events.replays.slice(index, index + 4));
  }
  return {events: site.events, groups};   // also return the raw list; the collection link lives on events
});

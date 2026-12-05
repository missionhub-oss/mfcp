// /api/leaderboard: one response shared by ranking, participants and hall of fame; the two leaderboard tabs share a single request.
// Callers: LeaderboardHall, LeaderboardRanking; cache key is mfcp-leaderboard.
export default defineEventHandler(async () => {
  const site = await getSite();
  return {
    leaderboard: site.program.leaderboard,   // already sorted by XP/level
    participants: site.program.participants,
    hallOfFame: site.hallOfFame,
    rules: site.program.rules,
    rulesUrl: site.program.rulesUrl,
    count: site.program.leaderboard.length,
  };
});

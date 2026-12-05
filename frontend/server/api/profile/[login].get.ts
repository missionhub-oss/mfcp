import {USERNAME_RE} from '@mfcp/shared/github.mjs';

export default defineEventHandler(async event => {
  const login = String(getRouterParam(event, 'login') ?? '').toLowerCase();
  if (!USERNAME_RE.test(login)) {
    throw createError({statusCode: 404, statusMessage: 'Profile not found'});
  }
  const site = await getSite();
  const person = site.program.participants.find(item => item.login.toLowerCase() === login);
  if (!person) throw createError({statusCode: 404, statusMessage: 'Profile not found'});
  return {person, leaderboardCount: site.program.leaderboard.length, rules: site.program.rules};
});

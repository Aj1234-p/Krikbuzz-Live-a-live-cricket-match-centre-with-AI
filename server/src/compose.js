// Builds the whole backend from its parts. server.js uses it with MongoDB;
// tests use it with in-memory fakes, so the real wiring is tested too.
const http = require('http');
const defaultBus = require('./events/bus');
const { createApp } = require('./app');
const { createHub } = require('./ws/hub');
const { createLlm } = require('./modules/ai/llm');
const { createCommentary } = require('./modules/ai/commentary');
const { createAsk } = require('./modules/ai/ask');
const { createModeration } = require('./modules/ai/moderation');
const { createMatchesService } = require('./modules/matches/matches.service');
const { createPredictionsService } = require('./modules/predictions/predictions.service');
const { createChatService } = require('./modules/chat/chat.service');
const { createPushService } = require('./modules/push/push.service');
const { createWebPushSender } = require('./modules/push/push.sender');
const { createSimulator } = require('./simulator/simulator');
const { createUserCache } = require('./modules/auth/userCache');
const { createAdminService } = require('./modules/admin/admin.service');
const { useUserLoader } = require('./middleware/auth');

function compose({ config, repos, bus = defaultBus, dbReady }) {
  const llm = createLlm(config.llm);
  const simulator = createSimulator({ repo: repos.matches, bus, config });
  const matchesService = createMatchesService({ repo: repos.matches, config });
  const predictionsService = createPredictionsService({ repo: repos.predictions, matchesRepo: repos.matches, config });
  const chatService = createChatService({ repo: repos.chat, moderation: createModeration({ llm }), bus });
  const askService = createAsk({ repo: repos.matches, llm });
  const pushService = createPushService({ repo: repos.push, sender: createWebPushSender(config.vapid) });
  createCommentary({ repo: repos.matches, bus, llm });

  // Admin management. Every logged-in request re-checks the user's CURRENT role and suspension in the
  // database (cached for 5 seconds; an admin action clears the cache at once).
  let adminService = null;
  if (repos.users) {
    const userCache = createUserCache({ repo: repos.users });
    useUserLoader(userCache.load);
    adminService = createAdminService({ repo: repos.users, onUserChanged: userCache.invalidate });
  }

  // When an over finishes: score its predictions, then tell every client the leaderboard changed
  bus.on('over.completed', (e) => predictionsService.scoreOver(e)
    .then(() => bus.emit('leaderboard.updated', { matchId: e.matchId }))
    .catch((err) => console.error('scoring failed:', err.message)));
  // An innings that ends mid-over (10 wickets, or the chase is won) also finishes that over: score it too.
  // Scoring is safe to repeat: a prediction already scored is never scored again.
  bus.on('innings.ended', (e) => predictionsService.scoreOver(e)
    .then(() => bus.emit('leaderboard.updated', { matchId: e.matchId }))
    .catch((err) => console.error('scoring failed:', err.message)));
  // Wicket alerts to subscribed browsers (does nothing unless VAPID keys are set)
  bus.on('ball.created', (b) => { if (b.wicket) pushService.notifyWicket(b).catch((err) => console.error('push failed:', err.message)); });

  const app = createApp({ matchesService, predictionsService, chatService, askService, simulator, pushService, adminService, dbReady });
  const server = http.createServer(app);
  const hub = createHub({ server, repo: repos.matches, chatRepo: repos.chat, bus });
  return { app, server, hub, simulator, bus, llm, pushService };
}
module.exports = { compose };

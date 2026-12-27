const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');
const config = require('./config');
const { requireAuth, requireRole } = require('./middleware/auth');
const errorHandler = require('./middleware/errorHandler');

// All services are passed in, so tests can use fakes instead of a real database
function createApp(deps = {}) {
  const app = express();
  app.set('trust proxy', 1); // correct client IP behind Render/Railway/Fly
  app.use(cors({ origin: config.clientOrigin }));
  app.use(express.json({ limit: '10kb' }));

  app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
  // While the database is unreachable, other API calls answer 503 with a clear message (the server stays up and recovers by itself)
  if (deps.dbReady) {
    app.use('/api', (req, res, next) => (deps.dbReady()
      ? next()
      : res.status(503).json({ error: 'The database is not reachable right now. Please try again in a moment.', code: 'db_unavailable' })));
  }
  app.use('/api/auth', require('./modules/auth/auth.routes'));

  if (deps.matchesService) app.use('/api/matches', require('./modules/matches/matches.routes')({ service: deps.matchesService, simulator: deps.simulator }));
  if (deps.predictionsService) app.use('/api/matches', require('./modules/predictions/predictions.routes')({ service: deps.predictionsService }));
  if (deps.chatService) app.use('/api/matches', require('./modules/chat/chat.routes')({ service: deps.chatService }));
  if (deps.askService) app.use('/api/matches', require('./modules/ai/ask.routes')({ service: deps.askService }));

  if (deps.adminService) app.use('/api/admin', require('./modules/admin/admin.routes')({ service: deps.adminService }));
  if (deps.pushService) app.use('/api', require('./modules/push/push.routes')({ service: deps.pushService }));

  // /api/me: who am I (the client uses it to confirm the role). /api/admin-check: a tiny admin-only route used by the tests.
  app.get('/api/me', requireAuth, (req, res) => res.json({ user: req.user }));
  app.get('/api/admin-check', requireAuth, requireRole('admin'), (req, res) => res.json({ admin: true }));

  // In production one server serves both the API and the built React app
  const dist = path.join(__dirname, '../../client/dist');
  if (fs.existsSync(dist)) {
    app.use(express.static(dist));
    app.use((req, res, next) => (req.method === 'GET' && !req.path.startsWith('/api') && !req.path.startsWith('/ws') ? res.sendFile(path.join(dist, 'index.html')) : next()));
  }
  app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));
  app.use(errorHandler);
  return app;
}
module.exports = { createApp };

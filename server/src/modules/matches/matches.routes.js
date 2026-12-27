const express = require('express');
const { HttpError, wrap } = require('../../httpError');
const { requireAuth, requireRole } = require('../../middleware/auth');
const { toWireBall } = require('./wire');

module.exports = function createMatchesRouter({ service, simulator }) {
  const r = express.Router();
  r.get('/', wrap(async (req, res) => res.json(await service.list())));
  r.get('/:id', wrap(async (req, res) => res.json(await service.get(req.params.id))));

  // Reconnect catch-up: every ball AFTER the given seq, in order
  r.get('/:id/balls', wrap(async (req, res) => {
    const since = Math.max(Number.parseInt(req.query.since, 10) || 0, 0);
    res.json({ balls: (await service.ballsSince(req.params.id, since)).map(toWireBall) });
  }));

  // Admin only: force the simulator to bowl extra balls right now
  r.post('/:id/simulate', requireAuth, requireRole('admin'), wrap(async (req, res) => {
    if (req.params.id !== simulator.matchId) throw new HttpError(404, 'Match not found');
    const n = Math.min(Math.max(Number.parseInt(req.body?.balls, 10) || 1, 1), 30);
    for (let i = 0; i < n; i++) await simulator.step();
    res.json({ ok: true, generated: n });
  }));
  return r;
};

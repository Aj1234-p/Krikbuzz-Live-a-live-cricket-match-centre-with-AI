const express = require('express');
const { wrap } = require('../../httpError');
const { requireAuth } = require('../../middleware/auth');

module.exports = function createPredictionsRouter({ service }) {
  const r = express.Router();
  r.post('/:id/predictions', requireAuth, wrap(async (req, res) => {
    const { innings, over, bucket } = req.body || {};
    res.status(201).json(await service.submit(req.user.id, req.params.id, { innings, over, bucket }));
  }));
  r.get('/:id/predictions/me', requireAuth, wrap(async (req, res) => res.json(await service.mine(req.user.id, req.params.id))));
  r.get('/:id/predictions/open', wrap(async (req, res) => res.json(await service.openOver(req.params.id))));
  r.get('/:id/leaderboard', wrap(async (req, res) => res.json(await service.leaderboard(req.params.id))));
  return r;
};

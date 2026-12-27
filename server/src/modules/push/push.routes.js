const express = require('express');
const { wrap } = require('../../httpError');
const { requireAuth } = require('../../middleware/auth');
const rateLimit = require('../../middleware/rateLimit');

module.exports = function createPushRouter({ service }) {
  const r = express.Router();
  const limiter = rateLimit({ max: 20, windowMs: 60000, key: (req) => req.user.id, message: 'Too many requests' });
  r.get('/push/public-key', wrap(async (req, res) => res.json(service.publicKey())));
  r.post('/matches/:id/push/subscribe', requireAuth, limiter, wrap(async (req, res) => res.status(201).json(await service.subscribe(req.params.id, req.body?.subscription))));
  r.delete('/matches/:id/push/subscribe', requireAuth, limiter, wrap(async (req, res) => res.json(await service.unsubscribe(req.body?.endpoint))));
  return r;
};

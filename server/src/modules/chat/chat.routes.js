const express = require('express');
const { wrap } = require('../../httpError');
const { requireAuth } = require('../../middleware/auth');
const rateLimit = require('../../middleware/rateLimit');

module.exports = function createChatRouter({ service }) {
  const r = express.Router();
  // 5 messages per 10 seconds per user (counted even when a message is later blocked)
  const limiter = rateLimit({ max: 5, windowMs: 10000, key: (req) => req.user.id, message: 'Slow down: max 5 messages per 10 seconds' });
  r.post('/:id/chat', requireAuth, limiter, wrap(async (req, res) => {
    res.status(201).json(await service.post(req.params.id, req.user, req.body?.text));
  }));
  return r;
};

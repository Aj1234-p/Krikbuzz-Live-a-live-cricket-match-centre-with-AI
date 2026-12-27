const express = require('express');
const { wrap } = require('../../httpError');
const { optionalAuth } = require('../../middleware/auth');
const rateLimit = require('../../middleware/rateLimit');

module.exports = function createAskRouter({ service }) {
  const r = express.Router();
  // 10 questions per minute per user (or per IP when not logged in): the AI costs money
  const limiter = rateLimit({ max: 10, windowMs: 60000, key: (req) => req.user?.id || req.ip, message: 'Too many questions. Try again in a minute.' });
  r.post('/:id/ask', optionalAuth, limiter, wrap(async (req, res) => res.json(await service.answer(req.params.id, req.body?.question))));
  return r;
};

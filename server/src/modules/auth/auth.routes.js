const express = require('express');
const service = require('./auth.service');

const router = express.Router();

const isEmail = (s) => typeof s === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
const isText = (s, min, max = 200) => typeof s === 'string' && s.trim().length >= min && s.length <= max;

router.post('/signup', async (req, res, next) => {
  try {
    const { email, password, name } = req.body || {};
    if (!isEmail(email) || !isText(password, 8, 72) || !isText(name, 1, 60)) {
      return res.status(400).json({ error: !isEmail(email) ? 'Enter a valid email address' : !isText(password, 8, 72) ? 'Password must be at least 8 characters' : 'Enter your name' });
    }
    res.status(201).json(await service.signup({ email, password, name }));
  } catch (err) {
    next(err);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    if (!isEmail(email) || !isText(password, 1, 72)) {
      return res.status(400).json({ error: 'Email and password required' });
    }
    res.json(await service.login({ email, password }));
  } catch (err) {
    next(err);
  }
});

module.exports = router;

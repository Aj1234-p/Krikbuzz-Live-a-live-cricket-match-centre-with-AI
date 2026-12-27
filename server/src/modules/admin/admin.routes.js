const express = require('express');
const { wrap } = require('../../httpError');
const { requireAuth, requireRole } = require('../../middleware/auth');

// Every route here needs a logged-in admin (role checked in the database)
module.exports = function createAdminRouter({ service }) {
  const r = express.Router();
  r.use(requireAuth, requireRole('admin'));
  r.get('/users', wrap(async (req, res) => res.json(await service.list(String(req.query.search || '')))));
  r.post('/users/:id/role', wrap(async (req, res) => res.json(await service.setRole(req.user, req.params.id, req.body?.role))));
  r.post('/users/:id/suspend', wrap(async (req, res) => res.json(await service.setSuspended(req.user, req.params.id, req.body?.suspended))));
  return r;
};

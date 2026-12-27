const test = require('node:test');
const assert = require('node:assert');
const request = require('supertest');
const jwt = require('jsonwebtoken');
const { createApp } = require('../src/app');
const config = require('../src/config');
const app = createApp();
const tokenFor = (role, secret = config.jwtSecret) => jwt.sign({ id: '1', role }, secret);

test('signup rejects a short password', async () => {
  const res = await request(app).post('/api/auth/signup').send({ email: 'a@b.com', password: '123', name: 'A' });
  assert.strictEqual(res.status, 400);
});
test('signup rejects an invalid email', async () => {
  assert.strictEqual((await request(app).post('/api/auth/signup').send({ email: 'nope', password: '12345678', name: 'A' })).status, 400);
});
test('protected route without token returns 401', async () => {
  assert.strictEqual((await request(app).get('/api/me')).status, 401);
});
test('fan token cannot use admin route (403)', async () => {
  assert.strictEqual((await request(app).get('/api/admin-check').set('Authorization', `Bearer ${tokenFor('fan')}`)).status, 403);
});
test('admin token can use admin route', async () => {
  assert.strictEqual((await request(app).get('/api/admin-check').set('Authorization', `Bearer ${tokenFor('admin')}`)).status, 200);
});
test('token signed with a wrong secret is rejected', async () => {
  assert.strictEqual((await request(app).get('/api/admin-check').set('Authorization', `Bearer ${tokenFor('admin', 'wrong')}`)).status, 401);
});

test('password error message is specific', async () => {
  const res = await request(app).post('/api/auth/signup').send({ email: 'a@b.com', password: '123', name: 'A' });
  assert.strictEqual(res.body.error, 'Password must be at least 8 characters');
});

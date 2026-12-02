const request = require('supertest');
const app = require('../src/app');

const sampleUser = {
  name: 'Aarav Sharma',
  email: 'aarav@example.com',
  username: 'aarav_dev',
  password: 'Password123!',
};

describe('Auth API (/api/v1/auth)', () => {
  describe('POST /register', () => {
    it('creates a new user, sets an httpOnly cookie, and hides passwordHash', async () => {
      const res = await request(app)
        .post('/api/v1/auth/register')
        .send(sampleUser);

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.user.email).toBe(sampleUser.email);
      expect(res.body.user.username).toBe(sampleUser.username);
      expect(res.body.user.passwordHash).toBeUndefined();
      expect(res.body.user.isPublicProfile).toBe(false);

      const cookies = res.headers['set-cookie'];
      expect(cookies).toBeDefined();
      expect(cookies[0]).toMatch(/token=/);
      expect(cookies[0]).toMatch(/HttpOnly/i);
    });

    it('returns 409 when email is already registered', async () => {
      await request(app).post('/api/v1/auth/register').send(sampleUser);

      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({ ...sampleUser, username: 'another_user' });

      expect(res.status).toBe(409);
      expect(res.body.success).toBe(false);
    });

    it('returns 400 with field errors when payload fails Joi validation', async () => {
      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({ name: 'A', email: 'not-an-email', username: 'x', password: '123' });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(Array.isArray(res.body.errors)).toBe(true);
      expect(res.body.errors.length).toBeGreaterThanOrEqual(3);
    });
  });

  describe('POST /login', () => {
    beforeEach(async () => {
      await request(app).post('/api/v1/auth/register').send(sampleUser);
    });

    it('logs in with valid credentials and sets httpOnly cookie', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: sampleUser.email, password: sampleUser.password });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.user.email).toBe(sampleUser.email);
      expect(res.headers['set-cookie'][0]).toMatch(/HttpOnly/i);
    });

    it('rejects wrong password with 401', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: sampleUser.email, password: 'WrongPassword!' });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });
  });

  describe('GET /me, PATCH /me, and POST /logout', () => {
    it('rejects unauthenticated access to /me with 401', async () => {
      const res = await request(app).get('/api/v1/auth/me');
      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('maintains session via cookie, updates profile, and clears session on logout', async () => {
      // supertest.agent persists cookies across requests just like a browser
      const agent = request.agent(app);

      await agent.post('/api/v1/auth/register').send(sampleUser);

      const meRes = await agent.get('/api/v1/auth/me');
      expect(meRes.status).toBe(200);
      expect(meRes.body.user.username).toBe(sampleUser.username);

      const patchRes = await agent
        .patch('/api/v1/auth/me')
        .send({ isPublicProfile: true, name: 'Aarav S.' });
      expect(patchRes.status).toBe(200);
      expect(patchRes.body.user.isPublicProfile).toBe(true);
      expect(patchRes.body.user.name).toBe('Aarav S.');

      const logoutRes = await agent.post('/api/v1/auth/logout');
      expect(logoutRes.status).toBe(200);

      const afterLogoutRes = await agent.get('/api/v1/auth/me');
      expect(afterLogoutRes.status).toBe(401);
    });
  });
});

const request = require('supertest');
const app = require('../src/app');

describe('Dashboard & Public Profile API', () => {
  it('requires authentication for /api/v1/dashboard/stats', async () => {
    const res = await request(app).get('/api/v1/dashboard/stats');
    expect(res.status).toBe(401);
  });

  it('aggregates topic weakness, weekly solved counts, and completion rate', async () => {
    const agent = request.agent(app);
    await agent.post('/api/v1/auth/register').send({
      name: 'Neha Verma',
      email: 'neha@example.com',
      username: 'neha_codes',
      password: 'Password123!',
    });

    const dpProblem = await agent.post('/api/v1/problems').send({
      title: 'Edit Distance',
      difficulty: 'Hard',
      topics: ['dp', 'strings'],
      confidence: 1,
      notes: 'Secret private interview note',
    });

    await agent.post('/api/v1/problems').send({
      title: 'Valid Anagram',
      difficulty: 'Easy',
      topics: ['strings'],
      confidence: 5,
    });

    // Mark dpProblem as forgot -> increases dp weaknessScore and increments streak
    await agent
      .post(`/api/v1/problems/${dpProblem.body.problem._id}/revise`)
      .send({ outcome: 'forgot' });

    const statsRes = await agent.get('/api/v1/dashboard/stats');
    expect(statsRes.status).toBe(200);
    const { stats } = statsRes.body;

    expect(stats.streak.currentStreak).toBe(1);
    expect(stats.summary.totalProblems).toBe(2);
    expect(stats.summary.totalRevisions).toBe(1);
    expect(stats.difficultyBreakdown).toEqual({ Easy: 1, Medium: 0, Hard: 1 });
    expect(stats.weeklySolved).toHaveLength(8);
    expect(stats.weeklySolved[7].solved).toBe(2);

    // "dp" has lower confidence & forgot count, so it should rank weakest
    expect(stats.topicWeakness[0].topic).toBe('dp');
  });

  it('hides private profiles (404) and exposes stats-only when opted in', async () => {
    const agent = request.agent(app);
    await agent.post('/api/v1/auth/register').send({
      name: 'Neha Verma',
      email: 'neha@example.com',
      username: 'neha_codes',
      password: 'Password123!',
    });

    await agent.post('/api/v1/problems').send({
      title: 'Private Problem',
      difficulty: 'Medium',
      topics: ['graphs'],
      confidence: 3,
      notes: 'Should never appear on public profile',
    });

    // Private by default
    const privateRes = await request(app).get('/api/v1/public/profile/neha_codes');
    expect(privateRes.status).toBe(404);

    // Opt in via PATCH /auth/me
    await agent.patch('/api/v1/auth/me').send({ isPublicProfile: true });

    const publicRes = await request(app).get('/api/v1/public/profile/neha_codes');
    expect(publicRes.status).toBe(200);
    expect(publicRes.body.profile.username).toBe('neha_codes');
    expect(publicRes.body.profile.email).toBeUndefined();
    expect(publicRes.body.profile.problems).toBeUndefined();
    expect(publicRes.body.profile.stats.summary.totalProblems).toBe(1);
  });
});

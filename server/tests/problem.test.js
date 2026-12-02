const request = require('supertest');
const app = require('../src/app');
const Problem = require('../src/models/Problem');

async function registerAgent(overrides = {}) {
  const agent = request.agent(app);
  const payload = {
    name: 'Test User',
    email: 'user1@example.com',
    username: 'user_one',
    password: 'Password123!',
    ...overrides,
  };
  await agent.post('/api/v1/auth/register').send(payload);
  return agent;
}

describe('Problems API (/api/v1/problems)', () => {
  it('blocks unauthenticated requests with 401', async () => {
    const res = await request(app).get('/api/v1/problems');
    expect(res.status).toBe(401);
  });

  it('creates, reads, updates, and deletes a problem', async () => {
    const agent = await registerAgent();

    const createRes = await agent.post('/api/v1/problems').send({
      title: 'Two Sum',
      link: 'https://leetcode.com/problems/two-sum/',
      platform: 'LeetCode',
      topics: ['Arrays', 'Hash-Map'],
      difficulty: 'Easy',
      notes: 'Use a hash map for O(n) lookup.',
      confidence: 4,
    });

    expect(createRes.status).toBe(201);
    expect(createRes.body.problem.topics).toEqual(['arrays', 'hash-map']);
    const problemId = createRes.body.problem._id;

    const getRes = await agent.get(`/api/v1/problems/${problemId}`);
    expect(getRes.status).toBe(200);
    expect(getRes.body.problem.title).toBe('Two Sum');

    const patchRes = await agent
      .patch(`/api/v1/problems/${problemId}`)
      .send({ confidence: 5, notes: 'Updated notes' });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.problem.confidence).toBe(5);

    const deleteRes = await agent.delete(`/api/v1/problems/${problemId}`);
    expect(deleteRes.status).toBe(200);

    const afterDeleteRes = await agent.get(`/api/v1/problems/${problemId}`);
    expect(afterDeleteRes.status).toBe(404);
  });

  it('prevents IDOR: another user cannot read, update, or delete my problem', async () => {
    const userA = await registerAgent({ email: 'a@example.com', username: 'user_a' });
    const userB = await registerAgent({ email: 'b@example.com', username: 'user_b' });

    const created = await userA.post('/api/v1/problems').send({
      title: 'LRU Cache',
      difficulty: 'Medium',
      confidence: 2,
    });
    const problemId = created.body.problem._id;

    const readByB = await userB.get(`/api/v1/problems/${problemId}`);
    const patchByB = await userB.patch(`/api/v1/problems/${problemId}`).send({ title: 'Hacked' });
    const deleteByB = await userB.delete(`/api/v1/problems/${problemId}`);

    expect(readByB.status).toBe(404);
    expect(patchByB.status).toBe(404);
    expect(deleteByB.status).toBe(404);
  });

  it('supports search, filtering, and pagination', async () => {
    const agent = await registerAgent();

    await agent.post('/api/v1/problems').send({
      title: 'Binary Search',
      platform: 'LeetCode',
      topics: ['binary-search'],
      difficulty: 'Easy',
      confidence: 4,
    });
    await agent.post('/api/v1/problems').send({
      title: 'Merge K Sorted Lists',
      platform: 'LeetCode',
      topics: ['heap', 'linked-list'],
      difficulty: 'Hard',
      confidence: 2,
    });
    await agent.post('/api/v1/problems').send({
      title: 'Dijkstra Shortest Path',
      platform: 'GFG',
      topics: ['graphs'],
      difficulty: 'Medium',
      confidence: 3,
    });

    // Search + filter
    const filtered = await agent.get('/api/v1/problems?difficulty=Hard&platform=LeetCode');
    expect(filtered.status).toBe(200);
    expect(filtered.body.problems).toHaveLength(1);
    expect(filtered.body.problems[0].title).toBe('Merge K Sorted Lists');

    const searched = await agent.get('/api/v1/problems?q=dijkstra');
    expect(searched.status).toBe(200);
    expect(searched.body.problems).toHaveLength(1);

    // Pagination
    const page1 = await agent.get('/api/v1/problems?page=1&limit=2');
    expect(page1.status).toBe(200);
    expect(page1.body.problems).toHaveLength(2);
    expect(page1.body.pagination.total).toBe(3);
    expect(page1.body.pagination.totalPages).toBe(2);
  });

  it('imports problems from CSV and JSON and rejects malformed rows', async () => {
    const agent = await registerAgent();

    const csvText = [
      'title,link,platform,topics,difficulty,notes,confidence',
      '"Valid Parentheses",https://leetcode.com/problems/valid-parentheses/,leetcode,"stack;strings",easy,"Use a stack",4',
      '"Word Ladder",,gfg,"graphs,bfs",hard,"BFS shortest path",2',
    ].join('\n');

    const csvRes = await agent.post('/api/v1/problems/import').send({
      format: 'csv',
      content: csvText,
    });
    expect(csvRes.status).toBe(201);
    expect(csvRes.body.importedCount).toBe(2);

    const jsonRes = await agent.post('/api/v1/problems/import').send({
      format: 'json',
      problems: [
        { title: 'Climbing Stairs', difficulty: 'Easy', topics: ['dp'], confidence: 5 },
      ],
    });
    expect(jsonRes.status).toBe(201);
    expect(jsonRes.body.importedCount).toBe(1);

    const badRes = await agent.post('/api/v1/problems/import').send({
      format: 'json',
      problems: [{ title: 'Broken Row', difficulty: 'Impossible', confidence: 99 }],
    });
    expect(badRes.status).toBe(400);
    expect(badRes.body.success).toBe(false);
    expect(badRes.body.errors.length).toBeGreaterThanOrEqual(2);
  });

  it('lists due problems and reschedules + updates streak on revise', async () => {
    const agent = await registerAgent();

    const p1 = await agent.post('/api/v1/problems').send({
      title: 'Coin Change',
      difficulty: 'Medium',
      topics: ['dp'],
      confidence: 2,
    });
    const p2 = await agent.post('/api/v1/problems').send({
      title: 'Binary Tree Level Order',
      difficulty: 'Easy',
      topics: ['trees'],
      confidence: 5,
    });

    // Newly created problems are scheduled in the future, so due list should be empty
    const emptyDue = await agent.get('/api/v1/problems/due');
    expect(emptyDue.status).toBe(200);
    expect(emptyDue.body.count).toBe(0);

    // Backdate p1 so it is due today
    const pastDate = new Date(Date.now() - 2 * 60 * 60 * 1000);
    await Problem.findByIdAndUpdate(p1.body.problem._id, { nextRevisionAt: pastDate });

    const dueRes = await agent.get('/api/v1/problems/due');
    expect(dueRes.status).toBe(200);
    expect(dueRes.body.count).toBe(1);
    expect(dueRes.body.problems[0]._id).toBe(p1.body.problem._id);

    // Mark p1 as revised ('easy')
    const reviseRes = await agent
      .post(`/api/v1/problems/${p1.body.problem._id}/revise`)
      .send({ outcome: 'easy' });

    expect(reviseRes.status).toBe(200);
    expect(reviseRes.body.problem.revisionHistory).toHaveLength(1);
    expect(reviseRes.body.problem.revisionHistory[0].outcome).toBe('easy');
    expect(reviseRes.body.problem.intervalIndex).toBe(1); // Guardrail: 3 days
    expect(reviseRes.body.streak.currentStreak).toBe(1);

    // After revising, due list is empty again (and p2 was never due)
    const afterDue = await agent.get('/api/v1/problems/due');
    expect(afterDue.body.count).toBe(0);
    expect(p2.body.problem.intervalIndex).toBe(2); // Initial confidence 5 -> 7 days
  });
});

// Integration tests: real Express app + real MongoDB (in-memory by default).
// Set TEST_MONGODB_URI to run against your own MongoDB instead of downloading
// an in-memory binary (use a throwaway database: the collection is wiped).
process.env.NODE_ENV = 'test';

const { describe, it, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const request = require('supertest');

const app = require('../src/app');
const Application = require('../src/models/Application');

let memoryServer;

before(async () => {
  let uri = process.env.TEST_MONGODB_URI;
  if (!uri) {
    const { MongoMemoryServer } = require('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    uri = memoryServer.getUri();
  }
  await mongoose.connect(uri);
});

after(async () => {
  await mongoose.disconnect();
  if (memoryServer) await memoryServer.stop();
});

beforeEach(async () => {
  await Application.deleteMany({});
});

const valid = (overrides = {}) => ({ company: 'Acme', role: 'Developer Intern', ...overrides });
const seed = (docs) => Application.insertMany(docs.map((d) => valid(d)));

describe('GET /api/health', () => {
  it('reports the API and database status', async () => {
    const res = await request(app).get('/api/health').expect(200);
    assert.equal(res.body.status, 'ok');
    assert.equal(res.body.database, 'connected');
  });
});

describe('POST /api/applications', () => {
  it('creates an application with defaults', async () => {
    const res = await request(app).post('/api/applications').send(valid()).expect(201);
    assert.equal(res.body.data.company, 'Acme');
    assert.equal(res.body.data.status, 'applied');
    assert.equal(res.body.data.priority, 'medium');
    assert.ok(res.body.data.id);
    assert.equal(res.body.data._id, undefined);
    assert.equal(await Application.countDocuments(), 1);
  });

  it('returns 400 with field details when required fields are missing', async () => {
    const res = await request(app).post('/api/applications').send({}).expect(400);
    assert.equal(res.body.error.message, 'Validation failed');
    assert.ok(res.body.error.details.company);
    assert.ok(res.body.error.details.role);
    assert.equal(await Application.countDocuments(), 0);
  });

  it('rejects invalid enum, URL and date values', async () => {
    const res = await request(app)
      .post('/api/applications')
      .send(valid({ status: 'hired', jobUrl: 'nope', appliedDate: '2024-02-31' }))
      .expect(400);
    assert.ok(res.body.error.details.status);
    assert.ok(res.body.error.details.jobUrl);
    assert.ok(res.body.error.details.appliedDate);
  });

  it('ignores fields that are not part of the schema', async () => {
    const res = await request(app)
      .post('/api/applications')
      .send(valid({ isAdmin: true, _id: '507f1f77bcf86cd799439011' }))
      .expect(201);
    assert.notEqual(res.body.data.id, '507f1f77bcf86cd799439011');
    assert.equal(res.body.data.isAdmin, undefined);
  });

  it('returns 400 for malformed JSON', async () => {
    const res = await request(app)
      .post('/api/applications')
      .set('Content-Type', 'application/json')
      .send('{"company": ')
      .expect(400);
    assert.equal(res.body.error.message, 'Malformed JSON in request body');
  });

  it('returns 413 for oversized bodies', async () => {
    const res = await request(app)
      .post('/api/applications')
      .send(valid({ notes: 'x'.repeat(20000) }))
      .expect(413);
    assert.ok(res.body.error.message);
  });
});

describe('POST /api/applications - followUpDate', () => {
  it('creates an application with followUpDate set to a valid date', async () => {
    const res = await request(app).post('/api/applications').send(
      valid({ followUpDate: '2025-06-15' })
    ).expect(201);
    assert.equal(res.body.data.followUpDate.slice(0, 10), '2025-06-15');
    assert.equal(await Application.countDocuments(), 1);
  });

  it('rejects an impossible followUpDate with 400', async () => {
    const res = await request(app)
      .post('/api/applications')
      .send({ company: 'A', role: 'B', followUpDate: '2024-02-31' })
      .expect(400);
    assert.ok(res.body.error.details.followUpDate);
  });

  it('allows empty/null followUpDate (no date stored)', async () => {
    const res = await request(app).post('/api/applications').send({
      company: 'A', role: 'B', followUpDate: '',
    }).expect(201);
    assert.equal(res.body.data.followUpDate, null);
  });

  it('updates followUpDate on PATCH', async () => {
    const [doc] = await seed([{ company: 'Acme', role: 'Dev' }]);
    const res = await request(app).patch(`/api/applications/${doc.id}`).send({ followUpDate: '2025-07-01' }).expect(200);
    assert.equal(res.body.data.followUpDate.slice(0, 10), '2025-07-01');
  });

  it('clears followUpDate by setting null on PATCH', async () => {
    const [doc] = await seed([{ company: 'Acme', role: 'Dev', followUpDate: '2025-05-20' }]);
    const res = await request(app).patch(`/api/applications/${doc.id}`).send({ followUpDate: null }).expect(200);
    assert.equal(res.body.data.followUpDate, null);
  });
});

describe('GET /api/applications', () => {
  it('returns an empty page when there is no data', async () => {
    const res = await request(app).get('/api/applications').expect(200);
    assert.deepEqual(res.body.data, []);
    assert.deepEqual(res.body.meta, { total: 0, page: 1, limit: 10, pages: 1 });
  });

  it('paginates results', async () => {
    await seed(Array.from({ length: 12 }, (_, i) => ({ company: `Company ${i}` })));
    const page1 = await request(app).get('/api/applications?limit=5&page=1').expect(200);
    const page3 = await request(app).get('/api/applications?limit=5&page=3').expect(200);
    assert.equal(page1.body.data.length, 5);
    assert.equal(page3.body.data.length, 2);
    assert.deepEqual(page1.body.meta, { total: 12, page: 1, limit: 5, pages: 3 });
  });

  it('filters by status and priority', async () => {
    await seed([
      { company: 'A', status: 'offer', priority: 'high' },
      { company: 'B', status: 'offer', priority: 'low' },
      { company: 'C', status: 'rejected', priority: 'high' },
    ]);
    const res = await request(app).get('/api/applications?status=offer&priority=high').expect(200);
    assert.equal(res.body.data.length, 1);
    assert.equal(res.body.data[0].company, 'A');
  });

  it('searches company, role and location case-insensitively', async () => {
    await seed([
      { company: 'Google', role: 'SWE' },
      { company: 'Initech', role: 'Backend Engineer' },
      { company: 'Globex', role: 'QA', location: 'Googleplex' },
    ]);
    const res = await request(app).get('/api/applications?search=GOOGLE').expect(200);
    assert.deepEqual(res.body.data.map((d) => d.company).sort(), ['Globex', 'Google']);
  });

  it('treats regex characters in search literally instead of crashing', async () => {
    await seed([{ company: 'C++ Labs' }, { company: 'Plain Co' }]);
    const res = await request(app).get('/api/applications?search=C%2B%2B').expect(200);
    assert.equal(res.body.data.length, 1);
    assert.equal(res.body.data[0].company, 'C++ Labs');
    await request(app).get('/api/applications?search=(').expect(200);
  });

  it('sorts by company ascending', async () => {
    await seed([{ company: 'Zeta' }, { company: 'Alpha' }, { company: 'Mid' }]);
    const res = await request(app).get('/api/applications?sortBy=company&order=asc').expect(200);
    assert.deepEqual(res.body.data.map((d) => d.company), ['Alpha', 'Mid', 'Zeta']);
  });

  it('rejects NoSQL operator injection in the query string', async () => {
    await seed([{ company: 'A', status: 'applied' }]);
    const res = await request(app).get('/api/applications?status[$ne]=applied').expect(400);
    assert.equal(res.body.error.message, 'Invalid query parameters');
  });

  it('rejects invalid paging parameters', async () => {
    await request(app).get('/api/applications?page=0').expect(400);
    await request(app).get('/api/applications?limit=999').expect(400);
    await request(app).get('/api/applications?sortBy=secret').expect(400);
  });
});

describe('GET /api/applications/:id', () => {
  it('returns one application', async () => {
    const [doc] = await seed([{ company: 'Solo' }]);
    const res = await request(app).get(`/api/applications/${doc.id}`).expect(200);
    assert.equal(res.body.data.company, 'Solo');
  });

  it('returns 404 for an unknown id', async () => {
    await request(app).get('/api/applications/507f1f77bcf86cd799439011').expect(404);
  });

  it('returns 400 for a malformed id', async () => {
    const res = await request(app).get('/api/applications/not-an-id').expect(400);
    assert.equal(res.body.error.message, 'Invalid application id');
  });
});

describe('PATCH /api/applications/:id', () => {
  it('updates only the supplied fields', async () => {
    const [doc] = await seed([{ company: 'Keep', status: 'applied', notes: 'old' }]);
    const res = await request(app)
      .patch(`/api/applications/${doc.id}`)
      .send({ status: 'interview' })
      .expect(200);
    assert.equal(res.body.data.status, 'interview');
    assert.equal(res.body.data.company, 'Keep');
    assert.equal(res.body.data.notes, 'old');
  });

  it('can clear the applied date', async () => {
    const [doc] = await seed([{ appliedDate: new Date('2025-01-10') }]);
    const res = await request(app)
      .patch(`/api/applications/${doc.id}`)
      .send({ appliedDate: null })
      .expect(200);
    assert.equal(res.body.data.appliedDate, null);
  });

  it('validates the update body', async () => {
    const [doc] = await seed([{}]);
    await request(app).patch(`/api/applications/${doc.id}`).send({ status: 'bogus' }).expect(400);
    await request(app).patch(`/api/applications/${doc.id}`).send({}).expect(400);
    await request(app).patch(`/api/applications/${doc.id}`).send({ company: '' }).expect(400);
  });

  it('returns 404 when the application does not exist', async () => {
    await request(app)
      .patch('/api/applications/507f1f77bcf86cd799439011')
      .send({ status: 'offer' })
      .expect(404);
  });
});

describe('DELETE /api/applications/:id', () => {
  it('deletes and then returns 404 on a repeat', async () => {
    const [doc] = await seed([{}]);
    await request(app).delete(`/api/applications/${doc.id}`).expect(204);
    assert.equal(await Application.countDocuments(), 0);
    await request(app).delete(`/api/applications/${doc.id}`).expect(404);
  });
});

describe('GET /api/applications/stats', () => {
  it('counts applications per status, including zeros', async () => {
    await seed([{ status: 'applied' }, { status: 'applied' }, { status: 'offer' }]);
    const res = await request(app).get('/api/applications/stats').expect(200);
    assert.deepEqual(res.body.data, {
      total: 3,
      byStatus: { wishlist: 0, applied: 2, interview: 0, offer: 1, rejected: 0 },
    });
  });
});

describe('unknown routes', () => {
  it('return a JSON 404', async () => {
    const res = await request(app).get('/api/nope').expect(404);
    assert.match(res.body.error.message, /Route not found/);
  });
});

// Integration tests for the Events API.
//
// The sandbox this was built in cannot reach a live MongoDB instance,
// so the Event model is mocked at the module level. This still exercises
// the REAL Express app: routing, middleware (auth, RBAC, validation),
// and controller logic — only the actual database driver call is stubbed out.
// Run these again against a real database as a final smoke test (see README).

jest.mock('../models/Event');
jest.mock('../models/Category');
jest.mock('../models/Registration');

const request = require('supertest');
const jwt = require('jsonwebtoken');

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_secret_for_jest';
process.env.JWT_EXPIRES_IN = '1h';

const Event = require('../models/Event');
const User = require('../models/User');
jest.mock('../models/User');

const app = require('../app');

const FAKE_EVENT_ID = '507f1f77bcf86cd799439011';
const FAKE_ADMIN_ID = '507f1f77bcf86cd799439012';
const FAKE_USER_ID = '507f1f77bcf86cd799439013';
const FAKE_CATEGORY_ID = '507f1f77bcf86cd799439014';

const adminToken = jwt.sign({ id: FAKE_ADMIN_ID, role: 'admin' }, process.env.JWT_SECRET);
const userToken = jwt.sign({ id: FAKE_USER_ID, role: 'user' }, process.env.JWT_SECRET);

const sampleEvent = {
  _id: FAKE_EVENT_ID,
  title: 'Test Concert',
  description: 'A test event description',
  date: new Date('2026-12-01'),
  location: 'Test Venue',
  city: 'Cairo',
  price: 10,
  capacity: 100,
  category: FAKE_CATEGORY_ID,
  organizer: FAKE_ADMIN_ID,
};

// Helper to build a chainable mongoose-query-like mock (supports .populate().sort() etc.)
function buildQueryMock(resolvedValue) {
  const query = {};
  ['populate', 'sort', 'skip', 'limit', 'select'].forEach((method) => {
    query[method] = jest.fn().mockReturnValue(query);
  });
  query.then = (resolve) => Promise.resolve(resolvedValue).then(resolve);
  query.catch = (reject) => Promise.resolve(resolvedValue).catch(reject);
  return query;
}

beforeEach(() => {
  jest.clearAllMocks();

  // requireAuth looks up the user by id — stub it to return an admin or user
  User.findById = jest.fn().mockImplementation((id) => {
    if (id === FAKE_ADMIN_ID) {
      return Promise.resolve({ _id: FAKE_ADMIN_ID, id: FAKE_ADMIN_ID, role: 'admin', name: 'Admin' });
    }
    if (id === FAKE_USER_ID) {
      return Promise.resolve({ _id: FAKE_USER_ID, id: FAKE_USER_ID, role: 'user', name: 'Regular User' });
    }
    return Promise.resolve(null);
  });
});

describe('Events API — GET /api/events', () => {
  test('returns 200 and a list of events', async () => {
    Event.find = jest.fn().mockReturnValue(buildQueryMock([sampleEvent]));
    Event.countDocuments = jest.fn().mockResolvedValue(1);

    const res = await request(app).get('/api/events');

    expect(res.statusCode).toBe(200);
    expect(res.body.status).toBe('success');
    expect(res.body.data.events).toHaveLength(1);
    expect(res.body.pagination).toEqual(
      expect.objectContaining({ total: 1, page: 1, limit: 10, totalPages: 1 })
    );
  });
});

describe('Events API — GET /api/events/:id', () => {
  test('returns 200 and the event when found', async () => {
    Event.findById = jest.fn().mockReturnValue(buildQueryMock(sampleEvent));

    const res = await request(app).get(`/api/events/${FAKE_EVENT_ID}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.data.event.title).toBe('Test Concert');
  });

  test('returns 404 when the event does not exist', async () => {
    Event.findById = jest.fn().mockReturnValue(buildQueryMock(null));

    const res = await request(app).get(`/api/events/${FAKE_EVENT_ID}`);

    expect(res.statusCode).toBe(404);
    expect(res.body.status).toBe('fail');
  });
});

describe('Events API — POST /api/events (create)', () => {
  const validPayload = {
    title: 'New Event',
    description: 'Description here',
    date: '2026-12-01',
    location: 'Venue',
    city: 'Cairo',
    price: 20,
    capacity: 50,
    category: FAKE_CATEGORY_ID,
  };

  test('rejects requests with no auth token (401)', async () => {
    const res = await request(app).post('/api/events').send(validPayload);
    expect(res.statusCode).toBe(401);
  });

  test('rejects non-admin users (403)', async () => {
    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${userToken}`)
      .send(validPayload);

    expect(res.statusCode).toBe(403);
  });

  test('rejects invalid payloads with 422 and a list of errors', async () => {
    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ title: '' }); // missing required fields

    expect(res.statusCode).toBe(422);
    expect(res.body.status).toBe('fail');
    expect(Array.isArray(res.body.errors)).toBe(true);
    expect(res.body.errors.length).toBeGreaterThan(0);
  });

  test('creates an event when admin sends a valid payload (201)', async () => {
    Event.create = jest.fn().mockResolvedValue({ ...sampleEvent, ...validPayload });

    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(validPayload);

    expect(res.statusCode).toBe(201);
    expect(res.body.status).toBe('success');
    expect(Event.create).toHaveBeenCalledTimes(1);
  });
});

describe('Events API — PATCH /api/events/:id (update)', () => {
  test('rejects non-admin users (403)', async () => {
    const res = await request(app)
      .patch(`/api/events/${FAKE_EVENT_ID}`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ title: 'Updated' });

    expect(res.statusCode).toBe(403);
  });

  test('allows admin to update an event (200)', async () => {
    Event.findByIdAndUpdate = jest
      .fn()
      .mockReturnValue(buildQueryMock({ ...sampleEvent, title: 'Updated Title' }));

    const res = await request(app)
      .patch(`/api/events/${FAKE_EVENT_ID}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ title: 'Updated Title' });

    expect(res.statusCode).toBe(200);
    expect(res.body.data.event.title).toBe('Updated Title');
  });
});

describe('Events API — DELETE /api/events/:id', () => {
  test('rejects non-admin users (403)', async () => {
    const res = await request(app)
      .delete(`/api/events/${FAKE_EVENT_ID}`)
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.statusCode).toBe(403);
  });

  test('allows admin to delete an event (204)', async () => {
    const Registration = require('../models/Registration');
    Event.findByIdAndDelete = jest.fn().mockResolvedValue(sampleEvent);
    Registration.deleteMany = jest.fn().mockResolvedValue({ deletedCount: 0 });

    const res = await request(app)
      .delete(`/api/events/${FAKE_EVENT_ID}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.statusCode).toBe(204);
  });
});

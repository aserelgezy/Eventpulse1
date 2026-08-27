jest.mock('../models/Event');
jest.mock('../models/Registration');
jest.mock('../models/User');

const request = require('supertest');
const jwt = require('jsonwebtoken');

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_secret_for_jest';

const Event = require('../models/Event');
const Registration = require('../models/Registration');
const User = require('../models/User');
const app = require('../app');

const FAKE_EVENT_ID = '507f1f77bcf86cd799439011';
const FAKE_USER_ID = '507f1f77bcf86cd799439013';

const userToken = jwt.sign({ id: FAKE_USER_ID, role: 'user' }, process.env.JWT_SECRET);

beforeEach(() => {
  jest.clearAllMocks();
  User.findById = jest.fn().mockResolvedValue({ _id: FAKE_USER_ID, id: FAKE_USER_ID, role: 'user' });
});

describe('Registrations API — POST /api/registrations', () => {
  test('rejects when the event is already at full capacity', async () => {
    Event.findById = jest.fn().mockResolvedValue({ _id: FAKE_EVENT_ID, capacity: 2 });
    Registration.findOne = jest.fn().mockResolvedValue(null); // not already registered
    Registration.countDocuments = jest.fn().mockResolvedValue(2); // already full

    const res = await request(app)
      .post('/api/registrations')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ event: FAKE_EVENT_ID });

    expect(res.statusCode).toBe(400);
    expect(res.body.message).toMatch(/capacity/i);
  });

  test('rejects duplicate registration for the same event', async () => {
    Event.findById = jest.fn().mockResolvedValue({ _id: FAKE_EVENT_ID, capacity: 100 });
    Registration.findOne = jest.fn().mockResolvedValue({ _id: 'existing-reg' }); // already registered

    const res = await request(app)
      .post('/api/registrations')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ event: FAKE_EVENT_ID });

    expect(res.statusCode).toBe(400);
    expect(res.body.message).toMatch(/already registered/i);
  });

  test('creates a registration when capacity is available and no duplicate exists', async () => {
    Event.findById = jest.fn().mockResolvedValue({ _id: FAKE_EVENT_ID, capacity: 100 });
    Registration.findOne = jest.fn().mockResolvedValue(null);
    Registration.countDocuments = jest.fn().mockResolvedValue(5);

    const populateMock = jest.fn().mockResolvedValue({
      _id: 'new-reg-id',
      user: FAKE_USER_ID,
      event: FAKE_EVENT_ID,
      status: 'confirmed',
    });
    Registration.create = jest.fn().mockResolvedValue({ populate: populateMock });

    const res = await request(app)
      .post('/api/registrations')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ event: FAKE_EVENT_ID });

    expect(res.statusCode).toBe(201);
    expect(Registration.create).toHaveBeenCalledWith(
      expect.objectContaining({ user: FAKE_USER_ID, event: FAKE_EVENT_ID })
    );
  });
});

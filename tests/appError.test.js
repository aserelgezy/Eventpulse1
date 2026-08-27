const AppError = require('../utils/AppError');

describe('AppError', () => {
  test('creates an error with the given message and statusCode', () => {
    const err = new AppError('Something went wrong', 400);

    expect(err).toBeInstanceOf(Error);
    expect(err.message).toBe('Something went wrong');
    expect(err.statusCode).toBe(400);
  });

  test('sets status to "fail" for 4xx status codes', () => {
    const err = new AppError('Bad request', 400);
    expect(err.status).toBe('fail');
  });

  test('sets status to "error" for 5xx status codes', () => {
    const err = new AppError('Server exploded', 500);
    expect(err.status).toBe('error');
  });

  test('marks the error as operational', () => {
    const err = new AppError('Operational issue', 404);
    expect(err.isOperational).toBe(true);
  });

  test('captures a stack trace', () => {
    const err = new AppError('Trace me', 500);
    expect(err.stack).toBeDefined();
    expect(typeof err.stack).toBe('string');
  });
});

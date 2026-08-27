const asyncHandler = require('../utils/asyncHandler');

describe('asyncHandler', () => {
  test('calls the wrapped function with req, res, next on success', async () => {
    const req = {};
    const res = {};
    const next = jest.fn();

    const handler = asyncHandler(async (req, res, next) => {
      res.called = true;
    });

    await handler(req, res, next);

    expect(res.called).toBe(true);
    expect(next).not.toHaveBeenCalled();
  });

  test('forwards a rejected promise / thrown error to next()', async () => {
    const req = {};
    const res = {};
    const next = jest.fn();
    const testError = new Error('Something broke');

    const handler = asyncHandler(async () => {
      throw testError;
    });

    await handler(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(next).toHaveBeenCalledWith(testError);
  });

  test('does not swallow synchronous return values on success', async () => {
    const req = {};
    const res = { json: jest.fn() };
    const next = jest.fn();

    const handler = asyncHandler(async (req, res) => {
      res.json({ ok: true });
    });

    await handler(req, res, next);

    expect(res.json).toHaveBeenCalledWith({ ok: true });
    expect(next).not.toHaveBeenCalled();
  });
});

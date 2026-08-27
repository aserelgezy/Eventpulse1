// Wraps async controller functions so we don't have to write try/catch
// in every single controller. Any rejected promise is forwarded to
// Express's error-handling middleware via next(err).
const asyncHandler = (fn) => {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

module.exports = asyncHandler;

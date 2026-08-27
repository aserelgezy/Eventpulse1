const AppError = require('../utils/AppError');

// Restricts access to specific roles. Must be used AFTER requireAuth,
// since it relies on req.user being already set.
// Usage: requireRole('admin') or requireRole('admin', 'organizer')
const requireRole = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError('You must be logged in to perform this action', 401));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError('You do not have permission to perform this action', 403)
      );
    }

    next();
  };
};

module.exports = requireRole;

const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

// Protects routes: verifies the JWT sent in the Authorization header
// (format: "Bearer <token>") and attaches the authenticated user to req.user.
const requireAuth = asyncHandler(async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return next(new AppError('You are not logged in. Please log in to access this resource', 401));
  }

  // Verify token. jwt.verify throws for expired/invalid/tampered tokens,
  // which asyncHandler forwards to the global error handler as a 500 by default,
  // so we explicitly catch it here to return a proper 401 instead.
  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (err) {
    return next(new AppError('Invalid or expired token. Please log in again', 401));
  }

  // Make sure the user still exists (wasn't deleted after the token was issued)
  const currentUser = await User.findById(decoded.id);
  if (!currentUser) {
    return next(new AppError('The user belonging to this token no longer exists', 401));
  }

  // Attach user data to the request object for use in later middleware/controllers
  req.user = currentUser;
  next();
});

module.exports = requireAuth;

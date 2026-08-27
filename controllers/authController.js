const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const signToken = require('../utils/signToken');

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
exports.register = asyncHandler(async (req, res, next) => {
  const { name, email, password, role } = req.body;

  if (!name || !email || !password) {
    return next(new AppError('Name, email, and password are required', 400));
  }

  // Prevent duplicate email registrations
  const existingUser = await User.findOne({ email: email.toLowerCase() });
  if (existingUser) {
    return next(new AppError('An account with this email already exists', 400));
  }

  // Only allow 'user' or 'organizer' via public registration.
  // Admin accounts should be created via the seed script or by an existing admin,
  // never self-assigned through a public endpoint.
  const allowedRoles = ['user', 'organizer'];
  const safeRole = allowedRoles.includes(role) ? role : 'user';

  // Password gets hashed automatically by the User model's pre('save') hook
  const newUser = await User.create({
    name,
    email,
    password,
    role: safeRole,
  });

  const token = signToken(newUser._id, newUser.role);

  res.status(201).json({
    status: 'success',
    token,
    data: {
      user: {
        id: newUser._id,
        name: newUser.name,
        email: newUser.email,
        role: newUser.role,
      },
    },
  });
});

// @desc    Log in an existing user
// @route   POST /api/auth/login
// @access  Public
exports.login = asyncHandler(async (req, res, next) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return next(new AppError('Please provide email and password', 400));
  }

  // password has `select: false` in the schema, so we must explicitly include it
  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');

  if (!user || !(await user.comparePassword(password))) {
    return next(new AppError('Incorrect email or password', 401));
  }

  const token = signToken(user._id, user.role);

  res.status(200).json({
    status: 'success',
    token,
    data: {
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    },
  });
});

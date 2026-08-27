const { body } = require('express-validator');

// ---------- Auth ----------
exports.registerValidation = [
  body('name').trim().notEmpty().withMessage('Name is required')
    .isLength({ min: 2 }).withMessage('Name must be at least 2 characters long'),
  body('email').trim().notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Please provide a valid email address'),
  body('password').notEmpty().withMessage('Password is required')
    .isLength({ min: 6 }).withMessage('Password must be at least 6 characters long'),
  body('role').optional().isIn(['user', 'organizer']).withMessage('Role must be user or organizer'),
];

exports.loginValidation = [
  body('email').trim().notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Please provide a valid email address'),
  body('password').notEmpty().withMessage('Password is required'),
];

// ---------- Events ----------
exports.createEventValidation = [
  body('title').trim().notEmpty().withMessage('Title is required'),
  body('description').trim().notEmpty().withMessage('Description is required'),
  body('date').notEmpty().withMessage('Date is required')
    .isISO8601().withMessage('Date must be a valid date (YYYY-MM-DD)'),
  body('location').trim().notEmpty().withMessage('Location is required'),
  body('city').trim().notEmpty().withMessage('City is required'),
  body('price').notEmpty().withMessage('Price is required')
    .isFloat({ min: 0 }).withMessage('Price must be a number of 0 or more'),
  body('capacity').notEmpty().withMessage('Capacity is required')
    .isInt({ min: 1 }).withMessage('Capacity must be an integer of at least 1'),
  body('category').notEmpty().withMessage('Category is required')
    .isMongoId().withMessage('Category must be a valid ID'),
];

exports.updateEventValidation = [
  body('title').optional().trim().notEmpty().withMessage('Title cannot be empty'),
  body('description').optional().trim().notEmpty().withMessage('Description cannot be empty'),
  body('date').optional().isISO8601().withMessage('Date must be a valid date (YYYY-MM-DD)'),
  body('location').optional().trim().notEmpty().withMessage('Location cannot be empty'),
  body('city').optional().trim().notEmpty().withMessage('City cannot be empty'),
  body('price').optional().isFloat({ min: 0 }).withMessage('Price must be a number of 0 or more'),
  body('capacity').optional().isInt({ min: 1 }).withMessage('Capacity must be an integer of at least 1'),
  body('category').optional().isMongoId().withMessage('Category must be a valid ID'),
];

// ---------- Registrations ----------
exports.createRegistrationValidation = [
  body('event').notEmpty().withMessage('Event ID is required')
    .isMongoId().withMessage('Event must be a valid ID'),
];

const express = require('express');
const { getAllCategories, createCategory } = require('../controllers/categoryController');
const requireAuth = require('../middleware/requireAuth');
const requireRole = require('../middleware/requireRole');
const { body } = require('express-validator');
const handleValidationErrors = require('../middleware/handleValidationErrors');

const router = express.Router();

router
  .route('/')
  .get(getAllCategories)
  .post(
    requireAuth,
    requireRole('admin'),
    [body('name').trim().notEmpty().withMessage('Category name is required')],
    handleValidationErrors,
    createCategory
  );

module.exports = router;

const express = require('express');
const {
  createRegistration,
  getMyRegistrations,
  cancelRegistration,
} = require('../controllers/registrationController');
const requireAuth = require('../middleware/requireAuth');
const { createRegistrationValidation } = require('../middleware/validators');
const handleValidationErrors = require('../middleware/handleValidationErrors');

const router = express.Router();

// All registration routes require the user to be logged in
router.use(requireAuth);

router.get('/my', getMyRegistrations);
router.post('/', createRegistrationValidation, handleValidationErrors, createRegistration);
router.delete('/:id', cancelRegistration);

module.exports = router;

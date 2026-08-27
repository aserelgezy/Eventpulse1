const express = require('express');
const {
  getAllEvents,
  getEvent,
  createEvent,
  updateEvent,
  deleteEvent,
  getEventAnnouncements,
} = require('../controllers/eventController');
const requireAuth = require('../middleware/requireAuth');
const requireRole = require('../middleware/requireRole');
const { createEventValidation, updateEventValidation } = require('../middleware/validators');
const handleValidationErrors = require('../middleware/handleValidationErrors');

const router = express.Router();

// Public routes — anyone can view events
router
  .route('/')
  .get(getAllEvents)
  .post(requireAuth, requireRole('admin'), createEventValidation, handleValidationErrors, createEvent);

router
  .route('/:id')
  .get(getEvent)
  .patch(requireAuth, requireRole('admin'), updateEventValidation, handleValidationErrors, updateEvent)
  .delete(requireAuth, requireRole('admin'), deleteEvent);

router.get('/:id/announcements', getEventAnnouncements);

module.exports = router;

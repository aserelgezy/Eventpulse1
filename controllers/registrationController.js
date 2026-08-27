const mongoose = require('mongoose');
const Registration = require('../models/Registration');
const Event = require('../models/Event');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

// @desc    Register the logged-in user for a specific event
// @route   POST /api/registrations
// @access  Private (any authenticated user)
exports.createRegistration = asyncHandler(async (req, res, next) => {
  const { event: eventId } = req.body;

  const event = await Event.findById(eventId);
  if (!event) {
    return next(new AppError('No event found with that ID', 404));
  }

  // Prevent double registration (also enforced at the DB level via a unique index,
  // but we check here first to return a clear, specific error message).
  const existingRegistration = await Registration.findOne({
    user: req.user.id,
    event: eventId,
    status: { $ne: 'cancelled' },
  });
  if (existingRegistration) {
    return next(new AppError('You are already registered for this event', 400));
  }

  // Capacity check: count active (non-cancelled) registrations for this event
  const activeRegistrationsCount = await Registration.countDocuments({
    event: eventId,
    status: { $ne: 'cancelled' },
  });

  if (activeRegistrationsCount >= event.capacity) {
    return next(
      new AppError('This event has reached full capacity. Registration is closed.', 400)
    );
  }

  try {
    const registration = await Registration.create({
      user: req.user.id,
      event: eventId,
      status: 'confirmed',
    });

    const populatedRegistration = await registration.populate([
      { path: 'event', select: 'title date location city capacity' },
      { path: 'user', select: 'name email' },
    ]);

    res.status(201).json({
      status: 'success',
      data: { registration: populatedRegistration },
    });
  } catch (err) {
    // Race-condition safety net: the unique index on {user, event} rejects
    // a duplicate insert even if two requests slip past the check above.
    if (err.code === 11000) {
      return next(new AppError('You are already registered for this event', 400));
    }
    throw err;
  }
});

// @desc    Get all registrations belonging to the logged-in user
// @route   GET /api/registrations/my
// @access  Private
exports.getMyRegistrations = asyncHandler(async (req, res, next) => {
  const registrations = await Registration.find({ user: req.user.id })
    .populate({
      path: 'event',
      select: 'title description date location city price capacity category',
      populate: { path: 'category', select: 'name' },
    })
    .sort('-createdAt');

  res.status(200).json({
    status: 'success',
    results: registrations.length,
    data: { registrations },
  });
});

// @desc    Cancel a registration (only if it belongs to the logged-in user)
// @route   DELETE /api/registrations/:id
// @access  Private
exports.cancelRegistration = asyncHandler(async (req, res, next) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return next(new AppError('Invalid registration ID', 400));
  }

  const registration = await Registration.findById(req.params.id);

  if (!registration) {
    return next(new AppError('No registration found with that ID', 404));
  }

  // Ownership check — a user can only cancel their own registration
  if (registration.user.toString() !== req.user.id.toString()) {
    return next(new AppError('You can only cancel your own registration', 403));
  }

  await Registration.findByIdAndDelete(req.params.id);

  res.status(204).json({
    status: 'success',
    data: null,
  });
});

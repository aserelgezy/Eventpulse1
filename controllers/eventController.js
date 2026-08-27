const Event = require('../models/Event');
const Registration = require('../models/Registration');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

// @desc    Get all events with filtering, pagination, sorting, and search
// @route   GET /api/events
// @query   category, city, startDate, endDate, search, page, limit, sortBy
// @access  Public
exports.getAllEvents = asyncHandler(async (req, res, next) => {
  const { category, city, startDate, endDate, search, sortBy } = req.query;

  // ---- Build filter object ----
  const filter = {};

  if (category) {
    filter.category = category;
  }

  if (city) {
    filter.city = { $regex: city, $options: 'i' };
  }

  if (startDate || endDate) {
    filter.date = {};
    if (startDate) {
      const parsedStart = new Date(startDate);
      if (isNaN(parsedStart)) {
        return next(new AppError('Invalid startDate format. Use YYYY-MM-DD', 400));
      }
      filter.date.$gte = parsedStart;
    }
    if (endDate) {
      const parsedEnd = new Date(endDate);
      if (isNaN(parsedEnd)) {
        return next(new AppError('Invalid endDate format. Use YYYY-MM-DD', 400));
      }
      filter.date.$lte = parsedEnd;
    }
  }

  if (search) {
    filter.$or = [
      { title: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } },
    ];
  }

  // ---- Pagination ----
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.max(parseInt(req.query.limit, 10) || 10, 1);
  const skip = (page - 1) * limit;

  // ---- Sorting by number of registrations requires an aggregation pipeline,
  // since "registrations" is not a field stored directly on Event. ----
  if (sortBy === 'registrations') {
    const basePipeline = [
      { $match: filter },
      {
        $lookup: {
          from: 'registrations',
          localField: '_id',
          foreignField: 'event',
          as: 'registrations',
        },
      },
      { $addFields: { registrationsCount: { $size: '$registrations' } } },
      { $sort: { registrationsCount: -1 } },
    ];

    const [events, totalResult] = await Promise.all([
      Event.aggregate([
        ...basePipeline,
        { $skip: skip },
        { $limit: limit },
        { $project: { registrations: 0 } },
        {
          $lookup: {
            from: 'categories',
            localField: 'category',
            foreignField: '_id',
            as: 'category',
          },
        },
        { $unwind: { path: '$category', preserveNullAndEmptyArrays: true } },
        {
          $lookup: {
            from: 'users',
            localField: 'organizer',
            foreignField: '_id',
            as: 'organizer',
          },
        },
        { $unwind: { path: '$organizer', preserveNullAndEmptyArrays: true } },
      ]),
      Event.aggregate([{ $match: filter }, { $count: 'total' }]),
    ]);

    const total = totalResult[0] ? totalResult[0].total : 0;

    return res.status(200).json({
      status: 'success',
      results: events.length,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 0,
      },
      data: { events },
    });
  }

  // ---- Default sorting (date or newest first) ----
  let sort = '-createdAt';
  if (sortBy === 'date') sort = 'date';
  else if (sortBy === '-date') sort = '-date';

  const [events, total] = await Promise.all([
    Event.find(filter)
      .populate('category', 'name description')
      .populate('organizer', 'name email')
      .sort(sort)
      .skip(skip)
      .limit(limit),
    Event.countDocuments(filter),
  ]);

  res.status(200).json({
    status: 'success',
    results: events.length,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 0,
    },
    data: { events },
  });
});

// @desc    Get a single event by id (with full category details populated)
// @route   GET /api/events/:id
// @access  Public
exports.getEvent = asyncHandler(async (req, res, next) => {
  const event = await Event.findById(req.params.id)
    .populate('category', 'name description')
    .populate('organizer', 'name email');

  if (!event) {
    return next(new AppError('No event found with that ID', 404));
  }

  res.status(200).json({
    status: 'success',
    data: { event },
  });
});

// @desc    Create a new event
// @route   POST /api/events
// @access  Private/Admin
exports.createEvent = asyncHandler(async (req, res, next) => {
  // Automatically set the organizer to the logged-in admin creating the event
  req.body.organizer = req.user.id;

  const event = await Event.create(req.body);

  res.status(201).json({
    status: 'success',
    data: { event },
  });
});

// @desc    Update an existing event
// @route   PATCH /api/events/:id
// @access  Private/Admin
exports.updateEvent = asyncHandler(async (req, res, next) => {
  const event = await Event.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  })
    .populate('category', 'name description')
    .populate('organizer', 'name email');

  if (!event) {
    return next(new AppError('No event found with that ID', 404));
  }

  res.status(200).json({
    status: 'success',
    data: { event },
  });
});

// @desc    Delete an event
// @route   DELETE /api/events/:id
// @access  Private/Admin
exports.deleteEvent = asyncHandler(async (req, res, next) => {
  const event = await Event.findByIdAndDelete(req.params.id);

  if (!event) {
    return next(new AppError('No event found with that ID', 404));
  }

  // Clean up dependent registrations so we don't leave orphaned records
  await Registration.deleteMany({ event: req.params.id });

  res.status(204).json({
    status: 'success',
    data: null,
  });
});

// @desc    Get announcement history for a specific event (Task 5)
// @route   GET /api/events/:id/announcements
// @access  Public
exports.getEventAnnouncements = asyncHandler(async (req, res, next) => {
  const Message = require('../models/Message');

  const event = await Event.findById(req.params.id);
  if (!event) {
    return next(new AppError('No event found with that ID', 404));
  }

  const announcements = await Message.find({ event: req.params.id })
    .sort('createdAt')
    .populate('sender', 'name role');

  res.status(200).json({
    status: 'success',
    results: announcements.length,
    data: { announcements },
  });
});

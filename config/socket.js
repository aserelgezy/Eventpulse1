const jwt = require('jsonwebtoken');
const { Server } = require('socket.io');
const Event = require('../models/Event');
const Registration = require('../models/Registration');
const Message = require('../models/Message');

// Builds the deterministic room name for a given event
const eventRoom = (eventId) => `event:${eventId}`;

function initSocket(httpServer) {
  const io = new Server(httpServer, {
    cors: { origin: '*' },
  });

  // Authenticate every socket connection using the same JWT issued by /api/auth/login
  io.use((socket, next) => {
    const token =
      socket.handshake.auth && socket.handshake.auth.token
        ? socket.handshake.auth.token
        : null;

    if (!token) {
      return next(new Error('Authentication error: token missing'));
    }

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.userId = decoded.id;
      socket.userRole = decoded.role;
      next();
    } catch (err) {
      next(new Error('Authentication error: invalid or expired token'));
    }
  });

  io.on('connection', (socket) => {
    console.log(`Socket connected: ${socket.id} (user ${socket.userId}, role ${socket.userRole})`);

    // Attendee joins the room for an event they are registered for
    socket.on('joinEventRoom', async (eventId, callback) => {
      try {
        const registration = await Registration.findOne({
          user: socket.userId,
          event: eventId,
          status: { $ne: 'cancelled' },
        });

        // Admins may join any event room to send announcements without needing
        // to be "registered" themselves.
        if (!registration && socket.userRole !== 'admin') {
          const errMsg = 'You must be registered for this event to join its room';
          if (typeof callback === 'function') callback({ status: 'error', message: errMsg });
          return;
        }

        socket.join(eventRoom(eventId));
        console.log(`Socket ${socket.id} joined room ${eventRoom(eventId)}`);

        if (typeof callback === 'function') {
          callback({ status: 'success', message: `Joined room for event ${eventId}` });
        }
      } catch (err) {
        if (typeof callback === 'function') {
          callback({ status: 'error', message: 'Could not join event room' });
        }
      }
    });

    socket.on('leaveEventRoom', (eventId) => {
      socket.leave(eventRoom(eventId));
      console.log(`Socket ${socket.id} left room ${eventRoom(eventId)}`);
    });

    // Admin sends an announcement to a specific event room.
    // The announcement is persisted via the Message model, then broadcast
    // ONLY to sockets currently in that event's room.
    socket.on('sendAnnouncement', async ({ eventId, message }, callback) => {
      try {
        if (socket.userRole !== 'admin') {
          const errMsg = 'Only admins can send announcements';
          if (typeof callback === 'function') callback({ status: 'error', message: errMsg });
          return;
        }

        if (!eventId || !message || !message.trim()) {
          const errMsg = 'eventId and a non-empty message are required';
          if (typeof callback === 'function') callback({ status: 'error', message: errMsg });
          return;
        }

        const event = await Event.findById(eventId);
        if (!event) {
          const errMsg = 'No event found with that ID';
          if (typeof callback === 'function') callback({ status: 'error', message: errMsg });
          return;
        }

        const savedMessage = await Message.create({
          sender: socket.userId,
          recipient: event.organizer, // organizer of record; broadcast still targets the room
          event: eventId,
          content: message.trim(),
        });

        const populatedMessage = await savedMessage.populate('sender', 'name role');

        // Broadcast only to members of this specific event's room
        io.to(eventRoom(eventId)).emit('newAnnouncement', {
          _id: populatedMessage._id,
          event: eventId,
          sender: populatedMessage.sender,
          content: populatedMessage.content,
          createdAt: populatedMessage.createdAt,
        });

        if (typeof callback === 'function') {
          callback({ status: 'success', message: 'Announcement sent' });
        }
      } catch (err) {
        if (typeof callback === 'function') {
          callback({ status: 'error', message: 'Could not send announcement' });
        }
      }
    });

    socket.on('disconnect', (reason) => {
      console.log(`Socket disconnected: ${socket.id} (${reason})`);
    });
  });

  return io;
}

module.exports = initSocket;

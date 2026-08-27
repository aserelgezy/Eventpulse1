// Vercel serverless entry point.
// Vercel invokes this file per-request; it wraps our existing Express app.
// Note: Socket.io needs a persistent connection, which standard Vercel
// serverless functions do not provide. Deploy the REST API here, and run
// the Socket.io real-time features on a host that supports long-lived
// connections (Render, Railway, Fly.io, a VPS, etc.) — see README.md.

const dotenv = require('dotenv');
dotenv.config();

const app = require('../app');
const connectDB = require('../config/db');
const mongoose = require('mongoose');

// Reuse the DB connection across warm serverless invocations instead of
// reconnecting on every single request.
let isConnected = false;

module.exports = async (req, res) => {
  if (!isConnected && mongoose.connection.readyState !== 1) {
    try {
      await connectDB();
      isConnected = true;
    } catch (err) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ status: 'error', message: 'Database connection failed' }));
      return;
    }
  }
  return app(req, res);
};

const mongoose = require('mongoose');

// Connects to MongoDB using the connection string stored in .env (MONGO_URI)
// Never hardcode the connection string here — it must always come from process.env
const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI);
    console.log(`MongoDB Connected: ${conn.connection.host}`);
    return conn;
  } catch (error) {
    console.error(`Error connecting to MongoDB: ${error.message}`);
    // Throw instead of process.exit() so this is safe to call from a
    // serverless function (Vercel) as well as a long-running server.
    // The traditional server entry point (server.js) exits the process itself.
    throw error;
  }
};

module.exports = connectDB;

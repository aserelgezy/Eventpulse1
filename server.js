const dotenv = require('dotenv');
dotenv.config();

const http = require('http');
const app = require('./app');
const connectDB = require('./config/db');
const initSocket = require('./config/socket');

const httpServer = http.createServer(app);

// Attach Socket.io to the same HTTP server so it shares the port with the REST API
initSocket(httpServer);

// Connect to MongoDB, then start the server
connectDB()
  .then(() => {
    const PORT = process.env.PORT || 5000;
    httpServer.listen(PORT, () => {
      console.log(`EventPulse API running on port ${PORT}`);
    });
  })
  .catch(() => {
    // connectDB() already logged the error; exit since the traditional
    // server has nothing useful to do without a database.
    process.exit(1);
  });

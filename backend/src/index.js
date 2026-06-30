require('dotenv').config();
const express = require('express');
const http = require('http');
const cors = require('cors');
const connectDB = require('./config/db');
const errorHandler = require('./middleware/error');
const { initSocket } = require('./services/socketService');
const { cleanExpiredPendingReservations } = require('./controllers/reservationController');

// Routes imports
const authRoutes = require('./routes/authRoutes');
const restaurantRoutes = require('./routes/restaurantRoutes');
const tableRoutes = require('./routes/tableRoutes');
const reservationRoutes = require('./routes/reservationRoutes');
const waitlistRoutes = require('./routes/waitlistRoutes');
const analyticsRoutes = require('./routes/analyticsRoutes');

// Initialize app
const app = express();
const server = http.createServer(app);

// Connect Database
connectDB();

// Init WebSockets
initSocket(server);

// Middlewares
app.use(cors({ origin: '*' }));
app.use(express.json());

// Mount routers
app.use('/api/auth', authRoutes);
app.use('/api/restaurants', restaurantRoutes);
// Merge params configuration for tables sub-routing
app.use('/api/restaurants/:restaurantId/tables', tableRoutes);
app.use('/api/reservations', reservationRoutes);
app.use('/api/waitlist', waitlistRoutes);
app.use('/api/analytics', analyticsRoutes);

// Base route
app.get('/', (req, res) => {
  res.send('Hotel & Restaurant Dine Booking System API is running...');
});

// Periodic task: Clean expired bookings every 60 seconds
setInterval(async () => {
  console.log('[CRON] Running expired pending reservation cleanup check...');
  await cleanExpiredPendingReservations();
}, 60 * 1000);

// Global Error Handler
app.use(errorHandler);

// Define PORT
const PORT = process.env.PORT || 5000;

// Start Server
server.listen(PORT, () => {
  console.log(`Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
});

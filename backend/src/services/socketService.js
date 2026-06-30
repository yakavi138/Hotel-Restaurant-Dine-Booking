let io;
const userSockets = new Map(); // userId -> socketId

const initSocket = (server) => {
  const { Server } = require('socket.io');
  io = new Server(server, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST'],
    },
  });

  io.on('connection', (socket) => {
    console.log(`Socket connected: ${socket.id}`);

    // Register user association
    socket.on('register', (userId) => {
      userSockets.set(userId, socket.id);
      console.log(`User ${userId} registered to socket ${socket.id}`);
    });

    // Handle joining room for specific restaurant
    socket.on('joinRestaurant', (restaurantId) => {
      socket.join(restaurantId);
      console.log(`Socket ${socket.id} joined restaurant room: ${restaurantId}`);
    });

    socket.on('leaveRestaurant', (restaurantId) => {
      socket.leave(restaurantId);
      console.log(`Socket ${socket.id} left restaurant room: ${restaurantId}`);
    });

    socket.on('disconnect', () => {
      // Find and clean up socket registration
      for (const [userId, socketId] of userSockets.entries()) {
        if (socketId === socket.id) {
          userSockets.delete(userId);
          console.log(`User ${userId} disconnected`);
          break;
        }
      }
    });
  });

  return io;
};

// Broadcasters
const broadcastAvailabilityUpdate = (restaurantId, data) => {
  if (io) {
    io.to(restaurantId).emit('availabilityUpdate', data);
  }
};

const sendDirectNotification = (userId, notification) => {
  if (io && userSockets.has(userId)) {
    const socketId = userSockets.get(userId);
    io.to(socketId).emit('notification', notification);
  }
};

module.exports = {
  initSocket,
  broadcastAvailabilityUpdate,
  sendDirectNotification,
};

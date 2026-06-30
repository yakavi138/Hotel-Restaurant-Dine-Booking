const mongoose = require('mongoose');

const WaitlistSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    restaurantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Restaurant',
      required: true,
      index: true,
    },
    guestCount: {
      type: Number,
      required: [true, 'Please provide guest count'],
      min: [1, 'Must have at least 1 guest'],
    },
    date: {
      type: Date,
      required: [true, 'Please provide date'],
      index: true,
    },
    timeSlot: {
      type: String,
      required: [true, 'Please provide timeslot'],
    },
    status: {
      type: String,
      enum: ['Waiting', 'Notified', 'Seated', 'Cancelled', 'Expired'],
      default: 'Waiting',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Waitlist', WaitlistSchema);

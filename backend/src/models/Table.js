const mongoose = require('mongoose');

const TableSchema = new mongoose.Schema(
  {
    restaurantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Restaurant',
      required: true,
      index: true,
    },
    tableNumber: {
      type: String,
      required: [true, 'Please provide table number'],
      trim: true,
    },
    capacity: {
      type: Number,
      required: [true, 'Please provide seating capacity'],
      min: [1, 'Capacity must be at least 1'],
    },
    floor: {
      type: Number,
      default: 1,
    },
    status: {
      type: String,
      enum: ['Available', 'Reserved', 'Occupied', 'Maintenance'],
      default: 'Available',
    },
  },
  { timestamps: true }
);

// Composite unique constraint: tableNumber per Restaurant
TableSchema.index({ restaurantId: 1, tableNumber: 1 }, { unique: true });

module.exports = mongoose.model('Table', TableSchema);

const Reservation = require('../models/Reservation');
const Payment = require('../models/Payment');
const Restaurant = require('../models/Restaurant');
const mongoose = require('mongoose');

// @desc    Get dashboard analytics for a restaurant
// @route   GET /api/analytics/:restaurantId
// @access  Private (Manager / Admin)
exports.getDashboardAnalytics = async (req, res) => {
  try {
    const { restaurantId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(restaurantId)) {
      return res.status(400).json({ success: false, message: 'Invalid Restaurant ID' });
    }

    const rId = new mongoose.Types.ObjectId(restaurantId);

    // 1. Revenue Analytics (Aggregation grouped by status / total payments)
    const revenueStats = await Payment.aggregate([
      {
        $lookup: {
          from: 'reservations',
          localField: 'reservationId',
          foreignField: '_id',
          as: 'reservation',
        },
      },
      { $unwind: '$reservation' },
      { $match: { 'reservation.restaurantId': rId, status: 'Captured' } },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: '$amount' },
          transactionCount: { $sum: 1 },
        },
      },
    ]);

    const totalRevenue = revenueStats.length > 0 ? revenueStats[0].totalRevenue : 0;
    const totalTransactions = revenueStats.length > 0 ? revenueStats[0].transactionCount : 0;

    // 2. Peak Hours Analytics (Aggregation grouped by timeslot)
    const peakHours = await Reservation.aggregate([
      { $match: { restaurantId: rId, status: { $ne: 'Cancelled' } } },
      {
        $group: {
          _id: '$timeSlot',
          count: { $sum: 1 },
        },
      },
      { $sort: { count: -1 } },
    ]);

    // 3. Booking Stats by status
    const statusStats = await Reservation.aggregate([
      { $match: { restaurantId: rId } },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
        },
      },
    ]);

    // 4. Customer Insights (Top customers booking counts)
    const customerInsights = await Reservation.aggregate([
      { $match: { restaurantId: rId, status: 'Completed' } },
      {
        $group: {
          _id: '$userId',
          bookingsCount: { $sum: 1 },
          totalGuests: { $sum: '$guestCount' },
        },
      },
      { $sort: { bookingsCount: -1 } },
      { $limit: 5 },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'userDetails',
        },
      },
      { $unwind: '$userDetails' },
      {
        $project: {
          _id: 1,
          bookingsCount: 1,
          totalGuests: 1,
          name: '$userDetails.name',
          email: '$userDetails.email',
          phone: '$userDetails.phone',
        },
      },
    ]);

    res.status(200).json({
      success: true,
      data: {
        totalRevenue,
        totalTransactions,
        peakHours,
        statusStats,
        customerInsights,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const Waitlist = require('../models/Waitlist');
const Restaurant = require('../models/Restaurant');

// @desc    Join waitlist
// @route   POST /api/waitlist
// @access  Private (Customer)
exports.joinWaitlist = async (req, res) => {
  try {
    const { restaurantId, guestCount, date, timeSlot } = req.body;
    const userId = req.user.id;

    // Normalize date
    const queryDate = new Date(date);
    queryDate.setUTCHours(0, 0, 0, 0);

    // Create waitlist record
    const waitlistEntry = await Waitlist.create({
      userId,
      restaurantId,
      guestCount,
      date: queryDate,
      timeSlot,
      status: 'Waiting',
    });

    const restaurant = await Restaurant.findById(restaurantId);

    res.status(201).json({
      success: true,
      message: `You have successfully joined the waitlist for ${restaurant ? restaurant.name : 'the restaurant'}. We will notify you once a table becomes available.`,
      data: waitlistEntry,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get waitlist entries for a restaurant
// @route   GET /api/waitlist/restaurant/:restaurantId
// @access  Private (Manager / Receptionist / Admin)
exports.getWaitlistByRestaurant = async (req, res) => {
  try {
    const entries = await Waitlist.find({ restaurantId: req.params.restaurantId })
      .populate('userId', 'name email phone')
      .sort({ createdAt: 1 });

    res.status(200).json({ success: true, count: entries.length, data: entries });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Leave/Remove from waitlist
// @route   DELETE /api/waitlist/:id
// @access  Private (Customer / Manager / Admin)
exports.leaveWaitlist = async (req, res) => {
  try {
    const entry = await Waitlist.findById(req.params.id);
    if (!entry) {
      return res.status(404).json({ success: false, message: 'Waitlist record not found' });
    }

    // Auth check: user owns it or staff
    if (entry.userId.toString() !== req.user.id && req.user.role === 'Customer') {
      return res.status(403).json({ success: false, message: 'Not authorized to remove this waitlist entry' });
    }

    entry.status = 'Cancelled';
    await entry.save();

    res.status(200).json({ success: true, message: 'Waitlist entry cancelled successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

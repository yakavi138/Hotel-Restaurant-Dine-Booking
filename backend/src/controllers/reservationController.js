const Reservation = require('../models/Reservation');
const Table = require('../models/Table');
const Payment = require('../models/Payment');
const Waitlist = require('../models/Waitlist');
const User = require('../models/User');
const Restaurant = require('../models/Restaurant');
const { allocateTable } = require('../services/bookingEngine');
const { createOrder, verifyPayment } = require('../services/paymentService');
const { sendEmail, sendPush } = require('../services/notificationService');
const { broadcastAvailabilityUpdate } = require('../services/socketService');

// Helper to check and promote waitlist
const checkAndPromoteWaitlist = async (restaurantId, date, timeSlot) => {
  try {
    const nextInWaitlist = await Waitlist.findOne({
      restaurantId,
      date,
      timeSlot,
      status: 'Waiting',
    }).sort({ createdAt: 1 });

    if (!nextInWaitlist) return;

    // Check if table can be allocated for this waitlisted guest count
    const allocatedTable = await allocateTable(
      restaurantId,
      date,
      timeSlot,
      nextInWaitlist.guestCount
    );

    if (allocatedTable) {
      // Promote waitlisted customer
      const waitlistUser = await User.findById(nextInWaitlist.userId);
      const restaurant = await Restaurant.findById(restaurantId);

      // Create booking directly as Confirmed (or notify them to pay)
      const reservation = await Reservation.create({
        userId: nextInWaitlist.userId,
        restaurantId,
        tableId: allocatedTable._id,
        date,
        timeSlot,
        guestCount: nextInWaitlist.guestCount,
        status: 'Confirmed',
        paymentStatus: 'Pending', // they can pay at restaurant
      });

      // Update waitlist entry
      nextInWaitlist.status = 'Notified';
      await nextInWaitlist.save();

      // Send notifications
      const subject = `Table Available at ${restaurant.name}!`;
      const body = `Great news! A table has become available for your requested time slot (${timeSlot}) on ${new Date(date).toDateString()}. We have reserved Table ${allocatedTable.tableNumber} for you.`;
      
      await sendEmail(waitlistUser.email, subject, body);
      await sendPush(waitlistUser._id, subject, body);

      // Broadcast update
      broadcastAvailabilityUpdate(restaurantId, {
        message: 'Table allocated to waitlisted customer',
        timestamp: new Date(),
      });
    }
  } catch (err) {
    console.error('Waitlist promotion error:', err);
  }
};

// @desc    Create a reservation / checkout order
// @route   POST /api/reservations
// @access  Private (Customer)
exports.createReservation = async (req, res) => {
  try {
    const { restaurantId, date, timeSlot, guestCount } = req.body;
    const userId = req.user.id;

    // Normalize date
    const bookingDate = new Date(date);
    bookingDate.setUTCHours(0, 0, 0, 0);

    // 1. Check table availability
    const availableTable = await allocateTable(restaurantId, bookingDate, timeSlot, guestCount);

    if (!availableTable) {
      return res.status(400).json({
        success: false,
        message: 'No tables available matching your request. Would you like to join the waitlist?',
        suggestWaitlist: true,
      });
    }

    // 2. Generate Razorpay Checkout Order (flat ₹500 booking fee for demo)
    const bookingFee = 500; 
    const orderReceipt = `receipt_res_${Date.now()}`;
    const rzpOrder = await createOrder(bookingFee, orderReceipt);

    // 3. Create Reservation in Pending status
    const reservation = await Reservation.create({
      userId,
      restaurantId,
      tableId: availableTable._id,
      date: bookingDate,
      timeSlot,
      guestCount,
      status: 'Pending',
      paymentStatus: 'Pending',
    });

    // 4. Create Payment log (Created status)
    const payment = await Payment.create({
      userId,
      reservationId: reservation._id,
      amount: bookingFee,
      razorpayOrderId: rzpOrder.id,
      status: 'Created',
    });

    res.status(201).json({
      success: true,
      reservation,
      paymentId: payment._id,
      razorpayOrder: {
        id: rzpOrder.id,
        amount: rzpOrder.amount,
        currency: rzpOrder.currency,
        mock: rzpOrder.mock,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Confirm booking via Payment Verification
// @route   POST /api/reservations/confirm
// @access  Private (Customer)
exports.confirmReservation = async (req, res) => {
  try {
    const { paymentId, razorpayOrderId, razorpayPaymentId, razorpaySignature } = req.body;

    const paymentLog = await Payment.findById(paymentId);
    if (!paymentLog) {
      return res.status(404).json({ success: false, message: 'Payment reference not found' });
    }

    // Verify signature
    const isValid = verifyPayment(razorpayOrderId, razorpayPaymentId, razorpaySignature);
    if (!isValid) {
      paymentLog.status = 'Failed';
      await paymentLog.save();
      return res.status(400).json({ success: false, message: 'Payment verification failed' });
    }

    // Update payment record
    paymentLog.status = 'Captured';
    paymentLog.razorpayPaymentId = razorpayPaymentId;
    paymentLog.razorpaySignature = razorpaySignature;
    await paymentLog.save();

    // Update Reservation record
    const reservation = await Reservation.findById(paymentLog.reservationId);
    reservation.status = 'Confirmed';
    reservation.paymentStatus = 'Paid';
    reservation.paymentId = paymentLog._id;
    await reservation.save();

    // Fetch user and restaurant info for notification
    const userObj = await User.findById(reservation.userId);
    const restaurantObj = await Restaurant.findById(reservation.restaurantId);

    // Send confirmation notifications
    const subject = 'Booking Confirmed!';
    const body = `Hello ${userObj.name}, your table booking at ${restaurantObj.name} for ${reservation.guestCount} guests on ${new Date(reservation.date).toDateString()} at ${reservation.timeSlot} is confirmed.`;
    
    await sendEmail(userObj.email, subject, body);
    await sendPush(userObj._id, subject, body);

    // Broadcast table status update
    broadcastAvailabilityUpdate(reservation.restaurantId.toString(), {
      message: 'New reservation confirmed',
      timestamp: new Date(),
    });

    res.status(200).json({
      success: true,
      message: 'Booking confirmed successfully',
      data: reservation,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get reservation history
// @route   GET /api/reservations
// @access  Private (All)
exports.getReservations = async (req, res) => {
  try {
    let query = {};

    // Customers see only their bookings, Admins see all, Managers/Receptionists see for their assigned restaurants
    if (req.user.role === 'Customer') {
      query.userId = req.user.id;
    } else if (req.user.role === 'Manager' || req.user.role === 'Receptionist') {
      // Find restaurants owned by manager
      const restaurants = await Restaurant.find({ ownerId: req.user.id });
      const restaurantIds = restaurants.map((r) => r._id);
      query.restaurantId = { $in: restaurantIds };
    }

    const reservations = await Reservation.find(query)
      .populate('restaurantId', 'name address city images')
      .populate('tableId', 'tableNumber capacity floor')
      .populate('userId', 'name email phone')
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, count: reservations.length, data: reservations });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update Reservation Status (e.g. Confirmed -> Seated, Completed, Cancelled)
// @route   PUT /api/reservations/:id/status
// @access  Private (Manager / Receptionist / Admin / Customer)
exports.updateReservationStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const reservation = await Reservation.findById(req.params.id);

    if (!reservation) {
      return res.status(404).json({ success: false, message: 'Reservation not found' });
    }

    // Authorization checks
    if (req.user.role === 'Customer' && reservation.userId.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized to change this booking status' });
    }

    if (req.user.role === 'Customer' && status !== 'Cancelled') {
      return res.status(400).json({ success: false, message: 'Customers can only cancel bookings' });
    }

    const prevStatus = reservation.status;
    reservation.status = status;

    if (status === 'Cancelled') {
      reservation.paymentStatus = 'Refunded';
      // Simulate refund check
      const paymentObj = await Payment.findOne({ reservationId: reservation._id });
      if (paymentObj && paymentObj.status === 'Captured') {
        paymentObj.status = 'Refunded';
        await paymentObj.save();
      }
    }

    await reservation.save();

    // Broadcast table status update
    broadcastAvailabilityUpdate(reservation.restaurantId.toString(), {
      message: `Reservation updated to ${status}`,
      timestamp: new Date(),
    });

    // Send notifications to client
    const userObj = await User.findById(reservation.userId);
    const restaurantObj = await Restaurant.findById(reservation.restaurantId);
    const alertSubject = `Reservation Status Update`;
    const alertBody = `Your reservation at ${restaurantObj.name} is now ${status}.`;
    await sendEmail(userObj.email, alertSubject, alertBody);
    await sendPush(userObj._id, alertSubject, alertBody);

    // If cancelled, check if waitlist customer can be auto-promoted!
    if (status === 'Cancelled') {
      await checkAndPromoteWaitlist(
        reservation.restaurantId.toString(),
        reservation.date,
        reservation.timeSlot
      );
    }

    res.status(200).json({ success: true, data: reservation });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Cron-like task called to expire Pending (unpaid) reservations
exports.cleanExpiredPendingReservations = async () => {
  try {
    const expirationThreshold = new Date(Date.now() - 10 * 60 * 1000); // 10 minutes ago
    const expiredBookings = await Reservation.find({
      status: 'Pending',
      createdAt: { $lt: expirationThreshold },
    });

    for (const booking of expiredBookings) {
      booking.status = 'Cancelled';
      await booking.save();

      // Mark payment failed
      await Payment.updateMany({ reservationId: booking._id, status: 'Created' }, { status: 'Failed' });

      // Notify user
      const userObj = await User.findById(booking.userId);
      await sendEmail(
        userObj.email,
        'Booking Request Expired',
        'Your table booking was cancelled due to payment timeout.'
      );

      // Check and promote waitlist
      await checkAndPromoteWaitlist(booking.restaurantId.toString(), booking.date, booking.timeSlot);
    }
  } catch (err) {
    console.error('Pending reservations cleaner failed:', err);
  }
};

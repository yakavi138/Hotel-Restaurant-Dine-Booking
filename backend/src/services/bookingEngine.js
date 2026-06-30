const Table = require('../models/Table');
const Reservation = require('../models/Reservation');

/**
 * Finds and assigns an available table for a reservation
 * @param {string} restaurantId 
 * @param {Date} date (normalized to YYYY-MM-DD or date object)
 * @param {string} timeSlot (e.g. '19:00-21:00')
 * @param {number} guestCount 
 * @returns {Promise<Object|null>} Assigned Table or null
 */
const allocateTable = async (restaurantId, date, timeSlot, guestCount) => {
  // 1. Get all tables in this restaurant that can accommodate the guest count, sorted by capacity asc
  const eligibleTables = await Table.find({
    restaurantId,
    capacity: { $gte: guestCount },
    status: { $ne: 'Maintenance' }, // Exclude tables in maintenance
  }).sort({ capacity: 1 });

  if (eligibleTables.length === 0) {
    return null; // No tables have sufficient capacity
  }

  // Normalize date to clear out timestamp variations (YYYY-MM-DD)
  const queryDate = new Date(date);
  queryDate.setUTCHours(0, 0, 0, 0);
  const nextDate = new Date(queryDate);
  nextDate.setUTCDate(queryDate.getUTCDate() + 1);

  // 2. Fetch all active reservations for this restaurant, date, and timeslot
  const activeReservations = await Reservation.find({
    restaurantId,
    date: {
      $gte: queryDate,
      $lt: nextDate,
    },
    timeSlot,
    status: { $in: ['Pending', 'Confirmed', 'Seated'] },
  });

  // Extract the IDs of tables that are already booked
  const bookedTableIds = activeReservations.map((res) => res.tableId.toString());

  // 3. Find the first eligible table that is NOT booked
  const availableTable = eligibleTables.find(
    (table) => !bookedTableIds.includes(table._id.toString())
  );

  return availableTable || null; // Returns the table, or null if fully booked
};

module.exports = {
  allocateTable,
};

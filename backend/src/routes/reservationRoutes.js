const express = require('express');
const router = express.Router();
const {
  createReservation,
  confirmReservation,
  getReservations,
  updateReservationStatus,
} = require('../controllers/reservationController');
const { protect } = require('../middleware/auth');

router.use(protect); // protect all reservation endpoints

router.route('/')
  .post(createReservation)
  .get(getReservations);

router.post('/confirm', confirmReservation);
router.put('/:id/status', updateReservationStatus);

module.exports = router;

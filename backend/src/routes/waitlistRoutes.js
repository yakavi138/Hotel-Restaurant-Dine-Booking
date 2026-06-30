const express = require('express');
const router = express.Router();
const {
  joinWaitlist,
  getWaitlistByRestaurant,
  leaveWaitlist,
} = require('../controllers/waitlistController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);

router.post('/', joinWaitlist);
router.get('/restaurant/:restaurantId', authorize('Admin', 'Manager', 'Receptionist'), getWaitlistByRestaurant);
router.delete('/:id', leaveWaitlist);

module.exports = router;

const express = require('express');
const router = express.Router();
const {
  getRestaurants,
  getRestaurantsByLocation,
  getRestaurant,
  createRestaurant,
  updateRestaurant,
  deleteRestaurant,
} = require('../controllers/restaurantController');
const { protect, authorize } = require('../middleware/auth');

router.route('/')
  .get(getRestaurants)
  .post(protect, authorize('Admin', 'Manager'), createRestaurant);

router.get('/location', getRestaurantsByLocation);

router.route('/:id')
  .get(getRestaurant)
  .put(protect, authorize('Admin', 'Manager'), updateRestaurant)
  .delete(protect, authorize('Admin', 'Manager'), deleteRestaurant);

module.exports = router;

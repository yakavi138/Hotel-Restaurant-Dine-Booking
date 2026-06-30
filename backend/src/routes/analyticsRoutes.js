const express = require('express');
const router = express.Router();
const { getDashboardAnalytics } = require('../controllers/analyticsController');
const { protect, authorize } = require('../middleware/auth');

router.get('/:restaurantId', protect, authorize('Admin', 'Manager'), getDashboardAnalytics);

module.exports = router;

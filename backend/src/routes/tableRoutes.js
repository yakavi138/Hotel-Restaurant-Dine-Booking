const express = require('express');
const router = express.Router({ mergeParams: true }); // mergeParams to receive restaurantId
const {
  getTables,
  createTable,
  updateTable,
  deleteTable,
} = require('../controllers/tableController');
const { protect, authorize } = require('../middleware/auth');

router.route('/')
  .get(getTables)
  .post(protect, authorize('Admin', 'Manager'), createTable);

router.route('/:id')
  .put(protect, authorize('Admin', 'Manager', 'Receptionist'), updateTable)
  .delete(protect, authorize('Admin', 'Manager'), deleteTable);

module.exports = router;

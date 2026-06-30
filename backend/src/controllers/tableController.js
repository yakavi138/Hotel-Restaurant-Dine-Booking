const Table = require('../models/Table');

// @desc    Get all tables for a specific restaurant
// @route   GET /api/restaurants/:restaurantId/tables
// @access  Public
exports.getTables = async (req, res) => {
  try {
    const tables = await Table.find({ restaurantId: req.params.restaurantId });
    res.status(200).json({ success: true, count: tables.length, data: tables });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Create a table
// @route   POST /api/restaurants/:restaurantId/tables
// @access  Private (Admin / Manager)
exports.createTable = async (req, res) => {
  try {
    const { tableNumber, capacity, floor, status } = req.body;
    const restaurantId = req.params.restaurantId;

    // Check if table number already exists for this restaurant
    const exists = await Table.findOne({ restaurantId, tableNumber });
    if (exists) {
      return res.status(400).json({ success: false, message: `Table number '${tableNumber}' already exists in this restaurant` });
    }

    const table = await Table.create({
      restaurantId,
      tableNumber,
      capacity,
      floor: floor || 1,
      status: status || 'Available',
    });

    res.status(201).json({ success: true, data: table });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update a table
// @route   PUT /api/tables/:id
// @access  Private (Admin / Manager / Receptionist)
exports.updateTable = async (req, res) => {
  try {
    let table = await Table.findById(req.params.id);
    if (!table) {
      return res.status(404).json({ success: false, message: 'Table not found' });
    }

    // Update table
    table = await Table.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    res.status(200).json({ success: true, data: table });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Delete a table
// @route   DELETE /api/tables/:id
// @access  Private (Admin / Manager)
exports.deleteTable = async (req, res) => {
  try {
    const table = await Table.findById(req.params.id);
    if (!table) {
      return res.status(404).json({ success: false, message: 'Table not found' });
    }

    await table.deleteOne();
    res.status(200).json({ success: true, message: 'Table deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

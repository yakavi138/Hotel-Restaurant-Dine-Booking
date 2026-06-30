const Restaurant = require('../models/Restaurant');

// @desc    Get all restaurants (with optional filters)
// @route   GET /api/restaurants
// @access  Public
exports.getRestaurants = async (req, res) => {
  try {
    const { cuisine, price, rating, city, search } = req.query;
    let query = {};

    if (city) {
      query.city = city.toLowerCase();
    }

    if (cuisine) {
      query.cuisineCategories = { $in: cuisine.split(',') };
    }

    if (price) {
      query.pricingRange = price;
    }

    if (rating) {
      query.averageRating = { $gte: parseFloat(rating) };
    }

    if (search) {
      query.name = { $regex: search, $options: 'i' };
    }

    const restaurants = await Restaurant.find(query);
    res.status(200).json({ success: true, count: restaurants.length, data: restaurants });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get restaurants by geospatial location/coordinates
// @route   GET /api/restaurants/location
// @access  Public
exports.getRestaurantsByLocation = async (req, res) => {
  try {
    const { lat, lng, distance = 5000 } = req.query; // distance in meters

    if (!lat || !lng) {
      return res.status(400).json({ success: false, message: 'Please provide lat and lng coordinates' });
    }

    const restaurants = await Restaurant.find({
      location: {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [parseFloat(lng), parseFloat(lat)],
          },
          $maxDistance: parseInt(distance),
        },
      },
    });

    res.status(200).json({ success: true, count: restaurants.length, data: restaurants });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get single restaurant
// @route   GET /api/restaurants/:id
// @access  Public
exports.getRestaurant = async (req, res) => {
  try {
    const restaurant = await Restaurant.findById(req.params.id);
    if (!restaurant) {
      return res.status(404).json({ success: false, message: 'Restaurant not found' });
    }
    res.status(200).json({ success: true, data: restaurant });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Create new restaurant
// @route   POST /api/restaurants
// @access  Private (Admin / Manager)
exports.createRestaurant = async (req, res) => {
  try {
    const { name, description, cuisineCategories, pricingRange, coordinates, address, city, images } = req.body;

    const newRestaurant = await Restaurant.create({
      name,
      description,
      cuisineCategories,
      pricingRange,
      location: {
        type: 'Point',
        coordinates: coordinates || [77.5946, 12.9716], // default Bengaluru coordinates
      },
      address,
      city: city ? city.toLowerCase() : 'bengaluru',
      images: images || [],
      ownerId: req.user.id,
    });

    res.status(201).json({ success: true, data: newRestaurant });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update restaurant
// @route   PUT /api/restaurants/:id
// @access  Private (Admin / Manager)
exports.updateRestaurant = async (req, res) => {
  try {
    let restaurant = await Restaurant.findById(req.params.id);

    if (!restaurant) {
      return res.status(404).json({ success: false, message: 'Restaurant not found' });
    }

    // Check ownership / admin status
    if (restaurant.ownerId.toString() !== req.user.id && req.user.role !== 'Admin') {
      return res.status(403).json({ success: false, message: 'Not authorized to update this restaurant' });
    }

    restaurant = await Restaurant.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    res.status(200).json({ success: true, data: restaurant });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Delete restaurant
// @route   DELETE /api/restaurants/:id
// @access  Private (Admin / Manager)
exports.deleteRestaurant = async (req, res) => {
  try {
    const restaurant = await Restaurant.findById(req.params.id);

    if (!restaurant) {
      return res.status(404).json({ success: false, message: 'Restaurant not found' });
    }

    if (restaurant.ownerId.toString() !== req.user.id && req.user.role !== 'Admin') {
      return res.status(403).json({ success: false, message: 'Not authorized to delete this restaurant' });
    }

    await restaurant.deleteOne();
    res.status(200).json({ success: true, message: 'Restaurant deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

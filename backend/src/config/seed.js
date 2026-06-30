require('dotenv').config({ path: __dirname + '/../../.env' });
const mongoose = require('mongoose');
const User = require('../models/User');
const Restaurant = require('../models/Restaurant');
const Table = require('../models/Table');
const Reservation = require('../models/Reservation');
const Payment = require('../models/Payment');
const Waitlist = require('../models/Waitlist');

const seedData = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/dine-booking');
    console.log('Connected to database for seeding...');

    // 1. Wipe current collections
    await User.deleteMany({});
    await Restaurant.deleteMany({});
    await Table.deleteMany({});
    await Reservation.deleteMany({});
    await Payment.deleteMany({});
    await Waitlist.deleteMany({});
    console.log('Database cleared.');

    // 2. Create Users
    console.log('Seeding users...');
    const adminUser = await User.create({
      name: 'System Admin',
      email: 'admin@dine.com',
      password: 'password123',
      role: 'Admin',
      phone: '+919876543210',
      isVerified: true,
    });

    const managerUser = await User.create({
      name: 'Rohan Sharma (Manager)',
      email: 'manager@dine.com',
      password: 'password123',
      role: 'Manager',
      phone: '+919876543211',
      isVerified: true,
    });

    const staffUser = await User.create({
      name: 'Sneha Patil (Receptionist)',
      email: 'staff@dine.com',
      password: 'password123',
      role: 'Receptionist',
      phone: '+919876543212',
      isVerified: true,
    });

    const customers = await User.create([
      {
        name: 'Amit Patel',
        email: 'customer@dine.com',
        password: 'password123',
        role: 'Customer',
        phone: '+919988776655',
        isVerified: true,
      },
      {
        name: 'Priya Nair',
        email: 'priya@example.com',
        password: 'password123',
        role: 'Customer',
        phone: '+919988776611',
        isVerified: true,
      },
      {
        name: 'John Doe',
        email: 'john@example.com',
        password: 'password123',
        role: 'Customer',
        phone: '+919988776622',
        isVerified: true,
      },
      {
        name: 'Anjali Gupta',
        email: 'anjali@example.com',
        password: 'password123',
        role: 'Customer',
        phone: '+919988776633',
        isVerified: true,
      },
    ]);

    console.log('Users seeded.');

    // 3. Create Restaurants
    console.log('Seeding restaurants...');
    const r1 = await Restaurant.create({
      name: 'The Gourmet Bistro',
      description: 'An elegant venue offering classic Italian recipes, handmade pasta, and fine wines.',
      cuisineCategories: ['Italian', 'Continental', 'Desserts'],
      pricingRange: 'Fine Dining',
      averageRating: 4.8,
      location: {
        type: 'Point',
        coordinates: [77.5946, 12.9716], // Bengaluru MG Road
      },
      address: 'Shop 10, MG Road Boulevard',
      city: 'bengaluru',
      images: [
        'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1552566626-52f8b828add9?auto=format&fit=crop&w=800&q=80',
      ],
      ownerId: managerUser._id,
    });

    const r2 = await Restaurant.create({
      name: 'Spicy Tandoor',
      description: 'Experience authentic Punjabi & Mughlai spices with traditional tandoori delights.',
      cuisineCategories: ['North Indian', 'Mughlai'],
      pricingRange: 'Mid-range',
      averageRating: 4.5,
      location: {
        type: 'Point',
        coordinates: [77.6408, 12.9784], // Indiranagar
      },
      address: '24, 100 Feet Road, Indiranagar',
      city: 'bengaluru',
      images: [
        'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=800&q=80',
      ],
      ownerId: managerUser._id,
    });

    const r3 = await Restaurant.create({
      name: 'Dragon Wok',
      description: 'Savor street-style pan-Asian noodles, momos, and traditional dim sums.',
      cuisineCategories: ['Asian', 'Chinese', 'Thai'],
      pricingRange: 'Budget',
      averageRating: 4.2,
      location: {
        type: 'Point',
        coordinates: [77.6101, 12.9345], // Koramangala
      },
      address: 'Block 5, Koramangala 80 Feet Road',
      city: 'bengaluru',
      images: [
        'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80',
      ],
      ownerId: adminUser._id,
    });

    console.log('Restaurants seeded.');

    // 4. Create Tables
    console.log('Seeding tables...');
    const restaurantsList = [r1, r2, r3];
    const tableSpecs = [
      { tableNumber: 'T1', capacity: 2, floor: 1 },
      { tableNumber: 'T2', capacity: 2, floor: 1 },
      { tableNumber: 'T3', capacity: 4, floor: 1 },
      { tableNumber: 'T4', capacity: 4, floor: 1 },
      { tableNumber: 'T5', capacity: 6, floor: 2 },
      { tableNumber: 'T6', capacity: 8, floor: 2 },
    ];

    const seededTables = [];
    for (const rest of restaurantsList) {
      for (const spec of tableSpecs) {
        const table = await Table.create({
          restaurantId: rest._id,
          ...spec,
          status: 'Available',
        });
        seededTables.push(table);
      }
    }
    console.log('Tables seeded.');

    // 5. Create Historic Bookings & Payments for Analytics
    console.log('Seeding historical reservations and payments...');
    const timeSlots = ['12:00-14:00', '19:00-21:00', '21:00-23:00'];
    const statuses = ['Completed', 'Confirmed', 'Cancelled'];

    // Seeding 15 completed records for analytics
    for (let i = 0; i < 15; i++) {
      const rest = r1; // Seed analytics mainly for Gourmet Bistro (r1)
      const customer = customers[i % customers.length];
      const table = seededTables.find(t => t.restaurantId.toString() === rest._id.toString() && t.capacity >= 2);
      
      const daysAgo = Math.floor(Math.random() * 30) + 1;
      const reservationDate = new Date();
      reservationDate.setDate(reservationDate.getDate() - daysAgo);
      reservationDate.setUTCHours(0,0,0,0);

      const status = i < 12 ? 'Completed' : i < 14 ? 'Confirmed' : 'Cancelled';
      const payStatus = status === 'Cancelled' ? 'Refunded' : 'Paid';

      const res = await Reservation.create({
        userId: customer._id,
        restaurantId: rest._id,
        tableId: table._id,
        date: reservationDate,
        timeSlot: timeSlots[i % timeSlots.length],
        guestCount: 2 + (i % 3) * 2,
        status,
        paymentStatus: payStatus,
      });

      const pay = await Payment.create({
        userId: customer._id,
        reservationId: res._id,
        amount: 500,
        razorpayOrderId: `order_seed_${i}_${Date.now()}`,
        razorpayPaymentId: status !== 'Cancelled' ? `pay_seed_${i}` : undefined,
        status: status === 'Cancelled' ? 'Refunded' : 'Captured',
      });

      res.paymentId = pay._id;
      await res.save();
    }

    console.log('Analytics data seeded.');
    console.log('Seeding process completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Error seeding database:', error.message);
    process.exit(1);
  }
};

seedData();

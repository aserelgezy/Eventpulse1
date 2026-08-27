const dotenv = require('dotenv');
dotenv.config();

const mongoose = require('mongoose');
const connectDB = require('../config/db');

const User = require('../models/User');
const Category = require('../models/Category');
const Event = require('../models/Event');

const categoriesData = [
  { name: 'Music', description: 'Concerts, festivals, and live performances' },
  { name: 'Tech', description: 'Conferences, hackathons, and workshops' },
  { name: 'Sports', description: 'Tournaments, matches, and fitness events' },
];

const seedDatabase = async () => {
  try {
    await connectDB();

    console.log('Clearing existing data...');
    await Promise.all([
      User.deleteMany({}),
      Category.deleteMany({}),
      Event.deleteMany({}),
    ]);

    console.log('Creating admin user...');
    const admin = await User.create({
      name: process.env.ADMIN_NAME || 'Admin',
      email: process.env.ADMIN_EMAIL || 'admin@eventpulse.com',
      password: process.env.ADMIN_PASSWORD || 'Admin@123',
      role: 'admin',
    });

    console.log('Creating categories...');
    const categories = await Category.insertMany(categoriesData);

    const musicCategory = categories.find((c) => c.name === 'Music');
    const techCategory = categories.find((c) => c.name === 'Tech');
    const sportsCategory = categories.find((c) => c.name === 'Sports');

    console.log('Creating sample events...');
    await Event.insertMany([
      {
        title: 'Summer Music Festival',
        description: 'A weekend of live performances from top artists.',
        date: new Date('2026-07-15'),
        location: 'Cairo Festival City, Cairo, Egypt',
        city: 'Cairo',
        price: 50,
        capacity: 500,
        category: musicCategory._id,
        organizer: admin._id,
      },
      {
        title: 'Cairo Tech Summit',
        description: 'Annual conference on AI, cloud, and web development.',
        date: new Date('2026-09-10'),
        location: 'Cairo International Convention Center, Cairo, Egypt',
        city: 'Cairo',
        price: 100,
        capacity: 300,
        category: techCategory._id,
        organizer: admin._id,
      },
      {
        title: 'City Marathon',
        description: 'A 10K and 42K race through the city center.',
        date: new Date('2026-11-02'),
        location: 'Corniche El Nile, Alexandria, Egypt',
        city: 'Alexandria',
        price: 20,
        capacity: 1000,
        category: sportsCategory._id,
        organizer: admin._id,
      },
    ]);

    console.log('✅ Database seeded successfully!');
    console.log(`Admin login -> email: ${admin.email} | password: ${process.env.ADMIN_PASSWORD || 'Admin@123'}`);

    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding database:', error);
    process.exit(1);
  }
};

seedDatabase();

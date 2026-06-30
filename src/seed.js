require('dotenv').config();
const connectDB = require('./config/db');
const User = require('./models/User');
const Product = require('./models/Product');
const Settings = require('./models/Settings');

const products = [
  {
    name: 'Pure Peanut Oil',
    description: 'Cold-pressed peanut oil, rich in taste and nutrition.',
    category: 'peanut',
    price: 280,
    unit: '1 Litre',
    stock: 50,
    status: 'fast_selling',
    image: 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=400',
  },
  {
    name: 'Kachi Ghani Mustard Oil',
    description: 'Traditional mustard oil with authentic pungent flavor.',
    category: 'mustard',
    price: 220,
    unit: '1 Litre',
    stock: 40,
    status: 'available',
    image: 'https://images.unsplash.com/photo-1615485290382-441e4d049cb5?w=400',
  },
  {
    name: 'Virgin Coconut Oil',
    description: '100% pure virgin coconut oil for cooking and wellness.',
    category: 'coconut',
    price: 350,
    unit: '500 ml',
    stock: 30,
    status: 'fast_selling',
    image: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=400',
  },
  {
    name: 'Sunflower Refined Oil',
    description: 'Light and healthy sunflower oil for everyday cooking.',
    category: 'sunflower',
    price: 180,
    unit: '1 Litre',
    stock: 60,
    status: 'available',
    image: 'https://images.unsplash.com/photo-1620706847090-d6082b0541c5?w=400',
  },
  {
    name: 'Sesame (Til) Oil',
    description: 'Aromatic sesame oil perfect for traditional recipes.',
    category: 'sesame',
    price: 420,
    unit: '500 ml',
    stock: 0,
    status: 'soldout',
    image: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?w=400',
  },
  {
    name: 'Mixed Cooking Oil',
    description: 'Balanced blend for versatile everyday cooking.',
    category: 'other',
    price: 160,
    unit: '1 Litre',
    stock: 25,
    status: 'available',
    image: 'https://images.unsplash.com/photo-1498579397086-85f9e2d46a87?w=400',
  },
];

async function seed() {
  await connectDB();

  const adminEmail = process.env.ADMIN_EMAIL || 'admin@lakdighana.com';
  const adminPassword = process.env.ADMIN_PASSWORD || 'admin123';

  let admin = await User.findOne({ email: adminEmail });
  if (!admin) {
    admin = await User.create({
      name: 'Admin',
      email: adminEmail,
      phone: '+919876543210',
      password: adminPassword,
      role: 'admin',
    });
    console.log('Admin created:', adminEmail, '/', adminPassword);
  } else {
    console.log('Admin already exists');
  }

  const count = await Product.countDocuments();
  if (count === 0) {
    await Product.insertMany(products);
    console.log('Sample products seeded');
  } else {
    console.log('Products already exist, skipping');
  }

  let settings = await Settings.findOne({ key: 'app_settings' });
  if (!settings) {
    await Settings.create({});
    console.log('Default settings created');
  }

  console.log('Seed complete');
  process.exit(0);
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});

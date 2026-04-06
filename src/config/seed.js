// Seed script to populate the database with sample data (npm run seed)
require('dotenv').config();

const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const store = require('./database');

const hash = (pw) => bcrypt.hashSync(pw, 10);
const now = () => new Date().toISOString();

const categories = ['salary', 'freelance', 'investments', 'food', 'rent', 'utilities', 'transport', 'entertainment', 'healthcare', 'education'];

function randomDate(start, end) {
  const d = new Date(start.getTime() + Math.random() * (end.getTime() - start.getTime()));
  return d.toISOString().split('T')[0];
}

function randomAmount(min, max) {
  return Math.round((Math.random() * (max - min) + min) * 100) / 100;
}

const users = [
  { id: uuidv4(), name: 'Admin User',   email: 'admin@example.com',   password: hash('admin123'),   role: 'admin',   is_active: true, created_at: now(), updated_at: now() },
  { id: uuidv4(), name: 'Analyst User', email: 'analyst@example.com', password: hash('analyst123'), role: 'analyst', is_active: true, created_at: now(), updated_at: now() },
  { id: uuidv4(), name: 'Viewer User',  email: 'viewer@example.com',  password: hash('viewer123'),  role: 'viewer',  is_active: true, created_at: now(), updated_at: now() },
];

// Only add users if store is empty
if (store.getAllUsers().length === 0) {
  for (const user of users) {
    store.createUser(user);
  }
  console.log('✓ Seeded 3 users (admin / analyst / viewer)');
} else {
  console.log('→ Users already exist, skipping user seed.');
}

const adminId = users[0].id;
const startDate = new Date('2025-01-01');
const endDate   = new Date('2026-04-01');

if (store.getActiveRecords().length === 0) {
  for (let i = 0; i < 50; i++) {
    const type = Math.random() > 0.4 ? 'expense' : 'income';
    const cat  = type === 'income'
      ? ['salary', 'freelance', 'investments'][Math.floor(Math.random() * 3)]
      : categories.slice(3)[Math.floor(Math.random() * 7)];

    store.createRecord({
      id:          uuidv4(),
      user_id:     adminId,
      amount:      type === 'income' ? randomAmount(1000, 10000) : randomAmount(10, 2000),
      type,
      category:    cat,
      date:        randomDate(startDate, endDate),
      description: `${type === 'income' ? 'Received' : 'Paid for'} ${cat} — entry #${i + 1}`,
      is_deleted:  false,
      created_at:  now(),
      updated_at:  now(),
    });
  }
  console.log('✓ Seeded 50 financial records');
} else {
  console.log('→ Records already exist, skipping record seed.');
}

console.log('\nSeed complete. You can now start the server with: npm run dev');

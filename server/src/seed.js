// Loads sample data so the UI has something to show. WARNING: clears the collection first.
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const { mongoUri } = require('./config/env');
const Application = require('./models/Application');

const daysAgo = (n) => new Date(Date.now() - n * 24 * 60 * 60 * 1000);

const samples = [
  { company: 'Frigga Cloud', role: 'Software Developer Intern', status: 'interview', priority: 'high', location: 'Remote', appliedDate: daysAgo(3), jobUrl: 'https://frigga.cloud', notes: 'Technical assessment (MERN) in progress.' },
  { company: 'Kratikal', role: 'Inside Sales Representative Intern', status: 'applied', priority: 'medium', location: 'Noida', appliedDate: daysAgo(14) },
  { company: 'Zoho', role: 'Member Technical Staff', status: 'wishlist', priority: 'high', location: 'Chennai', notes: 'Check campus drive dates.' },
  { company: 'Freshworks', role: 'Frontend Engineer Intern', status: 'applied', priority: 'medium', location: 'Chennai', appliedDate: daysAgo(9) },
  { company: 'Postman', role: 'Backend Intern', status: 'rejected', priority: 'low', location: 'Bengaluru', appliedDate: daysAgo(30), notes: 'Rejected after round 1. Revise DSA.' },
  { company: 'Razorpay', role: 'SDE Intern', status: 'offer', priority: 'high', location: 'Bengaluru', appliedDate: daysAgo(40) },
  { company: 'Swiggy', role: 'Data Analyst Intern', status: 'wishlist', priority: 'low', location: 'Hyderabad' },
  { company: 'Atlassian', role: 'Software Engineer Intern', status: 'applied', priority: 'high', location: 'Bengaluru', appliedDate: daysAgo(5) },
  { company: 'Juspay', role: 'Full Stack Intern', status: 'interview', priority: 'medium', location: 'Bengaluru', appliedDate: daysAgo(12) },
  { company: 'CRED', role: 'Android Intern', status: 'rejected', priority: 'low', location: 'Bengaluru', appliedDate: daysAgo(25) },
  { company: 'Groww', role: 'MERN Developer Intern', status: 'applied', priority: 'medium', location: 'Remote', appliedDate: daysAgo(2) },
  { company: 'Chargebee', role: 'Software Developer Intern', status: 'wishlist', priority: 'medium', location: 'Chennai' },
];

(async () => {
  try {
    await connectDB(mongoUri);
    await Application.deleteMany({});
    const created = await Application.insertMany(samples);
    console.log(`Seeded ${created.length} applications.`);
  } catch (err) {
    console.error('Seeding failed:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
})();

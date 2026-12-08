require('dotenv').config();
const mongoose = require('mongoose');
const Doctor = require('./models/Doctor');

const doctors = [
  { name: 'Dr. Anaya Patel', specialization: 'General Medicine', consultationFee: 500, isAvailable: true },
  { name: 'Dr. Dev Mehta', specialization: 'Dermatology', consultationFee: 750, isAvailable: true },
  { name: 'Dr. Mira Shah', specialization: 'Cardiology', consultationFee: 1200, isAvailable: false },
];

async function seed() {
  if (!process.env.MONGO_URI) throw new Error('Set MONGO_URI in backend/.env.');
  await mongoose.connect(process.env.MONGO_URI);
  await Doctor.bulkWrite(doctors.map((doctor) => ({
    updateOne: {
      filter: { name: doctor.name },
      update: { $setOnInsert: doctor },
      upsert: true,
    },
  })));
  console.log('MediSlot doctors are ready.');
}

seed().catch((error) => {
  console.error(error);
  process.exitCode = 1;
}).finally(() => mongoose.disconnect());

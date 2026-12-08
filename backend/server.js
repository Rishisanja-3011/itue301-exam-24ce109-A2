require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const requestLogger = require('./middleware/requestLogger');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');
const authRoutes = require('./routes/auth');
const doctorRoutes = require('./routes/doctors');
const appointmentRoutes = require('./routes/appointments');
const User = require('./models/User');
const Appointment = require('./models/Appointment');
require('./listeners/reminderListener');

const app = express();
app.use(requestLogger);
app.use(cors());
app.use(express.json());
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/doctors', doctorRoutes);
app.use('/api/v1/appointments', appointmentRoutes);
app.use(notFound);
app.use(errorHandler);

async function start() {
  if (!process.env.MONGO_URI || !process.env.JWT_SECRET) {
    throw new Error('Set MONGO_URI and JWT_SECRET in backend/.env.');
  }
  await mongoose.connect(process.env.MONGO_URI);
  await Promise.all([User.init(), Appointment.init()]);
  const port = process.env.PORT || 4000;
  app.listen(port, () => console.log(`MediSlot API listening on port ${port}`));
}

start().catch(async (error) => {
  console.error(error);
  await mongoose.disconnect();
  process.exitCode = 1;
});

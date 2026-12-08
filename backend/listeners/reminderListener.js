const { setTimeout: delay } = require('node:timers/promises');
const appointmentEvents = require('../events/appointmentEvents');

appointmentEvents.on('appointment-booked', async ({ appointmentNo, doctorName, date, timeSlot }) => {
  try {
    console.log(`[REMINDER] start ${new Date().toISOString()} ${appointmentNo} ${doctorName} ${date.toISOString().slice(0, 10)} ${timeSlot}`);
    await delay(2000);
    console.log(`[REMINDER] done ${new Date().toISOString()} ${appointmentNo}`);
  } catch (error) {
    console.error('[REMINDER] failed', error);
  }
});

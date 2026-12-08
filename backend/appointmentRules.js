const timeSlots = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30'];
const visitTypes = ['in-person', 'video'];
const visitStages = ['booked', 'checked-in', 'in-consultation', 'completed'];
const blockingStatuses = [...visitStages];
const statuses = [...visitStages, 'cancelled'];
const clinicDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Kolkata' });

function clinicToday() {
  return new Date(clinicDate.format() + 'T00:00:00.000Z');
}

module.exports = { timeSlots, visitTypes, visitStages, blockingStatuses, statuses, clinicToday };

const defineTable = require('../db/table')

module.exports = defineTable('appointments', {
    patientId: { type: 'text', required: true },
    doctorId: { type: 'text', required: true },
    appointmentDate: { type: 'date', required: true },
    tokenNumber: { type: 'number', required: true }, // Queue Number (e.g. #1, #2)
    reason: { type: 'text' }, // Symptoms/Checkup
    status: { type: 'text', values: ['Scheduled', 'Completed', 'Cancelled'], default: 'Scheduled' }
})

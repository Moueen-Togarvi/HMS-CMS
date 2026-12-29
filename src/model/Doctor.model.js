const defineTable = require('../db/table')

module.exports = defineTable('doctors', {
    userId: { type: 'text', required: true }, // Auth account
    name: { type: 'text', required: true },
    specialty: { type: 'text', required: true }, // e.g. Cardiology
    roomNo: { type: 'text', required: true }, // e.g. OPD Room 102
    fee: { type: 'number', required: true }, // Consultation Fee
    timing: { type: 'text', default: '09:00 AM - 02:00 PM' },
    status: { type: 'text', values: ['Available', 'In OPD', 'On Leave'], default: 'Available' }
})

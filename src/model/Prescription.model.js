const defineTable = require('../db/table')

module.exports = defineTable('prescriptions', {
    patientId: { type: 'text', required: true },
    doctorId: { type: 'text', required: true },
    diagnosis: { type: 'text', required: true },
    medicines: { type: 'text', required: true },
    advice: { type: 'text' },
    date: { type: 'date', default: () => new Date() }
})

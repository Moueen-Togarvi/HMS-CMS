const defineTable = require('../db/table')

module.exports = defineTable('patients', {
    name: { type: 'text', required: true },
    age: { type: 'number', required: true },
    gender: { type: 'text' },
    phone: { type: 'text' },
    disease: { type: 'text', required: true },
    admissionDate: { type: 'date', default: () => new Date() },
    dischargeDate: { type: 'date' },
    totalBill: { type: 'number', required: true },
    patientImage: { type: 'text', required: true }, // ImageKit URL, or the image itself as a data URL
    status: { type: 'text', values: ['working', 'final'], default: 'working' }, // working = admitted, final = discharged
    addedBy: { type: 'text', required: true } // Staff member who made the entry
})

const defineTable = require('../db/table')

module.exports = defineTable('bills', {
    patientId: { type: 'text', required: true },
    doctorFee: { type: 'number', default: 0 },
    roomCharges: { type: 'number', default: 0 },
    testCharges: { type: 'number', default: 0 },
    discount: { type: 'number', default: 0 },
    paidAmount: { type: 'number', default: 0 },
    totalAmount: { type: 'number', default: 0 },
    paymentStatus: { type: 'text', default: 'Pending' }
})

const defineTable = require('../db/table')

module.exports = defineTable('reports', {
    patientId: { type: 'text', required: true },
    reportTitle: { type: 'text', required: true },
    testDate: { type: 'date' },
    labDoctor: { type: 'text' },
    fileUrl: { type: 'text' }
})

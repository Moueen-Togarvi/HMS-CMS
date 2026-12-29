const defineTable = require('../db/table')

module.exports = defineTable('users', {
    username: { type: 'text', required: true },
    email: { type: 'text', required: true },
    password: { type: 'text', required: true },
    role: { type: 'text', values: ['admin', 'staff', 'doctor'], default: 'staff' }
})

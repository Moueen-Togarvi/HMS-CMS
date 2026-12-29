const { Pool } = require('pg')

// One pool per server or serverless instance. It connects on the first query.
const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 5,
    idleTimeoutMillis: 10000,
    connectionTimeoutMillis: 10000
})

// A dropped idle connection is replaced on the next query
pool.on('error', (error) => console.log('Database connection dropped:', error.message))

module.exports = pool

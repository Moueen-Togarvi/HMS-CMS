const bcrypt = require('bcryptjs')
const pool = require('./pool')
const schema = require('./schema')
const userModel = require('../model/user.model')
const { DEMO_DOMAIN, getDemoPassword } = require('../services/demo.service')
const addSampleData = require('./sample-data')

const SETUP_LOCK = 727401
let connecting

// First admin, from env vars, only while no admin exists besides the demo one
async function ensureAdmin() {
    const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env
    if (!ADMIN_EMAIL || !ADMIN_PASSWORD) return
    const admins = await userModel.find({ role: 'admin' })
    if (admins.some((admin) => !admin.email.endsWith(DEMO_DOMAIN))) return
    if (await userModel.findAny({ username: 'admin', email: ADMIN_EMAIL })) {
        return console.log('First admin not created: that username or email belongs to another account.')
    }
    await userModel.create({
        username: 'admin',
        email: ADMIN_EMAIL,
        password: await bcrypt.hash(ADMIN_PASSWORD, 10),
        role: 'admin'
    })
}

// The lock keeps two instances that start together from setting up twice
async function setUp() {
    const client = await pool.connect()
    try {
        await client.query('BEGIN')
        await client.query('SELECT pg_advisory_xact_lock($1)', [SETUP_LOCK])
        await client.query(schema)
        await client.query('COMMIT')

        await client.query('BEGIN')
        await client.query('SELECT pg_advisory_xact_lock($1)', [SETUP_LOCK])
        const brandNew = await userModel.count() === 0
        await ensureAdmin()
        if (brandNew && getDemoPassword()) await addSampleData()
        await client.query('COMMIT')
    } catch (error) {
        await client.query('ROLLBACK').catch(() => {})
        throw error
    } finally {
        client.release()
    }
}

// Runs once per instance, which matters on serverless hosts
function ConnectDB() {
    if (!connecting) {
        connecting = setUp()
            .then(() => console.log('DB connected Successfully!'))
            .catch((error) => {
                connecting = undefined
                console.log('DB Connection Error:', error.message)
                throw error
            })
    }
    return connecting
}

module.exports = ConnectDB

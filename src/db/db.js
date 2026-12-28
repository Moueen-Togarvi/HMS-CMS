const mongoose = require('mongoose')
const bcrypt = require('bcryptjs')
const userModel = require('../model/user.model')
const { DEMO_DOMAIN } = require('../services/demo.service')

let connecting

// First admin, from env vars, only while no admin exists besides the demo one
async function ensureAdmin() {
    const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env
    if (!ADMIN_EMAIL || !ADMIN_PASSWORD) return
    if (await userModel.exists({ role: 'admin', email: { $not: new RegExp(`${DEMO_DOMAIN}$`) } })) return
    try {
        await userModel.create({
            username: 'admin',
            email: ADMIN_EMAIL,
            password: await bcrypt.hash(ADMIN_PASSWORD, 10),
            role: 'admin'
        })
    } catch (error) {
        if (error.code !== 11000) throw error // another instance created it first
    }
}

// Reuses one connection, which matters on serverless hosts
function ConnectDB() {
    if (!connecting) {
        connecting = mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 8000 })
            .then(ensureAdmin)
            .then(() => console.log("DB connected Successfully!"))
            .catch((error) => {
                connecting = undefined
                console.log("DB Connection Error:", error)
                throw error
            })
    }
    return connecting
}

module.exports = ConnectDB

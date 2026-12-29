const bcrypt = require('bcryptjs')
const userModel = require('../model/user.model')
const Doctor = require('../model/Doctor.model')

// One-click demo sign-in. Setting DEMO_PASSWORD shows the role buttons on the
// login page and opens these accounts. Without it the buttons disappear and the
// accounts are refused. The password is public by design, so never set it on a
// site that holds real patients.
const DEMO_DOMAIN = '@demo.local'
const DEMO_ACCOUNTS = [
    { role: 'admin', email: `admin${DEMO_DOMAIN}`, username: 'demo-admin' },
    { role: 'doctor', email: `doctor${DEMO_DOMAIN}`, username: 'demo-doctor' },
    { role: 'staff', email: `staff${DEMO_DOMAIN}`, username: 'demo-staff' }
]

const getDemoPassword = () => process.env.DEMO_PASSWORD || ''
const isDemoEmail = (email) => String(email).endsWith(DEMO_DOMAIN)

// Creates or restores a demo account when it is used with the demo password
async function ensureDemoAccount(email, password) {
    const demo = DEMO_ACCOUNTS.find((account) => account.email === email)
    if (!demo || !getDemoPassword() || password !== getDemoPassword()) return

    const existing = await userModel.findOne({ email })
    const intact = existing && existing.role === demo.role && await bcrypt.compare(password, existing.password)
    if (intact) return

    const hash = await bcrypt.hash(password, 10)
    const user = existing
        ? await userModel.update(existing._id, { password: hash, role: demo.role })
        : await userModel.create({ username: demo.username, email, password: hash, role: demo.role })
    if (demo.role === 'doctor' && !await Doctor.findOne({ userId: user._id })) {
        await Doctor.create({
            userId: user._id, name: 'Dr. Ahmed Raza', specialty: 'General Medicine', roomNo: 'OPD 101', fee: 1500
        })
    }
}

// What the login page needs to draw its buttons
function demoAccounts(req, res) {
    const password = getDemoPassword()
    res.status(200).json({
        password,
        accounts: password ? DEMO_ACCOUNTS.map(({ role, email }) => ({ role, email })) : []
    })
}

module.exports = { getDemoPassword, isDemoEmail, ensureDemoAccount, demoAccounts, DEMO_DOMAIN, DEMO_ACCOUNTS }

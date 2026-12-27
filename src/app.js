const express = require('express')
const cookieParser = require('cookie-parser')
const cors = require('cors');

const authRoutes = require('./routes/auth.routes')
const patientRoutes = require('./routes/patient.routes')
const doctorRoutes = require('./routes/doctor.routes');
const appointmentRoutes = require('./routes/appointment.routes');
const billingRoutes = require('./routes/billing.routes');
const reportRoutes = require('./routes/report.routes');
const app = express()

const allowedOrigins = [
    'http://localhost:5173',
    process.env.FRONTEND_URL,
].filter(Boolean)

app.use(cors((req, callback) => {
    const origin = req.headers.origin
    // Browsers send Origin on same-origin POSTs too, so the site's own host is allowed
    const sameOrigin = origin && new URL(origin, 'http://x').host === req.headers.host
    if (!origin || sameOrigin || allowedOrigins.includes(origin)) {
        return callback(null, { origin: true, credentials: true })
    }
    callback(new Error('Not allowed by CORS'))
}))

app.use(express.json())
app.use(cookieParser())

app.get('/api/health', (req, res) => {
    res.status(200).json({ status: 'ok' })
})
 

app.use('/api/auth', authRoutes)
app.use('/api/patient', patientRoutes)
app.use('/api/doctor', doctorRoutes)
app.use('/api/appointment', appointmentRoutes)
app.use('/api/billing', billingRoutes)
app.use('/api/report', reportRoutes)

module.exports = app

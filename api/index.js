// Vercel entry point for the Express API
const app = require('../src/app')
const ConnectDB = require('../src/db/db')

module.exports = async (req, res) => {
    if (req.url !== '/api/health') {
        const missing = ['DATABASE_URL', 'TOKEN'].filter((name) => !process.env[name])
        try {
            if (missing.length) throw new Error(`Missing settings: ${missing.join(', ')}`)
            await ConnectDB()
        } catch (error) {
            console.log(error.message)
            res.statusCode = 503
            res.setHeader('content-type', 'application/json')
            return res.end(JSON.stringify({ message: 'The database is not set up or cannot be reached.' }))
        }
    }
    return app(req, res)
}

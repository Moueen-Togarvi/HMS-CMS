const userModel = require('../model/user.model')
const Doctor = require('../model/Doctor.model')
const jwt = require('jsonwebtoken')
const bcrypt = require('bcryptjs')
const { getDemoPassword, isDemoEmail, ensureDemoAccount } = require('../services/demo.service')

const DEMO_LOCKED = 'Demo accounts are shared, so their details cannot be changed.'

function sanitizeUser(user) {
    const { password, ...userData } = user
    return userData
}

// On Vercel the site and API share one origin; split hosting needs a cross-site cookie
const cookieOptions = {
    httpOnly: true,
    secure: true,
    sameSite: process.env.VERCEL ? 'lax' : 'none'
}

function logout(req, res) {
    res.clearCookie('token', cookieOptions)
    res.status(200).json({ message: 'Logged out.' })
}

async function register(req, res) {
    const { username, email, password, role = 'staff' } = req.body

    const isExist = await userModel.findAny({ username, email })

    if (isExist) {
        return res.status(409).json({ message: 'User already exists!' })
    }

    const hash = await bcrypt.hash(password, 10)

    const user = await userModel.create({
        username,
        email,
        password: hash,
        role
    })

    res.status(201).json({
        message: 'User Registered Successfully!',
        user: sanitizeUser(user)
    })
}

async function login(req, res) {
    const { email, password } = req.body

    if (isDemoEmail(email)) await ensureDemoAccount(email, password)
    const user = await userModel.findOne({ email })

    if (!user || (isDemoEmail(email) && !getDemoPassword())) {
        return res.status(401).json({ message: 'Incorrect email or password.' })
    }

    const validPassword = await bcrypt.compare(password, user.password)

    if (!validPassword) {
        return res.status(401).json({ message: 'Incorrect email or password.' })
    }

    const token = jwt.sign({ id: user._id, role: user.role }, process.env.TOKEN, { expiresIn: '1d' })
    res.cookie('token', token, { ...cookieOptions, maxAge: 24 * 60 * 60 * 1000 })

    res.status(200).json({
        message: 'Login Successful!',
        user: sanitizeUser(user)
    })
}

async function registerStaff(req, res) {
    try {
        const { name, username, email, password, role = 'staff', specialty, roomNo, fee } = req.body
        const finalUsername = username || name || email?.split('@')[0]

        if (!email || !password) {
            return res.status(400).json({ message: 'Email and password are required.' })
        }

        const isExist = await userModel.findAny({ username: finalUsername, email })
        if (isExist) {
            return res.status(409).json({ message: 'Account already exists.' })
        }

        const hash = await bcrypt.hash(password, 10)
        const user = await userModel.create({
            username: finalUsername,
            email,
            password: hash,
            role: role || 'staff'
        })

        if (user.role === 'doctor') {
            await Doctor.create({
                userId: user._id,
                name: name || finalUsername,
                specialty: specialty || 'General',
                roomNo: roomNo || 'N/A',
                fee: Number(fee) || 1000
            })
        }

        res.status(201).json({ message: 'Account created successfully.', user: sanitizeUser(user) })
    } catch (error) {
        res.status(500).json({ message: error.message })
    }
}

async function getAllUsers(req, res) {
    try {
        const users = await userModel.find({}, '"createdAt" DESC')
        res.status(200).json(users.map(sanitizeUser))
    } catch (error) {
        res.status(500).json({ message: error.message })
    }
}

async function updateProfile(req, res) {
    try {
        const { username, email } = req.body
        const user = await userModel.findById(req.user.id)
        if (!user) {
            return res.status(404).json({ message: 'User not found.' })
        }

        if (isDemoEmail(user.email)) {
            return res.status(403).json({ message: DEMO_LOCKED })
        }

        const taken = await userModel.find({ email: email || user.email })
        const sameName = await userModel.find({ username: username || user.username })
        if ([...taken, ...sameName].some((other) => other._id !== user._id)) {
            return res.status(409).json({ message: 'That name or email is already in use.' })
        }
        const updated = await userModel.update(user._id, {
            username: username || user.username,
            email: email || user.email
        })

        res.status(200).json({ message: 'Profile updated.', user: sanitizeUser(updated) })
    } catch (error) {
        res.status(500).json({ message: error.message })
    }
}

async function changePassword(req, res) {
    try {
        const { currentPassword, newPassword } = req.body
        const user = await userModel.findById(req.user.id)
        if (!user) {
            return res.status(404).json({ message: 'User not found.' })
        }

        if (isDemoEmail(user.email)) {
            return res.status(403).json({ message: DEMO_LOCKED })
        }
        if (!currentPassword || !newPassword) {
            return res.status(400).json({ message: 'Current and new password are required.' })
        }

        const valid = await bcrypt.compare(currentPassword, user.password)
        if (!valid) {
            return res.status(401).json({ message: 'Current password is incorrect.' })
        }

        await userModel.update(user._id, { password: await bcrypt.hash(newPassword, 10) })

        res.status(200).json({ message: 'Password updated successfully.' })
    } catch (error) {
        res.status(500).json({ message: error.message })
    }
}

async function deleteUser(req, res) {
    try {
        if (req.params.id === req.user.id) {
            return res.status(400).json({ message: 'You cannot delete your own account.' })
        }
        const user = await userModel.findById(req.params.id)
        if (!user) {
            return res.status(404).json({ message: 'User not found.' })
        }

        await userModel.remove(user._id) // a doctor's profile goes with the account
        res.status(200).json({ message: 'User deleted successfully.' })
    } catch (error) {
        res.status(500).json({ message: error.message })
    }
}

module.exports = { register, login, logout, registerStaff, getAllUsers, updateProfile, changePassword, deleteUser }
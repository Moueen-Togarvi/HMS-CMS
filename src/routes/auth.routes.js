const express = require('express')
const authController = require('../controllers/auth.controller')
const { verifyToken, isAdmin } = require('../middlewares/auth.middleware')
const { demoAccounts } = require('../services/demo.service')

const router = express.Router()

// Accounts are created by an admin only: these records include patient data
router.post('/register', verifyToken, isAdmin, authController.register)
router.post('/login', authController.login)
router.get('/demo-accounts', demoAccounts)
router.post('/register-staff', verifyToken, isAdmin, authController.registerStaff)
router.post('/logout', authController.logout)
router.get('/users', verifyToken, isAdmin, authController.getAllUsers)
router.put('/update-profile', verifyToken, authController.updateProfile)
router.put('/change-password', verifyToken, authController.changePassword)
router.delete('/user/:id', verifyToken, isAdmin, authController.deleteUser)

module.exports = router

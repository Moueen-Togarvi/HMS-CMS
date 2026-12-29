const express = require('express');
const router = express.Router();
const doctorController = require('../controllers/doctor.controller');
const { verifyToken, isAdmin, isDoctor } = require('../middlewares/auth.middleware');

router.get('/dashboard', verifyToken, doctorController.getDoctorDashboardStats);
router.get('/all', verifyToken, doctorController.getAllDoctors);
router.get('/patients', verifyToken, doctorController.getDoctorPatients);
router.get('/profile', verifyToken, isDoctor, doctorController.getProfile);
router.post(['/profile/update', '/schedule/update'], verifyToken, isDoctor, doctorController.updateProfile);
router.post('/prescription', verifyToken, isDoctor, doctorController.addPrescription);
router.post('/add', verifyToken, isAdmin, doctorController.addDoctor);
router.put('/update/:id', verifyToken, isAdmin, doctorController.updateDoctor);
router.delete(['/delete/:id', '/:id'], verifyToken, isAdmin, doctorController.deleteDoctor);

module.exports = router;
const express = require('express');
const router = express.Router();
const Appointment = require('../model/Appointment.model');
const Doctor = require('../model/Doctor.model');
const patientModel = require('../model/patient.model');
const { verifyToken } = require('../middlewares/auth.middleware');

router.get('/all', verifyToken, async (req, res) => {
    try {
        let appointments = await Appointment.find({}, '"appointmentDate"');
        appointments = await patientModel.fillIn(appointments, 'patientId', ['name', 'age', 'disease', 'totalBill', 'status']);
        appointments = await Doctor.fillIn(appointments, 'doctorId', ['name', 'specialty', 'roomNo', 'fee']);

        res.status(200).json({ appointments });
    } catch (err) {
        res.status(500).json({ message: 'Unable to fetch appointments', error: err.message });
    }
});

router.post('/create', verifyToken, async (req, res) => {
    try {
        const { patientId, doctorId, appointmentDate, reason } = req.body;

        // Token numbers restart each day for each doctor
        const startOfDay = new Date(appointmentDate);
        if (Number.isNaN(startOfDay.getTime())) {
            return res.status(400).json({ message: 'Please choose a valid appointment date.' });
        }
        startOfDay.setHours(0, 0, 0, 0);

        const endOfDay = new Date(startOfDay);
        endOfDay.setHours(23, 59, 59, 999);

        const sameDay = await Appointment.count({
            doctorId,
            appointmentDate: { from: startOfDay, to: endOfDay }
        });

        const newAppointment = await Appointment.create({
            patientId,
            doctorId,
            appointmentDate,
            reason,
            tokenNumber: sameDay + 1
        });

        res.status(201).json({ message: 'Appointment booked successfully!', appointment: newAppointment });
    } catch (err) {
        res.status(500).json({ message: 'Appointment creation failed', error: err.message });
    }
});

router.put('/status/:id', verifyToken, async (req, res) => {
    try {
        const { status } = req.body;
        const updated = await Appointment.update(req.params.id, { status });
        if (!updated) return res.status(404).json({ message: 'Appointment not found.' });
        res.status(200).json({ message: 'Appointment status updated', appointment: updated });
    } catch (err) {
        res.status(500).json({ message: 'Failed to update status', error: err.message });
    }
});

module.exports = router;
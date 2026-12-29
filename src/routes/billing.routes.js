const express = require('express');
const router = express.Router();
const Billing = require('../model/Billing.model');
const patientModel = require('../model/patient.model');
const { verifyToken } = require('../middlewares/auth.middleware');

router.get('/all', verifyToken, async (req, res) => {
    try {
        const bills = await patientModel.fillIn(
            await Billing.find({}, '"createdAt" DESC'), 'patientId', ['name', 'age', 'gender', 'disease']
        );
        res.status(200).json({ bills });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

router.post('/create', verifyToken, async (req, res) => {
    try {
        const bill = await Billing.create(req.body);
        res.status(201).json({ message: 'Billing generated successfully.', bill });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

module.exports = router;

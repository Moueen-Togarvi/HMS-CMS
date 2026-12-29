const patientModel = require('../model/patient.model');
const userModel = require('../model/user.model');
const pool = require('../db/pool');
const { uploadFile } = require('../services/storage.service');

// 1. Add New Patient (Staff Only)
async function addPatient(req, res) {
    try { // Ensure 'status' is extracted and saved
        const { name, age, gender, phone, disease, totalBill, status } = req.body;

        if (!req.file) {
            return res.status(400).json({ message: "Patient Image (DP) is required!" });
        }

        // Image upload to ImageKit
        const imageResult = await uploadFile(req.file.buffer, req.file.mimetype);

        const patient = await patientModel.create({
            name,
            age,
            gender,
            phone,
            disease,
            totalBill,
            status: status || 'working', // Default to 'working' if not provided
            patientImage: imageResult.url,
            addedBy: req.user.id
        });

        res.status(201).json({
            message: "Patient Added Successfully!",
            patient
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
}

// 2. Get All Patients (Staff / Admin)
async function getAllPatients(req, res) {
    try {
        const patients = await userModel.fillIn(await patientModel.find(), 'addedBy', ['username', 'email']);
        res.status(200).json({
            message: "Patients fetched successfully!",
            patients
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
}

// 3. Get Single Patient Detail (DP aur baki saari details)
async function getPatientById(req, res) {
    try {
        const { id } = req.params;
        const found = await patientModel.findById(id);
        if (!found) {
            return res.status(404).json({ message: `Patient with ID '${id}' not found!` });
        }
        const [patient] = await userModel.fillIn([found], 'addedBy', ['username']);
        res.status(200).json({ patient });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
}

// 4. Edit Patient Data
async function updatePatient(req, res) {
    try {
        const updatedPatient = await patientModel.update(req.params.id, req.body);
        if (!updatedPatient) {
            return res.status(404).json({ message: "Patient not found!" });
        }
        res.status(200).json({
            message: "Patient updated successfully!",
            patient: updatedPatient
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
}

// 5. Delete Patient Data
async function deletePatient(req, res) {
    try {
        await patientModel.remove(req.params.id);
        res.status(200).json({ message: "Patient record deleted successfully!" });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
}

// 6. Discharge Patient (Receipt Download & Status 'final/free')
async function dischargePatient(req, res) {
    try {
        const patient = await patientModel.update(req.params.id, {
            status: 'final',
            dischargeDate: new Date()
        });
        if (!patient) {
            return res.status(404).json({ message: "Patient not found!" });
        }

        res.status(200).json({
            message: "Patient Discharged Successfully! Status changed to FREE/FINAL.",
            receipt: {
                receiptId: `REC-${patient._id}`,
                patientName: patient.name,
                disease: patient.disease,
                totalBill: patient.totalBill,
                admissionDate: patient.admissionDate,
                dischargeDate: patient.dischargeDate,
                status: "FREE / DISCHARGED"
            },
            patient
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
}

// 7. Admin Dashboard Analytics
async function getAdminDashboard(req, res) {
    try {
        const { rows: [stats] } = await pool.query(`
            SELECT count(*)::int AS "totalPatients",
                count(*) FILTER (WHERE status = 'working')::int AS "activePatients",
                count(*) FILTER (WHERE status = 'final')::int AS "dischargedPatients",
                coalesce(sum("totalBill"), 0) AS "totalEarnings"
            FROM patients
        `);

        res.status(200).json({
            message: "Admin Dashboard Data Fetched!",
            stats
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
}

module.exports = {
    addPatient,
    getAllPatients,
    getPatientById,
    updatePatient,
    deletePatient,
    dischargePatient,
    getAdminDashboard
};
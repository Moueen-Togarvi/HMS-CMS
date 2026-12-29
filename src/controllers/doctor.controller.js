const Doctor = require('../model/Doctor.model');
const Appointment = require('../model/Appointment.model');
const patientModel = require('../model/patient.model');
const userModel = require('../model/user.model');
const Prescription = require('../model/Prescription.model');
const bcrypt = require('bcryptjs');

// Everything but userId, which ties the profile to its account
function pickEditable({ name, specialty, roomNo, fee, timing, status }) {
    return { name, specialty, roomNo, fee, timing, status };
}

exports.getDoctorDashboardStats = async (req, res) => {
    try {
        const userId = req.user.id || req.user._id;
        const doctor = await Doctor.findOne({ userId });

        if (!doctor) {
            return res.status(404).json({ message: 'Doctor profile not found.' });
        }

        const startOfDay = new Date();
        startOfDay.setHours(0, 0, 0, 0);

        const endOfDay = new Date();
        endOfDay.setHours(23, 59, 59, 999);

        const todayAppointments = await patientModel.fillIn(
            await Appointment.find({
                doctorId: doctor._id,
                appointmentDate: { from: startOfDay, to: endOfDay }
            }, '"tokenNumber"'),
            'patientId', ['name', 'age', 'gender', 'disease', 'totalBill', 'status']
        );

        const totalToday = todayAppointments.length;
        const completedToday = todayAppointments.filter((app) => app.status === 'Completed').length;
        const pendingToday = todayAppointments.filter((app) => app.status === 'Scheduled').length;

        res.status(200).json({
            doctorInfo: doctor,
            stats: {
                totalToday,
                completedToday,
                pendingToday
            },
            queue: todayAppointments
        });
    } catch (err) {
        res.status(500).json({ message: 'Server error getting doctor stats.', error: err.message });
    }
};

exports.getAllDoctors = async (req, res) => {
    try {
        const doctors = await userModel.fillIn(await Doctor.find(), 'userId', ['email', 'role']);
        res.status(200).json(doctors);
    } catch (err) {
        res.status(500).json({ message: 'Error fetching doctors', error: err.message });
    }
};

exports.addDoctor = async (req, res) => {
    try {
        const { name, email, password, specialty, roomNo, fee } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({ message: 'Doctor name, email, and password are required.' });
        }

        const existingUser = await userModel.findAny({ username: name, email });
        if (existingUser) {
            return res.status(409).json({ message: 'Doctor account already exists.' });
        }

        const hash = await bcrypt.hash(password, 10);
        const user = await userModel.create({
            username: name,
            email,
            password: hash,
            role: 'doctor'
        });

        const doctor = await Doctor.create({
            userId: user._id,
            name,
            specialty: specialty || 'General',
            roomNo: roomNo || 'N/A',
            fee: Number(fee) || 1000
        });

        delete user.password;
        res.status(201).json({ message: 'Doctor created successfully.', user, doctor });
    } catch (err) {
        res.status(500).json({ message: 'Error creating doctor', error: err.message });
    }
};

exports.getDoctorPatients = async (req, res) => {
    try {
        const patients = await userModel.fillIn(
            await patientModel.find({}, '"createdAt" DESC'), 'addedBy', ['username']
        );
        res.status(200).json({ patients });
    } catch (err) {
        res.status(500).json({ message: 'Error fetching patients', error: err.message });
    }
};

exports.deleteDoctor = async (req, res) => {
    try {
        const doctor = await Doctor.findById(req.params.id);
        if (!doctor) {
            return res.status(404).json({ message: 'Doctor not found.' });
        }

        await userModel.remove(doctor.userId); // the doctor profile goes with the account
        res.status(200).json({ message: 'Doctor account deleted.' });
    } catch (err) {
        res.status(500).json({ message: 'Error deleting doctor', error: err.message });
    }
};

exports.updateDoctor = async (req, res) => {
    try {
        const doctor = await Doctor.update(req.params.id, pickEditable(req.body));
        if (!doctor) {
            return res.status(404).json({ message: 'Doctor not found.' });
        }
        res.status(200).json({ message: 'Doctor updated.', doctor });
    } catch (err) {
        res.status(500).json({ message: 'Error updating doctor', error: err.message });
    }
};

// The signed-in doctor's own profile
exports.getProfile = async (req, res) => {
    try {
        const doctor = await Doctor.findOne({ userId: req.user.id });
        if (!doctor) {
            return res.status(404).json({ message: 'Doctor profile not found.' });
        }
        const user = await userModel.findById(req.user.id);
        res.status(200).json({ ...doctor, email: user.email });
    } catch (err) {
        res.status(500).json({ message: 'Error fetching profile', error: err.message });
    }
};

exports.updateProfile = async (req, res) => {
    try {
        const doctor = await Doctor.findOne({ userId: req.user.id });
        if (!doctor) {
            return res.status(404).json({ message: 'Doctor profile not found.' });
        }
        const updated = await Doctor.update(doctor._id, pickEditable(req.body));
        res.status(200).json({ message: 'Profile updated.', doctor: updated });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

exports.addPrescription = async (req, res) => {
    try {
        const { patientId, diagnosis, medicines, advice } = req.body;
        const doctor = await Doctor.findOne({ userId: req.user.id });
        const patient = await patientModel.findById(patientId);
        if (!doctor || !patient) {
            return res.status(404).json({ message: 'Patient or doctor profile not found.' });
        }
        const prescription = await Prescription.create({
            patientId, doctorId: doctor._id, diagnosis, medicines, advice
        });
        res.status(201).json({
            message: 'Prescription saved.',
            prescription: { ...prescription, patientId: patient }
        });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
};

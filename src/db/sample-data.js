const { getDemoPassword, ensureDemoAccount, DEMO_ACCOUNTS } = require('../services/demo.service')
const userModel = require('../model/user.model')
const Doctor = require('../model/Doctor.model')
const patientModel = require('../model/patient.model')
const Appointment = require('../model/Appointment.model')
const Billing = require('../model/Billing.model')
const Report = require('../model/Report.model')

const COLORS = ['#7A8F6E', '#4F7CAC', '#B5654A', '#8A6FA8', '#C08A2D', '#3E8E7E']

const PATIENTS = [
    ['Ali Hassan', 34, 'Male', 'Typhoid fever', 18500, 'working'],
    ['Fatima Noor', 27, 'Female', 'Migraine', 6000, 'working'],
    ['Usman Khan', 52, 'Male', 'High blood pressure', 24500, 'working'],
    ['Ayesha Siddiqui', 41, 'Female', 'Diabetes check', 9500, 'final'],
    ['Bilal Ahmed', 19, 'Male', 'Broken wrist', 32000, 'final'],
    ['Zainab Malik', 63, 'Female', 'Knee pain', 14000, 'working']
]

const VISITS = [
    // patient, days from today, hour (UTC), reason, status
    [0, 0, 5, 'Fever follow-up', 'Completed'],
    [1, 0, 6, 'Severe headache', 'Scheduled'],
    [2, 0, 7, 'Blood pressure check', 'Scheduled'],
    [5, 1, 5, 'Knee X-ray review', 'Scheduled'],
    [3, 2, 6, 'Sugar level review', 'Scheduled'],
    [4, -1, 8, 'Plaster removal', 'Completed']
]

function initialsImage(name, color) {
    const initials = name.split(' ').map((word) => word[0]).join('')
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240"><rect width="240" height="240" fill="${color}"/>` +
        `<text x="120" y="120" dy=".35em" text-anchor="middle" font-family="sans-serif" font-size="96" fill="#fff">${initials}</text></svg>`
    return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`
}

function dayFromNow(days, hour) {
    const date = new Date()
    date.setUTCDate(date.getUTCDate() + days)
    date.setUTCHours(hour, 0, 0, 0)
    return date
}

// Made-up records for a brand new demo database, so no page starts empty
async function addSampleData() {
    for (const { email } of DEMO_ACCOUNTS) await ensureDemoAccount(email, getDemoPassword())
    const staff = await userModel.findOne({ role: 'staff' })
    const doctor = (await Doctor.find())[0]

    const patients = []
    for (const [index, [name, age, gender, disease, totalBill, status]] of PATIENTS.entries()) {
        patients.push(await patientModel.create({
            name, age, gender, disease, totalBill, status,
            admissionDate: dayFromNow(-index - 1, 6),
            dischargeDate: status === 'final' ? new Date() : undefined,
            patientImage: initialsImage(name, COLORS[index]),
            addedBy: staff._id
        }))
    }

    const tokens = {}
    for (const [patient, days, hour, reason, status] of VISITS) {
        tokens[days] = (tokens[days] || 0) + 1
        await Appointment.create({
            patientId: patients[patient]._id, doctorId: doctor._id,
            appointmentDate: dayFromNow(days, hour), tokenNumber: tokens[days], reason, status
        })
    }

    for (const [patient, roomCharges, testCharges, paidShare] of [[0, 12000, 5000, 1], [2, 15000, 8000, 0.5], [3, 0, 8000, 1], [4, 20000, 10500, 1]]) {
        const totalAmount = doctor.fee + roomCharges + testCharges
        await Billing.create({
            patientId: patients[patient]._id, doctorFee: doctor.fee, roomCharges, testCharges, totalAmount,
            paidAmount: totalAmount * paidShare, paymentStatus: paidShare === 1 ? 'Paid' : 'Partial'
        })
    }

    for (const [patient, reportTitle] of [[0, 'Complete blood count'], [2, 'ECG'], [4, 'Wrist X-ray']]) {
        await Report.create({
            patientId: patients[patient]._id, reportTitle, testDate: dayFromNow(-1, 7), labDoctor: 'Dr. Sana Tariq',
            fileUrl: `https://placehold.co/600x400?text=${encodeURIComponent(reportTitle)}`
        })
    }
}

module.exports = addSampleData

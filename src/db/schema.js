// Created on first start. Every statement is safe to run again.
module.exports = `
CREATE TABLE IF NOT EXISTS users (
    "_id" text PRIMARY KEY,
    "username" text NOT NULL UNIQUE,
    "email" text NOT NULL UNIQUE,
    "password" text NOT NULL,
    "role" text NOT NULL DEFAULT 'staff',
    "createdAt" timestamptz NOT NULL DEFAULT now(),
    "updatedAt" timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS doctors (
    "_id" text PRIMARY KEY,
    "userId" text NOT NULL REFERENCES users("_id") ON DELETE CASCADE,
    "name" text NOT NULL,
    "specialty" text NOT NULL,
    "roomNo" text NOT NULL,
    "fee" double precision NOT NULL,
    "timing" text,
    "status" text NOT NULL,
    "createdAt" timestamptz NOT NULL DEFAULT now(),
    "updatedAt" timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS patients (
    "_id" text PRIMARY KEY,
    "name" text NOT NULL,
    "age" double precision NOT NULL,
    "gender" text,
    "phone" text,
    "disease" text NOT NULL,
    "admissionDate" timestamptz,
    "dischargeDate" timestamptz,
    "totalBill" double precision NOT NULL,
    "patientImage" text NOT NULL,
    "status" text NOT NULL,
    "addedBy" text REFERENCES users("_id") ON DELETE SET NULL,
    "createdAt" timestamptz NOT NULL DEFAULT now(),
    "updatedAt" timestamptz NOT NULL DEFAULT now()
);

-- Bills, reports and visits stay on record when a patient or doctor is deleted
CREATE TABLE IF NOT EXISTS appointments (
    "_id" text PRIMARY KEY,
    "patientId" text REFERENCES patients("_id") ON DELETE SET NULL,
    "doctorId" text REFERENCES doctors("_id") ON DELETE SET NULL,
    "appointmentDate" timestamptz NOT NULL,
    "tokenNumber" integer NOT NULL,
    "reason" text,
    "status" text NOT NULL,
    "createdAt" timestamptz NOT NULL DEFAULT now(),
    "updatedAt" timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS bills (
    "_id" text PRIMARY KEY,
    "patientId" text REFERENCES patients("_id") ON DELETE SET NULL,
    "doctorFee" double precision NOT NULL,
    "roomCharges" double precision NOT NULL,
    "testCharges" double precision NOT NULL,
    "discount" double precision NOT NULL,
    "paidAmount" double precision NOT NULL,
    "totalAmount" double precision NOT NULL,
    "paymentStatus" text NOT NULL,
    "createdAt" timestamptz NOT NULL DEFAULT now(),
    "updatedAt" timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS reports (
    "_id" text PRIMARY KEY,
    "patientId" text REFERENCES patients("_id") ON DELETE SET NULL,
    "reportTitle" text NOT NULL,
    "testDate" timestamptz,
    "labDoctor" text,
    "fileUrl" text,
    "createdAt" timestamptz NOT NULL DEFAULT now(),
    "updatedAt" timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS prescriptions (
    "_id" text PRIMARY KEY,
    "patientId" text REFERENCES patients("_id") ON DELETE SET NULL,
    "doctorId" text REFERENCES doctors("_id") ON DELETE SET NULL,
    "diagnosis" text NOT NULL,
    "medicines" text NOT NULL,
    "advice" text,
    "date" timestamptz NOT NULL,
    "createdAt" timestamptz NOT NULL DEFAULT now(),
    "updatedAt" timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS appointments_doctor_date ON appointments ("doctorId", "appointmentDate");
`

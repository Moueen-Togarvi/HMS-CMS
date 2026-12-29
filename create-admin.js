// Creates the first admin from ADMIN_EMAIL and ADMIN_PASSWORD: node create-admin.js
require('dotenv').config();
const pool = require('./src/db/pool');
const ConnectDB = require('./src/db/db');

(async () => {
  if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD) {
    throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD first.');
  }
  await ConnectDB();
  console.log('An admin account is ready.');
})()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());

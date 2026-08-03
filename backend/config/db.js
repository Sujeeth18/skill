const mysql = require("mysql2/promise");

const pool = mysql.createPool({
  host: process.env.DB_HOST || "mysql",
  user: process.env.DB_USER || "hosteluser",
  password: process.env.DB_PASSWORD || "hostel123",
  database: process.env.DB_NAME || "hostelops",
  waitForConnections: true,
  connectionLimit: 10,
});

module.exports = pool;
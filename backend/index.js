const authenticateToken = require("./middleware/auth");

require("dotenv").config();


const express = require("express");
const cors = require("cors");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const db = require("./config/db");

const app = express();

app.use(cors());
app.use(express.json());

// ======================
// Initialize Database
// ======================

(async () => {
  try {
    const connection = await db.getConnection();

    console.log("✅ Connected to MySQL");

    await connection.query(`
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        username VARCHAR(100) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        role VARCHAR(20) DEFAULT 'student',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await connection.query(`
      CREATE TABLE IF NOT EXISTS complaints (
        id INT AUTO_INCREMENT PRIMARY KEY,
        username VARCHAR(100),
        category VARCHAR(100),
        description TEXT,
        priority VARCHAR(20),
        status VARCHAR(20) DEFAULT 'pending',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    console.log("✅ Tables Ready");

    connection.release();

  } catch (err) {
    console.error("❌ Database Error:", err.message);
  }
})();

// ======================
// Register
// ======================

app.post("/api/register", async (req, res) => {
  try {

    const { username, password, role } = req.body;
    const hashedPassword = await bcrypt.hash(password, 10);

    if (!username || !password) {
      return res.status(400).json({
        error: "Username and password required",
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        error: "Password must be at least 6 characters",
      });
    }

    const [existing] = await db.query(
      "SELECT * FROM users WHERE username=?",
      [username]
    );

    if (existing.length > 0) {
      return res.status(400).json({
        error: "Username already exists",
      });
    }

    const [result] = await db.query(
  "INSERT INTO users(username,password,role) VALUES(?,?,?)",
  [username, hashedPassword, role || "student"]
);

    res.status(201).json({
      message: "Registration Successful",
      user: {
        id: result.insertId,
        username,
        role: role || "student",
      },
    });

  } catch (err) {

    console.error(err);

    res.status(500).json({
      error: "Database Error",
    });

  }
});

// ======================
// Login
// ======================

app.post("/api/login", async (req, res) => {

  try {

    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({
        error: "Username and password required",
      });
    }

    const [rows] = await db.query(
      "SELECT * FROM users WHERE username=?",
      [username]
    );

    if (rows.length === 0) {
      return res.status(401).json({
        error: "User not found",
      });
    }

    const user = rows[0];

   const isMatch = await bcrypt.compare(password, user.password);

if (!isMatch) {
  return res.status(401).json({
    error: "Invalid Password",
  });
}

const token = jwt.sign(
  {
    id: user.id,
    username: user.username,
    role: user.role,
  },
  process.env.JWT_SECRET,
  {
    expiresIn: "24h",
  }
);

    res.json({
  message: "Logged in",
  token,
  user: {
    id: user.id,
    username: user.username,
    role: user.role,
  },
});

  } catch (err) {

    console.error(err);

    res.status(500).json({
      error: "Database Error",
    });

  }

});

// ======================
// Submit Complaint
// ======================

app.post("/api/complaints", authenticateToken, async (req, res) => {
  console.log("Authorization:", req.headers.authorization);
console.log("User:", req.user);
console.log("POST /api/complaints");
console.log(req.body);
  try {

    const username = req.user.username;
    console.log("Username before INSERT:", username);
const { category, description, priority } = req.body;

    const [result] = await db.query(
      `INSERT INTO complaints
      (username,category,description,priority,status)
      VALUES(?,?,?,?,?)`,
      [
        username || "Anonymous",
        category,
        description,
        priority,
        "pending",
      ]
    );

    const [rows] = await db.query(
      "SELECT * FROM complaints WHERE id=?",
      [result.insertId]
    );

    res.status(201).json(rows[0]);

  } catch (err) {

    console.error(err);

    res.status(500).json({
      error: "Database Error",
    });

  }

});

// ======================
// Get All Complaints
// ======================

app.get("/api/complaints", authenticateToken, async (req, res) => {

  try {
    const username = req.user.username;
const role = req.user.role;
    const { category, status } = req.query;

   let sql;

const values = [];

if (role === "admin") {
    sql = "SELECT * FROM complaints WHERE 1=1";
} else {
    sql = "SELECT * FROM complaints WHERE username=?";
    values.push(username);
}


    if (category) {
      sql += " AND category=?";
      values.push(category);
    }

    if (status) {
      sql += " AND status=?";
      values.push(status);
    }

    sql += " ORDER BY id DESC";

    const [rows] = await db.query(sql, values);

    res.json(rows);

  } catch (err) {

    console.error(err);

    res.status(500).json({
      error: "Database Error",
    });

  }

});

app.get("/api/admin/complaints", authenticateToken, async (req, res) => {
  try {
    // Allow only admins
    if (req.user.role !== "admin") {
      return res.status(403).json({
        error: "Access denied. Admin only.",
      });
    }

    const [rows] = await db.query(
      "SELECT * FROM complaints ORDER BY id DESC"
    );

    res.json(rows);

  } catch (err) {
    console.error(err);

    res.status(500).json({
      error: "Database Error",
    });
  }
});



// ======================
// Update Complaint Status
// ======================

app.patch("/api/complaints/:id", async (req, res) => {

  try {

    const id = req.params.id;

    const { status } = req.body;

    await db.query(
      "UPDATE complaints SET status=? WHERE id=?",
      [status, id]
    );

    const [rows] = await db.query(
      "SELECT * FROM complaints WHERE id=?",
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        error: "Complaint not found",
      });
    }

    res.json(rows[0]);

  } catch (err) {

    console.error(err);

    res.status(500).json({
      error: "Database Error",
    });

  }

});

// ======================
// Start Server
// ======================

const PORT = process.env.PORT || 4000;

app.listen(PORT, () => {
  console.log(`🚀 Backend running on port ${PORT}`);
});
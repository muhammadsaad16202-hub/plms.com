const path = require("path");
const fs = require("fs");
const express = require("express");
const helmet = require("helmet");
const cookieParser = require("cookie-parser");
const rateLimit = require("express-rate-limit");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const sqlite3 = require("sqlite3").verbose();
require("dotenv").config();

const app = express();
const PORT = Number(process.env.PORT || 3000);
const JWT_SECRET = process.env.JWT_SECRET || "change_this_to_a_long_random_secret";
const ADMIN_USERNAME = process.env.ADMIN_USERNAME || "admin";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "ChangeMe123!";
const IS_PROD = process.env.NODE_ENV === "production";

const dataDir = path.join(__dirname, "data");
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, "school.db");
const db = new sqlite3.Database(dbPath);

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many login attempts. Please try again later." }
});

app.use(
  helmet({
    contentSecurityPolicy: false
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

function run(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function onRun(err) {
      if (err) return reject(err);
      resolve(this);
    });
  });
}

function get(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) return reject(err);
      resolve(row);
    });
  });
}

function all(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) return reject(err);
      resolve(rows);
    });
  });
}

async function initDb() {
  await run(`
    CREATE TABLE IF NOT EXISTS admins (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS admissions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_name TEXT NOT NULL,
      father_name TEXT NOT NULL,
      dob TEXT NOT NULL,
      applying_class TEXT NOT NULL,
      phone TEXT NOT NULL,
      address TEXT NOT NULL,
      notes TEXT,
      submitted_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);

  const existingAdmin = await get("SELECT id FROM admins WHERE username = ?", [ADMIN_USERNAME]);
  if (!existingAdmin) {
    const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 12);
    await run("INSERT INTO admins (username, password_hash) VALUES (?, ?)", [
      ADMIN_USERNAME,
      passwordHash
    ]);
    console.log(`Admin created: ${ADMIN_USERNAME}`);
  }
}

function signToken(admin) {
  return jwt.sign(
    {
      sub: admin.id,
      username: admin.username,
      role: "admin"
    },
    JWT_SECRET,
    { expiresIn: "12h" }
  );
}

function authRequired(req, res, next) {
  const token = req.cookies.admin_token;
  if (!token) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.admin = payload;
    return next();
  } catch (err) {
    return res.status(401).json({ error: "Invalid session" });
  }
}

function setAuthCookie(res, token) {
  res.cookie("admin_token", token, {
    httpOnly: true,
    secure: IS_PROD,
    sameSite: "strict",
    maxAge: 12 * 60 * 60 * 1000
  });
}

app.post("/api/admissions", async (req, res) => {
  try {
    const {
      studentName = "",
      fatherName = "",
      dob = "",
      applyingClass = "",
      phone = "",
      address = "",
      notes = ""
    } = req.body;

    if (!studentName || !fatherName || !dob || !applyingClass || !phone || !address) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    await run(
      `INSERT INTO admissions (student_name, father_name, dob, applying_class, phone, address, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        String(studentName).trim(),
        String(fatherName).trim(),
        String(dob).trim(),
        String(applyingClass).trim(),
        String(phone).trim(),
        String(address).trim(),
        String(notes).trim()
      ]
    );

    return res.status(201).json({ message: "Admission submitted successfully" });
  } catch (error) {
    return res.status(500).json({ error: "Failed to submit admission" });
  }
});

app.post("/api/admin/login", loginLimiter, async (req, res) => {
  try {
    const { username = "", password = "" } = req.body;
    if (!username || !password) {
      return res.status(400).json({ error: "Username and password are required" });
    }

    const admin = await get("SELECT id, username, password_hash FROM admins WHERE username = ?", [
      String(username).trim()
    ]);

    if (!admin) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const valid = await bcrypt.compare(String(password), admin.password_hash);
    if (!valid) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const token = signToken(admin);
    setAuthCookie(res, token);
    return res.json({ message: "Login successful" });
  } catch (error) {
    return res.status(500).json({ error: "Login failed" });
  }
});

app.post("/api/admin/logout", authRequired, (req, res) => {
  res.clearCookie("admin_token", {
    httpOnly: true,
    secure: IS_PROD,
    sameSite: "strict"
  });
  return res.json({ message: "Logged out" });
});

app.get("/api/admin/me", authRequired, (req, res) => {
  return res.json({ username: req.admin.username });
});

app.get("/api/admin/admissions", authRequired, async (req, res) => {
  try {
    const rows = await all(
      `SELECT id, student_name, father_name, dob, applying_class, phone, address, notes, submitted_at
       FROM admissions
       ORDER BY id DESC`
    );

    return res.json(rows);
  } catch (error) {
    return res.status(500).json({ error: "Failed to load admissions" });
  }
});

app.delete("/api/admin/admissions", authRequired, async (req, res) => {
  try {
    await run("DELETE FROM admissions");
    return res.json({ message: "All admissions deleted" });
  } catch (error) {
    return res.status(500).json({ error: "Failed to clear admissions" });
  }
});

app.get("/api/admin/admissions/export.csv", authRequired, async (req, res) => {
  try {
    const rows = await all(
      `SELECT submitted_at, student_name, father_name, dob, applying_class, phone, address, notes
       FROM admissions
       ORDER BY id DESC`
    );

    const headers = [
      "Submitted At",
      "Student Name",
      "Father Name",
      "DOB",
      "Class",
      "Phone",
      "Address",
      "Notes"
    ];

    const csvRows = [headers, ...rows.map((r) => [
      r.submitted_at,
      r.student_name,
      r.father_name,
      r.dob,
      r.applying_class,
      r.phone,
      r.address,
      r.notes || ""
    ])];

    const csv = csvRows
      .map((row) => row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(","))
      .join("\n");

    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", "attachment; filename=pak_land_admissions.csv");
    return res.send(csv);
  } catch (error) {
    return res.status(500).json({ error: "Failed to export CSV" });
  }
});

app.use(express.static(path.join(__dirname, "public")));

app.get("/", (req, res) => {
  return res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.get("/admin", (req, res) => {
  return res.sendFile(path.join(__dirname, "public", "admin.html"));
});

app.get("/admin/", (req, res) => {
  return res.redirect("/admin");
});

app.get("/admin-login", (req, res) => {
  return res.sendFile(path.join(__dirname, "public", "admin-login.html"));
});

app.get("/admin-login/", (req, res) => {
  return res.redirect("/admin-login");
});

app.get("/admin-login.html", (req, res) => {
  return res.redirect("/admin-login");
});

app.use((req, res) => {
  return res.status(404).json({ error: "Not Found" });
});

initDb()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Server running at http://localhost:${PORT}`);
      console.log(`Admin login: http://localhost:${PORT}/admin-login`);
    });
  })
  .catch((err) => {
    console.error("Failed to start server:", err);
    process.exit(1);
  });

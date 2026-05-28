const express = require("express");
const cors = require("cors");
const path = require("path");
const sqlite3 = require("sqlite3").verbose();

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));

const dbPath = path.join(__dirname, "database", "healthcare.db");
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) console.error("Database connection error:", err.message);
  else console.log("Connected to SQLite database:", dbPath);
});

db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS appointments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    patientName TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT NOT NULL,
    department TEXT NOT NULL,
    doctor TEXT NOT NULL,
    appointmentDate TEXT NOT NULL,
    appointmentTime TEXT NOT NULL,
    message TEXT,
    status TEXT DEFAULT 'Pending',
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS contacts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    subject TEXT NOT NULL,
    message TEXT NOT NULL,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);
});

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.post("/api/appointments", (req, res) => {
  const { patientName, email, phone, department, doctor, appointmentDate, appointmentTime, message } = req.body;

  if (!patientName || !email || !phone || !department || !doctor || !appointmentDate || !appointmentTime) {
    return res.status(400).json({ error: "Please fill all required appointment fields." });
  }

  const sql = `INSERT INTO appointments
    (patientName, email, phone, department, doctor, appointmentDate, appointmentTime, message)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)`;

  db.run(sql, [patientName, email, phone, department, doctor, appointmentDate, appointmentTime, message || ""], function (err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ success: true, id: this.lastID, message: "Appointment booked successfully." });
  });
});

app.get("/api/appointments", (req, res) => {
  db.all("SELECT * FROM appointments ORDER BY createdAt DESC", [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

app.patch("/api/appointments/:id/status", (req, res) => {
  const { status } = req.body;
  const allowed = ["Pending", "Approved", "Completed", "Cancelled"];
  if (!allowed.includes(status)) return res.status(400).json({ error: "Invalid status." });

  db.run("UPDATE appointments SET status = ? WHERE id = ?", [status, req.params.id], function (err) {
    if (err) return res.status(500).json({ error: err.message });
    if (this.changes === 0) return res.status(404).json({ error: "Appointment not found." });
    res.json({ success: true, message: "Status updated." });
  });
});

app.delete("/api/appointments/:id", (req, res) => {
  db.run("DELETE FROM appointments WHERE id = ?", [req.params.id], function (err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ success: true, message: "Appointment deleted." });
  });
});

app.post("/api/contacts", (req, res) => {
  const { name, email, subject, message } = req.body;
  if (!name || !email || !subject || !message) {
    return res.status(400).json({ error: "Please fill all contact fields." });
  }

  db.run("INSERT INTO contacts (name, email, subject, message) VALUES (?, ?, ?, ?)",
    [name, email, subject, message], function (err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ success: true, id: this.lastID, message: "Message sent successfully." });
    });
});

app.listen(PORT, () => {
  console.log(`Healthcare System Running at http://localhost:${PORT}`);
});

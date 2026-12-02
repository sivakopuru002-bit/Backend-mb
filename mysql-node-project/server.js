
console.log("RUNNING FILE:", __filename);

require("dotenv").config();

const express = require("express");
const cors = require("cors");
const bcrypt = require("bcrypt");
const db = require("./config/db");

const app = express();

app.use(cors());
app.use(express.json());

// REQUEST LOGGER
app.use((req, res, next) => {
    console.log("REQUEST:", req.method, req.url);
    next();
});

// TEMPORARY POST TEST
app.post("/register-test", (req, res) => {
    console.log("REGISTER TEST ROUTE HIT");

    res.json({
        message: "POST route is working!"
    });
});

// HOME ROUTE
app.get("/", (req, res) => {
    res.send("Node.js Backend is Running!");
});

// GET ALL STUDENTS
app.get("/students", (req, res) => {
    db.query("SELECT * FROM students", (err, results) => {
        if (err) {
            return res.status(500).json({
                message: "Database error",
                error: err.message
            });
        }

        res.json(results);
    });
});

// ADD STUDENT
app.post("/students", (req, res) => {
    const { name, email } = req.body;

    if (!name || !email) {
        return res.status(400).json({
            message: "Name and email are required"
        });
    }

    const sql = "INSERT INTO students (name, email) VALUES (?, ?)";

    db.query(sql, [name, email], (err, result) => {
        if (err) {
            return res.status(500).json({
                message: "Insert failed",
                error: err.message
            });
        }

        res.status(201).json({
            message: "Student added successfully",
            studentId: result.insertId
        });
    });
});

// TEST ROUTE
app.get("/test", (req, res) => {
    res.send("Correct server.js is running!");
});

// REGISTER API
app.post("/register", async (req, res) => {
    console.log("REGISTER HANDLER HIT");

    try {
        const { name, email, password } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({
                message: "All fields are required"
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                message: "Password must contain at least 8 characters"
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const sql = `
            INSERT INTO users (name, email, password)
            VALUES (?, ?, ?)
        `;

        db.query(
            sql,
            [name.trim(), email.trim().toLowerCase(), hashedPassword],
            (err, result) => {
                if (err) {
                    if (err.code === "ER_DUP_ENTRY") {
                        return res.status(409).json({
                            message: "Email already registered"
                        });
                    }

                    return res.status(500).json({
                        message: "Registration failed",
                        error: err.message
                    });
                }

                res.status(201).json({
                    message: "Registration successful!",
                    userId: result.insertId
                });
            }
        );

    } catch (error) {
        res.status(500).json({
            message: "Server error",
            error: error.message
        });
    }
});

console.log("REGISTER ROUTE LOADED");

// LOGIN API
app.post("/login", async (req, res) => {
    console.log("LOGIN HANDLER HIT");

    try {
        const { email, password } = req.body;

        // Validate input
        if (!email || !password) {
            return res.status(400).json({
                message: "Email and password are required"
            });
        }

        // Find user in MySQL
        const sql = `
            SELECT id, name, email, password
            FROM users
            WHERE email = ?
            LIMIT 1
        `;

        db.query(sql, [email.trim().toLowerCase()], async (err, results) => {

            if (err) {
                return res.status(500).json({
                    message: "Database error",
                    error: err.message
                });
            }

            // Check user exists
            if (results.length === 0) {
                return res.status(401).json({
                    message: "Invalid email or password"
                });
            }

            const user = results[0];

            // Compare entered password with hashed password
            const isMatch = await bcrypt.compare(
                password,
                user.password
            );

            if (!isMatch) {
                return res.status(401).json({
                    message: "Invalid email or password"
                });
            }

            // Login successful
            res.status(200).json({
                message: "Login successful!",
                user: {
                    id: user.id,
                    name: user.name,
                    email: user.email
                }
            });
        });

    } catch (error) {
        res.status(500).json({
            message: "Server error",
            error: error.message
        });
    }
});
console.log("LOGIN ROUTE LOADED");
// SERVER START
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});

const express = require("express");
const bcrypt = require("bcryptjs");
const pool = require("../config/database");
const { generateToken, verifyJWT, verifyAdminRole } = require("../middleware/jwtAuth");

const router = express.Router();

// POST /api/admin/login
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email dan password harus diisi",
      });
    }

    const result = await pool.query(
      `SELECT user_id, email, password, name, role 
       FROM users 
       WHERE email = $1 AND role = 'ADMIN'`,
      [email]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: "Email tidak ditemukan",
      });
    }

    const admin = result.rows[0];

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, admin.password);

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: "Password salah",
      });
    }

    // Generate JWT token
    const token = generateToken({
      userId: admin.user_id,
      email: admin.email,
      name: admin.name,
      role: admin.role,
    });

    // Return success response with token
    return res.status(200).json({
      success: true,
      message: "Login berhasil",
      data: {
        token,
        user: {
          userId: admin.user_id,
          email: admin.email,
          name: admin.name,
          role: admin.role,
        },
      },
    });
  } catch (error) {
    console.error("Admin login error:", error);
    return res.status(500).json({
      success: false,
      message: "Terjadi kesalahan pada server",
    });
  }
});

// GET /api/admin/verify
router.get("/verify", verifyJWT, verifyAdminRole, (req, res) => {
  return res.status(200).json({
    success: true,
    authenticated: true,
    data: {
      user: {
        userId: req.admin.userId,
        email: req.admin.email,
        name: req.admin.name,
        role: req.admin.role,
      },
    },
  });
});

// POST /api/admin/logout
router.post("/logout", verifyJWT, verifyAdminRole, (req, res) => {
  return res.status(200).json({
    success: true,
    message: "Logout berhasil",
  });
});

module.exports = router;

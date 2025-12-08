const express = require("express");
const { verifyJWT, verifyAdminRole } = require("../middleware/jwtAuth");
const pool = require("../config/database");

const router = express.Router();

/**
 * GET /api/admin-action/users
 * Query params: limit, search, role, page
 */
router.get("/users", verifyJWT, verifyAdminRole, async (req, res) => {
  try {
    const { limit = 10, search = "", role = "", page = 1 } = req.query;
    const parsedLimit = parseInt(limit);
    const parsedPage = parseInt(page);
    const offset = (parsedPage - 1) * parsedLimit;

    let userQuery = `SELECT user_id, name, email, role FROM users`;
    let countQuery = `SELECT COUNT(*) FROM users`;

    const params = [];
    const conditions = [];

    if (search) {
      const searchPattern = `%${search}%`;
      conditions.push(`(LOWER(name) LIKE LOWER($${params.length + 1}) OR LOWER(email) LIKE LOWER($${params.length + 2}))`);
      params.push(searchPattern, searchPattern);
    }

    if (role) {
      conditions.push(`role = $${params.length + 1}`);
      params.push(role.toUpperCase());
    }

    // Always exclude ADMIN role
    conditions.push(`role != 'ADMIN'`);

    const whereClause = conditions.length > 0 ? ` WHERE ${conditions.join(" AND ")}` : "";
    
    userQuery += whereClause;
    countQuery += whereClause;

    // Get total count
    const countResult = await pool.query(countQuery, params);
    const totalUsers = parseInt(countResult.rows[0].count);
    const totalPages = Math.ceil(totalUsers / parsedLimit);

    // Get users for current page
    userQuery += ` ORDER BY user_id DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(parsedLimit, offset);

    const userResult = await pool.query(userQuery, params);
    const users = userResult.rows;

    if (users.length > 0) {
      const userIds = users.map(u => u.user_id);
      const flagsResult = await pool.query(
        `SELECT user_id, feature_name, is_enabled, reason
         FROM user_feature_access
         WHERE user_id = ANY($1)`,
        [userIds]
      );

      const flagsMap = {};
      flagsResult.rows.forEach(flag => {
        if (!flagsMap[flag.user_id]) {
          flagsMap[flag.user_id] = [];
        }
        flagsMap[flag.user_id].push({
          feature_name: flag.feature_name,
          is_enabled: flag.is_enabled,
          reason: flag.reason
        });
      });

      users.forEach(user => {
        user.feature_flags = flagsMap[user.user_id] || [];
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        users,
        currentPage: parsedPage,
        totalPages,
        totalUsers,
      },
    });
  } catch (error) {
    console.error("Users fetch error:", error);
    return res.status(500).json({
      success: false,
      message: "Terjadi kesalahan saat mengambil data pengguna",
    });
  }
});

/**
 * GET /api/admin-action/users/{userId}
 */
router.get("/users/:userId", verifyJWT, verifyAdminRole, async (req, res) => {
  try {
    const { userId } = req.params;

    const result = await pool.query(
      `SELECT user_id, name, email, role, balance, created_at
       FROM users
       WHERE role != 'ADMIN' AND user_id = $1`,
      [userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "User tidak ditemukan",
      });
    }

    return res.status(200).json({
      success: true,
      data: result.rows[0],
    });
  } catch (error) {
    console.error("User fetch error:", error);
    return res.status(500).json({
      success: false,
      message: "Terjadi kesalahan saat mengambil data user",
    });
  }
});

/**
 * GET /api/admin-action/feature-flags/{userId}
 */
router.get("/feature-flags/:userId", verifyJWT, verifyAdminRole, async (req, res) => {
  try {
    const { userId } = req.params;

    const result = await pool.query(
      `SELECT feature_name, is_enabled, reason, updated_at
       FROM user_feature_access
       WHERE user_id = $1`,
      [userId]
    );

    return res.status(200).json({
      success: true,
      data: result.rows,
    });
  } catch (error) {
    console.error("Feature flags fetch error:", error);
    return res.status(500).json({
      success: false,
      message: "Terjadi kesalahan saat mengambil feature flags",
    });
  }
});

/**
 * POST /api/admin-action/feature-flags/{userId}
 */
router.post("/feature-flags/:userId", verifyJWT, verifyAdminRole, async (req, res) => {
  const client = await pool.connect();
  
  try {
    const { userId } = req.params;
    const { flags } = req.body; // { auction_enabled: { is_enabled: false, reason: "..." }, ... }

    if (!flags || typeof flags !== "object") {
      return res.status(400).json({
        success: false,
        message: "Data flags tidak valid",
      });
    }

    const userCheck = await client.query(
      `SELECT user_id FROM users WHERE role != 'ADMIN' AND user_id = $1`,
      [userId]
    );

    if (userCheck.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "User tidak ditemukan",
      });
    }

    await client.query("BEGIN");

    for (const [featureName, config] of Object.entries(flags)) {
      const { is_enabled, reason } = config;

      if (!is_enabled && (!reason || reason.trim().length < 10)) {
        await client.query("ROLLBACK");
        return res.status(400).json({
          success: false,
          message: `Alasan harus diisi minimal 10 karakter untuk fitur ${featureName}`,
        });
      }

      const existingFlag = await client.query(
        `SELECT feature_name FROM user_feature_access 
         WHERE user_id = $1 AND feature_name = $2`,
        [userId, featureName]
      );

      if (existingFlag.rows.length > 0) {
        await client.query(
          `UPDATE user_feature_access 
           SET is_enabled = $1, reason = $2, updated_at = NOW()
           WHERE user_id = $3 AND feature_name = $4`,
          [is_enabled, is_enabled ? null : reason, userId, featureName]
        );
      } else {
        await client.query(
          `INSERT INTO user_feature_access (user_id, feature_name, is_enabled, reason, updated_at)
           VALUES ($1, $2, $3, $4, NOW())`,
          [userId, featureName, is_enabled, is_enabled ? null : reason]
        );
      }
    }

    await client.query("COMMIT");

    return res.status(200).json({
      success: true,
      message: "Feature flags berhasil diperbarui",
    });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Feature flags update error:", error);
    return res.status(500).json({
      success: false,
      message: "Terjadi kesalahan saat memperbarui feature flags",
    });
  } finally {
    client.release();
  }
});

/**
 * GET /api/admin-action/global-flags
 */
router.get("/global-flags", verifyJWT, verifyAdminRole, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT feature_name, is_enabled, reason, updated_at
       FROM user_feature_access
       WHERE user_id IS NULL`
    );

    return res.status(200).json({
      success: true,
      data: result.rows,
    });
  } catch (error) {
    console.error("Global flags fetch error:", error);
    return res.status(500).json({
      success: false,
      message: "Terjadi kesalahan saat mengambil global flags",
    });
  }
});

/**
 * POST /api/admin-action/global-flags
 */
router.post("/global-flags", verifyJWT, verifyAdminRole, async (req, res) => {
  const client = await pool.connect();
  
  try {
    const { flags } = req.body; // { auction_enabled: { is_enabled: false, reason: "..." }, ... }

    if (!flags || typeof flags !== "object") {
      return res.status(400).json({
        success: false,
        message: "Data flags tidak valid",
      });
    }

    await client.query("BEGIN");

    for (const [featureName, config] of Object.entries(flags)) {
      const { is_enabled, reason } = config;

      if (!is_enabled && (!reason || reason.trim().length < 20)) {
        await client.query("ROLLBACK");
        return res.status(400).json({
          success: false,
          message: `Alasan harus diisi minimal 20 karakter untuk global flag ${featureName}`,
        });
      }

      const existingFlag = await client.query(
        `SELECT feature_name FROM user_feature_access 
         WHERE user_id IS NULL AND feature_name = $1`,
        [featureName]
      );

      if (existingFlag.rows.length > 0) {
        await client.query(
          `UPDATE user_feature_access 
           SET is_enabled = $1, reason = $2, updated_at = NOW()
           WHERE user_id IS NULL AND feature_name = $3`,
          [is_enabled, is_enabled ? null : reason, featureName]
        );
      } else {
        await client.query(
          `INSERT INTO user_feature_access (user_id, feature_name, is_enabled, reason, updated_at)
           VALUES (NULL, $1, $2, $3, NOW())`,
          [featureName, is_enabled, is_enabled ? null : reason]
        );
      }
    }

    await client.query("COMMIT");

    return res.status(200).json({
      success: true,
      message: "Global flags berhasil diperbarui",
    });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Global flags update error:", error);
    return res.status(500).json({
      success: false,
      message: "Terjadi kesalahan saat memperbarui global flags",
    });
  } finally {
    client.release();
  }
});

module.exports = router;

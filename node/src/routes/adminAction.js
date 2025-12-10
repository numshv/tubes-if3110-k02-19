const express = require("express");
const { verifyJWT, verifyAdminRole } = require("../middleware/jwtAuth");
const pool = require("../config/database");

const router = express.Router();

/**
 * GET /api/admin-action/users
 */
router.get("/users", verifyJWT, verifyAdminRole, async (req, res) => {
  try {
    const { limit = 5, search = "", role = "", cursor = null, direction = "next" } = req.query;
    const parsedLimit = parseInt(limit);

    let userQuery = `SELECT user_id, name, email, role, balance, created_at FROM users`;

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

    conditions.push(`role != 'ADMIN'`);

    if (cursor) {
      if (direction === "prev") {
        conditions.push(`user_id > $${params.length + 1}`);
      } else {
        conditions.push(`user_id < $${params.length + 1}`);
      }
      params.push(parseInt(cursor));
    }

    const whereClause = conditions.length > 0 ? ` WHERE ${conditions.join(" AND ")}` : "";
    
    userQuery += whereClause;

    if (direction === "prev") {
      userQuery += ` ORDER BY user_id ASC LIMIT $${params.length + 1}`;
    } else {
      userQuery += ` ORDER BY user_id DESC LIMIT $${params.length + 1}`;
    }
    params.push(parsedLimit);

    const userResult = await pool.query(userQuery, params);
    let users = userResult.rows;

    if (direction === "prev") {
      users = users.reverse();
    }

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

    const nextCursor = users.length > 0 ? users[users.length - 1].user_id : null;
    const prevCursor = users.length > 0 ? users[0].user_id : null;
    const hasMore = users.length === parsedLimit;

    return res.status(200).json({
      success: true,
      data: {
        users,
        nextCursor,
        prevCursor,
        hasMore,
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

/**
 * GET /api/admin-action/reviews
 */
router.get("/reviews", verifyJWT, verifyAdminRole, async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const parsedPage = parseInt(page);
    const parsedLimit = parseInt(limit);
    const offset = (parsedPage - 1) * parsedLimit;

    const countResult = await pool.query("SELECT COUNT(*) FROM reviews");
    const totalReviews = parseInt(countResult.rows[0].count);
    const totalPages = Math.ceil(totalReviews / parsedLimit);

    const reviewQuery = `
      SELECT 
        r.review_id,
        r.product_id,
        r.user_id,
        r.order_id,
        r.rating,
        r.review_text,
        r.images,
        r.is_hidden,
        r.seller_reply,
        r.seller_reply_at,
        r.admin_reply,
        r.admin_reply_at,
        r.created_at,
        u.name as user_name,
        u.email as user_email,
        p.product_name,
        p.main_image_path as product_image,
        s.store_name
      FROM reviews r
      JOIN users u ON r.user_id = u.user_id
      JOIN product p ON r.product_id = p.product_id
      JOIN store s ON p.store_id = s.store_id
      ORDER BY r.review_id DESC
      LIMIT $1 OFFSET $2
    `;

    const result = await pool.query(reviewQuery, [parsedLimit, offset]);
    const reviews = result.rows;

    reviews.forEach(review => {
      review.images = review.images ? JSON.parse(review.images) : [];
    });

    return res.status(200).json({
      success: true,
      data: {
        reviews,
        page: parsedPage,
        limit: parsedLimit,
        totalPages,
        totalReviews,
      },
    });
  } catch (error) {
    console.error("Reviews fetch error:", error);
    return res.status(500).json({
      success: false,
      message: "Terjadi kesalahan saat mengambil data review",
    });
  }
});

/**
 * POST /api/admin-action/reviews/:reviewId/hide
 */
router.post("/reviews/:reviewId/hide", verifyJWT, verifyAdminRole, async (req, res) => {
  try {
    const { reviewId } = req.params;
    const { isHidden } = req.body;

    if (typeof isHidden !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "Status hidden harus berupa boolean",
      });
    }

    const checkResult = await pool.query(
      "SELECT review_id FROM reviews WHERE review_id = $1",
      [reviewId]
    );

    if (checkResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Review tidak ditemukan",
      });
    }

    // Update review hidden status
    await pool.query(
      `UPDATE reviews 
       SET is_hidden = $1
       WHERE review_id = $2`,
      [isHidden, reviewId]
    );

    return res.status(200).json({
      success: true,
      message: isHidden 
        ? "Review berhasil disembunyikan" 
        : "Review berhasil ditampilkan kembali",
    });
  } catch (error) {
    console.error("Hide review error:", error);
    return res.status(500).json({
      success: false,
      message: "Terjadi kesalahan saat memperbarui status review",
    });
  }
});

/**
 * POST /api/admin-action/reviews/:reviewId/respond
 */
router.post("/reviews/:reviewId/respond", verifyJWT, verifyAdminRole, async (req, res) => {
  try {
    const { reviewId } = req.params;
    const { responseText } = req.body;

    if (!responseText || responseText.trim().length < 10) {
      return res.status(400).json({
        success: false,
        message: "Balasan harus minimal 10 karakter",
      });
    }

    if (responseText.length > 500) {
      return res.status(400).json({
        success: false,
        message: "Balasan maksimal 500 karakter",
      });
    }

    // Check if review exists
    const reviewResult = await pool.query(
      "SELECT review_id, admin_reply FROM reviews WHERE review_id = $1",
      [reviewId]
    );

    if (reviewResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Review tidak ditemukan",
      });
    }

    const review = reviewResult.rows[0];

    if (review.admin_reply) {
      return res.status(400).json({
        success: false,
        message: "Admin sudah memberikan balasan",
      });
    }

    await pool.query(
      `UPDATE reviews 
       SET admin_reply = $1, admin_reply_at = NOW()
       WHERE review_id = $2`,
      [responseText.trim(), reviewId]
    );

    return res.status(200).json({
      success: true,
      message: "Balasan berhasil dikirim",
    });
  } catch (error) {
    console.error("Respond review error:", error);
    return res.status(500).json({
      success: false,
      message: "Terjadi kesalahan saat mengirim balasan",
    });
  }
});

/**
 * GET /api/admin-action/reviews/:reviewId
 */
router.get("/reviews/:reviewId", verifyJWT, verifyAdminRole, async (req, res) => {
  try {
    const { reviewId } = req.params;

    const result = await pool.query(
      `SELECT 
        r.review_id,
        r.product_id,
        r.user_id,
        r.order_id,
        r.rating,
        r.review_text,
        r.images,
        r.is_hidden,
        r.seller_reply,
        r.seller_reply_at,
        r.admin_reply,
        r.admin_reply_at,
        r.created_at,
        u.name as user_name,
        u.email as user_email,
        p.product_name,
        p.main_image_path as product_image,
        s.store_name,
        s.store_id
      FROM reviews r
      JOIN users u ON r.user_id = u.user_id
      JOIN product p ON r.product_id = p.product_id
      JOIN store s ON p.store_id = s.store_id
      WHERE r.review_id = $1`,
      [reviewId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Review tidak ditemukan",
      });
    }

    const review = result.rows[0];
    review.images = review.images ? JSON.parse(review.images) : [];

    return res.status(200).json({
      success: true,
      data: review,
    });
  } catch (error) {
    console.error("Review detail fetch error:", error);
    return res.status(500).json({
      success: false,
      message: "Terjadi kesalahan saat mengambil detail review",
    });
  }
});

module.exports = router;

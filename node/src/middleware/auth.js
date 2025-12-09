const pool = require("../config/database");

const verifySession = async (req, res, next) => {
  try {
    // Get session ID from cookie
    const sessionId = req.cookies?.PHPSESSID;

    if (!sessionId) {
      return res.status(401).json({ error: "No session found" });
    }

    // Check session in database
    const result = await pool.query(
      `SELECT * FROM sessions 
       WHERE session_id = $1 AND expires_at > CURRENT_TIMESTAMP`,
      [sessionId]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ error: "Invalid or expired session" });
    }

    // Attach user info to request
    const session = result.rows[0];
    req.user = {
      userId: session.user_id,
      role: session.user_role,
      name: session.user_name,
      email: session.user_email,
      storeId: session.store_id,
    };

    next();
  } catch (error) {
    console.error("Session verification error:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

const verifySocketSession = async (socket, next) => {
  try {
    // Parse cookies from handshake
    const cookies = socket.handshake.headers.cookie;
    console.log("SOCKET AUTH: Receiving cookies:", cookies ? "Yes" : "No"); // <--- LOG 1
    if (!cookies) {
      return next(new Error("No cookies provided"));
    }

    // Extract PHPSESSID from cookies
    const sessionMatch = cookies.match(/PHPSESSID=([^;]+)/);
    if (!sessionMatch) {
      return next(new Error("No session cookie found"));
    }

    const sessionId = sessionMatch[1];
    console.log("SOCKET AUTH: Session ID found:", sessionId); // <--- LOG 2

    // Verify session in database
    const result = await pool.query(
      `SELECT * FROM sessions 
       WHERE session_id = $1 AND expires_at > CURRENT_TIMESTAMP`,
      [sessionId]
    );

    if (result.rows.length === 0) {
      console.log("SOCKET AUTH: Session ID Invalid or Expired!");
      return next(new Error("Invalid or expired session"));
    }

    console.log("SOCKET AUTH: Session Valid for User:", result.rows[0].user_id); // <--- LOG 4 (Sukses)

    // Attach user info to socket
    const session = result.rows[0];
    socket.user = {
      userId: session.user_id,
      role: session.user_role,
      name: session.user_name,
      email: session.user_email,
      storeId: session.store_id,
    };

    next();
  } catch (error) {
    console.error("Socket session verification error:", error);
    next(new Error("Authentication failed"));
  }
};

const checkFeatureAccess = (featureName) => {
  return async (req, res, next) => {
    try {
      const userId = req.user?.userId;

      // Check global feature flag
      const globalResult = await pool.query(
        `SELECT is_enabled, reason FROM user_feature_access 
         WHERE user_id IS NULL AND feature_name = $1`,
        [featureName]
      );

      if (globalResult.rows.length > 0 && !globalResult.rows[0].is_enabled) {
        return res.status(403).json({
          error: "Feature disabled",
          reason: "Fitur sedang dalam maintenance",
          isGlobal: true,
        });
      }

      // Check user-specific feature flag
      if (userId) {
        const userResult = await pool.query(
          `SELECT is_enabled, reason FROM user_feature_access 
           WHERE user_id = $1 AND feature_name = $2`,
          [userId, featureName]
        );

        if (userResult.rows.length > 0 && !userResult.rows[0].is_enabled) {
          return res.status(403).json({
            error: "Feature disabled",
            reason:
              userResult.rows[0].reason ||
              "Fitur dinonaktifkan untuk akun Anda",
            isGlobal: false,
          });
        }
      }

      next();
    } catch (error) {
      console.error("Feature access check error:", error);
      return res.status(500).json({ error: "Internal server error" });
    }
  };
};

/**
 * Check feature access for WebSocket
 */
const checkSocketFeatureAccess = async (userId, featureName) => {
  try {
    // Check global feature flag
    const globalResult = await pool.query(
      `SELECT is_enabled, reason FROM user_feature_access 
       WHERE user_id IS NULL AND feature_name = $1`,
      [featureName]
    );

    if (globalResult.rows.length > 0 && !globalResult.rows[0].is_enabled) {
      return {
        allowed: false,
        reason: "Fitur sedang dalam maintenance",
        isGlobal: true,
      };
    }

    // Check user-specific feature flag
    if (userId) {
      const userResult = await pool.query(
        `SELECT is_enabled, reason FROM user_feature_access 
         WHERE user_id = $1 AND feature_name = $2`,
        [userId, featureName]
      );

      if (userResult.rows.length > 0 && !userResult.rows[0].is_enabled) {
        return {
          allowed: false,
          reason:
            userResult.rows[0].reason || "Fitur dinonaktifkan untuk akun Anda",
          isGlobal: false,
        };
      }
    }

    return { allowed: true };
  } catch (error) {
    console.error("Socket feature access check error:", error);
    return { allowed: false, reason: "Terjadi kesalahan server" };
  }
};

module.exports = {
  verifySession,
  verifySocketSession,
  checkFeatureAccess,
  checkSocketFeatureAccess,
};

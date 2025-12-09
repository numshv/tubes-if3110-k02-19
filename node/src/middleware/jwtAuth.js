const jwt = require("jsonwebtoken");

const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN.toString() || "1h";

const generateToken = (payload) => {
  return jwt.sign(payload, JWT_SECRET, {
    expiresIn: JWT_EXPIRES_IN,
  });
};

const verifyToken = (token) => {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (error) {
    throw new Error("Invalid or expired token");
  }
};

// middleware JWT verif
const verifyJWT = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ 
        error: "Access denied. No token provided.",
        authenticated: false 
      });
    }

    const token = authHeader.substring(7); // Remove 'Bearer '

    try {
      const decoded = verifyToken(token);
      req.admin = decoded;
      next();
    } catch (error) {
      return res.status(401).json({ 
        error: "Invalid or expired token",
        authenticated: false 
      });
    }
  } catch (error) {
    console.error("JWT verification error:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

// admin middleware
const verifyAdminRole = (req, res, next) => {
  if (!req.admin || req.admin.role !== "ADMIN") {
    return res.status(403).json({ 
      error: "Access denied. Admin privileges required.",
      authenticated: false 
    });
  }
  next();
};

module.exports = {
  generateToken,
  verifyToken,
  verifyJWT,
  verifyAdminRole,
  JWT_SECRET,
};

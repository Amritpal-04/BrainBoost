const jwt = require("jsonwebtoken");
const User = require("../Models/User");

async function ensureAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.match(/^Bearer\s+(.+)$/i)?.[1] || "";

  if (!token) {
    return res.status(401).json({ success: false, message: "Please log in to continue." });
  }
  if (!process.env.JWT_SECRET?.trim()) {
    return res.status(503).json({ success: false, message: "Authentication is not configured on the server." });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    if (!payload || !payload.id) return res.status(401).json({ success: false, message: "Invalid session." });
    const user = await User.findById(payload.id).select("-password").lean();
    if (!user) return res.status(401).json({ success: false, message: "Account unavailable." });
    req.user = { ...user, id: String(user._id), role: user.role || "student" };
  } catch (error) {
    if (!(error instanceof jwt.JsonWebTokenError) && error.name !== "CastError") {
      return res.status(503).json({ success: false, message: "Account verification is temporarily unavailable." });
    }
    return res.status(401).json({
      success: false,
      message: "Your session has expired. Please log in again.",
    });
  }
  return next();
}

function requireRole(role) {
  return (req, res, next) => {
    if (req.user.role !== role) {
      return res.status(403).json({ success: false, message: "Your account cannot perform this action." });
    }
    next();
  };
}

module.exports = { ensureAuth, requireRole };

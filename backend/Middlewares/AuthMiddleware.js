const { ensureAuth } = require("./ensureAuth");

// Preserve the older middleware's req.auth interface while sharing verification.
module.exports = (req, res, next) => ensureAuth(req, res, () => {
  req.auth = { id: req.user.id };
  next();
});

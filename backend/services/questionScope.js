const practiceScope = { $or: [{ scope: "practice" }, { scope: { $exists: false } }] };
module.exports = { practiceScope };

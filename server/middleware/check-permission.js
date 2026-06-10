const { CRUD_OPERATIONS } = require('../types/userPermissions');

module.exports = function checkPermission(action) {
  if (!CRUD_OPERATIONS[action]) {
    throw new Error(`Unknown permission action "${action}"`);
  }
  return (req, res, next) => {
    if (!req.user)
      return res.status(401).json({ message: 'Not authenticated' });

    const perms = req.user.permissions || {};

    if (!perms[action]) {
      return res
        .status(403)
        .json({ message: `Forbidden: no "${action}" permission` });
    }

    next();
  };
};

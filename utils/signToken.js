const jwt = require('jsonwebtoken');

// Signs a JWT containing the user's id and role.
// Used right after registration and login.
const signToken = (id, role) => {
  return jwt.sign({ id, role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
};

module.exports = signToken;

const jwt = require('jsonwebtoken');

/**
 * Generate a cryptographically signed JSON Web Token (JWT)
 *
 * @param {string} userId - MongoDB _id of the authenticated user
 * @param {string} role - Role enum ('restaurant', 'ngo', 'admin')
 * @returns {string} Signed JWT token string
 */
const generateToken = (userId, role) => {
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    throw new Error('FATAL: JWT_SECRET environment variable is missing.');
  }

  return jwt.sign(
    {
      id: userId,
      role: role,
    },
    secret,
    {
      expiresIn: process.env.JWT_EXPIRE || '30d',
    }
  );
};

module.exports = generateToken;

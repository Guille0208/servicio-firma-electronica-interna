const jwt = require('jsonwebtoken');
require('dotenv').config();

function generarToken(usuario, rol) {
  return jwt.sign(
    {
      usuario,
      rol
    },
    process.env.JWT_SECRET,
    {
      expiresIn: process.env.JWT_EXPIRES_IN || '24h'
    }
  );
}

module.exports = {
  generarToken
};
'use strict';
const express = require('express');
const router = express.Router();
const { verificarToken } = require('../middleware/auth.middleware');
const p6 = require('../controllers/p6-integracion.controller');
function soloDirector(req, res, next) {
  if (String(req.usuario?.rol || '').toUpperCase() !== 'DIRECTOR') {
    return res.status(403).json({ status: 'ERROR', mensaje: 'Solo el Director puede utilizar la firma P6' });
  }
  next();
}
router.use(verificarToken, soloDirector);
router.post('/:id/p6/firmar/:tipo', p6.firmar);
router.post('/:id/p6/verificar/:tipo', p6.verificar);
router.get('/:id/p6/estado/:tipo', p6.estado);
module.exports = router;

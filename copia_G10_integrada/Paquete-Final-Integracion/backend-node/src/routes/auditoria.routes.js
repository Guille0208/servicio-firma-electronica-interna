const express = require('express');
const router = express.Router();

const {
  listarAuditoria
} = require('../controllers/auditoria.controller');

router.get('/', listarAuditoria);

module.exports = router;
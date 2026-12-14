const express = require('express');
const router = express.Router();

const {
  programarAudiencia,
  listarPorConciliador,
  listarPorNotificador,
  obtenerAudienciaPorId,
  registrarResultado
} = require('../controllers/audiencia.controller');


router.post(
  '/programar',
  programarAudiencia
);


router.get(
  '/conciliador/:id',
  listarPorConciliador
);

router.get(
  '/notificador/:id',
  listarPorNotificador
);

router.get(
  '/:id',
  obtenerAudienciaPorId
);


router.put(
  '/:id/resultado',
  registrarResultado
);


module.exports = router;
const express = require('express');
const router = express.Router();

const {
  listarUsuarios,
  registrarUsuario,
  actualizarUsuario,
  eliminarUsuario,
  contarPorRol,
  listarPorRol
} = require('../controllers/usuario.controller');

router.get('/', listarUsuarios);

router.get(
  '/count/rol/:rol',
  contarPorRol
);
router.get(
  '/rol/:rol',
  listarPorRol
);

router.post(
  '/registrar',
  registrarUsuario
);

router.put(
  '/:id',
  actualizarUsuario
);

router.delete(
  '/:id',
  eliminarUsuario
);


module.exports = router;
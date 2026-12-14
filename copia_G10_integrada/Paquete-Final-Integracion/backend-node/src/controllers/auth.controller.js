const bcrypt = require('bcrypt');

const db = require('../config/db');
const { generarToken } = require('../utils/jwt');

const ROLES_PERMITIDOS = [
  'ADMINISTRADOR',
  'DIRECTOR',
  'CONCILIADOR',
  'ABOGADO',
  'NOTIFICADOR',
  'SECRETARIO'
];

async function login(req, res) {
  try {
    const { usuario, contrasena, rol } = req.body;

    if (!usuario || !contrasena || !rol) {
      return res.status(400).json({
        mensaje: 'Usuario, contraseña y rol son obligatorios'
      });
    }

    const rolSeleccionado = String(rol).trim().toUpperCase();

    if (!ROLES_PERMITIDOS.includes(rolSeleccionado)) {
      return res.status(400).json({
        mensaje: 'El rol seleccionado no es válido'
      });
    }

    // Buscar usuario
    const [usuarios] = await db.query(
      `
      SELECT *
      FROM usuarios_sistema
      WHERE usuario = ?
      LIMIT 1
      `,
      [usuario]
    );

    if (usuarios.length === 0) {
      return res.status(401).json({
        mensaje: 'Usuario o contraseña incorrectos'
      });
    }

    const user = usuarios[0];

    // Validar contraseña
    const passwordValida = await bcrypt.compare(
      contrasena,
      user.contrasena
    );

    if (!passwordValida) {
      return res.status(401).json({
        mensaje: 'Usuario o contraseña incorrectos'
      });
    }

    // Verificar estado del usuario
    if (
      user.estado &&
      String(user.estado).toUpperCase() !== 'ACTIVO'
    ) {
      return res.status(403).json({
        mensaje: 'Usuario inactivo'
      });
    }

    // Consultar roles asignados en la base de datos
    const [rolesRows] = await db.query(
      `
      SELECT rol
      FROM usuario_roles
      WHERE usuario_id = ?
      `,
      [user.id]
    );

    const roles = rolesRows
      .filter(r => typeof r.rol === 'string')
      .map(r => r.rol.trim().toUpperCase());

    // Verificar que el usuario pertenezca al rol elegido
    if (!roles.includes(rolSeleccionado)) {
      return res.status(403).json({
        mensaje:
          'Acceso denegado: Las credenciales no corresponden al rol seleccionado.'
      });
    }

    // Generar token con el rol autorizado
    const token = generarToken(
      user.usuario,
      rolSeleccionado
    );

    // Respuesta de autenticación
    return res.json({
      id: user.id,
      nombreCompleto: user.nombre_completo,
      dni: user.dni,
      telefono: user.telefono,
      direccion: user.direccion,
      correoElectronico: user.correo_electronico,
      usuario: user.usuario,
      estado: user.estado,
      roles,
      rolActivo: rolSeleccionado,
      nroRegistro: user.nro_registro,
      nroEspecializacion: user.nro_especializacion,
      nroColegiatura: user.nro_colegiatura,
      token
    });

  } catch (error) {
    console.error('Error en login:', error);

    return res.status(500).json({
      mensaje: 'Error interno del servidor'
    });
  }
}

module.exports = {
  login
};

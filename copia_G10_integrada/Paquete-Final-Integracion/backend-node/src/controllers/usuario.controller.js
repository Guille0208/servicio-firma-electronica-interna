const db = require('../config/db');

// ==============================
// LISTAR USUARIOS
// ==============================
async function listarUsuarios(req, res) {
  try {
    const [usuarios] = await db.query(`
      SELECT
        u.id,
        u.nombre_completo AS nombreCompleto,
        u.dni,
        u.telefono,
        u.direccion,
        u.correo_electronico AS correoElectronico,
        u.usuario,
        u.estado,
        u.fecha_registro AS fechaRegistro,
        u.nro_colegiatura AS nroColegiatura,
        u.nro_especializacion AS nroEspecializacion,
        u.nro_registro AS nroRegistro
      FROM usuarios_sistema u
      ORDER BY u.id
    `);

    for (const usuario of usuarios) {
      const [roles] = await db.query(
        `SELECT rol
         FROM usuario_roles
         WHERE usuario_id = ?`,
        [usuario.id]
      );

      usuario.roles = roles.map(r => r.rol);
    }

    res.json(usuarios);

  } catch (error) {
    console.error('Error listando usuarios:', error);

    res.status(500).json({
      mensaje: 'Error al obtener usuarios'
    });
  }
}


// ==============================
// REGISTRAR USUARIO
// ==============================
async function registrarUsuario(req, res) {
  try {
    const {
      nombreCompleto,
      dni,
      telefono,
      direccion,
      correoElectronico,
      usuario,
      contrasena,
      roles = [],
      estado = 'ACTIVO',
      nroRegistro,
      nroEspecializacion,
      nroColegiatura
    } = req.body;

    if (
      !nombreCompleto ||
      !dni ||
      !telefono ||
      !usuario ||
      !contrasena ||
      roles.length === 0
    ) {
      return res.status(400).json({
        mensaje: 'Faltan datos obligatorios'
      });
    }

    const [existente] = await db.query(
      `SELECT id
       FROM usuarios_sistema
       WHERE usuario = ?`,
      [usuario]
    );

    if (existente.length > 0) {
      return res.status(409).json({
        mensaje: 'El nombre de usuario ya existe'
      });
    }

    // La BD todavía conserva la columna "rol".
    // Guardamos allí el primer rol para mantener compatibilidad.
    const rolPrincipal = roles[0];

    const [resultado] = await db.query(`
      INSERT INTO usuarios_sistema (
        nombre_completo,
        dni,
        telefono,
        direccion,
        correo_electronico,
        usuario,
        contrasena,
        rol,
        estado,
        fecha_registro,
        nro_registro,
        nro_especializacion,
        nro_colegiatura
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, CURDATE(), ?, ?, ?)
    `, [
      nombreCompleto,
      dni,
      telefono,
      direccion || null,
      correoElectronico || null,
      usuario,
      contrasena,
      rolPrincipal,
      estado,
      nroRegistro || null,
      nroEspecializacion || null,
      nroColegiatura || null
    ]);

    const nuevoId = resultado.insertId;

    for (const rol of roles) {
      await db.query(
        `INSERT INTO usuario_roles (usuario_id, rol)
         VALUES (?, ?)`,
        [nuevoId, rol]
      );
    }

    await db.query(`
      INSERT INTO auditoria (
        fecha_hora,
        usuario_nombre,
        accion,
        detalles,
        solicitud_id
      )
      VALUES (
        NOW(),
        'Administrador',
        'REGISTRO',
        ?,
        NULL
      )
    `, [
      `Se registró nuevo personal: ${nombreCompleto} (${roles.join(', ')})`
    ]);

    res.status(201).json({
      id: nuevoId,
      mensaje: 'Usuario registrado correctamente'
    });

  } catch (error) {
    console.error('Error registrando usuario:', error);

    res.status(500).json({
      mensaje: 'Error al registrar usuario'
    });
  }
}


// ==============================
// ACTUALIZAR USUARIO
// ==============================
async function actualizarUsuario(req, res) {
  try {
    const { id } = req.params;

    const {
      nombreCompleto,
      dni,
      telefono,
      direccion,
      correoElectronico,
      usuario,
      contrasena,
      roles = [],
      estado,
      nroRegistro,
      nroEspecializacion,
      nroColegiatura
    } = req.body;

    const [usuarioActual] = await db.query(
      `SELECT *
       FROM usuarios_sistema
       WHERE id = ?`,
      [id]
    );

    if (usuarioActual.length === 0) {
      return res.status(404).json({
        mensaje: 'Usuario no encontrado'
      });
    }

    const rolPrincipal =
      roles.length > 0
        ? roles[0]
        : usuarioActual[0].rol;

    // Igual que Spring:
    // si contraseña viene vacía, no se modifica.
    if (contrasena && contrasena.trim() !== '') {

      await db.query(`
        UPDATE usuarios_sistema
        SET
          nombre_completo = ?,
          dni = ?,
          telefono = ?,
          direccion = ?,
          correo_electronico = ?,
          usuario = ?,
          contrasena = ?,
          rol = ?,
          estado = ?,
          nro_registro = ?,
          nro_especializacion = ?,
          nro_colegiatura = ?
        WHERE id = ?
      `, [
        nombreCompleto,
        dni,
        telefono,
        direccion || null,
        correoElectronico || null,
        usuario,
        contrasena,
        rolPrincipal,
        estado,
        nroRegistro || null,
        nroEspecializacion || null,
        nroColegiatura || null,
        id
      ]);

    } else {

      await db.query(`
        UPDATE usuarios_sistema
        SET
          nombre_completo = ?,
          dni = ?,
          telefono = ?,
          direccion = ?,
          correo_electronico = ?,
          usuario = ?,
          rol = ?,
          estado = ?,
          nro_registro = ?,
          nro_especializacion = ?,
          nro_colegiatura = ?
        WHERE id = ?
      `, [
        nombreCompleto,
        dni,
        telefono,
        direccion || null,
        correoElectronico || null,
        usuario,
        rolPrincipal,
        estado,
        nroRegistro || null,
        nroEspecializacion || null,
        nroColegiatura || null,
        id
      ]);
    }

    // Actualizar roles
    await db.query(
      `DELETE FROM usuario_roles
       WHERE usuario_id = ?`,
      [id]
    );

    for (const rol of roles) {
      await db.query(
        `INSERT INTO usuario_roles (usuario_id, rol)
         VALUES (?, ?)`,
        [id, rol]
      );
    }

    await db.query(`
      INSERT INTO auditoria (
        fecha_hora,
        usuario_nombre,
        accion,
        detalles,
        solicitud_id
      )
      VALUES (
        NOW(),
        'Administrador',
        'ACTUALIZACIÓN',
        ?,
        NULL
      )
    `, [
      `Se actualizaron datos de: ${usuario}`
    ]);

    res.json({
      mensaje: 'Usuario actualizado correctamente'
    });

  } catch (error) {
    console.error('Error actualizando usuario:', error);

    res.status(500).json({
      mensaje: 'Error al actualizar usuario'
    });
  }
}


// ==============================
// ELIMINAR USUARIO
// ==============================
async function eliminarUsuario(req, res) {
  try {
    const { id } = req.params;

    const [usuarios] = await db.query(
      `SELECT usuario
       FROM usuarios_sistema
       WHERE id = ?`,
      [id]
    );

    if (usuarios.length === 0) {
      return res.status(404).json({
        mensaje: 'Usuario no encontrado'
      });
    }

    const nombreUsuario =
      usuarios[0].usuario;

    // Primero eliminamos roles para evitar conflicto de FK.
    await db.query(
      `DELETE FROM usuario_roles
       WHERE usuario_id = ?`,
      [id]
    );

    await db.query(
      `DELETE FROM usuarios_sistema
       WHERE id = ?`,
      [id]
    );

    await db.query(`
      INSERT INTO auditoria (
        fecha_hora,
        usuario_nombre,
        accion,
        detalles,
        solicitud_id
      )
      VALUES (
        NOW(),
        'Administrador',
        'ELIMINACIÓN',
        ?,
        NULL
      )
    `, [
      `Se eliminó a: ${nombreUsuario}`
    ]);

    res.status(204).send();

  } catch (error) {
    console.error('Error eliminando usuario:', error);

    res.status(500).json({
      mensaje: 'Error al eliminar usuario'
    });
  }
}
// ==============================
// CONTAR USUARIOS POR ROL
// ==============================
async function contarPorRol(req, res) {
  try {
    const { rol } = req.params;

    const [resultado] = await db.query(`
      SELECT COUNT(DISTINCT u.id) AS total
      FROM usuarios_sistema u
      INNER JOIN usuario_roles ur
        ON ur.usuario_id = u.id
      WHERE UPPER(ur.rol) = UPPER(?)
        AND u.estado = 'ACTIVO'
    `, [rol]);

    res.json(resultado[0].total);

  } catch (error) {
    console.error('Error contando usuarios por rol:', error);

    res.status(500).json({
      mensaje: 'Error al contar usuarios por rol'
    });
  }
}
async function listarPorRol(req, res) {
  try {
    const { rol } = req.params;

    const [usuarios] = await db.query(`
      SELECT DISTINCT
        u.id,
        u.nombre_completo AS nombreCompleto,
        u.dni,
        u.telefono,
        u.direccion,
        u.correo_electronico AS correoElectronico,
        u.estado,
        u.nro_registro AS nroRegistro,
        u.nro_especializacion AS nroEspecializacion,
        u.nro_colegiatura AS nroColegiatura

      FROM usuarios_sistema u

      INNER JOIN usuario_roles ur
        ON ur.usuario_id = u.id

      WHERE UPPER(ur.rol) = UPPER(?)

      ORDER BY u.nombre_completo
    `, [rol]);

    res.json(usuarios);

  } catch (error) {
    console.error(
      'Error listando usuarios por rol:',
      error
    );

    res.status(500).json({
      mensaje: 'Error al obtener usuarios por rol'
    });
  }
}

module.exports = {
  listarUsuarios,
  registrarUsuario,
  actualizarUsuario,
  eliminarUsuario,
  contarPorRol,
  listarPorRol
};
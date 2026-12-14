# PASO 541 - Convierte 77 alertas con validacion, copia de seguridad y build.
# Ejecutar desde la carpeta frontend-astro. No modifica backend ni MySQL.
$ErrorActionPreference = 'Stop'
$root = (Get-Location).Path
if (-not (Test-Path -LiteralPath (Join-Path $root 'astro.config.mjs')) -and
    -not (Test-Path -LiteralPath (Join-Path $root 'astro.config.ts'))) {
    throw 'Ejecuta este archivo desde frontend-astro (no se encontro astro.config).'
}

$manifestJson = @'
[
  {
    "Path": "src/pages/reportes.astro",
    "Line": 1277,
    "Old": "alert(\n            \"No hay datos para exportar en este rango de fechas.\"\n          )",
    "New": "window.mostrarModalSistema({ titulo: \"Atención\", mensaje: \"No hay datos para exportar en este rango de fechas.\", tipo: \"advertencia\", textoAceptar: \"Entendido\" })",
    "Await": false
  },
  {
    "Path": "src/pages/abogado/historial-abogado.astro",
    "Line": 849,
    "Old": "alert(\n        'Este expediente no tiene audiencia registrada.'\n      )",
    "New": "window.mostrarModalSistema({ titulo: \"No se pudo completar\", mensaje: 'Este expediente no tiene audiencia registrada.', tipo: \"error\", textoAceptar: \"Entendido\" })",
    "Await": false
  },
  {
    "Path": "src/pages/abogado/historial-abogado.astro",
    "Line": 904,
    "Old": "alert(\n        'No hay acta registrada para este expediente.'\n      )",
    "New": "window.mostrarModalSistema({ titulo: \"Aviso\", mensaje: 'No hay acta registrada para este expediente.', tipo: \"info\", textoAceptar: \"Entendido\" })",
    "Await": false
  },
  {
    "Path": "src/pages/abogado/historial-abogado.astro",
    "Line": 921,
    "Old": "alert(\n        'El acta existe pero no tiene archivo PDF asociado.'\n      )",
    "New": "window.mostrarModalSistema({ titulo: \"No se pudo completar\", mensaje: 'El acta existe pero no tiene archivo PDF asociado.', tipo: \"error\", textoAceptar: \"Entendido\" })",
    "Await": false
  },
  {
    "Path": "src/pages/abogado/historial-abogado.astro",
    "Line": 943,
    "Old": "alert(\n      'No se pudo abrir el documento del expediente.'\n    )",
    "New": "window.mostrarModalSistema({ titulo: \"No se pudo completar\", mensaje: 'No se pudo abrir el documento del expediente.', tipo: \"error\", textoAceptar: \"Entendido\" })",
    "Await": false
  },
  {
    "Path": "src/pages/conciliador/evaluar/[id].astro",
    "Line": 714,
    "Old": "alert(\n      mensaje\n    )",
    "New": "await window.mostrarModalSistema({ titulo: \"Aviso\", mensaje: mensaje, tipo: \"info\", textoAceptar: \"Entendido\" })",
    "Await": true
  },
  {
    "Path": "src/pages/conciliador/evaluar/[id].astro",
    "Line": 743,
    "Old": "alert(\n      'Error en el servidor al actualizar el estado.'\n    )",
    "New": "window.mostrarModalSistema({ titulo: \"No se pudo completar\", mensaje: 'Error en el servidor al actualizar el estado.', tipo: \"error\", textoAceptar: \"Entendido\" })",
    "Await": false
  },
  {
    "Path": "src/pages/conciliador/generacion-acta-acuerdo-parcial/[id].astro",
    "Line": 636,
    "Old": "alert(\n      'No se pudo cargar la audiencia.'\n    )",
    "New": "window.mostrarModalSistema({ titulo: \"No se pudo completar\", mensaje: 'No se pudo cargar la audiencia.', tipo: \"error\", textoAceptar: \"Entendido\" })",
    "Await": false
  },
  {
    "Path": "src/pages/conciliador/generacion-acta-acuerdo-parcial/[id].astro",
    "Line": 2523,
    "Old": "alert(\n      '✅ Proceso Finalizado. Acta Guardada en Base de Datos.'\n    )",
    "New": "await window.mostrarModalSistema({ titulo: \"Operación completada\", mensaje: '✅ Proceso Finalizado. Acta Guardada en Base de Datos.', tipo: \"exito\", textoAceptar: \"Entendido\" })",
    "Await": true
  },
  {
    "Path": "src/pages/conciliador/generacion-acta-acuerdo-parcial/[id].astro",
    "Line": 2541,
    "Old": "alert(\n      '❌ Error: ' +\n      error.message\n    )",
    "New": "window.mostrarModalSistema({ titulo: \"No se pudo completar\", mensaje: '❌ Error: ' +\n      error.message, tipo: \"error\", textoAceptar: \"Entendido\" })",
    "Await": false
  },
  {
    "Path": "src/pages/conciliador/generacion-acta-acuerdo-parcial-propuestas/[id].astro",
    "Line": 664,
    "Old": "alert(\n      'No se pudo cargar la audiencia.'\n    )",
    "New": "window.mostrarModalSistema({ titulo: \"No se pudo completar\", mensaje: 'No se pudo cargar la audiencia.', tipo: \"error\", textoAceptar: \"Entendido\" })",
    "Await": false
  },
  {
    "Path": "src/pages/conciliador/generacion-acta-acuerdo-parcial-propuestas/[id].astro",
    "Line": 2517,
    "Old": "alert(\n      '✅ Proceso Finalizado. Acta Guardada.'\n    )",
    "New": "await window.mostrarModalSistema({ titulo: \"Operación completada\", mensaje: '✅ Proceso Finalizado. Acta Guardada.', tipo: \"exito\", textoAceptar: \"Entendido\" })",
    "Await": true
  },
  {
    "Path": "src/pages/conciliador/generacion-acta-acuerdo-parcial-propuestas/[id].astro",
    "Line": 2534,
    "Old": "alert(\n      '❌ Error: ' +\n      error.message\n    )",
    "New": "window.mostrarModalSistema({ titulo: \"No se pudo completar\", mensaje: '❌ Error: ' +\n      error.message, tipo: \"error\", textoAceptar: \"Entendido\" })",
    "Await": false
  },
  {
    "Path": "src/pages/conciliador/generacion-acta-acuerdo-sustento-probable/[id].astro",
    "Line": 501,
    "Old": "alert(\n      'No se pudo cargar la audiencia.'\n    )",
    "New": "window.mostrarModalSistema({ titulo: \"No se pudo completar\", mensaje: 'No se pudo cargar la audiencia.', tipo: \"error\", textoAceptar: \"Entendido\" })",
    "Await": false
  },
  {
    "Path": "src/pages/conciliador/generacion-acta-acuerdo-sustento-probable/[id].astro",
    "Line": 1977,
    "Old": "alert(\n      '✅ Proceso Finalizado. Acta Guardada.'\n    )",
    "New": "await window.mostrarModalSistema({ titulo: \"Operación completada\", mensaje: '✅ Proceso Finalizado. Acta Guardada.', tipo: \"exito\", textoAceptar: \"Entendido\" })",
    "Await": true
  },
  {
    "Path": "src/pages/conciliador/generacion-acta-acuerdo-sustento-probable/[id].astro",
    "Line": 1991,
    "Old": "alert(\n      '❌ Error: ' +\n      error.message\n    )",
    "New": "window.mostrarModalSistema({ titulo: \"No se pudo completar\", mensaje: '❌ Error: ' +\n      error.message, tipo: \"error\", textoAceptar: \"Entendido\" })",
    "Await": false
  },
  {
    "Path": "src/pages/conciliador/generacion-acta-acuerdo_total/[id].astro",
    "Line": 558,
    "Old": "alert(\n      'No se pudo cargar la información de la audiencia.'\n    )",
    "New": "window.mostrarModalSistema({ titulo: \"No se pudo completar\", mensaje: 'No se pudo cargar la información de la audiencia.', tipo: \"error\", textoAceptar: \"Entendido\" })",
    "Await": false
  },
  {
    "Path": "src/pages/conciliador/generacion-acta-acuerdo_total/[id].astro",
    "Line": 1909,
    "Old": "alert(\n      '✅ Acta guardada y proceso finalizado correctamente.'\n    )",
    "New": "await window.mostrarModalSistema({ titulo: \"Operación completada\", mensaje: '✅ Acta guardada y proceso finalizado correctamente.', tipo: \"exito\", textoAceptar: \"Entendido\" })",
    "Await": true
  },
  {
    "Path": "src/pages/conciliador/generacion-acta-acuerdo_total/[id].astro",
    "Line": 1927,
    "Old": "alert(\n      '❌ Error: ' +\n      error.message\n    )",
    "New": "window.mostrarModalSistema({ titulo: \"No se pudo completar\", mensaje: '❌ Error: ' +\n      error.message, tipo: \"error\", textoAceptar: \"Entendido\" })",
    "Await": false
  },
  {
    "Path": "src/pages/conciliador/generacion-acta-asistencia-invitacion/[id].astro",
    "Line": 637,
    "Old": "alert(\n      'No se pudo cargar la audiencia.'\n    )",
    "New": "window.mostrarModalSistema({ titulo: \"No se pudo completar\", mensaje: 'No se pudo cargar la audiencia.', tipo: \"error\", textoAceptar: \"Entendido\" })",
    "Await": false
  },
  {
    "Path": "src/pages/conciliador/generacion-acta-asistencia-invitacion/[id].astro",
    "Line": 748,
    "Old": "alert(\n      'Por favor ingrese la nueva fecha y hora de la audiencia.'\n    )",
    "New": "window.mostrarModalSistema({ titulo: \"Atención\", mensaje: 'Por favor ingrese la nueva fecha y hora de la audiencia.', tipo: \"advertencia\", textoAceptar: \"Entendido\" })",
    "Await": false
  },
  {
    "Path": "src/pages/conciliador/generacion-acta-asistencia-invitacion/[id].astro",
    "Line": 1686,
    "Old": "alert(\n      '✅ Proceso Finalizado. Se ha registrado la reprogramación y guardado la constancia.'\n    )",
    "New": "await window.mostrarModalSistema({ titulo: \"Operación completada\", mensaje: '✅ Proceso Finalizado. Se ha registrado la reprogramación y guardado la constancia.', tipo: \"exito\", textoAceptar: \"Entendido\" })",
    "Await": true
  },
  {
    "Path": "src/pages/conciliador/generacion-acta-asistencia-invitacion/[id].astro",
    "Line": 1699,
    "Old": "alert(\n      '❌ Error: ' +\n      error.message\n    )",
    "New": "window.mostrarModalSistema({ titulo: \"No se pudo completar\", mensaje: '❌ Error: ' +\n      error.message, tipo: \"error\", textoAceptar: \"Entendido\" })",
    "Await": false
  },
  {
    "Path": "src/pages/conciliador/generacion-acta-falta-acuerdo/[id].astro",
    "Line": 424,
    "Old": "alert(\n      'No se pudo cargar la audiencia.'\n    )",
    "New": "window.mostrarModalSistema({ titulo: \"No se pudo completar\", mensaje: 'No se pudo cargar la audiencia.', tipo: \"error\", textoAceptar: \"Entendido\" })",
    "Await": false
  },
  {
    "Path": "src/pages/conciliador/generacion-acta-falta-acuerdo/[id].astro",
    "Line": 1463,
    "Old": "alert(\n      '✅ Proceso Finalizado. Acta Guardada.'\n    )",
    "New": "await window.mostrarModalSistema({ titulo: \"Operación completada\", mensaje: '✅ Proceso Finalizado. Acta Guardada.', tipo: \"exito\", textoAceptar: \"Entendido\" })",
    "Await": true
  },
  {
    "Path": "src/pages/conciliador/generacion-acta-falta-acuerdo/[id].astro",
    "Line": 1479,
    "Old": "alert(\n      '❌ Error: ' +\n      error.message\n    )",
    "New": "window.mostrarModalSistema({ titulo: \"No se pudo completar\", mensaje: '❌ Error: ' +\n      error.message, tipo: \"error\", textoAceptar: \"Entendido\" })",
    "Await": false
  },
  {
    "Path": "src/pages/conciliador/generacion-acta-falta-acuerdo-posiciones-propuesta/[id].astro",
    "Line": 448,
    "Old": "alert(\n      'No se pudo cargar la audiencia.'\n    )",
    "New": "window.mostrarModalSistema({ titulo: \"No se pudo completar\", mensaje: 'No se pudo cargar la audiencia.', tipo: \"error\", textoAceptar: \"Entendido\" })",
    "Await": false
  },
  {
    "Path": "src/pages/conciliador/generacion-acta-falta-acuerdo-posiciones-propuesta/[id].astro",
    "Line": 1656,
    "Old": "alert(\n      '✅ Proceso Finalizado. Acta Guardada.'\n    )",
    "New": "await window.mostrarModalSistema({ titulo: \"Operación completada\", mensaje: '✅ Proceso Finalizado. Acta Guardada.', tipo: \"exito\", textoAceptar: \"Entendido\" })",
    "Await": true
  },
  {
    "Path": "src/pages/conciliador/generacion-acta-falta-acuerdo-posiciones-propuesta/[id].astro",
    "Line": 1670,
    "Old": "alert(\n      '❌ Error: ' +\n      error.message\n    )",
    "New": "window.mostrarModalSistema({ titulo: \"No se pudo completar\", mensaje: '❌ Error: ' +\n      error.message, tipo: \"error\", textoAceptar: \"Entendido\" })",
    "Await": false
  },
  {
    "Path": "src/pages/conciliador/generacion-acta-falta-acuerdo-sustento/[id].astro",
    "Line": 434,
    "Old": "alert(\n      'No se pudo cargar la audiencia.'\n    )",
    "New": "window.mostrarModalSistema({ titulo: \"No se pudo completar\", mensaje: 'No se pudo cargar la audiencia.', tipo: \"error\", textoAceptar: \"Entendido\" })",
    "Await": false
  },
  {
    "Path": "src/pages/conciliador/generacion-acta-falta-acuerdo-sustento/[id].astro",
    "Line": 1643,
    "Old": "alert(\n      '✅ Proceso Finalizado. Acta Guardada.'\n    )",
    "New": "await window.mostrarModalSistema({ titulo: \"Operación completada\", mensaje: '✅ Proceso Finalizado. Acta Guardada.', tipo: \"exito\", textoAceptar: \"Entendido\" })",
    "Await": true
  },
  {
    "Path": "src/pages/conciliador/generacion-acta-falta-acuerdo-sustento/[id].astro",
    "Line": 1659,
    "Old": "alert(\n      '❌ Error: ' +\n      error.message\n    )",
    "New": "window.mostrarModalSistema({ titulo: \"No se pudo completar\", mensaje: '❌ Error: ' +\n      error.message, tipo: \"error\", textoAceptar: \"Entendido\" })",
    "Await": false
  },
  {
    "Path": "src/pages/conciliador/generacion-acta-inasistencia-una-parte/[id].astro",
    "Line": 732,
    "Old": "alert(\n      'No se pudo cargar la audiencia.'\n    )",
    "New": "window.mostrarModalSistema({ titulo: \"No se pudo completar\", mensaje: 'No se pudo cargar la audiencia.', tipo: \"error\", textoAceptar: \"Entendido\" })",
    "Await": false
  },
  {
    "Path": "src/pages/conciliador/generacion-acta-inasistencia-una-parte/[id].astro",
    "Line": 1778,
    "Old": "alert(\n      '✅ Proceso Finalizado. Acta guardada en base de datos.'\n    )",
    "New": "await window.mostrarModalSistema({ titulo: \"Operación completada\", mensaje: '✅ Proceso Finalizado. Acta guardada en base de datos.', tipo: \"exito\", textoAceptar: \"Entendido\" })",
    "Await": true
  },
  {
    "Path": "src/pages/conciliador/generacion-acta-inasistencia-una-parte/[id].astro",
    "Line": 1795,
    "Old": "alert(\n      '❌ Error: ' +\n      error.message\n    )",
    "New": "window.mostrarModalSistema({ titulo: \"No se pudo completar\", mensaje: '❌ Error: ' +\n      error.message, tipo: \"error\", textoAceptar: \"Entendido\" })",
    "Await": false
  },
  {
    "Path": "src/pages/conciliador/generar-acta-inasistencia-ambas-partes/[id].astro",
    "Line": 588,
    "Old": "alert(\n      'No se pudo cargar la audiencia.'\n    )",
    "New": "window.mostrarModalSistema({ titulo: \"No se pudo completar\", mensaje: 'No se pudo cargar la audiencia.', tipo: \"error\", textoAceptar: \"Entendido\" })",
    "Await": false
  },
  {
    "Path": "src/pages/conciliador/generar-acta-inasistencia-ambas-partes/[id].astro",
    "Line": 1584,
    "Old": "alert(\n      '✅ Proceso Finalizado. Acta guardada en base de datos.'\n    )",
    "New": "await window.mostrarModalSistema({ titulo: \"Operación completada\", mensaje: '✅ Proceso Finalizado. Acta guardada en base de datos.', tipo: \"exito\", textoAceptar: \"Entendido\" })",
    "Await": true
  },
  {
    "Path": "src/pages/conciliador/generar-acta-inasistencia-ambas-partes/[id].astro",
    "Line": 1601,
    "Old": "alert(\n      '❌ Error: ' +\n      error.message\n    )",
    "New": "window.mostrarModalSistema({ titulo: \"No se pudo completar\", mensaje: '❌ Error: ' +\n      error.message, tipo: \"error\", textoAceptar: \"Entendido\" })",
    "Await": false
  },
  {
    "Path": "src/pages/conciliador/generar-acta-suspension/[id].astro",
    "Line": 446,
    "Old": "alert(\n      'Error al obtener datos de la audiencia.'\n    )",
    "New": "window.mostrarModalSistema({ titulo: \"No se pudo completar\", mensaje: 'Error al obtener datos de la audiencia.', tipo: \"error\", textoAceptar: \"Entendido\" })",
    "Await": false
  },
  {
    "Path": "src/pages/conciliador/generar-acta-suspension/[id].astro",
    "Line": 530,
    "Old": "alert(\n      'Error al cargar abogados verificadores.'\n    )",
    "New": "window.mostrarModalSistema({ titulo: \"No se pudo completar\", mensaje: 'Error al cargar abogados verificadores.', tipo: \"error\", textoAceptar: \"Entendido\" })",
    "Await": false
  },
  {
    "Path": "src/pages/conciliador/generar-acta-suspension/[id].astro",
    "Line": 967,
    "Old": "alert(\n      'Los antecedentes son obligatorios y deben ser detallados.'\n    )",
    "New": "window.mostrarModalSistema({ titulo: \"Atención\", mensaje: 'Los antecedentes son obligatorios y deben ser detallados.', tipo: \"advertencia\", textoAceptar: \"Entendido\" })",
    "Await": false
  },
  {
    "Path": "src/pages/conciliador/generar-acta-suspension/[id].astro",
    "Line": 982,
    "Old": "alert(\n      'La descripción de las controversias es obligatoria.'\n    )",
    "New": "window.mostrarModalSistema({ titulo: \"Aviso\", mensaje: 'La descripción de las controversias es obligatoria.', tipo: \"info\", textoAceptar: \"Entendido\" })",
    "Await": false
  },
  {
    "Path": "src/pages/conciliador/generar-acta-suspension/[id].astro",
    "Line": 995,
    "Old": "alert(\n      'Es obligatorio seleccionar un abogado verificador.'\n    )",
    "New": "window.mostrarModalSistema({ titulo: \"Atención\", mensaje: 'Es obligatorio seleccionar un abogado verificador.', tipo: \"advertencia\", textoAceptar: \"Entendido\" })",
    "Await": false
  },
  {
    "Path": "src/pages/conciliador/generar-acta-suspension/[id].astro",
    "Line": 1180,
    "Old": "alert(\n      '✅ Acta de Suspensión Emitida con éxito!'\n    )",
    "New": "await window.mostrarModalSistema({ titulo: \"Operación completada\", mensaje: '✅ Acta de Suspensión Emitida con éxito!', tipo: \"exito\", textoAceptar: \"Entendido\" })",
    "Await": true
  },
  {
    "Path": "src/pages/conciliador/generar-acta-suspension/[id].astro",
    "Line": 1197,
    "Old": "alert(\n      '❌ Error: ' +\n      error.message\n    )",
    "New": "window.mostrarModalSistema({ titulo: \"No se pudo completar\", mensaje: '❌ Error: ' +\n      error.message, tipo: \"error\", textoAceptar: \"Entendido\" })",
    "Await": false
  },
  {
    "Path": "src/pages/conciliador/programar-audiencia/[id].astro",
    "Line": 1054,
    "Old": "alert(\n      '⚠️ Fecha y Hora Requerida\\nPor favor, seleccione cuándo se realizará la audiencia.'\n    )",
    "New": "window.mostrarModalSistema({ titulo: \"Atención\", mensaje: '⚠️ Fecha y Hora Requerida\\nPor favor, seleccione cuándo se realizará la audiencia.', tipo: \"advertencia\", textoAceptar: \"Entendido\" })",
    "Await": false
  },
  {
    "Path": "src/pages/conciliador/programar-audiencia/[id].astro",
    "Line": 1074,
    "Old": "alert(\n      '⚠️ Fecha Inválida\\nNo se puede programar una audiencia en el pasado.'\n    )",
    "New": "window.mostrarModalSistema({ titulo: \"Atención\", mensaje: '⚠️ Fecha Inválida\\nNo se puede programar una audiencia en el pasado.', tipo: \"advertencia\", textoAceptar: \"Entendido\" })",
    "Await": false
  },
  {
    "Path": "src/pages/conciliador/programar-audiencia/[id].astro",
    "Line": 1087,
    "Old": "alert(\n      '⚠️ Notificador Requerido\\nDebe asignar un notificador para entregar la invitación.'\n    )",
    "New": "window.mostrarModalSistema({ titulo: \"Atención\", mensaje: '⚠️ Notificador Requerido\\nDebe asignar un notificador para entregar la invitación.', tipo: \"advertencia\", textoAceptar: \"Entendido\" })",
    "Await": false
  },
  {
    "Path": "src/pages/conciliador/programar-audiencia/[id].astro",
    "Line": 1254,
    "Old": "alert(\n      '✅ ÉXITO: Audiencia registrada y expediente actualizado.'\n    )",
    "New": "await window.mostrarModalSistema({ titulo: \"Operación completada\", mensaje: '✅ ÉXITO: Audiencia registrada y expediente actualizado.', tipo: \"exito\", textoAceptar: \"Entendido\" })",
    "Await": true
  },
  {
    "Path": "src/pages/conciliador/programar-audiencia/[id].astro",
    "Line": 1286,
    "Old": "alert(\n      `❌ Error: ${\n        error.message\n      }`\n    )",
    "New": "window.mostrarModalSistema({ titulo: \"No se pudo completar\", mensaje: `❌ Error: ${\n        error.message\n      }`, tipo: \"error\", textoAceptar: \"Entendido\" })",
    "Await": false
  },
  {
    "Path": "src/pages/conciliador/registro-audiencia/[id].astro",
    "Line": 1332,
    "Old": "alert(\n      'Sesión registrada correctamente.'\n    )",
    "New": "await window.mostrarModalSistema({ titulo: \"Operación completada\", mensaje: 'Sesión registrada correctamente.', tipo: \"exito\", textoAceptar: \"Entendido\" })",
    "Await": true
  },
  {
    "Path": "src/pages/conciliador/registro-audiencia/[id].astro",
    "Line": 1349,
    "Old": "alert(\n      'Error al guardar: ' +\n      error.message\n    )",
    "New": "window.mostrarModalSistema({ titulo: \"No se pudo completar\", mensaje: 'Error al guardar: ' +\n      error.message, tipo: \"error\", textoAceptar: \"Entendido\" })",
    "Await": false
  },
  {
    "Path": "src/pages/conciliador/suspencion-audiencia/[id].astro",
    "Line": 803,
    "Old": "alert(\n      'Error al cargar los datos de la audiencia.'\n    )",
    "New": "window.mostrarModalSistema({ titulo: \"No se pudo completar\", mensaje: 'Error al cargar los datos de la audiencia.', tipo: \"error\", textoAceptar: \"Entendido\" })",
    "Await": false
  },
  {
    "Path": "src/pages/conciliador/suspencion-audiencia/[id].astro",
    "Line": 1195,
    "Old": "alert(\n      'Debe seleccionar la nueva fecha de continuación.'\n    )",
    "New": "window.mostrarModalSistema({ titulo: \"Atención\", mensaje: 'Debe seleccionar la nueva fecha de continuación.', tipo: \"advertencia\", textoAceptar: \"Entendido\" })",
    "Await": false
  },
  {
    "Path": "src/pages/conciliador/suspencion-audiencia/[id].astro",
    "Line": 1208,
    "Old": "alert(\n      'Debe seleccionar la nueva hora.'\n    )",
    "New": "window.mostrarModalSistema({ titulo: \"Atención\", mensaje: 'Debe seleccionar la nueva hora.', tipo: \"advertencia\", textoAceptar: \"Entendido\" })",
    "Await": false
  },
  {
    "Path": "src/pages/conciliador/suspencion-audiencia/[id].astro",
    "Line": 1221,
    "Old": "alert(\n      'Debe indicar el lugar de la nueva audiencia.'\n    )",
    "New": "window.mostrarModalSistema({ titulo: \"Atención\", mensaje: 'Debe indicar el lugar de la nueva audiencia.', tipo: \"advertencia\", textoAceptar: \"Entendido\" })",
    "Await": false
  },
  {
    "Path": "src/pages/conciliador/suspencion-audiencia/[id].astro",
    "Line": 1418,
    "Old": "alert(\n      '✅ Constancia guardada y audiencia reprogramada con éxito.'\n    )",
    "New": "await window.mostrarModalSistema({ titulo: \"Operación completada\", mensaje: '✅ Constancia guardada y audiencia reprogramada con éxito.', tipo: \"exito\", textoAceptar: \"Entendido\" })",
    "Await": true
  },
  {
    "Path": "src/pages/conciliador/suspencion-audiencia/[id].astro",
    "Line": 1435,
    "Old": "alert(\n      '❌ Error: ' +\n      error.message\n    )",
    "New": "window.mostrarModalSistema({ titulo: \"No se pudo completar\", mensaje: '❌ Error: ' +\n      error.message, tipo: \"error\", textoAceptar: \"Entendido\" })",
    "Await": false
  },
  {
    "Path": "src/pages/director/bandeja-reportes.astro",
    "Line": 1260,
    "Old": "alert('No se pudo generar el reporte Excel.')",
    "New": "window.mostrarModalSistema({ titulo: \"No se pudo completar\", mensaje: 'No se pudo generar el reporte Excel.', tipo: \"error\", textoAceptar: \"Entendido\" })",
    "Await": false
  },
  {
    "Path": "src/pages/director/detalle/[id].astro",
    "Line": 1313,
    "Old": "alert(\n                'El archivo adjunto ya no está disponible.'\n              )",
    "New": "window.mostrarModalSistema({ titulo: \"No se pudo completar\", mensaje: 'El archivo adjunto ya no está disponible.', tipo: \"error\", textoAceptar: \"Entendido\" })",
    "Await": false
  },
  {
    "Path": "src/pages/director/detalle/[id].astro",
    "Line": 1321,
    "Old": "alert(\n                data.mensaje ||\n                'No se pudo descargar el archivo adjunto.'\n              )",
    "New": "window.mostrarModalSistema({ titulo: \"No se pudo completar\", mensaje: data.mensaje ||\n                'No se pudo descargar el archivo adjunto.', tipo: \"error\", textoAceptar: \"Entendido\" })",
    "Await": false
  },
  {
    "Path": "src/pages/director/detalle/[id].astro",
    "Line": 1390,
    "Old": "alert(\n            'No se pudo conectar con el servidor para descargar el archivo.'\n          )",
    "New": "window.mostrarModalSistema({ titulo: \"No se pudo completar\", mensaje: 'No se pudo conectar con el servidor para descargar el archivo.', tipo: \"error\", textoAceptar: \"Entendido\" })",
    "Await": false
  },
  {
    "Path": "src/pages/director/detalle/[id].astro",
    "Line": 1713,
    "Old": "alert(\n    'No se pudo actualizar el estado.'\n  )",
    "New": "window.mostrarModalSistema({ titulo: \"No se pudo completar\", mensaje: 'No se pudo actualizar el estado.', tipo: \"error\", textoAceptar: \"Entendido\" })",
    "Await": false
  },
  {
    "Path": "src/pages/director/detalle/[id].astro",
    "Line": 1744,
    "Old": "alert(\n  `Estado actualizado correctamente a: ${estado}`\n)",
    "New": "window.mostrarModalSistema({ titulo: \"Operación completada\", mensaje: `Estado actualizado correctamente a: ${estado}`, tipo: \"exito\", textoAceptar: \"Entendido\" })",
    "Await": false
  },
  {
    "Path": "src/pages/director/detalle/[id].astro",
    "Line": 1897,
    "Old": "alert(\n    'No se pudo guardar la designación.'\n  )",
    "New": "window.mostrarModalSistema({ titulo: \"No se pudo completar\", mensaje: 'No se pudo guardar la designación.', tipo: \"error\", textoAceptar: \"Entendido\" })",
    "Await": false
  },
  {
    "Path": "src/pages/director/detalle/[id].astro",
    "Line": 1908,
    "Old": "alert(\n  'Designación guardada exitosamente en la base de datos.'\n)",
    "New": "window.mostrarModalSistema({ titulo: \"Operación completada\", mensaje: 'Designación guardada exitosamente en la base de datos.', tipo: \"exito\", textoAceptar: \"Entendido\" })",
    "Await": false
  },
  {
    "Path": "src/pages/exito-registro/[expediente].astro",
    "Line": 781,
    "Old": "alert(\n    traducir('seguimientoEstadoActualizado')\n  )",
    "New": "window.mostrarModalSistema({ titulo: \"Operación completada\", mensaje: traducir('seguimientoEstadoActualizado'), tipo: \"exito\", textoAceptar: \"Entendido\" })",
    "Await": false
  },
  {
    "Path": "src/pages/exito-registro/[expediente].astro",
    "Line": 1875,
    "Old": "alert(\n  traducir('seguimientoCancelacionExitosa')\n)",
    "New": "window.mostrarModalSistema({ titulo: \"Aviso\", mensaje: traducir('seguimientoCancelacionExitosa'), tipo: \"info\", textoAceptar: \"Entendido\" })",
    "Await": false
  },
  {
    "Path": "src/pages/exito-registro/[expediente].astro",
    "Line": 1892,
    "Old": "alert(\n  traducir('seguimientoErrorDesistir')\n)",
    "New": "window.mostrarModalSistema({ titulo: \"No se pudo completar\", mensaje: traducir('seguimientoErrorDesistir'), tipo: \"error\", textoAceptar: \"Entendido\" })",
    "Await": false
  },
  {
    "Path": "src/pages/notificador/historial-notificador.astro",
    "Line": 861,
    "Old": "alert(\n      'La fecha de inicio no puede ser posterior ' +\n      'a la fecha de fin. Corrige las fechas.'\n    )",
    "New": "window.mostrarModalSistema({ titulo: \"Aviso\", mensaje: 'La fecha de inicio no puede ser posterior ' +\n      'a la fecha de fin. Corrige las fechas.', tipo: \"info\", textoAceptar: \"Entendido\" })",
    "Await": false
  },
  {
    "Path": "src/pages/notificador/generar-certificacion/[id].astro",
    "Line": 629,
    "Old": "alert(\n      'No se pudo cargar el expediente.'\n    )",
    "New": "window.mostrarModalSistema({ titulo: \"No se pudo completar\", mensaje: 'No se pudo cargar el expediente.', tipo: \"error\", textoAceptar: \"Entendido\" })",
    "Await": false
  },
  {
    "Path": "src/pages/notificador/generar-certificacion/[id].astro",
    "Line": 772,
    "Old": "alert(\n      'Debe ingresar al menos una fecha de entrega.'\n    )",
    "New": "window.mostrarModalSistema({ titulo: \"Atención\", mensaje: 'Debe ingresar al menos una fecha de entrega.', tipo: \"advertencia\", textoAceptar: \"Entendido\" })",
    "Await": false
  },
  {
    "Path": "src/pages/notificador/generar-certificacion/[id].astro",
    "Line": 887,
    "Old": "alert(\n      '✅ Certificación generada y firmada con éxito.'\n    )",
    "New": "await window.mostrarModalSistema({ titulo: \"Operación completada\", mensaje: '✅ Certificación generada y firmada con éxito.', tipo: \"exito\", textoAceptar: \"Entendido\" })",
    "Await": true
  },
  {
    "Path": "src/pages/notificador/generar-certificacion/[id].astro",
    "Line": 912,
    "Old": "alert(\n      '❌ Error al guardar la certificación: ' +\n      error.message\n    )",
    "New": "window.mostrarModalSistema({ titulo: \"No se pudo completar\", mensaje: '❌ Error al guardar la certificación: ' +\n      error.message, tipo: \"error\", textoAceptar: \"Entendido\" })",
    "Await": false
  },
  {
    "Path": "src/pages/secretario/reporte-final.astro",
    "Line": 607,
    "Old": "alert(\n      'Por favor seleccione mes y año'\n    )",
    "New": "window.mostrarModalSistema({ titulo: \"Atención\", mensaje: 'Por favor seleccione mes y año', tipo: \"advertencia\", textoAceptar: \"Entendido\" })",
    "Await": false
  },
  {
    "Path": "src/pages/secretario/reporte-final.astro",
    "Line": 998,
    "Old": "alert(\n      'No hay datos para exportar en este periodo.'\n    )",
    "New": "window.mostrarModalSistema({ titulo: \"Atención\", mensaje: 'No hay datos para exportar en este periodo.', tipo: \"advertencia\", textoAceptar: \"Entendido\" })",
    "Await": false
  },
  {
    "Path": "src/pages/secretario/reporte-final.astro",
    "Line": 1096,
    "Old": "alert(\n      'Error al generar la hoja sumaria.'\n    )",
    "New": "window.mostrarModalSistema({ titulo: \"No se pudo completar\", mensaje: 'Error al generar la hoja sumaria.', tipo: \"error\", textoAceptar: \"Entendido\" })",
    "Await": false
  }
]
'@
$items = ConvertFrom-Json -InputObject $manifestJson
if ($items.Count -ne 77) { throw "Inventario inesperado: $($items.Count), se esperaban 77." }
$paths = @($items | Select-Object -ExpandProperty Path -Unique)
if ($paths.Count -ne 23) { throw "Inventario inesperado: $($paths.Count) archivos; se esperaban 23." }

Write-Host "`n===== PASO 541: VALIDACION PREVIA =====" -ForegroundColor Cyan
$files = @{}
foreach ($path in $paths) {
    $full = Join-Path $root ($path.Replace('/', [IO.Path]::DirectorySeparatorChar))
    if (-not (Test-Path -LiteralPath $full -PathType Leaf)) { throw "Archivo ausente: $path" }
    $raw = [IO.File]::ReadAllText($full)
    $normalized = $raw.Replace("`r`n", "`n")
    if ($normalized -notmatch '<ModalSistema' -or
        $normalized -notmatch 'Object\.assign\(window,\s*\{\s*mostrarModalSistema\s*\}\)') {
        throw "Falta integracion del modal en $path"
    }
    $files[$path] = [PSCustomObject]@{
        Full = $full
        Original = $raw
        Content = $normalized
        CRLF = $raw.Contains("`r`n")
    }
}

foreach ($item in $items) {
    $f = $files[[string]$item.Path]
    $matches = [regex]::Matches($f.Content, [regex]::Escape([string]$item.Old)).Count
    if ($matches -ne 1) {
        throw "DETENIDO: $($item.Path):$($item.Line) - coincidencias exactas: $matches (esperada 1)."
    }
}

$totalLlamadas = 0
foreach ($path in $paths) {
    $f = $files[$path]
    $totalLlamadas += [regex]::Matches($f.Content, '(?<![\w.])(?:window\.)?alert\s*\(').Count
}
if ($totalLlamadas -ne 77) {
    throw "DETENIDO: Alertas reales encontradas $totalLlamadas; inventario esperado 77."
}

# Todas las comprobaciones deben pasar antes de realizar una sola escritura.
foreach ($item in $items) {
    $f = $files[[string]$item.Path]
    $f.Content = $f.Content.Replace([string]$item.Old, [string]$item.New)
}
foreach ($path in $paths) {
    $remaining = [regex]::Matches($files[$path].Content, '(?<![\w.])(?:window\.)?alert\s*\(').Count
    if ($remaining -ne 0) { throw "DETENIDO: quedan $remaining alertas en $path" }
}

$parent = Split-Path $root -Parent
$backupRoot = Join-Path $parent ('respaldos\alertas_masivas_' + (Get-Date -Format 'yyyyMMdd_HHmmss'))
[void](New-Item -ItemType Directory -Force -Path $backupRoot)

foreach ($path in $paths) {
    $f = $files[$path]
    $dst = Join-Path $backupRoot ($path.Replace('/', [IO.Path]::DirectorySeparatorChar))
    [void](New-Item -ItemType Directory -Force -Path (Split-Path $dst -Parent))
    Copy-Item -LiteralPath $f.Full -Destination $dst -ErrorAction Stop
    $hashOriginal = (Get-FileHash -LiteralPath $f.Full -Algorithm SHA256).Hash
    $hashBackup = (Get-FileHash -LiteralPath $dst -Algorithm SHA256).Hash
    if ($hashOriginal -ne $hashBackup) { throw "DETENIDO: respaldo no coincide: $path" }
}
Write-Host "Respaldos comprobados para $($paths.Count) archivos." -ForegroundColor Green

$writeStarted = $false
try {
    foreach ($path in $paths) {
        $f = $files[$path]
        $output = if ($f.CRLF) { $f.Content.Replace("`n", "`r`n") } else { $f.Content }
        $writeStarted = $true
        $enc = New-Object System.Text.UTF8Encoding($false)
        [IO.File]::WriteAllText($f.Full, $output, $enc)
    }
    Write-Host "77 alertas reemplazadas en 23 archivos." -ForegroundColor Green
    Write-Host "`n===== COMPILACION ASTRO =====" -ForegroundColor Cyan
    & npm.cmd run build
    if ($LASTEXITCODE -ne 0) { throw "npm run build fallo con codigo $LASTEXITCODE" }
    Write-Host "`n===== PASO 541 FINALIZADO =====" -ForegroundColor Green
    Write-Host '77 ALERTAS CONVERTIDAS' -ForegroundColor Green
    Write-Host '23 ARCHIVOS ACTUALIZADOS' -ForegroundColor Green
    Write-Host 'COMPILACION EXITOSA' -ForegroundColor Green
    Write-Host "RESPALDO: $backupRoot" -ForegroundColor Cyan
    Write-Host 'FALTA VALIDACION FUNCIONAL EN EL NAVEGADOR.' -ForegroundColor Yellow
}
catch {
    $failure = $_.Exception.Message
    if ($writeStarted) {
        Write-Host "`nERROR: $failure. RESTAURANDO RESPALDOS..." -ForegroundColor Red
        foreach ($path in $paths) {
            $f = $files[$path]
            $src = Join-Path $backupRoot ($path.Replace('/', [IO.Path]::DirectorySeparatorChar))
            Copy-Item -LiteralPath $src -Destination $f.Full -Force -ErrorAction Stop
        }
        Write-Host 'Archivos originales restaurados; respaldo conservado.' -ForegroundColor Yellow
    }
    throw $failure
}

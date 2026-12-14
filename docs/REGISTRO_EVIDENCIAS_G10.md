# Registro de evidencias de pruebas P6 + Esperanza Viva G10

**Trabajo realizado**

- [x] Ubuntu: Node.js 24 y MySQL 8.4 instalados; seis tablas de G10 importadas.
- [x] Expediente ficticio `EXP-2026-000001` consultable en Astro.
- [x] Inicio de sesión de Director, bandeja y descarga del PDF ficticio.
- [x] Backend Express responde 200 y consulta MySQL.
- [x] Node.js recuperó el PDF y lo firmó con la API P6 real. Original: válido; alterado: rechazado.
- [x] Nuevos módulos G10: 16/16 pruebas automatizadas aisladas aprobadas.

**Comprobaciones que debemos ejecutar todavía en Ubuntu**

- [ ] Aplicar `APLICAR_EN_UBUNTU.sh` y comprobar respaldo/compatibilidad.
- [ ] Migrar `firmas_p6` sin borrar las tablas originales.
- [ ] Ejecutar `bash scripts/validar_g10_vm.sh --integracion` con servidor P6 y Express reales.
- [ ] Capturar botones reales del panel Director y la respuesta de firma/verificación.
- [ ] Comprobar registro real de `firmas_p6` evitando imprimir `firma_b64`.
- [ ] Ejecutar script de 12 mediciones G10/Node.js/P6, guardar CSV/JSON.
- [ ] Registrar `/proc`, cgroups, consumo CPU/RAM y comprobar recuperación SIGKILL de forma controlada.
- [ ] Completar portada del informe e incorporar números medidos antes de exportación final.
- [ ] Subir nuevo commit a GitHub y generar ZIP de Classroom con código, scripts, docs y slides.

**No mostrar en capturas ni anexos:** credenciales privadas, token Bearer, clave externa, `JWT_SECRET`, contraseñas, bases SQL con hashes o claves. Se permite mostrar estados, tiempos y hashes de documentos ficticios.

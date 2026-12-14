# Cierre verificado P6 y Esperanza Viva G10

Validación en Ubuntu 26.04.1 LTS, VirtualBox 7.2.18, el 14 de diciembre de 2026 (hora de Lima). El expediente EXP-2026-000001 y su PDF de 819 bytes son ficticios.

| Comprobación | Resultado observado |
|---|---|
| Copia de seguridad | Archivo del árbol G10 validado con gzip. Volcado MySQL consistente y checksum verificado antes de aplicar el parche. |
| Despliegue | Parche aplicado al backend Express y la página Astro de G10. Configuración local de credenciales con modo 600. |
| MySQL | Migración firmas_p6 aplicada. La consulta después de firmar devolvió una fila id 1, solicitud 1, tipo dni, algoritmo Ed25519. |
| Panel Director | Se inició sesión en Astro. Firmar DNI con P6 y Verificar firma P6 completaron la operación con el PDF ficticio. |
| Suite Node.js | 16 de 16 pruebas en Ubuntu, incluida la prueba HTTP local. |
| Integridad en P6 | 40 de 40 originales válidos. P6 rechazó la copia modificada. Mediana de firma 2,3912 ms y de verificación 2,3888 ms. |
| GET /api/health | 80 HTTP 200 por versión. Mediana 2,3037 ms antes y 2,4447 ms después. CPU de la tanda: 120 y 140 ms. RSS final: 83 912 y 95 880 KiB. |
| Recuperación systemd | API: PID 1670 a 5335 en 3,255 s. Firmante C: PID 1669 a 5402 en 3,428 s. Ambas unidades volvieron a active con un reinicio por servicio. |

La prueba interactiva de consola registró un intento inicial con HTTP 401. El inicio de sesión después funcionó en el panel real y se validó allí el flujo completo con persistencia MySQL. Las capturas no incluyen contraseñas ni secretos.

Las unidades instaladas en la VM conservan Restart=on-failure. Las unidades de referencia de esta entrega incluyen Restart=always y límites de recursos. Esta revisión reúne el código y las evidencias para publicación. La URL oficial ya existe, pero solo una publicación posterior hará visible esta revisión final en GitHub.

Consulte SECUENCIA_CLASSROOM.md para los adjuntos y el orden de la sustentación.


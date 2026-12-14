# Integración P6 con Esperanza Viva (G10)

Esta es una **copia modificada para la integración de Sistemas Operativos**. La aplicación original se conserva en las funciones de expediente, Director y descargas. Lo que agregamos es la firma digital separada del DNI ficticio con P6 (Ed25519).

## Lo que se añadió

- `backend-node/src/services/p6.service.js`: petición firmar/verificar al P6, sin poner claves en Astro.
- `backend-node/src/controllers/p6-integracion.controller.js`: toma los bytes del documento asociado a la solicitud y guarda la firma en MySQL.
- `backend-node/src/routes/p6-integracion.routes.js`: rutas protegidas con JWT y rol `DIRECTOR`.
- `backend-node/migrations/20261213_firmas_p6.sql`: tabla nueva para guardar firma, SHA-256, identificador de clave, usuario, fecha y expediente.
- Página de detalle del Director: dos botones para firmar y verificar el DNI.
- Pruebas unitarias independientes del servicio y prueba manual de extremo a extremo.

## Cómo aplicarlo a la instalación que YA funciona en Ubuntu

**Importante:** guarda primero una copia de los archivos que modificaste en Ubuntu. No sobrescribas `.env`, `uploads`, `node_modules` ni la base de datos.

1. Cierra el backend Express con Ctrl+C. No es necesario detener el servidor C ni la API de P6.
2. Desde este paquete, copia a tu instalación local **únicamente** estos elementos: `backend-node/src/services/p6.service.js`, `backend-node/src/controllers/p6-integracion.controller.js`, `backend-node/src/routes/p6-integracion.routes.js`, `backend-node/src/server.js`, `backend-node/tests`, `backend-node/scripts`, `backend-node/migrations` y `frontend-astro/src/pages/director/detalle/[id].astro`.
3. Ejecuta la migración una sola vez contra la base de integración:

   `sudo mysql app_esperanza_viva_integracion < backend-node/migrations/20261213_firmas_p6.sql`

4. En la misma computadora Ubuntu donde están P6 y Esperanza Viva, ejecuta:

   `python3 backend-node/scripts/cargar_credenciales_p6_local.py`

   Este paso lee **solamente las credenciales G10** desde los archivos privados de P6. No se muestran en pantalla. Si tu backend está en otra computadora, configura las variables en su `.env` por un canal seguro y usa la URL `https://...` de ngrok en `P6_BASE_URL`.

5. Comprueba que `backend-node/.env` tiene permisos `600`. **Nunca** lo copies al repositorio ni lo incluyas en capturas.
6. Inicia backend (`cd backend-node && npm run start`) y frontend Astro (`cd frontend-astro && npm run dev -- --host 127.0.0.1 --port 3000`).
7. Entra como Director, abre el expediente `EXP-2026-000001` y usa **Firmar DNI con P6** y luego **Verificar firma P6**.
8. También puedes probar mediante `cd backend-node && node scripts/prueba_integracion.js` (pide la clave del Director y no la guarda).

## Rutas nuevas de Express (3010)

| Método y ruta | Qué hace |
|---|---|
| `POST /api/solicitudes/:id/p6/firmar/dni` | Firma el PDF del expediente y registra la firma separada en MySQL. |
| `POST /api/solicitudes/:id/p6/verificar/dni` | Verifica la firma registrada contra los bytes actuales del mismo archivo. |
| `GET /api/solicitudes/:id/p6/estado/dni` | Consulta si hay firma y si el hash registrado coincide. |

También se admiten `pruebas` y `firma` como tipos de archivo, si el expediente cuenta con esos adjuntos. Todas las rutas requieren JWT válido de **Director**.

## Qué está probado y qué queda pendiente

- **Validado anteriormente en Ubuntu (evidencia del grupo):** Express recuperó el PDF ficticio, calculó SHA-256, pidió firma a P6 y verificó el original y una copia alterada. Fue una prueba por script, no desde la pantalla.
- **Validado en este paquete:** sintaxis de los nuevos módulos y pruebas unitarias con respuestas P6 simuladas (sin enviar credenciales).
- **Por comprobar al aplicar los archivos en tu VM:** migración, reinicio de Express, botón del Director, consulta real a P6 y persistencia MySQL. No afirmamos que esta nueva interfaz haya sido ejecutada en la VM.
- **Pendiente separado:** integración con el backend de G2, que todavía no fue entregado.

**Limitación:** la firma Ed25519 es de laboratorio y no identifica legalmente al Director. SHA-256 detecta cambios, pero una huella sin firma no prueba identidad. El PDF permanece igual; la firma no está incrustada visualmente.

## Actualización de pruebas del parche (13/12/2026)

Esta versión añade tres archivos de test y `scripts/validar_g10_vm.sh`.
En un entorno aislado se ejecutaron 16/16 tests con éxito. Incluyen HTTP real contra un firmador de laboratorio Node/Ed25519, pero **no** sustituyen probar el servidor C y MySQL reales de Ubuntu.
Al aplicar el parche, primero comprueba que las verificaciones de hash permiten hacer una copia segura y que se mantiene el respaldo local. No compartas el `.env`.
Después de activar la migración y los servicios, ejecuta `cd backend-node && bash scripts/validar_g10_vm.sh --integracion` para obtener evidencia del flujo real de G10. El script pide la contraseña del Director sin imprimirla.

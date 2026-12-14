# Integración P6 con Esperanza Viva (G10)

Esta es una **copia modificada para la integración de Sistemas Operativos**. La aplicación original se conserva en las funciones de expediente, Director y descargas. Lo que agregamos es la firma digital separada del DNI ficticio con P6 (Ed25519).

## Lo que se añadió

- `backend-node/src/services/p6.service.js`: petición firmar/verificar al P6, sin poner claves en Astro.
- `backend-node/src/controllers/p6-integracion.controller.js`: toma los bytes del documento asociado a la solicitud y guarda la firma en MySQL.
- `backend-node/src/routes/p6-integracion.routes.js`: rutas protegidas con JWT y rol `DIRECTOR`.
- `backend-node/migrations/20261213_firmas_p6.sql`: tabla nueva para guardar firma, SHA-256, identificador de clave, usuario, fecha y expediente.
- Página de detalle del Director: dos botones para firmar y verificar el DNI.
- Pruebas unitarias, negativas, de permisos y HTTP de laboratorio (16/16 aprobadas) y prueba manual de extremo a extremo.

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
8. También puedes probar mediante `cd backend-node && node scripts/prueba_integracion.js` (pide la clave del Director sin mostrarla ni guardarla).

## Rutas nuevas de Express (3010)

| Método y ruta | Qué hace |
|---|---|
| `POST /api/solicitudes/:id/p6/firmar/dni` | Firma el PDF del expediente y registra la firma separada en MySQL. |
| `POST /api/solicitudes/:id/p6/verificar/dni` | Verifica la firma registrada contra los bytes actuales del mismo archivo. |
| `GET /api/solicitudes/:id/p6/estado/dni` | Consulta si hay firma y si el hash registrado coincide. |

También se admiten `pruebas` y `firma` como tipos de archivo, si el expediente cuenta con esos adjuntos. Todas las rutas requieren JWT válido de **Director**.

## Qué está probado y qué queda pendiente

- **Validado anteriormente en Ubuntu (evidencia del grupo):** Express recuperó el PDF ficticio, calculó SHA-256, pidió firma a P6 y verificó el original y una copia alterada. Fue una prueba por script, no desde la pantalla.
- **Validado en este paquete:** 16/16 tests (incluyendo pruebas negativas, autorización y HTTP local con firma Ed25519 real de Node usando claves efímeras). El HTTP de laboratorio NO equivale a probar el servidor C de P6.
- **Por comprobar al aplicar los archivos en tu VM:** migración, reinicio de Express, botón del Director, consulta real a P6 y persistencia MySQL. No afirmamos que esta nueva interfaz haya sido ejecutada en la VM.
- **Pendiente separado:** integración con el backend de G2, que todavía no fue entregado.

**Limitación:** la firma Ed25519 es de laboratorio y no identifica legalmente al Director. SHA-256 detecta cambios, pero una huella sin firma no prueba identidad. El PDF permanece igual; la firma no está incrustada visualmente.

## Registro adicional de pruebas (13/12/2026)

- Informe de los controles y alcance: `REPORTE_VALIDACION_G10_P6.md` (en la raíz del paquete completo).
- Pruebas automatizadas: `cd backend-node && node --test tests/*.test.js`.
- Verificación en Ubuntu real: `cd backend-node && bash scripts/validar_g10_vm.sh` (requiere `.env`, migración y servicios).
- Prueba integrada: `bash scripts/validar_g10_vm.sh --integracion` (solicita la contraseña del Director sin eco).
- Confirmación: **ninguna contraseña, clave ni token está incluido en este paquete**.
- No se ha ejecutado la migración ni desplegado la interfaz modificada en el Ubuntu del usuario desde este entorno aislado.

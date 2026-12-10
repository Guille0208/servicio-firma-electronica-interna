# Registro de avance P6 — 2026-12-09

**Origen de la revisión:** contenido del repositorio `Guille0208/servicio-firma-electronica-interna`, rama `main`, consultado durante la preparación. No se ha cambiado ni publicado nada en su rama principal.

**Hallazgos:** el núcleo original `firmad.c` ya implementa Ed25519 y TCP/JSON `SIGN`/`VERIFY`; el cliente original impone 720 KiB y el servidor 1 MiB por línea. El repositorio también tiene una API documental independiente para el equipo P2/RAG: esto no es una API de firma y comparte en su README el puerto 3002, que puede confundirse con la asignación IHC de G2.

**Cambio diseñado:** paquete independiente `integracion_p6` para que G2 y G10 utilicen la misma API HTTP de firma; token por sistema, validación y pasarela al servidor C actual. Los datos no se persisten. Se incluyen ejemplos de consumo, pruebas y plantillas systemd para ejecución futura en segundo plano.

**Verificación local ejecutada:** 12/12 pruebas de pasarela aprobadas utilizando **un núcleo TCP simulado**. No se probó contra Ubuntu VirtualBox, ni se desplegó al exterior, ni se realizaron pruebas reales PDF/DOCX/XLSX con el servidor C en esta sesión.

**Publicación GitHub:** el intento de preparar una rama dedicada fue rechazado por GitHub (403: permisos de integración insuficientes). En consecuencia, los archivos se entregan en ZIP, **sin alterar el repositorio remoto**. Para subirlos se requiere un usuario con acceso de escritura o que el equipo los copie directamente a Ubuntu.

**Riesgos pendientes:** documentos más grandes que 720 KiB, identificación individual de firmantes/certificados legales, TLS para acceso externo, concurrencia del firmad secuencial, custodia y rotación de tokens, asociación de firmas a versiones de documento en IHC.


## Actualización técnica P6 - 10 de diciembre de 2026

Los límites de 720 KiB y 1 MiB descritos anteriormente
corresponden al estado inicial del prototipo.

Estado actual comprobado:
- Documento de hasta 10 MiB.
- Solicitud HTTP JSON de hasta 15 MiB.
- Línea JSON TCP de hasta 15 MiB.
- Pruebas de límites de 10 MiB y rechazo de excesos.
- Autenticación estricta entre G2 y G10.
- Pruebas HTTPS de autenticación: 7/7.
- Pruebas HTTPS con PDF, DOCX y XLSX: 9/9.
- Pruebas automatizadas de API y aislamiento: 20/20.

HTTPS se proporciona mediante ngrok en el entorno de
pruebas. La integración con los backends reales de G2
y G10 permanece pendiente.

La firma Ed25519 es separada y utiliza una clave de
laboratorio; no certifica la identidad personal.


## Verificacion del despliegue - 10/12/2026

Se comprobaron los siguientes componentes:

- Servidor TCP firmad activo en 127.0.0.1:5050.
- API HTTP Python activa en 127.0.0.1:8056.
- Servicios administrados mediante systemd --user.
- Directorio activo: firmad_prototipo.
- Servicio cloudflared activo.
- P6_REQUIRE_EDGE_PAIR=1 en el proceso de la API.
- Autenticacion por parejas G2/G10 revisada.
- 20/20 pruebas automatizadas aprobadas.
- Repositorio main vinculado a origin/main.

Pendiente:
- Verificar la direccion HTTPS publica actual.
- Confirmar arranque automatico despues de reiniciar.
- Comprobar permisos de credenciales.
- Rotar credenciales anteriormente expuestas.
- Integrar con los backends reales G2 y G10.
- Publicar las modificaciones locales pendientes.

La firma Ed25519 utiliza una clave de laboratorio
y no certifica la identidad personal del firmante.

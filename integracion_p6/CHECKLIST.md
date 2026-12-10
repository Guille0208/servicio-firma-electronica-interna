# P6 — Checklist de avance para integración

## Realizado en este paquete

- [x] Revisión de `src/firmad.c`, `cliente.py`, `pruebas.py`, `pruebasextra.py` del repositorio.
- [x] API HTTP separada, con POST SIGN/VERIFY y GET health.
- [x] Tokens distintos para G2 y G10, sin claves secretas precargadas en el código.
- [x] Validación de tamaño, Base64, firma, JSON y cabeceras.
- [x] Cliente de demostración HTTP y 12 pruebas de pasarela con núcleo TCP simulado.
- [x] Plantillas systemd y contrato de API candidato.
- [x] Mantener intactos archivos existentes y no modificar la API documental de P2.

## Pendientes que requieren tu Ubuntu / grupos IHC

- [ ] Copiar `integracion_p6` a la carpeta real del proyecto en VirtualBox.
- [ ] Verificar que `make`, `./firmad` y las claves locales funcionen.
- [ ] Generar `.env.p6` con permisos 600; activar API HTTP local.
- [ ] Ejecutar firma + verificación + documento alterado con **firmad real**.
- [ ] Repetir prueba como G2 y como G10 con tokens diferentes.
- [ ] Ejecutar pruebas previas de `pruebas.py` y `pruebasextra.py` sobre la versión local.
- [ ] Realizar pruebas con PDF, DOCX y XLSX reales de tamaños dentro del límite.
- [ ] Instalar unidades systemd, comprobar arranque tras reiniciar la VM y logs.
- [ ] Definir con G2 y G10 si sus backends pueden realizar solicitudes HTTP protegidas.
- [ ] Configurar exposición segura HTTPS o red privada; no publicar 8056 directamente.
- [ ] Comprobar integración extremo a extremo con contratos y actas de prueba.
- [x] Ampliados los límites a 10 MiB por documento y 15 MiB por solicitud/línea JSON; realizadas pruebas de límites, firma y verificación.

**Criterio de proyecto terminado:** G2 y G10 pueden firmar/verificar documentos de prueba desde sus propias aplicaciones y recibir una respuesta fiable de P6, con autorización y comunicación protegida. No se requiere que P6 almacene documentos ni integre RAG.

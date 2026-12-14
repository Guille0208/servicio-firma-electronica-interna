# P6 — Servicio de firma electrónica interna / Integración G10

**Curso:** Sistemas Operativos, EPIIS–UNAMBA, diciembre de 2026.

En esta entrega desarrollamos y comprobamos un microservicio de firma Ed25519 en C con API Python y su conexión inicial desde el backend Node.js/Express de **Centro de Conciliación Esperanza Viva (G10)**. El caso utiliza el expediente ficticio `EXP-2026-000001` y un PDF de prueba. El PDF permanece sin cambios y se firma de forma separada.

La entrega contiene el núcleo C en `src/`, la pasarela HTTP en `integracion_p6/`, las unidades de usuario en `systemd/`, el parche de Express y Astro en `integraciones/G10/` y una copia de referencia del código G10. [Estado de la entrega](ESTADO_DE_ENTREGA.md).

## Ubuntu con P6 y G10 existentes

Desde la raíz descomprimida, ejecute `bash scripts/FINALIZAR_EN_UBUNTU.sh --verificar`. Si ya existen las unidades, consulte `systemctl --user status p6-firmad p6-api`. Use `bash scripts/FINALIZAR_EN_UBUNTU.sh --aplicar-g10` con Express detenido. Este paso verifica el volcado MySQL y respalda el código y el entorno antes de aplicar cambios. Inicie Express en el puerto 3010 y ejecute `bash scripts/FINALIZAR_EN_UBUNTU.sh --probar-g10`. [Instrucciones de despliegue](INICIO_Y_ENTREGA.md).

## Núcleo y pasarela de esta revisión

Para una copia de trabajo aislada de P6, compile con `make` en Ubuntu. Requiere GCC, make, pkg-config, libssl-dev, libjansson-dev y Python 3. Use las claves Ed25519 de laboratorio existentes autorizadas para esa copia, con el directorio `keys/` privado y permisos 600 para la clave privada. Las unidades apuntan a `~/firma_electronica/firmad_prototipo`. El script `setup.sh` conserva las unidades que ya existen. Antes de arrancar una instalación nueva, confirme que estén libres los puertos locales 5050 y 8056.

La pasarela de esta revisión acepta la pareja G10 y escucha solo en loopback. Lee el token local de `integracion_p6/.env.p6` y carga la segunda credencial con `LoadCredential=` desde un archivo privado. Consulte `systemd/configuracion-p6.env.example`. Si ya hay una versión en servicio, compare las unidades y el código antes de sustituirlos.

Para verificar la autorización sin red, ejecute `python3 -m unittest -v integracion_p6.tests.test_autorizacion_g10`. Para la prueba HTTP con un firmante simulado, ejecute `python3 -m unittest -v integracion_p6.tests.test_api`. La prueba real de Express requiere el usuario Director autorizado, MySQL, la pasarela y el núcleo P6 activos.

## Repositorio

El ZIP contiene una revisión para preparar una rama G10. El repositorio original en GitHub conserva su historial y los demás módulos. Revise el listado de archivos y los documentos antes de publicar la revisión.

Repositorio del servicio P6: https://github.com/Guille0208/servicio-firma-electronica-interna

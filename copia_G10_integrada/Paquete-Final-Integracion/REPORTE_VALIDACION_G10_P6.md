# Registro de validación de la integración P6 con G10

**Proyecto de Sistemas Operativos:** P6 — Servicio de Firma Electrónica Interna  
**Aplicación IHC:** G10 — Centro de Conciliación Esperanza Viva  
**Fecha del registro:** 13 de diciembre de 2026  
**Documento:** Informe complementario para la entrega y sustentación

## 1. Objetivo de nuestra prueba

Nuestro objetivo fue comprobar la conexión de la aplicación de conciliación con el servicio de firma P6, sin reemplazar el almacenamiento de expedientes ni modificar el PDF original. Para ello trabajamos con una copia del proyecto Astro y Node.js/Express que recibió nuestro grupo y con el expediente ficticio `EXP-2026-000001`.

El flujo de integración propuesto es el siguiente: el Director autenticado abre el expediente en Astro; el backend Express recupera el PDF desde su carpeta `uploads`; Express envía los bytes codificados en Base64 a P6; el núcleo de firma genera una firma Ed25519; y el backend registra la firma y la huella SHA-256 por separado en MySQL. La verificación vuelve a comparar los bytes del archivo con la firma y la huella almacenadas.

## 2. Pruebas ejecutadas y resultados

En las evidencias obtenidas anteriormente en Ubuntu, comprobamos una llamada **real desde Node.js a nuestra API P6 local**: se recuperó el PDF del expediente, se calculó SHA-256, se generó una firma Ed25519, el documento original fue aceptado y una copia alterada se rechazó. Esa prueba utilizó un script temporal, **no los botones del panel ni la tabla de persistencia**.

Al preparar el nuevo módulo de Express ejecutamos desde un entorno de prueba aislado los siguientes controles:

| Prueba | Resultado | Tipo de evidencia |
|---|---|---|
| Validaciones del servicio y contrato JSON | Aprobadas | Test automatizado, API simulada |
| Control de acceso a rutas y rol Director | Aprobado | Test automatizado, middleware simulado |
| Validaciones de identificadores, rutas y adjuntos | Aprobadas | Test automatizado, MySQL simulado |
| Firma duplicada, verificación y discrepancias de hash | Aprobadas | Test automatizado, MySQL/P6 simulados |
| Comunicación HTTP local con PDF, firma y verificación Ed25519 | Aprobada | Servidor de prueba Node.js con claves efímeras; **no** el núcleo C de P6 |
| **Resultado de pruebas automatizadas de G10** | **16 de 16 aprobadas** | Comando: `node --test tests/*.test.js` |

También comprobamos la sintaxis del servicio, controlador, rutas, script de pruebas y archivo del servidor Express. El PDF de laboratorio permanece intacto y no fue necesario mostrar tokens ni contraseñas.

## 3. Correcciones realizadas

- Agregamos comprobación criptográfica de una firma registrada antes de reutilizarla; la coincidencia de SHA-256 por sí sola no basta para decir que la firma sigue siendo válida.
- La respuesta de verificación exige ahora tanto la validación de P6 como la coincidencia de SHA-256 guardado.
- Corregimos el script de pruebas del Director para solicitar la contraseña sin mostrar sus caracteres en la terminal.
- Ampliamos las pruebas negativas de acceso, documentos no autorizados y firmas incorrectas.

## 4. Lo que falta validar en nuestra máquina virtual

Los 16 tests son de un paquete preparado fuera de la VM. **No debemos presentarlos como 16 pruebas de extremo a extremo realizadas en Ubuntu con el servidor C real**. Para completar la integración necesitamos aplicar el parche a la instalación actual, ejecutar la migración `firmas_p6`, cargar únicamente la pareja privada G10 y verificar el circuito real desde el panel del Director.

Antes de marcar ese requisito como aprobado tendremos que recoger evidencia de:

1. `systemctl --user status` de `p6-api` y `p6-firmad` en ejecución.
2. La migración MySQL aplicada sin borrar las seis tablas originales.
3. Inicio de sesión de Director en la aplicación Astro.
4. Respuesta real de **Firmar DNI con P6** y registro de firma en la tabla `firmas_p6`.
5. Verificación real desde el botón del panel y rechazo de un PDF modificado de prueba.
6. Medidas de latencia, memoria/CPU y recuperación tras fallo, sin inventar resultados.

El script `backend-node/scripts/validar_g10_vm.sh` automatiza los controles disponibles en Ubuntu y permite iniciar la prueba de integración con `--integracion` cuando los servicios estén listos.

## 5. Alcance

La firma que utilizamos es **Ed25519 separada del documento** con clave de laboratorio. No es una firma visual incrustada en el PDF, no certifica la identidad jurídica del Director y no modifica el expediente original. El sistema P6 no conserva el documento; la aplicación G10 debe custodiar la asociación entre expediente, versión de PDF, huella y firma.

**Repositorio P6:** https://github.com/Guille0208/servicio-firma-electronica-interna

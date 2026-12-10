# P6 - Guia de conexion para G2 y G10

## 1. Finalidad

P6 es un servicio de firma y verificacion Ed25519.
G2 y G10 conservan sus documentos, usuarios y permisos.

## 2. Direccion HTTPS de pruebas

Direccion temporal utilizada anteriormente con ngrok:

https://bluish-manager-blank.ngrok-free.dev

Esta direccion pertenece al historial de pruebas.
No se ha confirmado que siga funcionando actualmente.

El 10/12/2026 se comprobo que cloudflared.service
esta activo en Ubuntu.

La URL HTTPS publica actual y su accesibilidad
desde los backends reales requieren validacion.

No publicar el puerto 8056 directamente en Internet.

## 3. Autenticacion

Las solicitudes deben enviarse desde el backend, no desde
JavaScript publico del navegador.

Cabeceras necesarias:

X-P6-Edge-Key: <CLAVE_EXTERNA_DEL_GRUPO>
Authorization: Bearer <TOKEN_INTERNO_DEL_GRUPO>
Content-Type: application/json

Cada grupo utiliza exclusivamente sus propias credenciales.
No se admiten credenciales cruzadas.

## 4. Firmar un documento

POST /api/v1/sign

Solicitud:

{
  "request_id": "g2-contrato-001",
  "data_b64": "<BYTES_ORIGINALES_EN_BASE64>"
}

Respuesta de ejemplo:

{
  "request_id": "g2-contrato-001",
  "status": "OK",
  "alg": "Ed25519",
  "key_id": "demo-local",
  "signature_b64": "<FIRMA_GENERADA>"
}

## 5. Verificar un documento

POST /api/v1/verify

Solicitud:

{
  "request_id": "g2-verificar-001",
  "data_b64": "<BYTES_ORIGINALES_EN_BASE64>",
  "signature_b64": "<FIRMA_GENERADA>"
}

Respuesta de ejemplo:

{
  "request_id": "g2-verificar-001",
  "status": "OK",
  "valid": true
}

Si los bytes del documento no coinciden con los firmados,
la verificacion devuelve valid: false.

## 6. Limites

Documento: hasta 10 MiB.
Solicitud HTTP JSON: hasta 15 MiB.
Formatos probados: PDF, DOCX y XLSX.
Firma separada, no incrustada en los archivos.

## 7. Seguridad y responsabilidades

G2 y G10 deben almacenar de forma privada los documentos,
sus firmas, las credenciales y la asociacion con sus usuarios.

P6 no certifica la identidad personal del firmante.
La clave demo-local es de laboratorio.

Las credenciales deben entregarse por un canal seguro,
nunca por GitHub ni dentro del frontend.

## 8. Estado

Pruebas HTTPS de autenticacion: 7/7.
Pruebas HTTPS de firma, verificacion e integridad: 9/9.
Integracion con backends reales: pendiente.

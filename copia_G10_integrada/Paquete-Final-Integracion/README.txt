CENTRO DE CONCILIACION ESPERANZA VIVA
VERSION DE INTEGRACION - CADENA DE CUSTODIA FORENSE

1. CONTENIDO

frontend-astro: aplicacion web Astro.
backend-node: API Node.js y Express.
esperanza_viva_integracion.sql: base de datos de prueba.
backend-node/uploads: documento PDF ficticio.
backend-node/.env.example: ejemplo de configuracion.

2. REQUISITOS

Node.js 24
MySQL 8
npm

3. BASE DE DATOS

Crear en MySQL una base llamada:

app_esperanza_viva_integracion

Utilizar utf8mb4 y collation utf8mb4_0900_ai_ci.

Importar el archivo:

esperanza_viva_integracion.sql

El SQL contiene una cuenta Director y un expediente ficticio.

4. CONFIGURAR BACKEND

Entrar en la carpeta backend-node.

Copiar .env.example y cambiar el nombre de la copia a .env.

Editar DB_USER y DB_PASSWORD con las credenciales
de MySQL de la computadora donde se instale.

Reemplazar JWT_SECRET por un secreto aleatorio largo.

NO utilizar contrasenas del equipo del desarrollador original.

Ejecutar:

npm install
npm run start

El backend debe funcionar en el puerto 3010.

5. INICIAR FRONTEND

Abrir otra terminal en frontend-astro.

Ejecutar:

npm install
npm run dev -- --host 127.0.0.1 --port 3000

Abrir en el navegador:

http://127.0.0.1:3000/consulta

6. ACCESO AL DIRECTOR

Usuario: director_demo

Contrasena: solicitar la clave temporal del PASO 857
al responsable de la entrega, por un canal separado.

No es necesario introducir ningun hash bcrypt manualmente.
El hash ya esta almacenado en el SQL.

7. PRUEBA DE INTEGRACION

Iniciar sesion como Director.

Abrir la bandeja de solicitudes.

Seleccionar el expediente:

EXP-2026-000001

Descargar el DNI de prueba.

El archivo dni_demo_ficticio.pdf es ficticio
y sirve para realizar pruebas de hash SHA-256.

Tambien se puede registrar una solicitud nueva
desde el formulario publico.

8. IMPORTANTE

Esta version es una copia limitada para integracion.

No incluye los demas roles del sistema original.

No incluye documentos personales reales.

Las direcciones 127.0.0.1 son para ejecutar
frontend y backend en una misma computadora.

Si se usa otra computadora o dispositivo para acceder,
se deben configurar las direcciones de red y CORS.

No publicar esta version de demostracion en Internet
sin revisar la seguridad y reemplazar las credenciales.
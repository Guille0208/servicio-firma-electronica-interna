# P6 y G10 · instalación y entrega

La validación en Ubuntu se completó el 14 de diciembre de 2026. Consulte ESTADO_DE_ENTREGA.md y SECUENCIA_CLASSROOM.md. El informe final está en docs/ y la presentación en slides/.

## Reproducir en la instalación Ubuntu del equipo

1. Verifique que MySQL y las unidades P6 estén activas. Use systemctl --user status p6-firmad p6-api.
2. Desde la raíz del paquete use bash scripts/FINALIZAR_EN_UBUNTU.sh --verificar. Verifique la ruta de la aplicación y la del repositorio del equipo.
3. Para una instalación que todavía tenga el G10 original, detenga Express y ejecute bash scripts/FINALIZAR_EN_UBUNTU.sh --aplicar-g10. El script hace un volcado privado de MySQL y comprueba las huellas del código. Puede requerir sudo para el respaldo y la migración.
4. Arranque npm start desde backend-node y npm run dev -- --host 127.0.0.1 --port 3000 desde frontend-astro.
5. Abra http://127.0.0.1:3000/login como Director y pruebe los dos botones del expediente ficticio. Los comandos de verificación se describen en README.md.

El script scripts/comparar_g10.sh ejecuta el mismo GET /api/health contra el control extraído del respaldo y contra la versión parcheada. Acepta la ruta al archivo original como primer argumento. La comparación de cierre usó 80 consultas por versión.

Los archivos privados de configuración, credenciales, claves y volcados se mantuvieron en Ubuntu. La copia de referencia contiene el esquema sin filas.


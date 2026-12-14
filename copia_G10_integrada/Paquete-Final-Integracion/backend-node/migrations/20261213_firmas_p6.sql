-- Migración adicional. No borra datos ni modifica las seis tablas originales.
-- Ejecutar SOLO contra app_esperanza_viva_integracion.
CREATE TABLE IF NOT EXISTS firmas_p6 (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  solicitud_id BIGINT NOT NULL,
  tipo ENUM('dni','pruebas','firma') NOT NULL,
  nombre_archivo VARCHAR(255) NOT NULL,
  sha256 CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  firma_b64 VARCHAR(128) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  algoritmo VARCHAR(24) NOT NULL DEFAULT 'Ed25519',
  key_id VARCHAR(96) NOT NULL,
  firmado_por VARCHAR(100) NOT NULL,
  creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_firmas_p6_solicitud_tipo (solicitud_id, tipo, id),
  CONSTRAINT fk_firmas_p6_solicitud FOREIGN KEY (solicitud_id)
    REFERENCES solicitudes(id) ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

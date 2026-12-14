
/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `actas` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `archivo_url` text,
  `fecha_generacion` datetime(6) DEFAULT NULL,
  `numero_acta` varchar(255) DEFAULT NULL,
  `tipo_acta` varchar(255) DEFAULT NULL,
  `tipo_resultado` varchar(100) DEFAULT NULL,
  `audiencia_id` bigint NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UK_audiencia_acta` (`audiencia_id`),
  UNIQUE KEY `UK_numero_acta` (`numero_acta`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `audiencias` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `solicitud_id` bigint NOT NULL,
  `fecha_audiencia` date NOT NULL,
  `hora_audiencia` time NOT NULL,
  `lugar` varchar(255) DEFAULT 'Centro de ConciliaciÃ³n Esperanza Viva',
  `asistencia_solicitante` varchar(255) DEFAULT NULL,
  `asistencia_invitado` varchar(255) DEFAULT NULL,
  `resultado_tipo` varchar(50) DEFAULT NULL,
  `resultado_detalle` text,
  `abogado_verificador_id` int DEFAULT NULL,
  `fecha_registro` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UK_solicitud` (`solicitud_id`),
  KEY `FK_audiencia_solicitud` (`solicitud_id`),
  KEY `FK_audiencia_abogado` (`abogado_verificador_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `personas` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `nombres` varchar(255) NOT NULL,
  `apellidos` varchar(255) NOT NULL,
  `dni` varchar(15) DEFAULT NULL,
  `correo_electronico` varchar(255) DEFAULT NULL,
  `domicilio` varchar(255) DEFAULT NULL,
  `telefono` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `solicitudes` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `numero_expediente` varchar(255) DEFAULT NULL,
  `estado` varchar(255) DEFAULT NULL,
  `materia_conciliable` varchar(255) DEFAULT NULL,
  `sub_materia` varchar(255) DEFAULT NULL,
  `fecha_presentacion` datetime(6) DEFAULT NULL,
  `hechos` text,
  `pretension` text,
  `otras_personas_alimentario` text,
  `observacion` text,
  `modalidad` varchar(20) DEFAULT 'Presencial',
  `solicitante_id` bigint DEFAULT NULL,
  `invitado_id` bigint DEFAULT NULL,
  `apoderado_id` bigint DEFAULT NULL,
  `conciliador_id` int DEFAULT NULL,
  `notificador_id` int DEFAULT NULL,
  `secretario_id` int DEFAULT NULL,
  `dni_archivo_url` varchar(255) DEFAULT NULL,
  `pruebas_archivo_url` varchar(255) DEFAULT NULL,
  `firma_archivo_url` varchar(255) DEFAULT NULL,
  `clave_idempotencia` varchar(64) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `UK_numero_expediente` (`numero_expediente`),
  UNIQUE KEY `uk_clave_idempotencia` (`clave_idempotencia`),
  KEY `FK_solicitante` (`solicitante_id`),
  KEY `FK_invitado` (`invitado_id`),
  KEY `FK_apoderado` (`apoderado_id`),
  KEY `FK_conciliador` (`conciliador_id`),
  KEY `FK_notificador` (`notificador_id`),
  KEY `FK_secretario` (`secretario_id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `usuario_roles` (
  `usuario_id` int NOT NULL,
  `rol` varchar(255) DEFAULT NULL,
  KEY `FK_usuario_roles` (`usuario_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `usuarios_sistema` (
  `id` int NOT NULL AUTO_INCREMENT,
  `nombre_completo` varchar(150) NOT NULL,
  `dni` varchar(15) DEFAULT NULL,
  `telefono` varchar(20) DEFAULT NULL,
  `direccion` varchar(255) DEFAULT NULL,
  `correo_electronico` varchar(150) DEFAULT NULL,
  `usuario` varchar(50) NOT NULL,
  `contrasena` varchar(255) NOT NULL,
  `rol` enum('ADMINISTRADOR','DIRECTOR','CONCILIADOR','ABOGADO','NOTIFICADOR','SECRETARIO') NOT NULL,
  `estado` varchar(20) DEFAULT NULL,
  `fecha_registro` date NOT NULL,
  `nro_colegiatura` varchar(50) DEFAULT NULL,
  `nro_especializacion` varchar(50) DEFAULT NULL,
  `nro_registro` varchar(50) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `usuario` (`usuario`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;


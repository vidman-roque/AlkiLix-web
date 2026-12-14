-- Base de datos: alkilix (MySQL / phpMyAdmin)
-- Basada en el Diagrama de Clases de Diseño y la Interfaz de Figma de AlkiLix

CREATE DATABASE IF NOT EXISTS `alkilix` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `alkilix`;

-- 1. Tabla PROPIETARIO
CREATE TABLE IF NOT EXISTS `propietario` (
  `codigo_propietario` INT AUTO_INCREMENT PRIMARY KEY,
  `nombres` VARCHAR(120) NOT NULL,
  `dni` VARCHAR(20) NOT NULL,
  `telefono` VARCHAR(30) NOT NULL,
  `correo` VARCHAR(120) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 2. Tabla USUARIO
CREATE TABLE IF NOT EXISTS `usuario` (
  `id_usuario` VARCHAR(40) PRIMARY KEY,
  `nombre_usuario` VARCHAR(80) NOT NULL,
  `nombre_completo` VARCHAR(120) NOT NULL,
  `iniciales` VARCHAR(10) NOT NULL,
  `correo` VARCHAR(120) NOT NULL,
  `telefono` VARCHAR(30) NOT NULL,
  `contrasena` VARCHAR(120) NOT NULL,
  `rol` VARCHAR(20) NOT NULL DEFAULT 'client',
  `estado` VARCHAR(20) NOT NULL DEFAULT 'Activo',
  `habitacion_id` VARCHAR(20) DEFAULT NULL,
  `codigo_recuperacion` VARCHAR(20) DEFAULT NULL,
  `recuperacion_expira` DATETIME DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 3. Tabla HABITACIÓN
CREATE TABLE IF NOT EXISTS `habitacion` (
  `numero` VARCHAR(20) PRIMARY KEY,
  `nombre` VARCHAR(80) NOT NULL,
  `titular` VARCHAR(160) NOT NULL,
  `ubicacion` VARCHAR(80) NOT NULL,
  `ciudad` VARCHAR(80) NOT NULL DEFAULT 'Puno',
  `direccion` VARCHAR(200) NOT NULL,
  `precio_mensual` DECIMAL(10,2) NOT NULL,
  `superficie` INT NOT NULL DEFAULT 16,
  `capacidad_personas` INT NOT NULL DEFAULT 1,
  `mobiliario` VARCHAR(40) NOT NULL DEFAULT 'Amoblada',
  `tipo_bano` VARCHAR(40) NOT NULL DEFAULT 'Baño privado',
  `cama` VARCHAR(60) NOT NULL DEFAULT 'Cama doble',
  `orientacion` VARCHAR(60) NOT NULL DEFAULT 'Exterior',
  `wifi` TINYINT(1) NOT NULL DEFAULT 1,
  `agua_caliente` TINYINT(1) NOT NULL DEFAULT 1,
  `servicios_incluidos` TINYINT(1) NOT NULL DEFAULT 1,
  `escritorio` TINYINT(1) NOT NULL DEFAULT 1,
  `armario` TINYINT(1) NOT NULL DEFAULT 1,
  `cocina` TINYINT(1) NOT NULL DEFAULT 1,
  `lavanderia` TINYINT(1) NOT NULL DEFAULT 1,
  `entrada_independiente` TINYINT(1) NOT NULL DEFAULT 0,
  `estado` VARCHAR(40) NOT NULL DEFAULT 'Disponible',
  `entrada` VARCHAR(80) NOT NULL DEFAULT '01 dic 2026',
  `entrada_completa` VARCHAR(120) NOT NULL DEFAULT '1 de diciembre de 2026',
  `imagen` VARCHAR(255) NOT NULL DEFAULT 'room-5',
  `imagen_2` VARCHAR(255) NOT NULL DEFAULT 'detail',
  `imagen_3` VARCHAR(255) NOT NULL DEFAULT 'detail-side',
  `guardada` TINYINT(1) NOT NULL DEFAULT 0,
  `metro` VARCHAR(160) NOT NULL DEFAULT 'A 3 min a pie de la puerta principal de la UNA Puno',
  `descripcion1` TEXT NOT NULL,
  `descripcion2` TEXT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 4. Tabla INQUILINO
CREATE TABLE IF NOT EXISTS `inquilino` (
  `codigo_inquilino` INT AUTO_INCREMENT PRIMARY KEY,
  `nombres` VARCHAR(120) NOT NULL,
  `dni` VARCHAR(20) NOT NULL,
  `telefono` VARCHAR(30) NOT NULL,
  `correo` VARCHAR(120) NOT NULL,
  `habitacion_numero` VARCHAR(20) DEFAULT NULL,
  CONSTRAINT `fk_inquilino_hab` FOREIGN KEY (`habitacion_numero`) REFERENCES `habitacion`(`numero`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 5. Tabla ALQUILER
CREATE TABLE IF NOT EXISTS `alquiler` (
  `id_alquiler` INT AUTO_INCREMENT PRIMARY KEY,
  `codigo_propietario` INT DEFAULT 1,
  `codigo_inquilino` INT NOT NULL,
  `habitacion_numero` VARCHAR(20) NOT NULL,
  `fecha_inicio` DATE NOT NULL,
  `fecha_vencimiento` DATE NOT NULL,
  `monto_mensual` DECIMAL(10,2) NOT NULL,
  `monto_garantia` DECIMAL(10,2) NOT NULL,
  `estado` VARCHAR(40) NOT NULL DEFAULT 'Vigente',
  CONSTRAINT `fk_alquiler_prop` FOREIGN KEY (`codigo_propietario`) REFERENCES `propietario`(`codigo_propietario`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_alquiler_inq` FOREIGN KEY (`codigo_inquilino`) REFERENCES `inquilino`(`codigo_inquilino`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_alquiler_hab` FOREIGN KEY (`habitacion_numero`) REFERENCES `habitacion`(`numero`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 6. Tabla PERÍODO DE PAGO (Composición ♦ con ALQUILER)
CREATE TABLE IF NOT EXISTS `periodo_pago` (
  `id_periodo` INT AUTO_INCREMENT PRIMARY KEY,
  `id_alquiler` INT NOT NULL,
  `periodo` VARCHAR(40) NOT NULL,
  `fecha_vencimiento` DATE NOT NULL,
  `monto_periodo` DECIMAL(10,2) NOT NULL,
  `estado` VARCHAR(40) NOT NULL DEFAULT 'Pendiente',
  CONSTRAINT `fk_periodo_alquiler` FOREIGN KEY (`id_alquiler`) REFERENCES `alquiler`(`id_alquiler`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 7. Tabla PAGO
CREATE TABLE IF NOT EXISTS `pago` (
  `id_pago` INT AUTO_INCREMENT PRIMARY KEY,
  `id_periodo` INT NOT NULL,
  `codigo_inquilino` INT NOT NULL,
  `id_usuario` VARCHAR(40) DEFAULT NULL,
  `monto_pagado` DECIMAL(10,2) NOT NULL,
  `fecha_pago` DATE NOT NULL,
  `medio_pago` VARCHAR(60) NOT NULL DEFAULT 'Yape',
  `banco_deposito` VARCHAR(80) NOT NULL DEFAULT '',
  `numero_operacion` VARCHAR(60) NOT NULL,
  `estado_validacion` VARCHAR(40) NOT NULL DEFAULT 'Validado',
  CONSTRAINT `fk_pago_periodo` FOREIGN KEY (`id_periodo`) REFERENCES `periodo_pago`(`id_periodo`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_pago_inquilino` FOREIGN KEY (`codigo_inquilino`) REFERENCES `inquilino`(`codigo_inquilino`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_pago_usuario` FOREIGN KEY (`id_usuario`) REFERENCES `usuario`(`id_usuario`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 8. Tabla COMPROBANTE DE PAGO
CREATE TABLE IF NOT EXISTS `comprobante_pago` (
  `id_comprobante` INT AUTO_INCREMENT PRIMARY KEY,
  `id_pago` INT NOT NULL,
  `tipo` VARCHAR(40) NOT NULL DEFAULT 'Boleta',
  `serie` VARCHAR(20) NOT NULL DEFAULT 'B001',
  `numero_correlativo` INT NOT NULL,
  `fecha_emision` DATETIME NOT NULL,
  `monto_total` DECIMAL(10,2) NOT NULL,
  `impuesto` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `documento_tributario` VARCHAR(30) NOT NULL,
  `razon_social` VARCHAR(120) NOT NULL,
  CONSTRAINT `fk_comprobante_pago` FOREIGN KEY (`id_pago`) REFERENCES `pago`(`id_pago`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 9. Tabla SOLICITUD DE CONTACTO
CREATE TABLE IF NOT EXISTS `solicitud_contacto` (
  `id_solicitud` INT AUTO_INCREMENT PRIMARY KEY,
  `codigo` VARCHAR(20) NOT NULL UNIQUE,
  `nombre` VARCHAR(120) NOT NULL,
  `telefono` VARCHAR(30) NOT NULL,
  `correo` VARCHAR(120) NOT NULL,
  `habitacion_numero` VARCHAR(20) NOT NULL,
  `estado` VARCHAR(40) NOT NULL DEFAULT 'Nueva',
  `fecha_solicitud` VARCHAR(40) NOT NULL,
  `entrada_prevista` VARCHAR(40) NOT NULL DEFAULT '01 dic 2026',
  `estancia` VARCHAR(40) NOT NULL DEFAULT '6 meses',
  `proximo_paso` VARCHAR(120) NOT NULL DEFAULT 'Te contactaremos en 24–48 h',
  `consulta` TEXT NOT NULL,
  `fecha_visita` VARCHAR(60) DEFAULT '',
  `respuesta_admin` TEXT,
  `atendida` TINYINT(1) NOT NULL DEFAULT 0,
  `actividad` TEXT NOT NULL,
  CONSTRAINT `fk_solicitud_hab` FOREIGN KEY (`habitacion_numero`) REFERENCES `habitacion`(`numero`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 10. Tabla OBSERVACIÓN
CREATE TABLE IF NOT EXISTS `observacion` (
  `id_observacion` INT AUTO_INCREMENT PRIMARY KEY,
  `habitacion_numero` VARCHAR(20) DEFAULT NULL,
  `codigo_inquilino` INT DEFAULT NULL,
  `fecha` DATE NOT NULL,
  `descripcion` TEXT NOT NULL,
  CONSTRAINT `fk_obs_hab` FOREIGN KEY (`habitacion_numero`) REFERENCES `habitacion`(`numero`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_obs_inq` FOREIGN KEY (`codigo_inquilino`) REFERENCES `inquilino`(`codigo_inquilino`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 11. Tabla FALTA O INCUMPLIMIENTO
CREATE TABLE IF NOT EXISTS `falta_incumplimiento` (
  `id_falta` INT AUTO_INCREMENT PRIMARY KEY,
  `codigo_inquilino` INT NOT NULL,
  `fecha` DATE NOT NULL,
  `tipo_falta` VARCHAR(80) NOT NULL,
  `descripcion` TEXT NOT NULL,
  `leido` TINYINT(1) NOT NULL DEFAULT 0,
  CONSTRAINT `fk_falta_inq` FOREIGN KEY (`codigo_inquilino`) REFERENCES `inquilino`(`codigo_inquilino`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 12. Tabla REPORTE
CREATE TABLE IF NOT EXISTS `reporte` (
  `id_reporte` INT AUTO_INCREMENT PRIMARY KEY,
  `id_usuario` VARCHAR(40) DEFAULT NULL,
  `tipo` VARCHAR(80) NOT NULL,
  `fecha_inicio` DATE NOT NULL,
  `fecha_fin` DATE NOT NULL,
  `formato` VARCHAR(20) NOT NULL DEFAULT 'PDF',
  `fecha_generacion` DATETIME NOT NULL,
  CONSTRAINT `fk_reporte_usuario` FOREIGN KEY (`id_usuario`) REFERENCES `usuario`(`id_usuario`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 13. Tabla CONFIGURACIÓN
CREATE TABLE IF NOT EXISTS `configuracion` (
  `id` INT PRIMARY KEY DEFAULT 1,
  `nombre` VARCHAR(120) NOT NULL,
  `propietario` VARCHAR(120) NOT NULL,
  `direccion` VARCHAR(200) NOT NULL,
  `telefono` VARCHAR(30) NOT NULL,
  `correo` VARCHAR(120) NOT NULL,
  `gmail_user` VARCHAR(160) NOT NULL DEFAULT '',
  `gmail_app_password` VARCHAR(160) NOT NULL DEFAULT '',
  `tiktok_url` VARCHAR(255) NOT NULL DEFAULT 'https://www.tiktok.com/',
  `facebook_url` VARCHAR(255) NOT NULL DEFAULT 'https://www.facebook.com/'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Datos iniciales: únicamente los 2 usuarios de Vidman Roque (Admin y Cliente)
INSERT IGNORE INTO `propietario` (`codigo_propietario`, `nombres`, `dni`, `telefono`, `correo`) VALUES
(1, 'Vidman Roque', '70000000', '999000000', 'vidman.roque@alkilix.com');

INSERT IGNORE INTO `usuario` (`id_usuario`, `nombre_usuario`, `nombre_completo`, `iniciales`, `correo`, `telefono`, `contrasena`, `rol`, `estado`, `habitacion_id`) VALUES
('u-vidman-client', 'vidman.roque', 'Vidman Roque', 'VR', 'vidman.roque@alkilix.com', '999000001', 'libre', 'client', 'Activo', NULL),
('u-vidman-admin', 'vidman.admin', 'Vidman Roque', 'VR', 'admin@alkilix.com', '999000000', 'libre', 'admin', 'Activo', NULL);

INSERT IGNORE INTO `configuracion` (`id`, `nombre`, `propietario`, `direccion`, `telefono`, `correo`) VALUES
(1, 'AlkiLix', 'Vidman Roque', 'Puno', '999000000', 'vidman.roque@alkilix.com');

-- Habitaciones disponibles registradas desde el panel de administración (precios desde S/ 200)
INSERT IGNORE INTO `habitacion` (
  `numero`, `nombre`, `titular`, `ubicacion`, `ciudad`, `direccion`,
  `precio_mensual`, `superficie`, `capacidad_personas`, `cama`, `orientacion`, `estado`,
  `entrada`, `entrada_completa`, `imagen`, `guardada`, `metro`,
  `descripcion1`, `descripcion2`
) VALUES
('101', 'Olivo', 'Olivo, luz para tu día a día', 'Av. Floral', 'Puno', 'Av. Floral, cerca a la UNA Puno · Puno · Habitación 101', 200.00, 14, 1, 'Cama plaza y media', 'Exterior', 'Disponible', 'Inmediata', 'Entrada inmediata disponible', 'room-5', 0, 'A 3 min a pie de la puerta principal de la UNA Puno', 'Una habitación exterior, tranquila y llena de luz en Av. Floral, cerca de la UNA Puno. Cuenta con cama cómoda, armario amplio y un escritorio junto a la ventana: el rincón perfecto para estudiar o trabajar.', 'Compartirás un piso cuidado con otras personas, cocina equipada y wifi de alta velocidad. A 3 minutos a pie de la UNA Puno, cerca de comedores, librerías y movilidad urbana.'),
('102', 'Jacaranda', 'Jacaranda, calma y calidez', 'Av. Sesquicentenario', 'Puno', 'Av. Sesquicentenario, frente a la UNA Puno · Puno · Habitación 102', 240.00, 15, 2, 'Cama doble', 'Exterior', 'Disponible', 'Inmediata', 'Entrada inmediata disponible', 'room-6', 0, 'A 2 min a pie de la Ciudad Universitaria UNA Puno', 'Habitación acogedora y luminosa en Av. Sesquicentenario, a pasos de la UNA Puno, diseñada para ofrecer comodidad y concentración desde el primer día.', 'Piso compartido tranquilo con cocina equipada, salón amplio y excelente conexión con zonas universitarias y parques.'),
('103', 'Kantuta', 'Kantuta, práctica y silenciosa', 'Barrio San José', 'Puno', 'Barrio San José, cerca a la UNA Puno · Puno · Habitación 103', 220.00, 14, 1, 'Cama plaza y media', 'Interior luminosa', 'Disponible', 'Inmediata', 'Entrada inmediata disponible', 'room-1', 0, 'A 5 min a pie del campus universitario UNA Puno', 'Espacio económico y silencioso en Barrio San José, ideal para estudiantes que buscan tranquilidad, escritorio amplio y servicios incluidos.', 'Ambiente ordenado con acceso independiente, internet fibra óptica y agua caliente todo el día.'),
('104', 'Terraza', 'Terraza, amplitud con baño privado', 'Av. Floral', 'Puno', 'Av. Floral, zona universitaria · Puno · Habitación 104', 280.00, 18, 2, 'Cama doble', 'Exterior', 'Disponible', 'Inmediata', 'Entrada inmediata disponible', 'room-2', 0, 'A 4 min de la puerta principal de la UNA Puno', 'Habitación amplia con excelente iluminación natural, baño privado, clóset empotrado y escritorio de estudio.', 'Ubicada en zona segura y comercial de Av. Floral con todos los servicios básicos incluidos en la mensualidad.');

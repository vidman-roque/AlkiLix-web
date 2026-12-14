<?php
/**
 * Backend PHP + MySQL (PDO) para AlkiLix en servidor Apache/cPanel (www.createxpro.net.pe/grupo09).
 * Espejo 1:1 de todos los endpoints REST de app.py y las 13 tablas de alkilix.sql.
 */
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

function respond(array $data, int $status = 200): void {
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function get_db_config(): array {
    $cfgFile = __DIR__ . '/.db_config.php';
    if (file_exists($cfgFile)) {
        $cfg = require $cfgFile;
        if (is_array($cfg)) {
            return $cfg;
        }
    }
    return [
        'host' => getenv('DB_HOST') ?: 'localhost',
        'port' => (int)(getenv('DB_PORT') ?: 3306),
        'dbname' => getenv('DB_NAME') ?: 'alkilix',
        'user' => getenv('DB_USER') ?: 'root',
        'pass' => getenv('DB_PASSWORD') ?: '',
    ];
}

function get_pdo(): PDO {
    static $pdo = null;
    if ($pdo !== null) {
        return $pdo;
    }
    $cfg = get_db_config();
    $hosts = array_unique([$cfg['host'], 'localhost', '127.0.0.1']);
    $lastEx = null;
    foreach ($hosts as $h) {
        try {
            $dsn = sprintf('mysql:host=%s;port=%d;dbname=%s;charset=utf8mb4', $h, $cfg['port'], $cfg['dbname']);
            $pdo = new PDO($dsn, $cfg['user'], $cfg['pass'], [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES => false,
            ]);
            return $pdo;
        } catch (Throwable $ex) {
            $lastEx = $ex;
        }
    }
    respond(['ok' => false, 'error' => 'Error de conexión MySQL: ' . ($lastEx ? $lastEx->getMessage() : 'desconocido')], 500);
}

function col_exists(PDO $pdo, string $table, string $column): bool {
    $st = $pdo->prepare(
        "SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ? LIMIT 1"
    );
    $st->execute([$table, $column]);
    return (bool)$st->fetchColumn();
}

function init_db(PDO $pdo, bool $forceReset = false): void {
    $flagDir = __DIR__ . '/assets/uploads';
    if (!is_dir($flagDir)) {
        @mkdir($flagDir, 0755, true);
    }
    $flagFile = $flagDir . '/.schema_ready_v3';
    if (!$forceReset && file_exists($flagFile)) {
        return;
    }

    if ($forceReset) {
        $pdo->exec('SET FOREIGN_KEY_CHECKS = 0;');
        foreach ([
            'comprobante_pago', 'pago', 'periodo_pago', 'alquiler',
            'observacion', 'falta_incumplimiento', 'reporte',
            'solicitud_contacto', 'inquilino', 'habitacion',
            'usuario', 'propietario', 'configuracion'
        ] as $tbl) {
            $pdo->exec("DROP TABLE IF EXISTS `{$tbl}`;");
        }
        $pdo->exec('SET FOREIGN_KEY_CHECKS = 1;');
    }

    $sqlPath = __DIR__ . '/alkilix.sql';
    if (file_exists($sqlPath)) {
        $raw = file_get_contents($sqlPath);
        foreach (explode(';', (string)$raw) as $statement) {
            $lines = [];
            foreach (preg_split('/\R/', $statement) as $ln) {
                $t = trim($ln);
                if ($t !== '' && strpos($t, '--') !== 0) {
                    $lines[] = $ln;
                }
            }
            $stmt = trim(implode("\n", $lines));
            $upper = strtoupper($stmt);
            if (
                $stmt !== ''
                && strpos($upper, 'INSERT') !== 0
                && strpos($upper, 'CREATE DATABASE') !== 0
                && strpos($upper, 'USE ') !== 0
            ) {
                $pdo->exec($stmt);
            }
        }
    }

    // Migraciones de columnas adicionales
    $pdo->exec("ALTER TABLE `habitacion` MODIFY COLUMN `imagen` VARCHAR(255) NOT NULL DEFAULT 'room-5';");
    $migrations = [
        ['pago', 'banco_deposito', "VARCHAR(80) NOT NULL DEFAULT '' AFTER `medio_pago`"],
        ['pago', 'estado_validacion', "VARCHAR(40) NOT NULL DEFAULT 'Validado' AFTER `numero_operacion`"],
        ['falta_incumplimiento', 'leido', "TINYINT(1) NOT NULL DEFAULT 0 AFTER `descripcion`"],
        ['solicitud_contacto', 'atendida', "TINYINT(1) NOT NULL DEFAULT 0 AFTER `fecha_visita`"],
        ['solicitud_contacto', 'respuesta_admin', "TEXT AFTER `fecha_visita`"],
        ['habitacion', 'capacidad_personas', "INT NOT NULL DEFAULT 1 AFTER `superficie`"],
        ['habitacion', 'mobiliario', "VARCHAR(40) NOT NULL DEFAULT 'Amoblada' AFTER `capacidad_personas`"],
        ['habitacion', 'tipo_bano', "VARCHAR(40) NOT NULL DEFAULT 'Baño privado' AFTER `mobiliario`"],
        ['habitacion', 'wifi', "TINYINT(1) NOT NULL DEFAULT 1 AFTER `orientacion`"],
        ['habitacion', 'agua_caliente', "TINYINT(1) NOT NULL DEFAULT 1 AFTER `wifi`"],
        ['habitacion', 'servicios_incluidos', "TINYINT(1) NOT NULL DEFAULT 1 AFTER `agua_caliente`"],
        ['habitacion', 'escritorio', "TINYINT(1) NOT NULL DEFAULT 1 AFTER `servicios_incluidos`"],
        ['habitacion', 'armario', "TINYINT(1) NOT NULL DEFAULT 1 AFTER `escritorio`"],
        ['habitacion', 'cocina', "TINYINT(1) NOT NULL DEFAULT 1 AFTER `armario`"],
        ['habitacion', 'lavanderia', "TINYINT(1) NOT NULL DEFAULT 1 AFTER `cocina`"],
        ['habitacion', 'entrada_independiente', "TINYINT(1) NOT NULL DEFAULT 0 AFTER `lavanderia`"],
        ['habitacion', 'imagen_2', "VARCHAR(255) NOT NULL DEFAULT 'detail' AFTER `imagen`"],
        ['habitacion', 'imagen_3', "VARCHAR(255) NOT NULL DEFAULT 'detail-side' AFTER `imagen_2`"],
        ['configuracion', 'gmail_user', "VARCHAR(160) NOT NULL DEFAULT '' AFTER `correo`"],
        ['configuracion', 'gmail_app_password', "VARCHAR(160) NOT NULL DEFAULT '' AFTER `gmail_user`"],
        ['configuracion', 'tiktok_url', "VARCHAR(255) NOT NULL DEFAULT 'https://www.tiktok.com/' AFTER `gmail_app_password`"],
        ['configuracion', 'facebook_url', "VARCHAR(255) NOT NULL DEFAULT 'https://www.facebook.com/' AFTER `tiktok_url`"],
        ['usuario', 'codigo_recuperacion', "VARCHAR(20) DEFAULT NULL AFTER `habitacion_id`"],
        ['usuario', 'recuperacion_expira', "DATETIME DEFAULT NULL AFTER `codigo_recuperacion`"],
    ];
    foreach ($migrations as [$tbl, $col, $def]) {
        if (!col_exists($pdo, $tbl, $col)) {
            $pdo->exec("ALTER TABLE `{$tbl}` ADD COLUMN `{$col}` {$def};");
        }
    }

    $cnt = (int)$pdo->query("SELECT COUNT(*) FROM `usuario`")->fetchColumn();
    if ($cnt === 0) {
        seed_default_data($pdo);
    }

    @file_put_contents($flagFile, date('c'));
}

function seed_default_data(PDO $pdo): void {
    $pdo->prepare("REPLACE INTO `propietario` (`codigo_propietario`, `nombres`, `dni`, `telefono`, `correo`) VALUES (1, 'Vidman Roque', '73623200', '930155890', 'vidmanmamani@gmail.com')")->execute();
    $users = [
        ['u-vidman-client', 'vidman.roque', 'Vidman Roque', 'VR', 'vidman.roque@alkilix.com', '999000001', 'libre', 'client', 'Activo', null],
        ['u-vidman-admin', 'vidman.admin', 'Vidman Roque', 'VR', 'vidmanmamani@gmail.com', '930155890', '75580218', 'superadmin', 'Activo', null],
    ];
    $stU = $pdo->prepare("REPLACE INTO `usuario` (`id_usuario`, `nombre_usuario`, `nombre_completo`, `iniciales`, `correo`, `telefono`, `contrasena`, `rol`, `estado`, `habitacion_id`) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
    foreach ($users as $u) {
        $stU->execute($u);
    }
    $pdo->prepare("REPLACE INTO `configuracion` (`id`, `nombre`, `propietario`, `direccion`, `telefono`, `correo`) VALUES (1, 'AlkiLix', 'Vidman Roque', 'Av. Floral · Av. Sesquicentenario · Puno', '930155890', 'vidmanmamani@gmail.com')")->execute();

    $rooms = [
        ['101', 'Olivo', 'Olivo · Amoblada con baño privado', 'Av. Floral', 'Puno', 'Av. Floral, cerca a la UNA Puno · Puno · Habitación 101', 200.00, 14, 1, 'Amoblada', 'Baño privado', 'Cama plaza y media', 'Exterior', 1, 1, 1, 1, 1, 1, 1, 0, 'Disponible', 'Inmediata', 'Entrada inmediata disponible', 'room-5', 'detail', 'detail-side', 0, 'A 3 min a pie de la puerta principal de la UNA Puno', 'Una habitación exterior, tranquila y llena de luz en Av. Floral, cerca de la UNA Puno.', 'Incluye Wi-Fi de alta velocidad, agua caliente 24 h, acceso a cocina y lavandería.'],
        ['102', 'Jacaranda', 'Jacaranda · Amoblada con baño privado', 'Av. Sesquicentenario', 'Puno', 'Av. Sesquicentenario, frente a la UNA Puno · Puno · Habitación 102', 240.00, 15, 2, 'Amoblada', 'Baño privado', 'Cama doble', 'Exterior', 1, 1, 1, 1, 1, 1, 1, 0, 'Disponible', 'Inmediata', 'Entrada inmediata disponible', 'room-6', 'room-4', 'detail-side', 0, 'A 2 min a pie de la Ciudad Universitaria UNA Puno', 'Habitación acogedora y luminosa en Av. Sesquicentenario, a pasos de la UNA Puno.', 'Incluye Wi-Fi de alta velocidad, agua caliente 24 h, acceso a cocina y lavandería.'],
        ['103', 'Kantuta', 'Kantuta · Semi-amoblada con baño compartido', 'Barrio San José', 'Puno', 'Barrio San José, cerca a la UNA Puno · Puno · Habitación 103', 220.00, 14, 1, 'Semi-amoblada', 'Baño compartido', 'Cama plaza y media', 'Interior luminosa', 1, 1, 1, 1, 0, 1, 1, 1, 'Disponible', 'Inmediata', 'Entrada inmediata disponible', 'room-1', 'detail', 'room-3', 0, 'A 5 min a pie del campus universitario UNA Puno', 'Espacio económico y silencioso en Barrio San José, ideal para estudiantes.', 'Ambiente ordenado con entrada independiente, internet fibra óptica y agua caliente.'],
        ['104', 'Terraza', 'Terraza · Amoblada con baño privado', 'Av. Floral', 'Puno', 'Av. Floral, zona universitaria · Puno · Habitación 104', 280.00, 18, 2, 'Amoblada', 'Baño privado', 'Cama doble', 'Con balcón', 1, 1, 1, 1, 1, 1, 1, 1, 'Disponible', 'Inmediata', 'Entrada inmediata disponible', 'room-2', 'room-3', 'detail-side', 0, 'A 4 min de la puerta principal de la UNA Puno', 'Habitación amplia con excelente iluminación natural, baño privado y escritorio.', 'Ubicada en zona segura y comercial de Av. Floral con servicios incluidos.'],
    ];
    $stR = $pdo->prepare("REPLACE INTO `habitacion` (`numero`,`nombre`,`titular`,`ubicacion`,`ciudad`,`direccion`,`precio_mensual`,`superficie`,`capacidad_personas`,`mobiliario`,`tipo_bano`,`cama`,`orientacion`,`wifi`,`agua_caliente`,`servicios_incluidos`,`escritorio`,`armario`,`cocina`,`lavanderia`,`entrada_independiente`,`estado`,`entrada`,`entrada_completa`,`imagen`,`imagen_2`,`imagen_3`,`guardada`,`metro`,`descripcion1`,`descripcion2`) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)");
    foreach ($rooms as $r) {
        $stR->execute($r);
    }
}

function generate_monthly_periods(PDO $pdo, int $rentalId, string $startStr, string $endStr, float $amount): void {
    $meses = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
    $startTs = strtotime(substr($startStr, 0, 10)) ?: time();
    $endTs = strtotime(substr($endStr, 0, 10)) ?: strtotime('+2 months', $startTs);
    $year = (int)date('Y', $startTs);
    $month = (int)date('n', $startTs);
    $day = min((int)date('j', $startTs), 28);
    $endIso = date('Y-m-d', $endTs);

    $st = $pdo->prepare("INSERT INTO `periodo_pago` (`id_alquiler`, `periodo`, `fecha_vencimiento`, `monto_periodo`, `estado`) VALUES (?, ?, ?, ?, 'Pendiente')");
    $count = 0;
    while ($count < 24) {
        $dueIso = sprintf('%04d-%02d-%02d', $year, $month, $day);
        if ($dueIso > $endIso && $count > 0) {
            break;
        }
        $label = $meses[$month - 1] . ' ' . $year;
        $st->execute([$rentalId, $label, $dueIso, $amount]);
        $count++;
        $month++;
        if ($month > 12) {
            $month = 1;
            $year++;
        }
    }
}

function fetch_full_state(PDO $pdo): array {
    $todayIso = date('Y-m-d');

    $owners = [];
    foreach ($pdo->query("SELECT * FROM `propietario` ORDER BY `codigo_propietario` ASC") as $row) {
        $owners[] = [
            'id' => (int)$row['codigo_propietario'],
            'codigoPropietario' => (int)$row['codigo_propietario'],
            'name' => $row['nombres'],
            'nombres' => $row['nombres'],
            'dni' => $row['dni'],
            'phone' => $row['telefono'],
            'telefono' => $row['telefono'],
            'email' => $row['correo'],
            'correo' => $row['correo'],
        ];
    }

    $users = [];
    $usersByEmail = [];
    foreach ($pdo->query("SELECT * FROM `usuario`") as $row) {
        $uid = (string)$row['id_usuario'];
        $u = [
            'id' => $uid,
            'username' => $row['nombre_usuario'],
            'name' => $row['nombre_completo'],
            'initials' => $row['iniciales'],
            'email' => $row['correo'],
            'phone' => $row['telefono'],
            'password' => $row['contrasena'],
            'registeredBy' => strpos($uid, 'u-inq-') === 0 ? 'admin' : 'client',
            'role' => ($uid === 'u-vidman-admin' && $row['rol'] === 'admin') ? 'superadmin' : $row['rol'],
            'status' => $row['estado'],
            'roomId' => $row['habitacion_id'],
        ];
        $users[] = $u;
        if (!empty($u['email'])) {
            $usersByEmail[strtolower($u['email'])] = $u;
        }
    }

    $rooms = [];
    $roomsById = [];
    foreach ($pdo->query("SELECT * FROM `habitacion` ORDER BY `numero` ASC") as $row) {
        $img1 = $row['imagen'] ?: 'room-5';
        $img2 = !empty($row['imagen_2']) ? $row['imagen_2'] : 'detail';
        $img3 = !empty($row['imagen_3']) ? $row['imagen_3'] : 'detail-side';
        $r = [
            'id' => (string)$row['numero'],
            'name' => $row['nombre'],
            'headline' => $row['titular'],
            'neighborhood' => $row['ubicacion'],
            'city' => $row['ciudad'],
            'address' => $row['direccion'],
            'price' => (float)$row['precio_mensual'],
            'size' => (int)$row['superficie'],
            'capacity' => max(1, (int)($row['capacidad_personas'] ?? 1)),
            'furnished' => !empty($row['mobiliario']) ? $row['mobiliario'] : 'Amoblada',
            'bathroom' => !empty($row['tipo_bano']) ? $row['tipo_bano'] : 'Baño privado',
            'bed' => $row['cama'],
            'orientation' => $row['orientacion'],
            'wifi' => isset($row['wifi']) ? (bool)$row['wifi'] : true,
            'hotWater' => isset($row['agua_caliente']) ? (bool)$row['agua_caliente'] : true,
            'utilitiesIncluded' => isset($row['servicios_incluidos']) ? (bool)$row['servicios_incluidos'] : true,
            'desk' => isset($row['escritorio']) ? (bool)$row['escritorio'] : true,
            'closet' => isset($row['armario']) ? (bool)$row['armario'] : true,
            'kitchen' => isset($row['cocina']) ? (bool)$row['cocina'] : true,
            'laundry' => isset($row['lavanderia']) ? (bool)$row['lavanderia'] : true,
            'privateEntry' => !empty($row['entrada_independiente']),
            'status' => $row['estado'],
            'entry' => $row['entrada'],
            'entryFull' => $row['entrada_completa'],
            'image' => $img1,
            'image2' => $img2,
            'image3' => $img3,
            'images' => [$img1, $img2, $img3],
            'saved' => (bool)$row['guardada'],
            'metro' => $row['metro'],
            'description1' => $row['descripcion1'],
            'description2' => $row['descripcion2'],
        ];
        $rooms[] = $r;
        $roomsById[$r['id']] = $r;
    }

    $tenants = [];
    $tenantsById = [];
    foreach ($pdo->query("SELECT * FROM `inquilino` ORDER BY `codigo_inquilino` ASC") as $row) {
        $em = strtolower((string)$row['correo']);
        $mu = $usersByEmail[$em] ?? null;
        $t = [
            'id' => (int)$row['codigo_inquilino'],
            'codigoInquilino' => (int)$row['codigo_inquilino'],
            'name' => $row['nombres'],
            'nombres' => $row['nombres'],
            'dni' => $row['dni'],
            'phone' => $row['telefono'],
            'telefono' => $row['telefono'],
            'email' => $row['correo'],
            'correo' => $row['correo'],
            'userId' => $mu ? $mu['id'] : null,
            'roomId' => $row['habitacion_numero'],
        ];
        $tenants[] = $t;
        $tenantsById[$t['id']] = $t;
    }

    $rentals = [];
    foreach ($pdo->query("SELECT * FROM `alquiler` ORDER BY `id_alquiler` DESC") as $row) {
        $tid = (int)$row['codigo_inquilino'];
        $tn = $tenantsById[$tid] ?? [];
        $rm = $roomsById[(string)$row['habitacion_numero']] ?? [];
        $rentals[] = [
            'id' => (int)$row['id_alquiler'],
            'ownerId' => isset($row['codigo_propietario']) ? (int)$row['codigo_propietario'] : 1,
            'tenantId' => $tid,
            'tenantName' => $tn['nombres'] ?? 'Vidman Roque',
            'tenantDni' => $tn['dni'] ?? '',
            'roomId' => (string)$row['habitacion_numero'],
            'roomName' => $rm['name'] ?? ('Habitación ' . $row['habitacion_numero']),
            'start' => (string)$row['fecha_inicio'],
            'fechaInicio' => (string)$row['fecha_inicio'],
            'end' => (string)$row['fecha_vencimiento'],
            'fechaVencimiento' => (string)$row['fecha_vencimiento'],
            'amount' => (float)$row['monto_mensual'],
            'montoMensual' => (float)$row['monto_mensual'],
            'deposit' => (float)$row['monto_garantia'],
            'montoGarantia' => (float)$row['monto_garantia'],
            'status' => $row['estado'],
            'estado' => $row['estado'],
        ];
    }

    $periods = [];
    $periodsById = [];
    foreach ($pdo->query("SELECT * FROM `periodo_pago` ORDER BY `fecha_vencimiento` ASC") as $row) {
        $dueStr = (string)$row['fecha_vencimiento'];
        $st = (string)$row['estado'];
        if ($st !== 'Pagado' && $dueStr < $todayIso) {
            $st = 'Vencido';
        }
        $p = [
            'id' => (int)$row['id_periodo'],
            'rentalId' => (int)$row['id_alquiler'],
            'period' => $row['periodo'],
            'periodo' => $row['periodo'],
            'due' => $dueStr,
            'fechaVencimiento' => $dueStr,
            'amount' => (float)$row['monto_periodo'],
            'montoPeriodo' => (float)$row['monto_periodo'],
            'status' => $st,
            'estado' => $st,
        ];
        $periods[] = $p;
        $periodsById[$p['id']] = $p;
    }

    $payments = [];
    foreach ($pdo->query("SELECT * FROM `pago` ORDER BY `id_pago` DESC") as $row) {
        $tid = (int)$row['codigo_inquilino'];
        $pid = (int)$row['id_periodo'];
        $tn = $tenantsById[$tid] ?? [];
        $per = $periodsById[$pid] ?? [];
        $payments[] = [
            'id' => (int)$row['id_pago'],
            'periodId' => $pid,
            'periodo' => $per['periodo'] ?? 'Mensualidad',
            'tenantId' => $tid,
            'tenantName' => $tn['nombres'] ?? 'Vidman Roque',
            'tenantDni' => $tn['dni'] ?? '',
            'userId' => $row['id_usuario'],
            'amount' => (float)$row['monto_pagado'],
            'montoPagado' => (float)$row['monto_pagado'],
            'date' => (string)$row['fecha_pago'],
            'fechaPago' => (string)$row['fecha_pago'],
            'method' => $row['medio_pago'],
            'medioPago' => $row['medio_pago'],
            'bancoDeposito' => $row['banco_deposito'] ?? '',
            'operation' => $row['numero_operacion'],
            'numeroOperacion' => $row['numero_operacion'],
            'estadoValidacion' => !empty($row['estado_validacion']) ? $row['estado_validacion'] : 'Validado',
        ];
    }

    $receipts = [];
    foreach ($pdo->query("SELECT * FROM `comprobante_pago` ORDER BY `id_comprobante` DESC") as $row) {
        $corr = (int)$row['numero_correlativo'];
        $numFmt = sprintf('%s-%06d', $row['serie'], $corr);
        $receipts[] = [
            'id' => (int)$row['id_comprobante'],
            'paymentId' => (int)$row['id_pago'],
            'type' => $row['tipo'],
            'tipo' => $row['tipo'],
            'series' => $row['serie'],
            'serie' => $row['serie'],
            'correlative' => $corr,
            'numeroCorrelativo' => $corr,
            'number' => $numFmt,
            'numero' => $numFmt,
            'issuedAt' => (string)$row['fecha_emision'],
            'fechaEmision' => (string)$row['fecha_emision'],
            'total' => (float)$row['monto_total'],
            'montoTotal' => (float)$row['monto_total'],
            'tax' => (float)$row['impuesto'],
            'impuesto' => (float)$row['impuesto'],
            'document' => $row['documento_tributario'],
            'documentoTributario' => $row['documento_tributario'],
            'receiver' => $row['razon_social'],
            'razonSocial' => $row['razon_social'],
        ];
    }

    $requestsList = [];
    foreach ($pdo->query("SELECT * FROM `solicitud_contacto` ORDER BY `id_solicitud` DESC") as $row) {
        $act = [];
        if (!empty($row['actividad'])) {
            $decoded = json_decode((string)$row['actividad'], true);
            $act = is_array($decoded) ? $decoded : [(string)$row['actividad']];
        }
        $requestsList[] = [
            'id' => $row['codigo'],
            'name' => $row['nombre'],
            'email' => $row['correo'],
            'phone' => $row['telefono'],
            'roomId' => (string)$row['habitacion_numero'],
            'status' => $row['estado'],
            'date' => $row['fecha_solicitud'],
            'entry' => $row['entrada_prevista'],
            'stay' => $row['estancia'],
            'nextStep' => $row['proximo_paso'],
            'about' => $row['consulta'],
            'visitDate' => $row['fecha_visita'] ?? '',
            'adminReply' => $row['respuesta_admin'] ?? '',
            'attended' => !empty($row['atendida']),
            'activity' => $act,
        ];
    }

    $observations = [];
    foreach ($pdo->query("SELECT * FROM `observacion` ORDER BY `id_observacion` DESC") as $row) {
        $rid = $row['habitacion_numero'];
        $tid = $row['codigo_inquilino'] !== null ? (int)$row['codigo_inquilino'] : null;
        $observations[] = [
            'id' => (int)$row['id_observacion'],
            'roomId' => $rid,
            'roomName' => $rid ? ($roomsById[(string)$rid]['name'] ?? null) : null,
            'tenantId' => $tid,
            'tenantName' => $tid ? ($tenantsById[$tid]['nombres'] ?? null) : null,
            'date' => (string)$row['fecha'],
            'fecha' => (string)$row['fecha'],
            'description' => $row['descripcion'],
            'descripcion' => $row['descripcion'],
            'leido' => !empty($row['leido']),
        ];
    }

    $incidents = [];
    foreach ($pdo->query("SELECT * FROM `falta_incumplimiento` ORDER BY `id_falta` DESC") as $row) {
        $tid = (int)$row['codigo_inquilino'];
        $tn = $tenantsById[$tid] ?? [];
        $incidents[] = [
            'id' => (int)$row['id_falta'],
            'tenantId' => $tid,
            'tenantName' => $tn['nombres'] ?? 'Vidman Roque',
            'tenantDni' => $tn['dni'] ?? '',
            'date' => (string)$row['fecha'],
            'fecha' => (string)$row['fecha'],
            'type' => $row['tipo_falta'],
            'tipoFalta' => $row['tipo_falta'],
            'description' => $row['descripcion'],
            'descripcion' => $row['descripcion'],
            'leido' => !empty($row['leido']),
        ];
    }

    $reports = [];
    foreach ($pdo->query("SELECT * FROM `reporte` ORDER BY `id_reporte` DESC") as $row) {
        $reports[] = [
            'id' => (int)$row['id_reporte'],
            'userId' => $row['id_usuario'],
            'type' => $row['tipo'],
            'tipo' => $row['tipo'],
            'start' => (string)$row['fecha_inicio'],
            'fechaInicio' => (string)$row['fecha_inicio'],
            'end' => (string)$row['fecha_fin'],
            'fechaFin' => (string)$row['fecha_fin'],
            'format' => $row['formato'],
            'formato' => $row['formato'],
            'generatedAt' => (string)$row['fecha_generacion'],
            'fechaGeneracion' => (string)$row['fecha_generacion'],
        ];
    }

    $cfg = $pdo->query("SELECT * FROM `configuracion` WHERE `id` = 1")->fetch() ?: [];
    $ownerRow = $owners[0] ?? [];
    $settings = [
        'name' => $cfg['nombre'] ?? 'AlkiLix',
        'owner' => $ownerRow['name'] ?? ($cfg['propietario'] ?? 'Vidman Roque'),
        'dni' => $ownerRow['dni'] ?? '73623200',
        'address' => $cfg['direccion'] ?? 'Av. Floral · Av. Sesquicentenario · Puno',
        'phone' => $ownerRow['phone'] ?? ($cfg['telefono'] ?? '999000000'),
        'email' => $ownerRow['email'] ?? ($cfg['correo'] ?? 'vidman.roque@alkilix.com'),
        'tiktokUrl' => !empty($cfg['tiktok_url']) ? $cfg['tiktok_url'] : 'https://www.tiktok.com/',
        'facebookUrl' => !empty($cfg['facebook_url']) ? $cfg['facebook_url'] : 'https://www.facebook.com/',
        'gmailUser' => $cfg['gmail_user'] ?? '',
        'gmailConfigured' => !empty($cfg['gmail_user']) && !empty($cfg['gmail_app_password']),
    ];

    return [
        'version' => 4,
        'owners' => $owners,
        'users' => $users,
        'rooms' => $rooms,
        'tenants' => $tenants,
        'rentals' => $rentals,
        'periods' => $periods,
        'payments' => $payments,
        'receipts' => $receipts,
        'requests' => $requestsList,
        'observations' => $observations,
        'incidents' => $incidents,
        'reports' => $reports,
        'settings' => $settings,
    ];
}

function make_initials(string $fullName, string $fallback = 'VR'): string {
    $parts = preg_split('/\s+/', trim($fullName)) ?: [];
    $ini = '';
    foreach (array_slice($parts, 0, 2) as $p) {
        if ($p !== '') {
            $ini .= mb_strtoupper(mb_substr($p, 0, 1, 'UTF-8'), 'UTF-8');
        }
    }
    return $ini !== '' ? $ini : $fallback;
}

function to_bool_int($val, bool $default = true): int {
    if ($val === null) return $default ? 1 : 0;
    if (is_bool($val)) return $val ? 1 : 0;
    $s = strtolower(trim((string)$val));
    return in_array($s, ['0', 'false', 'no', 'off', ''], true) ? 0 : 1;
}

function send_email_message(PDO $pdo, string $toEmail, string $subject, string $bodyText): array {
    $toEmail = trim($toEmail);
    if ($toEmail === '' || strpos($toEmail, '@') === false) {
        return [false, 'Correo de destino no válido.'];
    }
    $cfg = $pdo->query("SELECT `gmail_user`, `gmail_app_password`, `correo` FROM `configuracion` WHERE `id` = 1")->fetch() ?: [];
    $gmailUser = trim((string)($cfg['gmail_user'] ?? ''));
    $gmailPass = str_replace(' ', '', trim((string)($cfg['gmail_app_password'] ?? '')));

    if ($gmailUser !== '' && $gmailPass !== '') {
        $errNo = 0;
        $errStr = '';
        $fp = @stream_socket_client('ssl://smtp.gmail.com:465', $errNo, $errStr, 12);
        if ($fp) {
            stream_set_timeout($fp, 12);
            $readResp = function() use ($fp): string {
                $out = '';
                while ($line = fgets($fp, 515)) {
                    $out .= $line;
                    if (isset($line[3]) && $line[3] === ' ') break;
                }
                return $out;
            };
            $sendCmd = function(string $cmd) use ($fp, $readResp): string {
                fwrite($fp, $cmd . "\r\n");
                return $readResp();
            };
            $readResp();
            $sendCmd('EHLO createxpro.net.pe');
            $sendCmd('AUTH LOGIN');
            $sendCmd(base64_encode($gmailUser));
            $authResp = $sendCmd(base64_encode($gmailPass));
            if (strpos($authResp, '235') === 0) {
                $sendCmd("MAIL FROM:<{$gmailUser}>");
                $sendCmd("RCPT TO:<{$toEmail}>");
                $sendCmd('DATA');
                $headers = [
                    "From: AlkiLix <{$gmailUser}>",
                    "To: <{$toEmail}>",
                    'Subject: =?UTF-8?B?' . base64_encode($subject) . '?=',
                    'MIME-Version: 1.0',
                    'Content-Type: text/plain; charset=UTF-8',
                    'Content-Transfer-Encoding: base64',
                ];
                $payload = implode("\r\n", $headers) . "\r\n\r\n" . chunk_split(base64_encode($bodyText)) . "\r\n.";
                $dataResp = $sendCmd($payload);
                $sendCmd('QUIT');
                fclose($fp);
                if (strpos($dataResp, '250') === 0) {
                    return [true, "Correo enviado correctamente desde {$gmailUser} a {$toEmail}."];
                }
            } else {
                fclose($fp);
            }
        }
    }

    // Respaldo mediante correo nativo del servidor cPanel (grup09@createxpro.net.pe)
    $fromAddr = 'grup09@createxpro.net.pe';
    $replyTo = $gmailUser ?: ($cfg['correo'] ?? $fromAddr);
    $headers = "From: AlkiLix <{$fromAddr}>\r\n"
             . "Reply-To: {$replyTo}\r\n"
             . "MIME-Version: 1.0\r\n"
             . "Content-Type: text/plain; charset=UTF-8\r\n";
    $encodedSubj = '=?UTF-8?B?' . base64_encode($subject) . '?=';
    if (@mail($toEmail, $encodedSubj, $bodyText, $headers)) {
        return [true, "Correo enviado desde el servidor AlkiLix a {$toEmail}."];
    }

    if ($gmailUser === '' || $gmailPass === '') {
        return [false, 'NEEDS_CONFIG'];
    }
    return [false, 'No se pudo enviar el correo desde el servidor.'];
}

set_exception_handler(function (Throwable $ex): void {
    respond(['ok' => false, 'error' => 'Error interno del servidor: ' . $ex->getMessage()], 500);
});

// ==================== ENRUTADOR PRINCIPAL ====================
$pdo = get_pdo();
init_db($pdo, false);

$rawInput = file_get_contents('php://input');
$body = [];
if ($rawInput !== false && $rawInput !== '') {
    $decoded = json_decode($rawInput, true);
    if (is_array($decoded)) {
        $body = $decoded;
    }
}

$method = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
if (!empty($_SERVER['HTTP_X_HTTP_METHOD_OVERRIDE'])) {
    $method = strtoupper((string)$_SERVER['HTTP_X_HTTP_METHOD_OVERRIDE']);
} elseif (!empty($_GET['_method'])) {
    $method = strtoupper((string)$_GET['_method']);
} elseif (!empty($body['_method'])) {
    $method = strtoupper((string)$body['_method']);
}

$route = '';
if (isset($_GET['_route'])) {
    $route = trim((string)$_GET['_route'], '/');
} else {
    $uriPath = parse_url($_SERVER['REQUEST_URI'] ?? '', PHP_URL_PATH) ?: '';
    if (($pos = strpos($uriPath, '/api/')) !== false) {
        $route = trim(substr($uriPath, $pos + 5), '/');
    }
}

// 1. GET /api/state
if ($route === 'state' && $method === 'GET') {
    respond(fetch_full_state($pdo));
}

// 2. POST /api/login
if ($route === 'login' && $method === 'POST') {
    $email = strtolower(trim((string)($body['email'] ?? '')));
    $password = trim((string)($body['password'] ?? ''));
    $userRow = null;
    if ($email !== '') {
        $st = $pdo->prepare("SELECT * FROM `usuario` WHERE LOWER(`correo`) = ? OR LOWER(`nombre_usuario`) = ? OR LOWER(`nombre_completo`) = ? LIMIT 1");
        $st->execute([$email, $email, $email]);
        $userRow = $st->fetch() ?: null;
    }
    if (!$userRow && $password !== '') {
        $st = $pdo->prepare("SELECT u.* FROM `usuario` u INNER JOIN `inquilino` i ON LOWER(i.`correo`) = LOWER(u.`correo`) WHERE i.`dni` = ? LIMIT 1");
        $st->execute([$password]);
        $userRow = $st->fetch() ?: null;
    }
    if (!$userRow) {
        respond(['ok' => false, 'error' => 'Correo o usuario no registrado en AlkiLix.'], 404);
    }
    $storedPass = trim((string)($userRow['contrasena'] ?? ''));
    if ($storedPass !== '' && $storedPass !== 'libre' && $password !== $storedPass) {
        respond(['ok' => false, 'error' => 'Contraseña incorrecta. Verifica tus credenciales.'], 401);
    }
    if (strtolower((string)($userRow['estado'] ?? 'Activo')) !== 'activo') {
        respond(['ok' => false, 'error' => 'Tu acceso está inactivo. Contacta al Superadmin.'], 403);
    }
    $role = $userRow['rol'];
    if ($userRow['id_usuario'] === 'u-vidman-admin' && $role === 'admin') {
        $role = 'superadmin';
    }
    respond([
        'ok' => true,
        'id' => $userRow['id_usuario'],
        'name' => $userRow['nombre_completo'],
        'initials' => $userRow['iniciales'],
        'email' => $userRow['correo'],
        'phone' => $userRow['telefono'],
        'role' => $role,
        'status' => $userRow['estado'],
        'roomId' => $userRow['habitacion_id'],
    ]);
}

// 3. PATCH /api/users/<id>/role
if (preg_match('#^users/([^/]+)/role$#', $route, $m) && $method === 'PATCH') {
    $uid = urldecode($m[1]);
    $newRole = strtolower(trim((string)($body['role'] ?? 'client')));
    if (!in_array($newRole, ['admin', 'client'], true)) {
        respond(['ok' => false, 'error' => 'Rol no válido (usa admin o client).'], 400);
    }
    if ($uid === 'u-vidman-admin') {
        respond(['ok' => false, 'error' => 'No se puede cambiar el rol del Superadmin principal.'], 400);
    }
    $pdo->prepare("UPDATE `usuario` SET `rol` = ? WHERE `id_usuario` = ?")->execute([$newRole, $uid]);
    respond(['ok' => true, 'state' => fetch_full_state($pdo)]);
}

// 4. PATCH /api/users/<id>/status
if (preg_match('#^users/([^/]+)/status$#', $route, $m) && $method === 'PATCH') {
    $uid = urldecode($m[1]);
    $newStatus = trim((string)($body['status'] ?? 'Activo'));
    if (!in_array($newStatus, ['Activo', 'Inactivo'], true)) {
        respond(['ok' => false, 'error' => 'Estado no válido.'], 400);
    }
    if ($uid === 'u-vidman-admin') {
        respond(['ok' => false, 'error' => 'No se puede desactivar al Superadmin principal.'], 400);
    }
    $pdo->prepare("UPDATE `usuario` SET `estado` = ? WHERE `id_usuario` = ?")->execute([$newStatus, $uid]);
    respond(['ok' => true, 'state' => fetch_full_state($pdo)]);
}

// 5. DELETE /api/users/<id>
if (preg_match('#^users/([^/]+)$#', $route, $m) && $method === 'DELETE') {
    $uid = urldecode($m[1]);
    if ($uid === 'u-vidman-admin') {
        respond(['ok' => false, 'error' => 'No se puede eliminar al Superadmin principal.'], 400);
    }
    $st = $pdo->prepare("SELECT `correo`, `rol` FROM `usuario` WHERE `id_usuario` = ?");
    $st->execute([$uid]);
    $row = $st->fetch();
    if ($row && in_array($row['rol'], ['admin', 'superadmin'], true)) {
        respond(['ok' => false, 'error' => 'No se puede eliminar una cuenta con rol Administrador.'], 400);
    }
    if ($row && !empty($row['correo'])) {
        $stT = $pdo->prepare("SELECT `codigo_inquilino`, `habitacion_numero` FROM `inquilino` WHERE `correo` = ?");
        $stT->execute([$row['correo']]);
        foreach ($stT->fetchAll() as $tr) {
            $tid = (int)$tr['codigo_inquilino'];
            $pdo->prepare("DELETE FROM `comprobante_pago` WHERE `id_pago` IN (SELECT `id_pago` FROM `pago` WHERE `codigo_inquilino` = ?)")->execute([$tid]);
            $pdo->prepare("DELETE FROM `pago` WHERE `codigo_inquilino` = ?")->execute([$tid]);
            $pdo->prepare("DELETE FROM `periodo_pago` WHERE `id_alquiler` IN (SELECT `id_alquiler` FROM `alquiler` WHERE `codigo_inquilino` = ?)")->execute([$tid]);
            $pdo->prepare("DELETE FROM `alquiler` WHERE `codigo_inquilino` = ?")->execute([$tid]);
            $pdo->prepare("DELETE FROM `observacion` WHERE `codigo_inquilino` = ?")->execute([$tid]);
            $pdo->prepare("DELETE FROM `falta_incumplimiento` WHERE `codigo_inquilino` = ?")->execute([$tid]);
            if (!empty($tr['habitacion_numero'])) {
                $pdo->prepare("UPDATE `habitacion` SET `estado` = 'Disponible', `entrada` = 'Inmediata' WHERE `numero` = ?")->execute([$tr['habitacion_numero']]);
            }
        }
        $pdo->prepare("DELETE FROM `inquilino` WHERE `correo` = ?")->execute([$row['correo']]);
    }
    $pdo->prepare("DELETE FROM `pago` WHERE `id_usuario` = ?")->execute([$uid]);
    $pdo->prepare("DELETE FROM `reporte` WHERE `id_usuario` = ?")->execute([$uid]);
    $pdo->prepare("DELETE FROM `usuario` WHERE `id_usuario` = ? AND `rol` NOT IN ('admin', 'superadmin')")->execute([$uid]);
    respond(['deleted' => $uid, 'state' => fetch_full_state($pdo)]);
}

// 6. POST /api/register
if ($route === 'register' && $method === 'POST') {
    $first = trim((string)($body['name'] ?? ''));
    $last = trim((string)($body['lastname'] ?? ''));
    $fullName = trim("{$first} {$last}") ?: 'Cliente AlkiLix';
    $email = strtolower(trim((string)($body['email'] ?? ''))) ?: ('usuario' . time() . '@alkilix.com');
    $phone = trim((string)($body['phone'] ?? '999000000'));
    $dni = trim((string)($body['dni'] ?? '')) ?: sprintf('%08d', time() % 100000000);
    $password = (string)($body['password'] ?? 'libre');
    $initials = make_initials($fullName, 'CL');
    $userId = 'u-' . time();

    $st = $pdo->prepare("SELECT `id_usuario` FROM `usuario` WHERE LOWER(`correo`) = ? LIMIT 1");
    $st->execute([$email]);
    $ex = $st->fetch();
    if ($ex) {
        $userId = $ex['id_usuario'];
    } else {
        $uname = explode('@', $email)[0] ?: $userId;
        $pdo->prepare("INSERT INTO `usuario` (`id_usuario`, `nombre_usuario`, `nombre_completo`, `iniciales`, `correo`, `telefono`, `contrasena`, `rol`, `estado`, `habitacion_id`) VALUES (?, ?, ?, ?, ?, ?, ?, 'client', 'Activo', NULL)")
            ->execute([$userId, $uname, $fullName, $initials, $email, $phone, $password]);
        $stI = $pdo->prepare("SELECT `codigo_inquilino` FROM `inquilino` WHERE `dni` = ? OR LOWER(`correo`) = ? LIMIT 1");
        $stI->execute([$dni, $email]);
        if (!$stI->fetch()) {
            $pdo->prepare("INSERT INTO `inquilino` (`nombres`, `dni`, `telefono`, `correo`, `habitacion_numero`) VALUES (?, ?, ?, ?, NULL)")
                ->execute([$fullName, $dni, $phone, $email]);
        }
    }
    respond(['userId' => $userId, 'state' => fetch_full_state($pdo)]);
}

// 6b. POST /api/auth/forgot-password
if ($route === 'auth/forgot-password' && $method === 'POST') {
    $email = strtolower(trim((string)($body['email'] ?? '')));
    if ($email === '' || strpos($email, '@') === false) {
        respond(['ok' => false, 'error' => 'Ingresa un correo electrónico válido.'], 400);
    }
    $st = $pdo->prepare("SELECT * FROM `usuario` WHERE LOWER(`correo`) = ? LIMIT 1");
    $st->execute([$email]);
    $u = $st->fetch();
    if (!$u) {
        respond(['ok' => false, 'error' => 'No encontramos ninguna cuenta registrada con ese correo electrónico.'], 404);
    }
    $code = (string)random_int(100000, 999999);
    $expires = date('Y-m-d H:i:s', time() + 900);
    $pdo->prepare("UPDATE `usuario` SET `codigo_recuperacion` = ?, `recuperacion_expira` = ? WHERE `id_usuario` = ?")
        ->execute([$code, $expires, $u['id_usuario']]);

    $subject = 'AlkiLix · Código de recuperación de contraseña';
    $msg = "Hola {$u['nombre_completo']},\n\n"
         . "Recibimos una solicitud para restablecer tu contraseña en AlkiLix.\n"
         . "Tu código de verificación de 6 dígitos es:\n\n"
         . "    {$code}\n\n"
         . "Este código es válido durante 15 minutos.\n\n"
         . "Si no solicitaste este cambio, puedes ignorar este mensaje.\n\n"
         . "Saludos,\nAlkiLix";
    [$sent, $detail] = send_email_message($pdo, $u['correo'], $subject, $msg);
    if ($sent) {
        respond([
            'ok' => true,
            'sentByEmail' => true,
            'message' => "Enviamos un código de 6 dígitos a {$u['correo']}. Revisa tu bandeja de entrada o carpeta de spam.",
        ]);
    }
    respond([
        'ok' => false,
        'needsIdentityFallback' => true,
        'error' => 'No se pudo enviar el correo en este momento. Usa la pestaña «Verificar con DNI o Teléfono» para restablecer tu contraseña de inmediato.',
    ], 200);
}

// 6c. POST /api/auth/reset-password
if ($route === 'auth/reset-password' && $method === 'POST') {
    $email = strtolower(trim((string)($body['email'] ?? '')));
    $mode = strtolower(trim((string)($body['mode'] ?? 'identity')));
    $code = trim((string)($body['code'] ?? ''));
    $verification = preg_replace('/\D+/', '', (string)($body['verification'] ?? '')) ?? '';
    $newPassword = trim((string)($body['newPassword'] ?? ''));
    $confirmPassword = trim((string)($body['confirmPassword'] ?? $newPassword));

    if ($email === '' || strpos($email, '@') === false) {
        respond(['ok' => false, 'error' => 'Ingresa tu correo electrónico registrado.'], 400);
    }
    if (strlen($newPassword) < 4) {
        respond(['ok' => false, 'error' => 'La nueva contraseña debe tener al menos 4 caracteres.'], 400);
    }
    if ($newPassword !== $confirmPassword) {
        respond(['ok' => false, 'error' => 'Las contraseñas ingresadas no coinciden.'], 400);
    }

    $st = $pdo->prepare("SELECT * FROM `usuario` WHERE LOWER(`correo`) = ? LIMIT 1");
    $st->execute([$email]);
    $u = $st->fetch();
    if (!$u) {
        respond(['ok' => false, 'error' => 'No existe una cuenta registrada con ese correo electrónico.'], 404);
    }

    if ($mode === 'code') {
        $savedCode = trim((string)($u['codigo_recuperacion'] ?? ''));
        $expRaw = trim((string)($u['recuperacion_expira'] ?? ''));
        $nowStr = date('Y-m-d H:i:s');
        if ($savedCode === '' || $code === '' || $code !== $savedCode) {
            respond(['ok' => false, 'error' => 'El código de verificación es incorrecto.'], 400);
        }
        if ($expRaw !== '' && $expRaw < $nowStr) {
            respond(['ok' => false, 'error' => 'El código ha expirado. Solicita uno nuevo o verifica con tu DNI/Teléfono.'], 400);
        }
    } else {
        if (strlen($verification) < 6) {
            respond(['ok' => false, 'error' => 'Ingresa tu DNI (8 dígitos) o tu número de teléfono registrado.'], 400);
        }
        $candidates = [];
        $addCandidate = function(?string $raw) use (&$candidates): void {
            $d = preg_replace('/\D+/', '', (string)$raw) ?? '';
            if ($d !== '') {
                $candidates[$d] = true;
                if (strlen($d) >= 9) {
                    $candidates[substr($d, -9)] = true;
                }
            }
        };
        $addCandidate($u['telefono'] ?? '');

        $stI = $pdo->prepare("SELECT `dni`, `telefono` FROM `inquilino` WHERE LOWER(`correo`) = ?");
        $stI->execute([$email]);
        foreach ($stI->fetchAll() as $inq) {
            $addCandidate($inq['dni'] ?? '');
            $addCandidate($inq['telefono'] ?? '');
        }

        if ($u['id_usuario'] === 'u-vidman-admin' || in_array($u['rol'], ['admin', 'superadmin'], true)) {
            foreach ($pdo->query("SELECT `dni`, `telefono` FROM `propietario`") as $pr) {
                $addCandidate($pr['dni'] ?? '');
                $addCandidate($pr['telefono'] ?? '');
            }
        }

        $verTail9 = strlen($verification) >= 9 ? substr($verification, -9) : $verification;
        if (!isset($candidates[$verification]) && !isset($candidates[$verTail9])) {
            respond(['ok' => false, 'error' => 'El DNI o teléfono ingresado no coincide con los datos registrados en tu cuenta.'], 401);
        }
    }

    $pdo->prepare("UPDATE `usuario` SET `contrasena` = ?, `codigo_recuperacion` = NULL, `recuperacion_expira` = NULL WHERE `id_usuario` = ?")
        ->execute([$newPassword, $u['id_usuario']]);

    respond([
        'ok' => true,
        'email' => $u['correo'],
        'message' => '¡Contraseña restablecida con éxito! Ya puedes iniciar sesión con tu nueva contraseña.',
        'state' => fetch_full_state($pdo),
    ]);
}

// 7. POST /api/owners | PUT /api/settings
if (($route === 'owners' && $method === 'POST') || ($route === 'settings' && $method === 'PUT')) {
    $name = trim((string)($body['nombres'] ?? $body['owner'] ?? $body['name'] ?? 'Vidman Roque'));
    $dni = trim((string)($body['dni'] ?? '73623200'));
    $phone = trim((string)($body['telefono'] ?? $body['phone'] ?? '999000000'));
    $email = trim((string)($body['correo'] ?? $body['email'] ?? 'vidman.roque@alkilix.com'));
    $resName = trim((string)($body['name'] ?? 'AlkiLix'));
    $address = trim((string)($body['address'] ?? 'Av. Floral · Av. Sesquicentenario · Puno'));

    $row = $pdo->query("SELECT `codigo_propietario` FROM `propietario` LIMIT 1")->fetch();
    if ($row) {
        $pdo->prepare("UPDATE `propietario` SET `nombres` = ?, `dni` = ?, `telefono` = ?, `correo` = ? WHERE `codigo_propietario` = ?")
            ->execute([$name, $dni, $phone, $email, $row['codigo_propietario']]);
    } else {
        $pdo->prepare("INSERT INTO `propietario` (`nombres`, `dni`, `telefono`, `correo`) VALUES (?, ?, ?, ?)")
            ->execute([$name, $dni, $phone, $email]);
    }
    $pdo->prepare("UPDATE `configuracion` SET `nombre` = ?, `propietario` = ?, `direccion` = ?, `telefono` = ?, `correo` = ? WHERE `id` = 1")
        ->execute([$resName, $name, $address, $phone, $email]);
    if (array_key_exists('tiktokUrl', $body)) {
        $pdo->prepare("UPDATE `configuracion` SET `tiktok_url` = ? WHERE `id` = 1")->execute([trim((string)$body['tiktokUrl']) ?: 'https://www.tiktok.com/']);
    }
    if (array_key_exists('facebookUrl', $body)) {
        $pdo->prepare("UPDATE `configuracion` SET `facebook_url` = ? WHERE `id` = 1")->execute([trim((string)$body['facebookUrl']) ?: 'https://www.facebook.com/']);
    }
    respond(['ok' => true, 'state' => fetch_full_state($pdo)]);
}

// 8. POST /api/rooms/upload-image
if ($route === 'rooms/upload-image' && $method === 'POST') {
    if (empty($_FILES['image']) || empty($_FILES['image']['tmp_name'])) {
        respond(['ok' => false, 'error' => 'No se seleccionó ninguna imagen.'], 400);
    }
    $origName = (string)($_FILES['image']['name'] ?? '');
    $ext = strtolower(pathinfo($origName, PATHINFO_EXTENSION));
    if (!in_array($ext, ['jpg', 'jpeg', 'png', 'webp', 'gif'], true)) {
        respond(['ok' => false, 'error' => 'Formato no permitido. Usa JPG, PNG o WEBP.'], 400);
    }
    $uploadDir = __DIR__ . '/assets/uploads';
    if (!is_dir($uploadDir)) {
        @mkdir($uploadDir, 0755, true);
    }
    $safeName = sprintf('room-%d-%d.%s', (int)(microtime(true) * 1000), random_int(100, 999), $ext);
    $dest = $uploadDir . '/' . $safeName;
    if (!move_uploaded_file($_FILES['image']['tmp_name'], $dest)) {
        respond(['ok' => false, 'error' => 'No se pudo guardar la imagen en el servidor.'], 500);
    }
    respond(['ok' => true, 'image' => 'uploads/' . $safeName]);
}

// 9. POST /api/rooms
if ($route === 'rooms' && $method === 'POST') {
    $roomId = trim((string)($body['id'] ?? ''));
    $name = trim((string)($body['name'] ?? "Habitación {$roomId}")) ?: "Habitación {$roomId}";
    $hood = trim((string)($body['neighborhood'] ?? 'Av. Floral')) ?: 'Av. Floral';
    $price = (float)($body['price'] ?? 200);
    if ($price < 200) {
        respond(['ok' => false, 'error' => 'El precio mensual de la habitación debe ser desde S/ 200.'], 400);
    }
    $size = (int)($body['size'] ?? 16) ?: 16;
    $capacity = (int)($body['capacity'] ?? 1);
    if ($capacity < 1) {
        respond(['ok' => false, 'error' => 'La capacidad de la habitación debe ser de al menos 1 persona.'], 400);
    }
    $furnished = trim((string)($body['furnished'] ?? 'Amoblada')) ?: 'Amoblada';
    $bathroom = trim((string)($body['bathroom'] ?? 'Baño privado')) ?: 'Baño privado';
    $defBed = $furnished === 'Sin amoblar' ? 'Sin cama' : ($capacity >= 2 ? 'Cama doble' : 'Cama plaza y media');
    $bed = trim((string)($body['bed'] ?? $defBed)) ?: $defBed;
    $orientation = trim((string)($body['orientation'] ?? 'Exterior')) ?: 'Exterior';
    $wifi = to_bool_int($body['wifi'] ?? null, true);
    $hotWater = to_bool_int($body['hotWater'] ?? null, true);
    $utilities = to_bool_int($body['utilitiesIncluded'] ?? null, true);
    $desk = to_bool_int($body['desk'] ?? null, $furnished !== 'Sin amoblar');
    $closet = to_bool_int($body['closet'] ?? null, $furnished !== 'Sin amoblar');
    $kitchen = to_bool_int($body['kitchen'] ?? null, true);
    $laundry = to_bool_int($body['laundry'] ?? null, true);
    $privEntry = to_bool_int($body['privateEntry'] ?? null, false);

    $status = trim((string)($body['status'] ?? 'Disponible')) ?: 'Disponible';
    $entry = trim((string)($body['entry'] ?? 'Inmediata')) ?: 'Inmediata';
    $image = trim((string)($body['image'] ?? 'room-5')) ?: 'room-5';
    $image2 = trim((string)($body['image2'] ?? 'detail')) ?: 'detail';
    $image3 = trim((string)($body['image3'] ?? 'detail-side')) ?: 'detail-side';
    $metro = trim((string)($body['metro'] ?? '')) ?: "Cerca a la UNA Puno · {$hood}";

    $capWord = $capacity === 1 ? 'persona' : 'personas';
    $autoDesc1 = sprintf('Habitación %s (%s, %s) en %s, con capacidad para hasta %d %s.', mb_strtolower($orientation, 'UTF-8'), mb_strtolower($furnished, 'UTF-8'), mb_strtolower($bathroom, 'UTF-8'), $hood, $capacity, $capWord);
    $desc1 = trim((string)($body['description1'] ?? '')) ?: $autoDesc1;
    $extras = [];
    if ($wifi) $extras[] = 'Wi-Fi de alta velocidad';
    if ($hotWater) $extras[] = 'agua caliente 24 h';
    if ($kitchen) $extras[] = 'acceso a cocina';
    if ($laundry) $extras[] = 'lavandería';
    if ($privEntry) $extras[] = 'entrada independiente';
    $desc2 = $extras ? ('Incluye ' . implode(', ', $extras) . '.') : 'Ubicada en zona tranquila y segura de Puno, ideal para estudiar o trabajar.';
    $headline = "{$name} · {$furnished} con " . mb_strtolower($bathroom, 'UTF-8');

    $st = $pdo->prepare("SELECT `numero` FROM `habitacion` WHERE `numero` = ?");
    $st->execute([$roomId]);
    if ($st->fetch()) {
        $pdo->prepare("UPDATE `habitacion` SET `nombre`=?, `titular`=?, `ubicacion`=?, `precio_mensual`=?, `superficie`=?, `capacidad_personas`=?, `mobiliario`=?, `tipo_bano`=?, `cama`=?, `orientacion`=?, `wifi`=?, `agua_caliente`=?, `servicios_incluidos`=?, `escritorio`=?, `armario`=?, `cocina`=?, `lavanderia`=?, `entrada_independiente`=?, `estado`=?, `entrada`=?, `entrada_completa`=?, `imagen`=?, `imagen_2`=?, `imagen_3`=?, `metro`=?, `descripcion1`=?, `descripcion2`=? WHERE `numero`=?")
            ->execute([$name, $headline, $hood, $price, $size, $capacity, $furnished, $bathroom, $bed, $orientation, $wifi, $hotWater, $utilities, $desk, $closet, $kitchen, $laundry, $privEntry, $status, $entry, $entry, $image, $image2, $image3, $metro, $desc1, $desc2, $roomId]);
    } else {
        $pdo->prepare("INSERT INTO `habitacion` (`numero`,`nombre`,`titular`,`ubicacion`,`ciudad`,`direccion`,`precio_mensual`,`superficie`,`capacidad_personas`,`mobiliario`,`tipo_bano`,`cama`,`orientacion`,`wifi`,`agua_caliente`,`servicios_incluidos`,`escritorio`,`armario`,`cocina`,`lavanderia`,`entrada_independiente`,`estado`,`entrada`,`entrada_completa`,`imagen`,`imagen_2`,`imagen_3`,`guardada`,`metro`,`descripcion1`,`descripcion2`) VALUES (?,?,?,?,'Puno',?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,0,?,?,?)")
            ->execute([$roomId, $name, $headline, $hood, "Jr. Universitario, {$hood} · Puno · Habitación {$roomId}", $price, $size, $capacity, $furnished, $bathroom, $bed, $orientation, $wifi, $hotWater, $utilities, $desk, $closet, $kitchen, $laundry, $privEntry, $status, $entry, $entry, $image, $image2, $image3, $metro, $desc1, $desc2]);
    }
    respond(['ok' => true, 'roomId' => $roomId, 'state' => fetch_full_state($pdo)]);
}

// 10. PATCH /api/rooms/<id>/status
if (preg_match('#^rooms/([^/]+)/status$#', $route, $m) && $method === 'PATCH') {
    $rid = urldecode($m[1]);
    $status = (string)($body['status'] ?? 'Disponible');
    $entryMap = [
        'Disponible' => 'Inmediata',
        'Reservada' => 'Reserva activa',
        'Ocupada' => 'Alquiler vigente',
        'En mantenimiento' => 'Revisión programada',
    ];
    $entry = $entryMap[$status] ?? 'Disponible';
    $pdo->prepare("UPDATE `habitacion` SET `estado` = ?, `entrada` = ? WHERE `numero` = ?")->execute([$status, $entry, $rid]);
    respond(['state' => fetch_full_state($pdo)]);
}

// 11. POST /api/rooms/<id>/toggle-saved
if (preg_match('#^rooms/([^/]+)/toggle-saved$#', $route, $m) && $method === 'POST') {
    $rid = urldecode($m[1]);
    $pdo->prepare("UPDATE `habitacion` SET `guardada` = NOT `guardada` WHERE `numero` = ?")->execute([$rid]);
    $st = $pdo->prepare("SELECT `guardada` FROM `habitacion` WHERE `numero` = ?");
    $st->execute([$rid]);
    $row = $st->fetch();
    respond(['saved' => !empty($row['guardada']), 'state' => fetch_full_state($pdo)]);
}

// 12. POST /api/tenants
if ($route === 'tenants' && $method === 'POST') {
    $name = trim((string)($body['nombres'] ?? $body['name'] ?? ''));
    $dni = trim((string)($body['dni'] ?? ''));
    $phone = trim((string)($body['telefono'] ?? $body['phone'] ?? ''));
    $email = strtolower(trim((string)($body['correo'] ?? $body['email'] ?? '')));
    $roomId = !empty($body['roomId']) ? (string)$body['roomId'] : null;

    if ($name === '' || !preg_match('/^\d{8}$/', $dni)) {
        respond(['ok' => false, 'error' => 'Ingrese nombres completos y un DNI válido de 8 dígitos.'], 400);
    }
    $st = $pdo->prepare("SELECT `codigo_inquilino` FROM `inquilino` WHERE `dni` = ? LIMIT 1");
    $st->execute([$dni]);
    if ($st->fetch()) {
        respond(['ok' => false, 'error' => 'El inquilino con ese DNI ya se encuentra registrado.'], 400);
    }
    $pdo->prepare("INSERT INTO `inquilino` (`nombres`, `dni`, `telefono`, `correo`, `habitacion_numero`) VALUES (?, ?, ?, ?, ?)")
        ->execute([$name, $dni, $phone, $email, $roomId]);
    $tenantId = (int)$pdo->lastInsertId();
    if ($roomId) {
        $pdo->prepare("UPDATE `habitacion` SET `estado` = 'Ocupada', `entrada` = 'Alquiler vigente' WHERE `numero` = ?")->execute([$roomId]);
    }
    $initials = make_initials($name, 'IN');
    $uid = "u-inq-{$tenantId}";
    $uname = strpos($email, '@') !== false ? explode('@', $email)[0] : $dni;
    $pdo->prepare("INSERT IGNORE INTO `usuario` (`id_usuario`, `nombre_usuario`, `nombre_completo`, `iniciales`, `correo`, `telefono`, `contrasena`, `rol`, `estado`, `habitacion_id`) VALUES (?, ?, ?, ?, ?, ?, ?, 'client', 'Activo', ?)")
        ->execute([$uid, $uname, $name, $initials, $email, $phone, $dni ?: 'libre', $roomId]);
    respond(['ok' => true, 'tenantId' => $tenantId, 'state' => fetch_full_state($pdo)]);
}

// 13. DELETE /api/tenants/<id>
if (preg_match('#^tenants/(\d+)$#', $route, $m) && $method === 'DELETE') {
    $tid = (int)$m[1];
    $st = $pdo->prepare("SELECT `correo`, `habitacion_numero` FROM `inquilino` WHERE `codigo_inquilino` = ?");
    $st->execute([$tid]);
    $row = $st->fetch();
    $pdo->prepare("DELETE FROM `comprobante_pago` WHERE `id_pago` IN (SELECT `id_pago` FROM `pago` WHERE `codigo_inquilino` = ?)")->execute([$tid]);
    $pdo->prepare("DELETE FROM `pago` WHERE `codigo_inquilino` = ?")->execute([$tid]);
    $pdo->prepare("DELETE FROM `periodo_pago` WHERE `id_alquiler` IN (SELECT `id_alquiler` FROM `alquiler` WHERE `codigo_inquilino` = ?)")->execute([$tid]);
    $pdo->prepare("DELETE FROM `alquiler` WHERE `codigo_inquilino` = ?")->execute([$tid]);
    $pdo->prepare("DELETE FROM `observacion` WHERE `codigo_inquilino` = ?")->execute([$tid]);
    $pdo->prepare("DELETE FROM `falta_incumplimiento` WHERE `codigo_inquilino` = ?")->execute([$tid]);
    $pdo->prepare("DELETE FROM `inquilino` WHERE `codigo_inquilino` = ?")->execute([$tid]);
    if ($row && !empty($row['correo'])) {
        $pdo->prepare("DELETE FROM `usuario` WHERE `correo` = ? AND `rol` NOT IN ('admin', 'superadmin') AND `id_usuario` != 'u-vidman-admin'")->execute([$row['correo']]);
    }
    if ($row && !empty($row['habitacion_numero'])) {
        $pdo->prepare("UPDATE `habitacion` SET `estado` = 'Disponible', `entrada` = 'Inmediata' WHERE `numero` = ?")->execute([$row['habitacion_numero']]);
    }
    respond(['deleted' => $tid, 'state' => fetch_full_state($pdo)]);
}

// 14. POST /api/rentals
if ($route === 'rentals' && $method === 'POST') {
    $tenantId = (int)($body['tenantId'] ?? 1);
    $roomId = trim((string)($body['roomId'] ?? ''));
    $startStr = trim((string)($body['fechaInicio'] ?? $body['start'] ?? date('Y-m-d')));
    $endStr = trim((string)($body['fechaVencimiento'] ?? $body['end'] ?? '2027-02-28'));
    $amount = (float)($body['montoMensual'] ?? $body['amount'] ?? 200);
    $deposit = (float)($body['montoGarantia'] ?? $body['deposit'] ?? $amount);

    if ($roomId === '' || $endStr <= $startStr) {
        respond(['ok' => false, 'error' => 'Verifique la habitación seleccionada y que la fecha de vencimiento sea posterior al inicio.'], 400);
    }
    if ($amount < 200) {
        respond(['ok' => false, 'error' => 'La mensualidad del alquiler debe ser desde S/ 200.'], 400);
    }
    $st = $pdo->prepare("SELECT `estado` FROM `habitacion` WHERE `numero` = ? LIMIT 1");
    $st->execute([$roomId]);
    $rmRow = $st->fetch();
    if (!$rmRow || $rmRow['estado'] !== 'Disponible') {
        respond(['ok' => false, 'error' => 'La habitación seleccionada no está disponible para alquilar.'], 400);
    }
    $pdo->prepare("INSERT INTO `alquiler` (`codigo_propietario`, `codigo_inquilino`, `habitacion_numero`, `fecha_inicio`, `fecha_vencimiento`, `monto_mensual`, `monto_garantia`, `estado`) VALUES (1, ?, ?, ?, ?, ?, ?, 'Vigente')")
        ->execute([$tenantId, $roomId, $startStr, $endStr, $amount, $deposit]);
    $rentalId = (int)$pdo->lastInsertId();
    $pdo->prepare("UPDATE `habitacion` SET `estado` = 'Ocupada', `entrada` = ? WHERE `numero` = ?")->execute(["Fin: {$endStr}", $roomId]);
    $pdo->prepare("UPDATE `inquilino` SET `habitacion_numero` = ? WHERE `codigo_inquilino` = ?")->execute([$roomId, $tenantId]);
    $stT = $pdo->prepare("SELECT `correo` FROM `inquilino` WHERE `codigo_inquilino` = ?");
    $stT->execute([$tenantId]);
    $tRow = $stT->fetch();
    if ($tRow && !empty($tRow['correo'])) {
        $pdo->prepare("UPDATE `usuario` SET `habitacion_id` = ? WHERE `correo` = ?")->execute([$roomId, $tRow['correo']]);
    }
    generate_monthly_periods($pdo, $rentalId, $startStr, $endStr, $amount);
    respond(['ok' => true, 'rentalId' => $rentalId, 'state' => fetch_full_state($pdo)]);
}

// 15. POST /api/payments
if ($route === 'payments' && $method === 'POST') {
    $periodId = (int)($body['periodId'] ?? 0);
    $tenantId = (int)($body['tenantId'] ?? 1);
    $amount = (float)($body['montoPagado'] ?? $body['amount'] ?? 0);
    $payDate = trim((string)($body['fechaPago'] ?? $body['date'] ?? date('Y-m-d')));
    $payMethod = trim((string)($body['medioPago'] ?? $body['method'] ?? 'Yape'));
    $bank = trim((string)($body['bancoDeposito'] ?? $body['bank'] ?? ''));
    $operation = trim((string)($body['numeroOperacion'] ?? $body['operation'] ?? '')) ?: sprintf('OP-%05d', time() % 100000);
    $valStatus = trim((string)($body['estadoValidacion'] ?? 'Validado'));
    if (!in_array($valStatus, ['Validado', 'Pendiente de validación', 'Rechazado'], true)) {
        $valStatus = 'Validado';
    }
    $docType = trim((string)($body['tipoComprobante'] ?? $body['receiptType'] ?? 'Boleta'));
    $docNum = trim((string)($body['documentoTributario'] ?? $body['document'] ?? ''));
    $receiver = trim((string)($body['razonSocial'] ?? $body['receiver'] ?? ''));
    $userId = trim((string)($body['userId'] ?? 'u-vidman-admin'));

    if ($periodId <= 0) {
        respond(['ok' => false, 'error' => 'Seleccione un período de pago válido.'], 400);
    }
    if ($amount <= 0) {
        respond(['ok' => false, 'error' => 'El monto pagado en soles debe ser mayor a cero.'], 400);
    }
    $stP = $pdo->prepare("SELECT `estado` FROM `periodo_pago` WHERE `id_periodo` = ? LIMIT 1");
    $stP->execute([$periodId]);
    $perRow = $stP->fetch();
    if ($perRow && $perRow['estado'] === 'Pagado') {
        respond(['ok' => false, 'error' => 'El período seleccionado ya se encuentra pagado.'], 400);
    }
    $stU = $pdo->prepare("SELECT `id_usuario` FROM `usuario` WHERE `id_usuario` = ? LIMIT 1");
    $stU->execute([$userId]);
    if (!$stU->fetch()) {
        $userId = 'u-vidman-admin';
    }
    $pdo->prepare("INSERT INTO `pago` (`id_periodo`, `codigo_inquilino`, `id_usuario`, `monto_pagado`, `fecha_pago`, `medio_pago`, `banco_deposito`, `numero_operacion`, `estado_validacion`) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)")
        ->execute([$periodId, $tenantId, $userId, $amount, $payDate, $payMethod, $bank, $operation, $valStatus]);
    $paymentId = (int)$pdo->lastInsertId();
    $newPeriodSt = $valStatus === 'Validado' ? 'Pagado' : 'En validación';
    $pdo->prepare("UPDATE `periodo_pago` SET `estado` = ? WHERE `id_periodo` = ?")->execute([$newPeriodSt, $periodId]);

    if ($valStatus === 'Validado') {
        $stI = $pdo->prepare("SELECT * FROM `inquilino` WHERE `codigo_inquilino` = ?");
        $stI->execute([$tenantId]);
        $inq = $stI->fetch() ?: [];
        if ($docNum === '') $docNum = $inq['dni'] ?? '70000002';
        if ($receiver === '') $receiver = $inq['nombres'] ?? 'Vidman Roque';
        $series = strtolower($docType) === 'factura' ? 'F001' : 'B001';
        $tax = strtolower($docType) === 'factura' ? round($amount - ($amount / 1.18), 2) : 0.00;
        $stC = $pdo->prepare("SELECT COALESCE(MAX(`numero_correlativo`), 0) + 1 FROM `comprobante_pago` WHERE `serie` = ?");
        $stC->execute([$series]);
        $correlative = (int)$stC->fetchColumn();
        $pdo->prepare("INSERT INTO `comprobante_pago` (`id_pago`, `tipo`, `serie`, `numero_correlativo`, `fecha_emision`, `monto_total`, `impuesto`, `documento_tributario`, `razon_social`) VALUES (?, ?, ?, ?, NOW(), ?, ?, ?, ?)")
            ->execute([$paymentId, $docType, $series, $correlative, $amount, $tax, $docNum, $receiver]);
    }
    respond(['ok' => true, 'paymentId' => $paymentId, 'state' => fetch_full_state($pdo)]);
}

// 16. PATCH /api/payments/<id>/validate
if (preg_match('#^payments/(\d+)/validate$#', $route, $m) && $method === 'PATCH') {
    $paymentId = (int)$m[1];
    $newStatus = trim((string)($body['status'] ?? 'Validado'));
    if (!in_array($newStatus, ['Validado', 'Rechazado'], true)) {
        respond(['ok' => false, 'error' => 'Estado de validación no válido.'], 400);
    }
    $st = $pdo->prepare("SELECT * FROM `pago` WHERE `id_pago` = ?");
    $st->execute([$paymentId]);
    $pay = $st->fetch();
    if (!$pay) {
        respond(['ok' => false, 'error' => 'Pago no encontrado.'], 404);
    }
    $pdo->prepare("UPDATE `pago` SET `estado_validacion` = ? WHERE `id_pago` = ?")->execute([$newStatus, $paymentId]);
    if ($newStatus === 'Validado') {
        $pdo->prepare("UPDATE `periodo_pago` SET `estado` = 'Pagado' WHERE `id_periodo` = ?")->execute([$pay['id_periodo']]);
        $stA = $pdo->prepare("SELECT a.`habitacion_numero`, a.`fecha_vencimiento` FROM `periodo_pago` pp JOIN `alquiler` a ON a.`id_alquiler` = pp.`id_alquiler` WHERE pp.`id_periodo` = ? LIMIT 1");
        $stA->execute([$pay['id_periodo']]);
        $relAlq = $stA->fetch();
        if ($relAlq && !empty($relAlq['habitacion_numero'])) {
            $pdo->prepare("UPDATE `habitacion` SET `estado` = 'Ocupada', `entrada` = ? WHERE `numero` = ? AND `estado` IN ('Reservada', 'Disponible')")
                ->execute(["Fin: {$relAlq['fecha_vencimiento']}", $relAlq['habitacion_numero']]);
        }
        $stChk = $pdo->prepare("SELECT `id_comprobante` FROM `comprobante_pago` WHERE `id_pago` = ?");
        $stChk->execute([$paymentId]);
        if (!$stChk->fetch()) {
            $stI = $pdo->prepare("SELECT * FROM `inquilino` WHERE `codigo_inquilino` = ?");
            $stI->execute([$pay['codigo_inquilino']]);
            $inq = $stI->fetch() ?: [];
            $correlative = (int)$pdo->query("SELECT COALESCE(MAX(`numero_correlativo`), 0) + 1 FROM `comprobante_pago` WHERE `serie` = 'B001'")->fetchColumn();
            $pdo->prepare("INSERT INTO `comprobante_pago` (`id_pago`, `tipo`, `serie`, `numero_correlativo`, `fecha_emision`, `monto_total`, `impuesto`, `documento_tributario`, `razon_social`) VALUES (?, 'Boleta', 'B001', ?, NOW(), ?, 0.00, ?, ?)")
                ->execute([$paymentId, $correlative, (float)$pay['monto_pagado'], $inq['dni'] ?? '70000002', $inq['nombres'] ?? 'Vidman Roque']);
        }
    } else {
        $pdo->prepare("UPDATE `periodo_pago` SET `estado` = 'Pendiente' WHERE `id_periodo` = ?")->execute([$pay['id_periodo']]);
    }
    respond(['ok' => true, 'paymentId' => $paymentId, 'status' => $newStatus, 'state' => fetch_full_state($pdo)]);
}

// 17. POST /api/client/reserve-pay
if ($route === 'client/reserve-pay' && $method === 'POST') {
    $userId = trim((string)($body['userId'] ?? ''));
    $name = trim((string)($body['name'] ?? ''));
    $email = strtolower(trim((string)($body['email'] ?? '')));
    $phone = trim((string)($body['phone'] ?? '999000000'));
    $dni = trim((string)($body['dni'] ?? ''));
    $roomId = trim((string)($body['roomId'] ?? ''));
    $ocupantes = (int)($body['ocupantes'] ?? 1);
    $startStr = trim((string)($body['fechaInicio'] ?? date('Y-m-d')));
    $meses = max(1, min(24, (int)($body['meses'] ?? 6)));
    $modalidad = trim((string)($body['modalidadPago'] ?? 'mes'));
    $payMethod = trim((string)($body['medioPago'] ?? ''));
    $bank = trim((string)($body['bancoDeposito'] ?? ''));
    $operation = trim((string)($body['numeroOperacion'] ?? ''));
    $payDate = trim((string)($body['fechaPago'] ?? date('Y-m-d')));

    if ($roomId === '') respond(['ok' => false, 'error' => 'Selecciona una habitación disponible.'], 400);
    if (!preg_match('/^\d{8}$/', $dni)) respond(['ok' => false, 'error' => 'Ingresa un DNI válido de 8 dígitos numéricos.'], 400);
    if ($payMethod === '') respond(['ok' => false, 'error' => 'Selecciona una forma de pago (Yape o Depósito bancario).'], 400);
    if ($operation === '') respond(['ok' => false, 'error' => 'Ingresa el número de operación o código de aprobación.'], 400);

    $startTs = strtotime(substr($startStr, 0, 10)) ?: time();
    $startStr = date('Y-m-d', $startTs);
    $sy = (int)date('Y', $startTs);
    $sm = (int)date('n', $startTs);
    $sd = min((int)date('j', $startTs), 28);
    $endTotalMonths = ($sy * 12 + ($sm - 1)) + $meses;
    $endStr = sprintf('%04d-%02d-%02d', intdiv($endTotalMonths, 12), ($endTotalMonths % 12) + 1, $sd);

    $stR = $pdo->prepare("SELECT * FROM `habitacion` WHERE `numero` = ? LIMIT 1");
    $stR->execute([$roomId]);
    $rm = $stR->fetch();
    if (!$rm || $rm['estado'] !== 'Disponible') {
        respond(['ok' => false, 'error' => 'La habitación seleccionada ya no se encuentra disponible.'], 400);
    }
    $maxCap = max(1, (int)($rm['capacidad_personas'] ?? 1));
    if ($ocupantes < 1 || $ocupantes > $maxCap) {
        $cw = $maxCap === 1 ? 'persona' : 'personas';
        respond(['ok' => false, 'error' => "Esta habitación admite como máximo {$maxCap} {$cw}."], 400);
    }

    $roomPrice = (float)$rm['precio_mensual'];
    $paidAmount = $modalidad === 'mes_garantia' ? round($roomPrice * 2, 2) : round($roomPrice, 2);

    $stI = $pdo->prepare("SELECT * FROM `inquilino` WHERE LOWER(`correo`) = ? OR `dni` = ? LIMIT 1");
    $stI->execute([$email, $dni]);
    $inq = $stI->fetch();
    if ($inq) {
        $tenantId = (int)$inq['codigo_inquilino'];
        $pdo->prepare("UPDATE `inquilino` SET `nombres` = ?, `dni` = ?, `telefono` = ?, `correo` = ?, `habitacion_numero` = ? WHERE `codigo_inquilino` = ?")
            ->execute([$name ?: $inq['nombres'], $dni, $phone ?: $inq['telefono'], $email ?: $inq['correo'], $roomId, $tenantId]);
    } else {
        $pdo->prepare("INSERT INTO `inquilino` (`nombres`, `dni`, `telefono`, `correo`, `habitacion_numero`) VALUES (?, ?, ?, ?, ?)")
            ->execute([$name ?: 'Cliente AlkiLix', $dni, $phone, $email, $roomId]);
        $tenantId = (int)$pdo->lastInsertId();
    }

    $validUid = 'u-vidman-admin';
    if ($userId !== '') {
        $stU = $pdo->prepare("SELECT `id_usuario` FROM `usuario` WHERE `id_usuario` = ? LIMIT 1");
        $stU->execute([$userId]);
        if ($stU->fetch()) {
            $validUid = $userId;
            $pdo->prepare("UPDATE `usuario` SET `habitacion_id` = ?, `telefono` = ? WHERE `id_usuario` = ?")->execute([$roomId, $phone, $userId]);
        }
    }
    if ($email !== '') {
        $pdo->prepare("UPDATE `usuario` SET `habitacion_id` = ? WHERE LOWER(`correo`) = ?")->execute([$roomId, $email]);
    }

    $pdo->prepare("INSERT INTO `alquiler` (`codigo_propietario`, `codigo_inquilino`, `habitacion_numero`, `fecha_inicio`, `fecha_vencimiento`, `monto_mensual`, `monto_garantia`, `estado`) VALUES (1, ?, ?, ?, ?, ?, ?, 'Vigente')")
        ->execute([$tenantId, $roomId, $startStr, $endStr, $roomPrice, $roomPrice]);
    $rentalId = (int)$pdo->lastInsertId();
    generate_monthly_periods($pdo, $rentalId, $startStr, $endStr, $roomPrice);

    $stFP = $pdo->prepare("SELECT `id_periodo` FROM `periodo_pago` WHERE `id_alquiler` = ? ORDER BY `id_periodo` ASC LIMIT 1");
    $stFP->execute([$rentalId]);
    $fp = $stFP->fetch();
    $paymentId = null;
    if ($fp) {
        $pid = (int)$fp['id_periodo'];
        $pdo->prepare("INSERT INTO `pago` (`id_periodo`, `codigo_inquilino`, `id_usuario`, `monto_pagado`, `fecha_pago`, `medio_pago`, `banco_deposito`, `numero_operacion`, `estado_validacion`) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Pendiente de validación')")
            ->execute([$pid, $tenantId, $validUid, $paidAmount, $payDate, $payMethod, $bank ?: $payMethod, $operation]);
        $paymentId = (int)$pdo->lastInsertId();
        $pdo->prepare("UPDATE `periodo_pago` SET `estado` = 'En validación' WHERE `id_periodo` = ?")->execute([$pid]);
    }

    $pdo->prepare("UPDATE `habitacion` SET `estado` = 'Reservada', `entrada` = ? WHERE `numero` = ?")
        ->execute(["Reservada ({$ocupantes} pers.)", $roomId]);

    if ($email !== '') {
        $pdo->prepare("UPDATE `solicitud_contacto` SET `estado` = 'Cerrada', `proximo_paso` = 'Habitación reservada y pago en validación', `atendida` = 1 WHERE LOWER(`correo`) = ? AND `habitacion_numero` = ? AND `estado` != 'Cerrada'")
            ->execute([$email, $roomId]);
    }

    respond(['ok' => true, 'rentalId' => $rentalId, 'paymentId' => $paymentId, 'state' => fetch_full_state($pdo)]);
}

// 18. POST /api/observations
if ($route === 'observations' && $method === 'POST') {
    $roomId = !empty($body['roomId']) ? (string)$body['roomId'] : null;
    $tenantId = !empty($body['tenantId']) ? (int)$body['tenantId'] : null;
    $obsDate = trim((string)($body['fecha'] ?? $body['date'] ?? date('Y-m-d')));
    $desc = trim((string)($body['descripcion'] ?? $body['description'] ?? ''));
    if (($roomId !== null) === ($tenantId !== null)) {
        respond(['ok' => false, 'error' => 'Restricción {xor}: seleccione exclusivamente una habitación o un inquilino.'], 400);
    }
    if ($desc === '') {
        respond(['ok' => false, 'error' => 'Ingrese la descripción de la observación.'], 400);
    }
    $pdo->prepare("INSERT INTO `observacion` (`habitacion_numero`, `codigo_inquilino`, `fecha`, `descripcion`) VALUES (?, ?, ?, ?)")
        ->execute([$roomId, $tenantId, $obsDate, $desc]);
    respond(['ok' => true, 'state' => fetch_full_state($pdo)]);
}

// 19. POST /api/incidents
if ($route === 'incidents' && $method === 'POST') {
    $tenantId = (int)($body['tenantId'] ?? 1);
    $incDate = trim((string)($body['fecha'] ?? $body['date'] ?? date('Y-m-d')));
    $incType = trim((string)($body['tipoFalta'] ?? $body['type'] ?? 'Convivencia'));
    $desc = trim((string)($body['descripcion'] ?? $body['description'] ?? ''));
    $pdo->prepare("INSERT INTO `falta_incumplimiento` (`codigo_inquilino`, `fecha`, `tipo_falta`, `descripcion`) VALUES (?, ?, ?, ?)")
        ->execute([$tenantId, $incDate, $incType, $desc]);
    respond(['ok' => true, 'state' => fetch_full_state($pdo)]);
}

// 20. PATCH /api/incidents/<id>/read
if (preg_match('#^incidents/(\d+)/read$#', $route, $m) && $method === 'PATCH') {
    $incId = (int)$m[1];
    $pdo->prepare("UPDATE `falta_incumplimiento` SET `leido` = 1 WHERE `id_falta` = ?")->execute([$incId]);
    respond(['ok' => true, 'incidentId' => $incId, 'state' => fetch_full_state($pdo)]);
}

// 21. POST /api/requests
if ($route === 'requests' && $method === 'POST') {
    $nextId = (int)$pdo->query("SELECT COALESCE(MAX(`id_solicitud`), 0) + 1 FROM `solicitud_contacto`")->fetchColumn();
    $code = sprintf('ALK-%03d', $nextId);
    $name = trim((string)($body['name'] ?? 'Cliente AlkiLix'));
    $email = trim((string)($body['email'] ?? 'cliente@alkilix.com'));
    $phone = trim((string)($body['phone'] ?? '999000001'));
    $roomId = trim((string)($body['roomId'] ?? '101'));
    $stay = trim((string)($body['stay'] ?? '6 meses'));
    $entry = trim((string)($body['start'] ?? 'Inmediata'));
    $msgTxt = trim((string)($body['message'] ?? 'Me interesa conocer la habitación y coordinar una visita.'));
    $msg = "«{$msgTxt}»";
    $todayStr = date('d M Y');
    $act = json_encode(['Hoy — Solicitud recibida.'], JSON_UNESCAPED_UNICODE);

    $pdo->prepare("INSERT INTO `solicitud_contacto` (`codigo`, `nombre`, `telefono`, `correo`, `habitacion_numero`, `estado`, `fecha_solicitud`, `entrada_prevista`, `estancia`, `proximo_paso`, `consulta`, `fecha_visita`, `actividad`) VALUES (?, ?, ?, ?, ?, 'Nueva', ?, ?, ?, 'Te contactaremos en 24–48 h', ?, '', ?)")
        ->execute([$code, $name, $phone, $email, $roomId, $todayStr, $entry, $stay, $msg, $act]);
    respond(['requestId' => $code, 'state' => fetch_full_state($pdo)]);
}

// 22. PATCH /api/requests/<code>/status
if (preg_match('#^requests/([^/]+)/status$#', $route, $m) && $method === 'PATCH') {
    $reqCode = urldecode($m[1]);
    $status = trim((string)($body['status'] ?? 'En revisión'));
    $visitDate = trim((string)($body['visitDate'] ?? ''));
    $adminReply = $body['adminReply'] ?? null;
    $nextMap = [
        'Visita programada' => $visitDate !== '' ? "Visita agendada: {$visitDate}" : 'Visita coordinada con administración',
        'Aprobada' => 'Reserva confirmada',
        'Cerrada' => 'Solicitud finalizada',
    ];
    $nextStep = $nextMap[$status] ?? ($visitDate !== '' ? "Visita agendada: {$visitDate}" : 'Te contactaremos en 24–48 h');

    $st = $pdo->prepare("SELECT `actividad`, `fecha_visita`, `respuesta_admin` FROM `solicitud_contacto` WHERE `codigo` = ?");
    $st->execute([$reqCode]);
    $row = $st->fetch() ?: [];
    $act = !empty($row['actividad']) ? (json_decode((string)$row['actividad'], true) ?: [(string)$row['actividad']]) : [];
    $finalVisit = array_key_exists('visitDate', $body) ? $visitDate : ($row['fecha_visita'] ?? '');
    $finalReply = $adminReply !== null ? trim((string)$adminReply) : ($row['respuesta_admin'] ?? '');
    $note = "Hoy — Estado actualizado a «{$status}»" . ($finalVisit !== '' ? " · Visita agendada: {$finalVisit}." : '.');
    array_unshift($act, $note);

    $pdo->prepare("UPDATE `solicitud_contacto` SET `estado` = ?, `proximo_paso` = ?, `fecha_visita` = ?, `respuesta_admin` = ?, `actividad` = ? WHERE `codigo` = ?")
        ->execute([$status, $nextStep, $finalVisit, $finalReply, json_encode($act, JSON_UNESCAPED_UNICODE), $reqCode]);
    respond(['ok' => true, 'state' => fetch_full_state($pdo)]);
}

// 23. PATCH /api/requests/<code>/attended
if (preg_match('#^requests/([^/]+)/attended$#', $route, $m) && $method === 'PATCH') {
    $reqCode = urldecode($m[1]);
    $attended = !empty($body['attended']) ? 1 : 0;
    $st = $pdo->prepare("SELECT `actividad` FROM `solicitud_contacto` WHERE `codigo` = ?");
    $st->execute([$reqCode]);
    $row = $st->fetch() ?: [];
    $act = !empty($row['actividad']) ? (json_decode((string)$row['actividad'], true) ?: [(string)$row['actividad']]) : [];
    array_unshift($act, $attended ? 'Hoy — Solicitud marcada como atendida por Vidman Roque.' : 'Hoy — Solicitud marcada como pendiente de atención.');
    $pdo->prepare("UPDATE `solicitud_contacto` SET `atendida` = ?, `actividad` = ? WHERE `codigo` = ?")
        ->execute([$attended, json_encode($act, JSON_UNESCAPED_UNICODE), $reqCode]);
    respond(['ok' => true, 'attended' => (bool)$attended, 'state' => fetch_full_state($pdo)]);
}

// 24. POST /api/reports
if ($route === 'reports' && $method === 'POST') {
    $repType = trim((string)($body['tipo'] ?? $body['type'] ?? 'Pagos'));
    $startStr = trim((string)($body['fechaInicio'] ?? $body['start'] ?? '2026-01-01'));
    $endStr = trim((string)($body['fechaFin'] ?? $body['end'] ?? '2026-12-31'));
    $pdo->prepare("INSERT INTO `reporte` (`id_usuario`, `tipo`, `fecha_inicio`, `fecha_fin`, `formato`, `fecha_generacion`) VALUES ('u-vidman-admin', ?, ?, ?, 'Excel', NOW())")
        ->execute([$repType, $startStr, $endStr]);
    respond(['ok' => true, 'state' => fetch_full_state($pdo)]);
}

// 25. PUT /api/profile
if ($route === 'profile' && $method === 'PUT') {
    $userId = (string)($body['userId'] ?? 'u-vidman-client');
    $name = trim((string)($body['name'] ?? 'Vidman Roque'));
    $email = trim((string)($body['email'] ?? 'vidman.roque@alkilix.com'));
    $phone = trim((string)($body['phone'] ?? '999000001'));
    $newPass = trim((string)($body['password'] ?? ''));
    $initials = make_initials($name, 'VR');

    $st = $pdo->prepare("SELECT `correo` FROM `usuario` WHERE `id_usuario` = ? LIMIT 1");
    $st->execute([$userId]);
    $oldUser = $st->fetch();
    if ($newPass !== '') {
        $pdo->prepare("UPDATE `usuario` SET `nombre_completo` = ?, `iniciales` = ?, `correo` = ?, `telefono` = ?, `contrasena` = ? WHERE `id_usuario` = ?")
            ->execute([$name, $initials, $email, $phone, $newPass, $userId]);
    } else {
        $pdo->prepare("UPDATE `usuario` SET `nombre_completo` = ?, `iniciales` = ?, `correo` = ?, `telefono` = ? WHERE `id_usuario` = ?")
            ->execute([$name, $initials, $email, $phone, $userId]);
    }
    if ($oldUser && !empty($oldUser['correo'])) {
        $pdo->prepare("UPDATE `inquilino` SET `nombres` = ?, `correo` = ?, `telefono` = ? WHERE `correo` = ?")
            ->execute([$name, $email, $phone, $oldUser['correo']]);
    }
    respond(['state' => fetch_full_state($pdo)]);
}

// 26. PUT /api/gmail/config
if ($route === 'gmail/config' && $method === 'PUT') {
    $gmailUser = trim((string)($body['gmailUser'] ?? ''));
    $gmailPass = str_replace(' ', '', trim((string)($body['gmailAppPassword'] ?? '')));
    if ($gmailPass !== '') {
        $pdo->prepare("UPDATE `configuracion` SET `gmail_user` = ?, `gmail_app_password` = ? WHERE `id` = 1")->execute([$gmailUser, $gmailPass]);
    } else {
        $pdo->prepare("UPDATE `configuracion` SET `gmail_user` = ? WHERE `id` = 1")->execute([$gmailUser]);
    }
    respond(['ok' => true, 'state' => fetch_full_state($pdo)]);
}

// 27. POST /api/email/send
if ($route === 'email/send' && $method === 'POST') {
    $toEmail = trim((string)($body['to'] ?? ''));
    $subject = trim((string)($body['subject'] ?? 'Mensaje de AlkiLix'));
    $message = trim((string)($body['body'] ?? ''));
    $reqCode = trim((string)($body['requestId'] ?? ''));

    if ($reqCode !== '' && $message !== '') {
        $pdo->prepare("UPDATE `solicitud_contacto` SET `respuesta_admin` = ? WHERE `codigo` = ?")->execute([$message, $reqCode]);
    }
    [$ok, $detail] = send_email_message($pdo, $toEmail, $subject, $message);
    if (!$ok) {
        if ($detail === 'NEEDS_CONFIG') {
            respond(['ok' => false, 'needsConfig' => true, 'error' => 'Aún no configuraste tu cuenta Gmail en Propietario / Ajustes.', 'state' => fetch_full_state($pdo)], 400);
        }
        respond(['ok' => false, 'error' => $detail, 'state' => fetch_full_state($pdo)], 400);
    }
    respond(['ok' => true, 'message' => $detail, 'state' => fetch_full_state($pdo)]);
}

// 28. POST /api/email/test
if ($route === 'email/test' && $method === 'POST') {
    $cfg = $pdo->query("SELECT `gmail_user`, `correo` FROM `configuracion` WHERE `id` = 1")->fetch() ?: [];
    $target = trim((string)($body['to'] ?? $cfg['gmail_user'] ?? $cfg['correo'] ?? ''));
    [$ok, $detail] = send_email_message(
        $pdo,
        $target,
        'AlkiLix · Prueba de conexión de correo exitosa',
        "Hola,\n\nTu conexión de correo en AlkiLix funciona correctamente. Ya puedes enviar credenciales, avisos y mensajes directamente desde el sistema.\n\nSaludos,\nAlkiLix"
    );
    if (!$ok) {
        if ($detail === 'NEEDS_CONFIG') {
            respond(['ok' => false, 'error' => 'Guarda primero tu correo Gmail y tu Contraseña de aplicación de Google.'], 400);
        }
        respond(['ok' => false, 'error' => $detail], 400);
    }
    respond(['ok' => true, 'message' => $detail]);
}

// 29. POST /api/reset
if ($route === 'reset' && $method === 'POST') {
    init_db($pdo, true);
    respond(fetch_full_state($pdo));
}

respond(['ok' => false, 'error' => "Ruta API no encontrada: {$method} /api/{$route}"], 404);

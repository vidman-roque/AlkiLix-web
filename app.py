#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
Backend principal del Sistema AlquiLix conectado a MySQL (phpMyAdmin · base de datos: alkilix).
Implementa los 15 Casos de Uso (CU-01 a CU-15) de la ERS y las 16 Clases del Documento de Diseño
en una arquitectura de 3 capas (Presentación, Lógica de Negocio y Acceso a Datos).
"""
import base64
import json
import os
import random
import re
import smtplib
import sqlite3
import subprocess
import time
from datetime import date, datetime, timedelta
from email.message import EmailMessage
from urllib.parse import urlparse
from flask import Flask, jsonify, redirect, request, send_from_directory
import pymysql
import pymysql.cursors

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
TEMPLATE_DIR = os.path.join(BASE_DIR, "templete")
SQLITE_PATH = os.environ.get("SQLITE_PATH", os.path.join(BASE_DIR, "alkilix.db"))
DB_ENGINE = os.environ.get("DB_ENGINE", "auto").strip().lower()


class _SQLiteCursor:
    """Adaptador de cursor SQLite compatible con la interfaz DictCursor de PyMySQL."""

    def __init__(self, cur):
        self._cur = cur

    def __enter__(self):
        return self

    def __exit__(self, exc_type, exc, tb):
        self.close()

    def _adapt_sql(self, sql: str) -> str:
        s = sql.replace("%s", "?")
        s = re.sub(r"\bNOW\(\)", "CURRENT_TIMESTAMP", s, flags=re.IGNORECASE)
        return s

    def execute(self, sql: str, params=None):
        adapted = self._adapt_sql(sql)
        if params is not None:
            return self._cur.execute(adapted, params)
        return self._cur.execute(adapted)

    def fetchone(self):
        row = self._cur.fetchone()
        return dict(row) if row is not None else None

    def fetchall(self):
        return [dict(r) for r in self._cur.fetchall()]

    @property
    def lastrowid(self):
        return self._cur.lastrowid

    def close(self):
        self._cur.close()


class _SQLiteConnection:
    """Adaptador de conexión SQLite con autocommit y claves foráneas activadas."""

    is_sqlite = True

    def __init__(self, path: str):
        self._conn = sqlite3.connect(path, check_same_thread=False, isolation_level=None)
        self._conn.row_factory = sqlite3.Row
        self._conn.execute("PRAGMA foreign_keys = ON;")

    def cursor(self):
        return _SQLiteCursor(self._conn.cursor())

    def close(self):
        self._conn.close()


def _build_db_config():
    url = os.environ.get("MYSQL_URL") or os.environ.get("DATABASE_URL") or ""
    if url.startswith("mysql"):
        parsed = urlparse(url)
        cfg = {
            "host": parsed.hostname or "127.0.0.1",
            "port": int(parsed.port or 3306),
            "user": parsed.username or "root",
            "password": parsed.password or "",
            "database": (parsed.path or "/alkilix").lstrip("/") or "alkilix",
            "charset": "utf8mb4",
            "cursorclass": pymysql.cursors.DictCursor,
            "autocommit": True,
        }
    else:
        cfg = {
            "host": os.environ.get("DB_HOST", "127.0.0.1"),
            "port": int(os.environ.get("DB_PORT", 3306)),
            "user": os.environ.get("DB_USER", "root"),
            "password": os.environ.get("DB_PASSWORD", ""),
            "database": os.environ.get("DB_NAME", "alkilix"),
            "charset": "utf8mb4",
            "cursorclass": pymysql.cursors.DictCursor,
            "autocommit": True,
        }
    if str(os.environ.get("DB_SSL", "")).lower() in ("1", "true", "yes", "required"):
        cfg["ssl"] = {"ssl": {}}
    return cfg


DB_CONFIG = _build_db_config()

app = Flask(__name__, static_folder=None)


def get_connection(include_db: bool = True):
    if DB_ENGINE == "sqlite":
        return _SQLiteConnection(SQLITE_PATH)
    cfg = dict(DB_CONFIG)
    if not include_db:
        cfg.pop("database", None)
    try:
        return pymysql.connect(**cfg)
    except pymysql.err.OperationalError:
        xampp_mysqld = r"C:\xampp\mysql\bin\mysqld.exe"
        if cfg.get("host") in ("127.0.0.1", "localhost") and os.path.exists(xampp_mysqld):
            subprocess.Popen(
                [xampp_mysqld],
                creationflags=getattr(subprocess, "DETACHED_PROCESS", 0) | getattr(subprocess, "CREATE_NO_WINDOW", 0),
                close_fds=True,
            )
            time.sleep(2.5)
            try:
                return pymysql.connect(**cfg)
            except pymysql.err.OperationalError:
                pass
        if DB_ENGINE == "auto":
            return _SQLiteConnection(SQLITE_PATH)
        raise


SEED_DATA = {
    "propietario": {
        "codigo_propietario": 1,
        "nombres": "Vidman Roque",
        "dni": "73623200",
        "telefono": "999000000",
        "correo": "vidman.roque@alkilix.com",
    },
    "users": [
        {
            "id": "u-vidman-client",
            "username": "vidman.roque",
            "name": "Vidman Roque",
            "initials": "VR",
            "email": "vidman.roque@alkilix.com",
            "phone": "999000001",
            "password": "libre",
            "role": "client",
            "status": "Activo",
            "roomId": None,
        },
        {
            "id": "u-vidman-admin",
            "username": "vidman.admin",
            "name": "Vidman Roque",
            "initials": "VR",
            "email": "admin@alkilix.com",
            "phone": "999000000",
            "password": "libre",
            "role": "admin",
            "status": "Activo",
            "roomId": None,
        },
    ],
    "tenants": [
        {
            "codigo_inquilino": 1,
            "nombres": "Vidman Roque",
            "dni": "73623201",
            "telefono": "999000001",
            "correo": "vidman.roque@alkilix.com",
            "habitacion_numero": None,
        }
    ],
    "rooms": [
        {
            "id": "101",
            "name": "Olivo",
            "headline": "Olivo, luz para tu día a día",
            "neighborhood": "Av. Floral",
            "city": "Puno",
            "address": "Av. Floral, cerca a la UNA Puno · Puno · Habitación 101",
            "price": 200.00,
            "size": 14,
            "capacity": 1,
            "bed": "Cama plaza y media",
            "orientation": "Exterior",
            "status": "Disponible",
            "entry": "Inmediata",
            "entryFull": "Entrada inmediata disponible",
            "image": "room-5",
            "saved": 0,
            "metro": "A 3 min a pie de la puerta principal de la UNA Puno",
            "description1": "Una habitación exterior, tranquila y llena de luz en Av. Floral, cerca de la UNA Puno. Cuenta con cama cómoda, armario amplio y un escritorio junto a la ventana: el rincón perfecto para estudiar o trabajar.",
            "description2": "Compartirás un piso cuidado con otras personas, cocina equipada y wifi de alta velocidad. A 3 minutos a pie de la UNA Puno, cerca de comedores, librerías y movilidad urbana.",
        },
        {
            "id": "102",
            "name": "Jacaranda",
            "headline": "Jacaranda, calma y calidez",
            "neighborhood": "Av. Sesquicentenario",
            "city": "Puno",
            "address": "Av. Sesquicentenario, frente a la UNA Puno · Puno · Habitación 102",
            "price": 240.00,
            "size": 15,
            "capacity": 2,
            "bed": "Cama doble",
            "orientation": "Exterior",
            "status": "Disponible",
            "entry": "Inmediata",
            "entryFull": "Entrada inmediata disponible",
            "image": "room-6",
            "saved": 0,
            "metro": "A 2 min a pie de la Ciudad Universitaria UNA Puno",
            "description1": "Habitación acogedora y luminosa en Av. Sesquicentenario, a pasos de la UNA Puno, diseñada para ofrecer comodidad y concentración desde el primer día.",
            "description2": "Piso compartido tranquilo con cocina equipada, salón amplio y excelente conexión con zonas universitarias y parques.",
        },
        {
            "id": "103",
            "name": "Kantuta",
            "headline": "Kantuta, práctica y silenciosa",
            "neighborhood": "Barrio San José",
            "city": "Puno",
            "address": "Barrio San José, cerca a la UNA Puno · Puno · Habitación 103",
            "price": 220.00,
            "size": 14,
            "capacity": 1,
            "bed": "Cama plaza y media",
            "orientation": "Interior luminosa",
            "status": "Disponible",
            "entry": "Inmediata",
            "entryFull": "Entrada inmediata disponible",
            "image": "room-1",
            "saved": 0,
            "metro": "A 5 min a pie del campus universitario UNA Puno",
            "description1": "Espacio económico y silencioso en Barrio San José, ideal para estudiantes que buscan tranquilidad, escritorio amplio y servicios incluidos.",
            "description2": "Ambiente ordenado con acceso independiente, internet fibra óptica y agua caliente todo el día.",
        },
        {
            "id": "104",
            "name": "Terraza",
            "headline": "Terraza, amplitud con baño privado",
            "neighborhood": "Av. Floral",
            "city": "Puno",
            "address": "Av. Floral, zona universitaria · Puno · Habitación 104",
            "price": 280.00,
            "size": 18,
            "capacity": 2,
            "bed": "Cama doble",
            "orientation": "Exterior",
            "status": "Disponible",
            "entry": "Inmediata",
            "entryFull": "Entrada inmediata disponible",
            "image": "room-2",
            "saved": 0,
            "metro": "A 4 min de la puerta principal de la UNA Puno",
            "description1": "Habitación amplia con excelente iluminación natural, baño privado, clóset empotrado y escritorio de estudio.",
            "description2": "Ubicada en zona segura y comercial de Av. Floral con todos los servicios básicos incluidos en la mensualidad.",
        },
    ],
    "settings": {
        "name": "AlkiLix",
        "owner": "Vidman Roque",
        "dni": "73623200",
        "address": "Av. Floral · Av. Sesquicentenario · Puno",
        "phone": "999000000",
        "email": "vidman.roque@alkilix.com",
    },
}


def generate_monthly_periods(cur, id_alquiler: int, start_str: str, end_str: str, amount: float):
    """Composición Posee (ALQUILER 1 ♦ -> 1..* PERÍODO DE PAGO): genera las cuotas mensuales."""
    MESES = [
        "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
        "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre",
    ]
    try:
        start_dt = datetime.strptime(start_str[:10], "%Y-%m-%d").date()
        end_dt = datetime.strptime(end_str[:10], "%Y-%m-%d").date()
    except Exception:
        start_dt = date.today()
        end_dt = date(start_dt.year, min(12, start_dt.month + 2), min(start_dt.day, 28))

    year, month = start_dt.year, start_dt.month
    day = min(start_dt.day, 28)
    count = 0
    while count < 24:
        due = date(year, month, day)
        if due > end_dt and count > 0:
            break
        label = f"{MESES[month - 1]} {year}"
        cur.execute(
            """
            INSERT INTO `periodo_pago` (`id_alquiler`, `periodo`, `fecha_vencimiento`, `monto_periodo`, `estado`)
            VALUES (%s, %s, %s, %s, 'Pendiente')
            """,
            (id_alquiler, label, due.isoformat(), amount),
        )
        count += 1
        month += 1
        if month > 12:
            month = 1
            year += 1


def _mysql_ddl_to_sqlite(stmt: str) -> str:
    s = re.sub(r"\bINT\s+AUTO_INCREMENT\s+PRIMARY\s+KEY\b", "INTEGER PRIMARY KEY AUTOINCREMENT", stmt, flags=re.IGNORECASE)
    s = re.sub(r"\bINT\s+PRIMARY\s+KEY\s+DEFAULT\s+1\b", "INTEGER PRIMARY KEY DEFAULT 1", s, flags=re.IGNORECASE)
    s = re.sub(r"\)\s*ENGINE\s*=.*$", ")", s, flags=re.IGNORECASE | re.DOTALL)
    return s


def init_db(force_reset: bool = False):
    """Crea las 13 tablas en MySQL o SQLite según el entorno."""
    conn = get_connection(include_db=False)
    is_sqlite = getattr(conn, "is_sqlite", False)
    db_name = DB_CONFIG["database"]

    if not is_sqlite:
        try:
            with conn.cursor() as c0:
                c0.execute(
                    f"CREATE DATABASE IF NOT EXISTS `{db_name}` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
                )
        except Exception:
            pass
        conn.close()
        conn = get_connection(include_db=True)

    with conn.cursor() as cur:
        if not is_sqlite:
            cur.execute(f"USE `{db_name}`;")

        if force_reset:
            cur.execute("PRAGMA foreign_keys = OFF;" if is_sqlite else "SET FOREIGN_KEY_CHECKS = 0;")
            for tbl in [
                "comprobante_pago",
                "pago",
                "periodo_pago",
                "alquiler",
                "observacion",
                "falta_incumplimiento",
                "reporte",
                "solicitud_contacto",
                "inquilino",
                "habitacion",
                "usuario",
                "propietario",
                "configuracion",
            ]:
                cur.execute(f"DROP TABLE IF EXISTS `{tbl}`;")
            cur.execute("PRAGMA foreign_keys = ON;" if is_sqlite else "SET FOREIGN_KEY_CHECKS = 1;")

        sql_path = os.path.join(BASE_DIR, "alkilix.sql")
        if os.path.exists(sql_path):
            with open(sql_path, "r", encoding="utf-8") as f:
                sql_script = f.read()
            for statement in sql_script.split(";"):
                lines = [ln for ln in statement.splitlines() if ln.strip() and not ln.strip().startswith("--")]
                stmt = "\n".join(lines).strip()
                upper_stmt = stmt.upper()
                if (
                    stmt
                    and not upper_stmt.startswith("INSERT")
                    and not upper_stmt.startswith("CREATE DATABASE")
                    and not upper_stmt.startswith("USE ")
                ):
                    cur.execute(_mysql_ddl_to_sqlite(stmt) if is_sqlite else stmt)

        cur.execute("SELECT COUNT(*) AS c FROM `usuario`;")
        if cur.fetchone()["c"] == 0:
            seed_database(cur)

        if not is_sqlite:
            # Garantizar columnas de validación de depósitos y Yape en bases existentes MySQL
            cur.execute("SHOW COLUMNS FROM `pago` LIKE 'banco_deposito';")
            if not cur.fetchone():
                cur.execute("ALTER TABLE `pago` ADD COLUMN `banco_deposito` VARCHAR(80) NOT NULL DEFAULT '' AFTER `medio_pago`;")
            cur.execute("SHOW COLUMNS FROM `pago` LIKE 'estado_validacion';")
            if not cur.fetchone():
                cur.execute("ALTER TABLE `pago` ADD COLUMN `estado_validacion` VARCHAR(40) NOT NULL DEFAULT 'Validado' AFTER `numero_operacion`;")
            cur.execute("SHOW COLUMNS FROM `falta_incumplimiento` LIKE 'leido';")
            if not cur.fetchone():
                cur.execute("ALTER TABLE `falta_incumplimiento` ADD COLUMN `leido` TINYINT(1) NOT NULL DEFAULT 0 AFTER `descripcion`;")
            cur.execute("SHOW COLUMNS FROM `solicitud_contacto` LIKE 'atendida';")
            if not cur.fetchone():
                cur.execute("ALTER TABLE `solicitud_contacto` ADD COLUMN `atendida` TINYINT(1) NOT NULL DEFAULT 0 AFTER `fecha_visita`;")
            cur.execute("SHOW COLUMNS FROM `solicitud_contacto` LIKE 'respuesta_admin';")
            if not cur.fetchone():
                cur.execute("ALTER TABLE `solicitud_contacto` ADD COLUMN `respuesta_admin` TEXT AFTER `fecha_visita`;")
            cur.execute("ALTER TABLE `habitacion` MODIFY COLUMN `imagen` VARCHAR(255) NOT NULL DEFAULT 'room-5';")
            cur.execute("SHOW COLUMNS FROM `habitacion` LIKE 'capacidad_personas';")
            if not cur.fetchone():
                cur.execute("ALTER TABLE `habitacion` ADD COLUMN `capacidad_personas` INT NOT NULL DEFAULT 1 AFTER `superficie`;")
            room_extra_cols = [
                ("mobiliario", "VARCHAR(40) NOT NULL DEFAULT 'Amoblada' AFTER `capacidad_personas`"),
                ("tipo_bano", "VARCHAR(40) NOT NULL DEFAULT 'Baño privado' AFTER `mobiliario`"),
                ("wifi", "TINYINT(1) NOT NULL DEFAULT 1 AFTER `orientacion`"),
                ("agua_caliente", "TINYINT(1) NOT NULL DEFAULT 1 AFTER `wifi`"),
                ("servicios_incluidos", "TINYINT(1) NOT NULL DEFAULT 1 AFTER `agua_caliente`"),
                ("escritorio", "TINYINT(1) NOT NULL DEFAULT 1 AFTER `servicios_incluidos`"),
                ("armario", "TINYINT(1) NOT NULL DEFAULT 1 AFTER `escritorio`"),
                ("cocina", "TINYINT(1) NOT NULL DEFAULT 1 AFTER `armario`"),
                ("lavanderia", "TINYINT(1) NOT NULL DEFAULT 1 AFTER `cocina`"),
                ("entrada_independiente", "TINYINT(1) NOT NULL DEFAULT 0 AFTER `lavanderia`"),
                ("imagen_2", "VARCHAR(255) NOT NULL DEFAULT 'detail' AFTER `imagen`"),
                ("imagen_3", "VARCHAR(255) NOT NULL DEFAULT 'detail-side' AFTER `imagen_2`"),
            ]
            for col_name, col_def in room_extra_cols:
                cur.execute(f"SHOW COLUMNS FROM `habitacion` LIKE '{col_name}';")
                if not cur.fetchone():
                    cur.execute(f"ALTER TABLE `habitacion` ADD COLUMN `{col_name}` {col_def};")
            cur.execute("SHOW COLUMNS FROM `configuracion` LIKE 'gmail_user';")
            if not cur.fetchone():
                cur.execute("ALTER TABLE `configuracion` ADD COLUMN `gmail_user` VARCHAR(160) NOT NULL DEFAULT '' AFTER `correo`;")
            cur.execute("SHOW COLUMNS FROM `configuracion` LIKE 'gmail_app_password';")
            if not cur.fetchone():
                cur.execute("ALTER TABLE `configuracion` ADD COLUMN `gmail_app_password` VARCHAR(160) NOT NULL DEFAULT '' AFTER `gmail_user`;")
            cur.execute("SHOW COLUMNS FROM `configuracion` LIKE 'tiktok_url';")
            if not cur.fetchone():
                cur.execute("ALTER TABLE `configuracion` ADD COLUMN `tiktok_url` VARCHAR(255) NOT NULL DEFAULT 'https://www.tiktok.com/' AFTER `gmail_app_password`;")
            cur.execute("SHOW COLUMNS FROM `configuracion` LIKE 'facebook_url';")
            if not cur.fetchone():
                cur.execute("ALTER TABLE `configuracion` ADD COLUMN `facebook_url` VARCHAR(255) NOT NULL DEFAULT 'https://www.facebook.com/' AFTER `tiktok_url`;")
            cur.execute("SHOW COLUMNS FROM `usuario` LIKE 'codigo_recuperacion';")
            if not cur.fetchone():
                cur.execute("ALTER TABLE `usuario` ADD COLUMN `codigo_recuperacion` VARCHAR(20) DEFAULT NULL AFTER `habitacion_id`;")
            cur.execute("SHOW COLUMNS FROM `usuario` LIKE 'recuperacion_expira';")
            if not cur.fetchone():
                cur.execute("ALTER TABLE `usuario` ADD COLUMN `recuperacion_expira` DATETIME DEFAULT NULL AFTER `codigo_recuperacion`;")
        else:
            cur.execute("PRAGMA table_info(`usuario`);")
            u_cols = {r["name"] for r in cur.fetchall()}
            if "codigo_recuperacion" not in u_cols:
                cur.execute("ALTER TABLE `usuario` ADD COLUMN `codigo_recuperacion` VARCHAR(20) DEFAULT NULL;")
            if "recuperacion_expira" not in u_cols:
                cur.execute("ALTER TABLE `usuario` ADD COLUMN `recuperacion_expira` DATETIME DEFAULT NULL;")
    conn.close()


def seed_database(cur):
    """Inserta los 2 usuarios de Vidman Roque (Admin y Cliente) y las 2 habitaciones disponibles."""
    p = SEED_DATA["propietario"]
    cur.execute(
        """
        REPLACE INTO `propietario` (`codigo_propietario`, `nombres`, `dni`, `telefono`, `correo`)
        VALUES (%s, %s, %s, %s, %s)
        """,
        (p["codigo_propietario"], p["nombres"], p["dni"], p["telefono"], p["correo"]),
    )

    for u in SEED_DATA["users"]:
        cur.execute(
            """
            REPLACE INTO `usuario` (`id_usuario`, `nombre_usuario`, `nombre_completo`, `iniciales`, `correo`, `telefono`, `contrasena`, `rol`, `estado`, `habitacion_id`)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
            """,
            (
                u["id"],
                u["username"],
                u["name"],
                u["initials"],
                u["email"],
                u["phone"],
                u["password"],
                u["role"],
                u["status"],
                u["roomId"],
            ),
        )

    for r in SEED_DATA["rooms"]:
        cur.execute(
            """
            REPLACE INTO `habitacion` (
                `numero`, `nombre`, `titular`, `ubicacion`, `ciudad`, `direccion`,
                `precio_mensual`, `superficie`, `capacidad_personas`, `cama`, `orientacion`, `estado`,
                `entrada`, `entrada_completa`, `imagen`, `guardada`, `metro`,
                `descripcion1`, `descripcion2`
            ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
            """,
            (
                r["id"],
                r["name"],
                r["headline"],
                r["neighborhood"],
                r["city"],
                r["address"],
                r["price"],
                r["size"],
                r.get("capacity", 1),
                r["bed"],
                r["orientation"],
                r["status"],
                r["entry"],
                r["entryFull"],
                r["image"],
                r["saved"],
                r["metro"],
                r["description1"],
                r["description2"],
            ),
        )

    for t in SEED_DATA["tenants"]:
        cur.execute(
            """
            REPLACE INTO `inquilino` (`codigo_inquilino`, `nombres`, `dni`, `telefono`, `correo`, `habitacion_numero`)
            VALUES (%s, %s, %s, %s, %s, %s)
            """,
            (
                t["codigo_inquilino"],
                t["nombres"],
                t["dni"],
                t["telefono"],
                t["correo"],
                t["habitacion_numero"],
            ),
        )

    s = SEED_DATA["settings"]
    cur.execute(
        """
        REPLACE INTO `configuracion` (`id`, `nombre`, `propietario`, `direccion`, `telefono`, `correo`)
        VALUES (1, %s, %s, %s, %s, %s)
        """,
        (s["name"], s["owner"], s["address"], s["phone"], s["email"]),
    )


def fetch_full_state():
    """Lee las 13 tablas de la base de datos MySQL 'alkilix' y devuelve el estado completo del sistema."""
    conn = get_connection()
    today_iso = date.today().isoformat()
    with conn.cursor() as cur:
        cur.execute("SELECT * FROM `propietario` ORDER BY `codigo_propietario` ASC;")
        owners = [
            {
                "id": row["codigo_propietario"],
                "codigoPropietario": row["codigo_propietario"],
                "name": row["nombres"],
                "nombres": row["nombres"],
                "dni": row["dni"],
                "phone": row["telefono"],
                "telefono": row["telefono"],
                "email": row["correo"],
                "correo": row["correo"],
            }
            for row in cur.fetchall()
        ]

        cur.execute("SELECT * FROM `usuario`;")
        users = [
            {
                "id": row["id_usuario"],
                "username": row["nombre_usuario"],
                "name": row["nombre_completo"],
                "initials": row["iniciales"],
                "email": row["correo"],
                "phone": row["telefono"],
                "password": row["contrasena"],
                "registeredBy": "admin" if str(row["id_usuario"]).startswith("u-inq-") else "client",
                "role": row["rol"],
                "status": row["estado"],
                "roomId": row["habitacion_id"],
            }
            for row in cur.fetchall()
        ]

        cur.execute("SELECT * FROM `habitacion` ORDER BY `numero` ASC;")
        rooms = [
            {
                "id": row["numero"],
                "name": row["nombre"],
                "headline": row["titular"],
                "neighborhood": row["ubicacion"],
                "city": row["ciudad"],
                "address": row["direccion"],
                "price": float(row["precio_mensual"]),
                "size": int(row["superficie"]),
                "capacity": int(row.get("capacidad_personas") or 1),
                "furnished": row.get("mobiliario") or "Amoblada",
                "bathroom": row.get("tipo_bano") or "Baño privado",
                "bed": row["cama"],
                "orientation": row["orientacion"],
                "wifi": bool(row.get("wifi", 1)),
                "hotWater": bool(row.get("agua_caliente", 1)),
                "utilitiesIncluded": bool(row.get("servicios_incluidos", 1)),
                "desk": bool(row.get("escritorio", 1)),
                "closet": bool(row.get("armario", 1)),
                "kitchen": bool(row.get("cocina", 1)),
                "laundry": bool(row.get("lavanderia", 1)),
                "privateEntry": bool(row.get("entrada_independiente", 0)),
                "status": row["estado"],
                "entry": row["entrada"],
                "entryFull": row["entrada_completa"],
                "image": row["imagen"] or "room-5",
                "image2": row.get("imagen_2") or "detail",
                "image3": row.get("imagen_3") or "detail-side",
                "images": [
                    row["imagen"] or "room-5",
                    row.get("imagen_2") or "detail",
                    row.get("imagen_3") or "detail-side",
                ],
                "saved": bool(row["guardada"]),
                "metro": row["metro"],
                "description1": row["descripcion1"],
                "description2": row["descripcion2"],
            }
            for row in cur.fetchall()
        ]
        rooms_by_id = {r["id"]: r for r in rooms}

        cur.execute("SELECT * FROM `inquilino` ORDER BY `codigo_inquilino` ASC;")
        tenants = []
        for row in cur.fetchall():
            matched_user = next((u for u in users if u["email"].lower() == (row["correo"] or "").lower() and u["role"] == "client"), None)
            tenants.append(
                {
                    "id": row["codigo_inquilino"],
                    "codigoInquilino": row["codigo_inquilino"],
                    "name": row["nombres"],
                    "nombres": row["nombres"],
                    "dni": row["dni"],
                    "phone": row["telefono"],
                    "telefono": row["telefono"],
                    "email": row["correo"],
                    "correo": row["correo"],
                    "userId": matched_user["id"] if matched_user else None,
                    "roomId": row["habitacion_numero"],
                }
            )
        tenants_by_id = {t["id"]: t for t in tenants}

        cur.execute("SELECT * FROM `alquiler` ORDER BY `id_alquiler` DESC;")
        rentals = []
        for row in cur.fetchall():
            tn = tenants_by_id.get(row["codigo_inquilino"], {})
            rm = rooms_by_id.get(row["habitacion_numero"], {})
            rentals.append(
                {
                    "id": row["id_alquiler"],
                    "ownerId": row["codigo_propietario"],
                    "tenantId": row["codigo_inquilino"],
                    "tenantName": tn.get("nombres", "Vidman Roque"),
                    "tenantDni": tn.get("dni", ""),
                    "roomId": row["habitacion_numero"],
                    "roomName": rm.get("name", f"Habitación {row['habitacion_numero']}"),
                    "start": str(row["fecha_inicio"]),
                    "fechaInicio": str(row["fecha_inicio"]),
                    "end": str(row["fecha_vencimiento"]),
                    "fechaVencimiento": str(row["fecha_vencimiento"]),
                    "amount": float(row["monto_mensual"]),
                    "montoMensual": float(row["monto_mensual"]),
                    "deposit": float(row["monto_garantia"]),
                    "montoGarantia": float(row["monto_garantia"]),
                    "status": row["estado"],
                    "estado": row["estado"],
                }
            )

        cur.execute("SELECT * FROM `periodo_pago` ORDER BY `fecha_vencimiento` ASC;")
        periods = []
        for row in cur.fetchall():
            due_str = str(row["fecha_vencimiento"])
            st = row["estado"]
            if st != "Pagado" and due_str < today_iso:
                st = "Vencido"
            periods.append(
                {
                    "id": row["id_periodo"],
                    "rentalId": row["id_alquiler"],
                    "period": row["periodo"],
                    "periodo": row["periodo"],
                    "due": due_str,
                    "fechaVencimiento": due_str,
                    "amount": float(row["monto_periodo"]),
                    "montoPeriodo": float(row["monto_periodo"]),
                    "status": st,
                    "estado": st,
                }
            )
        periods_by_id = {p["id"]: p for p in periods}

        cur.execute("SELECT * FROM `pago` ORDER BY `id_pago` DESC;")
        payments = []
        for row in cur.fetchall():
            tn = tenants_by_id.get(row["codigo_inquilino"], {})
            per = periods_by_id.get(row["id_periodo"], {})
            payments.append(
                {
                    "id": row["id_pago"],
                    "periodId": row["id_periodo"],
                    "periodo": per.get("periodo", "Mensualidad"),
                    "tenantId": row["codigo_inquilino"],
                    "tenantName": tn.get("nombres", "Vidman Roque"),
                    "tenantDni": tn.get("dni", ""),
                    "userId": row["id_usuario"],
                    "amount": float(row["monto_pagado"]),
                    "montoPagado": float(row["monto_pagado"]),
                    "date": str(row["fecha_pago"]),
                    "fechaPago": str(row["fecha_pago"]),
                    "method": row["medio_pago"],
                    "medioPago": row["medio_pago"],
                    "bancoDeposito": row.get("banco_deposito") or "",
                    "operation": row["numero_operacion"],
                    "numeroOperacion": row["numero_operacion"],
                    "estadoValidacion": row.get("estado_validacion") or "Validado",
                }
            )

        cur.execute("SELECT * FROM `comprobante_pago` ORDER BY `id_comprobante` DESC;")
        receipts = [
            {
                "id": row["id_comprobante"],
                "paymentId": row["id_pago"],
                "type": row["tipo"],
                "tipo": row["tipo"],
                "series": row["serie"],
                "serie": row["serie"],
                "correlative": int(row["numero_correlativo"]),
                "numeroCorrelativo": int(row["numero_correlativo"]),
                "number": f"{row['serie']}-{int(row['numero_correlativo']):06d}",
                "numero": f"{row['serie']}-{int(row['numero_correlativo']):06d}",
                "issuedAt": str(row["fecha_emision"]),
                "fechaEmision": str(row["fecha_emision"]),
                "total": float(row["monto_total"]),
                "montoTotal": float(row["monto_total"]),
                "tax": float(row["impuesto"]),
                "impuesto": float(row["impuesto"]),
                "document": row["documento_tributario"],
                "documentoTributario": row["documento_tributario"],
                "receiver": row["razon_social"],
                "razonSocial": row["razon_social"],
            }
            for row in cur.fetchall()
        ]

        cur.execute("SELECT * FROM `solicitud_contacto` ORDER BY `id_solicitud` DESC;")
        requests_list = []
        for row in cur.fetchall():
            try:
                act = json.loads(row["actividad"]) if row["actividad"] else []
            except Exception:
                act = [row["actividad"]] if row["actividad"] else []
            requests_list.append(
                {
                    "id": row["codigo"],
                    "name": row["nombre"],
                    "email": row["correo"],
                    "phone": row["telefono"],
                    "roomId": row["habitacion_numero"],
                    "status": row["estado"],
                    "date": row["fecha_solicitud"],
                    "entry": row["entrada_prevista"],
                    "stay": row["estancia"],
                    "nextStep": row["proximo_paso"],
                    "about": row["consulta"],
                    "visitDate": row["fecha_visita"] or "",
                    "adminReply": row.get("respuesta_admin") or "",
                    "attended": bool(row.get("atendida", 0)),
                    "activity": act,
                }
            )

        cur.execute("SELECT * FROM `observacion` ORDER BY `id_observacion` DESC;")
        observations = [
            {
                "id": row["id_observacion"],
                "roomId": row["habitacion_numero"],
                "roomName": rooms_by_id.get(row["habitacion_numero"], {}).get("name"),
                "tenantId": row["codigo_inquilino"],
                "tenantName": tenants_by_id.get(row["codigo_inquilino"], {}).get("nombres"),
                "date": str(row["fecha"]),
                "fecha": str(row["fecha"]),
                "description": row["descripcion"],
                "descripcion": row["descripcion"],
                "leido": bool(row.get("leido", 0)),
            }
            for row in cur.fetchall()
        ]

        cur.execute("SELECT * FROM `falta_incumplimiento` ORDER BY `id_falta` DESC;")
        incidents = [
            {
                "id": row["id_falta"],
                "tenantId": row["codigo_inquilino"],
                "tenantName": tenants_by_id.get(row["codigo_inquilino"], {}).get("nombres", "Vidman Roque"),
                "tenantDni": tenants_by_id.get(row["codigo_inquilino"], {}).get("dni", ""),
                "date": str(row["fecha"]),
                "fecha": str(row["fecha"]),
                "type": row["tipo_falta"],
                "tipoFalta": row["tipo_falta"],
                "description": row["descripcion"],
                "descripcion": row["descripcion"],
                "leido": bool(row.get("leido", 0)),
            }
            for row in cur.fetchall()
        ]

        cur.execute("SELECT * FROM `reporte` ORDER BY `id_reporte` DESC;")
        reports = [
            {
                "id": row["id_reporte"],
                "userId": row["id_usuario"],
                "type": row["tipo"],
                "tipo": row["tipo"],
                "start": str(row["fecha_inicio"]),
                "fechaInicio": str(row["fecha_inicio"]),
                "end": str(row["fecha_fin"]),
                "fechaFin": str(row["fecha_fin"]),
                "format": row["formato"],
                "formato": row["formato"],
                "generatedAt": str(row["fecha_generacion"]),
                "fechaGeneracion": str(row["fecha_generacion"]),
            }
            for row in cur.fetchall()
        ]

        cur.execute("SELECT * FROM `configuracion` WHERE `id` = 1;")
        cfg = cur.fetchone() or {}
        owner_row = owners[0] if owners else {}
        settings = {
            "name": cfg.get("nombre", "AlkiLix"),
            "owner": owner_row.get("name") or cfg.get("propietario", "Vidman Roque"),
            "dni": owner_row.get("dni", "73623200"),
            "address": cfg.get("direccion", "Av. Floral · Av. Sesquicentenario · Puno"),
            "phone": owner_row.get("phone") or cfg.get("telefono", "999000000"),
            "email": owner_row.get("email") or cfg.get("correo", "vidman.roque@alkilix.com"),
            "tiktokUrl": cfg.get("tiktok_url") or "https://www.tiktok.com/",
            "facebookUrl": cfg.get("facebook_url") or "https://www.facebook.com/",
            "gmailUser": cfg.get("gmail_user") or os.environ.get("GMAIL_USER", ""),
            "gmailConfigured": bool(
                (cfg.get("gmail_user") and cfg.get("gmail_app_password"))
                or (os.environ.get("GMAIL_USER") and os.environ.get("GMAIL_APP_PASSWORD"))
                or os.path.exists(os.path.join(BASE_DIR, "token.json"))
            ),
        }

    conn.close()
    return {
        "version": 4,
        "owners": owners,
        "users": users,
        "rooms": rooms,
        "tenants": tenants,
        "rentals": rentals,
        "periods": periods,
        "payments": payments,
        "receipts": receipts,
        "requests": requests_list,
        "observations": observations,
        "incidents": incidents,
        "reports": reports,
        "settings": settings,
    }


@app.after_request
def add_no_cache_headers(response):
    if request.path.startswith(("/api/", "/js/", "/css/")):
        response.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, max-age=0"
    return response


# ==================== RUTAS DE PÁGINAS Y ARCHIVOS ESTÁTICOS ====================
@app.route("/")
@app.route("/index.html")
def serve_index():
    folder = TEMPLATE_DIR if os.path.exists(os.path.join(TEMPLATE_DIR, "index.html")) else BASE_DIR
    return send_from_directory(folder, "index.html")


@app.route("/admin")
@app.route("/admin.html")
def serve_admin():
    return redirect("/#login")


@app.route("/css/<path:filename>")
def serve_css(filename):
    return send_from_directory(os.path.join(BASE_DIR, "css"), filename)


@app.route("/js/<path:filename>")
def serve_js(filename):
    return send_from_directory(os.path.join(BASE_DIR, "js"), filename)


@app.route("/assets/<path:filename>")
def serve_assets(filename):
    return send_from_directory(os.path.join(BASE_DIR, "assets"), filename)


@app.route("/logo/<path:filename>")
def serve_logo(filename):
    return send_from_directory(os.path.join(BASE_DIR, "logo"), filename)


# ==================== API REST (CU-01 a CU-15) ====================
@app.route("/api/state", methods=["GET"])
def api_get_state():
    return jsonify(fetch_full_state())


# CU-14: Acceso único por roles gestionados por el Superadmin
@app.route("/api/login", methods=["POST"])
def api_login():
    body = request.get_json(silent=True) or {}
    email = str(body.get("email") or "").strip().lower()
    password = str(body.get("password") or "").strip()

    conn = get_connection()
    with conn.cursor() as cur:
        user_row = None
        if email:
            cur.execute(
                "SELECT * FROM `usuario` WHERE LOWER(`correo`) = %s OR LOWER(`nombre_usuario`) = %s OR LOWER(`nombre_completo`) = %s LIMIT 1;",
                (email, email, email),
            )
            user_row = cur.fetchone()
        if not user_row and password:
            cur.execute(
                """
                SELECT u.* FROM `usuario` u
                INNER JOIN `inquilino` i ON LOWER(i.`correo`) = LOWER(u.`correo`)
                WHERE i.`dni` = %s LIMIT 1;
                """,
                (password,),
            )
            user_row = cur.fetchone()
    conn.close()

    if not user_row:
        return jsonify({"ok": False, "error": "Correo o usuario no registrado en AlkiLix."}), 404
    stored_pass = str(user_row.get("contrasena") or "").strip()
    if stored_pass and stored_pass != "libre" and password != stored_pass:
        return jsonify({"ok": False, "error": "Contraseña incorrecta. Verifica tus credenciales o usa «¿Olvidaste tu contraseña?»."}), 401
    if str(user_row.get("estado") or "Activo").lower() != "activo":
        return jsonify({"ok": False, "error": "Tu acceso está inactivo. Contacta al Superadmin."}), 403

    role = user_row["rol"]
    if user_row["id_usuario"] == "u-vidman-admin" and role == "admin":
        role = "superadmin"

    return jsonify(
        {
            "ok": True,
            "id": user_row["id_usuario"],
            "name": user_row["nombre_completo"],
            "initials": user_row["iniciales"],
            "email": user_row["correo"],
            "phone": user_row["telefono"],
            "role": role,
            "status": user_row["estado"],
            "roomId": user_row["habitacion_id"],
        }
    )


@app.route("/api/users/<user_id>/role", methods=["PATCH"])
def api_update_user_role(user_id):
    body = request.get_json(silent=True) or {}
    new_role = str(body.get("role") or "client").strip().lower()
    if new_role not in ("admin", "client"):
        return jsonify({"ok": False, "error": "Rol no válido (usa admin o client)."}), 400
    if str(user_id) == "u-vidman-admin":
        return jsonify({"ok": False, "error": "No se puede cambiar el rol del Superadmin principal."}), 400

    conn = get_connection()
    with conn.cursor() as cur:
        cur.execute("UPDATE `usuario` SET `rol` = %s WHERE `id_usuario` = %s;", (new_role, str(user_id)))
    conn.close()
    return jsonify({"ok": True, "state": fetch_full_state()})


@app.route("/api/users/<user_id>/status", methods=["PATCH"])
def api_update_user_status(user_id):
    body = request.get_json(silent=True) or {}
    new_status = str(body.get("status") or "Activo").strip()
    if new_status not in ("Activo", "Inactivo"):
        return jsonify({"ok": False, "error": "Estado no válido."}), 400
    if str(user_id) == "u-vidman-admin":
        return jsonify({"ok": False, "error": "No se puede desactivar al Superadmin principal."}), 400

    conn = get_connection()
    with conn.cursor() as cur:
        cur.execute("UPDATE `usuario` SET `estado` = %s WHERE `id_usuario` = %s;", (new_status, str(user_id)))
    conn.close()
    return jsonify({"ok": True, "state": fetch_full_state()})


@app.route("/api/register", methods=["POST"])
def api_register():
    body = request.get_json(silent=True) or {}
    first = str(body.get("name") or "").strip()
    last = str(body.get("lastname") or "").strip()
    full_name = f"{first} {last}".strip() or "Vidman Roque"
    email = str(body.get("email") or "").strip().lower() or f"usuario{int(datetime.now().timestamp())}@alkilix.com"
    phone = str(body.get("phone") or "999000000").strip()
    dni = str(body.get("dni") or f"{int(datetime.now().timestamp()) % 100000000:08d}").strip()
    password = str(body.get("password") or "libre")
    initials = "".join(part[0].upper() for part in full_name.split()[:2] if part) or "VR"
    user_id = f"u-{int(datetime.now().timestamp())}"

    conn = get_connection()
    with conn.cursor() as cur:
        cur.execute("SELECT * FROM `usuario` WHERE LOWER(`correo`) = %s LIMIT 1;", (email,))
        existing = cur.fetchone()
        if existing:
            user_id = existing["id_usuario"]
        else:
            cur.execute(
                """
                INSERT INTO `usuario` (`id_usuario`, `nombre_usuario`, `nombre_completo`, `iniciales`, `correo`, `telefono`, `contrasena`, `rol`, `estado`, `habitacion_id`)
                VALUES (%s, %s, %s, %s, %s, %s, %s, 'client', 'Activo', NULL)
                """,
                (user_id, email.split("@")[0], full_name, initials, email, phone, password),
            )
            cur.execute("SELECT `codigo_inquilino` FROM `inquilino` WHERE `dni` = %s OR LOWER(`correo`) = %s LIMIT 1;", (dni, email))
            if not cur.fetchone():
                cur.execute(
                    """
                    INSERT INTO `inquilino` (`nombres`, `dni`, `telefono`, `correo`, `habitacion_numero`)
                    VALUES (%s, %s, %s, %s, NULL)
                    """,
                    (full_name, dni, phone, email),
                )
    conn.close()
    return jsonify({"userId": user_id, "state": fetch_full_state()})


@app.route("/api/auth/forgot-password", methods=["POST"])
def api_forgot_password():
    """Genera y envía por correo un código temporal de 6 dígitos para restablecer la contraseña."""
    body = request.get_json(silent=True) or {}
    email = str(body.get("email") or "").strip().lower()
    if not email or "@" not in email:
        return jsonify({"ok": False, "error": "Ingresa un correo electrónico válido."}), 400

    conn = get_connection()
    with conn.cursor() as cur:
        cur.execute("SELECT * FROM `usuario` WHERE LOWER(`correo`) = %s LIMIT 1;", (email,))
        u = cur.fetchone()
        if not u:
            conn.close()
            return jsonify({"ok": False, "error": "No encontramos ninguna cuenta registrada con ese correo electrónico."}), 404

        code = f"{random.randint(100000, 999999)}"
        expires = (datetime.now() + timedelta(minutes=15)).strftime("%Y-%m-%d %H:%M:%S")
        cur.execute(
            "UPDATE `usuario` SET `codigo_recuperacion` = %s, `recuperacion_expira` = %s WHERE `id_usuario` = %s;",
            (code, expires, u["id_usuario"]),
        )
    conn.close()

    subject = "AlkiLix · Código de recuperación de contraseña"
    msg = (
        f"Hola {u['nombre_completo']},\n\n"
        f"Recibimos una solicitud para restablecer tu contraseña en AlkiLix.\n"
        f"Tu código de verificación de 6 dígitos es:\n\n"
        f"    {code}\n\n"
        f"Este código es válido durante 15 minutos.\n\n"
        f"Si no solicitaste este cambio, puedes ignorar este mensaje.\n\n"
        f"Saludos,\nAlkiLix"
    )
    sent, detail = send_via_gmail(u["correo"], subject, msg)
    if sent:
        return jsonify({
            "ok": True,
            "sentByEmail": True,
            "message": f"Enviamos un código de 6 dígitos a {u['correo']}. Revisa tu bandeja de entrada o carpeta de spam.",
        })
    return jsonify({
        "ok": False,
        "needsIdentityFallback": True,
        "error": "El envío automático por correo no está configurado en este entorno. Usa la opción «Verificar con DNI o Teléfono» para restablecer tu contraseña de inmediato.",
    }), 200


@app.route("/api/auth/reset-password", methods=["POST"])
def api_reset_password():
    """Restablece la contraseña validando el código enviado al correo o el DNI/teléfono registrado."""
    body = request.get_json(silent=True) or {}
    email = str(body.get("email") or "").strip().lower()
    mode = str(body.get("mode") or "identity").strip().lower()
    code = str(body.get("code") or "").strip()
    verification = re.sub(r"\D", "", str(body.get("verification") or ""))
    new_password = str(body.get("newPassword") or "").strip()
    confirm_password = str(body.get("confirmPassword") or new_password).strip()

    if not email or "@" not in email:
        return jsonify({"ok": False, "error": "Ingresa tu correo electrónico registrado."}), 400
    if len(new_password) < 4:
        return jsonify({"ok": False, "error": "La nueva contraseña debe tener al menos 4 caracteres."}), 400
    if new_password != confirm_password:
        return jsonify({"ok": False, "error": "Las contraseñas ingresadas no coinciden."}), 400

    conn = get_connection()
    with conn.cursor() as cur:
        cur.execute("SELECT * FROM `usuario` WHERE LOWER(`correo`) = %s LIMIT 1;", (email,))
        u = cur.fetchone()
        if not u:
            conn.close()
            return jsonify({"ok": False, "error": "No existe una cuenta registrada con ese correo electrónico."}), 404

        if mode == "code":
            saved_code = str(u.get("codigo_recuperacion") or "").strip()
            exp_raw = str(u.get("recuperacion_expira") or "").strip()
            now_str = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
            if not saved_code or not code or code != saved_code:
                conn.close()
                return jsonify({"ok": False, "error": "El código de verificación es incorrecto."}), 400
            if exp_raw and exp_raw < now_str:
                conn.close()
                return jsonify({"ok": False, "error": "El código ha expirado. Solicita uno nuevo o verifica con tu DNI/Teléfono."}), 400
        else:
            if len(verification) < 6:
                conn.close()
                return jsonify({"ok": False, "error": "Ingresa tu DNI (8 dígitos) o tu número de teléfono registrado."}), 400

            candidates = set()
            u_phone = re.sub(r"\D", "", str(u.get("telefono") or ""))
            if u_phone:
                candidates.add(u_phone)
                if len(u_phone) >= 9:
                    candidates.add(u_phone[-9:])

            cur.execute("SELECT `dni`, `telefono` FROM `inquilino` WHERE LOWER(`correo`) = %s;", (email,))
            for inq in cur.fetchall():
                d = re.sub(r"\D", "", str(inq.get("dni") or ""))
                ph = re.sub(r"\D", "", str(inq.get("telefono") or ""))
                if d:
                    candidates.add(d)
                if ph:
                    candidates.add(ph)
                    if len(ph) >= 9:
                        candidates.add(ph[-9:])

            if u["id_usuario"] == "u-vidman-admin" or u.get("rol") in ("admin", "superadmin"):
                cur.execute("SELECT `dni`, `telefono` FROM `propietario`;")
                for pr in cur.fetchall():
                    d = re.sub(r"\D", "", str(pr.get("dni") or ""))
                    ph = re.sub(r"\D", "", str(pr.get("telefono") or ""))
                    if d:
                        candidates.add(d)
                    if ph:
                        candidates.add(ph)
                        if len(ph) >= 9:
                            candidates.add(ph[-9:])

            ver_tail9 = verification[-9:] if len(verification) >= 9 else verification
            if verification not in candidates and ver_tail9 not in candidates:
                conn.close()
                return jsonify({"ok": False, "error": "El DNI o teléfono ingresado no coincide con los datos registrados en tu cuenta."}), 401

        cur.execute(
            "UPDATE `usuario` SET `contrasena` = %s, `codigo_recuperacion` = NULL, `recuperacion_expira` = NULL WHERE `id_usuario` = %s;",
            (new_password, u["id_usuario"]),
        )
    conn.close()
    return jsonify({
        "ok": True,
        "email": u["correo"],
        "message": "¡Contraseña restablecida con éxito! Ya puedes iniciar sesión con tu nueva contraseña.",
        "state": fetch_full_state(),
    })


# CU-01: Registrar / Actualizar Propietario
@app.route("/api/owners", methods=["POST"])
def api_save_owner():
    body = request.get_json(silent=True) or {}
    name = str(body.get("nombres") or body.get("owner") or body.get("name") or "Vidman Roque").strip()
    dni = str(body.get("dni") or "73623200").strip()
    phone = str(body.get("telefono") or body.get("phone") or "999000000").strip()
    email = str(body.get("correo") or body.get("email") or "vidman.roque@alkilix.com").strip()
    res_name = str(body.get("name") or "AlkiLix").strip()
    address = str(body.get("address") or "Av. Floral · Av. Sesquicentenario · Puno").strip()
    tiktok_url = body.get("tiktokUrl")
    facebook_url = body.get("facebookUrl")

    conn = get_connection()
    with conn.cursor() as cur:
        cur.execute("SELECT `codigo_propietario` FROM `propietario` LIMIT 1;")
        row = cur.fetchone()
        if row:
            cur.execute(
                """
                UPDATE `propietario`
                SET `nombres` = %s, `dni` = %s, `telefono` = %s, `correo` = %s
                WHERE `codigo_propietario` = %s;
                """,
                (name, dni, phone, email, row["codigo_propietario"]),
            )
        else:
            cur.execute(
                """
                INSERT INTO `propietario` (`nombres`, `dni`, `telefono`, `correo`)
                VALUES (%s, %s, %s, %s);
                """,
                (name, dni, phone, email),
            )
        cur.execute(
            """
            UPDATE `configuracion`
            SET `nombre` = %s, `propietario` = %s, `direccion` = %s, `telefono` = %s, `correo` = %s
            WHERE `id` = 1;
            """,
            (res_name, name, address, phone, email),
        )
        if tiktok_url is not None:
            cur.execute("UPDATE `configuracion` SET `tiktok_url` = %s WHERE `id` = 1;", (str(tiktok_url).strip() or "https://www.tiktok.com/",))
        if facebook_url is not None:
            cur.execute("UPDATE `configuracion` SET `facebook_url` = %s WHERE `id` = 1;", (str(facebook_url).strip() or "https://www.facebook.com/",))
    conn.close()
    return jsonify({"ok": True, "state": fetch_full_state()})


# CU-02: Gestionar Habitaciones (incluye subida de imagen)
@app.route("/api/rooms/upload-image", methods=["POST"])
def api_upload_room_image():
    file = request.files.get("image")
    if not file or not file.filename:
        return jsonify({"ok": False, "error": "No se seleccionó ninguna imagen."}), 400
    ext = os.path.splitext(file.filename)[1].lower()
    if ext not in (".jpg", ".jpeg", ".png", ".webp", ".gif"):
        return jsonify({"ok": False, "error": "Formato no permitido. Usa JPG, PNG o WEBP."}), 400

    upload_dir = os.path.join(BASE_DIR, "assets", "uploads")
    os.makedirs(upload_dir, exist_ok=True)
    safe_name = f"room-{int(datetime.now().timestamp() * 1000)}{ext}"
    file.save(os.path.join(upload_dir, safe_name))
    return jsonify({"ok": True, "image": f"uploads/{safe_name}"})


@app.route("/api/rooms", methods=["POST"])
def api_save_room():
    body = request.get_json(silent=True) or {}
    room_id = str(body.get("id") or "").strip()
    name = str(body.get("name") or f"Habitación {room_id}").strip()
    hood = str(body.get("neighborhood") or "Av. Floral").strip()
    price = float(body.get("price") or 200)
    if price < 200:
        return jsonify({"ok": False, "error": "El precio mensual de la habitación debe ser desde S/ 200."}), 400
    size = int(body.get("size") or 16)
    capacity = int(body.get("capacity") or 1)
    if capacity < 1:
        return jsonify({"ok": False, "error": "La capacidad de la habitación debe ser de al menos 1 persona."}), 400

    def to_bool(val, default=True):
        if val is None:
            return 1 if default else 0
        if isinstance(val, bool):
            return 1 if val else 0
        s = str(val).strip().lower()
        if s in ("0", "false", "no", "off", ""):
            return 0
        return 1

    furnished = str(body.get("furnished") or "Amoblada").strip() or "Amoblada"
    bathroom = str(body.get("bathroom") or "Baño privado").strip() or "Baño privado"
    default_bed = "Sin cama" if furnished == "Sin amoblar" else ("Cama doble" if capacity >= 2 else "Cama plaza y media")
    bed = str(body.get("bed") or default_bed).strip() or default_bed
    orientation = str(body.get("orientation") or "Exterior").strip() or "Exterior"
    wifi = to_bool(body.get("wifi"), True)
    hot_water = to_bool(body.get("hotWater"), True)
    utilities_included = to_bool(body.get("utilitiesIncluded"), True)
    desk = to_bool(body.get("desk"), furnished != "Sin amoblar")
    closet = to_bool(body.get("closet"), furnished != "Sin amoblar")
    kitchen = to_bool(body.get("kitchen"), True)
    laundry = to_bool(body.get("laundry"), True)
    private_entry = to_bool(body.get("privateEntry"), False)

    status = str(body.get("status") or "Disponible").strip()
    entry = str(body.get("entry") or "Inmediata").strip()
    image = str(body.get("image") or "room-5").strip() or "room-5"
    image2 = str(body.get("image2") or "detail").strip() or "detail"
    image3 = str(body.get("image3") or "detail-side").strip() or "detail-side"
    metro = str(body.get("metro") or f"Cerca a la UNA Puno · {hood}").strip() or f"Cerca a la UNA Puno · {hood}"

    auto_desc1 = (
        f"Habitación {orientation.lower()} ({furnished.lower()}, {bathroom.lower()}) en {hood}, "
        f"con capacidad para hasta {capacity} {'persona' if capacity == 1 else 'personas'}."
    )
    desc1 = str(body.get("description1") or "").strip() or auto_desc1
    extras_txt = []
    if wifi:
        extras_txt.append("Wi-Fi de alta velocidad")
    if hot_water:
        extras_txt.append("agua caliente 24 h")
    if kitchen:
        extras_txt.append("acceso a cocina")
    if laundry:
        extras_txt.append("lavandería")
    if private_entry:
        extras_txt.append("entrada independiente")
    desc2 = (
        f"Incluye {', '.join(extras_txt)}."
        if extras_txt
        else "Ubicada en zona tranquila y segura de Puno, ideal para estudiar o trabajar."
    )
    headline = f"{name} · {furnished} con {bathroom.lower()}"

    conn = get_connection()
    with conn.cursor() as cur:
        cur.execute("SELECT `numero` FROM `habitacion` WHERE `numero` = %s;", (room_id,))
        if cur.fetchone():
            cur.execute(
                """
                UPDATE `habitacion`
                SET `nombre` = %s, `titular` = %s, `ubicacion` = %s, `precio_mensual` = %s,
                    `superficie` = %s, `capacidad_personas` = %s, `mobiliario` = %s, `tipo_bano` = %s,
                    `cama` = %s, `orientacion` = %s, `wifi` = %s, `agua_caliente` = %s,
                    `servicios_incluidos` = %s, `escritorio` = %s, `armario` = %s,
                    `cocina` = %s, `lavanderia` = %s, `entrada_independiente` = %s,
                    `estado` = %s, `entrada` = %s, `entrada_completa` = %s,
                    `imagen` = %s, `imagen_2` = %s, `imagen_3` = %s,
                    `metro` = %s, `descripcion1` = %s, `descripcion2` = %s
                WHERE `numero` = %s;
                """,
                (
                    name, headline, hood, price, size, capacity, furnished, bathroom,
                    bed, orientation, wifi, hot_water, utilities_included, desk, closet,
                    kitchen, laundry, private_entry, status, entry, entry,
                    image, image2, image3, metro, desc1, desc2, room_id,
                ),
            )
        else:
            cur.execute(
                """
                INSERT INTO `habitacion` (
                    `numero`, `nombre`, `titular`, `ubicacion`, `ciudad`, `direccion`,
                    `precio_mensual`, `superficie`, `capacidad_personas`, `mobiliario`, `tipo_bano`,
                    `cama`, `orientacion`, `wifi`, `agua_caliente`, `servicios_incluidos`,
                    `escritorio`, `armario`, `cocina`, `lavanderia`, `entrada_independiente`,
                    `estado`, `entrada`, `entrada_completa`,
                    `imagen`, `imagen_2`, `imagen_3`, `guardada`, `metro`,
                    `descripcion1`, `descripcion2`
                ) VALUES (
                    %s, %s, %s, %s, 'Puno', %s,
                    %s, %s, %s, %s, %s,
                    %s, %s, %s, %s, %s,
                    %s, %s, %s, %s, %s,
                    %s, %s, %s,
                    %s, %s, %s, 0, %s,
                    %s, %s
                )
                """,
                (
                    room_id, name, headline, hood,
                    f"Jr. Universitario, {hood} · Puno · Habitación {room_id}",
                    price, size, capacity, furnished, bathroom,
                    bed, orientation, wifi, hot_water, utilities_included,
                    desk, closet, kitchen, laundry, private_entry,
                    status, entry, entry,
                    image, image2, image3, metro,
                    desc1, desc2,
                ),
            )
    conn.close()
    return jsonify({"roomId": room_id, "state": fetch_full_state()})


@app.route("/api/rooms/<room_id>/status", methods=["PATCH"])
def api_change_room_status(room_id):
    body = request.get_json(silent=True) or {}
    status = str(body.get("status") or "Disponible")
    entry_map = {
        "Disponible": "Inmediata",
        "Reservada": "Reserva activa",
        "Ocupada": "Alquiler vigente",
        "En mantenimiento": "Revisión programada",
    }
    entry = entry_map.get(status, "Disponible")
    conn = get_connection()
    with conn.cursor() as cur:
        cur.execute(
            "UPDATE `habitacion` SET `estado` = %s, `entrada` = %s WHERE `numero` = %s;",
            (status, entry, str(room_id)),
        )
    conn.close()
    return jsonify({"state": fetch_full_state()})


@app.route("/api/rooms/<room_id>/toggle-saved", methods=["POST"])
def api_toggle_saved(room_id):
    conn = get_connection()
    with conn.cursor() as cur:
        cur.execute("UPDATE `habitacion` SET `guardada` = NOT `guardada` WHERE `numero` = %s;", (str(room_id),))
        cur.execute("SELECT `guardada` FROM `habitacion` WHERE `numero` = %s;", (str(room_id),))
        row = cur.fetchone()
    conn.close()
    return jsonify({"saved": bool(row and row["guardada"]), "state": fetch_full_state()})


# CU-03: Registrar y Eliminar Inquilino / Cliente
@app.route("/api/tenants", methods=["POST"])
def api_create_tenant():
    body = request.get_json(silent=True) or {}
    name = str(body.get("nombres") or body.get("name") or "").strip()
    dni = str(body.get("dni") or "").strip()
    phone = str(body.get("telefono") or body.get("phone") or "").strip()
    email = str(body.get("correo") or body.get("email") or "").strip().lower()
    room_id = body.get("roomId") or None

    if not name or not dni.isdigit() or len(dni) != 8:
        return jsonify({"ok": False, "error": "Ingrese nombres completos y un DNI válido de 8 dígitos."}), 400

    conn = get_connection()
    with conn.cursor() as cur:
        cur.execute("SELECT `codigo_inquilino` FROM `inquilino` WHERE `dni` = %s LIMIT 1;", (dni,))
        if cur.fetchone():
            conn.close()
            return jsonify({"ok": False, "error": "El inquilino con ese DNI ya se encuentra registrado."}), 400
        cur.execute(
            """
            INSERT INTO `inquilino` (`nombres`, `dni`, `telefono`, `correo`, `habitacion_numero`)
            VALUES (%s, %s, %s, %s, %s)
            """,
            (name, dni, phone, email, room_id),
        )
        tenant_id = cur.lastrowid
        if room_id:
            cur.execute("UPDATE `habitacion` SET `estado` = 'Ocupada', `entrada` = 'Alquiler vigente' WHERE `numero` = %s;", (str(room_id),))
        initials = "".join(p[0].upper() for p in name.split()[:2] if p) or "IN"
        user_id = f"u-inq-{tenant_id}"
        cur.execute(
            """
            INSERT IGNORE INTO `usuario` (`id_usuario`, `nombre_usuario`, `nombre_completo`, `iniciales`, `correo`, `telefono`, `contrasena`, `rol`, `estado`, `habitacion_id`)
            VALUES (%s, %s, %s, %s, %s, %s, %s, 'client', 'Activo', %s)
            """,
            (user_id, email.split("@")[0] if "@" in email else dni, name, initials, email, phone, dni or "libre", room_id),
        )
    conn.close()
    return jsonify({"ok": True, "tenantId": tenant_id, "state": fetch_full_state()})


@app.route("/api/tenants/<int:tenant_id>", methods=["DELETE"])
def api_delete_tenant(tenant_id):
    conn = get_connection()
    with conn.cursor() as cur:
        cur.execute("SELECT `correo`, `habitacion_numero` FROM `inquilino` WHERE `codigo_inquilino` = %s;", (tenant_id,))
        row = cur.fetchone()
        cur.execute("DELETE FROM `comprobante_pago` WHERE `id_pago` IN (SELECT `id_pago` FROM `pago` WHERE `codigo_inquilino` = %s);", (tenant_id,))
        cur.execute("DELETE FROM `pago` WHERE `codigo_inquilino` = %s;", (tenant_id,))
        cur.execute("DELETE FROM `periodo_pago` WHERE `id_alquiler` IN (SELECT `id_alquiler` FROM `alquiler` WHERE `codigo_inquilino` = %s);", (tenant_id,))
        cur.execute("DELETE FROM `alquiler` WHERE `codigo_inquilino` = %s;", (tenant_id,))
        cur.execute("DELETE FROM `observacion` WHERE `codigo_inquilino` = %s;", (tenant_id,))
        cur.execute("DELETE FROM `falta_incumplimiento` WHERE `codigo_inquilino` = %s;", (tenant_id,))
        cur.execute("DELETE FROM `inquilino` WHERE `codigo_inquilino` = %s;", (tenant_id,))
        if row and row.get("correo"):
            cur.execute("DELETE FROM `usuario` WHERE `correo` = %s AND `rol` NOT IN ('admin', 'superadmin') AND `id_usuario` != 'u-vidman-admin';", (row["correo"],))
        if row and row.get("habitacion_numero"):
            cur.execute("UPDATE `habitacion` SET `estado` = 'Disponible', `entrada` = 'Inmediata' WHERE `numero` = %s;", (row["habitacion_numero"],))
    conn.close()
    return jsonify({"deleted": tenant_id, "state": fetch_full_state()})


@app.route("/api/users/<user_id>", methods=["DELETE"])
def api_delete_user(user_id):
    if str(user_id) == "u-vidman-admin":
        return jsonify({"ok": False, "error": "No se puede eliminar al Superadmin principal."}), 400
    conn = get_connection()
    with conn.cursor() as cur:
        cur.execute("SELECT `correo`, `rol` FROM `usuario` WHERE `id_usuario` = %s;", (str(user_id),))
        row = cur.fetchone()
        if row and row.get("rol") in ("admin", "superadmin"):
            conn.close()
            return jsonify({"ok": False, "error": "No se puede eliminar una cuenta con rol Administrador."}), 400
        if row and row.get("correo"):
            cur.execute("SELECT `codigo_inquilino`, `habitacion_numero` FROM `inquilino` WHERE `correo` = %s;", (row["correo"],))
            t_rows = cur.fetchall()
            for tr in t_rows:
                tid = tr["codigo_inquilino"]
                cur.execute("DELETE FROM `comprobante_pago` WHERE `id_pago` IN (SELECT `id_pago` FROM `pago` WHERE `codigo_inquilino` = %s);", (tid,))
                cur.execute("DELETE FROM `pago` WHERE `codigo_inquilino` = %s;", (tid,))
                cur.execute("DELETE FROM `periodo_pago` WHERE `id_alquiler` IN (SELECT `id_alquiler` FROM `alquiler` WHERE `codigo_inquilino` = %s);", (tid,))
                cur.execute("DELETE FROM `alquiler` WHERE `codigo_inquilino` = %s;", (tid,))
                cur.execute("DELETE FROM `observacion` WHERE `codigo_inquilino` = %s;", (tid,))
                cur.execute("DELETE FROM `falta_incumplimiento` WHERE `codigo_inquilino` = %s;", (tid,))
                if tr.get("habitacion_numero"):
                    cur.execute("UPDATE `habitacion` SET `estado` = 'Disponible', `entrada` = 'Inmediata' WHERE `numero` = %s;", (tr["habitacion_numero"],))
            cur.execute("DELETE FROM `inquilino` WHERE `correo` = %s;", (row["correo"],))
        cur.execute("DELETE FROM `pago` WHERE `id_usuario` = %s;", (str(user_id),))
        cur.execute("DELETE FROM `reporte` WHERE `id_usuario` = %s;", (str(user_id),))
        cur.execute("DELETE FROM `usuario` WHERE `id_usuario` = %s AND `rol` NOT IN ('admin', 'superadmin');", (str(user_id),))
    conn.close()
    return jsonify({"deleted": str(user_id), "state": fetch_full_state()})


# CU-04: Registrar Alquiler (con generación de Períodos de Pago por composición ♦)
@app.route("/api/rentals", methods=["POST"])
def api_create_rental():
    body = request.get_json(silent=True) or {}
    tenant_id = int(body.get("tenantId") or 1)
    room_id = str(body.get("roomId") or "").strip()
    start_str = str(body.get("fechaInicio") or body.get("start") or date.today().isoformat()).strip()
    end_str = str(body.get("fechaVencimiento") or body.get("end") or "2027-02-28").strip()
    amount = float(body.get("montoMensual") or body.get("amount") or 200)
    deposit = float(body.get("montoGarantia") or body.get("deposit") or amount)
    if not room_id or end_str <= start_str:
        return jsonify({"ok": False, "error": "Verifique la habitación seleccionada y que la fecha de vencimiento sea posterior al inicio."}), 400
    if amount < 200:
        return jsonify({"ok": False, "error": "La mensualidad del alquiler debe ser desde S/ 200."}), 400

    conn = get_connection()
    with conn.cursor() as cur:
        cur.execute("SELECT `estado` FROM `habitacion` WHERE `numero` = %s LIMIT 1;", (room_id,))
        rm_row = cur.fetchone()
        if not rm_row or rm_row["estado"] != "Disponible":
            conn.close()
            return jsonify({"ok": False, "error": "La habitación seleccionada no está disponible para alquilar."}), 400
        cur.execute(
            """
            INSERT INTO `alquiler` (`codigo_propietario`, `codigo_inquilino`, `habitacion_numero`, `fecha_inicio`, `fecha_vencimiento`, `monto_mensual`, `monto_garantia`, `estado`)
            VALUES (1, %s, %s, %s, %s, %s, %s, 'Vigente')
            """,
            (tenant_id, room_id, start_str, end_str, amount, deposit),
        )
        rental_id = cur.lastrowid
        cur.execute(
            "UPDATE `habitacion` SET `estado` = 'Ocupada', `entrada` = %s WHERE `numero` = %s;",
            (f"Fin: {end_str}", room_id),
        )
        cur.execute(
            "UPDATE `inquilino` SET `habitacion_numero` = %s WHERE `codigo_inquilino` = %s;",
            (room_id, tenant_id),
        )
        cur.execute("SELECT `correo` FROM `inquilino` WHERE `codigo_inquilino` = %s;", (tenant_id,))
        t_row = cur.fetchone()
        if t_row and t_row.get("correo"):
            cur.execute(
                "UPDATE `usuario` SET `habitacion_id` = %s WHERE `correo` = %s;",
                (room_id, t_row["correo"]),
            )
        generate_monthly_periods(cur, rental_id, start_str, end_str, amount)
    conn.close()
    return jsonify({"ok": True, "rentalId": rental_id, "state": fetch_full_state()})


# CU-05, CU-10 y CU-15: Registrar Pago (Yape / Depósito bancario / Otros) y Validar Depósitos
@app.route("/api/payments", methods=["POST"])
def api_create_payment():
    body = request.get_json(silent=True) or {}
    period_id = int(body.get("periodId") or 0)
    tenant_id = int(body.get("tenantId") or 1)
    amount = float(body.get("montoPagado") or body.get("amount") or 0)
    pay_date = str(body.get("fechaPago") or body.get("date") or date.today().isoformat()).strip()
    method = str(body.get("medioPago") or body.get("method") or "Yape").strip()
    bank = str(body.get("bancoDeposito") or body.get("bank") or "").strip()
    operation = str(body.get("numeroOperacion") or body.get("operation") or f"OP-{int(datetime.now().timestamp()) % 100000:05d}").strip()
    validation_status = str(body.get("estadoValidacion") or "Validado").strip()
    if validation_status not in ("Validado", "Pendiente de validación", "Rechazado"):
        validation_status = "Validado"
    doc_type = str(body.get("tipoComprobante") or body.get("receiptType") or "Boleta").strip()
    doc_num = str(body.get("documentoTributario") or body.get("document") or "").strip()
    receiver = str(body.get("razonSocial") or body.get("receiver") or "").strip()
    user_id = str(body.get("userId") or "u-vidman-admin").strip()

    if period_id <= 0:
        return jsonify({"ok": False, "error": "Seleccione un período de pago válido."}), 400
    if amount <= 0:
        return jsonify({"ok": False, "error": "El monto pagado en soles debe ser mayor a cero."}), 400

    conn = get_connection()
    with conn.cursor() as cur:
        cur.execute("SELECT `estado` FROM `periodo_pago` WHERE `id_periodo` = %s LIMIT 1;", (period_id,))
        per_row = cur.fetchone()
        if per_row and per_row["estado"] == "Pagado":
            conn.close()
            return jsonify({"ok": False, "error": "El período seleccionado ya se encuentra pagado."}), 400
        cur.execute("SELECT `id_usuario` FROM `usuario` WHERE `id_usuario` = %s LIMIT 1;", (user_id,))
        if not cur.fetchone():
            user_id = "u-vidman-admin"
        cur.execute(
            """
            INSERT INTO `pago` (`id_periodo`, `codigo_inquilino`, `id_usuario`, `monto_pagado`, `fecha_pago`, `medio_pago`, `banco_deposito`, `numero_operacion`, `estado_validacion`)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
            """,
            (period_id, tenant_id, user_id, amount, pay_date, method, bank, operation, validation_status),
        )
        payment_id = cur.lastrowid
        new_period_status = "Pagado" if validation_status == "Validado" else "En validación"
        cur.execute("UPDATE `periodo_pago` SET `estado` = %s WHERE `id_periodo` = %s;", (new_period_status, period_id))

        if validation_status == "Validado":
            cur.execute("SELECT * FROM `inquilino` WHERE `codigo_inquilino` = %s;", (tenant_id,))
            inq = cur.fetchone() or {}
            if not doc_num:
                doc_num = inq.get("dni", "70000002")
            if not receiver:
                receiver = inq.get("nombres", "Vidman Roque")

            series = "F001" if doc_type.lower() == "factura" else "B001"
            tax = round(amount - (amount / 1.18), 2) if doc_type.lower() == "factura" else 0.00
            cur.execute("SELECT COALESCE(MAX(`numero_correlativo`), 0) + 1 AS next_num FROM `comprobante_pago` WHERE `serie` = %s;", (series,))
            correlative = cur.fetchone()["next_num"]

            cur.execute(
                """
                INSERT INTO `comprobante_pago` (`id_pago`, `tipo`, `serie`, `numero_correlativo`, `fecha_emision`, `monto_total`, `impuesto`, `documento_tributario`, `razon_social`)
                VALUES (%s, %s, %s, %s, NOW(), %s, %s, %s, %s)
                """,
                (payment_id, doc_type, series, correlative, amount, tax, doc_num, receiver),
            )
    conn.close()
    return jsonify({"ok": True, "paymentId": payment_id, "state": fetch_full_state()})


@app.route("/api/payments/<int:payment_id>/validate", methods=["PATCH"])
def api_validate_payment(payment_id):
    body = request.get_json(silent=True) or {}
    new_status = str(body.get("status") or "Validado").strip()
    if new_status not in ("Validado", "Rechazado"):
        return jsonify({"ok": False, "error": "Estado de validación no válido."}), 400

    conn = get_connection()
    with conn.cursor() as cur:
        cur.execute("SELECT * FROM `pago` WHERE `id_pago` = %s;", (payment_id,))
        pay = cur.fetchone()
        if not pay:
            conn.close()
            return jsonify({"ok": False, "error": "Pago no encontrado."}), 404

        cur.execute("UPDATE `pago` SET `estado_validacion` = %s WHERE `id_pago` = %s;", (new_status, payment_id))
        if new_status == "Validado":
            cur.execute("UPDATE `periodo_pago` SET `estado` = 'Pagado' WHERE `id_periodo` = %s;", (pay["id_periodo"],))
            cur.execute(
                """
                SELECT a.`habitacion_numero`, a.`fecha_vencimiento`
                FROM `periodo_pago` pp
                JOIN `alquiler` a ON a.`id_alquiler` = pp.`id_alquiler`
                WHERE pp.`id_periodo` = %s
                LIMIT 1;
                """,
                (pay["id_periodo"],),
            )
            rel_alq = cur.fetchone()
            if rel_alq and rel_alq.get("habitacion_numero"):
                cur.execute(
                    "UPDATE `habitacion` SET `estado` = 'Ocupada', `entrada` = %s WHERE `numero` = %s AND `estado` IN ('Reservada', 'Disponible');",
                    (f"Fin: {rel_alq['fecha_vencimiento']}", rel_alq["habitacion_numero"]),
                )
            cur.execute("SELECT `id_comprobante` FROM `comprobante_pago` WHERE `id_pago` = %s;", (payment_id,))
            if not cur.fetchone():
                cur.execute("SELECT * FROM `inquilino` WHERE `codigo_inquilino` = %s;", (pay["codigo_inquilino"],))
                inq = cur.fetchone() or {}
                cur.execute("SELECT COALESCE(MAX(`numero_correlativo`), 0) + 1 AS next_num FROM `comprobante_pago` WHERE `serie` = 'B001';")
                correlative = cur.fetchone()["next_num"]
                cur.execute(
                    """
                    INSERT INTO `comprobante_pago` (`id_pago`, `tipo`, `serie`, `numero_correlativo`, `fecha_emision`, `monto_total`, `impuesto`, `documento_tributario`, `razon_social`)
                    VALUES (%s, 'Boleta', 'B001', %s, NOW(), %s, 0.00, %s, %s)
                    """,
                    (payment_id, correlative, float(pay["monto_pagado"]), inq.get("dni", "70000002"), inq.get("nombres", "Vidman Roque")),
                )
        else:
            cur.execute("UPDATE `periodo_pago` SET `estado` = 'Pendiente' WHERE `id_periodo` = %s;", (pay["id_periodo"],))
    conn.close()
    return jsonify({"ok": True, "paymentId": payment_id, "status": new_status, "state": fetch_full_state()})


@app.route("/api/client/reserve-pay", methods=["POST"])
def api_client_reserve_pay():
    """Flujo completo de Reservar y Pagar desde el Portal del Cliente (CU-04 + CU-05)."""
    body = request.get_json(silent=True) or {}
    user_id = str(body.get("userId") or "").strip()
    name = str(body.get("name") or "").strip()
    email = str(body.get("email") or "").strip().lower()
    phone = str(body.get("phone") or "999000000").strip()
    dni = str(body.get("dni") or "").strip()
    room_id = str(body.get("roomId") or "").strip()
    ocupantes = int(body.get("ocupantes") or 1)
    start_str = str(body.get("fechaInicio") or date.today().isoformat()).strip()
    meses = max(1, min(24, int(body.get("meses") or 6)))
    modalidad = str(body.get("modalidadPago") or "mes").strip()
    method = str(body.get("medioPago") or "").strip()
    bank = str(body.get("bancoDeposito") or "").strip()
    operation = str(body.get("numeroOperacion") or "").strip()
    pay_date = str(body.get("fechaPago") or date.today().isoformat()).strip()

    if not room_id:
        return jsonify({"ok": False, "error": "Selecciona una habitación disponible."}), 400
    if not dni.isdigit() or len(dni) != 8:
        return jsonify({"ok": False, "error": "Ingresa un DNI válido de 8 dígitos numéricos."}), 400
    if not method:
        return jsonify({"ok": False, "error": "Selecciona una forma de pago (Yape o Depósito bancario)."}), 400
    if not operation:
        return jsonify({"ok": False, "error": "Ingresa el número de operación o código de aprobación."}), 400

    try:
        start_dt = datetime.strptime(start_str[:10], "%Y-%m-%d").date()
    except Exception:
        start_dt = date.today()
        start_str = start_dt.isoformat()
    end_total_months = (start_dt.year * 12 + (start_dt.month - 1)) + meses
    end_year = end_total_months // 12
    end_month = (end_total_months % 12) + 1
    end_dt = date(end_year, end_month, min(start_dt.day, 28))
    end_str = end_dt.isoformat()

    conn = get_connection()
    with conn.cursor() as cur:
        cur.execute("SELECT * FROM `habitacion` WHERE `numero` = %s LIMIT 1;", (room_id,))
        rm = cur.fetchone()
        if not rm or rm["estado"] != "Disponible":
            conn.close()
            return jsonify({"ok": False, "error": "La habitación seleccionada ya no se encuentra disponible."}), 400

        max_cap = int(rm.get("capacidad_personas") or 1)
        if ocupantes < 1 or ocupantes > max_cap:
            conn.close()
            return jsonify({"ok": False, "error": f"Esta habitación admite como máximo {max_cap} {'persona' if max_cap == 1 else 'personas'}."}), 400

        room_price = float(rm["precio_mensual"])
        deposit = room_price
        paid_amount = round(room_price * 2, 2) if modalidad == "mes_garantia" else round(room_price, 2)

        # 1. Localizar o crear registro de inquilino del cliente
        cur.execute(
            "SELECT * FROM `inquilino` WHERE LOWER(`correo`) = %s OR `dni` = %s LIMIT 1;",
            (email, dni),
        )
        inq = cur.fetchone()
        if inq:
            tenant_id = inq["codigo_inquilino"]
            cur.execute(
                "UPDATE `inquilino` SET `nombres` = %s, `dni` = %s, `telefono` = %s, `correo` = %s, `habitacion_numero` = %s WHERE `codigo_inquilino` = %s;",
                (name or inq["nombres"], dni, phone or inq["telefono"], email or inq["correo"], room_id, tenant_id),
            )
        else:
            cur.execute(
                """
                INSERT INTO `inquilino` (`nombres`, `dni`, `telefono`, `correo`, `habitacion_numero`)
                VALUES (%s, %s, %s, %s, %s)
                """,
                (name or "Cliente AlkiLix", dni, phone, email, room_id),
            )
            tenant_id = cur.lastrowid

        # 2. Vincular habitación al usuario autenticado
        valid_uid = "u-vidman-admin"
        if user_id:
            cur.execute("SELECT `id_usuario` FROM `usuario` WHERE `id_usuario` = %s LIMIT 1;", (user_id,))
            if cur.fetchone():
                valid_uid = user_id
                cur.execute("UPDATE `usuario` SET `habitacion_id` = %s, `telefono` = %s WHERE `id_usuario` = %s;", (room_id, phone, user_id))
        if email:
            cur.execute("UPDATE `usuario` SET `habitacion_id` = %s WHERE LOWER(`correo`) = %s;", (room_id, email))

        # 3. Crear contrato de alquiler y sus períodos mensuales
        cur.execute(
            """
            INSERT INTO `alquiler` (`codigo_propietario`, `codigo_inquilino`, `habitacion_numero`, `fecha_inicio`, `fecha_vencimiento`, `monto_mensual`, `monto_garantia`, `estado`)
            VALUES (1, %s, %s, %s, %s, %s, %s, 'Vigente')
            """,
            (tenant_id, room_id, start_str, end_str, room_price, deposit),
        )
        rental_id = cur.lastrowid
        generate_monthly_periods(cur, rental_id, start_str, end_str, room_price)

        # 4. Registrar el pago inicial del primer período (Pendiente de validación por Superadmin)
        cur.execute(
            "SELECT `id_periodo` FROM `periodo_pago` WHERE `id_alquiler` = %s ORDER BY `id_periodo` ASC LIMIT 1;",
            (rental_id,),
        )
        first_period = cur.fetchone()
        payment_id = None
        if first_period:
            pid = first_period["id_periodo"]
            cur.execute(
                """
                INSERT INTO `pago` (`id_periodo`, `codigo_inquilino`, `id_usuario`, `monto_pagado`, `fecha_pago`, `medio_pago`, `banco_deposito`, `numero_operacion`, `estado_validacion`)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, 'Pendiente de validación')
                """,
                (pid, tenant_id, valid_uid, paid_amount, pay_date, method, bank or method, operation),
            )
            payment_id = cur.lastrowid
            cur.execute("UPDATE `periodo_pago` SET `estado` = 'En validación' WHERE `id_periodo` = %s;", (pid,))

        # 5. Marcar la habitación como Reservada hasta que el Superadmin valide el abono
        cur.execute(
            "UPDATE `habitacion` SET `estado` = 'Reservada', `entrada` = %s WHERE `numero` = %s;",
            (f"Reservada ({ocupantes} {'pers.' if ocupantes == 1 else 'pers.'})", room_id),
        )

        # 6. Actualizar cualquier solicitud previa del cliente sobre esta habitación
        if email:
            cur.execute(
                """
                UPDATE `solicitud_contacto`
                SET `estado` = 'Cerrada', `proximo_paso` = 'Habitación reservada y pago en validación', `atendida` = 1
                WHERE LOWER(`correo`) = %s AND `habitacion_numero` = %s AND `estado` != 'Cerrada';
                """,
                (email, room_id),
            )
    conn.close()
    return jsonify({"ok": True, "rentalId": rental_id, "paymentId": payment_id, "state": fetch_full_state()})


# CU-08: Registrar Observación (sobre Habitación o Inquilino)
@app.route("/api/observations", methods=["POST"])
def api_create_observation():
    body = request.get_json(silent=True) or {}
    room_id = body.get("roomId") or None
    tenant_id = int(body["tenantId"]) if body.get("tenantId") else None
    obs_date = str(body.get("fecha") or body.get("date") or date.today().isoformat()).strip()
    desc = str(body.get("descripcion") or body.get("description") or "").strip()
    if bool(room_id) == bool(tenant_id):
        return jsonify({"ok": False, "error": "Restricción {xor}: seleccione exclusivamente una habitación o un inquilino."}), 400
    if not desc:
        return jsonify({"ok": False, "error": "Ingrese la descripción de la observación."}), 400

    conn = get_connection()
    with conn.cursor() as cur:
        cur.execute(
            """
            INSERT INTO `observacion` (`habitacion_numero`, `codigo_inquilino`, `fecha`, `descripcion`)
            VALUES (%s, %s, %s, %s)
            """,
            (room_id, tenant_id, obs_date, desc),
        )
    conn.close()
    return jsonify({"ok": True, "state": fetch_full_state()})


# CU-09: Registrar Falta o Incumplimiento (sobre Inquilino)
@app.route("/api/incidents", methods=["POST"])
def api_create_incident():
    body = request.get_json(silent=True) or {}
    tenant_id = int(body.get("tenantId") or 1)
    inc_date = str(body.get("fecha") or body.get("date") or date.today().isoformat()).strip()
    inc_type = str(body.get("tipoFalta") or body.get("type") or "Convivencia").strip()
    desc = str(body.get("descripcion") or body.get("description") or "").strip()

    conn = get_connection()
    with conn.cursor() as cur:
        cur.execute(
            """
            INSERT INTO `falta_incumplimiento` (`codigo_inquilino`, `fecha`, `tipo_falta`, `descripcion`)
            VALUES (%s, %s, %s, %s)
            """,
            (tenant_id, inc_date, inc_type, desc),
        )
    conn.close()
    return jsonify({"ok": True, "state": fetch_full_state()})


@app.route("/api/incidents/<int:incident_id>/read", methods=["PATCH"])
def api_mark_incident_read(incident_id):
    conn = get_connection()
    with conn.cursor() as cur:
        cur.execute("UPDATE `falta_incumplimiento` SET `leido` = 1 WHERE `id_falta` = %s;", (incident_id,))
    conn.close()
    return jsonify({"ok": True, "incidentId": incident_id, "state": fetch_full_state()})


# CU-11: Solicitudes de Contacto
@app.route("/api/requests", methods=["POST"])
def api_create_request():
    body = request.get_json(silent=True) or {}
    conn = get_connection()
    with conn.cursor() as cur:
        cur.execute("SELECT COALESCE(MAX(`id_solicitud`), 0) + 1 AS next_id FROM `solicitud_contacto`;")
        next_id = cur.fetchone()["next_id"]
        code = f"ALK-{next_id:03d}"
        name = str(body.get("name") or "Vidman Roque").strip()
        email = str(body.get("email") or "vidman.roque@alkilix.com").strip()
        phone = str(body.get("phone") or "999000001").strip()
        room_id = str(body.get("roomId") or "101").strip()
        stay = str(body.get("stay") or "6 meses").strip()
        entry = str(body.get("start") or "Inmediata").strip()
        msg = f"«{str(body.get('message') or 'Me interesa conocer la habitación y coordinar una visita.').strip()}»"
        today_str = date.today().strftime("%d %b %Y")
        activity = json.dumps(["Hoy — Solicitud recibida."], ensure_ascii=False)

        cur.execute(
            """
            INSERT INTO `solicitud_contacto` (
                `codigo`, `nombre`, `telefono`, `correo`, `habitacion_numero`,
                `estado`, `fecha_solicitud`, `entrada_prevista`, `estancia`,
                `proximo_paso`, `consulta`, `fecha_visita`, `actividad`
            ) VALUES (%s, %s, %s, %s, %s, 'Nueva', %s, %s, %s, 'Te contactaremos en 24–48 h', %s, '', %s)
            """,
            (code, name, phone, email, room_id, today_str, entry, stay, msg, activity),
        )
    conn.close()
    return jsonify({"requestId": code, "state": fetch_full_state()})


@app.route("/api/requests/<req_code>/status", methods=["PATCH"])
def api_update_request_status(req_code):
    body = request.get_json(silent=True) or {}
    status = str(body.get("status") or "En revisión").strip()
    visit_date = str(body.get("visitDate") or "").strip()
    admin_reply = body.get("adminReply")
    next_map = {
        "Visita programada": f"Visita agendada: {visit_date}" if visit_date else "Visita coordinada con administración",
        "Aprobada": "Reserva confirmada",
        "Cerrada": "Solicitud finalizada",
    }
    next_step = next_map.get(status, f"Visita agendada: {visit_date}" if visit_date else "Te contactaremos en 24–48 h")

    conn = get_connection()
    with conn.cursor() as cur:
        cur.execute("SELECT `actividad`, `fecha_visita`, `respuesta_admin` FROM `solicitud_contacto` WHERE `codigo` = %s;", (req_code,))
        row = cur.fetchone()
        act = []
        if row and row["actividad"]:
            try:
                act = json.loads(row["actividad"])
            except Exception:
                act = [row["actividad"]]
        final_visit = visit_date if "visitDate" in body else (row["fecha_visita"] if row else "")
        final_reply = str(admin_reply).strip() if admin_reply is not None else ((row.get("respuesta_admin") or "") if row else "")
        note = f"Hoy — Estado actualizado a «{status}»" + (f" · Visita agendada: {final_visit}." if final_visit else ".")
        act.insert(0, note)
        cur.execute(
            """
            UPDATE `solicitud_contacto`
            SET `estado` = %s, `proximo_paso` = %s, `fecha_visita` = %s, `respuesta_admin` = %s, `actividad` = %s
            WHERE `codigo` = %s;
            """,
            (status, next_step, final_visit, final_reply, json.dumps(act, ensure_ascii=False), req_code),
        )
    conn.close()
    return jsonify({"ok": True, "state": fetch_full_state()})


@app.route("/api/requests/<req_code>/attended", methods=["PATCH"])
def api_toggle_request_attended(req_code):
    body = request.get_json(silent=True) or {}
    attended = 1 if body.get("attended") else 0

    conn = get_connection()
    with conn.cursor() as cur:
        cur.execute("SELECT `actividad` FROM `solicitud_contacto` WHERE `codigo` = %s;", (req_code,))
        row = cur.fetchone()
        act = []
        if row and row["actividad"]:
            try:
                act = json.loads(row["actividad"])
            except Exception:
                act = [row["actividad"]]
        act.insert(0, "Hoy — Solicitud marcada como atendida por Vidman Roque." if attended else "Hoy — Solicitud marcada como pendiente de atención.")
        cur.execute(
            "UPDATE `solicitud_contacto` SET `atendida` = %s, `actividad` = %s WHERE `codigo` = %s;",
            (attended, json.dumps(act, ensure_ascii=False), req_code),
        )
    conn.close()
    return jsonify({"ok": True, "attended": bool(attended), "state": fetch_full_state()})


# CU-13: Generar Reportes del Sistema (solo Excel)
@app.route("/api/reports", methods=["POST"])
def api_create_report():
    body = request.get_json(silent=True) or {}
    rep_type = str(body.get("tipo") or body.get("type") or "Pagos").strip()
    start_str = str(body.get("fechaInicio") or body.get("start") or "2026-01-01").strip()
    end_str = str(body.get("fechaFin") or body.get("end") or "2026-12-31").strip()
    fmt = "Excel"

    conn = get_connection()
    with conn.cursor() as cur:
        cur.execute(
            """
            INSERT INTO `reporte` (`id_usuario`, `tipo`, `fecha_inicio`, `fecha_fin`, `formato`, `fecha_generacion`)
            VALUES ('u-vidman-admin', %s, %s, %s, %s, NOW())
            """,
            (rep_type, start_str, end_str, fmt),
        )
    conn.close()
    return jsonify({"ok": True, "state": fetch_full_state()})


@app.route("/api/profile", methods=["PUT"])
def api_update_profile():
    body = request.get_json(silent=True) or {}
    user_id = str(body.get("userId") or "u-vidman-client")
    name = str(body.get("name") or "Vidman Roque").strip()
    email = str(body.get("email") or "vidman.roque@alkilix.com").strip()
    phone = str(body.get("phone") or "999000001").strip()
    new_password = str(body.get("password") or "").strip()
    initials = "".join(part[0].upper() for part in name.split()[:2] if part) or "VR"

    conn = get_connection()
    with conn.cursor() as cur:
        cur.execute("SELECT `correo` FROM `usuario` WHERE `id_usuario` = %s LIMIT 1;", (user_id,))
        old_user = cur.fetchone()
        if new_password:
            cur.execute(
                """
                UPDATE `usuario`
                SET `nombre_completo` = %s, `iniciales` = %s, `correo` = %s, `telefono` = %s, `contrasena` = %s
                WHERE `id_usuario` = %s;
                """,
                (name, initials, email, phone, new_password, user_id),
            )
        else:
            cur.execute(
                """
                UPDATE `usuario`
                SET `nombre_completo` = %s, `iniciales` = %s, `correo` = %s, `telefono` = %s
                WHERE `id_usuario` = %s;
                """,
                (name, initials, email, phone, user_id),
            )
        if old_user and old_user.get("correo"):
            cur.execute(
                "UPDATE `inquilino` SET `nombres` = %s, `correo` = %s, `telefono` = %s WHERE `correo` = %s;",
                (name, email, phone, old_user["correo"]),
            )
    conn.close()
    return jsonify({"state": fetch_full_state()})


@app.route("/api/settings", methods=["PUT"])
def api_update_settings():
    return api_save_owner()


def get_gmail_config():
    """Obtiene la configuración de Gmail desde MySQL o variables de entorno."""
    conn = get_connection()
    with conn.cursor() as cur:
        cur.execute("SELECT `gmail_user`, `gmail_app_password` FROM `configuracion` WHERE `id` = 1;")
        row = cur.fetchone() or {}
    conn.close()
    gmail_user = (row.get("gmail_user") or os.environ.get("GMAIL_USER") or "").strip()
    gmail_pass = (row.get("gmail_app_password") or os.environ.get("GMAIL_APP_PASSWORD") or "").replace(" ", "").strip()
    return gmail_user, gmail_pass


def send_via_gmail(to_email, subject, body_text):
    """Envía un correo real usando Gmail API (token.json) o Gmail SMTP SSL (App Password)."""
    to_email = str(to_email or "").strip()
    if not to_email or "@" not in to_email:
        return False, "Correo de destino no válido."

    gmail_user, gmail_pass = get_gmail_config()

    msg = EmailMessage()
    msg["To"] = to_email
    msg["Subject"] = str(subject or "Notificación de AlkiLix")
    msg["From"] = f"AlkiLix <{gmail_user or 'no-reply@alkilix.com'}>"
    msg.set_content(str(body_text or ""))

    # 1. Intentar vía Google Gmail API OAuth2 si existe token.json y librerías de Google
    token_path = os.path.join(BASE_DIR, "token.json")
    if os.path.exists(token_path):
        try:
            from google.oauth2.credentials import Credentials
            from googleapiclient.discovery import build

            creds = Credentials.from_authorized_user_file(
                token_path, ["https://www.googleapis.com/auth/gmail.send"]
            )
            service = build("gmail", "v1", credentials=creds)
            raw_msg = base64.urlsafe_b64encode(msg.as_bytes()).decode("utf-8")
            service.users().messages().send(userId="me", body={"raw": raw_msg}).execute()
            return True, "Correo enviado mediante Google Gmail API."
        except Exception as exc:
            if not (gmail_user and gmail_pass):
                return False, f"Error con Gmail API (token.json): {exc}"

    # 2. Enviar vía Gmail SMTP SSL (smtp.gmail.com:465) con Contraseña de Aplicación de Google
    if gmail_user and gmail_pass:
        try:
            with smtplib.SMTP_SSL("smtp.gmail.com", 465, timeout=15) as smtp:
                smtp.login(gmail_user, gmail_pass)
                smtp.send_message(msg)
            return True, f"Correo enviado correctamente desde {gmail_user} a {to_email}."
        except smtplib.SMTPAuthenticationError:
            return False, "Autenticación de Gmail rechazada. Verifica tu correo y tu Contraseña de aplicación de 16 caracteres de Google."
        except Exception as exc:
            return False, f"No se pudo enviar el correo por Gmail: {exc}"

    return False, "NEEDS_CONFIG"


@app.route("/api/gmail/config", methods=["PUT"])
def api_save_gmail_config():
    body = request.get_json(silent=True) or {}
    gmail_user = str(body.get("gmailUser") or "").strip()
    gmail_pass = str(body.get("gmailAppPassword") or "").replace(" ", "").strip()

    conn = get_connection()
    with conn.cursor() as cur:
        if gmail_pass:
            cur.execute(
                "UPDATE `configuracion` SET `gmail_user` = %s, `gmail_app_password` = %s WHERE `id` = 1;",
                (gmail_user, gmail_pass),
            )
        else:
            cur.execute(
                "UPDATE `configuracion` SET `gmail_user` = %s WHERE `id` = 1;",
                (gmail_user,),
            )
    conn.close()
    return jsonify({"ok": True, "state": fetch_full_state()})


@app.route("/api/email/send", methods=["POST"])
def api_send_email():
    body = request.get_json(silent=True) or {}
    to_email = str(body.get("to") or "").strip()
    subject = str(body.get("subject") or "Mensaje de AlkiLix").strip()
    message = str(body.get("body") or "").strip()
    req_code = str(body.get("requestId") or "").strip()

    if req_code and message:
        conn = get_connection()
        with conn.cursor() as cur:
            cur.execute("UPDATE `solicitud_contacto` SET `respuesta_admin` = %s WHERE `codigo` = %s;", (message, req_code))
        conn.close()

    ok, detail = send_via_gmail(to_email, subject, message)
    if not ok:
        if detail == "NEEDS_CONFIG":
            return jsonify({
                "ok": False,
                "needsConfig": True,
                "error": "Aún no configuraste tu cuenta Gmail en Propietario / Ajustes.",
                "state": fetch_full_state(),
            }), 400
        return jsonify({"ok": False, "error": detail, "state": fetch_full_state()}), 400

    return jsonify({"ok": True, "message": detail, "state": fetch_full_state()})


@app.route("/api/email/test", methods=["POST"])
def api_test_gmail():
    gmail_user, _ = get_gmail_config()
    body = request.get_json(silent=True) or {}
    target = str(body.get("to") or gmail_user or "").strip()
    ok, detail = send_via_gmail(
        target,
        "AlkiLix · Prueba de conexión con Gmail exitosa",
        "Hola,\n\nTu conexión de Gmail con AlkiLix funciona correctamente. Ya puedes enviar credenciales, avisos y mensajes directamente desde el sistema.\n\nSaludos,\nAlkiLix",
    )
    if not ok:
        if detail == "NEEDS_CONFIG":
            return jsonify({"ok": False, "error": "Guarda primero tu correo Gmail y tu Contraseña de aplicación de Google."}), 400
        return jsonify({"ok": False, "error": detail}), 400
    return jsonify({"ok": True, "message": detail})


@app.route("/api/reset", methods=["POST"])
def api_reset():
    init_db(force_reset=True)
    return jsonify(fetch_full_state())


if __name__ != "__main__":
    try:
        init_db()
    except Exception as exc:
        print(f"[AlkiLix] Aviso al inicializar BD en arranque WSGI: {exc}")


if __name__ == "__main__":
    init_db()
    port = int(os.environ.get("PORT", 5000))
    print(f"AlkiLix (Python + MySQL phpMyAdmin 'alkilix') corriendo en:")
    print(f"  -> Portal Cliente / Público: http://127.0.0.1:{port}/")
    print(f"  -> Portal Administración:    http://127.0.0.1:{port}/admin.html")
    app.run(host="0.0.0.0", port=port, debug=False)

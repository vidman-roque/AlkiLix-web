# AlkiLix · Sistema Web de Gestión y Control de Alquiler de Habitaciones en Puno

Plataforma web integral desarrollada para gestionar el alquiler de habitaciones estudiantiles y residenciales en **Puno, Perú** (cerca de la **Universidad Nacional del Altiplano - UNA Puno**), operando en **Soles peruanos (`S/`)** y cubriendo los 15 Casos de Uso (`CU-01` a `CU-15`) de Ingeniería de Software I.

## Características Principales

- **Catálogo Público y Solicitudes con Agenda de Visitas (`CU-11`):** Exploración de habitaciones en Puno (Av. Floral, Av. Sesquicentenario, Barrio San José, Av. El Sol, Jr. Lima), filtros por disponibilidad/presupuesto, formulario nativo de solicitud, check administrativo **Atendida**, programación de **fecha y hora de visita**, respuesta del administrador y modal completo de detalle para el cliente.
- **Acceso Único por Roles (`CU-14`):** Inicio de sesión unificado (`#login`) con detección automática de rol (**Superadmin** o **Cliente / Inquilino**) y auto-registro de clientes (`#register`) con contraseña propia.
- **Integración Real con Google Gmail (`CU-01`, `CU-03`, `CU-11`):** Envío real vía SMTP Gmail de fichas de habitación con cita de visita y **envío inteligente de credenciales** (envía la contraseña creada por el cliente si se auto-registró en el Portal Cliente, o su DNI si fue registrado desde el Panel Admin).
- **Gestión de Habitaciones con Subida de Fotografías (`CU-02`):** Alta, edición, cambio de estados (`Disponible`, `Reservada`, `Ocupada`, `En mantenimiento`), carga local de imágenes (`JPG/PNG/WEBP`) y habitaciones guardadas en favoritos.
- **Alquileres, Pagos con Validación y Comprobantes PDF (`CU-04` a `CU-07`, `CU-10`, `CU-15`):** Generación automática de períodos mensuales, cálculo de estado de cuenta (`PAGADO`, `PAGO PENDIENTE`, `DEUDA`), selector desplegable con logotipos de **Yape**, **Efectivo** y **Depósito bancario** (con validación administrativa) y emisión de **Boletas (`B001`)** y **Facturas (`F001` con IGV 18%)** en PDF con rango Inicio—Fin de facturación.
- **Observaciones `{xor}`, Faltas con Notificación y Reportes en Excel (`CU-08`, `CU-09`, `CU-12`, `CU-13`):** Restricción exclusiva `{xor}` (Habitación o Inquilino), campana de notificaciones en el Portal Cliente con confirmación de lectura (**"Leído"**), búsqueda general y exportación de reportes exclusivamente en **Excel (`.csv`)**.
- **Identidad Visual y Maqueta en Figma:** Paleta oficial de 4 colores del logotipo (`#FFFFFF`, `#141414`, `#E4A104`, `#F33838`), iconografía SVG limpia y enlaces configurables a **TikTok** y **Facebook**.

## Estructura del Repositorio

- `app.py` — Backend REST en Python (Flask) + integración MySQL y Gmail SMTP.
- `alkilix.sql` — Esquema relacional MySQL (`13 tablas`) y datos semilla en Puno.
- `index.html` / `admin.html` — Interfaces web del Portal Público, Portal Cliente y Panel Superadmin.
- `css/styles.css` — Hoja de estilos con tokens CSS de la paleta oficial AlkiLix.
- `js/` — Lógica modular frontend (`screens.js`, `store.js`, `ui.js`, `views.js`, `app.js`).
- `assets/` y `logo/` — Fotografías de habitaciones, iconos SVG, logotipos de métodos de pago y marca vectorial `logoA.svg`.
- `Modelo de Análisis de Alquileres/` — Clases de dominio y DAOs en Python.
- `Documentacion_Actualizada_v2.0/` — Documentación completa actualizada (Catálogo de Requisitos, Perfil de Proyecto, ERS IEEE 830, Documento de Análisis y Documento de Diseño v2.0).

## Instalación y Ejecución Local

1. Instalar dependencias de Python:
   ```bash
   pip install -r requirements.txt
   ```
2. Asegurar que **MySQL / MariaDB** esté en ejecución (el servidor inicializa y migra automáticamente la base de datos `alkilix` a partir de `alkilix.sql`; opcionalmente configurar `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`).
3. Iniciar la aplicación:
   ```bash
   python app.py
   ```
4. Abrir en el navegador: `http://127.0.0.1:5000`

## Equipo de Desarrollo (FINESI - UNA Puno)

- Aguilar Mamani Milagros Anhely (`227777`)
- Flores Nina Antony Jhonatan (`236650`)
- Jinez Incacutipa Ronaldhino (`235856`)
- Quispe Ramos Daniel Joshimar (`236568`)
- Roque Mamani Vidman Ruis (`236232`)

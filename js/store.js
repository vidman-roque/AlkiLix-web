/* Estado de AlkiLix alineado con el Documento de Diseño, Documento de Análisis y ERS (CU-01 a CU-15). */
(() => {
  'use strict';
  const KEY = 'alkilix.clean.v7';
  const SESSION = 'alkilix.clean.session.v7';
  const clone = value => JSON.parse(JSON.stringify(value));
  const uid = prefix => `${prefix}-${Date.now().toString(36).toUpperCase().slice(-4)}`;
  const MONTHS_ES = ['', 'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];

  const seed = () => ({
    version: 4,
    owners: [
      {
        codigoPropietario: 1,
        nombres: 'Vidman Roque',
        dni: '70000001',
        telefono: '999000000',
        correo: 'vidman.roque@alkilix.com'
      }
    ],
    users: [
      {
        id: 'u-vidman-client',
        name: 'Vidman Roque',
        initials: 'VR',
        email: 'vidman.roque@alkilix.com',
        phone: '999000001',
        role: 'client',
        status: 'Activo',
        roomId: null
      },
      {
        id: 'u-vidman-admin',
        name: 'Vidman Roque',
        initials: 'VR',
        email: 'vidmanmamani@gmail.com',
        phone: '930155890',
        role: 'superadmin',
        status: 'Activo',
        roomId: null
      }
    ],
    rooms: [
      {
        id: '101',
        name: 'Olivo',
        headline: 'Olivo · Amoblada con baño privado',
        neighborhood: 'Av. Floral',
        city: 'Puno',
        address: 'Av. Floral, cerca a la UNA Puno · Puno · Habitación 101',
        price: 200,
        size: 14,
        capacity: 1,
        furnished: 'Amoblada',
        bathroom: 'Baño privado',
        bed: 'Cama plaza y media',
        orientation: 'Exterior',
        wifi: true,
        hotWater: true,
        utilitiesIncluded: true,
        desk: true,
        closet: true,
        kitchen: true,
        laundry: true,
        privateEntry: false,
        status: 'Disponible',
        entry: 'Inmediata',
        entryFull: 'Entrada inmediata disponible',
        image: 'room-5',
        image2: 'detail',
        image3: 'detail-side',
        saved: false,
        metro: 'A 3 min a pie de la puerta principal de la UNA Puno',
        description1: 'Una habitación exterior, tranquila y llena de luz en Av. Floral, cerca de la UNA Puno. Cuenta con cama cómoda, armario amplio y un escritorio junto a la ventana: el rincón perfecto para estudiar o trabajar.',
        description2: 'Incluye Wi-Fi de alta velocidad, agua caliente 24 h, acceso a cocina y lavandería.'
      },
      {
        id: '102',
        name: 'Jacaranda',
        headline: 'Jacaranda · Amoblada con baño privado',
        neighborhood: 'Av. Sesquicentenario',
        city: 'Puno',
        address: 'Av. Sesquicentenario, frente a la UNA Puno · Puno · Habitación 102',
        price: 240,
        size: 15,
        capacity: 2,
        furnished: 'Amoblada',
        bathroom: 'Baño privado',
        bed: 'Cama doble',
        orientation: 'Exterior',
        wifi: true,
        hotWater: true,
        utilitiesIncluded: true,
        desk: true,
        closet: true,
        kitchen: true,
        laundry: true,
        privateEntry: false,
        status: 'Disponible',
        entry: 'Inmediata',
        entryFull: 'Entrada inmediata disponible',
        image: 'room-6',
        image2: 'room-4',
        image3: 'detail-side',
        saved: false,
        metro: 'A 2 min a pie de la Ciudad Universitaria UNA Puno',
        description1: 'Habitación acogedora y luminosa en Av. Sesquicentenario, a pasos de la UNA Puno, diseñada para ofrecer comodidad y concentración desde el primer día.',
        description2: 'Incluye Wi-Fi de alta velocidad, agua caliente 24 h, acceso a cocina y lavandería.'
      },
      {
        id: '103',
        name: 'Kantuta',
        headline: 'Kantuta · Semi-amoblada con baño compartido',
        neighborhood: 'Barrio San José',
        city: 'Puno',
        address: 'Barrio San José, cerca a la UNA Puno · Puno · Habitación 103',
        price: 220,
        size: 14,
        capacity: 1,
        furnished: 'Semi-amoblada',
        bathroom: 'Baño compartido',
        bed: 'Cama plaza y media',
        orientation: 'Interior luminosa',
        wifi: true,
        hotWater: true,
        utilitiesIncluded: true,
        desk: true,
        closet: false,
        kitchen: true,
        laundry: true,
        privateEntry: true,
        status: 'Disponible',
        entry: 'Inmediata',
        entryFull: 'Entrada inmediata disponible',
        image: 'room-1',
        image2: 'detail',
        image3: 'room-3',
        saved: false,
        metro: 'A 5 min a pie del campus universitario UNA Puno',
        description1: 'Espacio económico y silencioso en Barrio San José, ideal para estudiantes que buscan tranquilidad, escritorio amplio y servicios incluidos.',
        description2: 'Ambiente ordenado con entrada independiente, internet fibra óptica y agua caliente todo el día.'
      },
      {
        id: '104',
        name: 'Terraza',
        headline: 'Terraza · Amoblada con baño privado',
        neighborhood: 'Av. Floral',
        city: 'Puno',
        address: 'Av. Floral, zona universitaria · Puno · Habitación 104',
        price: 280,
        size: 18,
        capacity: 2,
        furnished: 'Amoblada',
        bathroom: 'Baño privado',
        bed: 'Cama doble',
        orientation: 'Con balcón',
        wifi: true,
        hotWater: true,
        utilitiesIncluded: true,
        desk: true,
        closet: true,
        kitchen: true,
        laundry: true,
        privateEntry: true,
        status: 'Disponible',
        entry: 'Inmediata',
        entryFull: 'Entrada inmediata disponible',
        image: 'room-2',
        image2: 'room-3',
        image3: 'detail-side',
        saved: false,
        metro: 'A 4 min de la puerta principal de la UNA Puno',
        description1: 'Habitación amplia con excelente iluminación natural, baño privado, clóset empotrado y escritorio de estudio.',
        description2: 'Ubicada en zona segura y comercial de Av. Floral con todos los servicios básicos incluidos en la mensualidad.'
      }
    ],
    tenants: [
      {
        id: 1,
        codigoInquilino: 1,
        nombres: 'Vidman Roque',
        dni: '70000002',
        telefono: '999000001',
        correo: 'vidman.roque@alkilix.com',
        userId: 'u-vidman-client',
        roomId: null
      }
    ],
    rentals: [],
    periods: [],
    payments: [],
    receipts: [],
    requests: [],
    observations: [],
    incidents: [],
    reports: [],
    settings: {
      name: 'AlkiLix',
      owner: 'Vidman Roque',
      address: 'Puno',
      phone: '999000000',
      email: 'vidman.roque@alkilix.com',
      tiktokUrl: 'https://www.tiktok.com/',
      facebookUrl: 'https://www.facebook.com/'
    }
  });

  function ensureCollections(d) {
    const base = seed();
    for (const k of Object.keys(base)) {
      if (d[k] === undefined) d[k] = base[k];
    }
    return d;
  }

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      const parsed = raw && JSON.parse(raw);
      if (parsed && parsed.version >= 4 && Array.isArray(parsed.rooms)) {
        return ensureCollections(parsed);
      }
    } catch { /* Sin almacenamiento local. */ }
    return seed();
  }

  let data = load();
  let session = null;
  try { session = JSON.parse(sessionStorage.getItem(SESSION) || 'null'); } catch {}

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch {}
  }

  function transact(fn) {
    const next = clone(data);
    const res = fn(next);
    data = ensureCollections(next);
    save();
    return res;
  }

  function setSession(u) {
    session = u ? { userId: u.id } : null;
    try { sessionStorage.setItem(SESSION, JSON.stringify(session)); } catch {}
  }

  function user() {
    return data.users.find(u => u.id === session?.userId) || null;
  }

  function isAdminRole(role) {
    return role === 'admin' || role === 'superadmin';
  }

  function ensureRole(role) {
    let u = user();
    if (!u) {
      u = data.users.find(item => (role === 'admin' ? isAdminRole(item.role) : item.role === (role || 'client'))) || data.users[0];
      setSession(u);
    }
    return u;
  }

  function getAppBaseUrl() {
    const p = location.pathname || '/';
    const dir = p.endsWith('/')
      ? p
      : /\.[a-z0-9]+$/i.test(p)
        ? p.replace(/[^/]+$/, '')
        : `${p}/`;
    return `${location.origin}${dir}`;
  }

  async function apiCall(path, method = 'GET', body = null) {
    if (location.protocol === 'file:') return null;
    try {
      const base = getAppBaseUrl();
      const cleanPath = String(path || '').replace(/^\/+/, '');
      const routeOnly = cleanPath.replace(/^api\/+/, '');
      const primaryUrl = `${base}${cleanPath}`;

      const buildOpts = m => {
        const o = { method: m, headers: {} };
        if (body !== null && m !== 'GET') {
          o.headers['Content-Type'] = 'application/json';
          o.body = JSON.stringify(body);
        }
        return o;
      };

      let res = await fetch(primaryUrl, buildOpts(method));
      if ((res.status === 404 || res.status === 405 || (res.status === 403 && !['GET', 'POST'].includes(method))) && cleanPath.startsWith('api/')) {
        const fallbackMethod = method === 'GET' ? 'GET' : 'POST';
        const fallbackUrl = `${base}api.php?_route=${encodeURIComponent(routeOnly)}&_method=${encodeURIComponent(method)}`;
        res = await fetch(fallbackUrl, buildOpts(fallbackMethod));
      }

      const json = await res.json().catch(() => null);
      if (json && json.state && Array.isArray(json.state.rooms)) {
        data = ensureCollections(json.state);
        save();
        window.AlkilixApp?.render();
      }
      return json;
    } catch {
      return null;
    }
  }

  if (location.protocol !== 'file:') {
    apiCall('/api/state', 'GET').then(remoteState => {
      if (remoteState && Array.isArray(remoteState.rooms)) {
        data = ensureCollections(remoteState);
        save();
        window.AlkilixApp?.render();
      }
    });
  }

  function buildLocalPeriods(rentalId, startIso, endIso, amount) {
    const start = new Date((startIso || '2026-12-01') + 'T12:00:00Z');
    const end = new Date((endIso || '2027-05-31') + 'T12:00:00Z');
    const months = Math.max(1, Math.min(24, (end.getUTCFullYear() - start.getUTCFullYear()) * 12 + (end.getUTCMonth() - start.getUTCMonth()) + 1));
    const list = [];
    let y = start.getUTCFullYear();
    let m = start.getUTCMonth() + 1;
    const d = Math.min(start.getUTCDate(), 28);
    for (let i = 0; i < months; i++) {
      const due = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      list.push({
        id: Date.now() + i,
        rentalId,
        periodo: `${MONTHS_ES[m]} ${y}`,
        fechaVencimiento: due,
        montoPeriodo: Number(amount) || 500,
        estado: 'Pendiente'
      });
      m += 1;
      if (m > 12) { m = 1; y += 1; }
    }
    return list;
  }

  window.AlkilixStore = {
    get data() { return data; },
    user,
    ensureRole,
    uid,
    loginDemo(role) {
      const u = data.users.find(item => (role === 'admin' ? isAdminRole(item.role) : item.role === 'client')) || data.users[0];
      setSession(u);
      return u;
    },
    logout() {
      setSession(null);
    },
    /* CU-14: Iniciar sesión único por rol (Superadmin / Admin / Cliente) */
    async login(email = '', password = '') {
      const remote = await apiCall('/api/login', 'POST', { email, password });
      if (remote && remote.ok === false) {
        return remote;
      }
      if (remote && remote.id) {
        setSession(remote);
        return remote;
      }
      const clean = String(email || '').trim().toLowerCase();
      let u = null;
      if (clean) {
        u = data.users.find(item => item.email.toLowerCase() === clean || item.name.toLowerCase() === clean);
      }
      if (!u) {
        return { ok: false, error: 'Correo o usuario no registrado en AlkiLix.' };
      }
      if (u.password && u.password !== 'libre' && String(password || '') !== String(u.password)) {
        return { ok: false, error: 'Contraseña incorrecta. Verifica tus credenciales o usa «¿Olvidaste tu contraseña?».' };
      }
      if (String(u.status || 'Activo').toLowerCase() !== 'activo') {
        return { ok: false, error: 'Tu acceso está inactivo. Contacta al Superadmin.' };
      }
      setSession(u);
      return u;
    },
    async requestPasswordRecoveryCode(email = '') {
      const clean = String(email || '').trim().toLowerCase();
      if (!clean || !clean.includes('@')) {
        return { ok: false, error: 'Ingresa un correo electrónico válido.' };
      }
      const remote = await apiCall('/api/auth/forgot-password', 'POST', { email: clean });
      if (remote) return remote;
      const u = data.users.find(item => item.email?.toLowerCase() === clean);
      if (!u) {
        return { ok: false, error: 'No encontramos ninguna cuenta registrada con ese correo electrónico.' };
      }
      return {
        ok: false,
        needsIdentityFallback: true,
        error: 'En modo demostración sin servidor de correo, usa «Con DNI o Teléfono» para restablecer tu contraseña.'
      };
    },
    async resetPassword(values = {}) {
      const email = String(values.email || '').trim().toLowerCase();
      const mode = String(values.mode || 'identity').trim().toLowerCase();
      const code = String(values.code || '').trim();
      const verification = String(values.verification || '').replace(/\D+/g, '');
      const newPassword = String(values.newPassword || '').trim();
      const confirmPassword = String(values.confirmPassword || '').trim();

      if (!email || !email.includes('@')) {
        return { ok: false, error: 'Ingresa tu correo electrónico registrado.' };
      }
      if (newPassword.length < 4) {
        return { ok: false, error: 'La nueva contraseña debe tener al menos 4 caracteres.' };
      }
      if (newPassword !== confirmPassword) {
        return { ok: false, error: 'Las contraseñas ingresadas no coinciden.' };
      }

      const remote = await apiCall('/api/auth/reset-password', 'POST', {
        email,
        mode,
        code,
        verification,
        newPassword,
        confirmPassword
      });
      if (remote) return remote;

      // Respaldo local (GitHub Pages / offline)
      const u = data.users.find(item => item.email?.toLowerCase() === email);
      if (!u) {
        return { ok: false, error: 'No existe una cuenta registrada con ese correo electrónico.' };
      }
      if (verification.length < 6) {
        return { ok: false, error: 'Ingresa tu DNI (8 dígitos) o tu teléfono registrado.' };
      }
      const candidates = new Set();
      const pushDigits = val => {
        const d = String(val || '').replace(/\D+/g, '');
        if (d) {
          candidates.add(d);
          if (d.length >= 9) candidates.add(d.slice(-9));
        }
      };
      pushDigits(u.phone);
      data.tenants.filter(t => t.correo?.toLowerCase() === email).forEach(t => {
        pushDigits(t.dni);
        pushDigits(t.telefono);
      });
      if (u.id === 'u-vidman-admin' || isAdminRole(u.role)) {
        (data.owners || []).forEach(o => {
          pushDigits(o.dni);
          pushDigits(o.telefono);
        });
      }
      const vTail = verification.length >= 9 ? verification.slice(-9) : verification;
      if (!candidates.has(verification) && !candidates.has(vTail)) {
        return { ok: false, error: 'El DNI o teléfono ingresado no coincide con los datos registrados en tu cuenta.' };
      }
      transact(d => {
        const target = d.users.find(item => item.id === u.id);
        if (target) target.password = newPassword;
      });
      return {
        ok: true,
        email: u.email,
        message: '¡Contraseña restablecida con éxito! Ya puedes iniciar sesión con tu nueva contraseña.'
      };
    },
    async updateUserRole(userId, role) {
      if (String(userId) === 'u-vidman-admin') {
        return { ok: false, error: 'No se puede cambiar el rol del Superadmin principal.' };
      }
      transact(d => {
        const u = d.users.find(item => item.id === String(userId));
        if (u) u.role = role;
      });
      const remote = await apiCall(`/api/users/${encodeURIComponent(userId)}/role`, 'PATCH', { role });
      if (remote && remote.ok === false) return remote;
      return { ok: true };
    },
    async updateUserStatus(userId, status) {
      if (String(userId) === 'u-vidman-admin') {
        return { ok: false, error: 'No se puede desactivar al Superadmin principal.' };
      }
      transact(d => {
        const u = d.users.find(item => item.id === String(userId));
        if (u) u.status = status;
      });
      const remote = await apiCall(`/api/users/${encodeURIComponent(userId)}/status`, 'PATCH', { status });
      if (remote && remote.ok === false) return remote;
      return { ok: true };
    },
    /* Registro de cliente e inquilino */
    async register({ name = '', lastname = '', email = '', phone = '', dni = '', password = '' }) {
      const fullName = `${String(name || '').trim()} ${String(lastname || '').trim()}`.trim() || 'Vidman Roque';
      const cleanEmail = String(email || '').trim().toLowerCase() || `usuario-${Date.now()}@alkilix.com`;
      const cleanDni = String(dni || '').trim() || String(Date.now()).slice(-8);
      let u = data.users.find(item => item.email.toLowerCase() === cleanEmail);
      if (!u) {
        const initials = fullName.split(' ').slice(0, 2).map(s => s[0]?.toUpperCase() || '').join('') || 'VR';
        u = {
          id: uid('u'),
          name: fullName,
          initials,
          email: cleanEmail,
          phone: phone || '999000000',
          password: String(password || '').trim() || cleanDni,
          registeredBy: 'client',
          role: 'client',
          status: 'Activo',
          roomId: null
        };
        transact(d => {
          d.users.push(u);
          const nextCode = d.tenants.length + 1;
          d.tenants.push({
            id: nextCode,
            codigoInquilino: nextCode,
            nombres: fullName,
            dni: cleanDni,
            telefono: phone || '999000000',
            correo: cleanEmail,
            userId: u.id,
            roomId: null
          });
        });
      }
      setSession(u);
      await apiCall('/api/register', 'POST', { name, lastname, email: cleanEmail, phone, dni: cleanDni, password });
      return u;
    },
    /* CU-01: Registrar propietario/responsable */
    async saveOwner(values) {
      const dni = String(values.dni || '').trim();
      if (!/^\d{8}$/.test(dni)) {
        return { ok: false, error: 'El DNI del propietario debe tener exactamente 8 dígitos numéricos.' };
      }
      transact(d => {
        const existing = d.owners[0];
        if (existing) {
          existing.nombres = values.nombres || existing.nombres;
          existing.dni = dni;
          existing.telefono = values.telefono || existing.telefono;
          existing.correo = values.correo || existing.correo;
        } else {
          d.owners.push({
            codigoPropietario: 1,
            nombres: values.nombres || 'Vidman Roque',
            dni,
            telefono: values.telefono || '999000000',
            correo: values.correo || 'vidman.roque@alkilix.com'
          });
        }
        d.settings.owner = values.nombres || d.settings.owner;
        d.settings.phone = values.telefono || d.settings.phone;
        d.settings.email = values.correo || d.settings.email;
      });
      const remote = await apiCall('/api/owners', 'POST', values);
      if (remote && remote.ok === false) return remote;
      return { ok: true };
    },
    /* CU-02: Gestionar habitaciones */
    toggleSaved(roomId) {
      const saved = transact(d => {
        const r = d.rooms.find(item => item.id === String(roomId));
        if (r) r.saved = !r.saved;
        return r?.saved ?? false;
      });
      apiCall(`/api/rooms/${encodeURIComponent(roomId)}/toggle-saved`, 'POST');
      return saved;
    },
    changeRoomStatus(roomId, status) {
      const updated = transact(d => {
        const room = d.rooms.find(r => r.id === String(roomId));
        if (room) {
          room.status = status;
          if (status === 'Disponible') room.entry = 'Inmediata';
          else if (status === 'Reservada') room.entry = 'Reserva activa';
          else if (status === 'Ocupada') room.entry = 'Alquiler vigente';
          else if (status === 'En mantenimiento') room.entry = 'Revisión programada';
        }
        return room;
      });
      apiCall(`/api/rooms/${encodeURIComponent(roomId)}/status`, 'PATCH', { status });
      return updated;
    },
    async saveRoom(values) {
      const isEditing = Boolean(values.isEditing);
      const roomId = String(values.id || '').trim();
      const numPrice = Number(values.price || 0);
      if (!numPrice || numPrice < 200) {
        return { ok: false, error: 'El precio mensual de la habitación debe ser desde S/ 200.' };
      }
      const numCap = Math.max(1, Number(values.capacity) || 1);
      const dup = data.rooms.find(r => r.id === roomId);
      if (dup && !isEditing) {
        return { ok: false, error: 'La habitación ya se encuentra registrada' };
      }

      const furnished = String(values.furnished || 'Amoblada').trim() || 'Amoblada';
      const bathroom = String(values.bathroom || 'Baño privado').trim() || 'Baño privado';
      const defaultBed = furnished === 'Sin amoblar' ? 'Sin cama' : (numCap >= 2 ? 'Cama doble' : 'Cama plaza y media');
      const bed = String(values.bed || defaultBed).trim() || defaultBed;
      const orientation = String(values.orientation || 'Exterior').trim() || 'Exterior';
      const wifi = values.wifi !== undefined ? Boolean(values.wifi) : true;
      const hotWater = values.hotWater !== undefined ? Boolean(values.hotWater) : true;
      const utilitiesIncluded = values.utilitiesIncluded !== undefined ? Boolean(values.utilitiesIncluded) : true;
      const desk = values.desk !== undefined ? Boolean(values.desk) : (furnished !== 'Sin amoblar');
      const closet = values.closet !== undefined ? Boolean(values.closet) : (furnished !== 'Sin amoblar');
      const kitchen = values.kitchen !== undefined ? Boolean(values.kitchen) : true;
      const laundry = values.laundry !== undefined ? Boolean(values.laundry) : true;
      const privateEntry = values.privateEntry !== undefined ? Boolean(values.privateEntry) : false;

      const image = String(values.image || 'room-5').trim() || 'room-5';
      const image2 = String(values.image2 || 'detail').trim() || 'detail';
      const image3 = String(values.image3 || 'detail-side').trim() || 'detail-side';
      const hood = String(values.neighborhood || 'Av. Floral').trim() || 'Av. Floral';
      const metro = String(values.metro || '').trim() || `Cerca a la UNA Puno · ${hood}`;
      const autoDesc1 = `Habitación ${orientation.toLowerCase()} (${furnished.toLowerCase()}, ${bathroom.toLowerCase()}) en ${hood}, con capacidad para hasta ${numCap} ${numCap === 1 ? 'persona' : 'personas'}.`;
      const description1 = String(values.description1 || '').trim() || autoDesc1;
      const extras = [];
      if (wifi) extras.push('Wi-Fi de alta velocidad');
      if (hotWater) extras.push('agua caliente 24 h');
      if (kitchen) extras.push('acceso a cocina');
      if (laundry) extras.push('lavandería');
      if (privateEntry) extras.push('entrada independiente');
      const description2 = extras.length
        ? `Incluye ${extras.join(', ')}.`
        : 'Ubicada en zona tranquila y segura de Puno, ideal para estudiar o trabajar.';
      const headline = `${values.name || `Habitación ${roomId}`} · ${furnished} con ${bathroom.toLowerCase()}`;

      transact(d => {
        const existing = d.rooms.find(r => r.id === roomId);
        if (existing) {
          Object.assign(existing, {
            name: values.name || existing.name,
            headline,
            neighborhood: hood,
            price: Number(values.price) || existing.price,
            size: Number(values.size) || existing.size,
            capacity: numCap,
            furnished,
            bathroom,
            bed,
            orientation,
            wifi,
            hotWater,
            utilitiesIncluded,
            desk,
            closet,
            kitchen,
            laundry,
            privateEntry,
            status: values.status || existing.status,
            entry: values.entry || existing.entry,
            entryFull: values.entry || existing.entryFull || existing.entry,
            image,
            image2,
            image3,
            images: [image, image2, image3],
            metro,
            description1,
            description2
          });
          return existing.id;
        }
        const id = roomId || String(100 + d.rooms.length + 1);
        d.rooms.push({
          id,
          name: values.name || `Habitación ${id}`,
          headline,
          neighborhood: hood,
          city: 'Puno',
          address: `Jr. Universitario, ${hood} · Puno · Habitación ${id}`,
          price: Number(values.price) || 200,
          size: Number(values.size) || 16,
          capacity: numCap,
          furnished,
          bathroom,
          bed,
          orientation,
          wifi,
          hotWater,
          utilitiesIncluded,
          desk,
          closet,
          kitchen,
          laundry,
          privateEntry,
          status: values.status || 'Disponible',
          entry: values.entry || 'Inmediata',
          entryFull: values.entry || 'Inmediata',
          image,
          image2,
          image3,
          images: [image, image2, image3],
          saved: false,
          metro,
          description1,
          description2
        });
        return id;
      });

      const payload = {
        ...values,
        capacity: numCap,
        furnished,
        bathroom,
        bed,
        orientation,
        wifi,
        hotWater,
        utilitiesIncluded,
        desk,
        closet,
        kitchen,
        laundry,
        privateEntry,
        image,
        image2,
        image3,
        metro,
        description1
      };
      const remote = await apiCall('/api/rooms', 'POST', payload);
      if (remote && remote.ok === false) return remote;
      return { ok: true, id: roomId };
    },
    /* CU-03: Registrar inquilino y eliminar usuario/inquilino */
    async createTenant(values) {
      const nombres = String(values.nombres || '').trim();
      const dni = String(values.dni || '').trim();
      const telefono = String(values.telefono || '').trim() || '999000000';
      const correo = String(values.correo || '').trim().toLowerCase() || `inquilino-${dni}@alkilix.com`;
      const roomId = String(values.roomId || '').trim() || null;

      if (!nombres || !/^\d{8}$/.test(dni)) {
        return { ok: false, error: 'Ingrese nombres completos y un DNI válido de 8 dígitos.' };
      }
      if (data.tenants.some(t => t.dni === dni)) {
        return { ok: false, error: 'El inquilino con ese DNI ya se encuentra registrado.' };
      }
      transact(d => {
        const nextId = (d.tenants.reduce((max, t) => Math.max(max, Number(t.id) || 0), 0)) + 1;
        const userId = uid('u');
        const initials = nombres.split(' ').slice(0, 2).map(s => s[0]?.toUpperCase() || '').join('') || 'IN';
        d.users.push({
          id: userId,
          name: nombres,
          initials,
          email: correo,
          phone: telefono,
          password: dni,
          registeredBy: 'admin',
          role: 'client',
          status: 'Activo',
          roomId
        });
        d.tenants.push({
          id: nextId,
          codigoInquilino: nextId,
          nombres,
          dni,
          telefono,
          correo,
          userId,
          roomId
        });
      });
      const remote = await apiCall('/api/tenants', 'POST', { nombres, dni, telefono, correo, roomId });
      if (remote && remote.ok === false) return remote;
      return { ok: true };
    },
    deleteTenant(tenantId) {
      const target = data.tenants.find(t => String(t.id) === String(tenantId));
      if (!target) return null;
      transact(d => {
        d.tenants = d.tenants.filter(t => String(t.id) !== String(tenantId));
        if (target.userId) {
          d.users = d.users.filter(u => u.id !== target.userId || isAdminRole(u.role));
        }
      });
      apiCall(`/api/tenants/${encodeURIComponent(tenantId)}`, 'DELETE');
      return target;
    },
    deleteUser(userId) {
      const target = data.users.find(u => u.id === String(userId));
      if (!target || isAdminRole(target.role) || target.id === 'u-vidman-admin') return null;
      transact(d => {
        d.users = d.users.filter(u => u.id !== String(userId));
        d.tenants = d.tenants.filter(t => t.userId !== String(userId));
      });
      if (session?.userId === String(userId)) {
        setSession(null);
      }
      apiCall(`/api/users/${encodeURIComponent(userId)}`, 'DELETE');
      return target;
    },
    /* CU-04: Registrar alquiler */
    async createRental(values) {
      const roomId = String(values.roomId || '').trim();
      const tenantId = Number(values.tenantId || 0);
      const fechaInicio = String(values.fechaInicio || '').trim();
      const fechaVencimiento = String(values.fechaVencimiento || '').trim();
      const montoMensual = Number(values.montoMensual || 0);
      const montoGarantia = Number(values.montoGarantia || 0);

      if (!roomId || !tenantId || !fechaInicio || !fechaVencimiento) {
        return { ok: false, error: 'Complete todos los datos obligatorios del alquiler.' };
      }
      if (fechaVencimiento <= fechaInicio) {
        return { ok: false, error: 'La fecha de vencimiento debe ser posterior a la fecha de inicio.' };
      }
      if (montoMensual && montoMensual < 200) {
        return { ok: false, error: 'La mensualidad del alquiler debe ser desde S/ 200.' };
      }
      const room = data.rooms.find(r => r.id === roomId);
      if (!room || room.status !== 'Disponible') {
        return { ok: false, error: 'La habitación seleccionada no está disponible.' };
      }
      const tenant = data.tenants.find(t => Number(t.id) === tenantId);
      if (!tenant) {
        return { ok: false, error: 'El inquilino seleccionado no existe.' };
      }

      transact(d => {
        const rm = d.rooms.find(r => r.id === roomId);
        const tn = d.tenants.find(t => Number(t.id) === tenantId);
        const nextId = (d.rentals.reduce((max, a) => Math.max(max, Number(a.id) || 0), 0)) + 1;
        const periods = buildLocalPeriods(nextId, fechaInicio, fechaVencimiento, montoMensual || rm.price);
        d.rentals.unshift({
          id: nextId,
          roomId,
          roomName: rm ? rm.name : `Habitación ${roomId}`,
          tenantId,
          tenantName: tn ? tn.nombres : 'Inquilino',
          tenantDni: tn ? tn.dni : '',
          ownerId: 1,
          fechaInicio,
          fechaVencimiento,
          montoMensual: montoMensual || (rm ? rm.price : 500),
          montoGarantia,
          estado: 'Vigente'
        });
        d.periods.push(...periods);
        if (rm) {
          rm.status = 'Ocupada';
          rm.entry = 'Alquiler vigente';
        }
        if (tn) {
          tn.roomId = roomId;
          const usr = d.users.find(u => u.id === tn.userId);
          if (usr) usr.roomId = roomId;
        }
      });

      const remote = await apiCall('/api/rentals', 'POST', { roomId, tenantId, fechaInicio, fechaVencimiento, montoMensual, montoGarantia });
      if (remote && remote.ok === false) return remote;
      return { ok: true };
    },
    /* CU-05, CU-10 y CU-15: Registrar pago (Yape / Depósito bancario) y validar depósitos */
    async createPayment(values) {
      const tenantId = Number(values.tenantId || 0);
      const periodId = Number(values.periodId || 0);
      const montoPagado = Number(values.montoPagado || 0);
      const fechaPago = String(values.fechaPago || new Date().toISOString().slice(0, 10)).trim();
      const medioPago = String(values.medioPago || 'Yape').trim();
      const bancoDeposito = String(values.bancoDeposito || '').trim();
      const numeroOperacion = String(values.numeroOperacion || '').trim();
      const estadoValidacion = String(values.estadoValidacion || 'Validado').trim();
      const tipoComprobante = String(values.tipoComprobante || 'Boleta').trim();
      const documentoTributario = String(values.documentoTributario || '').trim();
      const razonSocial = String(values.razonSocial || '').trim();

      if (montoPagado <= 0) {
        return { ok: false, error: 'El monto pagado en soles debe ser mayor a cero.' };
      }
      if ((medioPago === 'Yape' || medioPago === 'Depósito bancario') && !numeroOperacion) {
        return { ok: false, error: 'Ingrese el N° de operación o código de aprobación para validar el pago por Yape o depósito.' };
      }
      const period = data.periods.find(p => Number(p.id) === periodId);
      if (!period) {
        return { ok: false, error: 'Seleccione un período de pago válido.' };
      }
      if (period.estado === 'Pagado') {
        return { ok: false, error: 'El período seleccionado ya se encuentra pagado.' };
      }

      transact(d => {
        const per = d.periods.find(p => Number(p.id) === periodId);
        const tn = d.tenants.find(t => Number(t.id) === tenantId) || d.tenants[0];
        const nextPayId = (d.payments.reduce((max, p) => Math.max(max, Number(p.id) || 0), 0)) + 1;
        const isValidated = estadoValidacion === 'Validado';

        if (per) per.estado = isValidated ? 'Pagado' : 'En validación';

        d.payments.unshift({
          id: nextPayId,
          tenantId: tn ? tn.id : tenantId,
          tenantName: tn ? tn.nombres : 'Vidman Roque',
          tenantDni: tn ? tn.dni : '',
          periodId,
          periodo: per ? per.periodo : 'Mensualidad',
          userId: user()?.id || 'u-vidman-admin',
          montoPagado,
          fechaPago,
          medioPago,
          bancoDeposito,
          numeroOperacion,
          estadoValidacion
        });

        if (isValidated) {
          const serie = tipoComprobante === 'Factura' ? 'F001' : 'B001';
          const correlativo = d.receipts.filter(c => c.serie === serie).length + 1;
          const impuesto = tipoComprobante === 'Factura' ? Math.round((montoPagado - (montoPagado / 1.18)) * 100) / 100 : 0;
          const numeroComprobante = `${serie}-${String(correlativo).padStart(6, '0')}`;
          d.receipts.unshift({
            id: nextPayId,
            paymentId: nextPayId,
            tipo: tipoComprobante,
            serie,
            numeroCorrelativo: correlativo,
            numero: numeroComprobante,
            fechaEmision: `${fechaPago} 10:00`,
            montoTotal: montoPagado,
            impuesto,
            documentoTributario: documentoTributario || (tn ? tn.dni : '70000002'),
            razonSocial: razonSocial || (tn ? tn.nombres : 'Vidman Roque')
          });
        }
      });

      const remote = await apiCall('/api/payments', 'POST', {
        tenantId,
        periodId,
        montoPagado,
        fechaPago,
        medioPago,
        bancoDeposito,
        numeroOperacion,
        estadoValidacion,
        tipoComprobante,
        documentoTributario,
        razonSocial,
        userId: user()?.id || 'u-vidman-admin'
      });
      if (remote && remote.ok === false) return remote;
      return { ok: true };
    },
    async validatePayment(paymentId, status = 'Validado') {
      const target = data.payments.find(p => Number(p.id) === Number(paymentId));
      if (!target) return { ok: false, error: 'Pago no encontrado.' };

      transact(d => {
        const pay = d.payments.find(p => Number(p.id) === Number(paymentId));
        if (!pay) return;
        pay.estadoValidacion = status;
        const per = d.periods.find(p => Number(p.id) === Number(pay.periodId));
        if (status === 'Validado') {
          if (per) {
            per.estado = 'Pagado';
            const relRental = d.rentals.find(a => Number(a.id) === Number(per.rentalId));
            if (relRental) {
              const relRoom = d.rooms.find(r => r.id === String(relRental.roomId));
              if (relRoom && (relRoom.status === 'Reservada' || relRoom.status === 'Disponible')) {
                relRoom.status = 'Ocupada';
                relRoom.entry = `Fin: ${relRental.fechaVencimiento}`;
              }
            }
          }
          const hasReceipt = d.receipts.some(r => Number(r.paymentId) === Number(pay.id));
          if (!hasReceipt) {
            const correlativo = d.receipts.filter(c => c.serie === 'B001').length + 1;
            d.receipts.unshift({
              id: Date.now(),
              paymentId: pay.id,
              tipo: 'Boleta',
              serie: 'B001',
              numeroCorrelativo: correlativo,
              numero: `B001-${String(correlativo).padStart(6, '0')}`,
              fechaEmision: new Date().toISOString().slice(0, 16).replace('T', ' '),
              montoTotal: pay.montoPagado,
              impuesto: 0,
              documentoTributario: pay.tenantDni || '70000002',
              razonSocial: pay.tenantName || 'Vidman Roque'
            });
          }
        } else {
          if (per) per.estado = 'Pendiente';
        }
      });

      const remote = await apiCall(`/api/payments/${encodeURIComponent(paymentId)}/validate`, 'PATCH', { status });
      if (remote && remote.ok === false) return remote;
      return { ok: true };
    },
    /* Reserva y pago directo desde Portal Cliente (CU-04 + CU-05) */
    async reserveAndPayRoom(values) {
      const currentUser = user() || data.users.find(u => u.role === 'client') || data.users[0];
      const roomId = String(values.roomId || '').trim();
      const dni = String(values.dni || '').trim();
      const phone = String(values.phone || currentUser?.phone || '999000000').trim();
      const ocupantes = Math.max(1, Number(values.ocupantes) || 1);
      const fechaInicio = String(values.fechaInicio || new Date().toISOString().slice(0, 10)).trim();
      const meses = Math.max(1, Math.min(24, Number(values.meses) || 6));
      const modalidadPago = String(values.modalidadPago || 'mes').trim();
      const medioPago = String(values.medioPago || '').trim();
      const bancoDeposito = String(values.bancoDeposito || '').trim();
      const numeroOperacion = String(values.numeroOperacion || '').trim();
      const fechaPago = String(values.fechaPago || new Date().toISOString().slice(0, 10)).trim();

      if (!roomId) return { ok: false, error: 'Selecciona una habitación disponible.' };
      if (!/^\d{8}$/.test(dni)) return { ok: false, error: 'Ingresa un DNI válido de 8 dígitos numéricos.' };
      if (!medioPago) return { ok: false, error: 'Selecciona una forma de pago (Yape o Depósito bancario).' };
      if (!numeroOperacion) return { ok: false, error: 'Ingresa el número de operación o código de aprobación.' };

      const room = data.rooms.find(r => r.id === roomId);
      if (!room || room.status !== 'Disponible') {
        return { ok: false, error: 'La habitación seleccionada ya no se encuentra disponible.' };
      }
      const maxCap = Math.max(1, Number(room.capacity) || 1);
      if (ocupantes > maxCap) {
        return { ok: false, error: `Esta habitación admite como máximo ${maxCap} ${maxCap === 1 ? 'persona' : 'personas'}.` };
      }

      const payload = {
        userId: currentUser?.id || '',
        name: currentUser?.name || 'Cliente AlkiLix',
        email: currentUser?.email || '',
        phone,
        dni,
        roomId,
        ocupantes,
        fechaInicio,
        meses,
        modalidadPago,
        medioPago,
        bancoDeposito: bancoDeposito || medioPago,
        numeroOperacion,
        fechaPago
      };

      const remote = await apiCall('/api/client/reserve-pay', 'POST', payload);
      if (remote && remote.ok === false) return remote;
      if (remote && remote.ok && remote.state) {
        return { ok: true, rentalId: remote.rentalId, paymentId: remote.paymentId };
      }

      // Respaldo local interactivo (GitHub Pages / sin backend)
      const [sy, sm, sd] = fechaInicio.split('-').map(n => parseInt(n, 10));
      const baseYear = sy || new Date().getFullYear();
      const baseMonth = sm || (new Date().getMonth() + 1);
      const baseDay = Math.min(sd || 1, 28);
      const totalMonths = baseYear * 12 + (baseMonth - 1) + meses;
      const endYear = Math.floor(totalMonths / 12);
      const endMonth = (totalMonths % 12) + 1;
      const fechaVencimiento = `${endYear}-${String(endMonth).padStart(2, '0')}-${String(baseDay).padStart(2, '0')}`;
      const paidAmount = modalidadPago === 'mes_garantia' ? Number(room.price) * 2 : Number(room.price);

      transact(d => {
        const rm = d.rooms.find(r => r.id === roomId);
        if (!rm) return;
        let tn = d.tenants.find(t => (currentUser?.id && t.userId === currentUser.id) || (currentUser?.email && t.correo?.toLowerCase() === currentUser.email.toLowerCase()) || t.dni === dni);
        if (tn) {
          tn.dni = dni;
          tn.telefono = phone;
          tn.roomId = roomId;
        } else {
          const nextTid = (d.tenants.reduce((mx, t) => Math.max(mx, Number(t.id) || 0), 0)) + 1;
          tn = {
            id: nextTid,
            codigoInquilino: nextTid,
            nombres: currentUser?.name || 'Cliente AlkiLix',
            dni,
            telefono: phone,
            correo: currentUser?.email || '',
            userId: currentUser?.id || null,
            roomId
          };
          d.tenants.push(tn);
        }

        const usr = d.users.find(u => u.id === currentUser?.id);
        if (usr) {
          usr.roomId = roomId;
          usr.phone = phone;
          setSession(usr);
        }

        const nextRentalId = (d.rentals.reduce((mx, a) => Math.max(mx, Number(a.id) || 0), 0)) + 1;
        const periods = buildLocalPeriods(nextRentalId, fechaInicio, fechaVencimiento, rm.price);
        if (periods[0]) periods[0].estado = 'En validación';

        d.rentals.unshift({
          id: nextRentalId,
          codigoPropietario: 1,
          tenantId: tn.id,
          tenantName: tn.nombres,
          tenantDni: tn.dni,
          roomId,
          roomName: rm.name,
          fechaInicio,
          fechaVencimiento,
          montoMensual: rm.price,
          montoGarantia: rm.price,
          estado: 'Vigente'
        });
        d.periods.push(...periods);

        const nextPayId = (d.payments.reduce((mx, p) => Math.max(mx, Number(p.id) || 0), 0)) + 1;
        d.payments.unshift({
          id: nextPayId,
          periodId: periods[0]?.id || Date.now(),
          tenantId: tn.id,
          tenantName: tn.nombres,
          tenantDni: tn.dni,
          periodo: periods[0]?.periodo || 'Primer mes',
          userId: currentUser?.id || 'u-vidman-client',
          montoPagado: paidAmount,
          fechaPago,
          medioPago,
          bancoDeposito: bancoDeposito || medioPago,
          numeroOperacion,
          estadoValidacion: 'Pendiente de validación'
        });

        rm.status = 'Reservada';
        rm.entry = `Reservada (${ocupantes} pers.)`;

        d.requests.forEach(rq => {
          if (rq.roomId === roomId && currentUser?.email && rq.email?.toLowerCase() === currentUser.email.toLowerCase()) {
            rq.status = 'Cerrada';
            rq.nextStep = 'Habitación reservada y pago en validación';
            rq.attended = true;
          }
        });
      });

      return { ok: true };
    },
    /* CU-06 y CU-07: Consultar estado de cuenta e historial de pagos */
    getAccountStatus(tenantId) {
      const tenant = tenantId != null ? (data.tenants.find(t => Number(t.id) === Number(tenantId)) || null) : null;
      if (!tenant) {
        return { tenant: null, estadoCuenta: 'SIN ALQUILER', rentals: [], periods: [], payments: [], totalPagado: 0, totalPendiente: 0 };
      }
      const tenantRentals = data.rentals.filter(r => Number(r.tenantId) === Number(tenant.id));
      const rentalIds = new Set(tenantRentals.map(r => Number(r.id)));
      const periods = data.periods.filter(p => rentalIds.has(Number(p.rentalId)));
      const payments = data.payments.filter(p => Number(p.tenantId) === Number(tenant.id));
      const todayIso = new Date().toISOString().slice(0, 10);

      let hasDeuda = false;
      let hasPendiente = false;
      let totalPagado = 0;
      let totalPendiente = 0;

      for (const p of periods) {
        if (p.estado === 'Pagado') {
          totalPagado += Number(p.montoPeriodo || 0);
        } else {
          totalPendiente += Number(p.montoPeriodo || 0);
          if (p.estado === 'Vencido' || (p.fechaVencimiento && p.fechaVencimiento < todayIso)) {
            hasDeuda = true;
          } else {
            hasPendiente = true;
          }
        }
      }

      const estadoCuenta = periods.length === 0
        ? 'SIN PERÍODOS'
        : hasDeuda
          ? 'DEUDA'
          : hasPendiente
            ? 'PAGO PENDIENTE'
            : 'PAGADO';

      return { tenant, rentals: tenantRentals, periods, payments, estadoCuenta, totalPagado, totalPendiente };
    },
    /* CU-08: Registrar observación ({xor} Habitación o Inquilino) */
    async createObservation(values) {
      const descripcion = String(values.descripcion || '').trim();
      const fecha = String(values.fecha || new Date().toISOString().slice(0, 10)).trim();
      const targetType = values.targetType === 'room' ? 'room' : 'tenant';
      const roomId = targetType === 'room' ? String(values.roomId || '').trim() : null;
      const tenantId = targetType === 'tenant' ? Number(values.tenantId || 0) : null;

      if (!descripcion) {
        return { ok: false, error: 'Ingrese la descripción de la observación.' };
      }
      if (!roomId && !tenantId) {
        return { ok: false, error: 'Seleccione la habitación o el inquilino asociado a la observación.' };
      }

      transact(d => {
        const rm = roomId ? d.rooms.find(r => r.id === roomId) : null;
        const tn = tenantId ? d.tenants.find(t => Number(t.id) === tenantId) : null;
        d.observations.unshift({
          id: Date.now(),
          fecha,
          descripcion,
          roomId,
          roomName: rm ? rm.name : null,
          tenantId,
          tenantName: tn ? tn.nombres : null
        });
      });

      const remote = await apiCall('/api/observations', 'POST', { fecha, descripcion, roomId, tenantId });
      if (remote && remote.ok === false) return remote;
      return { ok: true };
    },
    /* CU-09: Registrar falta o incumplimiento */
    async createIncident(values) {
      const tenantId = Number(values.tenantId || 0);
      const fecha = String(values.fecha || new Date().toISOString().slice(0, 10)).trim();
      const tipoFalta = String(values.tipoFalta || '').trim();
      const descripcion = String(values.descripcion || '').trim();

      if (!tenantId || !tipoFalta || !descripcion) {
        return { ok: false, error: 'Complete el inquilino, tipo de falta y descripción.' };
      }

      transact(d => {
        const tn = d.tenants.find(t => Number(t.id) === tenantId);
        d.incidents.unshift({
          id: Date.now(),
          tenantId,
          tenantName: tn ? tn.nombres : 'Inquilino',
          tenantDni: tn ? tn.dni : '',
          fecha,
          tipoFalta,
          descripcion,
          leido: false
        });
      });

      const remote = await apiCall('/api/incidents', 'POST', { tenantId, fecha, tipoFalta, descripcion });
      if (remote && remote.ok === false) return remote;
      return { ok: true };
    },
    async markIncidentRead(incidentId) {
      transact(d => {
        const inc = (d.incidents || []).find(i => Number(i.id) === Number(incidentId));
        if (inc) inc.leido = true;
      });
      await apiCall(`/api/incidents/${encodeURIComponent(incidentId)}/read`, 'PATCH');
      return { ok: true };
    },
    /* CU-11: Consultar estado de habitaciones y enviar solicitud de contacto */
    async sendRequest(values) {
      const room = data.rooms.find(r => r.id === String(values.roomId || ''));
      if (room && room.status !== 'Disponible') {
        return { ok: false, error: 'La habitación seleccionada no está disponible' };
      }
      const id = `ALK-${String(data.requests.length + 1).padStart(3, '0')}`;
      const entryText = values.start ? new Intl.DateTimeFormat('es-ES', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(values.start + 'T12:00:00Z')).replace('.', '') : 'Inmediata';
      const todayText = new Intl.DateTimeFormat('es-ES', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date()).replace('.', '');
      transact(d => {
        d.requests.unshift({
          id,
          name: values.name || 'Vidman Roque',
          email: values.email || 'vidman.roque@alkilix.com',
          phone: values.phone || '999000001',
          roomId: values.roomId || (d.rooms[0]?.id || '101'),
          status: 'Nueva',
          date: todayText,
          entry: entryText,
          stay: values.stay || '6 meses',
          nextStep: 'Te contactaremos en 24–48 h',
          about: `«${values.message || 'Me interesa conocer la habitación y coordinar una visita.'}»`,
          visitDate: '',
          activity: ['Hoy — Solicitud recibida.']
        });
      });
      await apiCall('/api/requests', 'POST', { ...values, start: entryText });
      return { ok: true, id };
    },
    updateRequestStatus(id, status, visitDate = '', adminReply = undefined) {
      const updated = transact(d => {
        const req = d.requests.find(r => r.id === id);
        if (!req) return null;
        req.status = status;
        if (visitDate !== undefined) req.visitDate = visitDate;
        if (adminReply !== undefined) req.adminReply = adminReply;
        req.nextStep = status === 'Visita programada'
          ? (visitDate ? `Visita agendada: ${visitDate}` : 'Visita coordinada con administración')
          : status === 'Aprobada'
            ? 'Reserva confirmada'
            : status === 'Cerrada'
              ? 'Solicitud finalizada'
              : (visitDate ? `Visita agendada: ${visitDate}` : 'Te contactaremos en 24–48 h');
        req.activity = req.activity || [];
        req.activity.unshift(`Hoy — Estado actualizado a «${status}»${visitDate ? ` · Visita: ${visitDate}` : ''}.`);
        return req;
      });
      apiCall(`/api/requests/${encodeURIComponent(id)}/status`, 'PATCH', { status, visitDate, adminReply });
      return updated;
    },
    toggleRequestAttended(id, attended) {
      const updated = transact(d => {
        const req = d.requests.find(r => r.id === id);
        if (!req) return null;
        req.attended = Boolean(attended);
        req.activity = req.activity || [];
        req.activity.unshift(req.attended ? 'Hoy — Solicitud marcada como atendida por Vidman Roque.' : 'Hoy — Solicitud marcada como pendiente de atención.');
        return req;
      });
      apiCall(`/api/requests/${encodeURIComponent(id)}/attended`, 'PATCH', { attended: Boolean(attended) });
      return updated;
    },
    /* CU-12: Realizar búsqueda general */
    searchGeneral(query = '', category = '') {
      const q = String(query || '').trim().toLowerCase();
      const cat = String(category || '').trim().toLowerCase();
      const results = [];

      if (!cat || cat === 'inquilino') {
        for (const t of data.tenants) {
          if (!q || `${t.nombres} ${t.dni} ${t.correo} ${t.roomId || ''}`.toLowerCase().includes(q)) {
            results.push({
              categoria: 'Inquilino',
              codigo: t.dni,
              titulo: t.nombres,
              detalle: `DNI: ${t.dni} · Tel: ${t.telefono} · Hab: ${t.roomId || 'Sin asignar'}`,
              estado: t.roomId ? 'Con habitación' : 'Registrado'
            });
          }
        }
      }
      if (!cat || cat === 'habitacion' || cat === 'habitación') {
        for (const r of data.rooms) {
          if (!q || `${r.id} ${r.name} ${r.neighborhood} ${r.status}`.toLowerCase().includes(q)) {
            results.push({
              categoria: 'Habitación',
              codigo: r.id,
              titulo: `${r.name} · Hab. ${r.id}`,
              detalle: `${r.neighborhood} · S/ ${r.price}/mes · ${r.size} m²`,
              estado: r.status
            });
          }
        }
      }
      if (!cat || cat === 'alquiler') {
        for (const a of data.rentals) {
          if (!q || `${a.id} ${a.roomId} ${a.roomName} ${a.tenantName} ${a.tenantDni}`.toLowerCase().includes(q)) {
            results.push({
              categoria: 'Alquiler',
              codigo: `ALQ-${a.id}`,
              titulo: `Hab. ${a.roomId} · ${a.tenantName}`,
              detalle: `${a.fechaInicio} al ${a.fechaVencimiento} · S/ ${a.montoMensual}/mes`,
              estado: a.estado
            });
          }
        }
      }
      return results;
    },
    /* CU-13: Generar reportes del sistema (solo Excel) */
    async createReport(values) {
      const tipo = String(values.tipo || 'Pagos').trim();
      const fechaInicio = String(values.fechaInicio || '').trim();
      const fechaFin = String(values.fechaFin || '').trim();
      const formato = 'Excel';

      if (!fechaInicio || !fechaFin || fechaInicio > fechaFin) {
        return { ok: false, error: 'Rango de fechas no válido' };
      }

      transact(d => {
        d.reports.unshift({
          id: Date.now(),
          userId: user()?.id || 'u-vidman-admin',
          tipo,
          fechaInicio,
          fechaFin,
          formato,
          fechaGeneracion: new Date().toISOString().slice(0, 16).replace('T', ' ')
        });
      });

      const remote = await apiCall('/api/reports', 'POST', {
        userId: user()?.id || 'u-vidman-admin',
        tipo,
        fechaInicio,
        fechaFin,
        formato
      });
      if (remote && remote.ok === false) return remote;
      return { ok: true };
    },
    saveProfile(values) {
      const updated = transact(d => {
        const current = d.users.find(u => u.id === session?.userId) || d.users[0];
        if (current) {
          if (values.name) {
            current.name = values.name.trim();
            current.initials = current.name.split(' ').slice(0, 2).map(s => s[0]?.toUpperCase() || '').join('') || 'VR';
          }
          if (values.email) current.email = values.email.trim();
          if (values.phone) current.phone = values.phone.trim();
        }
        return current;
      });
      apiCall('/api/profile', 'PUT', { userId: updated?.id || 'u-vidman-client', ...values });
      return updated;
    },
    saveSettings(values) {
      const updated = transact(d => {
        Object.assign(d.settings, values);
        return d.settings;
      });
      apiCall('/api/settings', 'PUT', values);
      return updated;
    },
    async saveGmailConfig(values) {
      const remote = await apiCall('/api/gmail/config', 'PUT', values);
      if (remote && remote.ok === false) return remote;
      transact(d => {
        d.settings.gmailUser = values.gmailUser || d.settings.gmailUser || '';
        if (values.gmailAppPassword) d.settings.gmailConfigured = true;
      });
      return { ok: true };
    },
    async sendEmail(values) {
      if (location.protocol === 'file:') {
        return { ok: false, needsConfig: true, error: 'Ejecuta app.py para enviar correos mediante Gmail.' };
      }
      const remote = await apiCall('/api/email/send', 'POST', values);
      return remote || { ok: false, needsConfig: true, error: 'No se pudo conectar con el servidor de correo.' };
    },
    async testGmail(to = '') {
      if (location.protocol === 'file:') {
        return { ok: false, error: 'Ejecuta app.py para probar Gmail.' };
      }
      const remote = await apiCall('/api/email/test', 'POST', { to });
      return remote || { ok: false, error: 'No se pudo conectar con el servidor.' };
    },
    resetDemo() {
      data = seed();
      setSession(null);
      save();
      apiCall('/api/reset', 'POST');
    }
  };
})();

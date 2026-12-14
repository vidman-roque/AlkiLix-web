/* Controlador principal de AlkiLix: gestiona las vistas de index.html (Cliente/Público) y admin.html (Administración) para CU-01 a CU-15. */
(() => {
  'use strict';
  const S = window.AlkilixStore, U = window.AlkilixUI, V = window.AlkilixViews;
  const { esc: e, euro, monthYear, roomImg, statusClass, badge } = U;
  const screens = window.AlkilixScreens;
  const isAdminPortal = document.body?.dataset?.portal === 'admin';

  let currentKey = isAdminPortal ? 'login' : 'home';
  let context = {};
  let catalogFilterStatus = '';
  let catalogMaxPrice = '';
  let catalogNeighborhood = '';
  let catalogSort = 'recommended';
  let selectedRequestId = '';
  let accountTenantId = 1;
  let paymentTenantId = 0;
  let searchQuery = '';
  let searchCategory = '';
  let editingRoomMode = false;
  let reserveRoomId = '';
  let showReserveForm = false;
  let pendingReserveRoomId = '';
  let toastTimer;

  const ADMIN_SEEN_KEY = 'alkilix.admin.notifs.seen.v1';
  function getAdminSeenSet() {
    try { return new Set(JSON.parse(sessionStorage.getItem(ADMIN_SEEN_KEY) || '[]')); } catch { return new Set(); }
  }
  function saveAdminSeenSet(set) {
    try { sessionStorage.setItem(ADMIN_SEEN_KEY, JSON.stringify([...set])); } catch {}
  }
  function getAdminAlertIds() {
    const pendingDeps = (S.data.payments || []).filter(p => (p.estadoValidacion || 'Validado') === 'Pendiente de validación');
    const newReqs = (S.data.requests || []).filter(r => r.status === 'Nueva' && !r.attended);
    return [
      ...pendingDeps.map(p => `dep-${p.id}`),
      ...newReqs.map(r => `req-${r.id}`)
    ];
  }
  function markAdminNotificationsSeen() {
    const seen = getAdminSeenSet();
    getAdminAlertIds().forEach(id => seen.add(id));
    saveAdminSeenSet(seen);
  }

  function animate(el) {
    if (!el || !el.classList) return;
    el.classList.remove('fade-in');
    void el.offsetWidth;
    el.classList.add('fade-in');
  }

  function toast(message) {
    const el = document.getElementById('toast');
    if (!el) return;
    clearTimeout(toastTimer);
    el.textContent = message;
    el.hidden = false;
    toastTimer = setTimeout(() => { el.hidden = true; }, 4500);
  }

  function updateHeaderAuth() {
    const u = S.user();
    const guest = document.getElementById('header-guest-actions');
    const userActions = document.getElementById('header-user-actions');
    const userLink = document.getElementById('nav-user-space');
    if (guest) guest.hidden = !!u;
    if (userActions) userActions.hidden = !u;
    if (userLink && u) {
      const adminUser = u.role === 'admin' || u.role === 'superadmin';
      userLink.setAttribute('href', adminUser ? '#rooms' : '#client');
      userLink.textContent = u.id === 'u-vidman-admin' ? 'Panel Superadmin' : adminUser ? 'Panel Admin' : 'Mi espacio';
    }
  }

  /* ==================== PÁGINA 1: CATÁLOGO Y FILTROS ==================== */
  function renderHomeCatalog() {
    const rooms = S.data.rooms;
    const total = rooms.length;
    const availCount = rooms.filter(r => r.status === 'Disponible').length;
    const resCount = rooms.filter(r => r.status === 'Reservada').length;
    const occCount = rooms.filter(r => r.status === 'Ocupada').length;
    const maintCount = rooms.filter(r => r.status === 'En mantenimiento').length;

    const summary = document.getElementById('catalog-summary-text');
    if (summary) summary.textContent = `${total} habitaciones · ${availCount} disponibles para entrar`;

    const pillsWrap = document.getElementById('catalog-filter-pills');
    if (pillsWrap) {
      const counts = {
        '': `Todas (${total})`,
        'Disponible': `Disponibles (${availCount})`,
        'Reservada': `Reservadas (${resCount})`,
        'Ocupada': `Ocupadas (${occCount})`,
        'En mantenimiento': `En mantenimiento (${maintCount})`
      };
      pillsWrap.querySelectorAll('[data-filter-status]').forEach(btn => {
        const st = btn.getAttribute('data-filter-status');
        if (counts[st]) btn.textContent = counts[st];
        btn.classList.toggle('active', st === catalogFilterStatus);
      });
    }

    let list = rooms.filter(r => {
      if (catalogFilterStatus && r.status !== catalogFilterStatus) return false;
      if (catalogMaxPrice && r.price > Number(catalogMaxPrice)) return false;
      if (catalogNeighborhood && !/todos los barrios/i.test(catalogNeighborhood)) {
        const q = catalogNeighborhood.toLowerCase();
        const searchBlob = `${r.name} ${r.neighborhood} ${r.city} ${r.furnished || 'amoblada'} ${r.bathroom || 'baño privado'} ${(r.wifi === undefined || r.wifi) ? 'wifi wi-fi' : 'sin wifi'} ${r.bed || ''}`.toLowerCase();
        if (!searchBlob.includes(q)) return false;
      }
      return true;
    });

    if (catalogSort === 'price-asc') list = [...list].sort((a, b) => a.price - b.price);
    else if (catalogSort === 'price-desc') list = [...list].sort((a, b) => b.price - a.price);

    const grid = document.getElementById('home-room-grid');
    if (grid) {
      grid.innerHTML = list.length
        ? list.map(V.roomCard).join('')
        : `<div class="ws-card" style="grid-column:1/-1;text-align:center;padding:42px 24px">
            <h3>${total === 0 ? 'Aún no hay habitaciones publicadas' : 'No hay habitaciones con esos filtros'}</h3>
            <p style="margin-top:8px">${total === 0 ? 'El catálogo está limpio y listo para mostrar las nuevas habitaciones que registre el administrador.' : 'Prueba a limpiar los filtros para ver todas las habitaciones.'}</p>
          </div>`;
    }
  }

  /* ==================== PÁGINA 2: DETALLE DE HABITACIÓN (CU-11) ==================== */
  let lightboxPhotos = [];
  let lightboxIndex = 0;
  let currentDetailRoom = null;

  function renderLightboxView() {
    const mainEl = document.getElementById('lightbox-main-img');
    const counterEl = document.getElementById('lightbox-counter');
    const thumbsEl = document.getElementById('lightbox-thumbs');
    if (!lightboxPhotos.length) return;
    const safeIdx = ((lightboxIndex % lightboxPhotos.length) + lightboxPhotos.length) % lightboxPhotos.length;
    lightboxIndex = safeIdx;
    if (mainEl) mainEl.src = roomImg(lightboxPhotos[safeIdx]);
    if (counterEl) counterEl.textContent = `Foto ${safeIdx + 1} de ${lightboxPhotos.length}`;
    if (thumbsEl) {
      thumbsEl.innerHTML = lightboxPhotos.map((img, i) => `
        <button type="button" class="lightbox-thumb-btn ${i === safeIdx ? 'active' : ''}" data-command="lightbox-select" data-photo-idx="${i}">
          <img src="${e(roomImg(img))}" alt="Miniatura ${i + 1}">
        </button>`).join('');
    }
  }

  function openPhotoLightbox(room, startIdx = 0) {
    const rm = room || currentDetailRoom || S.data.rooms[0];
    if (!rm) return;
    lightboxPhotos = [rm.image || 'room-5', rm.image2 || 'detail', rm.image3 || 'detail-side'];
    lightboxIndex = Number(startIdx) || 0;
    const titleEl = document.getElementById('lightbox-room-title');
    if (titleEl) titleEl.textContent = `${rm.name} · Habitación ${rm.id}`;
    renderLightboxView();
    document.getElementById('photo-lightbox-modal')?.showModal();
  }

  function renderRoomDetail(roomId) {
    const r = S.data.rooms.find(item => item.id === String(roomId || '')) || S.data.rooms[0];
    if (!r) {
      go('home');
      return;
    }
    currentDetailRoom = r;
    const setText = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };

    const cap = Math.max(1, Number(r.capacity) || 1);
    const capText = `${cap} ${cap === 1 ? 'persona' : 'personas'}`;
    const furnished = r.furnished || 'Amoblada';
    const bathroom = r.bathroom || 'Baño privado';
    const hasWifi = r.wifi !== undefined ? Boolean(r.wifi) : true;
    const hasHotWater = r.hotWater !== undefined ? Boolean(r.hotWater) : true;
    const hasUtils = r.utilitiesIncluded !== undefined ? Boolean(r.utilitiesIncluded) : true;
    const hasDesk = r.desk !== undefined ? Boolean(r.desk) : (furnished !== 'Sin amoblar');
    const hasCloset = r.closet !== undefined ? Boolean(r.closet) : (furnished !== 'Sin amoblar');
    const hasKitchen = r.kitchen !== undefined ? Boolean(r.kitchen) : true;
    const hasLaundry = r.laundry !== undefined ? Boolean(r.laundry) : true;
    const hasPrivateEntry = Boolean(r.privateEntry);

    setText('detail-neighborhood', r.neighborhood);
    setText('detail-crumb-name', r.name);
    setText('detail-headline', r.headline || `${r.name} · ${furnished} con ${bathroom.toLowerCase()}`);
    setText('detail-address', r.address);
    setText('detail-capacity-rule', `Hasta ${capText} por habitación · ${furnished} · ${bathroom} · No se permite fumar`);
    setText('detail-utilities-rule', hasUtils
      ? 'Servicios de agua y luz incluidos en la mensualidad. Sin comisión de agencia.'
      : 'Agua incluida · Luz según consumo mensual. Sin comisión de agencia.');
    setText('detail-desc-1', r.description1);
    setText('detail-desc-2', r.description2);
    setText('detail-deposit', `S/ ${r.price} · un mes`);
    setText('detail-metro', r.metro || `Cerca a la UNA Puno · ${r.neighborhood}`);
    setText('detail-price', `S/ ${r.price}`);
    setText('detail-entry-text', `Entrada: ${r.entryFull || r.entry || 'Inmediata'}`);

    const specsStrip = document.getElementById('detail-specs-strip');
    if (specsStrip) {
      specsStrip.innerHTML = `
        <span><strong>${e(r.size)} m²</strong></span>
        <span><img class="icon" src="assets/icons/users.svg" alt=""> ${e(capText)}</span>
        <span>${e(furnished)}</span>
        <span>${e(bathroom)}</span>
        <span><img class="icon" src="assets/icons/bed.svg" alt=""> ${e(r.bed || 'Cama plaza y media')}</span>
        <span>${e(r.orientation || 'Exterior')}</span>
        <span><strong>${hasWifi ? 'Wi-Fi incluido' : 'Sin Wi-Fi'}</strong></span>
      `;
    }

    const incGrid = document.getElementById('detail-included-grid');
    if (incGrid) {
      const items = [
        { ok: true, label: `Mobiliario: ${furnished}` },
        { ok: true, label: bathroom },
        { ok: r.bed && r.bed !== 'Sin cama', label: r.bed && r.bed !== 'Sin cama' ? r.bed : 'Sin cama incluida' },
        { ok: hasWifi, label: hasWifi ? 'Wi-Fi de alta velocidad incluido' : 'Sin servicio de Wi-Fi' },
        { ok: hasHotWater, label: hasHotWater ? 'Agua caliente 24 h' : 'Agua fría' },
        { ok: hasUtils, label: hasUtils ? 'Luz y agua incluidos en el precio' : 'Luz según consumo' },
      ];
      if (hasDesk) items.push({ ok: true, label: 'Escritorio y silla de estudio' });
      if (hasCloset) items.push({ ok: true, label: 'Armario / ropero' });
      if (hasKitchen) items.push({ ok: true, label: 'Acceso a cocina equipada' });
      if (hasLaundry) items.push({ ok: true, label: 'Acceso a lavandería' });
      if (hasPrivateEntry) items.push({ ok: true, label: 'Entrada independiente' });

      incGrid.innerHTML = items.map(it => it.ok
        ? `<span><img class="icon" src="assets/icons/check.svg" alt=""> ${e(it.label)}</span>`
        : `<span style="color:var(--muted);text-decoration:none">• ${e(it.label)}</span>`
      ).join('');
    }

    const mainImg = document.getElementById('detail-main-img');
    const sideImg1 = document.getElementById('detail-side-img-1');
    const sideImg2 = document.getElementById('detail-side-img-2');
    const photosPill = document.getElementById('detail-photos-pill');
    if (mainImg) {
      mainImg.src = roomImg(r.image || 'room-5');
      mainImg.alt = `Habitación ${r.name} - Foto 1`;
    }
    if (sideImg1) {
      sideImg1.src = roomImg(r.image2 || 'detail');
      sideImg1.alt = `Habitación ${r.name} - Foto 2`;
    }
    if (sideImg2) {
      sideImg2.src = roomImg(r.image3 || 'detail-side');
      sideImg2.alt = `Habitación ${r.name} - Foto 3`;
    }
    if (photosPill) {
      photosPill.textContent = 'Ver las 3 fotos';
    }

    const cls = `badge ${statusClass(r.status)}`;
    const topBadge = document.getElementById('detail-status-badge');
    const sideBadge = document.getElementById('detail-side-badge');
    if (topBadge) { topBadge.className = cls; topBadge.textContent = r.status; }
    if (sideBadge) { sideBadge.className = cls; sideBadge.textContent = r.status; }

    const saveBtn = document.getElementById('detail-save-btn');
    const saveLabel = document.getElementById('detail-save-label');
    const saveHeart = document.getElementById('detail-save-heart');
    if (saveBtn) saveBtn.setAttribute('data-id', r.id);
    if (saveLabel) saveLabel.textContent = r.saved ? 'Habitación guardada' : 'Guardar habitación';
    if (saveHeart) saveHeart.textContent = r.saved ? '♥' : '♡';

    const roomInput = document.getElementById('request-room-id');
    if (roomInput) roomInput.value = r.id;

    const resBox = document.getElementById('detail-reserve-box');
    const resBtn = document.getElementById('detail-reserve-btn');
    if (resBox) resBox.hidden = r.status !== 'Disponible';
    if (resBtn) resBtn.setAttribute('data-id', r.id);

    /* CU-11 Flujo Alternativo A1: Habitación no disponible */
    const reqForm = document.querySelector('form[data-form="room-request"]');
    if (reqForm) {
      let notice = document.getElementById('detail-unavailable-notice');
      if (!notice) {
        notice = document.createElement('div');
        notice.id = 'detail-unavailable-notice';
        notice.className = 'admin-alert amber';
        notice.style.marginBottom = '14px';
        reqForm.prepend(notice);
      }
      const isAvailable = r.status === 'Disponible';
      notice.hidden = isAvailable;
      if (!isAvailable) {
        notice.innerHTML = `<div><strong>La habitación seleccionada no está disponible</strong><br><small>Estado actual: ${e(r.status)}. El formulario de contacto está bloqueado (CU-11).</small></div>`;
      }
      const submitBtn = reqForm.querySelector('button[type="submit"]');
      if (submitBtn) {
        submitBtn.disabled = !isAvailable;
        submitBtn.textContent = isAvailable ? 'Enviar solicitud de interés ↗' : 'Habitación no disponible';
      }
    }
  }

  const CLIENT_VISIT_SEEN_KEY = 'alkilix.client.visits.seen.v1';
  function getClientVisitSeenSet() {
    try { return new Set(JSON.parse(sessionStorage.getItem(CLIENT_VISIT_SEEN_KEY) || '[]')); } catch { return new Set(); }
  }
  function saveClientVisitSeenSet(set) {
    try { sessionStorage.setItem(CLIENT_VISIT_SEEN_KEY, JSON.stringify([...set])); } catch {}
  }

  function getClientScheduledVisits(u) {
    if (!u || u.role === 'admin' || u.role === 'superadmin') return [];
    return (S.data.requests || []).filter(r => {
      const matchesUser = (r.email && r.email.toLowerCase() === u.email.toLowerCase()) || (r.name && r.name.toLowerCase() === u.name.toLowerCase());
      return matchesUser && (r.status === 'Visita programada' || Boolean(r.visitDate));
    });
  }

  function getClientIncidents(u) {
    if (!u || u.role === 'admin' || u.role === 'superadmin') return [];
    const tenant = S.data.tenants.find(
      t => t.userId === u.id || (t.correo && t.correo.toLowerCase() === u.email.toLowerCase()) || (t.nombres && t.nombres.toLowerCase() === u.name.toLowerCase())
    );
    return (S.data.incidents || []).filter(inc => {
      if (tenant && Number(inc.tenantId) === Number(tenant.id)) return true;
      if (inc.tenantName && inc.tenantName.toLowerCase() === u.name.toLowerCase()) return true;
      return false;
    });
  }

  function renderNotifications(u, isAdmin) {
    const badgeEl = document.getElementById('bell-count-badge');
    const popEl = document.getElementById('notif-popover');
    if (!badgeEl && !popEl) return;

    if (isAdmin) {
      const pendingDeps = (S.data.payments || []).filter(p => (p.estadoValidacion || 'Validado') === 'Pendiente de validación');
      const newReqs = (S.data.requests || []).filter(r => r.status === 'Nueva' && !r.attended);
      const totalAdminAlerts = pendingDeps.length + newReqs.length;
      const seenSet = getAdminSeenSet();
      const unseenCount = getAdminAlertIds().filter(id => !seenSet.has(id)).length;
      if (badgeEl) {
        badgeEl.hidden = unseenCount === 0;
        badgeEl.textContent = String(unseenCount);
      }
      if (popEl) {
        popEl.innerHTML = `<div class="notif-popover-head">
            <strong>Avisos de Administración</strong>
            <span class="badge ${unseenCount ? 'occupied' : 'available'}">${totalAdminAlerts ? `${totalAdminAlerts} pendientes` : 'Al día'}</span>
          </div>
          <div class="notif-list">
            ${pendingDeps.map(p => `<div class="notif-item ${seenSet.has(`dep-${p.id}`) ? 'is-read' : ''}">
              <strong>Depósito pendiente de validar (#${e(p.id)})</strong>
              <span>${e(p.tenantName)} · ${euro(p.montoPagado)} (${e(p.medioPago)})</span>
              <small>Op: ${e(p.numeroOperacion || '—')} · <a href="#payments" class="teal-link">Ir a validar →</a></small>
            </div>`).join('')}
            ${newReqs.map(r => `<div class="notif-item ${seenSet.has(`req-${r.id}`) ? 'is-read' : ''}" style="background:var(--mint-soft);border-color:var(--line);border-left-color:var(--gold)">
              <strong style="color:var(--ink)">Nueva solicitud: ${e(r.name)}</strong>
              <span>Habitación ${e(r.roomId)} · ${e(r.entry)}</span>
              <small><a href="#requests" class="teal-link">Revisar solicitud →</a></small>
            </div>`).join('')}
            ${totalAdminAlerts === 0 ? `<p class="muted-line" style="font-size:12.5px">No hay depósitos ni solicitudes pendientes.</p>` : ''}
          </div>`;
      }
      return;
    }

    const myIncidents = getClientIncidents(u);
    const unreadIncidents = myIncidents.filter(inc => !inc.leido);
    const myVisits = getClientScheduledVisits(u);
    const seenVisits = getClientVisitSeenSet();
    const unreadVisits = myVisits.filter(v => !seenVisits.has(`${v.id}:${v.visitDate || v.status}`));
    const totalUnread = unreadIncidents.length + unreadVisits.length;
    const totalNotifs = myIncidents.length + myVisits.length;

    if (badgeEl) {
      badgeEl.hidden = totalUnread === 0;
      badgeEl.textContent = String(totalUnread);
    }
    if (popEl) {
      popEl.innerHTML = `<div class="notif-popover-head">
          <strong>Notificaciones de tu espacio</strong>
          ${totalUnread
            ? `<button type="button" class="btn-link" style="padding:0;font-size:11.5px" data-command="mark-all-incidents-read">Marcar todo leído</button>`
            : `<span class="badge available">Al día</span>`}
        </div>
        ${totalNotifs
          ? `<div class="notif-list">
              ${myVisits.map(v => {
                const rm = S.data.rooms.find(item => item.id === String(v.roomId)) || { id: v.roomId || '101', name: `Habitación ${v.roomId || ''}`, neighborhood: 'Av. Floral', city: 'Puno' };
                const vKey = `${v.id}:${v.visitDate || v.status}`;
                const isRead = seenVisits.has(vKey);
                return `<div class="notif-item ${isRead ? 'is-read' : ''}" style="${isRead ? '' : 'background:var(--mint);border-color:var(--line);border-left-color:var(--gold)'}">
                  <strong style="${isRead ? '' : 'color:var(--ink)'}">Tu visita a ${e(rm.name)} está confirmada</strong>
                  <span>${e(v.visitDate || 'Visita coordinada')} · ${e(rm.neighborhood)}, ${e(rm.city || 'Puno')}</span>
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:6px">
                    <small style="margin:0">Solicitud ${e(v.id)} · Hab. ${e(rm.id)}</small>
                    ${isRead
                      ? `<small style="margin:0;font-weight:600;color:var(--muted)">Leído</small>`
                      : `<button type="button" class="btn-link" style="padding:0;font-size:11.5px" data-command="mark-visit-read" data-id="${e(vKey)}">Marcar como leído</button>`}
                  </div>
                </div>`;
              }).join('')}
              ${myIncidents.map(inc => `<div class="notif-item ${inc.leido ? 'is-read' : ''}">
                <strong>Falta / Incumplimiento: ${e(inc.tipoFalta)}</strong>
                <span>${e(inc.descripcion)}</span>
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:6px">
                  <small style="margin:0">Registrada el ${e(inc.fecha)}</small>
                  ${inc.leido
                    ? `<small style="margin:0;font-weight:600;color:var(--muted)">Leído</small>`
                    : `<button type="button" class="btn-link" style="padding:0;font-size:11.5px" data-command="mark-incident-read" data-id="${e(inc.id)}">Marcar como leído</button>`}
                </div>
              </div>`).join('')}
            </div>`
          : `<p class="muted-line" style="font-size:12.5px">No tienes notificaciones pendientes.</p>`}`;
    }
  }

  /* ==================== PÁGINA 5: PANEL DE CLIENTE ==================== */
  function renderClientPanel() {
    const u = S.ensureRole('client');
    const firstName = u.name.split(' ')[0];
    const titleEl = document.getElementById('client-welcome-title');
    if (titleEl) titleEl.textContent = `Hola, ${firstName}. Este es tu espacio.`;

    const myIncidents = getClientIncidents(u);
    const unreadIncidents = myIncidents.filter(inc => !inc.leido);
    const incAlert = document.getElementById('client-incidents-alert');
    if (incAlert) {
      incAlert.hidden = unreadIncidents.length === 0;
      if (unreadIncidents.length) {
        incAlert.innerHTML = `<div class="client-incident-banner">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:8px">
            <h3 style="margin:0">Tienes ${unreadIncidents.length} ${unreadIncidents.length === 1 ? 'notificación sin leer' : 'notificaciones sin leer'} (CU-09)</h3>
            <button type="button" class="button secondary small" data-command="mark-all-incidents-read">Marcar todo como leído</button>
          </div>
          <ul>
            ${unreadIncidents.map(inc => `<li style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap">
              <span><strong>${e(inc.tipoFalta)}</strong> (${e(inc.fecha)}): ${e(inc.descripcion)}</span>
              <button type="button" class="btn-link" style="padding:0;font-size:12px" data-command="mark-incident-read" data-id="${e(inc.id)}">Leído</button>
            </li>`).join('')}
          </ul>
        </div>`;
      }
    }

    const myRequests = S.data.requests.filter(r => r.email.toLowerCase() === u.email.toLowerCase() || r.name.toLowerCase() === u.name.toLowerCase());
    const activeReqs = myRequests.filter(r => r.status !== 'Cerrada');

    const kpiReq = document.getElementById('client-kpi-requests');
    if (kpiReq) kpiReq.textContent = String(activeReqs.length);
    const kpiReqSmall = kpiReq?.parentElement?.querySelector('small');
    if (kpiReqSmall) kpiReqSmall.textContent = activeReqs.length ? `${activeReqs.length} en seguimiento` : 'Sin solicitudes en curso';

    const savedRooms = S.data.rooms.filter(r => r.saved);
    const kpiSaved = document.getElementById('client-kpi-saved');
    const kpiSavedNames = document.getElementById('client-kpi-saved-names');
    if (kpiSaved) kpiSaved.textContent = String(savedRooms.length);
    if (kpiSavedNames) {
      kpiSavedNames.textContent = savedRooms.length
        ? `${savedRooms.map(r => r.name).join(' y ')} · disponibles`
        : 'Explora el catálogo para guardar favoritas';
    }

    const tenant = S.data.tenants.find(t => t.userId === u.id || (t.correo && u.email && t.correo.toLowerCase() === u.email.toLowerCase())) || null;
    const acc = S.getAccountStatus(tenant?.id);
    const activeRoomId = u.roomId || tenant?.roomId || acc.rentals?.[0]?.roomId || null;
    const activeRoom = activeRoomId ? S.data.rooms.find(r => r.id === String(activeRoomId)) : null;

    const kpiCards = document.querySelectorAll('#view-client .kpi-card');
    if (kpiCards[2]) {
      const strong = kpiCards[2].querySelector('strong');
      const small = kpiCards[2].querySelector('small');
      if (strong) strong.textContent = activeRoom ? acc.estadoCuenta : 'Sin asignar';
      if (small) small.textContent = activeRoom ? `Habitación ${activeRoom.name} · ${activeRoom.id}` : 'Aún no tienes una habitación asignada';
    }

    const visitBanner = document.querySelector('#view-client .visit-banner');
    const scheduledVisit = myRequests.find(r => r.status === 'Visita programada');
    if (visitBanner) visitBanner.hidden = !scheduledVisit;

    const reqTotal = document.getElementById('client-requests-total');
    if (reqTotal) reqTotal.textContent = `${myRequests.length} solicitudes en total`;

    const reqTbody = document.getElementById('client-requests-tbody');
    if (reqTbody) {
      reqTbody.innerHTML = myRequests.length
        ? myRequests.map(req => {
            const rm = S.data.rooms.find(item => item.id === req.roomId) || { id: req.roomId || '—', name: `Habitación ${req.roomId || ''}`.trim(), price: 0, image: 'room-5' };
            const linkLabel = req.status === 'Visita programada' ? 'Ver visita ↗' : req.status === 'Cerrada' ? 'Ver detalle ↗' : 'Ver solicitud ↗';
            return `<tr>
              <td>
                <div class="cell-room">
                  <img src="${e(roomImg(rm.image))}" alt="${e(rm.name)}">
                  <div>
                    <strong>${e(rm.name)} · ${euro(rm.price)}/mes</strong>
                    <small>Enviada el ${e(req.date)}</small>
                  </div>
                </div>
              </td>
              <td>${badge(req.status)}</td>
              <td>${e(req.nextStep)}</td>
              <td><button type="button" class="btn-link" style="padding:0;font-size:13px" data-command="open-request-detail" data-id="${e(req.id)}">Ver detalle ↗</button></td>
            </tr>`;
          }).join('')
        : `<tr><td colspan="4" style="text-align:center;padding:22px;color:var(--muted)">Aún no tienes solicitudes registradas.</td></tr>`;
    }

    const rentalCard = document.querySelector('#view-client .client-bottom-grid .ws-card:first-child');
    if (rentalCard) {
      if (activeRoom) {
        const activeRental = acc.rentals?.[0] || null;
        rentalCard.innerHTML = `<div class="ws-card-head">
          <h2>Mi alquiler actual (CU-06)</h2>
          ${badge(acc.estadoCuenta)}
        </div>
        <div class="rental-summary-box">
          <img src="${e(roomImg(activeRoom.image))}" alt="${e(activeRoom.name)}">
          <div>
            <h3>${e(activeRoom.name)} · Hab. ${e(activeRoom.id)}</h3>
            <p class="muted-line">${e(activeRoom.neighborhood)}, ${e(activeRoom.city || 'Puno')}</p>
            <div class="rental-price"><strong>${euro(activeRoom.price)}</strong> <span>/mes</span></div>
            ${activeRental ? `<small style="display:block;margin:4px 0;color:var(--ink)"><strong>Facturación:</strong> ${e(monthYear(activeRental.fechaInicio))} — ${e(monthYear(activeRental.fechaVencimiento))}</small>` : ''}
            <small class="muted-line">Pagado: ${euro(acc.totalPagado)} · Pendiente: ${euro(acc.totalPendiente)}</small>
          </div>
        </div>
        <div class="actions">
          <a href="#clientRental" class="button secondary small">Ver estado de cuenta y pagos</a>
          <a href="#room?room=${e(activeRoom.id)}" class="button secondary small">Ver habitación</a>
        </div>`;
      } else {
        rentalCard.innerHTML = `<div class="ws-card-head">
          <h2>Mi alquiler actual</h2>
          <span class="badge occupied">Sin asignar</span>
        </div>
        <p class="muted-line" style="margin:14px 0 18px">Aún no tienes un alquiler activo asociado a tu cuenta. Puedes reservar una habitación disponible y pagar en línea.</p>
        <div class="actions">
          <button type="button" class="button small" data-command="open-reserve-room">Reservar y pagar habitación →</button>
          <a href="#home" class="button secondary small">Explorar catálogo</a>
        </div>`;
      }
    }

    const savedCountEl = document.getElementById('client-saved-count');
    if (savedCountEl) savedCountEl.textContent = `${savedRooms.length} habitaciones`;

    const savedListEl = document.getElementById('client-saved-list');
    if (savedListEl) {
      savedListEl.innerHTML = savedRooms.length
        ? savedRooms.map(rm => `<article class="saved-item">
            <img src="${e(roomImg(rm.image))}" alt="${e(rm.name)}">
            <div>
              <strong>${e(rm.name)} · ${e(rm.neighborhood)}</strong>
              <div class="saved-price-row"><span>${euro(rm.price)}/mes</span> ${badge(rm.status)}</div>
              <a href="#room?room=${e(rm.id)}" class="table-link">Ver habitación ↗</a>
            </div>
            <button type="button" class="icon-heart" data-command="toggle-fav" data-id="${e(rm.id)}" title="Quitar de guardadas">♥</button>
          </article>`).join('')
        : `<p class="muted-line">Aún no tienes habitaciones guardadas. Pulsa ♡ en el catálogo.</p>`;
    }
  }

  /* ==================== PÁGINA 6: ADMINISTRACIÓN HABITACIONES (CU-02) ==================== */
  function renderAdminRooms() {
    const rooms = S.data.rooms;
    const total = rooms.length;
    const avail = rooms.filter(r => r.status === 'Disponible').length;
    const occ = rooms.filter(r => r.status === 'Ocupada').length;
    const res = rooms.filter(r => r.status === 'Reservada').length;
    const maint = rooms.filter(r => r.status === 'En mantenimiento').length;
    const activeReqs = S.data.requests.filter(r => r.status !== 'Cerrada').length;
    const newReqs = S.data.requests.filter(r => r.status === 'Nueva').length;

    const setText = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    setText('admin-kpi-total', String(total));
    setText('admin-kpi-available', String(avail));
    setText('admin-kpi-occupancy', `${total ? Math.round((occ / total) * 100) : 0} %`);
    setText('admin-kpi-occ-detail', `${occ} ocupadas · ${res} reservadas`);
    setText('admin-kpi-requests', String(activeReqs));
    setText('admin-inventory-summary', `${avail} disponibles · ${res} reservadas · ${occ} ocupadas · ${maint} en mantenimiento`);

    const alertStrong = document.querySelector('#view-admin-rooms .admin-alert.mint strong');
    const alertSmall = document.querySelector('#view-admin-rooms .admin-alert.mint small');
    if (alertStrong) {
      alertStrong.textContent = newReqs
        ? `Hay ${newReqs} ${newReqs === 1 ? 'nueva solicitud' : 'nuevas solicitudes'} esperando respuesta`
        : 'No hay solicitudes nuevas pendientes de revisión';
    }
    if (alertSmall) {
      alertSmall.textContent = newReqs ? 'Revisa la bandeja de solicitudes para responder.' : 'El sistema está limpio y listo para recibir solicitudes.';
    }

    const amberStrong = document.querySelector('#view-admin-rooms .admin-alert.amber strong');
    const amberSmall = document.querySelector('#view-admin-rooms .admin-alert.amber small');
    if (amberStrong) amberStrong.textContent = maint ? `${maint} habitación en mantenimiento` : 'Sin habitaciones en mantenimiento';
    if (amberSmall) amberSmall.textContent = maint ? 'Revisión técnica programada' : 'Todas las unidades operativas';

    const invBar = document.querySelector('#view-admin-rooms .inventory-bar');
    if (invBar) {
      const segs = [
        ['seg-available', avail],
        ['seg-reserved', res],
        ['seg-occupied', occ],
        ['seg-maintenance', maint]
      ].filter(([, count]) => count > 0);
      invBar.innerHTML = segs.length
        ? segs.map(([cls, count]) => `<i class="${cls}" style="flex:${count}"></i>`).join('')
        : `<i class="seg-occupied" style="flex:1;opacity:0.25"></i>`;
    }

    const q = (document.getElementById('admin-room-search')?.value || '').trim().toLowerCase();
    const st = document.getElementById('admin-room-status')?.value || '';
    const hood = document.getElementById('admin-room-hood')?.value || '';

    const filtered = rooms.filter(r => {
      if (st && r.status !== st) return false;
      if (hood && r.neighborhood !== hood) return false;
      if (q && !`${r.id} ${r.name} ${r.neighborhood} ${r.furnished || 'amoblada'} ${r.bathroom || 'baño privado'} ${(r.wifi === undefined || r.wifi) ? 'wi-fi wifi' : 'sin wi-fi'}`.toLowerCase().includes(q)) return false;
      return true;
    });

    const tbody = document.getElementById('admin-rooms-tbody');
    if (tbody) {
      tbody.innerHTML = filtered.length
        ? filtered.map(V.adminRoomRow).join('')
        : `<tr><td colspan="5" style="text-align:center;padding:28px;color:var(--muted)">Aún no hay habitaciones registradas. Pulsa «Añadir habitación +» para crear la primera.</td></tr>`;
    }
    setText('admin-rooms-count', `Mostrando ${filtered.length} de ${total} habitaciones`);
  }

  /* ==================== PÁGINA 7: ADMINISTRACIÓN SOLICITUDES (CU-11) ==================== */
  function renderAdminRequests() {
    const all = S.data.requests;
    const countBy = st => all.filter(r => r.status === st).length;
    const stFilter = document.getElementById('admin-req-status')?.value || '';

    const counters = document.getElementById('admin-req-counters');
    if (counters) {
      counters.innerHTML = [
        [all.length, 'En total', ''],
        [countBy('Nueva'), 'Nuevas', 'Nueva'],
        [countBy('En revisión'), 'En revisión', 'En revisión'],
        [countBy('Visita programada'), 'Visita programada', 'Visita programada'],
        [countBy('Aprobada'), 'Aprobada', 'Aprobada'],
        [countBy('Cerrada'), 'Cerrada', 'Cerrada']
      ].map(([n, label, st]) => `<button type="button" class="counter-pill ${stFilter === st ? 'active' : ''}" data-req-filter-status="${e(st)}"><strong>${n}</strong><span>${label}</span></button>`).join('');
    }

    const q = (document.getElementById('admin-req-search')?.value || '').trim().toLowerCase();

    const filtered = all.filter(r => {
      if (stFilter && r.status !== stFilter) return false;
      if (q && !`${r.name} ${r.email} ${r.id}`.toLowerCase().includes(q)) return false;
      return true;
    });

    if (!filtered.some(r => r.id === selectedRequestId)) {
      selectedRequestId = filtered[0]?.id || '';
    }

    const tbody = document.getElementById('admin-requests-tbody');
    if (tbody) {
      tbody.innerHTML = filtered.length
        ? filtered.map(r => V.adminRequestRow(r, selectedRequestId)).join('')
        : `<tr><td colspan="5" style="text-align:center;padding:28px;color:var(--muted)">Aún no se han recibido solicitudes.</td></tr>`;
    }

    const footerCount = document.getElementById('admin-requests-footer-count');
    if (footerCount) footerCount.textContent = `${filtered.length} de ${all.length} solicitudes`;

    renderRequestInspector();
  }

  function renderRequestInspector() {
    const inspector = document.getElementById('request-inspector');
    if (!inspector) return;
    const req = S.data.requests.find(r => r.id === selectedRequestId) || S.data.requests[0];
    if (!req) {
      inspector.hidden = true;
      return;
    }
    inspector.hidden = false;
    const rm = S.data.rooms.find(r => r.id === req.roomId) || { id: req.roomId || '—', name: 'Habitación', price: 0, status: 'Disponible', neighborhood: 'Puno', image: 'room-5' };
    const firstName = req.name.split(' ')[0];

    const setText = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    setText('insp-code', `SOLICITUD · ${req.id}`);
    setText('insp-name', req.name);
    setText('insp-email', req.email);
    setText('insp-phone', req.phone);
    setText('insp-room-title', `${rm.name} · ${rm.id}`);
    setText('insp-room-price', `S/ ${rm.price}/mes · ${rm.status}`);
    setText('insp-room-hood', `${rm.neighborhood}, Puno`);
    setText('insp-entry', req.entry);
    setText('insp-stay', req.stay);
    setText('insp-about-title', `Sobre ${firstName}`);
    setText('insp-about-text', req.about);
    setText('insp-contact-btn', `Enviar info y visita a ${firstName}`);

    const badgeWrap = document.getElementById('insp-badge-wrap');
    if (badgeWrap) badgeWrap.innerHTML = badge(req.status);

    const img = document.getElementById('insp-room-img');
    if (img) img.src = roomImg(rm.image);

    const visitBox = document.getElementById('insp-visit-box');
    const visitDate = document.getElementById('insp-visit-date');
    if (visitBox) visitBox.hidden = !req.visitDate && req.status !== 'Visita programada';
    if (visitDate) visitDate.textContent = req.visitDate || 'Visita por coordinar';

    const visitDayInput = document.getElementById('insp-visit-date-input');
    const visitTimeInput = document.getElementById('insp-visit-time-input');
    if (visitDayInput || visitTimeInput) {
      const m = String(req.visitDate || '').match(/(\d{4}-\d{2}-\d{2})(?:\s*·\s*(\d{2}:\d{2}))?/);
      if (visitDayInput) visitDayInput.value = m ? m[1] : '';
      if (visitTimeInput) visitTimeInput.value = (m && m[2]) ? m[2] : '17:00';
    }
    const replyInput = document.getElementById('insp-admin-reply');
    if (replyInput) replyInput.value = req.adminReply || '';

    const reqIdInput = document.getElementById('insp-req-id');
    if (reqIdInput) reqIdInput.value = req.id;

    const statusSelect = document.getElementById('insp-status-select');
    if (statusSelect) statusSelect.value = req.status;

    const attChk = document.getElementById('insp-attended-checkbox');
    const attLbl = document.getElementById('insp-attended-label');
    if (attChk) {
      attChk.checked = Boolean(req.attended);
      attChk.setAttribute('data-request-id', req.id);
    }
    if (attLbl) attLbl.textContent = req.attended ? 'Solicitud atendida' : 'Marcar como atendida';

    const actList = document.getElementById('insp-activity-list');
    if (actList) actList.innerHTML = (req.activity || []).map(item => `<li>${e(item)}</li>`).join('');
  }

  /* ==================== IMPRESIÓN DE COMPROBANTE / BOLETA / FACTURA (CU-10 / CU-15) ==================== */
  function openPrintableReceipt(receiptId) {
    const rec = S.data.receipts.find(c => String(c.id) === String(receiptId)) || S.data.receipts[0];
    if (!rec) {
      toast('No se encontró el comprobante seleccionado.');
      return;
    }
    const pay = S.data.payments.find(p => Number(p.id) === Number(rec.paymentId));
    const per = pay ? S.data.periods.find(p => Number(p.id) === Number(pay.periodId)) : null;
    const rental = per ? S.data.rentals.find(r => Number(r.id) === Number(per.rentalId)) : null;
    const startMonth = rental ? monthYear(rental.fechaInicio) : (per?.periodo || '—');
    const endMonth = rental ? monthYear(rental.fechaVencimiento) : (per?.periodo || '—');
    const owner = S.data.owners?.[0] || { nombres: 'Vidman Roque', dni: '70000001', correo: 'vidman.roque@alkilix.com', telefono: '999000000' };
    const subtotal = (Number(rec.montoTotal || 0) - Number(rec.impuesto || 0)).toFixed(2);
    const win = window.open('', '_blank', 'width=720,height=680');
    if (!win) {
      toast(`Comprobante ${rec.tipo} ${rec.numero} listo (${euro(rec.montoTotal)}).`);
      return;
    }
    const baseDir = (location.pathname || '/').endsWith('/')
      ? location.pathname
      : /\.[a-z0-9]+$/i.test(location.pathname)
        ? location.pathname.replace(/[^/]+$/, '')
        : `${location.pathname}/`;
    const logoUrl = `${location.origin}${baseDir}logo/logoA.svg`;
    win.document.write(`<!DOCTYPE html>
      <html lang="es">
      <head>
        <meta charset="UTF-8">
        <title>${e(rec.tipo)} ${e(rec.numero)} · AlkiLix</title>
        <style>
          body { font-family: system-ui, -apple-system, sans-serif; margin: 36px; color: #141414; background: #ffffff; }
          .sheet { background: #ffffff; border: 1px solid #e6e3dc; border-top: 4px solid #e4a104; border-radius: 14px; padding: 28px; max-width: 620px; margin: 0 auto; }
          .top { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #141414; padding-bottom: 16px; margin-bottom: 18px; }
          .box-num { border: 2px solid #e4a104; border-radius: 10px; padding: 10px 16px; text-align: center; background: #fdf6e3; }
          table { width: 100%; border-collapse: collapse; margin: 18px 0; }
          th, td { border-bottom: 1px solid #e6e3dc; padding: 10px 8px; text-align: left; }
          th { font-size: 12px; text-transform: uppercase; color: #595959; }
          .totals { text-align: right; margin-top: 14px; }
          .btn-print { background: #141414; color: #ffffff; border: none; padding: 10px 18px; border-radius: 8px; cursor: pointer; font-weight: 600; }
          @media print { .no-print { display: none; } body { background: #fff; margin: 0; } }
        </style>
      </head>
      <body>
        <div class="sheet">
          <div class="top">
            <div>
              <img src="${e(logoUrl)}" alt="AlkiLix" style="height:48px;width:auto;margin-bottom:6px;display:block">
              <p style="margin:4px 0;font-size:14px">Propietario: ${e(owner.nombres)} · DNI ${e(owner.dni)}</p>
              <p style="margin:2px 0;font-size:13px;color:#546661">${e(owner.correo)} · Tel. ${e(owner.telefono)}</p>
            </div>
            <div class="box-num">
              <strong style="display:block;font-size:13px;text-transform:uppercase;color:#103b35">${e(rec.tipo)} DE PAGO</strong>
              <span style="font-size:18px;font-weight:700">${e(rec.numero)}</span>
            </div>
          </div>
          <p><strong>Cliente / Inquilino:</strong> ${e(rec.razonSocial || pay?.tenantName || 'Vidman Roque')}</p>
          <p><strong>DNI / RUC:</strong> ${e(rec.documentoTributario || pay?.tenantDni || '70000002')}</p>
          <p><strong>Fecha de emisión:</strong> ${e(rec.fechaEmision)} · <strong>Medio de pago:</strong> ${e(pay?.medioPago || 'Yape')}</p>
          <p style="background:#fdf6e3;border:1px solid #e4a104;border-radius:8px;padding:8px 12px;margin:10px 0">
            <strong>Mes de inicio de factura:</strong> ${e(startMonth)} &nbsp;|&nbsp; <strong>Mes de fin de factura:</strong> ${e(endMonth)}
          </p>
          <table>
            <thead>
              <tr><th>CONCEPTO</th><th>PERÍODO</th><th>IMPORTE</th></tr>
            </thead>
            <tbody>
              <tr>
                <td>Pago de alquiler de habitación</td>
                <td>${e(pay?.periodo || 'Mensualidad')}</td>
                <td>${euro(rec.montoTotal)}</td>
              </tr>
            </tbody>
          </table>
          <div class="totals">
            <p style="margin:4px 0">Op. Gravada / Subtotal: <strong>S/ ${subtotal}</strong></p>
            <p style="margin:4px 0">IGV (18%): <strong>S/ ${Number(rec.impuesto || 0).toFixed(2)}</strong></p>
            <h3 style="margin:8px 0;color:#141414">Importe Total: ${euro(rec.montoTotal)}</h3>
          </div>
          <div class="no-print" style="margin-top:20px;display:flex;gap:10px;justify-content:flex-end">
            <button class="btn-print" onclick="window.print()">Imprimir / Guardar PDF</button>
          </div>
        </div>
      </body>
      </html>`);
    win.document.close();
  }

  function syncSocialLinks() {
    const tiktok = S.data.settings?.tiktokUrl || 'https://www.tiktok.com/';
    const facebook = S.data.settings?.facebookUrl || 'https://www.facebook.com/';
    document.querySelectorAll('a[data-social="tiktok"]').forEach(a => { a.href = tiktok; });
    document.querySelectorAll('a[data-social="facebook"]').forEach(a => { a.href = facebook; });
  }

  /* ==================== ROUTER PRINCIPAL ==================== */
  function render() {
    syncSocialLinks();
    const [rawRoute, query = ''] = location.hash.slice(1).split('?');
    const defaultRoute = isAdminPortal ? 'login' : 'home';
    currentKey = Object.hasOwn(screens, rawRoute) ? rawRoute : defaultRoute;
    if (currentKey === 'roomBusy') currentKey = 'room';
    context = Object.fromEntries(new URLSearchParams(query));
    const meta = screens[currentKey];
    document.title = `AlkiLix · ${meta.title}`;

    const publicHeader = document.getElementById('public-header');
    const publicLayout = document.getElementById('public-layout');
    const publicFooter = document.getElementById('public-footer');
    const viewHome = document.getElementById('view-home');
    const viewRoom = document.getElementById('view-room');
    const viewLogin = document.getElementById('view-login');
    const viewRegister = document.getElementById('view-register');
    const workspaceLayout = document.getElementById('workspace-layout');

    if (publicHeader) publicHeader.hidden = true;
    if (publicLayout) publicLayout.hidden = true;
    if (publicFooter) publicFooter.hidden = true;
    if (viewLogin) viewLogin.hidden = true;
    if (viewRegister) viewRegister.hidden = true;
    if (workspaceLayout) workspaceLayout.hidden = true;

    // 1. Vistas de Autenticación (Páginas 3 y 4 de Figma)
    if (currentKey === 'login') {
      if (viewLogin) {
        viewLogin.hidden = false;
        animate(viewLogin.querySelector('.auth-form-box'));
      }
      return;
    }
    if (currentKey === 'register' && viewRegister) {
      viewRegister.hidden = false;
      animate(viewRegister.querySelector('.auth-form-box'));
      return;
    }

    // 2. Vistas Públicas (Páginas 1 y 2 de Figma)
    if (meta.role === 'public' && publicLayout) {
      if (publicHeader) publicHeader.hidden = false;
      publicLayout.hidden = false;
      if (publicFooter) publicFooter.hidden = false;
      updateHeaderAuth();

      if (currentKey === 'room') {
        if (viewHome) viewHome.hidden = true;
        if (viewRoom) {
          viewRoom.hidden = false;
          renderRoomDetail(context.room);
          animate(viewRoom);
        }
      } else {
        if (viewRoom) viewRoom.hidden = true;
        if (viewHome) {
          viewHome.hidden = false;
          renderHomeCatalog();
          animate(viewHome);
          if (currentKey === 'catalog') {
            setTimeout(() => document.getElementById('catalog-section')?.scrollIntoView({ behavior: 'smooth' }), 50);
          }
        }
      }
      return;
    }

    // 3. Área Privada Única: acceso controlado por rol del Superadmin (CU-14)
    if (!workspaceLayout) return;
    const activeUser = S.user();
    if (!activeUser) {
      go('login');
      return;
    }
    const userIsAdmin = activeUser.role === 'admin' || activeUser.role === 'superadmin' || activeUser.id === 'u-vidman-admin';
    if (meta.role === 'admin' && !userIsAdmin) {
      toast('Acceso restringido: esta sección requiere rol de Superadmin o Administrador.');
      go('client');
      return;
    }
    workspaceLayout.hidden = false;
    const isAdmin = meta.role === 'admin' && userIsAdmin;
    const u = activeUser;

    const sidebar = document.getElementById('sidebar');
    const rolePill = document.getElementById('sidebar-role-pill');
    const navClient = document.getElementById('sidebar-nav-client');
    const navAdmin = document.getElementById('sidebar-nav-admin');
    const helpTitle = document.getElementById('sidebar-help-title');
    const helpText = document.getElementById('sidebar-help-text');
    const breadcrumb = document.getElementById('workspace-breadcrumb');
    const avatar = document.getElementById('workspace-avatar');
    const userName = document.getElementById('workspace-user-name');
    const userRole = document.getElementById('workspace-user-role');
    const newReqBadge = document.getElementById('admin-new-req-badge');

    const isSuperAdmin = u.id === 'u-vidman-admin' || u.role === 'superadmin';
    if (sidebar) {
      sidebar.classList.toggle('admin', isAdmin);
      sidebar.classList.remove('open');
      let backdrop = document.getElementById('sidebar-backdrop');
      if (!backdrop && sidebar.parentElement) {
        backdrop = document.createElement('div');
        backdrop.id = 'sidebar-backdrop';
        backdrop.className = 'sidebar-backdrop';
        backdrop.setAttribute('data-command', 'close-menu');
        sidebar.insertAdjacentElement('afterend', backdrop);
      }
      if (backdrop) backdrop.classList.remove('open');
      document.body.classList.remove('menu-open');
    }
    if (rolePill) rolePill.textContent = isAdmin ? (isSuperAdmin ? 'SUPERADMIN' : 'ADMINISTRACIÓN') : 'ÁREA DE CLIENTE';
    if (navClient) navClient.hidden = isAdmin;
    if (navAdmin) navAdmin.hidden = !isAdmin;
    if (helpTitle) helpTitle.textContent = isAdmin ? 'Todo bajo control' : '¿Te echamos una mano?';
    if (helpText) {
      const contactPhone = S.data.owners?.[0]?.telefono || S.data.settings?.phone || '999 000 000';
      helpText.innerHTML = isAdmin
        ? 'Gestiona roles, espacios y pagos.'
        : `Contacto: <a href="tel:${e(contactPhone.replace(/\s+/g, ''))}" style="text-decoration:underline;font-weight:600">${e(contactPhone)}</a>`;
    }
    if (breadcrumb) breadcrumb.textContent = isAdmin ? `${isSuperAdmin ? 'Superadmin' : 'Administración'} / ${meta.crumb || 'Resumen'}` : `Mi espacio / ${meta.crumb || 'Inicio'}`;
    if (avatar) avatar.textContent = u.initials || 'VR';
    if (userName) userName.textContent = u.name;
    if (userRole) userRole.textContent = isAdmin ? (isSuperAdmin ? 'Superadmin' : 'Administrador') : 'Cliente';
    if (newReqBadge) {
      const pendingNewReqs = S.data.requests.filter(r => r.status === 'Nueva' && !r.attended).length;
      newReqBadge.textContent = String(pendingNewReqs);
      newReqBadge.hidden = pendingNewReqs === 0;
    }
    renderNotifications(u, isAdmin);

    document.querySelectorAll('#sidebar .sidebar-nav a[data-nav]').forEach(a => {
      const targetNav = meta.nav || currentKey;
      a.classList.toggle('active', a.getAttribute('data-nav') === targetNav);
    });

    const viewClient = document.getElementById('view-client');
    const viewAdminRooms = document.getElementById('view-admin-rooms');
    const viewAdminRequests = document.getElementById('view-admin-requests');
    const viewExtra = document.getElementById('view-workspace-extra');

    if (viewClient) viewClient.hidden = true;
    if (viewAdminRooms) viewAdminRooms.hidden = true;
    if (viewAdminRequests) viewAdminRequests.hidden = true;
    if (viewExtra) viewExtra.hidden = true;

    if (!isAdmin) {
      if (['clientRequests', 'clientSaved', 'clientRental', 'clientProfile'].includes(currentKey)) {
        viewExtra.hidden = false;
        viewExtra.innerHTML = V.renderExtraView(currentKey, { accountTenantId, searchQuery, searchCategory, reserveRoomId, showReserveForm });
        animate(viewExtra);
      } else if (viewClient) {
        viewClient.hidden = false;
        renderClientPanel();
        animate(viewClient);
      }
    } else if (currentKey === 'requests' && viewAdminRequests) {
      viewAdminRequests.hidden = false;
      renderAdminRequests();
      animate(viewAdminRequests);
    } else if (['tenants', 'rentals', 'payments', 'observations', 'reports', 'settings'].includes(currentKey) && viewExtra) {
      viewExtra.hidden = false;
      viewExtra.innerHTML = V.renderExtraView(currentKey, { accountTenantId, paymentTenantId, searchQuery, searchCategory });
      if (currentKey === 'observations') syncObservationXorFields();
      animate(viewExtra);
    } else if (viewAdminRooms) {
      viewAdminRooms.hidden = false;
      renderAdminRooms();
      animate(viewAdminRooms);
    }
  }

  function syncObservationXorFields() {
    const sel = document.getElementById('obs-target-type');
    const roomField = document.getElementById('obs-room-field');
    const tenantField = document.getElementById('obs-tenant-field');
    if (!sel || !roomField || !tenantField) return;
    const isRoom = sel.value === 'room';
    roomField.hidden = !isRoom;
    tenantField.hidden = isRoom;
  }

  function openRequestDetailModal(reqId) {
    const req = (S.data.requests || []).find(r => r.id === String(reqId));
    const modal = document.getElementById('request-detail-modal');
    const body = document.getElementById('request-detail-modal-body');
    if (!req || !modal || !body) return;

    const rm = S.data.rooms.find(item => item.id === String(req.roomId)) || {
      id: req.roomId || '—',
      name: `Habitación ${req.roomId || ''}`,
      neighborhood: 'Av. Floral',
      city: 'Puno',
      address: 'Cerca a la UNA Puno · Puno',
      price: 200,
      size: 16,
      bed: 'Cama doble',
      orientation: 'Exterior',
      status: 'Disponible',
      metro: 'A pocos minutos a pie de la UNA Puno',
      image: 'room-5'
    };

    const adminResponseText = req.adminReply
      ? req.adminReply
      : (req.nextStep || 'Tu solicitud fue recibida. Administración te responderá pronto.');

    body.innerHTML = `
      <div class="ws-card-head" style="margin-bottom:4px">
        <div>
          <span class="eyebrow" style="margin-bottom:4px">SOLICITUD · ${e(req.id)}</span>
          <h2 style="margin:0">Detalle de mi solicitud</h2>
        </div>
        <button type="button" class="icon-button" data-command="close-request-detail-modal" aria-label="Cerrar">×</button>
      </div>

      <div style="display:flex;gap:14px;align-items:center;padding:12px;border:1px solid var(--line);border-radius:12px;background:var(--mint-soft)">
        <img src="${e(roomImg(rm.image))}" alt="${e(rm.name)}" style="width:92px;height:72px;object-fit:cover;border-radius:10px;flex-shrink:0">
        <div style="min-width:0">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
            <strong style="font-size:15px">${e(rm.name)} · Hab. ${e(rm.id)}</strong>
            ${badge(rm.status)}
          </div>
          <div style="font-size:13px;font-weight:700;color:var(--ink);margin-top:2px">${euro(rm.price)} /mes · Garantía: ${euro(rm.price)}</div>
          <div style="font-size:12px;color:var(--muted)">${e(rm.address || `${rm.neighborhood}, ${rm.city || 'Puno'}`)}</div>
          <div style="font-size:12px;color:var(--muted)">${e(rm.size)} m² · Máx. ${Math.max(1, Number(rm.capacity) || 1)} ${Math.max(1, Number(rm.capacity) || 1) === 1 ? 'persona' : 'personas'} · ${e(rm.furnished || 'Amoblada')} · ${e(rm.bathroom || 'Baño privado')} · ${(rm.wifi === undefined || rm.wifi) ? 'Wi-Fi incluido' : 'Sin Wi-Fi'}</div>
          <div style="font-size:11.5px;color:var(--muted)">${e(rm.metro || 'Cerca a la UNA Puno')}</div>
        </div>
      </div>

      <div style="padding:12px 14px;border:1px solid var(--gold);border-left:4px solid var(--gold);border-radius:10px;background:var(--mint)">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:4px">
          <strong style="font-size:13px">Fecha y hora de visita</strong>
          ${badge(req.status)}
        </div>
        <p style="margin:0;font-size:13px;color:var(--ink);font-weight:600">${e(req.visitDate || 'Aún por confirmar fecha y hora con administración')}</p>
        <small style="color:var(--muted)">Entrada prevista: ${e(req.entry)} · Estancia deseada: ${e(req.stay)}</small>
      </div>

      <div style="padding:12px 14px;border:1px solid var(--line);border-radius:10px;background:var(--white)">
        <strong style="display:block;font-size:13px;margin-bottom:4px;color:var(--ink)">Respuesta del administrador</strong>
        <p style="margin:0;font-size:13px;color:var(--ink);white-space:pre-line">${e(adminResponseText)}</p>
      </div>

      <div style="padding:12px 14px;border:1px solid var(--line);border-radius:10px;background:var(--mint-soft)">
        <strong style="display:block;font-size:13px;margin-bottom:4px;color:var(--ink)">Mensaje que enviaste (${e(req.date)})</strong>
        <p style="margin:0;font-size:13px;color:var(--muted)">${e(req.about)}</p>
      </div>

      <div class="actions" style="justify-content:flex-end">
        ${rm.status === 'Disponible' ? `<button type="button" class="button small" data-command="open-reserve-room" data-id="${e(rm.id)}">Reservar y pagar →</button>` : ''}
        <a href="#room?room=${e(rm.id)}" class="button secondary small" data-command="close-request-detail-link" data-room="${e(rm.id)}">Ver página de habitación ↗</a>
        <button type="button" class="button small" data-command="close-request-detail-modal">Cerrar</button>
      </div>
    `;
    modal.showModal();
  }

  function openContactModal({ name, phone, email, subject, body, requestId = '' }) {
    const modal = document.getElementById('contact-modal');
    if (!modal) {
      toast(`Contacto: ${name} · Tel: ${phone} · Correo: ${email}`);
      return;
    }
    const titleEl = document.getElementById('contact-modal-title');
    const phoneEl = document.getElementById('contact-modal-phone');
    const emailLinkEl = document.getElementById('contact-modal-email-link');
    const toEl = document.getElementById('contact-modal-to');
    const subjectEl = document.getElementById('contact-modal-subject');
    const bodyEl = document.getElementById('contact-modal-body');
    const reqIdEl = document.getElementById('contact-modal-req-id');

    if (titleEl) titleEl.textContent = `Contactar con ${name}`;
    if (phoneEl) {
      phoneEl.textContent = phone || '—';
      phoneEl.href = `tel:${String(phone || '').replace(/\s+/g, '')}`;
    }
    if (emailLinkEl) {
      emailLinkEl.textContent = email || '—';
      emailLinkEl.href = `mailto:${email || ''}`;
    }
    if (toEl) toEl.value = email || '';
    if (subjectEl) subjectEl.value = subject || '';
    if (bodyEl) bodyEl.value = body || '';
    if (reqIdEl) reqIdEl.value = requestId || '';
    modal.showModal();
  }

  function go(route, params = {}) {
    const qs = Object.keys(params).length ? '?' + new URLSearchParams(params) : '';
    const target = '#' + route + qs;
    if (location.hash === target) render();
    else location.hash = target;
  }

  function exportCsv(filename, rows) {
    const csv = '\ufeff' + rows.map(r => r.map(v => `"${String(v ?? '').replaceAll('"', '""')}"`).join(';')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast('Archivo descargado correctamente.');
  }

  /* ==================== EVENTOS E INTERACCIONES ==================== */
  document.addEventListener('click', event => {
    const pop = document.getElementById('notif-popover');
    if (pop && !pop.hidden && !event.target.closest('#notif-popover') && !event.target.closest('#workspace-bell-btn')) {
      pop.hidden = true;
    }

    const brandLink = event.target.closest('a.brand');
    if (brandLink) {
      if (isAdminPortal) {
        location.href = 'index.html#home';
        return;
      }
      event.preventDefault();
      catalogFilterStatus = '';
      catalogMaxPrice = '';
      catalogNeighborhood = '';
      const nhInput = document.getElementById('search-neighborhood');
      const maxSel = document.getElementById('search-max');
      if (nhInput) nhInput.value = '';
      if (maxSel) maxSel.value = '';
      go('home');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    const scrollTarget = event.target.closest('[data-scroll]');
    if (scrollTarget) {
      event.preventDefault();
      const id = scrollTarget.getAttribute('data-scroll');
      if (currentKey !== 'home') go('home');
      setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }), 60);
      return;
    }

    const filterBtn = event.target.closest('[data-filter-status]');
    if (filterBtn) {
      catalogFilterStatus = filterBtn.getAttribute('data-filter-status') || '';
      renderHomeCatalog();
      return;
    }

    const reqCounterBtn = event.target.closest('[data-req-filter-status]');
    if (reqCounterBtn) {
      const st = reqCounterBtn.getAttribute('data-req-filter-status') || '';
      const sel = document.getElementById('admin-req-status');
      if (sel) sel.value = st;
      renderAdminRequests();
      return;
    }

    const payMethodBtn = event.target.closest('[data-select-payment-method]');
    if (payMethodBtn) {
      const form = payMethodBtn.closest('form');
      const val = payMethodBtn.getAttribute('data-select-payment-method');
      const defBank = payMethodBtn.getAttribute('data-default-bank');
      const defVal = payMethodBtn.getAttribute('data-default-validation');
      if (form) {
        const wasActive = payMethodBtn.classList.contains('active');
        const drawer = form.querySelector('[data-pay-drawer]');
        const hiddenInput = form.querySelector('input[name="medioPago"]');

        if (wasActive && drawer && !drawer.hidden) {
          payMethodBtn.classList.remove('active');
          drawer.hidden = true;
          if (hiddenInput) hiddenInput.value = '';
          return;
        }

        form.querySelectorAll('[data-select-payment-method]').forEach(btn => {
          btn.classList.toggle('active', btn === payMethodBtn);
        });
        if (hiddenInput) hiddenInput.value = val;
        if (drawer) {
          drawer.hidden = false;
          animate(drawer);
        }

        const banner = form.querySelector('[data-pay-method-banner]');
        if (banner) {
          banner.textContent = val === 'Yape'
            ? 'Forma elegida: Yape (999 000 000 · Vidman Roque)'
            : val === 'Efectivo'
              ? 'Forma elegida: Pago en Efectivo (S/)'
              : 'Forma elegida: Validar depósito bancario (BCP / Interbank / BBVA / BN)';
        }

        const bankWrap = form.querySelector('[data-pay-bank-wrap]');
        const opWrap = form.querySelector('[data-pay-op-wrap]');
        const opLabel = form.querySelector('[data-pay-op-label]');
        const bankOpRow = form.querySelector('[data-pay-bank-op-row]');
        const valWrap = form.querySelector('[data-pay-validation-wrap]');
        const bankSel = form.querySelector('select[name="bancoDeposito"]');
        const valSel = form.querySelector('select[name="estadoValidacion"]');
        const opInput = form.querySelector('input[name="numeroOperacion"]');

        if (bankSel && defBank) bankSel.value = defBank;
        if (valSel && defVal) valSel.value = defVal;

        const isCash = val === 'Efectivo';
        const isYape = val === 'Yape';
        if (bankOpRow) bankOpRow.hidden = isCash;
        if (bankWrap) bankWrap.hidden = isCash || isYape;
        if (opWrap) opWrap.hidden = isCash;
        if (valWrap) valWrap.hidden = isCash;
        if (opLabel) {
          opLabel.textContent = isYape
            ? 'Código de aprobación Yape *'
            : 'N° de operación del depósito *';
        }
        if (opInput) {
          opInput.required = !isCash;
          opInput.placeholder = isYape
            ? 'Ej. YAPE-482910'
            : val === 'Depósito bancario'
              ? 'Ej. DEP-009281'
              : 'Opcional';
        }
      }
      return;
    }

    const reqRow = event.target.closest('[data-select-request]');
    if (reqRow && !event.target.closest('[data-no-row-select]')) {
      selectedRequestId = reqRow.getAttribute('data-select-request');
      renderAdminRequests();
      return;
    }

    const cmdBtn = event.target.closest('[data-command]');
    if (!cmdBtn) return;
    event.preventDefault();
    const cmd = cmdBtn.getAttribute('data-command');

    switch (cmd) {
      case 'toggle-password': {
        const wrap = cmdBtn.closest('.input-with-icon');
        const input = wrap?.querySelector('input');
        if (input) input.type = input.type === 'password' ? 'text' : 'password';
        break;
      }
      case 'toggle-fav': {
        const roomId = cmdBtn.getAttribute('data-id');
        const saved = S.toggleSaved(roomId);
        toast(saved ? 'Habitación añadida a tus guardadas ♥' : 'Habitación quitada de guardadas');
        render();
        break;
      }
      case 'reset-filters': {
        catalogFilterStatus = '';
        catalogMaxPrice = '';
        catalogNeighborhood = '';
        const nhInput = document.getElementById('search-neighborhood');
        const maxSel = document.getElementById('search-max');
        if (nhInput) nhInput.value = '';
        if (maxSel) maxSel.value = '';
        renderHomeCatalog();
        toast('Filtros restablecidos.');
        break;
      }
      case 'open-user-settings':
        go(isAdminPortal || ['admin', 'superadmin'].includes(S.user()?.role) ? 'settings' : 'clientProfile');
        break;
      case 'logout':
        S.logout();
        go(isAdminPortal ? 'login' : 'home');
        toast('Has cerrado sesión.');
        break;
      case 'menu': {
        const sb = document.getElementById('sidebar');
        let bd = document.getElementById('sidebar-backdrop');
        if (sb && !bd && sb.parentElement) {
          bd = document.createElement('div');
          bd.id = 'sidebar-backdrop';
          bd.className = 'sidebar-backdrop';
          bd.setAttribute('data-command', 'close-menu');
          sb.insertAdjacentElement('afterend', bd);
        }
        const isOpen = sb ? sb.classList.toggle('open') : false;
        if (bd) bd.classList.toggle('open', isOpen);
        document.body.classList.toggle('menu-open', isOpen);
        break;
      }
      case 'close-menu': {
        document.getElementById('sidebar')?.classList.remove('open');
        document.getElementById('sidebar-backdrop')?.classList.remove('open');
        document.body.classList.remove('menu-open');
        break;
      }
      case 'open-photo-lightbox': {
        const idx = Number(cmdBtn.getAttribute('data-photo-idx') || 0);
        openPhotoLightbox(currentDetailRoom, idx);
        break;
      }
      case 'lightbox-prev': {
        lightboxIndex -= 1;
        renderLightboxView();
        break;
      }
      case 'lightbox-next': {
        lightboxIndex += 1;
        renderLightboxView();
        break;
      }
      case 'lightbox-select': {
        lightboxIndex = Number(cmdBtn.getAttribute('data-photo-idx') || 0);
        renderLightboxView();
        break;
      }
      case 'close-photo-lightbox': {
        document.getElementById('photo-lightbox-modal')?.close();
        break;
      }
      case 'open-room-modal': {
        editingRoomMode = false;
        const modal = document.getElementById('room-modal');
        const idInput = document.getElementById('modal-room-id');
        document.getElementById('room-modal-title').textContent = 'Añadir habitación (CU-02)';
        if (idInput) {
          idInput.readOnly = false;
          idInput.value = String(100 + S.data.rooms.length + 1);
        }
        const setVal = (id, val) => { const el = document.getElementById(id); if (el) el.value = val; };
        const setChk = (id, val) => { const el = document.getElementById(id); if (el) el.checked = Boolean(val); };
        setVal('modal-room-name', '');
        setVal('modal-room-hood', 'Av. Floral');
        setVal('modal-room-price', '200');
        setVal('modal-room-size', '16');
        setVal('modal-room-capacity', '1');
        setVal('modal-room-status', 'Disponible');
        setVal('modal-room-entry', 'Inmediata');
        setVal('modal-room-furnished', 'Amoblada');
        setVal('modal-room-bathroom', 'Baño privado');
        setVal('modal-room-bed', 'Cama plaza y media');
        setVal('modal-room-orientation', 'Exterior');
        setVal('modal-room-metro-preset', 'A 3 min a pie de la puerta principal de la UNA Puno');
        const metroInput = document.getElementById('modal-room-metro');
        if (metroInput) {
          metroInput.value = 'A 3 min a pie de la puerta principal de la UNA Puno';
          metroInput.hidden = true;
        }
        setVal('modal-room-desc1', '');
        setVal('modal-room-wifi', '1');
        setVal('modal-room-hotwater', '1');
        setVal('modal-room-utilities', '1');
        setVal('modal-room-private-entry', '0');
        setChk('modal-room-desk', true);
        setChk('modal-room-closet', true);
        setChk('modal-room-kitchen', true);
        setChk('modal-room-laundry', true);

        const resetSlot = (slot, defVal) => {
          const sfx = slot === 1 ? '' : String(slot);
          const hid = document.getElementById(`modal-room-image${sfx}`);
          const prv = document.getElementById(`modal-room-image${sfx}-preview`);
          const fil = document.getElementById(`modal-room-image${sfx}-file`);
          const pre = document.getElementById(`modal-room-image${sfx}-preset`);
          if (hid) hid.value = defVal;
          if (prv) prv.src = roomImg(defVal);
          if (fil) fil.value = '';
          if (pre) pre.value = defVal;
        };
        resetSlot(1, 'room-5');
        resetSlot(2, 'detail');
        resetSlot(3, 'detail-side');
        const multiEl = document.getElementById('modal-room-multi-files');
        if (multiEl) multiEl.value = '';
        syncRoomModalSummaryPills();
        modal?.showModal();
        break;
      }
      case 'edit-room': {
        editingRoomMode = true;
        const rm = S.data.rooms.find(r => r.id === cmdBtn.getAttribute('data-id'));
        if (!rm) break;
        const idInput = document.getElementById('modal-room-id');
        document.getElementById('room-modal-title').textContent = `Editar ${rm.name} · ${rm.id}`;
        if (idInput) {
          idInput.readOnly = true;
          idInput.value = rm.id;
        }
        const setVal = (id, val) => { const el = document.getElementById(id); if (el) el.value = val; };
        const setChk = (id, val) => { const el = document.getElementById(id); if (el) el.checked = Boolean(val); };
        const furnished = rm.furnished || 'Amoblada';
        setVal('modal-room-name', rm.name || '');
        setVal('modal-room-hood', rm.neighborhood || 'Av. Floral');
        setVal('modal-room-price', rm.price || 200);
        setVal('modal-room-size', rm.size || 16);
        setVal('modal-room-capacity', Math.max(1, Number(rm.capacity) || 1));
        setVal('modal-room-status', rm.status || 'Disponible');

        const entrySel = document.getElementById('modal-room-entry');
        const entryVal = rm.entry || 'Inmediata';
        if (entrySel) {
          if (![...entrySel.options].some(o => o.value === entryVal)) {
            const customOpt = document.createElement('option');
            customOpt.value = entryVal;
            customOpt.textContent = entryVal;
            entrySel.appendChild(customOpt);
          }
          entrySel.value = entryVal;
        }

        setVal('modal-room-furnished', furnished);
        setVal('modal-room-bathroom', rm.bathroom || 'Baño privado');
        setVal('modal-room-bed', rm.bed || 'Cama plaza y media');
        setVal('modal-room-orientation', rm.orientation || 'Exterior');

        const metroPreset = document.getElementById('modal-room-metro-preset');
        const metroInput = document.getElementById('modal-room-metro');
        const metroVal = rm.metro || 'A 3 min a pie de la puerta principal de la UNA Puno';
        if (metroPreset && metroInput) {
          const matchesPreset = [...metroPreset.options].some(o => o.value === metroVal && o.value !== '__custom__');
          metroPreset.value = matchesPreset ? metroVal : '__custom__';
          metroInput.value = metroVal;
          metroInput.hidden = matchesPreset;
        }

        setVal('modal-room-desc1', rm.description1 || '');

        setVal('modal-room-wifi', (rm.wifi !== undefined ? Boolean(rm.wifi) : true) ? '1' : '0');
        setVal('modal-room-hotwater', (rm.hotWater !== undefined ? Boolean(rm.hotWater) : true) ? '1' : '0');
        setVal('modal-room-utilities', (rm.utilitiesIncluded !== undefined ? Boolean(rm.utilitiesIncluded) : true) ? '1' : '0');
        setVal('modal-room-private-entry', Boolean(rm.privateEntry) ? '1' : '0');
        setChk('modal-room-desk', rm.desk !== undefined ? rm.desk : (furnished !== 'Sin amoblar'));
        setChk('modal-room-closet', rm.closet !== undefined ? rm.closet : (furnished !== 'Sin amoblar'));
        setChk('modal-room-kitchen', rm.kitchen !== undefined ? rm.kitchen : true);
        setChk('modal-room-laundry', rm.laundry !== undefined ? rm.laundry : true);

        const loadSlot = (slot, val, fallback) => {
          const sfx = slot === 1 ? '' : String(slot);
          const v = val || fallback;
          const hid = document.getElementById(`modal-room-image${sfx}`);
          const prv = document.getElementById(`modal-room-image${sfx}-preview`);
          const fil = document.getElementById(`modal-room-image${sfx}-file`);
          const pre = document.getElementById(`modal-room-image${sfx}-preset`);
          if (hid) hid.value = v;
          if (prv) prv.src = roomImg(v);
          if (fil) fil.value = '';
          if (pre && [...pre.options].some(o => o.value === v)) {
            pre.value = v;
          }
        };
        loadSlot(1, rm.image, 'room-5');
        loadSlot(2, rm.image2, 'detail');
        loadSlot(3, rm.image3, 'detail-side');
        const multiEl = document.getElementById('modal-room-multi-files');
        if (multiEl) multiEl.value = '';
        syncRoomModalSummaryPills();
        document.getElementById('room-modal')?.showModal();
        break;
      }
      case 'close-room-modal':
        document.getElementById('room-modal')?.close();
        break;
      case 'open-reserve-room': {
        document.getElementById('request-detail-modal')?.close();
        const targetRoomId = cmdBtn.getAttribute('data-id') || '';
        const u = S.user();
        if (!u) {
          pendingReserveRoomId = targetRoomId;
          toast('Inicia sesión o crea tu cuenta de cliente para reservar y pagar esta habitación.');
          go('login');
          break;
        }
        if (u.role === 'admin' || u.role === 'superadmin' || u.id === 'u-vidman-admin') {
          go('rentals');
          toast('Desde aquí puedes registrar el alquiler directamente como Superadmin.');
          break;
        }
        reserveRoomId = targetRoomId;
        showReserveForm = true;
        go('clientRental');
        setTimeout(() => document.getElementById('client-reserve-pay-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
        break;
      }
      case 'toggle-client-reserve': {
        showReserveForm = true;
        render();
        setTimeout(() => document.getElementById('client-reserve-pay-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
        break;
      }
      case 'delete-user': {
        const userId = cmdBtn.getAttribute('data-id');
        const removed = S.deleteUser(userId);
        if (removed) {
          toast(`Usuario «${removed.name}» eliminado correctamente.`);
          render();
        }
        break;
      }
      case 'inspect-tenant-account': {
        accountTenantId = Number(cmdBtn.getAttribute('data-id') || 1);
        render();
        break;
      }
      case 'send-tenant-credentials': {
        const name = cmdBtn.getAttribute('data-name') || 'Inquilino';
        const email = cmdBtn.getAttribute('data-email') || '';
        const phone = cmdBtn.getAttribute('data-phone') || '—';
        const dni = cmdBtn.getAttribute('data-dni') || '';
        const savedPass = cmdBtn.getAttribute('data-password') || '';
        const regBy = cmdBtn.getAttribute('data-reg-by') || 'admin';
        const baseDir = (location.pathname || '/').endsWith('/')
          ? location.pathname
          : /\.[a-z0-9]+$/i.test(location.pathname)
            ? location.pathname.replace(/[^/]+$/, '')
            : `${location.pathname}/`;
        const loginUrl = `${location.origin}${baseDir}#login`;
        const isClientSelfRegistered = regBy === 'client' && savedPass && savedPass !== 'libre' && savedPass !== dni;
        const passLine = isClientSelfRegistered
          ? `• Contraseña creada en tu registro: ${savedPass}`
          : `• Contraseña (DNI): ${dni || savedPass}`;

        openContactModal({
          name: `${name} (Credenciales)`,
          phone,
          email,
          subject: 'AlkiLix · Tus credenciales de acceso para gestionar tus pagos',
          body: `Hola ${name},\n\nYa tienes tu cuenta activa en AlkiLix para consultar tu alquiler, revisar tu estado de cuenta y administrar tus pagos (Yape o Depósito bancario).\n\nTus credenciales de acceso son:\n• Portal de ingreso: ${loginUrl}\n• Correo electrónico: ${email}\n${passLine}\n\nSaludos,\nVidman Roque · Administración AlkiLix`,
          requestId: ''
        });
        break;
      }
      case 'print-receipt': {
        openPrintableReceipt(cmdBtn.getAttribute('data-id'));
        break;
      }
      case 'validate-payment': {
        const payId = cmdBtn.getAttribute('data-id');
        S.validatePayment(payId, 'Validado').then(res => {
          if (res && res.ok === false) {
            toast(res.error || 'No se pudo validar el depósito.');
            return;
          }
          toast(`Depósito #${payId} validado correctamente. Período marcado como Pagado y Boleta emitida.`);
          render();
        });
        break;
      }
      case 'quick-cash-payment': {
        const periodId = Number(cmdBtn.getAttribute('data-period-id') || 0);
        const tenantId = Number(cmdBtn.getAttribute('data-tenant-id') || 1);
        const montoPagado = Number(cmdBtn.getAttribute('data-amount') || 0);
        const todayIso = new Date().toISOString().slice(0, 10);
        S.createPayment({
          tenantId,
          periodId,
          montoPagado,
          fechaPago: todayIso,
          medioPago: 'Efectivo',
          bancoDeposito: 'Efectivo / Caja',
          numeroOperacion: `EFE-${String(Date.now()).slice(-6)}`,
          estadoValidacion: 'Validado',
          tipoComprobante: 'Boleta'
        }).then(res => {
          if (res && res.ok === false) {
            toast(res.error || 'No se pudo registrar el pago en efectivo.');
            return;
          }
          toast(`Pago en efectivo de S/ ${montoPagado} registrado y validado. Boleta emitida.`);
          render();
        });
        break;
      }
      case 'reject-payment': {
        const payId = cmdBtn.getAttribute('data-id');
        S.validatePayment(payId, 'Rechazado').then(res => {
          if (res && res.ok === false) {
            toast(res.error || 'No se pudo rechazar el depósito.');
            return;
          }
          toast(`Depósito #${payId} marcado como Rechazado. El período vuelve a estado Pendiente.`);
          render();
        });
        break;
      }
      case 'export-rooms':
        exportCsv('alkilix-habitaciones.csv', [
          ['Código', 'Nombre', 'Barrio', 'Precio S/', 'Superficie m2', 'Capacidad (personas)', 'Mobiliario', 'Baño', 'Cama', 'Wi-Fi', 'Luz y Agua Incl.', 'Disponibilidad', 'Entrada'],
          ...S.data.rooms.map(r => [
            r.id,
            r.name,
            r.neighborhood,
            r.price,
            r.size,
            Math.max(1, Number(r.capacity) || 1),
            r.furnished || 'Amoblada',
            r.bathroom || 'Baño privado',
            r.bed || 'Cama plaza y media',
            (r.wifi === undefined || r.wifi) ? 'Sí' : 'No',
            (r.utilitiesIncluded === undefined || r.utilitiesIncluded) ? 'Sí' : 'No',
            r.status,
            r.entry
          ])
        ]);
        break;
      case 'export-requests':
        exportCsv('alkilix-solicitudes.csv', [
          ['Código', 'Interesado', 'Correo', 'Habitación', 'Estado', 'Fecha'],
          ...S.data.requests.map(r => [r.id, r.name, r.email, r.roomId, r.status, r.date])
        ]);
        break;
      case 'contact-applicant': {
        const req = S.data.requests.find(r => r.id === selectedRequestId) || S.data.requests[0];
        if (!req) {
          toast('No hay ninguna solicitud seleccionada.');
          break;
        }
        const rm = S.data.rooms.find(r => r.id === String(req.roomId)) || {
          id: req.roomId || '101',
          name: `Habitación ${req.roomId || '101'}`,
          neighborhood: 'Av. Floral',
          city: 'Puno',
          address: 'Cerca a la UNA Puno · Puno',
          price: 200,
          size: 16,
          bed: 'Cama doble',
          orientation: 'Exterior',
          status: 'Disponible',
          metro: 'A pocos minutos a pie de la UNA Puno',
          description1: 'Habitación luminosa y equipada.',
          description2: 'Incluye wifi y zonas comunes.'
        };
        const dayVal = document.getElementById('insp-visit-date-input')?.value || '';
        const timeVal = document.getElementById('insp-visit-time-input')?.value || '';
        const scheduledVisit = dayVal ? `${dayVal} · ${timeVal || '17:00'} h` : (req.visitDate || '');
        const owner = S.data.owners?.[0] || S.data.settings || {};
        const contactPhone = owner.telefono || owner.phone || '930 155 890';
        const contactEmail = owner.correo || owner.email || 'vidmanmamani@gmail.com';

        const visitBlock = scheduledVisit
          ? `\nVISITA AGENDADA:\n• Fecha y hora: ${scheduledVisit}\n• Punto de referencia: ${rm.address || `${rm.neighborhood}, Puno`}\n`
          : `\nVISITA:\n• Indícanos el día y hora que prefieras para coordinar tu visita.\n`;

        const fullRoomBody = [
          `Hola ${req.name},`,
          ``,
          `Gracias por tu interés en AlkiLix (Solicitud ${req.id}). Aquí tienes toda la información detallada de la habitación:`,
          ``,
          `DETALLES DE LA HABITACIÓN:`,
          `• Habitación: ${rm.name} (Hab. ${rm.id})`,
          `• Estado actual: ${rm.status}`,
          `• Precio mensual: S/ ${rm.price} /mes (Garantía: S/ ${rm.price})`,
          `• Ubicación: ${rm.address || `${rm.neighborhood}, ${rm.city || 'Puno'}`}`,
          `• Referencia: ${rm.metro || 'Cerca a la UNA Puno'}`,
          `• Características: ${rm.size} m² · Capacidad máx.: ${Math.max(1, Number(rm.capacity) || 1)} ${Math.max(1, Number(rm.capacity) || 1) === 1 ? 'persona' : 'personas'} · ${rm.bed || 'Cama doble'} · ${rm.orientation || 'Exterior'} · Amueblada · Wifi incluido`,
          `• Descripción: ${rm.description1 || ''} ${rm.description2 || ''}`.trim(),
          visitBlock,
          `Contacto directo: ${contactPhone} · ${contactEmail}`,
          ``,
          `Saludos,`,
          `Vidman Roque · Administración AlkiLix`
        ].join('\n');

        openContactModal({
          name: req.name,
          phone: req.phone || 'Sin teléfono',
          email: req.email || '',
          subject: scheduledVisit
            ? `AlkiLix · Info de Hab. ${rm.name} (${rm.id}) y Visita Agendada (${scheduledVisit})`
            : `AlkiLix · Información completa de Habitación ${rm.name} (${rm.id})`,
          body: fullRoomBody,
          requestId: req.id
        });
        break;
      }
      case 'close-contact-modal':
        document.getElementById('contact-modal')?.close();
        break;
      case 'open-request-detail':
        openRequestDetailModal(cmdBtn.getAttribute('data-id'));
        break;
      case 'close-request-detail-modal':
        document.getElementById('request-detail-modal')?.close();
        break;
      case 'close-request-detail-link': {
        document.getElementById('request-detail-modal')?.close();
        go('room', { room: cmdBtn.getAttribute('data-room') || '101' });
        break;
      }
      case 'test-gmail': {
        toast('Enviando correo de prueba por Gmail...');
        S.testGmail().then(res => {
          if (res && res.ok) {
            toast(res.message || 'Correo de prueba enviado correctamente por Gmail.');
          } else {
            toast(res?.error || 'No se pudo enviar el correo de prueba.');
          }
        });
        break;
      }
      case 'toast-photos':
        toast('Galería de fotografías de la habitación.');
        break;
      case 'help-toast':
      case 'contact-toast': {
        const owner = S.data.owners?.[0] || S.data.settings || {};
        openContactModal({
          name: owner.nombres || owner.owner || 'AlkiLix · Vidman Roque',
          phone: owner.telefono || owner.phone || '999 000 000',
          email: owner.correo || owner.email || 'vidman.roque@alkilix.com',
          subject: 'Consulta desde AlkiLix',
          body: 'Hola Vidman,\n\nQuisiera hacer una consulta sobre una habitación en AlkiLix.\n\nSaludos.',
          requestId: ''
        });
        break;
      }
      case 'recover-toast': {
        const modal = document.getElementById('recover-password-modal');
        if (!modal) {
          toast('Opción de recuperación no disponible en esta vista.');
          break;
        }
        const loginEmail = document.querySelector('#view-login input[name="email"]')?.value?.trim() || '';
        const emailInput = document.getElementById('recover-email');
        if (emailInput && loginEmail) emailInput.value = loginEmail;
        const verInput = document.getElementById('recover-verification');
        const codeInput = document.getElementById('recover-code');
        const npInput = document.getElementById('recover-new-password');
        const cpInput = document.getElementById('recover-confirm-password');
        if (verInput) verInput.value = '';
        if (codeInput) codeInput.value = '';
        if (npInput) npInput.value = '';
        if (cpInput) cpInput.value = '';
        const stEl = document.getElementById('recover-code-status');
        if (stEl) stEl.textContent = 'Recibirás un código de 6 dígitos válido por 15 minutos.';
        setRecoverModalMode('identity');
        modal.showModal();
        break;
      }
      case 'close-recover-modal': {
        document.getElementById('recover-password-modal')?.close();
        break;
      }
      case 'set-recover-mode': {
        setRecoverModalMode(cmdBtn.getAttribute('data-mode') || 'identity');
        break;
      }
      case 'send-recovery-code': {
        const email = document.getElementById('recover-email')?.value?.trim() || '';
        const stEl = document.getElementById('recover-code-status');
        const btn = document.getElementById('recover-send-code-btn');
        if (!email || !email.includes('@')) {
          toast('Ingresa primero tu correo electrónico registrado.');
          document.getElementById('recover-email')?.focus();
          break;
        }
        if (btn) btn.disabled = true;
        if (stEl) stEl.textContent = 'Enviando código de verificación a tu correo...';
        S.requestPasswordRecoveryCode(email).then(res => {
          if (btn) btn.disabled = false;
          if (res && res.ok) {
            if (stEl) stEl.textContent = res.message || 'Código enviado a tu correo.';
            toast(res.message || 'Código de 6 dígitos enviado a tu correo.');
            document.getElementById('recover-code')?.focus();
          } else if (res && res.needsIdentityFallback) {
            setRecoverModalMode('identity');
            toast(res.error);
          } else {
            if (stEl) stEl.textContent = res?.error || 'No se pudo enviar el código.';
            toast(res?.error || 'No se pudo enviar el código.');
          }
        });
        break;
      }
      case 'bell-toast': {
        const pop = document.getElementById('notif-popover');
        if (pop) {
          const willOpen = pop.hidden;
          pop.hidden = !pop.hidden;
          if (willOpen && (isAdminPortal || ['admin', 'superadmin'].includes(S.user()?.role))) {
            markAdminNotificationsSeen();
            const badgeEl = document.getElementById('bell-count-badge');
            if (badgeEl) badgeEl.hidden = true;
          }
        } else {
          toast('No tienes notificaciones pendientes.');
        }
        break;
      }
      case 'mark-incident-read': {
        const incId = cmdBtn.getAttribute('data-id');
        S.markIncidentRead(incId).then(() => {
          toast('Notificación marcada como leída.');
          render();
        });
        break;
      }
      case 'mark-visit-read': {
        const vKey = cmdBtn.getAttribute('data-id');
        if (vKey) {
          const seen = getClientVisitSeenSet();
          seen.add(vKey);
          saveClientVisitSeenSet(seen);
          toast('Notificación de visita marcada como leída.');
          render();
        }
        break;
      }
      case 'mark-all-incidents-read': {
        const u = S.user();
        const unread = getClientIncidents(u).filter(i => !i.leido);
        const seen = getClientVisitSeenSet();
        getClientScheduledVisits(u).forEach(v => seen.add(`${v.id}:${v.visitDate || v.status}`));
        saveClientVisitSeenSet(seen);
        Promise.all(unread.map(i => S.markIncidentRead(i.id))).then(() => {
          toast('Todas las notificaciones marcadas como leídas.');
          render();
        });
        break;
      }
      case 'privacy-toast':
      case 'terms-toast':
        toast('AlkiLix protege tus datos personales conforme a la normativa vigente.');
        break;
    }
  });

  function setRecoverModalMode(mode) {
    const m = mode === 'code' ? 'code' : 'identity';
    const modeInput = document.getElementById('recover-mode-input');
    const idPane = document.getElementById('recover-identity-pane');
    const codePane = document.getElementById('recover-code-pane');
    const tabId = document.getElementById('recover-tab-identity');
    const tabCode = document.getElementById('recover-tab-code');
    if (modeInput) modeInput.value = m;
    if (idPane) idPane.hidden = m !== 'identity';
    if (codePane) codePane.hidden = m !== 'code';
    if (tabId) tabId.className = m === 'identity' ? 'button small' : 'button secondary small';
    if (tabCode) tabCode.className = m === 'code' ? 'button small' : 'button secondary small';
  }

  function syncRoomModalSummaryPills() {
    const spacePill = document.getElementById('summary-pill-space');
    if (spacePill) {
      const f = document.getElementById('modal-room-furnished')?.value || 'Amoblada';
      const b = document.getElementById('modal-room-bathroom')?.value || 'Baño privado';
      spacePill.textContent = `${f} · ${b}`;
    }
    const servPill = document.getElementById('summary-pill-services');
    if (servPill) {
      const w = document.getElementById('modal-room-wifi')?.value !== '0' ? 'Wi-Fi' : 'Sin Wi-Fi';
      const u = document.getElementById('modal-room-utilities')?.value !== '0' ? 'Luz y agua incl.' : 'Luz s/ consumo';
      servPill.textContent = `${w} · ${u}`;
    }
  }

  document.addEventListener('change', event => {
    if (event.target.id === 'catalog-sort-select') {
      catalogSort = event.target.value;
      renderHomeCatalog();
      return;
    }
    if (event.target.hasAttribute('data-user-role-change')) {
      const userId = event.target.getAttribute('data-user-role-change');
      const role = event.target.value;
      S.updateUserRole(userId, role).then(res => {
        if (res && res.ok === false) {
          toast(res.error || 'No se pudo cambiar el rol.');
          render();
          return;
        }
        toast(`Rol actualizado a «${role === 'admin' ? 'Administrador' : 'Cliente'}».`);
        render();
      });
      return;
    }
    if (event.target.hasAttribute('data-user-status-change')) {
      const userId = event.target.getAttribute('data-user-status-change');
      const status = event.target.value;
      S.updateUserStatus(userId, status).then(res => {
        if (res && res.ok === false) {
          toast(res.error || 'No se pudo cambiar el estado.');
          render();
          return;
        }
        toast(`Acceso del usuario actualizado a «${status}».`);
        render();
      });
      return;
    }
    if (event.target.hasAttribute('data-room-status-change')) {
      const roomId = event.target.getAttribute('data-room-status-change');
      const updated = S.changeRoomStatus(roomId, event.target.value);
      if (updated) {
        toast(`Estado de ${updated.name} (${updated.id}) actualizado a «${updated.status}».`);
        renderAdminRooms();
      }
      return;
    }
    if (['admin-room-status', 'admin-room-hood'].includes(event.target.id)) {
      renderAdminRooms();
      return;
    }
    if (event.target.hasAttribute('data-toggle-request-attended')) {
      const reqId = event.target.getAttribute('data-toggle-request-attended');
      const checked = Boolean(event.target.checked);
      const updated = S.toggleRequestAttended(reqId, checked);
      if (updated) {
        toast(checked ? `Solicitud ${reqId} marcada como atendida.` : `Solicitud ${reqId} marcada como sin atender.`);
        renderAdminRequests();
      }
      return;
    }
    if (event.target.id === 'insp-attended-checkbox') {
      const reqId = event.target.getAttribute('data-request-id') || document.getElementById('insp-req-id')?.value;
      const checked = Boolean(event.target.checked);
      if (reqId) {
        S.toggleRequestAttended(reqId, checked);
        toast(checked ? `Solicitud ${reqId} marcada como atendida.` : `Solicitud ${reqId} marcada como sin atender.`);
        renderAdminRequests();
      }
      return;
    }
    if (event.target.id === 'admin-req-status') {
      renderAdminRequests();
      return;
    }
    if (event.target.id === 'account-tenant-select') {
      accountTenantId = Number(event.target.value || 1);
      render();
      return;
    }
    if (event.target.id === 'rental-room-select') {
      const opt = event.target.selectedOptions?.[0];
      const price = opt?.getAttribute('data-price');
      const amountInput = document.getElementById('rental-monthly-amount');
      if (price && amountInput) amountInput.value = price;
      return;
    }
    if (event.target.id === 'payment-tenant-select') {
      paymentTenantId = Number(event.target.value || 0);
      render();
      return;
    }
    if (event.target.id === 'payment-period-select') {
      const opt = event.target.selectedOptions?.[0];
      const amount = opt?.getAttribute('data-amount');
      const amountInput = document.getElementById('payment-amount-input');
      if (amount && amountInput) amountInput.value = amount;
      return;
    }
    if (event.target.id === 'client-reserve-room-select' || event.target.id === 'client-reserve-mode-select') {
      const roomSel = document.getElementById('client-reserve-room-select');
      const modeSel = document.getElementById('client-reserve-mode-select');
      const opt = roomSel?.selectedOptions?.[0];
      if (opt) {
        const pr = Number(opt.getAttribute('data-price') || 200);
        const cp = Math.max(1, Number(opt.getAttribute('data-capacity') || 1));
        const ocInput = document.getElementById('client-reserve-ocupantes');
        const capHint = document.getElementById('client-reserve-cap-hint');
        const optMes = document.getElementById('opt-reserve-mes');
        const optGar = document.getElementById('opt-reserve-garantia');
        const totInput = document.getElementById('client-reserve-total-input');
        if (ocInput) {
          ocInput.max = String(cp);
          if (Number(ocInput.value) > cp) ocInput.value = String(cp);
        }
        if (capHint) capHint.textContent = `Capacidad máxima permitida en esta habitación: ${cp} ${cp === 1 ? 'persona' : 'personas'}.`;
        if (optMes) optMes.textContent = `Primer mes de alquiler (${euro(pr)})`;
        if (optGar) optGar.textContent = `Primer mes + Garantía (${euro(pr * 2)})`;
        if (totInput) totInput.value = String(modeSel?.value === 'mes_garantia' ? pr * 2 : pr);
      }
      return;
    }
    if (event.target.id === 'client-payment-period-select') {
      const opt = event.target.selectedOptions?.[0];
      const amount = opt?.getAttribute('data-amount');
      const amountInput = document.getElementById('client-payment-amount-input');
      if (amount && amountInput) amountInput.value = amount;
      return;
    }
    if (event.target.id === 'modal-room-furnished') {
      const fVal = event.target.value;
      const bedSel = document.getElementById('modal-room-bed');
      const deskChk = document.getElementById('modal-room-desk');
      const closetChk = document.getElementById('modal-room-closet');
      const capNum = Math.max(1, Number(document.getElementById('modal-room-capacity')?.value) || 1);
      if (fVal === 'Sin amoblar') {
        if (bedSel) bedSel.value = 'Sin cama';
        if (deskChk) deskChk.checked = false;
        if (closetChk) closetChk.checked = false;
      } else if (fVal === 'Amoblada') {
        if (bedSel && bedSel.value === 'Sin cama') bedSel.value = capNum >= 2 ? 'Cama doble' : 'Cama plaza y media';
        if (deskChk) deskChk.checked = true;
        if (closetChk) closetChk.checked = true;
      }
      syncRoomModalSummaryPills();
      return;
    }
    if (['modal-room-bathroom', 'modal-room-wifi', 'modal-room-utilities'].includes(event.target.id)) {
      syncRoomModalSummaryPills();
      return;
    }
    if (event.target.id === 'modal-room-metro-preset') {
      const metroInput = document.getElementById('modal-room-metro');
      if (metroInput) {
        if (event.target.value === '__custom__') {
          metroInput.hidden = false;
          metroInput.focus();
        } else {
          metroInput.value = event.target.value;
          metroInput.hidden = true;
        }
      }
      return;
    }
    const presetSlotAttr = event.target.getAttribute?.('data-room-preset-slot');
    if (presetSlotAttr) {
      const slot = Number(presetSlotAttr) || 1;
      const sfx = slot === 1 ? '' : String(slot);
      const val = event.target.value || (slot === 1 ? 'room-5' : slot === 2 ? 'detail' : 'detail-side');
      const imgHidden = document.getElementById(`modal-room-image${sfx}`);
      const imgPrev = document.getElementById(`modal-room-image${sfx}-preview`);
      const imgFile = document.getElementById(`modal-room-image${sfx}-file`);
      if (imgHidden) imgHidden.value = val;
      if (imgPrev) imgPrev.src = roomImg(val);
      if (imgFile) imgFile.value = '';
      return;
    }
    const uploadFileToRoomSlot = (file, slot) => {
      if (!file) return;
      const sfx = slot === 1 ? '' : String(slot);
      const imgHidden = document.getElementById(`modal-room-image${sfx}`);
      const imgPrev = document.getElementById(`modal-room-image${sfx}-preview`);
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          if (imgPrev) imgPrev.src = reader.result;
          if (imgHidden && (!imgHidden.value || !imgHidden.value.startsWith('uploads/'))) {
            imgHidden.value = reader.result;
          }
        }
      };
      reader.readAsDataURL(file);

      if (location.protocol !== 'file:') {
        const baseDir = (location.pathname || '/').endsWith('/')
          ? location.pathname
          : /\.[a-z0-9]+$/i.test(location.pathname)
            ? location.pathname.replace(/[^/]+$/, '')
            : `${location.pathname}/`;
        const fd = new FormData();
        fd.append('image', file);
        fetch(`${location.origin}${baseDir}api/rooms/upload-image`, { method: 'POST', body: fd })
          .then(r => {
            if (r.ok) return r.json();
            const fd2 = new FormData();
            fd2.append('image', file);
            return fetch(`${location.origin}${baseDir}api.php?_route=rooms/upload-image`, { method: 'POST', body: fd2 })
              .then(r2 => (r2.ok ? r2.json() : Promise.reject(new Error('STATIC_HOST'))));
          })
          .then(json => {
            if (json && json.ok && json.image) {
              if (imgHidden) imgHidden.value = json.image;
              if (imgPrev) imgPrev.src = roomImg(json.image);
              toast(`Foto ${slot} cargada correctamente.`);
            } else {
              toast(json?.error || `Foto ${slot} lista en modo local.`);
            }
          })
          .catch(() => {
            toast(`Foto ${slot} cargada correctamente.`);
          });
      }
    };
    const fileSlotAttr = event.target.getAttribute?.('data-room-img-slot');
    if (fileSlotAttr) {
      const files = Array.from(event.target.files || []);
      const startSlot = Number(fileSlotAttr) || 1;
      if (files.length > 1) {
        files.slice(0, 3).forEach((f, idx) => {
          const targetSlot = Math.min(3, startSlot + idx);
          uploadFileToRoomSlot(f, targetSlot);
        });
      } else if (files[0]) {
        uploadFileToRoomSlot(files[0], startSlot);
      }
      return;
    }
    if (event.target.id === 'modal-room-multi-files') {
      const files = Array.from(event.target.files || []).slice(0, 3);
      if (!files.length) return;
      files.forEach((f, idx) => uploadFileToRoomSlot(f, idx + 1));
      toast(`Cargando ${files.length} ${files.length === 1 ? 'fotografía' : 'fotografías'}...`);
      return;
    }
    if (event.target.id === 'obs-target-type') {
      syncObservationXorFields();
    }
  });

  document.addEventListener('input', event => {
    if (event.target.id === 'admin-room-search') renderAdminRooms();
    if (event.target.id === 'admin-req-search') renderAdminRequests();
  });

  document.addEventListener('submit', async event => {
    const form = event.target.closest('[data-form]');
    if (!form) return;
    event.preventDefault();
    const type = form.getAttribute('data-form');
    const values = Object.fromEntries(new FormData(form));

    switch (type) {
      case 'catalog-search':
        catalogNeighborhood = values.neighborhood || '';
        catalogMaxPrice = values.max || '';
        renderHomeCatalog();
        document.getElementById('catalog-section')?.scrollIntoView({ behavior: 'smooth' });
        break;
      case 'room-request': {
        const res = await S.sendRequest(values);
        if (res && res.ok === false) {
          toast(res.error || 'La habitación seleccionada no está disponible');
          return;
        }
        toast(`¡Solicitud ${res.id} enviada! Te responderemos pronto a tu correo.`);
        form.reset();
        const logged = S.user();
        if (logged && logged.role === 'client') {
          go('clientRequests');
        } else {
          go('home');
        }
        break;
      }
      case 'login': {
        const u = await S.login(values.email, values.password);
        if (!u || u.ok === false) {
          toast(u?.error || 'No se pudo iniciar sesión.');
          return;
        }
        const isAdm = u.role === 'superadmin' || u.role === 'admin' || u.id === 'u-vidman-admin';
        toast(`Bienvenido/a, ${u.name} (${u.id === 'u-vidman-admin' ? 'Superadmin' : isAdm ? 'Administrador' : 'Cliente'}).`);
        if (!isAdm && pendingReserveRoomId) {
          reserveRoomId = pendingReserveRoomId;
          showReserveForm = true;
          pendingReserveRoomId = '';
          go('clientRental');
        } else {
          go(isAdm ? 'rooms' : 'client');
        }
        break;
      }
      case 'register': {
        if (!String(values.name || '').trim() || !String(values.email || '').trim()) {
          toast('Completa tu nombre y correo electrónico para registrarte.');
          return;
        }
        if (values.password && values.confirm && values.password !== values.confirm) {
          toast('Las contraseñas no coinciden. Verifica e intenta nuevamente.');
          return;
        }
        const u = await S.register(values);
        toast(`Cuenta creada para ${u.name}. ¡Bienvenido/a a AlkiLix!`);
        if (pendingReserveRoomId) {
          reserveRoomId = pendingReserveRoomId;
          showReserveForm = true;
          pendingReserveRoomId = '';
          go('clientRental');
        } else {
          go('client');
        }
        break;
      }
      case 'reset-password': {
        const res = await S.resetPassword(values);
        if (!res || res.ok === false) {
          toast(res?.error || 'No se pudo restablecer la contraseña.');
          return;
        }
        document.getElementById('recover-password-modal')?.close();
        const loginEmailEl = document.querySelector('#view-login input[name="email"]');
        const loginPassEl = document.querySelector('#view-login input[name="password"]');
        if (loginEmailEl && values.email) loginEmailEl.value = String(values.email).trim();
        if (loginPassEl) {
          loginPassEl.value = '';
          loginPassEl.focus();
        }
        toast(res.message || '¡Contraseña actualizada! Ya puedes iniciar sesión.');
        break;
      }
      case 'client-reserve-pay': {
        const res = await S.reserveAndPayRoom(values);
        if (res && res.ok === false) {
          toast(res.error || 'No se pudo completar la reserva.');
          return;
        }
        showReserveForm = false;
        reserveRoomId = '';
        toast('¡Habitación reservada! Tu pago fue enviado para validación administrativa.');
        render();
        break;
      }
      case 'update-request-status': {
        const visitDay = String(values.visitDay || '').trim();
        const visitTime = String(values.visitTime || '').trim();
        const visitFormatted = visitDay ? `${visitDay} · ${visitTime || '17:00'} h` : '';
        const adminReply = String(values.adminReply || '').trim();
        const finalStatus = visitDay && values.status === 'Nueva' ? 'Visita programada' : values.status;
        const updated = S.updateRequestStatus(values.requestId, finalStatus, visitFormatted, adminReply);
        if (updated) {
          toast(visitFormatted
            ? `Visita agendada para ${updated.name} (${visitFormatted}) y estado «${updated.status}».`
            : `Seguimiento de ${updated.name} actualizado a «${updated.status}».`);
          renderAdminRequests();
        }
        break;
      }
      case 'save-room': {
        const chk = id => Boolean(document.getElementById(id)?.checked);
        const selBool = (id, def = true) => {
          const el = document.getElementById(id);
          if (!el) return def;
          if (el.type === 'checkbox') return Boolean(el.checked);
          return String(el.value) !== '0';
        };
        const res = await S.saveRoom({
          ...values,
          isEditing: editingRoomMode,
          wifi: selBool('modal-room-wifi', true),
          hotWater: selBool('modal-room-hotwater', true),
          utilitiesIncluded: selBool('modal-room-utilities', true),
          privateEntry: selBool('modal-room-private-entry', false),
          desk: chk('modal-room-desk'),
          closet: chk('modal-room-closet'),
          kitchen: chk('modal-room-kitchen'),
          laundry: chk('modal-room-laundry')
        });
        if (res && res.ok === false) {
          toast(res.error || 'La habitación ya se encuentra registrada');
          return;
        }
        document.getElementById('room-modal')?.close();
        toast(`Habitación ${values.id} guardada con su configuración y 3 fotografías (CU-02).`);
        render();
        break;
      }
      case 'create-tenant': {
        const res = await S.createTenant(values);
        if (res && res.ok === false) {
          toast(res.error);
          return;
        }
        toast(`Inquilino «${values.nombres}» registrado exitosamente (CU-03).`);
        form.reset();
        render();
        break;
      }
      case 'create-rental': {
        const res = await S.createRental(values);
        if (res && res.ok === false) {
          toast(res.error);
          return;
        }
        toast(`Alquiler registrado y habitación ${values.roomId} marcada como «Ocupada» (CU-04).`);
        render();
        break;
      }
      case 'create-payment': {
        if (!String(values.medioPago || '').trim()) {
          toast('Selecciona primero una forma de pago (Yape, Efectivo o Validar depósito).');
          return;
        }
        const res = await S.createPayment(values);
        if (res && res.ok === false) {
          toast(res.error);
          return;
        }
        const isPending = values.estadoValidacion === 'Pendiente de validación';
        toast(isPending
          ? 'Depósito registrado en Soles como «Pendiente de validación». Valídalo en la tabla inferior.'
          : `Pago en Soles validado y ${values.tipoComprobante || 'Comprobante'} emitido correctamente.`);
        render();
        break;
      }
      case 'client-report-payment': {
        if (!String(values.medioPago || '').trim()) {
          toast('Selecciona primero una forma de pago (Yape o Depósito).');
          return;
        }
        const res = await S.createPayment({
          ...values,
          estadoValidacion: 'Pendiente de validación',
          tipoComprobante: 'Boleta'
        });
        if (res && res.ok === false) {
          toast(res.error);
          return;
        }
        toast('¡Depósito reportado! Administración validará tu pago por Yape o depósito bancario.');
        render();
        break;
      }
      case 'create-observation': {
        const res = await S.createObservation(values);
        if (res && res.ok === false) {
          toast(res.error);
          return;
        }
        toast('Observación registrada correctamente (CU-08).');
        form.reset();
        render();
        break;
      }
      case 'create-incident': {
        const res = await S.createIncident(values);
        if (res && res.ok === false) {
          toast(res.error);
          return;
        }
        toast('Falta o incumplimiento registrado (CU-09) y enviada como notificación al cliente.');
        form.reset();
        render();
        break;
      }
      case 'general-search': {
        searchCategory = values.category || '';
        searchQuery = values.q || '';
        render();
        break;
      }
      case 'create-report': {
        const res = await S.createReport({ ...values, formato: 'Excel' });
        if (res && res.ok === false) {
          toast(res.error || 'Rango de fechas no válido');
          return;
        }
        const rows = [['Reporte', values.tipo, 'Desde', values.fechaInicio, 'Hasta', values.fechaFin]];
        if (values.tipo === 'Estado de habitaciones') {
          rows.push(['Habitación', 'Nombre', 'Barrio', 'Precio S/', 'Estado']);
          S.data.rooms.forEach(r => rows.push([r.id, r.name, r.neighborhood, r.price, r.status]));
        } else if (values.tipo === 'Deudas') {
          rows.push(['Período', 'Alquiler', 'Vencimiento', 'Monto S/', 'Estado']);
          S.data.periods.filter(p => p.estado !== 'Pagado').forEach(p => rows.push([p.periodo, `ALQ-${p.rentalId}`, p.fechaVencimiento, p.montoPeriodo, p.estado]));
        } else {
          rows.push(['ID Pago', 'Inquilino', 'Período', 'Fecha', 'Medio', 'Validación', 'Monto S/']);
          S.data.payments.forEach(p => rows.push([p.id, p.tenantName, p.periodo, p.fechaPago, p.medioPago, p.estadoValidacion || 'Validado', p.montoPagado]));
        }
        exportCsv(`reporte-${values.tipo.toLowerCase().replace(/\s+/g, '-')}.csv`, rows);
        render();
        break;
      }
      case 'save-owner': {
        const res = await S.saveOwner(values);
        if (res && res.ok === false) {
          toast(res.error);
          return;
        }
        toast('Datos del propietario actualizados correctamente (CU-01).');
        render();
        break;
      }
      case 'save-settings':
        S.saveSettings(values);
        toast('Configuración guardada.');
        break;
      case 'save-gmail-config': {
        const res = await S.saveGmailConfig(values);
        if (res && res.ok === false) {
          toast(res.error || 'No se pudo guardar la configuración de Gmail.');
          return;
        }
        toast('Conexión con Gmail guardada correctamente. Pulsa «Enviar correo de prueba» para verificar.');
        render();
        break;
      }
      case 'save-profile': {
        S.saveProfile(values);
        toast('Perfil actualizado correctamente.');
        render();
        break;
      }
      case 'send-contact-email': {
        const to = String(values.to || '').trim();
        const subject = String(values.subject || 'Mensaje desde AlkiLix').trim();
        const body = String(values.body || '').trim();
        const requestId = String(values.requestId || '').trim();
        if (!to) {
          toast('Ingresa un correo electrónico de destino.');
          break;
        }
        toast(`Enviando correo a ${to} vía Gmail...`);
        const res = await S.sendEmail({ to, subject, body, requestId });
        document.getElementById('contact-modal')?.close();
        if (res && res.ok) {
          toast(res.message || `Correo enviado correctamente a ${to}.`);
        } else if (res && res.needsConfig) {
          const mailtoUrl = `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
          window.location.href = mailtoUrl;
          toast('Gmail aún no está configurado en Ajustes; abriendo tu cliente de correo.');
        } else {
          toast(res?.error || 'Error al enviar el correo por Gmail.');
        }
        break;
      }
    }
  });

  window.addEventListener('hashchange', () => {
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  render();
  window.AlkilixApp = { go, render, reset: () => { S.resetDemo(); go(isAdminPortal ? 'login' : 'home'); } };
})();

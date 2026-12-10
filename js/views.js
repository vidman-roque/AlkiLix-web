/* Generadores de componentes dinámicos para los 15 Casos de Uso (CU-01 a CU-15) de AlkiLix. */
(() => {
  'use strict';
  const S = window.AlkilixStore, U = window.AlkilixUI;
  const { esc: e, euro, monthYear, roomImg, statusClass, badge } = U;

  const CLIENT_PAYMENT_METHODS = [
    { value: 'Yape', label: 'Yape', sub: '999 000 000', logo: 'assets/payments/yape.svg', bank: 'Yape - 999 000 000' },
    { value: 'Depósito bancario', label: 'Depósito', sub: 'BCP · Interbank · BBVA', logo: 'assets/payments/deposito.svg', bank: 'BCP' }
  ];

  const ADMIN_PAYMENT_METHODS = [
    { value: 'Yape', label: 'Yape', sub: '999 000 000', logo: 'assets/payments/yape.svg', bank: 'Yape - 999 000 000', defaultValidation: 'Validado' },
    { value: 'Efectivo', label: 'Efectivo', sub: 'Pago en Soles (S/)', logo: 'assets/payments/efectivo.svg', bank: 'Efectivo / Caja', defaultValidation: 'Validado' },
    { value: 'Depósito bancario', label: 'Validar depósito', sub: 'BCP · Interbank · BBVA', logo: 'assets/payments/deposito.svg', bank: 'BCP', defaultValidation: 'Pendiente de validación' }
  ];

  const ALL_PAYMENT_METHODS = [...ADMIN_PAYMENT_METHODS];

  function paymentMethodLogo(methodName) {
    const m = ALL_PAYMENT_METHODS.find(item => item.value.toLowerCase() === String(methodName || '').toLowerCase());
    if (!m) return `<strong>${e(methodName || 'Yape')}</strong>`;
    return `<span class="pay-method-badge"><img src="${e(m.logo)}" alt="${e(m.label)}"><strong>${e(m.label)}</strong></span>`;
  }

  function paymentMethodPicker(methods = ADMIN_PAYMENT_METHODS, selectedValue = '') {
    return `<div class="field">
      <span>Selecciona una forma de pago para desplegar sus datos *</span>
      <input type="hidden" name="medioPago" value="${e(selectedValue)}" required>
      <div class="pay-methods-grid">
        ${methods.map(m => `<button type="button" class="pay-method-card ${m.value === selectedValue ? 'active' : ''}" data-select-payment-method="${e(m.value)}" data-default-bank="${e(m.bank)}" data-default-validation="${e(m.defaultValidation || 'Pendiente de validación')}">
          <img src="${e(m.logo)}" alt="${e(m.label)}">
          <strong>${e(m.label)}</strong>
          <small>${e(m.sub)}</small>
        </button>`).join('')}
      </div>
    </div>`;
  }

  function getRentalRangeForPayment(paymentId) {
    const pay = (S.data.payments || []).find(p => Number(p.id) === Number(paymentId));
    if (!pay) return { startMonth: '—', endMonth: '—', period: 'Mensualidad' };
    const per = (S.data.periods || []).find(p => Number(p.id) === Number(pay.periodId));
    const rental = per ? (S.data.rentals || []).find(r => Number(r.id) === Number(per.rentalId)) : null;
    return {
      startMonth: rental ? monthYear(rental.fechaInicio) : (per?.periodo || '—'),
      endMonth: rental ? monthYear(rental.fechaVencimiento) : (per?.periodo || '—'),
      period: per?.periodo || pay.periodo || 'Mensualidad'
    };
  }

  function roomFeatureSummary(r) {
    const cap = Math.max(1, Number(r.capacity) || 1);
    const capLabel = `${cap} ${cap === 1 ? 'persona' : 'personas'}`;
    const furnished = r.furnished || 'Amoblada';
    const bathroom = r.bathroom || 'Baño privado';
    const hasWifi = r.wifi !== undefined ? Boolean(r.wifi) : true;
    const wifiLabel = hasWifi ? 'Wi-Fi incluido' : 'Sin Wi-Fi';
    return { cap, capLabel, furnished, bathroom, hasWifi, wifiLabel };
  }

  function roomCard(r) {
    const { capLabel, furnished, bathroom, hasWifi, wifiLabel } = roomFeatureSummary(r);
    const isAvail = r.status === 'Disponible';
    const hasUtils = r.utilitiesIncluded !== undefined ? Boolean(r.utilitiesIncluded) : true;
    return `<article class="room-card" data-room-id="${e(r.id)}">
      <div class="room-card-media">
        <a href="#room?room=${e(r.id)}"><img src="${e(roomImg(r.image))}" alt="Habitación ${e(r.name)} en ${e(r.neighborhood)}" loading="lazy"></a>
        ${badge(r.status)}
        <span style="position:absolute;left:12px;bottom:12px;background:rgba(20,20,20,0.78);color:#fff;font-size:11px;font-weight:600;padding:3px 9px;border-radius:999px;pointer-events:none">3 fotos</span>
        <button type="button" class="fav-btn ${r.saved ? 'active' : ''}" data-command="toggle-fav" data-id="${e(r.id)}" aria-label="Guardar habitación">${r.saved ? '♥' : '♡'}</button>
      </div>
      <div class="room-card-body">
        <div class="room-location"><img class="icon" src="assets/icons/map-pin.svg" alt="">${e(r.neighborhood)} · ${e(r.city || 'Puno')}</div>
        <div class="room-title-row">
          <h3><a href="#room?room=${e(r.id)}">${e(r.name)}</a></h3>
          <div class="room-price"><strong>${euro(r.price)}</strong> <small>/mes</small></div>
        </div>
        <p class="room-specs" style="margin-bottom:6px">${e(r.size)} m² · ${e(capLabel)} · ${e(r.bed || 'Cama plaza y media')}</p>
        <div class="room-feature-chips">
          <span class="room-feature-chip ${furnished === 'Sin amoblar' ? 'muted-chip' : ''}">${e(furnished)}</span>
          <span class="room-feature-chip">${e(bathroom)}</span>
          <span class="room-feature-chip ${hasWifi ? '' : 'muted-chip'}">${e(wifiLabel)}</span>
          ${hasUtils ? `<span class="room-feature-chip">Luz y agua incl.</span>` : ''}
        </div>
        <div class="room-card-footer" style="gap:8px;flex-wrap:wrap">
          <span class="room-code">HAB. ${e(r.id)}</span>
          <div style="display:inline-flex;align-items:center;gap:10px;margin-left:auto">
            <a class="room-link" href="#room?room=${e(r.id)}">Ver detalle ↗</a>
            ${isAvail ? `<button type="button" class="button small" data-command="open-reserve-room" data-id="${e(r.id)}">Reservar</button>` : ''}
          </div>
        </div>
      </div>
    </article>`;
  }

  function adminRoomRow(r) {
    const statuses = ['Disponible', 'Reservada', 'Ocupada', 'En mantenimiento'];
    const { capLabel, furnished, bathroom, wifiLabel } = roomFeatureSummary(r);
    const img2 = r.image2 || 'detail';
    const img3 = r.image3 || 'detail-side';
    return `<tr>
      <td>
        <div class="cell-room">
          <div style="display:flex;align-items:center;gap:4px;flex-shrink:0">
            <img src="${e(roomImg(r.image))}" alt="${e(r.name)} foto 1" title="Foto 1 (Principal)">
            <div style="display:flex;flex-direction:column;gap:3px">
              <img src="${e(roomImg(img2))}" alt="Foto 2" title="Foto 2" style="width:24px;height:18px;border-radius:4px;object-fit:cover">
              <img src="${e(roomImg(img3))}" alt="Foto 3" title="Foto 3" style="width:24px;height:18px;border-radius:4px;object-fit:cover">
            </div>
          </div>
          <div>
            <strong>${e(r.name)} · ${e(r.id)}</strong>
            <small>${e(r.neighborhood)} · ${e(r.size)} m² · ${e(capLabel)}</small>
            <small style="display:block;color:var(--ink);font-size:11px;margin-top:2px">${e(furnished)} · ${e(bathroom)} · ${e(wifiLabel)}</small>
          </div>
        </div>
      </td>
      <td><strong>${euro(r.price)}</strong></td>
      <td>${badge(r.status)}</td>
      <td>${e(r.entry)}</td>
      <td>
        <div class="actions" style="align-items:center">
          <button type="button" class="btn-link" data-command="edit-room" data-id="${e(r.id)}">Editar</button>
          <select class="status-select-inline" data-room-status-change="${e(r.id)}" aria-label="Cambiar estado de ${e(r.name)}">
            ${statuses.map(st => `<option value="${e(st)}" ${st === r.status ? 'selected' : ''}>${st === r.status ? 'Cambiar estado: ' + st : st}</option>`).join('')}
          </select>
        </div>
      </td>
    </tr>`;
  }

  function adminRequestRow(req, selectedId) {
    const r = S.data.rooms.find(item => item.id === req.roomId) || { id: req.roomId || '—', name: `Habitación ${req.roomId || ''}`.trim() };
    const isSelected = req.id === selectedId;
    return `<tr class="${isSelected ? 'selected-row' : ''}" data-select-request="${e(req.id)}">
      <td data-no-row-select>
        <label class="checkbox-inline" style="cursor:pointer;white-space:nowrap">
          <input type="checkbox" data-toggle-request-attended="${e(req.id)}" ${req.attended ? 'checked' : ''} aria-label="Marcar solicitud ${e(req.id)} como atendida">
          <span style="font-size:12px;font-weight:600;color:${req.attended ? 'var(--ink)' : 'var(--muted)'}">${req.attended ? 'Sí' : 'No'}</span>
        </label>
      </td>
      <td>
        <strong>${e(req.name)}</strong><br>
        <small style="color:var(--muted)">${e(req.email)}</small>
      </td>
      <td>${e(r.name)} · ${e(r.id)}</td>
      <td>${badge(req.status)}</td>
      <td><small>${e(req.date)}</small></td>
    </tr>`;
  }

  function collapsibleSection({ id, title, sub = '', metaHtml = '', defaultOpen = false, stateCtx = {} }, bodyHtml) {
    const isOpen = stateCtx.panelStates && stateCtx.panelStates.has(id)
      ? Boolean(stateCtx.panelStates.get(id))
      : Boolean(defaultOpen);
    return `<details class="ws-collapsible" id="panel-${e(id)}" data-panel-id="${e(id)}" ${isOpen ? 'open' : ''}>
      <summary class="ws-collapsible-head">
        <div class="ws-collapsible-title">
          <span class="ws-chevron" aria-hidden="true">▸</span>
          <div>
            <h2>${e(title)}</h2>
            ${sub ? `<p class="card-sub">${sub}</p>` : ''}
          </div>
        </div>
        ${metaHtml ? `<div class="ws-collapsible-meta">${metaHtml}</div>` : ''}
      </summary>
      <div class="ws-collapsible-body">
        ${bodyHtml}
      </div>
    </details>`;
  }

  function renderExtraView(key, stateCtx = {}) {
    const u = S.user() || S.data.users[0];

    /* ==================== VISTAS DE CLIENTE ==================== */
    if (key === 'clientRequests') {
      const list = S.data.requests.filter(r => r.email.toLowerCase() === u.email.toLowerCase() || r.name.toLowerCase() === u.name.toLowerCase());
      return `<div class="ws-page-head">
        <div>
          <h1>Mis solicitudes (CU-11)</h1>
          <p>Sigue el estado de tus solicitudes de habitación y visitas programadas.</p>
        </div>
        <a href="#home" class="button">Explorar habitaciones ↗</a>
      </div>
      <section class="ws-card">
        <div class="ws-card-head">
          <h2>Historial de solicitudes</h2>
          <span class="muted-count">${list.length} solicitudes en total</span>
        </div>
        ${list.length
          ? `<div class="table-wrap">
              <table class="figma-table">
                <thead>
                  <tr><th>HABITACIÓN</th><th>ESTADO DE LA SOLICITUD</th><th>PRÓXIMO PASO</th><th>ENTRADA PREVISTA</th><th>DETALLE</th></tr>
                </thead>
                <tbody>
                  ${list.map(req => {
                    const rm = S.data.rooms.find(item => item.id === req.roomId) || { id: req.roomId || '—', name: 'Habitación', price: 0, image: 'room-5' };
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
                      <td>${e(req.entry)} · ${e(req.stay)}</td>
                      <td>
                        <div class="actions" style="align-items:center;gap:8px">
                          <button type="button" class="btn-link" style="padding:0;font-size:13px" data-command="open-request-detail" data-id="${e(req.id)}">Ver detalle ↗</button>
                          ${rm.status === 'Disponible' ? `<button type="button" class="button small" data-command="open-reserve-room" data-id="${e(rm.id)}">Reservar y pagar</button>` : ''}
                        </div>
                      </td>
                    </tr>`;
                  }).join('')}
                </tbody>
              </table>
            </div>`
          : `<p class="muted-line" style="padding:18px 0">Aún no has enviado solicitudes de habitación. Explora el catálogo para enviar tu primera solicitud.</p>`}
      </section>`;
    }

    if (key === 'clientSaved') {
      const saved = S.data.rooms.filter(r => r.saved);
      return `<div class="ws-page-head">
        <div>
          <h1>Habitaciones guardadas</h1>
          <p>Tus espacios favoritos para comparar y solicitar visita cuando quieras.</p>
        </div>
        <a href="#home" class="button secondary">Ver todo el catálogo ↗</a>
      </div>
      ${saved.length
        ? `<div class="room-grid">${saved.map(roomCard).join('')}</div>`
        : `<section class="ws-card" style="text-align:center;padding:42px 24px">
            <h3>Aún no tienes habitaciones guardadas</h3>
            <p style="margin:8px 0 18px">Explora el catálogo y pulsa el icono ♡ en las habitaciones que más te gusten.</p>
            <a href="#home" class="button">Explorar habitaciones</a>
          </section>`}`;
    }

    if (key === 'clientRental') {
      const tenant = S.data.tenants.find(t => t.userId === u.id || (t.correo && u.email && t.correo.toLowerCase() === u.email.toLowerCase())) || null;
      const acc = S.getAccountStatus(tenant?.id);
      const activeRental = acc.rentals?.[0] || null;
      const assignedRoomId = u.roomId || tenant?.roomId || activeRental?.roomId || null;
      const rm = assignedRoomId ? S.data.rooms.find(r => r.id === String(assignedRoomId)) : null;
      const clientPendingPeriods = acc.periods.filter(p => p.estado !== 'Pagado' && p.estado !== 'En validación');
      const todayIso = new Date().toISOString().slice(0, 10);

      const availRooms = S.data.rooms.filter(r => r.status === 'Disponible');
      const preselectedRoom = (stateCtx.reserveRoomId && availRooms.find(r => r.id === String(stateCtx.reserveRoomId))) || availRooms[0] || null;
      const showReserveSection = !rm || Boolean(stateCtx.showReserveForm) || Boolean(stateCtx.reserveRoomId);
      const selPrice = preselectedRoom ? Number(preselectedRoom.price) : 200;
      const selCap = preselectedRoom ? Math.max(1, Number(preselectedRoom.capacity) || 1) : 1;

      return `<div class="ws-page-head">
        <div>
          <h1>Mi alquiler, reservas y pagos en Soles (CU-04 / CU-05 / CU-06 / CU-07)</h1>
          <p>Reserva una habitación disponible, paga con Yape o Depósito bancario y descarga tus comprobantes PDF.</p>
        </div>
        <div class="actions">
          ${rm && availRooms.length && !showReserveSection ? `<button type="button" class="button" data-command="toggle-client-reserve">Reservar otra habitación +</button>` : ''}
          <a href="#home" class="button secondary">Explorar catálogo ↗</a>
        </div>
      </div>

      ${rm
        ? `<section class="ws-card" style="margin-bottom:20px">
            <div class="ws-card-head">
              <h2>${e(rm.name)} · Hab. ${e(rm.id)}</h2>
              <div class="actions" style="align-items:center">
                ${badge(rm.status)}
                ${badge(acc.estadoCuenta)}
              </div>
            </div>
            <div class="rental-summary-box">
              <img src="${e(roomImg(rm.image))}" alt="${e(rm.name)}">
              <div>
                <h3>${e(rm.neighborhood)}, ${e(rm.city || 'Puno')}</h3>
                <p class="muted-line">${e(rm.address)} · Capacidad máx.: ${Math.max(1, Number(rm.capacity) || 1)} ${Math.max(1, Number(rm.capacity) || 1) === 1 ? 'persona' : 'personas'}</p>
                <p class="muted-line" style="font-size:12px;color:var(--ink)">${e(rm.furnished || 'Amoblada')} · ${e(rm.bathroom || 'Baño privado')} · ${(rm.wifi === undefined || rm.wifi) ? 'Wi-Fi incluido' : 'Sin Wi-Fi'} · ${(rm.utilitiesIncluded === undefined || rm.utilitiesIncluded) ? 'Luz y agua incluidos' : 'Luz según consumo'}</p>
                <div class="rental-price"><strong>${euro(rm.price)}</strong> <span>/mes</span></div>
                ${activeRental ? `<p style="margin:6px 0 4px;font-size:13px;color:var(--ink)"><strong>Facturación:</strong> Inicia en <strong>${e(monthYear(activeRental.fechaInicio))}</strong> · Termina en <strong>${e(monthYear(activeRental.fechaVencimiento))}</strong></p>` : ''}
                <small class="muted-line">Total pagado validado: ${euro(acc.totalPagado)} · Saldo pendiente: ${euro(acc.totalPendiente)}</small>
              </div>
            </div>
          </section>`
        : ''}

      ${showReserveSection
        ? `<section class="ws-card" id="client-reserve-pay-section" style="margin-bottom:20px;border-top:3px solid var(--gold)">
            <div class="ws-card-head">
              <div>
                <h2>Reservar y pagar habitación en línea (S/)</h2>
                <p class="card-sub">Elige tu habitación disponible en Puno, indica cuántas personas la ocuparán y registra tu abono por Yape (<strong>999 000 000</strong>) o Depósito bancario.</p>
              </div>
              <span class="badge available">Reserva directa</span>
            </div>
            ${availRooms.length
              ? `<form data-form="client-reserve-pay" class="auth-form">
                  <div class="field-row-2">
                    <label class="field">
                      <span>Habitación disponible *</span>
                      <select name="roomId" id="client-reserve-room-select" required>
                        ${availRooms.map(r => {
                          const c = Math.max(1, Number(r.capacity) || 1);
                          const f = r.furnished || 'Amoblada';
                          const b = r.bathroom || 'Baño privado';
                          const w = (r.wifi === undefined || r.wifi) ? 'Wi-Fi' : 'Sin Wi-Fi';
                          return `<option value="${e(r.id)}" data-price="${e(r.price)}" data-capacity="${c}" ${preselectedRoom && r.id === preselectedRoom.id ? 'selected' : ''}>Hab. ${e(r.id)} · ${e(r.name)} — ${e(r.neighborhood)} (${euro(r.price)}/mes · ${e(f)} · ${e(b)} · ${w} · Máx. ${c} pers.)</option>`;
                        }).join('')}
                      </select>
                    </label>
                    <label class="field">
                      <span>Cantidad de ocupantes (personas) *</span>
                      <input type="number" name="ocupantes" id="client-reserve-ocupantes" min="1" max="${selCap}" value="1" required>
                      <small id="client-reserve-cap-hint" style="color:var(--muted);font-size:11.5px">Capacidad máxima permitida en esta habitación: ${selCap} ${selCap === 1 ? 'persona' : 'personas'}.</small>
                    </label>
                  </div>
                  <div class="field-row-2">
                    <label class="field">
                      <span>Tu DNI (8 dígitos) *</span>
                      <input type="text" name="dni" maxlength="8" pattern="\\d{8}" placeholder="Ej. 71532115" value="${e(tenant?.dni && /^\d{8}$/.test(tenant.dni) ? tenant.dni : '')}" required>
                    </label>
                    <label class="field">
                      <span>Teléfono / WhatsApp *</span>
                      <input type="tel" name="phone" placeholder="+51 999 000 000" value="${e(tenant?.telefono || u.phone || '')}" required>
                    </label>
                  </div>
                  <div class="field-row-2">
                    <label class="field">
                      <span>Fecha de ingreso *</span>
                      <input type="date" name="fechaInicio" value="${e(todayIso)}" required>
                    </label>
                    <label class="field">
                      <span>Duración del alquiler *</span>
                      <select name="meses" required>
                        <option value="1">1 mes</option>
                        <option value="3">3 meses</option>
                        <option value="6" selected>6 meses</option>
                        <option value="9">9 meses</option>
                        <option value="12">12 meses</option>
                      </select>
                    </label>
                  </div>
                  <div class="field-row-2">
                    <label class="field">
                      <span>Concepto a pagar para reservar *</span>
                      <select name="modalidadPago" id="client-reserve-mode-select">
                        <option value="mes" id="opt-reserve-mes">Primer mes de alquiler (${euro(selPrice)})</option>
                        <option value="mes_garantia" id="opt-reserve-garantia">Primer mes + Garantía (${euro(selPrice * 2)})</option>
                      </select>
                    </label>
                    <label class="field">
                      <span>Total a abonar ahora (S/)</span>
                      <input type="number" name="montoTotalReserva" id="client-reserve-total-input" value="${e(selPrice)}" readonly style="background:var(--mint-soft);font-weight:700">
                    </label>
                  </div>
                  ${paymentMethodPicker(CLIENT_PAYMENT_METHODS, '')}
                  <div class="pay-details-drawer fade-in" data-pay-drawer hidden style="padding:14px;border:1px solid var(--line);border-left:3px solid var(--gold);border-radius:12px;background:var(--mint-soft);display:flex;flex-direction:column;gap:12px">
                    <div class="field-row-2">
                      <label class="field" data-pay-bank-wrap>
                        <span>Entidad / Banco *</span>
                        <select name="bancoDeposito">
                          <option value="Yape - 999 000 000">Yape (999 000 000 · Vidman Roque)</option>
                          <option value="BCP">Banco de Crédito del Perú (BCP)</option>
                          <option value="Interbank">Interbank</option>
                          <option value="BBVA">BBVA</option>
                          <option value="Banco de la Nación">Banco de la Nación</option>
                        </select>
                      </label>
                      <label class="field" data-pay-op-wrap>
                        <span>N° de operación / Código Yape *</span>
                        <input type="text" name="numeroOperacion" placeholder="Ej. YAPE-482910 o DEP-009281" required>
                      </label>
                    </div>
                    <label class="field">
                      <span>Fecha del pago *</span>
                      <input type="date" name="fechaPago" value="${e(todayIso)}" required>
                    </label>
                    <button type="submit" class="button">Confirmar reserva y enviar pago para validación →</button>
                  </div>
                </form>`
              : `<div style="text-align:center;padding:24px">
                  <h3>Por el momento no hay habitaciones libres para reserva inmediata</h3>
                  <p style="margin:8px 0 14px">Revisa el catálogo por si se libera un espacio próximamente.</p>
                  <a href="#home" class="button secondary">Ir al catálogo</a>
                </div>`}
          </section>`
        : ''}

      ${clientPendingPeriods.length
        ? `<section class="ws-card" style="margin-bottom:20px">
            <div class="ws-card-head">
              <div>
                <h2>Pagar con Yape o Depósito bancario (S/)</h2>
                <p class="card-sub">Yape: <strong>999 000 000</strong> (Vidman Roque) · Depósito BCP / Interbank / BBVA / Banco de la Nación. Tu pago quedará pendiente de validación por administración.</p>
              </div>
              <span class="badge reserved">Validación por depósito</span>
            </div>
            <form data-form="client-report-payment" class="auth-form">
              <input type="hidden" name="tenantId" value="${e(tenant?.id || 1)}">
              <div class="field-row-2">
                <label class="field">
                  <span>Período a pagar *</span>
                  <select name="periodId" id="client-payment-period-select" required>
                    ${clientPendingPeriods.map(p => `<option value="${e(p.id)}" data-amount="${e(p.montoPeriodo)}">${e(p.periodo)} (${euro(p.montoPeriodo)})</option>`).join('')}
                  </select>
                </label>
                <label class="field">
                  <span>Monto depositado (S/) *</span>
                  <input type="number" name="montoPagado" id="client-payment-amount-input" value="${e(clientPendingPeriods[0]?.montoPeriodo || 200)}" min="1" step="0.01" required>
                </label>
              </div>
              ${paymentMethodPicker(CLIENT_PAYMENT_METHODS, '')}
              <div class="pay-details-drawer fade-in" data-pay-drawer hidden style="padding:14px;border:1px solid var(--line);border-left:3px solid var(--gold);border-radius:12px;background:var(--mint-soft);display:flex;flex-direction:column;gap:12px">
                <div class="field-row-2">
                  <label class="field" data-pay-bank-wrap>
                    <span>Entidad / Banco *</span>
                    <select name="bancoDeposito">
                      <option value="Yape - 999 000 000">Yape (999 000 000 · Vidman Roque)</option>
                      <option value="BCP">Banco de Crédito del Perú (BCP)</option>
                      <option value="Interbank">Interbank</option>
                      <option value="BBVA">BBVA</option>
                      <option value="Banco de la Nación">Banco de la Nación</option>
                    </select>
                  </label>
                  <label class="field" data-pay-op-wrap>
                    <span>N° de operación / Código de aprobación *</span>
                    <input type="text" name="numeroOperacion" placeholder="Ej. YAPE-482910 o DEP-009281" required>
                  </label>
                </div>
                <label class="field">
                  <span>Fecha del depósito *</span>
                  <input type="date" name="fechaPago" value="${e(todayIso)}" required>
                </label>
                <button type="submit" class="button">Enviar comprobante de depósito para validación →</button>
              </div>
            </form>
          </section>`
        : ''}

      <div class="client-bottom-grid">
        ${collapsibleSection({
          id: 'client-periods',
          title: 'Estado de cuenta por período (CU-06)',
          sub: 'Cronograma mensual de cuotas de tu alquiler.',
          metaHtml: badge(acc.estadoCuenta),
          defaultOpen: Boolean(rm),
          stateCtx
        }, `<div class="table-wrap">
            <table class="figma-table">
              <thead>
                <tr><th>PERÍODO</th><th>VENCIMIENTO</th><th>MONTO (S/)</th><th>ESTADO</th></tr>
              </thead>
              <tbody>
                ${acc.periods.length
                  ? acc.periods.map(p => `<tr>
                      <td><strong>${e(p.periodo)}</strong></td>
                      <td>${e(p.fechaVencimiento)}</td>
                      <td>${euro(p.montoPeriodo)}</td>
                      <td>${badge(p.estado)}</td>
                    </tr>`).join('')
                  : `<tr><td colspan="4" style="text-align:center;padding:18px;color:var(--muted)">Sin períodos generados todavía.</td></tr>`}
              </tbody>
            </table>
          </div>`)}

        ${collapsibleSection({
          id: 'client-payments',
          title: 'Historial de pagos y boletas (CU-07)',
          sub: 'Pagos registrados y descarga de comprobantes.',
          metaHtml: `<span class="muted-count">${acc.payments.length} pagos</span>`,
          defaultOpen: acc.payments.length > 0,
          stateCtx
        }, `<div class="table-wrap">
            <table class="figma-table">
              <thead>
                <tr><th>PERÍODO</th><th>MÉTODO / OPERACIÓN</th><th>MONTO (S/)</th><th>VALIDACIÓN / DOC.</th></tr>
              </thead>
              <tbody>
                ${acc.payments.length
                  ? acc.payments.map(pay => {
                      const rec = S.data.receipts.find(c => Number(c.paymentId) === Number(pay.id));
                      return `<tr>
                        <td><strong>${e(pay.periodo || 'Mensualidad')}</strong><br><small style="color:var(--muted)">${e(pay.fechaPago)}</small></td>
                        <td>${e(pay.medioPago)}${pay.bancoDeposito ? ` (${e(pay.bancoDeposito)})` : ''}<br><small style="color:var(--muted)">Op: ${e(pay.numeroOperacion || '—')}</small></td>
                        <td><strong>${euro(pay.montoPagado)}</strong></td>
                        <td>
                          ${badge(pay.estadoValidacion || 'Validado')}
                          ${rec ? `<br><button type="button" class="btn-link" style="padding:2px 0;font-size:12px" data-command="print-receipt" data-id="${e(rec.id)}">${e(rec.tipo)} ${e(rec.numero)} ↗</button>` : ''}
                        </td>
                      </tr>`;
                    }).join('')
                  : `<tr><td colspan="4" style="text-align:center;padding:18px;color:var(--muted)">No se registran pagos aún.</td></tr>`}
              </tbody>
            </table>
          </div>`)}
      </div>`;
    }

    if (key === 'clientProfile') {
      return `<div class="ws-page-head">
        <div>
          <h1>Mi perfil</h1>
          <p>Mantén tus datos de contacto actualizados para tus visitas y solicitudes.</p>
        </div>
      </div>
      <section class="ws-card" style="max-width:640px">
        <form data-form="save-profile" class="auth-form">
          <label class="field"><span>Nombre completo</span><input type="text" name="name" value="${e(u.name)}"></label>
          <label class="field"><span>Correo electrónico</span><input type="email" name="email" value="${e(u.email)}"></label>
          <label class="field"><span>Teléfono</span><input type="tel" name="phone" value="${e(u.phone)}"></label>
          <button type="submit" class="button">Guardar cambios</button>
        </form>
      </section>`;
    }

    /* ==================== CU-03 & CU-06: INQUILINOS Y CLIENTES REGISTRADOS ==================== */
    if (key === 'tenants') {
      const clients = S.data.users.filter(item => item.role === 'client');
      const tenants = S.data.tenants || [];
      const selectedTenantId = stateCtx.accountTenantId || tenants[0]?.id || 1;
      const acc = S.getAccountStatus(selectedTenantId);

      return `<div class="ws-page-head">
        <div>
          <h1>Inquilinos y clientes registrados (CU-03 / CU-06)</h1>
          <p>Despliega el formulario para registrar nuevos inquilinos, consulta el estado de cuenta individual o gestiona el directorio.</p>
        </div>
        <div class="actions">
          <button type="button" class="button" data-command="open-collapsible" data-panel="tenants-create">Registrar inquilino +</button>
          <button type="button" class="button secondary" data-command="open-collapsible" data-panel="tenants-account">Consultar estado de cuenta</button>
        </div>
      </div>

      ${collapsibleSection({
        id: 'tenants-create',
        title: 'Registrar nuevo inquilino (CU-03)',
        sub: 'Haz clic para desplegar el formulario · Valida DNI de 8 dígitos y evita duplicados.',
        metaHtml: `<span class="badge available">Formulario CU-03</span>`,
        defaultOpen: clients.length === 0,
        stateCtx
      }, `<form data-form="create-tenant" class="auth-form">
          <div class="field-row-2">
            <label class="field">
              <span>Nombres y apellidos *</span>
              <input type="text" name="nombres" placeholder="Ej. Vidman Roque" required>
            </label>
            <label class="field">
              <span>DNI (8 dígitos) *</span>
              <input type="text" name="dni" maxlength="8" pattern="\\d{8}" placeholder="70000003" required>
            </label>
          </div>
          <div class="field-row-2">
            <label class="field">
              <span>Teléfono *</span>
              <input type="tel" name="telefono" placeholder="999000001" required>
            </label>
            <label class="field">
              <span>Correo electrónico *</span>
              <input type="email" name="correo" placeholder="cliente@alkilix.com" required>
            </label>
          </div>
          <div>
            <button type="submit" class="button">Registrar inquilino +</button>
          </div>
        </form>`)}

      ${collapsibleSection({
        id: 'tenants-account',
        title: 'Estado de cuenta del inquilino (CU-06)',
        sub: `Consulta períodos pagados, pendientes y vencidos (${e(acc.tenant?.nombres || 'Selecciona un inquilino')}).`,
        metaHtml: badge(acc.estadoCuenta),
        defaultOpen: false,
        stateCtx
      }, `<label class="field" style="margin-bottom:14px;max-width:420px">
          <span>Seleccionar inquilino</span>
          <select id="account-tenant-select">
            ${tenants.map(t => `<option value="${e(t.id)}" ${Number(t.id) === Number(selectedTenantId) ? 'selected' : ''}>${e(t.nombres)} · DNI ${e(t.dni)}</option>`).join('')}
          </select>
        </label>
        <div class="kpi-grid-3" style="margin-bottom:14px">
          <article class="kpi-card">
            <div class="kpi-top"><span>Estado general</span></div>
            <strong>${e(acc.estadoCuenta)}</strong>
            <small>${e(acc.tenant?.nombres || '—')}</small>
          </article>
          <article class="kpi-card">
            <div class="kpi-top"><span>Total pagado</span></div>
            <strong>${euro(acc.totalPagado)}</strong>
            <small>${acc.payments.length} pagos</small>
          </article>
          <article class="kpi-card">
            <div class="kpi-top"><span>Saldo pendiente</span></div>
            <strong>${euro(acc.totalPendiente)}</strong>
            <small>${acc.periods.filter(p => p.estado !== 'Pagado').length} períodos</small>
          </article>
        </div>
        <div class="table-wrap">
          <table class="figma-table">
            <thead>
              <tr><th>PERÍODO</th><th>VENCIMIENTO</th><th>MONTO</th><th>ESTADO</th></tr>
            </thead>
            <tbody>
              ${acc.periods.length
                ? acc.periods.map(p => `<tr>
                    <td><strong>${e(p.periodo)}</strong></td>
                    <td>${e(p.fechaVencimiento)}</td>
                    <td>${euro(p.montoPeriodo)}</td>
                    <td>${badge(p.estado)}</td>
                  </tr>`).join('')
                : `<tr><td colspan="4" style="text-align:center;padding:14px;color:var(--muted)">El inquilino aún no tiene períodos de pago registrados.</td></tr>`}
            </tbody>
          </table>
        </div>`)}

      ${collapsibleSection({
        id: 'tenants-list',
        title: 'Directorio de clientes e inquilinos registrados',
        sub: 'Listado general con envío de credenciales, acceso directo a estado de cuenta y eliminación.',
        metaHtml: `<span class="badge available">${clients.length} registrados</span>`,
        defaultOpen: true,
        stateCtx
      }, `<div class="table-wrap">
          <table class="figma-table">
            <thead>
              <tr><th>CLIENTE / INQUILINO</th><th>DNI</th><th>CORREO / TELÉFONO</th><th>HABITACIÓN</th><th>ESTADO</th><th>ACCIÓN</th></tr>
            </thead>
            <tbody>
              ${clients.length
                ? clients.map(c => {
                    const tn = tenants.find(t => t.userId === c.id || t.correo?.toLowerCase() === c.email?.toLowerCase());
                    const rmId = c.roomId || tn?.roomId;
                    return `<tr>
                      <td><strong>${e(c.name)}</strong></td>
                      <td>${e(tn?.dni || '—')}</td>
                      <td>${e(c.email)} · ${e(c.phone || tn?.telefono || '—')}</td>
                      <td>${e(rmId ? 'Hab. ' + rmId : 'Sin asignar')}</td>
                      <td><span class="badge available">${e(c.status || 'Activo')}</span></td>
                      <td>
                        <div class="actions">
                          <button type="button" class="button small" data-command="send-tenant-credentials" data-name="${e(c.name)}" data-email="${e(c.email)}" data-phone="${e(c.phone || tn?.telefono || '')}" data-dni="${e(tn?.dni || '')}" data-password="${e(c.password || '')}" data-reg-by="${e(c.registeredBy || (String(c.id).startsWith('u-inq-') ? 'admin' : 'client'))}">Enviar credenciales</button>
                          ${tn ? `<button type="button" class="btn-link" data-command="inspect-tenant-account" data-id="${e(tn.id)}">Estado de cuenta</button>` : ''}
                          <button type="button" class="button secondary small" style="color:var(--danger);border-color:#e5c3bb" data-command="delete-user" data-id="${e(c.id)}">Eliminar</button>
                        </div>
                      </td>
                    </tr>`;
                  }).join('')
                : `<tr><td colspan="6" style="text-align:center;padding:24px">No hay clientes registrados todavía.</td></tr>`}
            </tbody>
          </table>
        </div>`)}`;
    }

    /* ==================== CU-04: ALQUILERES Y PERÍODOS DE PAGO ==================== */
    if (key === 'rentals') {
      const availRooms = S.data.rooms.filter(r => r.status === 'Disponible');
      const tenants = S.data.tenants || [];
      const rentals = S.data.rentals || [];
      const periods = S.data.periods || [];
      const rentalFilterId = stateCtx.rentalFilterId ? String(stateCtx.rentalFilterId) : '';
      const filteredPeriods = rentalFilterId
        ? periods.filter(p => String(p.rentalId) === rentalFilterId)
        : periods;
      const pendingPeriodsCount = periods.filter(p => p.estado === 'En validación').length;

      return `<div class="ws-page-head">
        <div>
          <h1>Alquileres y períodos de pago (CU-04)</h1>
          <p>Gestiona contratos vigentes, despliega el formulario para nuevos alquileres o revisa las cuotas mensuales por contrato.</p>
        </div>
        <div class="actions">
          <button type="button" class="button" data-command="open-collapsible" data-panel="rentals-create">Nuevo alquiler +</button>
          <button type="button" class="button secondary" data-command="open-collapsible" data-panel="rentals-periods">Ver períodos de pago (${periods.length})</button>
        </div>
      </div>

      ${collapsibleSection({
        id: 'rentals-create',
        title: 'Registrar nuevo alquiler (CU-04)',
        sub: 'Asigna una habitación disponible a un inquilino y genera automáticamente sus cuotas mensuales.',
        metaHtml: `<span class="badge ${availRooms.length ? 'available' : 'occupied'}">${availRooms.length} hab. libres</span>`,
        defaultOpen: rentals.length === 0,
        stateCtx
      }, `<form data-form="create-rental" class="auth-form">
          <div class="field-row-2">
            <label class="field">
              <span>Habitación disponible *</span>
              <select name="roomId" id="rental-room-select" required>
                ${availRooms.length
                  ? availRooms.map(r => `<option value="${e(r.id)}" data-price="${e(r.price)}">Hab. ${e(r.id)} · ${e(r.name)} (${euro(r.price)}/mes)</option>`).join('')
                  : `<option value="">No hay habitaciones disponibles</option>`}
              </select>
            </label>
            <label class="field">
              <span>Inquilino *</span>
              <select name="tenantId" required>
                ${tenants.length
                  ? tenants.map(t => `<option value="${e(t.id)}">${e(t.nombres)} · DNI ${e(t.dni)}</option>`).join('')
                  : `<option value="">Registre un inquilino primero</option>`}
              </select>
            </label>
          </div>
          <div class="field-row-2">
            <label class="field">
              <span>Fecha de inicio *</span>
              <input type="date" name="fechaInicio" value="2026-12-01" required>
            </label>
            <label class="field">
              <span>Fecha de vencimiento *</span>
              <input type="date" name="fechaVencimiento" value="2027-02-28" required>
            </label>
          </div>
          <div class="field-row-2">
            <label class="field">
              <span>Monto mensual (S/) *</span>
              <input type="number" name="montoMensual" id="rental-monthly-amount" value="${e(availRooms[0]?.price || 200)}" min="200" required>
            </label>
            <label class="field">
              <span>Monto de garantía (S/) *</span>
              <input type="number" name="montoGarantia" value="${e(availRooms[0]?.price || 200)}" min="0" required>
            </label>
          </div>
          <div>
            <button type="submit" class="button" ${availRooms.length === 0 ? 'disabled' : ''}>Confirmar y registrar alquiler →</button>
          </div>
        </form>`)}

      ${collapsibleSection({
        id: 'rentals-list',
        title: 'Contratos de alquiler registrados',
        sub: 'Contratos activos e históricos. Pulsa «Ver cuotas» para desplegar los períodos de un contrato.',
        metaHtml: `<span class="badge available">${rentals.length} alquileres</span>`,
        defaultOpen: true,
        stateCtx
      }, `<div class="table-wrap">
          <table class="figma-table">
            <thead>
              <tr><th>ALQUILER</th><th>HABITACIÓN</th><th>INQUILINO</th><th>VIGENCIA</th><th>MENSUALIDAD</th><th>ESTADO</th><th>CUOTAS</th></tr>
            </thead>
            <tbody>
              ${rentals.length
                ? rentals.map(a => `<tr>
                    <td><strong>ALQ-${e(a.id)}</strong></td>
                    <td><strong>${e(a.roomName || '')}</strong> · Hab. ${e(a.roomId)}</td>
                    <td>${e(a.tenantName)}<br><small style="color:var(--muted)">DNI ${e(a.tenantDni || '')}</small></td>
                    <td><strong>Inicio:</strong> ${e(monthYear(a.fechaInicio))}<br><strong>Fin:</strong> ${e(monthYear(a.fechaVencimiento))}</td>
                    <td><strong>${euro(a.montoMensual)}</strong></td>
                    <td>${badge(a.estado)}</td>
                    <td><button type="button" class="btn-link" data-command="filter-rental-periods" data-rental-id="${e(a.id)}">Ver cuotas ▾</button></td>
                  </tr>`).join('')
                : `<tr><td colspan="7" style="text-align:center;padding:24px;color:var(--muted)">Aún no hay alquileres registrados.</td></tr>`}
            </tbody>
          </table>
        </div>`)}

      ${collapsibleSection({
        id: 'rentals-periods',
        title: 'Períodos de pago generados (Cuotas mensuales)',
        sub: 'Filtra por contrato, cobra en efectivo (S/) o valida depósitos pendientes.',
        metaHtml: `${pendingPeriodsCount ? `<span class="badge reserved">${pendingPeriodsCount} por validar</span>` : ''}<span class="muted-count">${filteredPeriods.length} períodos</span>`,
        defaultOpen: pendingPeriodsCount > 0,
        stateCtx
      }, `<div style="display:flex;align-items:flex-end;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:14px">
          <label class="field" style="min-width:260px;flex:1;max-width:420px">
            <span>Filtrar cuotas por contrato de alquiler</span>
            <select id="rental-period-filter">
              <option value="" ${rentalFilterId === '' ? 'selected' : ''}>Todos los alquileres (${periods.length} períodos)</option>
              ${rentals.map(a => `<option value="${e(a.id)}" ${String(a.id) === rentalFilterId ? 'selected' : ''}>ALQ-${e(a.id)} · ${e(a.tenantName)} (Hab. ${e(a.roomId)})</option>`).join('')}
            </select>
          </label>
          ${rentalFilterId ? `<button type="button" class="button secondary small" data-command="filter-rental-periods" data-rental-id="">Mostrar todos</button>` : ''}
        </div>
        <div class="table-wrap">
          <table class="figma-table">
            <thead>
              <tr><th>ID</th><th>ALQUILER</th><th>PERÍODO</th><th>VENCIMIENTO</th><th>MONTO (S/)</th><th>ESTADO</th><th>COBRAR / VALIDAR</th></tr>
            </thead>
            <tbody>
              ${filteredPeriods.length
                ? filteredPeriods.map(p => {
                    const rental = rentals.find(a => Number(a.id) === Number(p.rentalId));
                    const payForPeriod = (S.data.payments || []).find(pay => Number(pay.periodId) === Number(p.id) && (pay.estadoValidacion || 'Validado') !== 'Rechazado');
                    const recForPeriod = payForPeriod ? (S.data.receipts || []).find(c => Number(c.paymentId) === Number(payForPeriod.id)) : null;
                    let actionHtml = '';
                    if (p.estado === 'Pagado') {
                      actionHtml = recForPeriod
                        ? `<button type="button" class="btn-link" style="padding:2px 0;font-size:12px" data-command="print-receipt" data-id="${e(recForPeriod.id)}">${e(recForPeriod.tipo)} ${e(recForPeriod.numero)} ↗</button>`
                        : `<small style="color:var(--muted)">Pagado</small>`;
                    } else if (p.estado === 'En validación' && payForPeriod) {
                      actionHtml = `<div class="actions">
                        <button type="button" class="button small" data-command="validate-payment" data-id="${e(payForPeriod.id)}">Validar depósito</button>
                        <button type="button" class="button secondary small" style="color:var(--danger);border-color:#e5c3bb" data-command="reject-payment" data-id="${e(payForPeriod.id)}">Rechazar</button>
                      </div>`;
                    } else {
                      actionHtml = `<div class="actions">
                        <button type="button" class="button small" data-command="quick-cash-payment" data-period-id="${e(p.id)}" data-tenant-id="${e(rental?.tenantId || 1)}" data-amount="${e(p.montoPeriodo)}">Cobrar efectivo (S/)</button>
                        <a href="#payments" class="button secondary small">Yape / Depósito</a>
                      </div>`;
                    }
                    return `<tr>
                      <td>#${e(p.id)}</td>
                      <td>ALQ-${e(p.rentalId)}</td>
                      <td><strong>${e(p.periodo)}</strong></td>
                      <td>${e(p.fechaVencimiento)}</td>
                      <td><strong>${euro(p.montoPeriodo)}</strong></td>
                      <td>${badge(p.estado)}</td>
                      <td>${actionHtml}</td>
                    </tr>`;
                  }).join('')
                : `<tr><td colspan="7" style="text-align:center;padding:22px;color:var(--muted)">Registre un alquiler para generar sus períodos de pago.</td></tr>`}
            </tbody>
          </table>
        </div>`)}`;
    }

    /* ==================== CU-05, CU-07, CU-10, CU-15: PAGOS EN SOLES, YAPE Y VALIDACIÓN DE DEPÓSITOS ==================== */
    if (key === 'payments') {
      const tenants = S.data.tenants || [];
      const rentals = S.data.rentals || [];
      const allPendingPeriods = (S.data.periods || []).filter(p => p.estado !== 'Pagado');
      const payments = S.data.payments || [];
      const pendingValidationCount = payments.filter(p => (p.estadoValidacion || 'Validado') === 'Pendiente de validación').length;
      const receipts = S.data.receipts || [];
      const todayIso = new Date().toISOString().slice(0, 10);

      // Seleccionar por defecto un inquilino que tenga períodos pendientes si no hay uno elegido
      const defaultTenantWithPending = (() => {
        if (stateCtx.paymentTenantId) return Number(stateCtx.paymentTenantId);
        const firstPer = allPendingPeriods[0];
        if (firstPer) {
          const r = rentals.find(a => Number(a.id) === Number(firstPer.rentalId));
          if (r) return Number(r.tenantId);
        }
        return Number(tenants[0]?.id || 1);
      })();

      const selectedTenant = tenants.find(t => Number(t.id) === defaultTenantWithPending) || tenants[0] || null;
      const tenantRentalIds = new Set(rentals.filter(a => Number(a.tenantId) === Number(selectedTenant?.id)).map(a => Number(a.id)));
      const pendingPeriods = allPendingPeriods.filter(p => tenantRentalIds.has(Number(p.rentalId)));

      return `<div class="ws-page-head">
        <div>
          <h1>Pagos y Comprobantes en Soles (S/)</h1>
          <p>Valida depósitos por Yape o banco, despliega el formulario para registrar cobros manuales y descarga Boletas (B001) o Facturas (F001).</p>
        </div>
        <div class="actions">
          <button type="button" class="button" data-command="open-collapsible" data-panel="payments-create">Registrar pago manual +</button>
          <button type="button" class="button secondary" data-command="open-collapsible" data-panel="payments-receipts">Ver comprobantes (${receipts.length})</button>
        </div>
      </div>

      <div class="admin-alerts-row" style="margin-bottom:20px">
        <div class="admin-alert mint">
          <div>
            <strong>Canales de cobro en Soles (S/) habilitados</strong>
            <small>Yape: <strong>999 000 000</strong> (Vidman Roque) · Efectivo en oficina · Depósitos bancarios: BCP, Interbank, BBVA y Banco de la Nación.</small>
          </div>
        </div>
        <div class="admin-alert amber">
          <div>
            <strong>${pendingValidationCount} ${pendingValidationCount === 1 ? 'depósito pendiente' : 'depósitos pendientes'} de validación</strong>
            <small>${pendingValidationCount ? 'Verifica el N° de operación en el historial y pulsa «Validar depósito».' : 'Todos los pagos y depósitos registrados se encuentran verificados.'}</small>
          </div>
        </div>
      </div>

      ${collapsibleSection({
        id: 'payments-create',
        title: 'Registrar pago en Soles (CU-05 / CU-10 / CU-15)',
        sub: 'Haz clic para desplegar · Registra un cobro por Yape, Efectivo o Depósito bancario.',
        metaHtml: `<span class="badge available">Formulario CU-05</span>`,
        defaultOpen: payments.length === 0,
        stateCtx
      }, `<form data-form="create-payment" class="auth-form">
          <div class="field-row-2">
            <label class="field">
              <span>Inquilino *</span>
              <select name="tenantId" id="payment-tenant-select" required>
                ${tenants.map(t => `<option value="${e(t.id)}" ${Number(t.id) === Number(selectedTenant?.id) ? 'selected' : ''}>${e(t.nombres)} · DNI ${e(t.dni)}</option>`).join('')}
              </select>
            </label>
            <label class="field">
              <span>Período pendiente del inquilino *</span>
              <select name="periodId" id="payment-period-select" required>
                ${pendingPeriods.length
                  ? pendingPeriods.map(p => `<option value="${e(p.id)}" data-amount="${e(p.montoPeriodo)}">${e(p.periodo)} · ALQ-${e(p.rentalId)} (${euro(p.montoPeriodo)}) [${e(p.estado)}]</option>`).join('')
                  : `<option value="">Este inquilino no tiene períodos pendientes</option>`}
              </select>
            </label>
          </div>
          <div class="field-row-2">
            <label class="field">
              <span>Monto pagado (S/) *</span>
              <input type="number" name="montoPagado" id="payment-amount-input" value="${e(pendingPeriods[0]?.montoPeriodo || 200)}" min="1" step="0.01" required>
            </label>
            <label class="field">
              <span>Fecha de pago *</span>
              <input type="date" name="fechaPago" value="${e(todayIso)}" required>
            </label>
          </div>
          ${paymentMethodPicker(ADMIN_PAYMENT_METHODS, '')}
          <div class="pay-details-drawer fade-in" data-pay-drawer hidden style="padding:16px;border:1px solid var(--line);border-left:3px solid var(--gold);border-radius:12px;background:var(--mint-soft);display:flex;flex-direction:column;gap:12px">
            <p data-pay-method-banner style="margin:0;font-size:13px;font-weight:600;color:var(--ink)"></p>
            <div class="field-row-2" data-pay-bank-op-row>
              <label class="field" data-pay-bank-wrap>
                <span>Entidad / Banco del depósito</span>
                <select name="bancoDeposito">
                  <option value="Yape - 999 000 000">Yape (999 000 000 · Vidman Roque)</option>
                  <option value="BCP">Banco de Crédito del Perú (BCP)</option>
                  <option value="Interbank">Interbank</option>
                  <option value="BBVA">BBVA</option>
                  <option value="Banco de la Nación">Banco de la Nación</option>
                  <option value="Efectivo / Caja">Efectivo / Caja</option>
                </select>
              </label>
              <label class="field" data-pay-op-wrap>
                <span data-pay-op-label>N° de operación / Código Yape *</span>
                <input type="text" name="numeroOperacion" placeholder="Código de aprobación Yape (Ej. YAPE-482910)">
              </label>
            </div>
            <div class="field-row-2">
              <label class="field" data-pay-validation-wrap>
                <span>Estado de validación *</span>
                <select name="estadoValidacion">
                  <option value="Validado" selected>Validado (confirmar y emitir comprobante)</option>
                  <option value="Pendiente de validación">Pendiente de validación (verificar depósito)</option>
                </select>
              </label>
              <label class="field">
                <span>Tipo de comprobante (CU-10 / CU-15) *</span>
                <select name="tipoComprobante">
                  <option value="Boleta">Boleta de venta (Serie B001)</option>
                  <option value="Factura">Factura electrónica · IGV 18% (Serie F001)</option>
                  <option value="Comprobante">Comprobante interno</option>
                </select>
              </label>
            </div>
            <div class="field-row-2">
              <label class="field">
                <span>DNI / RUC del receptor</span>
                <input type="text" name="documentoTributario" value="${e(selectedTenant?.dni || '')}" placeholder="70000002 o RUC 20...">
              </label>
              <label class="field">
                <span>Nombre o Razón Social</span>
                <input type="text" name="razonSocial" value="${e(selectedTenant?.nombres || '')}" placeholder="Vidman Roque">
              </label>
            </div>
            <div class="actions">
              <button type="submit" class="button" ${pendingPeriods.length === 0 ? 'disabled' : ''}>Registrar pago y emitir comprobante →</button>
              ${pendingPeriods.length === 0 ? `<a href="#rentals" class="button secondary">Ir a Alquileres para generar períodos →</a>` : ''}
            </div>
          </div>
          ${pendingPeriods.length === 0 ? `<div class="actions"><a href="#rentals" class="button secondary">Ir a Alquileres para generar períodos →</a></div>` : ''}
        </form>`)}

      ${collapsibleSection({
        id: 'payments-history',
        title: 'Historial de pagos y validación de depósitos (CU-07)',
        sub: 'Verifica los depósitos bancarios y pagos por Yape pendientes para aprobar el período y emitir la boleta.',
        metaHtml: `${pendingValidationCount ? `<span class="badge reserved">${pendingValidationCount} por validar</span>` : ''}<span class="badge available">${payments.length} pagos</span>`,
        defaultOpen: true,
        stateCtx
      }, `<div class="table-wrap">
          <table class="figma-table">
            <thead>
              <tr><th>ID</th><th>INQUILINO / PERÍODO</th><th>MÉTODO / BANCO / OP.</th><th>MONTO (S/)</th><th>VALIDACIÓN</th><th>ACCIONES</th></tr>
            </thead>
            <tbody>
              ${payments.length
                ? payments.map(p => {
                    const vStatus = p.estadoValidacion || 'Validado';
                    const isPending = vStatus === 'Pendiente de validación';
                    return `<tr>
                      <td>#${e(p.id)}</td>
                      <td><strong>${e(p.tenantName)}</strong><br><small style="color:var(--muted)">${e(p.periodo || 'Mensualidad')} · ${e(p.fechaPago)}</small></td>
                      <td>${paymentMethodLogo(p.medioPago)}${p.bancoDeposito ? ` · <small>${e(p.bancoDeposito)}</small>` : ''}<br><small style="color:var(--muted)">N° Op: ${e(p.numeroOperacion || '—')}</small></td>
                      <td><strong>${euro(p.montoPagado)}</strong></td>
                      <td>${badge(vStatus)}</td>
                      <td>
                        ${isPending
                          ? `<div class="actions">
                              <button type="button" class="button small" data-command="validate-payment" data-id="${e(p.id)}">Validar depósito</button>
                              <button type="button" class="button secondary small" style="color:var(--danger);border-color:#e5c3bb" data-command="reject-payment" data-id="${e(p.id)}">Rechazar</button>
                            </div>`
                          : `<small style="color:var(--muted)">${vStatus === 'Validado' ? 'Depósito verificado' : 'Rechazado'}</small>`}
                      </td>
                    </tr>`;
                  }).join('')
                : `<tr><td colspan="6" style="text-align:center;padding:22px;color:var(--muted)">No hay pagos registrados todavía.</td></tr>`}
            </tbody>
          </table>
        </div>`)}

      ${collapsibleSection({
        id: 'payments-receipts',
        title: 'Comprobantes, boletas y facturas emitidas (CU-10 / CU-15)',
        sub: 'Importes en Soles (S/) con rango de facturación. Pulsa «Imprimir / PDF» para abrir el documento.',
        metaHtml: `<span class="muted-count">${receipts.length} emitidos</span>`,
        defaultOpen: false,
        stateCtx
      }, `<div class="table-wrap">
          <table class="figma-table">
            <thead>
              <tr><th>NÚMERO / TIPO</th><th>INICIO — FIN FACTURA</th><th>CLIENTE / DOC.</th><th>TOTAL (S/)</th><th>ACCIÓN</th></tr>
            </thead>
            <tbody>
              ${receipts.length
                ? receipts.map(c => {
                    const range = getRentalRangeForPayment(c.paymentId);
                    return `<tr>
                      <td><strong>${e(c.numero)}</strong><br>${badge(c.tipo)}</td>
                      <td><small><strong>Inicio:</strong> ${e(range.startMonth)}<br><strong>Fin:</strong> ${e(range.endMonth)}</small></td>
                      <td>${e(c.razonSocial || 'Vidman Roque')}<br><small style="color:var(--muted)">Doc: ${e(c.documentoTributario || '—')}</small></td>
                      <td><strong>${euro(c.montoTotal)}</strong><br><small style="color:var(--muted)">IGV: ${euro(c.impuesto)}</small></td>
                      <td><button type="button" class="button secondary small" data-command="print-receipt" data-id="${e(c.id)}">Imprimir / PDF ↗</button></td>
                    </tr>`;
                  }).join('')
                : `<tr><td colspan="5" style="text-align:center;padding:22px;color:var(--muted)">Aún no se han emitido comprobantes.</td></tr>`}
            </tbody>
          </table>
        </div>`)}`;
    }

    /* ==================== CU-08 & CU-09: OBSERVACIONES Y FALTAS ==================== */
    if (key === 'observations') {
      const rooms = S.data.rooms || [];
      const tenants = S.data.tenants || [];
      const observations = S.data.observations || [];
      const incidents = S.data.incidents || [];
      const todayIso = new Date().toISOString().slice(0, 10);

      return `<div class="ws-page-head">
        <div>
          <h1>Observaciones y faltas o incumplimientos (CU-08 / CU-09)</h1>
          <p>Despliega cualquiera de los formularios para registrar una observación {xor} o una falta de convivencia.</p>
        </div>
        <div class="actions">
          <button type="button" class="button" data-command="open-collapsible" data-panel="obs-create">Nueva observación +</button>
          <button type="button" class="button secondary" data-command="open-collapsible" data-panel="inc-create">Registrar falta +</button>
        </div>
      </div>

      ${collapsibleSection({
        id: 'obs-create',
        title: 'Registrar observación (CU-08 · Restricción {xor})',
        sub: 'Asociada exclusivamente a una Habitación o a un Inquilino.',
        metaHtml: `<span class="badge available">CU-08</span>`,
        defaultOpen: false,
        stateCtx
      }, `<form data-form="create-observation" class="auth-form">
          <div class="field-row-2">
            <label class="field">
              <span>Asociar a *</span>
              <select name="targetType" id="obs-target-type">
                <option value="room">Habitación</option>
                <option value="tenant">Inquilino</option>
              </select>
            </label>
            <label class="field">
              <span>Fecha *</span>
              <input type="date" name="fecha" value="${e(todayIso)}" required>
            </label>
          </div>
          <div class="field-row-2">
            <label class="field" id="obs-room-field">
              <span>Habitación</span>
              <select name="roomId">
                ${rooms.map(r => `<option value="${e(r.id)}">Hab. ${e(r.id)} · ${e(r.name)}</option>`).join('')}
              </select>
            </label>
            <label class="field" id="obs-tenant-field">
              <span>Inquilino</span>
              <select name="tenantId">
                ${tenants.map(t => `<option value="${e(t.id)}">${e(t.nombres)} (DNI ${e(t.dni)})</option>`).join('')}
              </select>
            </label>
          </div>
          <label class="field">
            <span>Descripción de la observación *</span>
            <textarea name="descripcion" rows="3" placeholder="Detalle el estado de la habitación o incidencia observada..." required></textarea>
          </label>
          <div>
            <button type="submit" class="button">Guardar observación +</button>
          </div>
        </form>`)}

      ${collapsibleSection({
        id: 'inc-create',
        title: 'Registrar falta o incumplimiento (CU-09)',
        sub: 'Notifica automáticamente al cliente por incumplimiento de normas de convivencia.',
        metaHtml: `<span class="badge occupied">CU-09</span>`,
        defaultOpen: false,
        stateCtx
      }, `<form data-form="create-incident" class="auth-form">
          <div class="field-row-2">
            <label class="field">
              <span>Inquilino *</span>
              <select name="tenantId" required>
                ${tenants.map(t => `<option value="${e(t.id)}">${e(t.nombres)} · DNI ${e(t.dni)}</option>`).join('')}
              </select>
            </label>
            <label class="field">
              <span>Fecha *</span>
              <input type="date" name="fecha" value="${e(todayIso)}" required>
            </label>
          </div>
          <label class="field">
            <span>Tipo de falta *</span>
            <select name="tipoFalta" required>
              <option value="Retraso reiterado en el pago">Retraso reiterado en el pago</option>
              <option value="Ruidos molestos / convivencia">Ruidos molestos / convivencia</option>
              <option value="Daños al mobiliario o habitación">Daños al mobiliario o habitación</option>
              <option value="Incumplimiento de normas de áreas comunes">Incumplimiento de normas de áreas comunes</option>
            </select>
          </label>
          <label class="field">
            <span>Descripción detallada *</span>
            <textarea name="descripcion" rows="3" placeholder="Describa los hechos ocurridos y compromisos..." required></textarea>
          </label>
          <div>
            <button type="submit" class="button">Registrar falta o incumplimiento +</button>
          </div>
        </form>`)}

      <div class="client-bottom-grid">
        ${collapsibleSection({
          id: 'obs-history',
          title: 'Historial de observaciones (CU-08)',
          sub: 'Incidencias de mantenimiento y habitaciones.',
          metaHtml: `<span class="muted-count">${observations.length} registros</span>`,
          defaultOpen: true,
          stateCtx
        }, `<div class="table-wrap">
            <table class="figma-table">
              <thead>
                <tr><th>FECHA</th><th>OBJETIVO {XOR}</th><th>DESCRIPCIÓN</th></tr>
              </thead>
              <tbody>
                ${observations.length
                  ? observations.map(o => `<tr>
                      <td><small>${e(o.fecha)}</small></td>
                      <td><strong>${o.roomId ? `Hab. ${e(o.roomId)} (${e(o.roomName || '')})` : `Inquilino: ${e(o.tenantName || '')}`}</strong></td>
                      <td>${e(o.descripcion)}</td>
                    </tr>`).join('')
                  : `<tr><td colspan="3" style="text-align:center;padding:18px;color:var(--muted)">Sin observaciones registradas.</td></tr>`}
              </tbody>
            </table>
          </div>`)}

        ${collapsibleSection({
          id: 'inc-history',
          title: 'Historial de faltas o incumplimientos (CU-09)',
          sub: 'Notificaciones enviadas a inquilinos.',
          metaHtml: `<span class="muted-count">${incidents.length} registros</span>`,
          defaultOpen: true,
          stateCtx
        }, `<div class="table-wrap">
            <table class="figma-table">
              <thead>
                <tr><th>FECHA</th><th>INQUILINO</th><th>TIPO DE FALTA</th><th>DESCRIPCIÓN</th></tr>
              </thead>
              <tbody>
                ${incidents.length
                  ? incidents.map(inc => `<tr>
                      <td><small>${e(inc.fecha)}</small></td>
                      <td><strong>${e(inc.tenantName)}</strong></td>
                      <td><span class="badge occupied">${e(inc.tipoFalta)}</span></td>
                      <td>${e(inc.descripcion)}</td>
                    </tr>`).join('')
                  : `<tr><td colspan="4" style="text-align:center;padding:18px;color:var(--muted)">Sin faltas registradas.</td></tr>`}
              </tbody>
            </table>
          </div>`)}
      </div>`;
    }

    /* ==================== CU-12 & CU-13: REPORTES Y BÚSQUEDA GENERAL ==================== */
    if (key === 'reports') {
      const searchQuery = stateCtx.searchQuery || '';
      const searchCategory = stateCtx.searchCategory || '';
      const results = S.searchGeneral(searchQuery, searchCategory);
      const reports = S.data.reports || [];

      return `<div class="ws-page-head">
        <div>
          <h1>Búsqueda general y reportes del sistema (CU-12 / CU-13)</h1>
          <p>Busca por inquilino, habitación o alquiler, y despliega el generador para exportar reportes en Excel.</p>
        </div>
        <div class="actions">
          <button type="button" class="button" data-command="open-collapsible" data-panel="reports-create">Generar reporte Excel ↓</button>
        </div>
      </div>

      ${collapsibleSection({
        id: 'reports-search',
        title: 'Búsqueda general en el sistema (CU-12)',
        sub: 'Filtra por Nombre, DNI o N° de habitación.',
        metaHtml: `<span class="badge available">${results.length} coincidencias</span>`,
        defaultOpen: true,
        stateCtx
      }, `<form data-form="general-search" class="auth-form" style="margin-bottom:14px">
          <div class="field-row-2">
            <label class="field">
              <span>Categoría</span>
              <select name="category" id="general-search-category">
                <option value="" ${searchCategory === '' ? 'selected' : ''}>Todas las categorías</option>
                <option value="Inquilino" ${searchCategory === 'Inquilino' ? 'selected' : ''}>Inquilino</option>
                <option value="Habitación" ${searchCategory === 'Habitación' ? 'selected' : ''}>Habitación</option>
                <option value="Alquiler" ${searchCategory === 'Alquiler' ? 'selected' : ''}>Alquiler</option>
              </select>
            </label>
            <label class="field">
              <span>Criterio (Nombre, DNI o N° habitación)</span>
              <input type="search" name="q" id="general-search-input" value="${e(searchQuery)}" placeholder="Ej. Vidman, 70000002 o 101">
            </label>
          </div>
          <div>
            <button type="submit" class="button secondary">Buscar en el sistema</button>
          </div>
        </form>

        <div class="table-wrap">
          <table class="figma-table">
            <thead>
              <tr><th>CATEGORÍA</th><th>NOMBRE / TÍTULO</th><th>DETALLE</th><th>ESTADO</th></tr>
            </thead>
            <tbody>
              ${results.length
                ? results.map(item => `<tr>
                    <td><strong>${e(item.categoria)}</strong></td>
                    <td>${e(item.titulo)}</td>
                    <td><small>${e(item.detalle)}</small></td>
                    <td>${badge(item.estado)}</td>
                  </tr>`).join('')
                : `<tr><td colspan="4" style="text-align:center;padding:18px;color:var(--muted)">No se encontraron resultados para el criterio ingresado.</td></tr>`}
            </tbody>
          </table>
        </div>`)}

      ${collapsibleSection({
        id: 'reports-create',
        title: 'Generar reporte del sistema en Excel (CU-13)',
        sub: 'Valida el rango de fechas y exporta directamente en Excel.',
        metaHtml: `<span class="badge available">Excel (.csv)</span>`,
        defaultOpen: false,
        stateCtx
      }, `<form data-form="create-report" class="auth-form">
          <div class="field-row-2">
            <label class="field">
              <span>Tipo de reporte *</span>
              <select name="tipo" required>
                <option value="Pagos">Reporte de Pagos</option>
                <option value="Deudas">Reporte de Deudas</option>
                <option value="Ingresos por alquiler">Ingresos por alquiler</option>
                <option value="Estado de habitaciones">Estado de habitaciones</option>
              </select>
            </label>
            <label class="field">
              <span>Formato de exportación *</span>
              <select name="formato" required>
                <option value="Excel" selected>Excel (.csv)</option>
              </select>
            </label>
          </div>
          <div class="field-row-2">
            <label class="field">
              <span>Fecha de inicio *</span>
              <input type="date" name="fechaInicio" value="2026-01-01" required>
            </label>
            <label class="field">
              <span>Fecha de fin *</span>
              <input type="date" name="fechaFin" value="2027-12-31" required>
            </label>
          </div>
          <div>
            <button type="submit" class="button">Generar y descargar en Excel ↓</button>
          </div>
        </form>`)}

      ${collapsibleSection({
        id: 'reports-history',
        title: 'Historial de reportes generados',
        sub: 'Bitácora de exportaciones realizadas.',
        metaHtml: `<span class="muted-count">${reports.length} generados</span>`,
        defaultOpen: false,
        stateCtx
      }, `<div class="table-wrap">
          <table class="figma-table">
            <thead>
              <tr><th>TIPO</th><th>RANGO DE FECHAS</th><th>FORMATO</th><th>GENERADO</th></tr>
            </thead>
            <tbody>
              ${reports.length
                ? reports.map(rep => `<tr>
                    <td><strong>${e(rep.tipo)}</strong></td>
                    <td><small>${e(rep.fechaInicio)} → ${e(rep.fechaFin)}</small></td>
                    <td>${badge(rep.formato)}</td>
                    <td><small>${e(rep.fechaGeneracion)}</small></td>
                  </tr>`).join('')
                : `<tr><td colspan="4" style="text-align:center;padding:14px;color:var(--muted)">Aún no se han generado reportes.</td></tr>`}
            </tbody>
          </table>
        </div>`)}`;
    }

    /* ==================== CU-01 & CU-14: PROPIETARIO Y CONFIGURACIÓN ==================== */
    if (key === 'settings') {
      const s = S.data.settings;
      const owner = S.data.owners?.[0] || { codigoPropietario: 1, nombres: s.owner || 'Vidman Roque', dni: '70000001', telefono: s.phone || '999000000', correo: s.email || 'vidman.roque@alkilix.com' };

      return `<div class="ws-page-head">
        <div>
          <h1>Propietario y configuración del sistema (CU-01 / CU-14)</h1>
          <p>Despliega cada bloque según lo que necesites configurar: propietario, parámetros y redes, Gmail o control de roles.</p>
        </div>
      </div>

      ${collapsibleSection({
        id: 'settings-owner',
        title: 'Datos del propietario / responsable (CU-01)',
        sub: 'Clase PROPIETARIO · Valida DNI de 8 dígitos.',
        metaHtml: `<span class="badge available">Código #${e(owner.codigoPropietario || 1)}</span>`,
        defaultOpen: true,
        stateCtx
      }, `<form data-form="save-owner" class="auth-form">
          <label class="field">
            <span>Nombres y apellidos del propietario *</span>
            <input type="text" name="nombres" value="${e(owner.nombres)}" required>
          </label>
          <div class="field-row-2">
            <label class="field">
              <span>DNI (8 dígitos) *</span>
              <input type="text" name="dni" maxlength="8" pattern="\\d{8}" value="${e(owner.dni)}" required>
            </label>
            <label class="field">
              <span>Teléfono de contacto *</span>
              <input type="tel" name="telefono" value="${e(owner.telefono)}" required>
            </label>
          </div>
          <label class="field">
            <span>Correo electrónico *</span>
            <input type="email" name="correo" value="${e(owner.correo)}" required>
          </label>
          <div>
            <button type="submit" class="button">Guardar datos del propietario (CU-01)</button>
          </div>
        </form>`)}

      ${collapsibleSection({
        id: 'settings-general',
        title: 'Parámetros generales y redes sociales (TikTok y Facebook)',
        sub: 'Información comercial mostrada en el portal público.',
        metaHtml: `<span class="muted-count">Portal y redes</span>`,
        defaultOpen: false,
        stateCtx
      }, `<form data-form="save-settings" class="auth-form">
          <div class="field-row-2">
            <label class="field"><span>Nombre comercial</span><input type="text" name="name" value="${e(s.name)}"></label>
            <label class="field"><span>Responsable</span><input type="text" name="owner" value="${e(s.owner)}"></label>
          </div>
          <div class="field-row-2">
            <label class="field"><span>Zonas activas</span><input type="text" name="address" value="${e(s.address)}"></label>
            <label class="field"><span>Correo de atención</span><input type="email" name="email" value="${e(s.email)}"></label>
          </div>
          <div class="field-row-2">
            <label class="field"><span>Link de TikTok</span><input type="url" name="tiktokUrl" value="${e(s.tiktokUrl || 'https://www.tiktok.com/')}" placeholder="https://www.tiktok.com/@alkilix"></label>
            <label class="field"><span>Link de Facebook</span><input type="url" name="facebookUrl" value="${e(s.facebookUrl || 'https://www.facebook.com/')}" placeholder="https://www.facebook.com/alkilix"></label>
          </div>
          <div>
            <button type="submit" class="button secondary">Guardar configuración y redes</button>
          </div>
        </form>`)}

      ${collapsibleSection({
        id: 'settings-gmail',
        title: 'Conexión con Google / Gmail (Envío real de correos)',
        sub: 'Conecta tu cuenta Gmail para enviar credenciales, respuestas de solicitudes y avisos desde AlkiLix.',
        metaHtml: `<span class="badge ${s.gmailConfigured ? 'available' : 'reserved'}">${s.gmailConfigured ? 'Gmail conectado' : 'Sin configurar'}</span>`,
        defaultOpen: false,
        stateCtx
      }, `<form data-form="save-gmail-config" class="auth-form">
          <div class="field-row-2">
            <label class="field">
              <span>Tu correo Gmail *</span>
              <input type="email" name="gmailUser" value="${e(s.gmailUser || '')}" placeholder="tucorreo@gmail.com" required>
            </label>
            <label class="field">
              <span>Contraseña de aplicación de Google (16 caracteres)</span>
              <input type="password" name="gmailAppPassword" placeholder="xxxx xxxx xxxx xxxx">
              <small class="field-hint">Créala en: Cuenta de Google → Seguridad → Verificación en 2 pasos → Contraseñas de aplicaciones.</small>
            </label>
          </div>
          <div class="actions">
            <button type="submit" class="button">Guardar conexión Gmail</button>
            <button type="button" class="button secondary" data-command="test-gmail">Enviar correo de prueba</button>
          </div>
        </form>`)}

      ${collapsibleSection({
        id: 'settings-roles',
        title: 'Control de accesos y roles (Superadmin · CU-14)',
        sub: 'Asigna el rol (Administrador o Cliente) y activa o desactiva cuentas.',
        metaHtml: `<span class="badge available">${(S.data.users || []).length} usuarios</span>`,
        defaultOpen: false,
        stateCtx
      }, `<div class="table-wrap">
          <table class="figma-table">
            <thead>
              <tr><th>USUARIO</th><th>CORREO DE ACCESO</th><th>ROL</th><th>ESTADO</th></tr>
            </thead>
            <tbody>
              ${(S.data.users || []).map(usr => {
                const isSuper = usr.id === 'u-vidman-admin' || usr.role === 'superadmin';
                return `<tr>
                  <td><strong>${e(usr.name)}</strong></td>
                  <td>${e(usr.email)}</td>
                  <td>
                    ${isSuper
                      ? `<span class="badge available">Superadmin</span>`
                      : `<select class="status-select-inline" data-user-role-change="${e(usr.id)}" aria-label="Rol de ${e(usr.name)}">
                          <option value="client" ${usr.role === 'client' ? 'selected' : ''}>Cliente / Inquilino</option>
                          <option value="admin" ${usr.role === 'admin' ? 'selected' : ''}>Administrador</option>
                        </select>`}
                  </td>
                  <td>
                    ${isSuper
                      ? `<span class="badge available">Activo</span>`
                      : `<select class="status-select-inline" data-user-status-change="${e(usr.id)}" aria-label="Estado de ${e(usr.name)}">
                          <option value="Activo" ${(usr.status || 'Activo') === 'Activo' ? 'selected' : ''}>Activo</option>
                          <option value="Inactivo" ${usr.status === 'Inactivo' ? 'selected' : ''}>Inactivo</option>
                        </select>`}
                  </td>
                </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>`)}`;
    }

    return '';
  }

  window.AlkilixViews = { roomCard, adminRoomRow, adminRequestRow, renderExtraView, statusClass };
})();

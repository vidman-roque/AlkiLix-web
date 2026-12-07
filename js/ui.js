/* Utilidades de interfaz y formato en Soles (S/) para AlkiLix. */
(() => {
  'use strict';
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const icon = name => `<img class="icon" src="assets/icons/${esc(name)}.svg" alt="" aria-hidden="true">`;
  const soles = value => {
    const n = Number(value || 0);
    const formatted = Number.isInteger(n) ? String(n) : n.toFixed(2);
    return `S/ ${formatted}`;
  };

  function statusClass(status) {
    const s = String(status || '').toLowerCase();
    if (s.includes('pendiente') || s.includes('en validación') || s.includes('reservada') || s.includes('revisión')) return 'reserved';
    if (s.includes('rechazado') || s.includes('deuda') || s.includes('vencido')) return 'occupied';
    if (s.includes('disponible') || s.includes('programada') || s.includes('aprobada') || s.includes('nueva') || s.includes('activo') || s.includes('vigente') || s.includes('pagado') || s.includes('validado') || s.includes('boleta') || s.includes('factura') || s.includes('comprobante')) return 'available';
    if (s.includes('mantenimiento')) return 'maintenance';
    return 'occupied';
  }

  const badge = status => `<span class="badge ${statusClass(status)}">${esc(status)}</span>`;

  const MONTHS_ES = ['', 'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
  const monthYear = iso => {
    const parts = String(iso || '').split('-');
    if (parts.length < 2) return String(iso || '—');
    const y = parts[0];
    const m = parseInt(parts[1], 10);
    return (MONTHS_ES[m] ? `${MONTHS_ES[m]} ${y}` : String(iso));
  };

  const roomImg = value => {
    const v = String(value || 'room-5').trim();
    if (!v) return 'assets/room-5.jpg';
    if (v.startsWith('data:') || v.startsWith('http') || v.startsWith('assets/')) return v;
    if (v.includes('.')) return `assets/${v}`;
    return `assets/${v}.jpg`;
  };

  window.AlkilixUI = { esc, icon, soles, euro: soles, monthYear, roomImg, statusClass, badge };
})();

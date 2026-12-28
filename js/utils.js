/**
 * Utilidades de formato, fechas, iconos SVG inline y colores por disciplina.
 * Cumple DESIGN_SYSTEM.md (cero emojis, tabular-nums, iconos SVG accesibles).
 */

export function escapeHtml(str) {
  if (str === null || str === undefined) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Devuelve la fecha local de hoy en formato AAAA-MM-DD (sin desfases UTC).
 */
export function getTodayISO() {
  const now = new Date();
  return formatDateISO(now);
}

export function formatDateISO(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function parseDateISO(iso) {
  if (!iso || typeof iso !== "string") return null;
  const match = iso.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return null;
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

export function addDaysISO(iso, days) {
  const d = parseDateISO(iso);
  if (!d) return getTodayISO();
  d.setDate(d.getDate() + days);
  return formatDateISO(d);
}

/**
 * Lunes de la semana correspondiente a la fecha ISO dada.
 */
export function getWeekStartISO(iso) {
  const d = parseDateISO(iso) || new Date();
  const day = d.getDay(); // 0=Dom, 1=Lun...
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  return formatDateISO(d);
}

export function getMonthRangeISO(iso) {
  const d = parseDateISO(iso) || new Date();
  const first = new Date(d.getFullYear(), d.getMonth(), 1);
  const last = new Date(d.getFullYear(), d.getMonth() + 1, 0);
  return { desde: formatDateISO(first), hasta: formatDateISO(last) };
}

const DAY_NAMES_SHORT = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
const DAY_LETTERS = ["D", "L", "M", "X", "J", "V", "S"];
const MONTH_NAMES_SHORT = [
  "Ene", "Feb", "Mar", "Abr", "May", "Jun",
  "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"
];
const MONTH_NAMES_LONG = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"
];

export function formatDateReadable(iso, { withYear = false } = {}) {
  const d = parseDateISO(iso);
  if (!d) return iso || "—";
  const today = getTodayISO();
  const prefix = iso === today ? "HOY · " : "";
  const base = `${DAY_NAMES_SHORT[d.getDay()]} ${d.getDate()} ${MONTH_NAMES_SHORT[d.getMonth()]}`;
  return `${prefix}${base}${withYear ? ` ${d.getFullYear()}` : ""}`;
}

export function formatMonthTitle(iso) {
  const d = parseDateISO(iso) || new Date();
  return `${MONTH_NAMES_LONG[d.getMonth()]} ${d.getFullYear()}`;
}

export function getDayLetter(iso) {
  const d = parseDateISO(iso);
  return d ? DAY_LETTERS[d.getDay()] : "";
}

export function getDayNumber(iso) {
  const d = parseDateISO(iso);
  return d ? String(d.getDate()) : "";
}

export function formatTimestamp(ts) {
  if (!ts) return "—";
  // "AAAA-MM-DD HH:MM:SS" o ISO
  const clean = String(ts).replace("T", " ").slice(0, 16);
  const [datePart, timePart] = clean.split(" ");
  const d = parseDateISO(datePart);
  if (!d) return ts;
  const dateStr = `${d.getDate()} ${MONTH_NAMES_SHORT[d.getMonth()]} ${d.getFullYear()}`;
  return timePart ? `${dateStr}, ${timePart}` : dateStr;
}

/**
 * Formatea segundos como mm:ss o hh:mm:ss (o "45 s" si es menor de 1 min y compact).
 */
export function formatSeconds(totalSeconds, { compact = false } = {}) {
  if (totalSeconds === null || totalSeconds === undefined || Number.isNaN(Number(totalSeconds))) {
    return "—";
  }
  const secs = Math.max(0, Math.round(Number(totalSeconds)));
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  const s = secs % 60;

  if (h > 0) {
    return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }
  if (compact && m === 0) {
    return `${s} s`;
  }
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

/**
 * Formatea metros como "m" o "km".
 */
export function formatDistance(meters) {
  if (meters === null || meters === undefined || Number.isNaN(Number(meters))) {
    return "—";
  }
  const m = Number(meters);
  if (m >= 1000) {
    const km = m / 1000;
    const formatted = Number.isInteger(km)
      ? String(km)
      : km.toFixed(2).replace(/\.?0+$/, "").replace(".", ",");
    return `${formatted} km`;
  }
  return `${Math.round(m)} m`;
}

/**
 * Formatea kilómetros (ej. distancia_km en registros de realización).
 */
export function formatDistanceKm(km) {
  if (km === null || km === undefined || km === "" || Number.isNaN(Number(km))) {
    return "—";
  }
  const n = Number(km);
  const formatted = Number.isInteger(n)
    ? String(n)
    : n.toFixed(3).replace(/\.?0+$/, "").replace(".", ",");
  return `${formatted} km`;
}

export function formatWeight(kg) {
  if (kg === null || kg === undefined || kg === "") return "";
  const n = Number(kg);
  if (Number.isNaN(n)) return "";
  const formatted = Number.isInteger(n)
    ? String(n)
    : n.toFixed(2).replace(/\.?0+$/, "").replace(".", ",");
  return `${formatted} kg`;
}

export function formatAuthor(creadoPor) {
  return creadoPor ? String(creadoPor) : "Usuario eliminado";
}

/**
 * Regla de historial inmutable:
 * Un entrenamiento asignado para hoy o fechas pasadas no se puede editar, borrar ni desasignar.
 */
export function isWorkoutHistoryLocked(workout) {
  if (!workout) return false;
  if (workout.es_plantilla || !workout.fecha_programada) return false;
  const hasAssignments =
    (Array.isArray(workout.grupos) && workout.grupos.length > 0) ||
    (Array.isArray(workout.usuarios) && workout.usuarios.length > 0) ||
    Boolean(workout.asignado_directamente) ||
    Boolean(workout.tiene_asignaciones);
  if (!hasAssignments) return false;
  return workout.fecha_programada <= getTodayISO();
}

/**
 * Resuelve la clave visual y color de una disciplina dinámica.
 */
export function getSportVisual(disciplineName) {
  const norm = String(disciplineName || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

  if (norm.includes("piragua") || norm.includes("kayak") || norm.includes("remo") || norm.includes("canoa")) {
    return { key: "kayak", icon: ICONS.kayak };
  }
  if (norm.includes("natac") || norm.includes("swim") || norm.includes("piscina") || norm.includes("agua")) {
    return { key: "swim", icon: ICONS.swim };
  }
  if (norm.includes("gimnas") || norm.includes("fuerza") || norm.includes("gym") || norm.includes("pesas") || norm.includes("cross")) {
    return { key: "gym", icon: ICONS.gym };
  }
  if (norm.includes("carrer") || norm.includes("run") || norm.includes("atlet") || norm.includes("trail") || norm.includes("correr")) {
    return { key: "run", icon: ICONS.run };
  }
  if (norm.includes("bici") || norm.includes("cicli") || norm.includes("bike") || norm.includes("mtb") || norm.includes("rodillo")) {
    return { key: "bike", icon: ICONS.bike };
  }
  return { key: "default", icon: ICONS.activity };
}

/**
 * Formatea una serie del bloque para lectura clara en detalle.
 */
export function formatSerieWork(serie) {
  const tipo = serie.tipo_trabajo;
  const val = serie.valor_trabajo;
  if (tipo === "TIEMPO") return formatSeconds(val, { compact: true });
  if (tipo === "DISTANCIA") return formatDistance(val);
  if (tipo === "REPETICIONES") return `${val} reps`;
  return String(val ?? "—");
}

export function formatSerieRest(serie) {
  const tipo = serie.tipo_descanso;
  const val = serie.valor_descanso;
  if (!tipo || tipo === "NINGUNO") return "Sin descanso";
  if (tipo === "TIEMPO") return `Desc. ${formatSeconds(val, { compact: true })}`;
  if (tipo === "DISTANCIA") return `Desc. ${formatDistance(val)}`;
  return "—";
}

/**
 * Resume métricas agregadas de los bloques de un entrenamiento (total series, tiempo/distancia estimados).
 */
export function summarizeBlocks(bloques) {
  const list = Array.isArray(bloques) ? bloques : [];
  let totalSeries = 0;
  let totalTimeSec = 0;
  let totalDistM = 0;
  let totalReps = 0;

  for (const b of list) {
    const vueltas = Number(b.vueltas) || 1;
    const series = Array.isArray(b.series) ? b.series : [];
    for (const s of series) {
      const cant = Number(s.cantidad_series ?? s.cantidad) || 1;
      const mult = vueltas * cant;
      totalSeries += mult;
      const val = Number(s.valor_trabajo) || 0;
      if (s.tipo_trabajo === "TIEMPO") totalTimeSec += mult * val;
      if (s.tipo_trabajo === "DISTANCIA") totalDistM += mult * val;
      if (s.tipo_trabajo === "REPETICIONES") totalReps += mult * val;
      const restVal = Number(s.valor_descanso) || 0;
      if (s.tipo_descanso === "TIEMPO") totalTimeSec += mult * restVal;
      if (s.tipo_descanso === "DISTANCIA") totalDistM += mult * restVal;
    }
  }

  return {
    blocksCount: list.length,
    totalSeries,
    totalTimeSec,
    totalDistM,
    totalReps
  };
}

/* ==========================================================================
   Iconos SVG inline (sin emojis, stroke 2, viewBox 24x24)
   ========================================================================== */
export const ICONS = {
  // Deportes
  kayak: '<svg class="icon icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 17c2-1 4-1 6 0s4 1 6 0 4-1 6 0"/><path d="M4 13h16l-2 3H6l-2-3Z"/><path d="M9 5l6 10"/><path d="M7.5 4.5l3 1"/></svg>',
  gym: '<svg class="icon icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6.5 6.5v11"/><path d="M17.5 6.5v11"/><path d="M3 9v6"/><path d="M21 9v6"/><path d="M6.5 12h11"/></svg>',
  run: '<svg class="icon icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="14" cy="4" r="2"/><path d="M10 9l4 1 2 4"/><path d="M7 13l3-4 2 4-3 5"/><path d="M13 14l4 2 2 4"/></svg>',
  bike: '<svg class="icon icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="6" cy="17" r="3"/><circle cx="18" cy="17" r="3"/><path d="M6 17l4-8h4l4 8"/><path d="M10 9l2 8"/><path d="M13 6h3"/></svg>',
  swim: '<svg class="icon icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="16" cy="6" r="2"/><path d="M4 15c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 4 0"/><path d="M4 19c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 4 0"/><path d="M6 12l4-3 3 2 3-1"/></svg>',
  activity: '<svg class="icon icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="22 12 18 12 15 20 9 4 6 12 2 12"/></svg>',

  // Navegación
  calendar: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
  clipboard: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1"/></svg>',
  layers: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>',
  users: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
  handshake: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><polyline points="16 11 18 13 22 9"/></svg>',
  inbox: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg>',
  user: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
  shield: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
  logout: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>',
  menu: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>',
  close: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',

  // Acciones y estados
  chevronLeft: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"/></svg>',
  chevronRight: '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg>',
  chevronUp: '<svg class="icon icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="18 15 12 9 6 15"/></svg>',
  chevronDown: '<svg class="icon icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>',
  plus: '<svg class="icon icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>',
  edit: '<svg class="icon icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>',
  trash: '<svg class="icon icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>',
  check: '<svg class="icon icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>',
  xCircle: '<svg class="icon icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>',
  clock: '<svg class="icon icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 14"/></svg>',
  distance: '<svg class="icon icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="6" cy="18" r="2"/><circle cx="18" cy="6" r="2"/><path d="M6 16V9a3 3 0 0 1 3-3h7"/></svg>',
  note: '<svg class="icon icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
  lock: '<svg class="icon icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>',
  send: '<svg class="icon icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>',
  barChart: '<svg class="icon icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>',
  alert: '<svg class="icon icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
  rest: '<svg class="icon icon-lg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>',
  arrowLeft: '<svg class="icon icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>',
  copy: '<svg class="icon icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
  settings: '<svg class="icon icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>'
};

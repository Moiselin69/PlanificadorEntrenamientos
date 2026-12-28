/**
 * Vista 3: Calendario e historial del deportista (/calendario)
 * - Modos: Semana (con tira semanal OLED L-D), Mes y Rango personalizado (desde - hasta).
 * - Estados visuales: Pendiente, Sin registrar, Completado (kilómetros + esfuerzo), No completado.
 * - Cada sesión sin registrar (hoy o pasada) se puede marcar como completada desde su tarjeta.
 */

import { api } from "../api.js";
import { state } from "../state.js";
import {
  escapeHtml,
  getTodayISO,
  addDaysISO,
  getWeekStartISO,
  getMonthRangeISO,
  formatDateReadable,
  formatMonthTitle,
  getDayLetter,
  getDayNumber,
  formatDistanceKm,
  getSportVisual,
  ICONS
} from "../utils.js";
import {
  renderSportBadge,
  renderStatusPill,
  renderLoading,
  renderErrorState,
  renderEmptyState
} from "../ui.js";
import { openRegisterModal } from "./workout-detail.js";

const calState = {
  mode: "week", // "week" | "month" | "range"
  anchorDate: getTodayISO(),
  selectedDay: null, // null = mostrar todos los días del periodo
  rangeDesde: getWeekStartISO(getTodayISO()),
  rangeHasta: addDaysISO(getWeekStartISO(getTodayISO()), 6)
};

function getActiveRange() {
  if (calState.mode === "week") {
    const start = getWeekStartISO(calState.anchorDate);
    return { desde: start, hasta: addDaysISO(start, 6) };
  }
  if (calState.mode === "month") {
    return getMonthRangeISO(calState.anchorDate);
  }
  return { desde: calState.rangeDesde, hasta: calState.rangeHasta };
}

function getWorkoutStatus(item, today) {
  if (item.completado === true) {
    return { type: "done", label: "Completado", dot: "done", icon: ICONS.check };
  }
  if (item.completado === false) {
    return { type: "not-done", label: "No completado", dot: "not-done", icon: ICONS.xCircle };
  }
  if (item.fecha_programada < today) {
    return { type: "unrecorded", label: "Sin registrar", dot: "unrecorded", icon: ICONS.alert };
  }
  return { type: "pending", label: "Pendiente", dot: "pending", icon: ICONS.clock };
}

function renderWorkoutCard(item, today) {
  const status = getWorkoutStatus(item, today);
  const vis = getSportVisual(item.disciplina);
  const title = item.titulo || `Entrenamiento de ${item.disciplina}`;
  const canRegister = item.completado == null && item.fecha_programada <= today;

  let regMetrics = "";
  if (item.completado === true) {
    const parts = [];
    if (item.distancia_km != null) {
      parts.push(`<span class="chip chip--accent tabular">${ICONS.distance} ${escapeHtml(formatDistanceKm(item.distancia_km))}</span>`);
    }
    if (item.esfuerzo != null) {
      parts.push(`<span class="chip chip--accent tabular">${ICONS.activity} RPE ${escapeHtml(item.esfuerzo)}/10</span>`);
    }
    if (parts.length) {
      regMetrics = `<div class="row">${parts.join("")}</div>`;
    }
  }

  return `
    <article class="card card--interactive card-accent-left workout-card" data-sport="${vis.key}">
      <div class="row-between">
        ${renderSportBadge(item.disciplina)}
        ${renderStatusPill(status.type, status.label, status.icon)}
      </div>
      <div>
        <h3 class="workout-card-title">
          <a href="/entrenamientos/${encodeURIComponent(item.id)}" data-link class="workout-card-link">${escapeHtml(title)}</a>
        </h3>
        ${item.notas ? `<p class="text-secondary text-sm" style="margin-top:4px;">${escapeHtml(item.notas.length > 140 ? `${item.notas.slice(0, 140)}…` : item.notas)}</p>` : ""}
      </div>
      ${regMetrics}
      ${
        canRegister
          ? `<button type="button" class="btn btn--primary workout-card-action" data-register-workout="${escapeHtml(item.id)}" aria-label="Marcar como completado: ${escapeHtml(title)}">${ICONS.check} Marcar como completado</button>`
          : ""
      }
    </article>
  `;
}

export async function renderCalendarView(container, ctx) {
  const today = getTodayISO();

  async function loadAndRender() {
    const { desde, hasta } = getActiveRange();

    container.innerHTML = `
      <div class="page-container">
        <header class="page-header">
          <div class="page-header-top">
            <div>
              <span class="page-kicker">Vista del deportista</span>
              <h1 class="page-title">Calendario e historial</h1>
            </div>
            <div class="page-actions">
              <a href="/entrenamientos/nuevo" data-link class="btn btn--primary">
                ${ICONS.plus} Nuevo entrenamiento
              </a>
            </div>
          </div>
        </header>

        <section class="card calendar-toolbar" aria-label="Selector de fechas">
          <div class="row-between">
            <div class="row" role="tablist" aria-label="Tipo de vista">
              <button type="button" class="tab-btn ${calState.mode === "week" ? "is-active" : ""}" data-cal-mode="week">Semana</button>
              <button type="button" class="tab-btn ${calState.mode === "month" ? "is-active" : ""}" data-cal-mode="month">Mes</button>
              <button type="button" class="tab-btn ${calState.mode === "range" ? "is-active" : ""}" data-cal-mode="range">Rango</button>
            </div>
            <button type="button" class="btn btn--secondary btn--sm" id="btn-cal-today">Hoy</button>
          </div>

          ${
            calState.mode !== "range"
              ? `
                <nav class="date-nav" aria-label="Navegar periodo">
                  <button type="button" class="btn-icon" id="btn-cal-prev" aria-label="Periodo anterior">
                    ${ICONS.chevronLeft}
                  </button>
                  <div class="date-current">
                    <span class="date-title">${
                      calState.mode === "week"
                        ? `${formatDateReadable(desde)} — ${formatDateReadable(hasta)}`
                        : formatMonthTitle(calState.anchorDate)
                    }</span>
                  </div>
                  <button type="button" class="btn-icon" id="btn-cal-next" aria-label="Periodo siguiente">
                    ${ICONS.chevronRight}
                  </button>
                </nav>
              `
              : `
                <form id="cal-range-form" class="form-row">
                  <div class="form-group">
                    <label class="form-label" for="cal-desde">Desde</label>
                    <input id="cal-desde" name="desde" type="date" class="input" value="${escapeHtml(desde)}" required>
                  </div>
                  <div class="form-group">
                    <label class="form-label" for="cal-hasta">Hasta</label>
                    <input id="cal-hasta" name="hasta" type="date" class="input" value="${escapeHtml(hasta)}" required>
                  </div>
                  <div class="row" style="grid-column: 1 / -1;">
                    <button type="submit" class="btn btn--primary btn--sm">Aplicar rango</button>
                  </div>
                </form>
              `
          }

          <div id="cal-week-strip-slot"></div>
        </section>

        <section id="cal-results" class="stack">${renderLoading("Cargando entrenamientos asignados…")}</section>
      </div>
    `;

    // Listeners de barra de herramientas
    container.querySelectorAll("[data-cal-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        calState.mode = btn.dataset.calMode;
        calState.selectedDay = null;
        if (calState.mode === "range") {
          const r = getActiveRange();
          calState.rangeDesde = r.desde;
          calState.rangeHasta = r.hasta;
        }
        loadAndRender();
      });
    });

    container.querySelector("#btn-cal-today")?.addEventListener("click", () => {
      calState.anchorDate = getTodayISO();
      calState.selectedDay = null;
      if (calState.mode === "range") {
        const start = getWeekStartISO(calState.anchorDate);
        calState.rangeDesde = start;
        calState.rangeHasta = addDaysISO(start, 6);
      }
      loadAndRender();
    });

    container.querySelector("#btn-cal-prev")?.addEventListener("click", () => {
      calState.selectedDay = null;
      if (calState.mode === "week") {
        calState.anchorDate = addDaysISO(calState.anchorDate, -7);
      } else {
        const d = new Date(`${calState.anchorDate}T00:00:00`);
        d.setMonth(d.getMonth() - 1);
        d.setDate(1);
        calState.anchorDate = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`;
      }
      loadAndRender();
    });

    container.querySelector("#btn-cal-next")?.addEventListener("click", () => {
      calState.selectedDay = null;
      if (calState.mode === "week") {
        calState.anchorDate = addDaysISO(calState.anchorDate, 7);
      } else {
        const d = new Date(`${calState.anchorDate}T00:00:00`);
        d.setMonth(d.getMonth() + 1);
        d.setDate(1);
        calState.anchorDate = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`;
      }
      loadAndRender();
    });

    container.querySelector("#cal-range-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const d = e.target.desde.value;
      const h = e.target.hasta.value;
      if (!d || !h) return;
      calState.rangeDesde = d;
      calState.rangeHasta = h < d ? d : h;
      calState.selectedDay = null;
      loadAndRender();
    });

    // Petición a GET /calendario?desde=...&hasta=...
    const resultsEl = container.querySelector("#cal-results");
    const stripSlot = container.querySelector("#cal-week-strip-slot");

    try {
      const [itemsRes, discRes] = await Promise.all([
        api.calendario(desde, hasta),
        Array.isArray(state.disciplines)
          ? Promise.resolve(state.disciplines)
          : api.listarDisciplinas().catch(() => null)
      ]);
      if (Array.isArray(discRes)) {
        state.disciplines = discRes;
      }
      const items = itemsRes || [];
      const byDay = new Map();
      for (const item of items) {
        const key = item.fecha_programada || "sin-fecha";
        if (!byDay.has(key)) byDay.set(key, []);
        byDay.get(key).push(item);
      }

      // En modo semana, dibujar la tira semanal compacta (L - D)
      if (calState.mode === "week" && stripSlot) {
        const days = Array.from({ length: 7 }, (_, i) => addDaysISO(desde, i));
        stripSlot.innerHTML = `
          <div class="week-strip" role="group" aria-label="Días de la semana">
            ${days
              .map((iso) => {
                const dayItems = byDay.get(iso) || [];
                const dots = dayItems
                  .slice(0, 3)
                  .map((w) => `<span class="day-dot day-dot--${getWorkoutStatus(w, today).dot}"></span>`)
                  .join("");
                const isSelected = calState.selectedDay === iso;
                const isToday = iso === today;
                return `
                  <button
                    type="button"
                    class="day-pill ${isToday ? "is-today" : ""} ${isSelected ? "is-selected" : ""}"
                    data-pick-day="${iso}"
                    aria-pressed="${isSelected}"
                    aria-label="${formatDateReadable(iso)} (${dayItems.length} sesiones)"
                  >
                    <span class="day-pill-abbr">${getDayLetter(iso)}</span>
                    <span class="day-pill-num">${getDayNumber(iso)}</span>
                    <span class="day-pill-dots">${dots}</span>
                  </button>
                `;
              })
              .join("")}
          </div>
          ${
            calState.selectedDay
              ? `<div class="row-between" style="margin-top:8px;">
                   <span class="text-sm text-secondary">Mostrando solo: <strong>${formatDateReadable(calState.selectedDay)}</strong></span>
                   <button type="button" class="btn btn--ghost btn--sm" id="btn-show-all-week">Ver toda la semana</button>
                 </div>`
              : ""
          }
        `;

        stripSlot.querySelectorAll("[data-pick-day]").forEach((btn) => {
          btn.addEventListener("click", () => {
            const iso = btn.dataset.pickDay;
            calState.selectedDay = calState.selectedDay === iso ? null : iso;
            renderResultsList(items, byDay, resultsEl, today);
            // Re-sync selected styling
            stripSlot.querySelectorAll("[data-pick-day]").forEach((b) => {
              const active = b.dataset.pickDay === calState.selectedDay;
              b.classList.toggle("is-selected", active);
              b.setAttribute("aria-pressed", String(active));
            });
            const clearBtn = stripSlot.querySelector("#btn-show-all-week");
            if (calState.selectedDay && !clearBtn) {
              loadAndRender();
            } else if (!calState.selectedDay && clearBtn) {
              loadAndRender();
            }
          });
        });

        stripSlot.querySelector("#btn-show-all-week")?.addEventListener("click", () => {
          calState.selectedDay = null;
          loadAndRender();
        });
      }

      renderResultsList(items, byDay, resultsEl, today);
    } catch (err) {
      resultsEl.innerHTML = renderErrorState(err);
      resultsEl.querySelector("[data-retry-view]")?.addEventListener("click", loadAndRender);
    }
  }

  function renderResultsList(items, byDay, resultsEl, todayStr) {
    const filteredDates = calState.selectedDay
      ? [calState.selectedDay]
      : Array.from(byDay.keys()).sort();

    if (calState.selectedDay && !(byDay.get(calState.selectedDay)?.length)) {
      resultsEl.innerHTML = renderEmptyState({
        icon: ICONS.rest,
        title: `Sin sesiones para ${formatDateReadable(calState.selectedDay)}`,
        description: "No tienes entrenamientos asignados este día. ¡Aprovecha para recuperar o planifica una sesión propia!",
        actionHtml: `<a href="/entrenamientos/nuevo" data-link class="btn btn--secondary">Crear entrenamiento propio</a>`
      });
      return;
    }

    if (items.length === 0) {
      resultsEl.innerHTML = renderEmptyState({
        icon: ICONS.rest,
        title: "No hay entrenamientos en este periodo",
        description: "Cambia de semana o rango, únete a un grupo o crea y asígnate tu propia sesión.",
        actionHtml: `
          <a href="/entrenamientos/nuevo" data-link class="btn btn--primary">Nuevo entrenamiento</a>
          <a href="/grupos" data-link class="btn btn--secondary">Explorar grupos</a>
        `
      });
      return;
    }

    const total = items.length;
    const completed = items.filter((i) => i.completado === true).length;
    const unrecorded = items.filter((i) => i.completado === null && i.fecha_programada < todayStr).length;

    const summaryHtml = `
      <div class="grid-3 summary-metrics">
        <div class="metric-box">
          <span class="metric-label">${ICONS.calendar} Sesiones</span>
          <span class="metric-value">${total}</span>
        </div>
        <div class="metric-box">
          <span class="metric-label">${ICONS.check} Completadas</span>
          <span class="metric-value text-accent">${completed}</span>
        </div>
        <div class="metric-box">
          <span class="metric-label">${ICONS.alert} Sin registrar</span>
          <span class="metric-value" style="color:${unrecorded > 0 ? "var(--color-warning)" : "var(--text-primary)"}">${unrecorded}</span>
        </div>
      </div>
    `;

    const groupsHtml = filteredDates
      .map((dateIso) => {
        const dayWorkouts = byDay.get(dateIso) || [];
        const isToday = dateIso === todayStr;
        return `
          <div class="day-group">
            <div class="day-group-header">
              <h2 class="day-group-title ${isToday ? "day-group-title--today" : ""}">
                ${escapeHtml(formatDateReadable(dateIso, { withYear: true }))}
              </h2>
              <span class="text-sm text-muted tabular">${dayWorkouts.length} ${dayWorkouts.length === 1 ? "sesión" : "sesiones"}</span>
            </div>
            <div class="stack-md">
              ${dayWorkouts.map((w) => renderWorkoutCard(w, todayStr)).join("")}
            </div>
          </div>
        `;
      })
      .join("");

    resultsEl.innerHTML = summaryHtml + groupsHtml;

    resultsEl.querySelectorAll("[data-register-workout]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const workout = items.find((i) => String(i.id) === btn.dataset.registerWorkout);
        if (workout) openRegisterModal(workout, loadAndRender);
      });
    });
  }

  await loadAndRender();
}

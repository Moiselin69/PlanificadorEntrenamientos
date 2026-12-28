/**
 * Vistas 4 y 5:
 * - Detalle de entrenamiento / plantilla (/entrenamientos/:id)
 * - Modal de registro de entrenamiento realizado (POST /entrenamientos/:id/registro)
 */

import { api } from "../api.js";
import { state } from "../state.js";
import {
  escapeHtml,
  getTodayISO,
  formatDateReadable,
  formatSeconds,
  formatDistance,
  formatWeight,
  formatAuthor,
  formatSerieWork,
  formatSerieRest,
  summarizeBlocks,
  isWorkoutHistoryLocked,
  getSportVisual,
  ICONS
} from "../utils.js";
import {
  renderSportBadge,
  renderStatusPill,
  renderLoading,
  renderErrorState,
  renderInlineAlert,
  openModal,
  confirmDialog,
  showToast
} from "../ui.js";
import { openUseTemplateModal } from "./templates.js";

function renderBlocksReadable(bloques) {
  const list = Array.isArray(bloques) ? bloques : [];
  if (list.length === 0) {
    return `<p class="text-muted">Este entrenamiento no contiene bloques registrados.</p>`;
  }

  return list
    .map((bloque, idx) => {
      const nombre = bloque.bloque_nombre || bloque.nombre || `Bloque ${idx + 1}`;
      const vueltas = Number(bloque.vueltas) || 1;
      const series = Array.isArray(bloque.series) ? bloque.series : [];

      const seriesHtml = series
        .map((s) => {
          const cant = Number(s.cantidad_series ?? s.cantidad) || 1;
          const workText = formatSerieWork(s);
          const restText = formatSerieRest(s);
          const pesoText = s.peso_kg != null ? formatWeight(s.peso_kg) : "";
          const notes = s.serie_notas || s.notas || "";
          const exerciseTitle = s.ejercicio ? escapeHtml(s.ejercicio) : "Serie de trabajo";

          return `
            <div class="serie-row">
              <div class="serie-main">
                <span class="serie-title">${exerciseTitle}</span>
                <span class="serie-prescription">${cant > 1 ? `${cant} × ` : ""}${escapeHtml(workText)}${pesoText ? ` · ${escapeHtml(pesoText)}` : ""}</span>
              </div>
              <div class="serie-sub">
                <span>${escapeHtml(restText)}</span>
              </div>
              ${notes ? `<div class="serie-notes">${escapeHtml(notes)}</div>` : ""}
            </div>
          `;
        })
        .join("");

      return `
        <article class="block-card">
          <div class="block-card-header">
            <h3 class="block-card-title">${idx + 1}. ${escapeHtml(nombre)}</h3>
            <span class="chip tabular">${vueltas} ${vueltas === 1 ? "vuelta" : "vueltas"} · ${series.length} ${series.length === 1 ? "serie" : "series"}</span>
          </div>
          <div class="block-card-body">
            ${seriesHtml || '<p class="text-sm text-muted">Sin series en este bloque.</p>'}
          </div>
        </article>
      `;
    })
    .join("");
}

/**
 * Vista 5: Modal de registro de entrenamiento realizado.
 * Reglas de guia-frontend.md:
 * - Toggle obligatorio completado: true / false.
 * - Si true: fecha_realizacion (default programada, max hoy), duracion_segundos (hh:mm:ss), esfuerzo (1-10 RPE), comentario (max 500).
 * - Si false: ocultar/limpiar fecha, duración y esfuerzo; dejar SOLO comentario.
 * - Confirmación explícita obligatoria antes de enviar POST /entrenamientos/:id/registro.
 */
export function openRegisterModal(workout, onSuccess) {
  const today = getTodayISO();
  const defaultDate = workout.fecha_programada && workout.fecha_programada <= today
    ? workout.fecha_programada
    : today;

  let completado = true;
  let selectedRpe = null;
  let awaitingConfirm = false;

  const bodyHtml = `
    <div id="reg-modal-alert"></div>

    <form id="register-workout-form" class="stack-md" novalidate>
      <div class="form-group">
        <span class="form-label">¿Lo completaste? <span class="form-label-req">*</span></span>
        <div class="choice-grid">
          <button type="button" class="choice-btn is-active-yes" data-choice-comp="true" aria-pressed="true">
            ${ICONS.check} Sí, completado
          </button>
          <button type="button" class="choice-btn" data-choice-comp="false" aria-pressed="false">
            ${ICONS.xCircle} No completado
          </button>
        </div>
      </div>

      <div id="reg-completed-fields" class="stack-md">
        <div class="form-group">
          <label class="form-label" for="reg-fecha">Fecha de realización (opcional)</label>
          <input
            id="reg-fecha"
            name="fecha_realizacion"
            type="date"
            class="input"
            value="${escapeHtml(defaultDate)}"
            max="${escapeHtml(today)}"
          >
          <span class="form-hint">Máximo hoy (${escapeHtml(today)}).</span>
        </div>

        <div class="form-group">
          <span class="form-label">Duración total (opcional)</span>
          <div class="duration-inputs">
            <div>
              <label class="form-hint" for="reg-dur-h">Horas</label>
              <input id="reg-dur-h" type="number" min="0" max="99" step="1" class="input tabular" placeholder="0">
            </div>
            <div>
              <label class="form-hint" for="reg-dur-m">Minutos</label>
              <input id="reg-dur-m" type="number" min="0" max="59" step="1" class="input tabular" placeholder="45">
            </div>
            <div>
              <label class="form-hint" for="reg-dur-s">Segundos</label>
              <input id="reg-dur-s" type="number" min="0" max="59" step="1" class="input tabular" placeholder="0">
            </div>
          </div>
        </div>

        <div class="form-group">
          <div class="row-between">
            <span class="form-label">Esfuerzo percibido RPE 1–10 (opcional)</span>
            <span id="reg-rpe-label" class="text-sm text-muted">Sin seleccionar</span>
          </div>
          <div class="rpe-grid" role="group" aria-label="Escala de esfuerzo 1 a 10">
            ${Array.from({ length: 10 }, (_, i) => {
              const n = i + 1;
              return `<button type="button" class="rpe-btn" data-rpe="${n}" aria-pressed="false">${n}</button>`;
            }).join("")}
          </div>
        </div>
      </div>

      <div class="form-group">
        <div class="row-between">
          <label class="form-label" for="reg-comentario">Comentario (opcional)</label>
          <span id="reg-char-count" class="form-hint tabular">0 / 500</span>
        </div>
        <textarea
          id="reg-comentario"
          name="comentario"
          class="textarea"
          maxlength="500"
          placeholder="Sensaciones, molestias, condiciones meteorológicas o motivo si no se completó…"
        ></textarea>
      </div>

      <div id="reg-confirm-box" class="alert alert--warning" hidden>
        <span class="alert-icon">${ICONS.alert}</span>
        <div class="stack-sm">
          <strong>Confirmación obligatoria</strong>
          <p class="text-sm">El registro de realización se guarda <strong>una sola vez</strong> y no podrá editarse ni eliminarse después. Revisa los datos antes de confirmar.</p>
          <label class="row text-sm" style="cursor:pointer;">
            <input type="checkbox" id="reg-confirm-check" style="width:20px;height:20px;accent-color:var(--color-primary);">
            <span>Entiendo que el registro es definitivo y deseo guardarlo</span>
          </label>
        </div>
      </div>
    </form>
  `;

  const footerHtml = `
    <button type="button" class="btn btn--secondary" data-reg-cancel>Cancelar</button>
    <button type="button" class="btn btn--primary" id="btn-reg-next">Revisar y guardar</button>
    <button type="button" class="btn btn--accent" id="btn-reg-confirm" hidden disabled>Confirmar registro definitivo</button>
  `;

  openModal({
    title: "Registrar realización",
    size: "md",
    bodyHtml,
    footerHtml,
    onMount(dialog, close) {
      const completedFields = dialog.querySelector("#reg-completed-fields");
      const alertBox = dialog.querySelector("#reg-modal-alert");
      const commentEl = dialog.querySelector("#reg-comentario");
      const charCount = dialog.querySelector("#reg-char-count");
      const rpeLabel = dialog.querySelector("#reg-rpe-label");
      const confirmBox = dialog.querySelector("#reg-confirm-box");
      const confirmCheck = dialog.querySelector("#reg-confirm-check");
      const btnNext = dialog.querySelector("#btn-reg-next");
      const btnConfirm = dialog.querySelector("#btn-reg-confirm");

      const resetConfirmStep = () => {
        awaitingConfirm = false;
        confirmBox.hidden = true;
        confirmCheck.checked = false;
        btnNext.hidden = false;
        btnConfirm.hidden = true;
        btnConfirm.disabled = true;
      };

      // Toggle completado true / false
      dialog.querySelectorAll("[data-choice-comp]").forEach((btn) => {
        btn.addEventListener("click", () => {
          completado = btn.dataset.choiceComp === "true";
          dialog.querySelectorAll("[data-choice-comp]").forEach((b) => {
            const isYes = b.dataset.choiceComp === "true";
            const active = isYes === completado;
            b.classList.toggle("is-active-yes", active && isYes);
            b.classList.toggle("is-active-no", active && !isYes);
            b.setAttribute("aria-pressed", String(active));
          });

          if (completado) {
            completedFields.hidden = false;
          } else {
            // Limpiar y ocultar fecha, duración y esfuerzo
            completedFields.hidden = true;
            dialog.querySelector("#reg-fecha").value = "";
            dialog.querySelector("#reg-dur-h").value = "";
            dialog.querySelector("#reg-dur-m").value = "";
            dialog.querySelector("#reg-dur-s").value = "";
            selectedRpe = null;
            rpeLabel.textContent = "Sin seleccionar";
            dialog.querySelectorAll("[data-rpe]").forEach((rb) => {
              rb.classList.remove("is-selected");
              rb.setAttribute("aria-pressed", "false");
            });
          }
          resetConfirmStep();
        });
      });

      // Selector RPE 1-10
      dialog.querySelectorAll("[data-rpe]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const val = Number(btn.dataset.rpe);
          selectedRpe = selectedRpe === val ? null : val;
          rpeLabel.textContent = selectedRpe ? `Esfuerzo ${selectedRpe} / 10` : "Sin seleccionar";
          dialog.querySelectorAll("[data-rpe]").forEach((rb) => {
            const active = Number(rb.dataset.rpe) === selectedRpe;
            rb.classList.toggle("is-selected", active);
            rb.setAttribute("aria-pressed", String(active));
          });
          resetConfirmStep();
        });
      });

      commentEl.addEventListener("input", () => {
        charCount.textContent = `${commentEl.value.length} / 500`;
      });

      confirmCheck.addEventListener("change", () => {
        btnConfirm.disabled = !confirmCheck.checked;
      });

      dialog.querySelector("[data-reg-cancel]").addEventListener("click", close);

      function buildPayloadOrError() {
        const comentario = commentEl.value.trim();
        if (comentario.length > 500) {
          return { error: "El comentario no puede superar los 500 caracteres." };
        }

        if (!completado) {
          const payload = { completado: false };
          if (comentario) payload.comentario = comentario;
          return { payload };
        }

        const fechaVal = dialog.querySelector("#reg-fecha").value;
        if (fechaVal && fechaVal > today) {
          return { error: "La fecha de realización no puede ser futura." };
        }

        const hRaw = dialog.querySelector("#reg-dur-h").value;
        const mRaw = dialog.querySelector("#reg-dur-m").value;
        const sRaw = dialog.querySelector("#reg-dur-s").value;
        let duracionSegundos = null;
        if (hRaw !== "" || mRaw !== "" || sRaw !== "") {
          const h = Math.max(0, parseInt(hRaw || "0", 10) || 0);
          const m = Math.max(0, parseInt(mRaw || "0", 10) || 0);
          const s = Math.max(0, parseInt(sRaw || "0", 10) || 0);
          const total = h * 3600 + m * 60 + s;
          if (total <= 0) {
            return { error: "Si indicas duración, debe ser mayor a 0 segundos." };
          }
          duracionSegundos = total;
        }

        const payload = { completado: true };
        if (fechaVal) payload.fecha_realizacion = fechaVal;
        if (duracionSegundos !== null) payload.duracion_segundos = duracionSegundos;
        if (selectedRpe !== null) payload.esfuerzo = selectedRpe;
        if (comentario) payload.comentario = comentario;
        return { payload };
      }

      btnNext.addEventListener("click", () => {
        alertBox.innerHTML = "";
        const { error } = buildPayloadOrError();
        if (error) {
          alertBox.innerHTML = renderInlineAlert(error, "warning");
          return;
        }
        awaitingConfirm = true;
        confirmBox.hidden = false;
        btnNext.hidden = true;
        btnConfirm.hidden = false;
        btnConfirm.disabled = !confirmCheck.checked;
        confirmBox.scrollIntoView({ block: "nearest" });
      });

      btnConfirm.addEventListener("click", async () => {
        if (!awaitingConfirm || !confirmCheck.checked) return;
        alertBox.innerHTML = "";
        const { payload, error } = buildPayloadOrError();
        if (error) {
          alertBox.innerHTML = renderInlineAlert(error, "warning");
          return;
        }

        btnConfirm.disabled = true;
        const orig = btnConfirm.textContent;
        btnConfirm.textContent = "Guardando…";

        try {
          await api.registrarRealizacion(workout.id, payload);
          close();
          showToast("Realización registrada correctamente.", "success");
          if (onSuccess) onSuccess();
        } catch (err) {
          btnConfirm.disabled = false;
          btnConfirm.textContent = orig;
          alertBox.innerHTML = renderInlineAlert(err.message, "danger");
        }
      });
    }
  });
}

export async function renderWorkoutDetailView(container, ctx, params) {
  const id = params.id;
  const today = getTodayISO();

  async function load() {
    container.innerHTML = `<div class="page-container">${renderLoading("Cargando detalle del entrenamiento…")}</div>`;

    try {
      const detail = await api.detalleEntrenamiento(id);
      const isTemplate = Boolean(detail.es_plantilla || !detail.fecha_programada);
      const isCreator = Boolean(
        detail.creado_por && state.user && detail.creado_por === state.user.nombre_usuario
      );

      // Consultar contexto de asignación del deportista (calendario) y del creador (entrenamientos)
      // para habilitar exactamente las acciones permitidas según guia-frontend.md.
      let calendarEntry = null;
      let createdEntry = null;

      if (!isTemplate && detail.fecha_programada) {
        const [calRes, createdRes] = await Promise.allSettled([
          api.calendario(detail.fecha_programada, detail.fecha_programada),
          isCreator ? api.listarEntrenamientos(detail.fecha_programada, detail.fecha_programada) : Promise.resolve([])
        ]);

        if (calRes.status === "fulfilled" && Array.isArray(calRes.value)) {
          calendarEntry = calRes.value.find((w) => String(w.id) === String(detail.id)) || null;
        }
        if (createdRes.status === "fulfilled" && Array.isArray(createdRes.value)) {
          createdEntry = createdRes.value.find((w) => String(w.id) === String(detail.id)) || null;
        }
      }

      const assignedToMe = Boolean(calendarEntry || detail.asignado_a_mi);
      const regStatus = calendarEntry
        ? calendarEntry.completado
        : detail.completado !== undefined
          ? detail.completado
          : null;

      const canRegister = Boolean(
        !isTemplate &&
        assignedToMe &&
        detail.fecha_programada &&
        detail.fecha_programada <= today &&
        regStatus === null
      );

      const mergedForLock = {
        ...detail,
        grupos: createdEntry?.grupos || detail.grupos || [],
        usuarios: createdEntry?.usuarios || detail.usuarios || [],
        asignado_directamente: calendarEntry?.asignado_directamente
      };
      const isLocked = isWorkoutHistoryLocked(mergedForLock);

      const vis = getSportVisual(detail.disciplina);
      const summary = summarizeBlocks(detail.bloques);
      const title = detail.titulo || `${isTemplate ? "Plantilla" : "Entrenamiento"} de ${detail.disciplina}`;

      let thirdMetricLabel = "Series";
      let thirdMetricValue = String(summary.totalSeries);
      if (summary.totalDistM > 0) {
        thirdMetricLabel = "Distancia est.";
        thirdMetricValue = formatDistance(summary.totalDistM);
      } else if (summary.totalTimeSec > 0) {
        thirdMetricLabel = "Tiempo est.";
        thirdMetricValue = formatSeconds(summary.totalTimeSec);
      } else if (summary.totalReps > 0) {
        thirdMetricLabel = "Reps totales";
        thirdMetricValue = String(summary.totalReps);
      }

      // Tarjeta de registro propio si ya lo registró
      let myRegistrationCard = "";
      if (assignedToMe && regStatus !== null) {
        const regObj = calendarEntry || detail;
        myRegistrationCard = `
          <section class="card stack-sm" aria-label="Tu registro de realización">
            <div class="row-between">
              <h2 class="section-subheading">Tu registro guardado</h2>
              ${
                regStatus === true
                  ? renderStatusPill("done", "Completado", ICONS.check)
                  : renderStatusPill("not-done", "No completado", ICONS.xCircle)
              }
            </div>
            <div class="row text-sm text-secondary tabular">
              ${regObj.fecha_realizacion ? `<span class="chip">Fecha: ${escapeHtml(formatDateReadable(regObj.fecha_realizacion, { withYear: true }))}</span>` : ""}
              ${regObj.duracion_segundos != null ? `<span class="chip">${ICONS.clock} ${formatSeconds(regObj.duracion_segundos)}</span>` : ""}
              ${regObj.esfuerzo != null ? `<span class="chip">${ICONS.activity} Esfuerzo ${escapeHtml(regObj.esfuerzo)}/10</span>` : ""}
            </div>
            ${regObj.comentario ? `<p class="text-secondary text-sm"><strong>Comentario:</strong> ${escapeHtml(regObj.comentario)}</p>` : ""}
          </section>
        `;
      }

      // Chips de asignación si el usuario es creador
      let assignedSummaryHtml = "";
      if (isCreator && !isTemplate && createdEntry) {
        const gChips = (createdEntry.grupos || []).map((g) => `<span class="chip chip--group">${escapeHtml(g)}</span>`);
        const uChips = (createdEntry.usuarios || []).map((u) => `<span class="chip chip--user">${escapeHtml(u)}</span>`);
        if (gChips.length || uChips.length) {
          assignedSummaryHtml = `
            <div class="row">
              <span class="text-sm text-muted">Asignado a:</span>
              ${gChips.join("")}${uChips.join("")}
            </div>
          `;
        } else {
          assignedSummaryHtml = `<p class="text-sm text-muted">Sin asignar todavía (borrador modificable).</p>`;
        }
      }

      container.innerHTML = `
        <div class="page-container">
          <div class="row-between">
            <a href="${isTemplate ? "/plantillas" : "/calendario"}" data-link class="btn btn--ghost btn--sm">
              ${ICONS.arrowLeft} Volver
            </a>
            ${isLocked ? renderStatusPill("locked", "Historial inmutable", ICONS.lock) : ""}
          </div>

          <section class="card card-accent-top stack" data-sport="${vis.key}">
            <div class="row-between">
              <div class="row">
                ${renderSportBadge(detail.disciplina)}
                ${
                  isTemplate
                    ? renderStatusPill("info", "Plantilla reutilizable", ICONS.layers)
                    : `<span class="chip tabular">${ICONS.calendar} ${escapeHtml(formatDateReadable(detail.fecha_programada, { withYear: true }))}</span>`
                }
              </div>
              <span class="text-sm text-muted">Autor: <strong>${escapeHtml(formatAuthor(detail.creado_por))}</strong></span>
            </div>

            <div>
              <h1 class="page-title">${escapeHtml(title)}</h1>
            </div>

            <div class="metrics-grid summary-metrics">
              <div class="metric-box">
                <span class="metric-label">${ICONS.layers} Bloques</span>
                <span class="metric-value">${summary.blocksCount}</span>
              </div>
              <div class="metric-box">
                <span class="metric-label">${ICONS.clipboard} Series</span>
                <span class="metric-value">${summary.totalSeries}</span>
              </div>
              <div class="metric-box">
                <span class="metric-label">${ICONS.activity} ${escapeHtml(thirdMetricLabel)}</span>
                <span class="metric-value">${escapeHtml(thirdMetricValue)}</span>
              </div>
            </div>

            ${
              detail.notas
                ? `
                  <div class="coach-note">
                    <span class="coach-note-title">${ICONS.note} Notas e indicaciones</span>
                    <p class="coach-note-body">${escapeHtml(detail.notas)}</p>
                  </div>
                `
                : ""
            }

            ${assignedSummaryHtml}

            <div class="page-actions">
              ${
                canRegister
                  ? `<button type="button" class="btn btn--primary" id="btn-open-register">${ICONS.check} Registrar realización</button>`
                  : ""
              }
              ${
                isTemplate
                  ? `<button type="button" class="btn btn--primary" id="btn-use-template">${ICONS.copy} Usar plantilla</button>`
                  : ""
              }
              ${
                isCreator && !isTemplate
                  ? `<a href="/entrenamientos/${encodeURIComponent(detail.id)}/asignaciones" data-link class="btn btn--secondary">${ICONS.send} Asignaciones</a>
                     <a href="/entrenamientos/${encodeURIComponent(detail.id)}/registros" data-link class="btn btn--secondary">${ICONS.barChart} Ver registros de deportistas</a>`
                  : ""
              }
              ${
                isCreator
                  ? `<a href="/entrenamientos/${encodeURIComponent(detail.id)}/editar" data-link class="btn btn--secondary" ${isLocked ? 'aria-disabled="true" style="pointer-events:none;opacity:0.5;"' : ""}>${ICONS.edit} Editar</a>
                     <button type="button" class="btn btn--danger" id="btn-delete-workout" ${isLocked ? "disabled" : ""}>${ICONS.trash} Eliminar</button>`
                  : ""
              }
            </div>
            ${
              isCreator && isLocked
                ? `<p class="text-sm text-muted">Este entrenamiento ya está asignado para hoy o una fecha pasada, por lo que pertenece al historial y no puede editarse ni borrarse.</p>`
                : ""
            }
          </section>

          ${myRegistrationCard}

          <section class="stack-md">
            <h2 class="section-heading">Estructura de bloques y series</h2>
            ${renderBlocksReadable(detail.bloques)}
          </section>
        </div>
      `;

      // Acción: Registrar realización
      container.querySelector("#btn-open-register")?.addEventListener("click", () => {
        openRegisterModal(detail, () => load());
      });

      // Acción: Usar plantilla
      container.querySelector("#btn-use-template")?.addEventListener("click", () => {
        openUseTemplateModal(detail, (newId) => {
          ctx.navigate(`/entrenamientos/${encodeURIComponent(newId)}`);
        });
      });

      // Acción: Eliminar entrenamiento/plantilla
      container.querySelector("#btn-delete-workout")?.addEventListener("click", async () => {
        const ok = await confirmDialog({
          title: isTemplate ? "Eliminar plantilla" : "Eliminar entrenamiento",
          message: `¿Seguro que quieres eliminar "${title}"?`,
          warningText: "Esta acción eliminará el recurso de forma permanente.",
          confirmLabel: "Eliminar",
          confirmVariant: "danger"
        });
        if (!ok) return;

        try {
          await api.eliminarEntrenamiento(detail.id);
          showToast(isTemplate ? "Plantilla eliminada." : "Entrenamiento eliminado.", "success");
          ctx.navigate(isTemplate ? "/plantillas" : "/entrenamientos");
        } catch (err) {
          showToast(err.message, "danger");
        }
      });
    } catch (err) {
      container.innerHTML = `<div class="page-container">${renderErrorState(err)}</div>`;
      container.querySelector("[data-retry-view]")?.addEventListener("click", load);
    }
  }

  await load();
}

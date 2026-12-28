/**
 * Vista 7: Constructor / Editor de entrenamientos y plantillas
 * Rutas:
 * - /entrenamientos/nuevo
 * - /entrenamientos/:id/editar
 * - /plantillas/nueva
 *
 * Implementa:
 * - Carga dinámica de GET /disciplinas y GET /ejercicios
 * - Reglas por disciplina: permite_distancia, permite_repeticiones, requiere_ejercicio, permite_peso
 * - Aviso si requiere_ejercicio=true y el catálogo de ejercicios está vacío
 * - Añadir, reordenar y eliminar bloques y series
 * - Si tipo_descanso === "NINGUNO", ocultar y omitir valor_descanso
 * - En PATCH /entrenamientos/:id: enviar "" en titulo/notas si se vació un texto previo
 */

import { api } from "../api.js";
import { state } from "../state.js";
import {
  escapeHtml,
  getTodayISO,
  formatSeconds,
  formatDistance,
  ICONS
} from "../utils.js";
import {
  renderLoading,
  renderErrorState,
  renderInlineAlert,
  showToast
} from "../ui.js";

function createDefaultSerie(disc) {
  let defaultWork = "TIEMPO";
  if (disc?.permite_repeticiones && disc?.requiere_ejercicio) {
    defaultWork = "REPETICIONES";
  } else if (disc?.permite_distancia) {
    defaultWork = "DISTANCIA";
  }

  return {
    ejercicio: "",
    cantidad: 1,
    tipo_trabajo: defaultWork,
    valor_trabajo: defaultWork === "REPETICIONES" ? 10 : defaultWork === "DISTANCIA" ? 500 : 60,
    peso_kg: "",
    tipo_descanso: "TIEMPO",
    valor_descanso: 60,
    notas: ""
  };
}

function createDefaultBlock(disc, index = 1) {
  return {
    nombre: index === 1 ? "Bloque principal" : `Bloque ${index}`,
    vueltas: 1,
    series: [createDefaultSerie(disc)]
  };
}

function mapDetailBlocksToEditor(bloques) {
  if (!Array.isArray(bloques) || bloques.length === 0) return [];
  return bloques.map((b, idx) => ({
    nombre: b.bloque_nombre ?? b.nombre ?? `Bloque ${idx + 1}`,
    vueltas: Number(b.vueltas) || 1,
    series: (Array.isArray(b.series) ? b.series : []).map((s) => ({
      ejercicio: s.ejercicio ?? "",
      cantidad: Number(s.cantidad_series ?? s.cantidad) || 1,
      tipo_trabajo: s.tipo_trabajo || "TIEMPO",
      valor_trabajo: s.valor_trabajo ?? "",
      peso_kg: s.peso_kg != null ? String(s.peso_kg) : "",
      tipo_descanso: s.tipo_descanso || "NINGUNO",
      valor_descanso: s.tipo_descanso && s.tipo_descanso !== "NINGUNO" ? (s.valor_descanso ?? "") : "",
      notas: s.serie_notas ?? s.notas ?? ""
    }))
  }));
}

function sanitizeBlocksForDiscipline(blocks, disc) {
  if (!disc) return;
  for (const b of blocks) {
    for (const s of b.series) {
      if (s.tipo_trabajo === "DISTANCIA" && !disc.permite_distancia) {
        s.tipo_trabajo = "TIEMPO";
      }
      if (s.tipo_trabajo === "REPETICIONES" && !disc.permite_repeticiones) {
        s.tipo_trabajo = "TIEMPO";
      }
      if (s.tipo_descanso === "DISTANCIA" && !disc.permite_distancia) {
        s.tipo_descanso = "TIEMPO";
      }
      if (!disc.requiere_ejercicio) {
        s.ejercicio = "";
      }
      if (!disc.permite_peso) {
        s.peso_kg = "";
      }
    }
  }
}

export async function renderWorkoutEditorView(container, ctx, params, options = {}) {
  const editId = params?.id || null;
  let isTemplate = Boolean(options.isTemplate);

  container.innerHTML = `<div class="page-container">${renderLoading("Cargando catálogos y formulario…")}</div>`;

  let disciplines = [];
  let exercises = [];
  let originalDetail = null;

  try {
    const reqs = [api.listarDisciplinas(), api.listarEjercicios()];
    if (editId) reqs.push(api.detalleEntrenamiento(editId));
    const [discRes, exRes, detRes] = await Promise.all(reqs);

    disciplines = Array.isArray(discRes) ? discRes : [];
    exercises = (Array.isArray(exRes) ? exRes : []).map((e) => (typeof e === "string" ? e : e.nombre)).filter(Boolean);
    state.disciplines = disciplines;
    state.exercises = exercises;

    if (detRes) {
      originalDetail = detRes;
      isTemplate = Boolean(detRes.es_plantilla || !detRes.fecha_programada);
    }
  } catch (err) {
    container.innerHTML = `<div class="page-container">${renderErrorState(err)}</div>`;
    container.querySelector("[data-retry-view]")?.addEventListener("click", () => {
      renderWorkoutEditorView(container, ctx, params, options);
    });
    return;
  }

  if (disciplines.length === 0) {
    container.innerHTML = `
      <div class="page-container">
        <div class="card state-box">
          <div class="state-icon">${ICONS.alert}</div>
          <h1 class="state-title">No hay disciplinas disponibles</h1>
          <p class="state-text">Para crear entrenamientos o plantillas primero debe existir al menos una disciplina en el catálogo global.</p>
          <div class="state-actions">
            ${state.user?.es_admin ? `<a href="/admin" data-link class="btn btn--primary">Crear disciplina en Administración</a>` : ""}
            <a href="/entrenamientos" data-link class="btn btn--secondary">Volver</a>
          </div>
        </div>
      </div>
    `;
    return;
  }

  const getDisc = (name) => disciplines.find((d) => d.nombre === name) || disciplines[0];

  const formState = {
    disciplina: originalDetail?.disciplina || disciplines[0].nombre,
    fecha_programada: originalDetail?.fecha_programada || getTodayISO(),
    titulo: originalDetail?.titulo || "",
    notas: originalDetail?.notas || "",
    bloques: originalDetail
      ? mapDetailBlocksToEditor(originalDetail.bloques)
      : [createDefaultBlock(disciplines[0], 1)]
  };

  if (formState.bloques.length === 0) {
    formState.bloques.push(createDefaultBlock(getDisc(formState.disciplina), 1));
  }

  let errorMsg = "";

  function render() {
    const disc = getDisc(formState.disciplina);
    const missingExercises = Boolean(disc.requiere_ejercicio && exercises.length === 0);

    const pageTitle = editId
      ? (isTemplate ? "Editar plantilla" : "Editar entrenamiento")
      : (isTemplate ? "Nueva plantilla" : "Nuevo entrenamiento");

    const backUrl = editId
      ? `/entrenamientos/${encodeURIComponent(editId)}`
      : (isTemplate ? "/plantillas" : "/entrenamientos");

    const discFlagsChips = [
      `<span class="chip">Tiempo</span>`,
      disc.permite_distancia ? `<span class="chip chip--accent">Distancia</span>` : "",
      disc.permite_repeticiones ? `<span class="chip chip--accent">Repeticiones</span>` : "",
      disc.requiere_ejercicio ? `<span class="chip chip--creator">Requiere ejercicio</span>` : "",
      disc.permite_peso ? `<span class="chip chip--accent">Peso (kg)</span>` : ""
    ].filter(Boolean).join("");

    container.innerHTML = `
      <div class="page-container">
        <div class="row-between">
          <a href="${backUrl}" data-link class="btn btn--ghost btn--sm">${ICONS.arrowLeft} Cancelar y volver</a>
        </div>

        <header class="page-header">
          <span class="page-kicker">${isTemplate ? "Biblioteca de plantillas" : "Constructor de sesiones"}</span>
          <h1 class="page-title">${escapeHtml(pageTitle)}</h1>
        </header>

        <div id="editor-alert">${errorMsg ? renderInlineAlert(errorMsg, "danger") : ""}</div>

        ${
          missingExercises
            ? `
              <div class="alert alert--warning" role="alert">
                <span class="alert-icon">${ICONS.alert}</span>
                <div class="alert-body">
                  <div>
                    <strong>Catálogo de ejercicios vacío.</strong> La disciplina <strong>${escapeHtml(disc.nombre)}</strong> requiere seleccionar un ejercicio, pero aún no se ha dado de alta ninguno.
                    ${state.user?.es_admin ? `Puedes crear ejercicios ahora desde Administración.` : `Pide a un administrador que añada ejercicios.`}
                  </div>
                  ${state.user?.es_admin ? `<a href="/admin" data-link class="btn btn--secondary btn--sm">Ir a Administración</a>` : ""}
                </div>
              </div>
            `
            : ""
        }

        <form id="workout-editor-form" class="stack" novalidate>
          <!-- Cabecera -->
          <section class="card stack-md">
            <h2 class="section-subheading">Datos generales</h2>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="ed-disciplina">Disciplina <span class="form-label-req">*</span></label>
                <select id="ed-disciplina" name="disciplina" class="select" required>
                  ${disciplines
                    .map((d) => `<option value="${escapeHtml(d.nombre)}" ${d.nombre === formState.disciplina ? "selected" : ""}>${escapeHtml(d.nombre)}</option>`)
                    .join("")}
                </select>
                <div class="row" style="margin-top:4px;">${discFlagsChips}</div>
              </div>

              ${
                !isTemplate
                  ? `
                    <div class="form-group">
                      <label class="form-label" for="ed-fecha">Fecha programada <span class="form-label-req">*</span></label>
                      <input id="ed-fecha" name="fecha_programada" type="date" class="input" value="${escapeHtml(formState.fecha_programada)}" required>
                    </div>
                  `
                  : `
                    <div class="form-group">
                      <label class="form-label" for="ed-titulo">Título de la plantilla <span class="form-label-req">*</span></label>
                      <input id="ed-titulo" name="titulo" type="text" class="input" value="${escapeHtml(formState.titulo)}" required placeholder="ej. Fuerza tren superior base">
                    </div>
                  `
              }
            </div>

            ${
              !isTemplate
                ? `
                  <div class="form-group">
                    <label class="form-label" for="ed-titulo">Título (opcional)</label>
                    <input id="ed-titulo" name="titulo" type="text" class="input" value="${escapeHtml(formState.titulo)}" placeholder="ej. Series aeróbicas en agua 1000m">
                  </div>
                `
                : ""
            }

            <div class="form-group">
              <label class="form-label" for="ed-notas">Notas e indicaciones (opcional)</label>
              <textarea id="ed-notas" name="notas" class="textarea" placeholder="Material necesario, ritmos objetivo, técnica o avisos para el deportista…">${escapeHtml(formState.notas)}</textarea>
            </div>
          </section>

          <!-- Bloques dinámicos -->
          <section class="stack-md">
            <div class="row-between">
              <h2 class="section-heading">Bloques y series</h2>
              <button type="button" id="btn-add-block" class="btn btn--secondary btn--sm">
                ${ICONS.plus} Añadir bloque
              </button>
            </div>

            <div id="blocks-editor-list" class="stack-md">
              ${formState.bloques.map((bloque, bi) => renderBlockEditor(bloque, bi, formState.bloques.length, disc)).join("")}
            </div>
          </section>

          <div class="card row-between">
            <a href="${backUrl}" data-link class="btn btn--secondary">Cancelar</a>
            <button type="submit" id="btn-save-workout" class="btn btn--primary" ${missingExercises ? "disabled" : ""}>
              ${ICONS.check} ${editId ? "Guardar cambios" : (isTemplate ? "Crear plantilla" : "Crear entrenamiento")}
            </button>
          </div>
        </form>
      </div>
    `;

    bindEvents(disc);
  }

  function renderBlockEditor(bloque, bi, totalBlocks, disc) {
    return `
      <div class="editor-block" data-block-idx="${bi}">
        <div class="editor-block-head">
          <div class="row-between">
            <span class="chip">Bloque ${bi + 1}</span>
            <div class="row">
              <button type="button" class="btn-icon btn-icon--sm" data-move-block="${bi}:up" ${bi === 0 ? "disabled" : ""} aria-label="Subir bloque">${ICONS.chevronUp}</button>
              <button type="button" class="btn-icon btn-icon--sm" data-move-block="${bi}:down" ${bi === totalBlocks - 1 ? "disabled" : ""} aria-label="Bajar bloque">${ICONS.chevronDown}</button>
              <button type="button" class="btn btn--danger btn--sm" data-del-block="${bi}" ${totalBlocks <= 1 ? "disabled" : ""}>${ICONS.trash} Quitar bloque</button>
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="blk-name-${bi}">Nombre del bloque <span class="form-label-req">*</span></label>
              <input id="blk-name-${bi}" type="text" class="input" data-block-field="nombre" data-bi="${bi}" value="${escapeHtml(bloque.nombre)}" placeholder="ej. Calentamiento, Fuerza, Series…" required>
            </div>
            <div class="form-group">
              <label class="form-label" for="blk-vueltas-${bi}">Vueltas <span class="form-label-req">*</span></label>
              <input id="blk-vueltas-${bi}" type="number" min="1" step="1" class="input tabular" data-block-field="vueltas" data-bi="${bi}" value="${escapeHtml(bloque.vueltas)}" required>
            </div>
          </div>
        </div>

        <div class="editor-block-body">
          ${bloque.series.map((s, si) => renderSerieEditor(s, bi, si, bloque.series.length, disc)).join("")}
          <div>
            <button type="button" class="btn btn--secondary btn--sm" data-add-serie="${bi}">
              ${ICONS.plus} Añadir serie al bloque ${bi + 1}
            </button>
          </div>
        </div>
      </div>
    `;
  }

  function renderSerieEditor(serie, bi, si, totalSeries, disc) {
    const workOptions = [
      `<option value="TIEMPO" ${serie.tipo_trabajo === "TIEMPO" ? "selected" : ""}>Tiempo (segundos)</option>`,
      disc.permite_distancia
        ? `<option value="DISTANCIA" ${serie.tipo_trabajo === "DISTANCIA" ? "selected" : ""}>Distancia (metros)</option>`
        : "",
      disc.permite_repeticiones
        ? `<option value="REPETICIONES" ${serie.tipo_trabajo === "REPETICIONES" ? "selected" : ""}>Repeticiones</option>`
        : ""
    ].filter(Boolean).join("");

    const restOptions = [
      `<option value="NINGUNO" ${serie.tipo_descanso === "NINGUNO" ? "selected" : ""}>Sin descanso</option>`,
      `<option value="TIEMPO" ${serie.tipo_descanso === "TIEMPO" ? "selected" : ""}>Tiempo (segundos)</option>`,
      disc.permite_distancia
        ? `<option value="DISTANCIA" ${serie.tipo_descanso === "DISTANCIA" ? "selected" : ""}>Distancia (metros)</option>`
        : ""
    ].filter(Boolean).join("");

    const workUnitLabel =
      serie.tipo_trabajo === "TIEMPO" ? "Segundos" :
      serie.tipo_trabajo === "DISTANCIA" ? "Metros" : "Repeticiones";

    const workPreview =
      serie.valor_trabajo && serie.tipo_trabajo === "TIEMPO" ? formatSeconds(serie.valor_trabajo, { compact: true }) :
      serie.valor_trabajo && serie.tipo_trabajo === "DISTANCIA" ? formatDistance(serie.valor_trabajo) : "";

    const restUnitLabel = serie.tipo_descanso === "DISTANCIA" ? "Metros descanso" : "Segundos descanso";
    const restPreview =
      serie.valor_descanso && serie.tipo_descanso === "TIEMPO" ? formatSeconds(serie.valor_descanso, { compact: true }) :
      serie.valor_descanso && serie.tipo_descanso === "DISTANCIA" ? formatDistance(serie.valor_descanso) : "";

    return `
      <div class="editor-serie" data-serie-bi="${bi}" data-serie-si="${si}">
        <div class="row-between">
          <span class="text-sm text-muted tabular"><strong>Serie ${si + 1}</strong></span>
          <div class="row">
            <button type="button" class="btn-icon btn-icon--sm" data-move-serie="${bi}:${si}:up" ${si === 0 ? "disabled" : ""} aria-label="Subir serie">${ICONS.chevronUp}</button>
            <button type="button" class="btn-icon btn-icon--sm" data-move-serie="${bi}:${si}:down" ${si === totalSeries - 1 ? "disabled" : ""} aria-label="Bajar serie">${ICONS.chevronDown}</button>
            <button type="button" class="btn btn--ghost btn--sm text-danger" data-del-serie="${bi}:${si}" ${totalSeries <= 1 ? "disabled" : ""} aria-label="Quitar serie">${ICONS.trash}</button>
          </div>
        </div>

        <div class="editor-serie-grid">
          ${
            disc.requiere_ejercicio
              ? `
                <div class="form-group">
                  <label class="form-label">Ejercicio <span class="form-label-req">*</span></label>
                  <select class="select" data-serie-field="ejercicio" data-bi="${bi}" data-si="${si}" required>
                    <option value="">Selecciona ejercicio…</option>
                    ${exercises
                      .map((ex) => `<option value="${escapeHtml(ex)}" ${serie.ejercicio === ex ? "selected" : ""}>${escapeHtml(ex)}</option>`)
                      .join("")}
                  </select>
                </div>
              `
              : ""
          }

          <div class="form-group">
            <label class="form-label">Cantidad de series <span class="form-label-req">*</span></label>
            <input type="number" min="1" step="1" class="input tabular" data-serie-field="cantidad" data-bi="${bi}" data-si="${si}" value="${escapeHtml(serie.cantidad)}" required>
          </div>

          <div class="form-group">
            <label class="form-label">Tipo de trabajo <span class="form-label-req">*</span></label>
            <select class="select" data-serie-field="tipo_trabajo" data-bi="${bi}" data-si="${si}">
              ${workOptions}
            </select>
          </div>

          <div class="form-group">
            <div class="row-between">
              <label class="form-label">${workUnitLabel} <span class="form-label-req">*</span></label>
              <span class="live-preview-tag" data-work-preview="${bi}:${si}">${escapeHtml(workPreview)}</span>
            </div>
            <input type="number" min="1" step="1" class="input tabular" data-serie-field="valor_trabajo" data-bi="${bi}" data-si="${si}" value="${escapeHtml(serie.valor_trabajo)}" required>
          </div>

          ${
            disc.permite_peso
              ? `
                <div class="form-group">
                  <label class="form-label">Peso en kg (opcional)</label>
                  <input type="number" min="0.01" max="9999.99" step="0.01" class="input tabular" data-serie-field="peso_kg" data-bi="${bi}" data-si="${si}" value="${escapeHtml(serie.peso_kg)}" placeholder="ej. 62.5">
                </div>
              `
              : ""
          }

          <div class="form-group">
            <label class="form-label">Tipo de descanso <span class="form-label-req">*</span></label>
            <select class="select" data-serie-field="tipo_descanso" data-bi="${bi}" data-si="${si}">
              ${restOptions}
            </select>
          </div>

          ${
            serie.tipo_descanso !== "NINGUNO"
              ? `
                <div class="form-group">
                  <div class="row-between">
                    <label class="form-label">${restUnitLabel} <span class="form-label-req">*</span></label>
                    <span class="live-preview-tag" data-rest-preview="${bi}:${si}">${escapeHtml(restPreview)}</span>
                  </div>
                  <input type="number" min="1" step="1" class="input tabular" data-serie-field="valor_descanso" data-bi="${bi}" data-si="${si}" value="${escapeHtml(serie.valor_descanso)}" required>
                </div>
              `
              : ""
          }
        </div>

        <div class="form-group">
          <label class="form-label">Notas de la serie (opcional)</label>
          <input type="text" class="input" data-serie-field="notas" data-bi="${bi}" data-si="${si}" value="${escapeHtml(serie.notas)}" placeholder="ej. Bajar despacio, ritmo Z3, cadencia alta…">
        </div>
      </div>
    `;
  }

  function bindEvents(disc) {
    // Cabecera
    container.querySelector("#ed-disciplina")?.addEventListener("change", (e) => {
      formState.disciplina = e.target.value;
      sanitizeBlocksForDiscipline(formState.bloques, getDisc(formState.disciplina));
      errorMsg = "";
      render();
    });

    container.querySelector("#ed-fecha")?.addEventListener("input", (e) => {
      formState.fecha_programada = e.target.value;
    });

    container.querySelector("#ed-titulo")?.addEventListener("input", (e) => {
      formState.titulo = e.target.value;
    });

    container.querySelector("#ed-notas")?.addEventListener("input", (e) => {
      formState.notas = e.target.value;
    });

    // Campos de bloque
    container.querySelectorAll("[data-block-field]").forEach((el) => {
      el.addEventListener("input", () => {
        const bi = Number(el.dataset.bi);
        const field = el.dataset.blockField;
        formState.bloques[bi][field] = el.value;
      });
    });

    // Campos de serie
    container.querySelectorAll("[data-serie-field]").forEach((el) => {
      const bi = Number(el.dataset.bi);
      const si = Number(el.dataset.si);
      const field = el.dataset.serieField;

      const handler = () => {
        const serie = formState.bloques[bi].series[si];
        serie[field] = el.value;

        if (field === "tipo_trabajo" || field === "tipo_descanso") {
          if (field === "tipo_descanso" && el.value === "NINGUNO") {
            serie.valor_descanso = "";
          } else if (field === "tipo_descanso" && !serie.valor_descanso) {
            serie.valor_descanso = el.value === "DISTANCIA" ? 100 : 60;
          }
          render();
          return;
        }

        if (field === "valor_trabajo") {
          const prevEl = container.querySelector(`[data-work-preview="${bi}:${si}"]`);
          if (prevEl) {
            prevEl.textContent =
              serie.tipo_trabajo === "TIEMPO" && el.value ? formatSeconds(el.value, { compact: true }) :
              serie.tipo_trabajo === "DISTANCIA" && el.value ? formatDistance(el.value) : "";
          }
        }
        if (field === "valor_descanso") {
          const prevEl = container.querySelector(`[data-rest-preview="${bi}:${si}"]`);
          if (prevEl) {
            prevEl.textContent =
              serie.tipo_descanso === "TIEMPO" && el.value ? formatSeconds(el.value, { compact: true }) :
              serie.tipo_descanso === "DISTANCIA" && el.value ? formatDistance(el.value) : "";
          }
        }
      };

      el.addEventListener(el.tagName === "SELECT" ? "change" : "input", handler);
    });

    // Añadir / mover / eliminar bloque
    container.querySelector("#btn-add-block")?.addEventListener("click", () => {
      formState.bloques.push(createDefaultBlock(disc, formState.bloques.length + 1));
      render();
    });

    container.querySelectorAll("[data-del-block]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const bi = Number(btn.dataset.delBlock);
        if (formState.bloques.length > 1) {
          formState.bloques.splice(bi, 1);
          render();
        }
      });
    });

    container.querySelectorAll("[data-move-block]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const [biStr, dir] = btn.dataset.moveBlock.split(":");
        const bi = Number(biStr);
        const target = dir === "up" ? bi - 1 : bi + 1;
        if (target < 0 || target >= formState.bloques.length) return;
        const [item] = formState.bloques.splice(bi, 1);
        formState.bloques.splice(target, 0, item);
        render();
      });
    });

    // Añadir / mover / eliminar serie
    container.querySelectorAll("[data-add-serie]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const bi = Number(btn.dataset.addSerie);
        formState.bloques[bi].series.push(createDefaultSerie(disc));
        render();
      });
    });

    container.querySelectorAll("[data-del-serie]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const [bi, si] = btn.dataset.delSerie.split(":").map(Number);
        if (formState.bloques[bi].series.length > 1) {
          formState.bloques[bi].series.splice(si, 1);
          render();
        }
      });
    });

    container.querySelectorAll("[data-move-serie]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const [biStr, siStr, dir] = btn.dataset.moveSerie.split(":");
        const bi = Number(biStr);
        const si = Number(siStr);
        const list = formState.bloques[bi].series;
        const target = dir === "up" ? si - 1 : si + 1;
        if (target < 0 || target >= list.length) return;
        const [item] = list.splice(si, 1);
        list.splice(target, 0, item);
        render();
      });
    });

    // Envío del formulario
    container.querySelector("#workout-editor-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      errorMsg = "";
      const alertBox = container.querySelector("#editor-alert");
      alertBox.innerHTML = "";

      const validation = validateAndBuildBlocks(formState, disc, isTemplate);
      if (validation.error) {
        errorMsg = validation.error;
        alertBox.innerHTML = renderInlineAlert(errorMsg, "warning");
        alertBox.scrollIntoView({ block: "nearest" });
        return;
      }

      const saveBtn = container.querySelector("#btn-save-workout");
      saveBtn.disabled = true;
      const origHtml = saveBtn.innerHTML;
      saveBtn.textContent = "Guardando…";

      try {
        if (editId) {
          // PATCH /entrenamientos/:id
          // Excepción guia-frontend.md: "" en titulo o notas borra el texto (en plantillas titulo es obligatorio)
          const patchPayload = {
            disciplina: formState.disciplina,
            bloques: validation.bloques
          };
          if (!isTemplate) {
            patchPayload.fecha_programada = formState.fecha_programada;
          }
          const cleanTitle = formState.titulo.trim();
          if (isTemplate) {
            patchPayload.titulo = cleanTitle;
          } else if (cleanTitle !== (originalDetail?.titulo || "")) {
            patchPayload.titulo = cleanTitle; // "" borra el texto si antes existía
          }
          const cleanNotes = formState.notas.trim();
          if (cleanNotes !== (originalDetail?.notas || "")) {
            patchPayload.notas = cleanNotes; // "" borra las notas si antes existían
          }

          await api.editarEntrenamiento(editId, patchPayload);
          showToast(isTemplate ? "Plantilla actualizada." : "Entrenamiento actualizado.", "success");
          ctx.navigate(`/entrenamientos/${encodeURIComponent(editId)}`);
        } else if (isTemplate) {
          const payload = {
            disciplina: formState.disciplina,
            titulo: formState.titulo.trim(),
            bloques: validation.bloques
          };
          if (formState.notas.trim()) payload.notas = formState.notas.trim();

          const res = await api.crearPlantilla(payload);
          showToast("Plantilla creada correctamente.", "success");
          ctx.navigate(res?.id ? `/entrenamientos/${encodeURIComponent(res.id)}` : "/plantillas");
        } else {
          const payload = {
            disciplina: formState.disciplina,
            fecha_programada: formState.fecha_programada,
            bloques: validation.bloques
          };
          if (formState.titulo.trim()) payload.titulo = formState.titulo.trim();
          if (formState.notas.trim()) payload.notas = formState.notas.trim();

          const res = await api.crearEntrenamiento(payload);
          showToast("Entrenamiento creado. Ahora puedes asignarlo.", "success");
          ctx.navigate(res?.id ? `/entrenamientos/${encodeURIComponent(res.id)}` : "/entrenamientos");
        }
      } catch (err) {
        saveBtn.disabled = false;
        saveBtn.innerHTML = origHtml;
        errorMsg = err.message;
        alertBox.innerHTML = renderInlineAlert(err.message, "danger");
        alertBox.scrollIntoView({ block: "nearest" });
      }
    });
  }

  render();
}

function validateAndBuildBlocks(formState, disc, isTemplate) {
  if (!isTemplate && !formState.fecha_programada) {
    return { error: "Debes indicar una fecha programada." };
  }
  if (isTemplate && !formState.titulo.trim()) {
    return { error: "El título es obligatorio para las plantillas." };
  }
  if (!formState.bloques.length) {
    return { error: "Añade al menos un bloque." };
  }

  const bloques = [];
  for (let bi = 0; bi < formState.bloques.length; bi++) {
    const b = formState.bloques[bi];
    const nombre = String(b.nombre || "").trim();
    const vueltas = parseInt(b.vueltas, 10);
    if (!nombre) return { error: `El bloque ${bi + 1} necesita un nombre.` };
    if (!Number.isInteger(vueltas) || vueltas < 1) {
      return { error: `Las vueltas del bloque "${nombre}" deben ser un entero positivo.` };
    }
    if (!b.series || b.series.length === 0) {
      return { error: `El bloque "${nombre}" debe tener al menos una serie.` };
    }

    const series = [];
    for (let si = 0; si < b.series.length; si++) {
      const s = b.series[si];
      const cantidad = parseInt(s.cantidad, 10);
      const valorTrabajo = parseInt(s.valor_trabajo, 10);

      if (!Number.isInteger(cantidad) || cantidad < 1) {
        return { error: `Bloque "${nombre}", serie ${si + 1}: la cantidad debe ser un entero positivo.` };
      }
      if (!Number.isInteger(valorTrabajo) || valorTrabajo < 1) {
        return { error: `Bloque "${nombre}", serie ${si + 1}: el valor de trabajo debe ser mayor que 0.` };
      }
      if (disc.requiere_ejercicio && !s.ejercicio) {
        return { error: `Bloque "${nombre}", serie ${si + 1}: debes seleccionar un ejercicio.` };
      }

      const item = {
        cantidad,
        tipo_trabajo: s.tipo_trabajo,
        valor_trabajo: valorTrabajo,
        tipo_descanso: s.tipo_descanso
      };

      if (disc.requiere_ejercicio && s.ejercicio) {
        item.ejercicio = s.ejercicio;
      }

      if (disc.permite_peso && s.peso_kg !== "" && s.peso_kg !== null && s.peso_kg !== undefined) {
        const peso = Number(s.peso_kg);
        if (Number.isNaN(peso) || peso < 0.01 || peso > 9999.99) {
          return { error: `Bloque "${nombre}", serie ${si + 1}: el peso debe estar entre 0.01 y 9999.99 kg.` };
        }
        item.peso_kg = peso;
      }

      if (s.tipo_descanso !== "NINGUNO") {
        const vd = parseInt(s.valor_descanso, 10);
        if (!Number.isInteger(vd) || vd < 1) {
          return { error: `Bloque "${nombre}", serie ${si + 1}: indica el valor del descanso.` };
        }
        item.valor_descanso = vd;
      }

      const notas = String(s.notas || "").trim();
      if (notas) {
        item.notas = notas;
      }

      series.push(item);
    }

    bloques.push({ nombre, vueltas, series });
  }

  return { bloques };
}

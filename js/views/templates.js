/**
 * Vista 10: Biblioteca de plantillas (/plantillas)
 * - Listado filtrable y agrupable por disciplina (GET /plantillas)
 * - Modal "Usar plantilla" (POST /plantillas/:id/entrenamientos)
 * - Acciones: Ver, Editar, Eliminar
 */

import { api } from "../api.js";
import { escapeHtml, getTodayISO, getSportVisual, ICONS } from "../utils.js";
import {
  renderSportBadge,
  renderLoading,
  renderErrorState,
  renderEmptyState,
  renderInlineAlert,
  openModal,
  confirmDialog,
  showToast
} from "../ui.js";

let selectedDisciplineFilter = "ALL";

/**
 * Modal "Usar plantilla" reutilizable desde /plantillas y /entrenamientos/:id
 */
export function openUseTemplateModal(template, onCreated) {
  const today = getTodayISO();

  openModal({
    title: "Crear entrenamiento desde plantilla",
    size: "md",
    bodyHtml: `
      <div id="use-tpl-alert"></div>
      <div class="row">
        ${renderSportBadge(template.disciplina)}
        <strong>${escapeHtml(template.titulo)}</strong>
      </div>
      <form id="use-tpl-form" class="stack-md" novalidate>
        <div class="form-group">
          <label class="form-label" for="ut-fecha">Fecha programada <span class="form-label-req">*</span></label>
          <input id="ut-fecha" name="fecha_programada" type="date" class="input" value="${escapeHtml(today)}" required>
        </div>

        <div class="form-group">
          <label class="form-label" for="ut-titulo">Título personalizado (opcional)</label>
          <input id="ut-titulo" name="titulo" type="text" class="input" placeholder="${escapeHtml(template.titulo)}">
          <span class="form-hint">Déjalo vacío para mantener el título de la plantilla.</span>
        </div>

        <div class="form-group">
          <label class="form-label" for="ut-notas">Notas personalizadas (opcional)</label>
          <textarea id="ut-notas" name="notas" class="textarea" placeholder="Déjalo vacío para mantener las notas de la plantilla…"></textarea>
        </div>
      </form>
    `,
    footerHtml: `
      <button type="button" class="btn btn--secondary" data-ut-cancel>Cancelar</button>
      <button type="submit" form="use-tpl-form" id="btn-ut-submit" class="btn btn--primary">${ICONS.plus} Crear entrenamiento</button>
    `,
    onMount(dialog, close) {
      const alertBox = dialog.querySelector("#use-tpl-alert");
      const form = dialog.querySelector("#use-tpl-form");
      const submitBtn = dialog.querySelector("#btn-ut-submit");

      dialog.querySelector("[data-ut-cancel]").addEventListener("click", close);

      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        alertBox.innerHTML = "";
        const fecha_programada = form.fecha_programada.value;
        if (!fecha_programada) {
          alertBox.innerHTML = renderInlineAlert("Selecciona una fecha programada.", "warning");
          return;
        }

        const payload = { fecha_programada };
        const t = form.titulo.value.trim();
        const n = form.notas.value.trim();
        if (t) payload.titulo = t;
        if (n) payload.notas = n;

        submitBtn.disabled = true;
        submitBtn.textContent = "Creando…";

        try {
          const res = await api.usarPlantilla(template.id, payload);
          close();
          showToast("Entrenamiento creado desde plantilla.", "success");
          if (onCreated && res?.id) onCreated(res.id);
        } catch (err) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = `${ICONS.plus} Crear entrenamiento`;
          alertBox.innerHTML = renderInlineAlert(err.message, "danger");
        }
      });
    }
  });
}

export async function renderTemplatesView(container, ctx) {
  async function load() {
    container.innerHTML = `
      <div class="page-container">
        <header class="page-header">
          <div class="page-header-top">
            <div>
              <span class="page-kicker">Biblioteca reutilizable</span>
              <h1 class="page-title">Plantillas</h1>
              <p class="page-subtitle">Guarda tus sesiones habituales y genera entrenamientos en segundos.</p>
            </div>
            <div class="page-actions">
              <a href="/plantillas/nueva" data-link class="btn btn--primary">${ICONS.plus} Nueva plantilla</a>
            </div>
          </div>
        </header>

        <section id="tpl-content" class="stack-md">
          ${renderLoading("Cargando plantillas…")}
        </section>
      </div>
    `;

    const contentEl = container.querySelector("#tpl-content");

    try {
      const templates = (await api.listarPlantillas()) || [];

      if (templates.length === 0) {
        contentEl.innerHTML = renderEmptyState({
          icon: ICONS.layers,
          title: "Todavía no tienes plantillas",
          description: "Crea plantillas para tus sesiones recurrentes de piragua, gimnasio, carrera, natación o bicicleta.",
          actionHtml: `<a href="/plantillas/nueva" data-link class="btn btn--primary">${ICONS.plus} Crear primera plantilla</a>`
        });
        return;
      }

      const disciplines = Array.from(new Set(templates.map((t) => t.disciplina).filter(Boolean))).sort();
      if (selectedDisciplineFilter !== "ALL" && !disciplines.includes(selectedDisciplineFilter)) {
        selectedDisciplineFilter = "ALL";
      }

      const filtered = selectedDisciplineFilter === "ALL"
        ? templates
        : templates.filter((t) => t.disciplina === selectedDisciplineFilter);

      // Agrupar por disciplina
      const grouped = new Map();
      for (const tpl of filtered) {
        const key = tpl.disciplina || "Otras";
        if (!grouped.has(key)) grouped.set(key, []);
        grouped.get(key).push(tpl);
      }

      contentEl.innerHTML = `
        <div class="row" role="tablist" aria-label="Filtrar plantillas por disciplina">
          <button type="button" class="tab-btn ${selectedDisciplineFilter === "ALL" ? "is-active" : ""}" data-tpl-filter="ALL">
            Todas (${templates.length})
          </button>
          ${disciplines
            .map((d) => {
              const count = templates.filter((t) => t.disciplina === d).length;
              return `<button type="button" class="tab-btn ${selectedDisciplineFilter === d ? "is-active" : ""}" data-tpl-filter="${escapeHtml(d)}">${escapeHtml(d)} (${count})</button>`;
            })
            .join("")}
        </div>

        ${Array.from(grouped.entries())
          .map(([discName, items]) => {
            return `
              <div class="stack-md">
                <div class="row-between">
                  <div class="row">${renderSportBadge(discName)} <span class="text-sm text-muted tabular">${items.length}</span></div>
                </div>
                <div class="grid-2">
                  ${items
                    .map((tpl) => {
                      const vis = getSportVisual(tpl.disciplina);
                      return `
                        <article class="card card-accent-top stack-md" data-sport="${vis.key}">
                          <div>
                            <h2 class="workout-card-title">${escapeHtml(tpl.titulo)}</h2>
                            ${tpl.notas ? `<p class="text-secondary text-sm" style="margin-top:6px;">${escapeHtml(tpl.notas.length > 130 ? `${tpl.notas.slice(0, 130)}…` : tpl.notas)}</p>` : ""}
                          </div>
                          <div class="row" style="margin-top:auto;">
                            <button type="button" class="btn btn--primary btn--sm" data-use-tpl="${escapeHtml(tpl.id)}">${ICONS.copy} Usar plantilla</button>
                            <a href="/entrenamientos/${encodeURIComponent(tpl.id)}" data-link class="btn btn--secondary btn--sm">Ver</a>
                            <a href="/entrenamientos/${encodeURIComponent(tpl.id)}/editar" data-link class="btn btn--secondary btn--sm">${ICONS.edit} Editar</a>
                            <button type="button" class="btn btn--danger btn--sm" data-del-tpl="${escapeHtml(tpl.id)}">${ICONS.trash}</button>
                          </div>
                        </article>
                      `;
                    })
                    .join("")}
                </div>
              </div>
            `;
          })
          .join("")}
      `;

      contentEl.querySelectorAll("[data-tpl-filter]").forEach((btn) => {
        btn.addEventListener("click", () => {
          selectedDisciplineFilter = btn.dataset.tplFilter;
          load();
        });
      });

      contentEl.querySelectorAll("[data-use-tpl]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const tpl = templates.find((t) => String(t.id) === String(btn.dataset.useTpl));
          if (!tpl) return;
          openUseTemplateModal(tpl, (newId) => {
            ctx.navigate(`/entrenamientos/${encodeURIComponent(newId)}`);
          });
        });
      });

      contentEl.querySelectorAll("[data-del-tpl]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const tpl = templates.find((t) => String(t.id) === String(btn.dataset.delTpl));
          if (!tpl) return;
          const ok = await confirmDialog({
            title: "Eliminar plantilla",
            message: `¿Seguro que quieres eliminar la plantilla "${tpl.titulo}"?`,
            warningText: "Los entrenamientos ya creados a partir de ella no se verán afectados.",
            confirmLabel: "Eliminar",
            confirmVariant: "danger"
          });
          if (!ok) return;

          try {
            await api.eliminarEntrenamiento(tpl.id);
            showToast("Plantilla eliminada.", "success");
            load();
          } catch (err) {
            showToast(err.message, "danger");
          }
        });
      });
    } catch (err) {
      contentEl.innerHTML = renderErrorState(err);
      contentEl.querySelector("[data-retry-view]")?.addEventListener("click", load);
    }
  }

  await load();
}

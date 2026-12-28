/**
 * Vistas 6, 8 y 9 (Área del entrenador / creador):
 * - Vista 6: Mis entrenamientos creados (/entrenamientos)
 * - Vista 8: Panel de asignaciones (/entrenamientos/:id/asignaciones)
 * - Vista 9: Seguimiento de registros (/entrenamientos/:id/registros)
 */

import { api } from "../api.js";
import { state } from "../state.js";
import {
  escapeHtml,
  formatDateReadable,
  formatTimestamp,
  formatDistanceKm,
  isWorkoutHistoryLocked,
  getSportVisual,
  ICONS
} from "../utils.js";
import {
  renderSportBadge,
  renderStatusPill,
  renderLoading,
  renderErrorState,
  renderEmptyState,
  renderInlineAlert,
  confirmDialog,
  showToast
} from "../ui.js";

const listFilter = {
  desde: "",
  hasta: ""
};

/* ==========================================================================
   Vista 6: Mis entrenamientos creados (/entrenamientos)
   ========================================================================== */
export async function renderWorkoutsListView(container, ctx) {
  async function load() {
    container.innerHTML = `
      <div class="page-container">
        <header class="page-header">
          <div class="page-header-top">
            <div>
              <span class="page-kicker">Planificación</span>
              <h1 class="page-title">Mis entrenamientos</h1>
              <p class="page-subtitle">Sesiones que has creado para ti, tus deportistas o tus grupos.</p>
            </div>
            <div class="page-actions">
              <a href="/plantillas" data-link class="btn btn--secondary">${ICONS.layers} Crear desde plantilla</a>
              <a href="/entrenamientos/nuevo" data-link class="btn btn--primary">${ICONS.plus} Nuevo entrenamiento</a>
            </div>
          </div>
        </header>

        <section class="card">
          <form id="workouts-filter-form" class="form-row">
            <div class="form-group">
              <label class="form-label" for="wf-desde">Desde (opcional)</label>
              <input id="wf-desde" name="desde" type="date" class="input" value="${escapeHtml(listFilter.desde)}">
            </div>
            <div class="form-group">
              <label class="form-label" for="wf-hasta">Hasta (opcional)</label>
              <input id="wf-hasta" name="hasta" type="date" class="input" value="${escapeHtml(listFilter.hasta)}">
            </div>
            <div class="row" style="grid-column: 1 / -1;">
              <button type="submit" class="btn btn--primary btn--sm">Filtrar</button>
              <button type="button" id="wf-clear" class="btn btn--secondary btn--sm">Limpiar filtros</button>
            </div>
          </form>
        </section>

        <section id="workouts-list-region" class="stack-md">
          ${renderLoading("Cargando tus entrenamientos creados…")}
        </section>
      </div>
    `;

    container.querySelector("#workouts-filter-form").addEventListener("submit", (e) => {
      e.preventDefault();
      listFilter.desde = e.target.desde.value || "";
      listFilter.hasta = e.target.hasta.value || "";
      load();
    });

    container.querySelector("#wf-clear").addEventListener("click", () => {
      listFilter.desde = "";
      listFilter.hasta = "";
      load();
    });

    const listRegion = container.querySelector("#workouts-list-region");
    try {
      // Nunca enviar "" en query: api.js omite valores vacíos
      const workouts = (await api.listarEntrenamientos(
        listFilter.desde || undefined,
        listFilter.hasta || undefined
      )) || [];

      if (workouts.length === 0) {
        listRegion.innerHTML = renderEmptyState({
          icon: ICONS.clipboard,
          title: "No hay entrenamientos creados",
          description: listFilter.desde || listFilter.hasta
            ? "No se encontraron sesiones en el rango seleccionado."
            : "Crea tu primer entrenamiento desde cero o a partir de una plantilla.",
          actionHtml: `
            <a href="/entrenamientos/nuevo" data-link class="btn btn--primary">${ICONS.plus} Nuevo entrenamiento</a>
            <a href="/plantillas" data-link class="btn btn--secondary">Ver plantillas</a>
          `
        });
        return;
      }

      listRegion.innerHTML = workouts
        .map((w) => {
          const vis = getSportVisual(w.disciplina);
          const locked = isWorkoutHistoryLocked(w);
          const title = w.titulo || `Entrenamiento de ${w.disciplina}`;
          const grupos = Array.isArray(w.grupos) ? w.grupos : [];
          const usuarios = Array.isArray(w.usuarios) ? w.usuarios : [];

          const chips = [
            ...grupos.map((g) => `<span class="chip chip--group">Grupo: ${escapeHtml(g)}</span>`),
            ...usuarios.map((u) => `<span class="chip chip--user">${escapeHtml(u)}</span>`)
          ];

          return `
            <article class="card card-accent-left stack-md" data-sport="${vis.key}">
              <div class="row-between">
                <div class="row">
                  ${renderSportBadge(w.disciplina)}
                  <span class="chip tabular">${ICONS.calendar} ${escapeHtml(formatDateReadable(w.fecha_programada, { withYear: true }))}</span>
                </div>
                ${
                  locked
                    ? renderStatusPill("locked", "Historial bloqueado", ICONS.lock)
                    : renderStatusPill("info", "Modificable")
                }
              </div>

              <div>
                <h2 class="workout-card-title">${escapeHtml(title)}</h2>
                <div class="row" style="margin-top:8px;">
                  ${chips.length ? chips.join("") : '<span class="text-sm text-muted">Sin asignar todavía</span>'}
                </div>
              </div>

              <div class="row">
                <a href="/entrenamientos/${encodeURIComponent(w.id)}" data-link class="btn btn--secondary btn--sm">Ver detalle</a>
                <a href="/entrenamientos/${encodeURIComponent(w.id)}/asignaciones" data-link class="btn btn--secondary btn--sm">${ICONS.send} Asignar</a>
                <a href="/entrenamientos/${encodeURIComponent(w.id)}/registros" data-link class="btn btn--secondary btn--sm">${ICONS.barChart} Registros</a>
                ${
                  locked
                    ? `<button type="button" class="btn btn--secondary btn--sm" disabled title="No se puede editar un entrenamiento en historial">${ICONS.edit} Editar</button>
                       <button type="button" class="btn btn--danger btn--sm" disabled title="No se puede eliminar un entrenamiento en historial">${ICONS.trash} Eliminar</button>`
                    : `<a href="/entrenamientos/${encodeURIComponent(w.id)}/editar" data-link class="btn btn--secondary btn--sm">${ICONS.edit} Editar</a>
                       <button type="button" class="btn btn--danger btn--sm" data-del-workout="${escapeHtml(w.id)}" data-del-title="${escapeHtml(title)}">${ICONS.trash} Eliminar</button>`
                }
              </div>
            </article>
          `;
        })
        .join("");

      listRegion.querySelectorAll("[data-del-workout]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const wId = btn.dataset.delWorkout;
          const wTitle = btn.dataset.delTitle;
          const ok = await confirmDialog({
            title: "Eliminar entrenamiento",
            message: `¿Seguro que quieres eliminar "${wTitle}"?`,
            warningText: "Esta acción no se puede deshacer.",
            confirmLabel: "Eliminar",
            confirmVariant: "danger"
          });
          if (!ok) return;

          try {
            await api.eliminarEntrenamiento(wId);
            showToast("Entrenamiento eliminado.", "success");
            load();
          } catch (err) {
            showToast(err.message, "danger");
          }
        });
      });
    } catch (err) {
      listRegion.innerHTML = renderErrorState(err);
      listRegion.querySelector("[data-retry-view]")?.addEventListener("click", load);
    }
  }

  await load();
}

/* ==========================================================================
   Vista 8: Panel de asignaciones (/entrenamientos/:id/asignaciones)
   ========================================================================== */
export async function renderAssignmentsView(container, ctx, params) {
  const id = params.id;
  const miUsuario = state.user?.nombre_usuario || "";

  async function load() {
    container.innerHTML = `<div class="page-container">${renderLoading("Cargando asignaciones…")}</div>`;

    try {
      const [detail, createdList, rels, gruposList] = await Promise.all([
        api.detalleEntrenamiento(id),
        api.listarEntrenamientos(),
        api.listarEntrenadores(),
        api.listarGrupos()
      ]);

      const createdEntry = (createdList || []).find((w) => String(w.id) === String(id)) || {
        grupos: detail.grupos || [],
        usuarios: detail.usuarios || []
      };

      const assignedGroups = Array.isArray(createdEntry.grupos) ? createdEntry.grupos : [];
      const assignedUsers = Array.isArray(createdEntry.usuarios) ? createdEntry.usuarios : [];

      const myAthletes = (rels?.deportistas || []).map((d) =>
        typeof d === "string" ? d : d.deportista || d.nombre_usuario
      ).filter(Boolean);

      const assignableGroups = (gruposList || []).filter(
        (g) => g.mi_rol === "ENTRENADOR" || g.mi_rol === "ADMINISTRADOR"
      );

      const locked = isWorkoutHistoryLocked({
        ...detail,
        grupos: assignedGroups,
        usuarios: assignedUsers
      });

      const title = detail.titulo || `Entrenamiento de ${detail.disciplina}`;

      container.innerHTML = `
        <div class="page-container">
          <div class="row-between">
            <a href="/entrenamientos/${encodeURIComponent(id)}" data-link class="btn btn--ghost btn--sm">
              ${ICONS.arrowLeft} Volver al detalle
            </a>
            ${locked ? renderStatusPill("locked", "Historial bloqueado (no desasignable)", ICONS.lock) : ""}
          </div>

          <header class="page-header">
            <span class="page-kicker">Asignaciones</span>
            <h1 class="page-title">${escapeHtml(title)}</h1>
            <div class="row">
              ${renderSportBadge(detail.disciplina)}
              <span class="chip tabular">${ICONS.calendar} ${escapeHtml(formatDateReadable(detail.fecha_programada, { withYear: true }))}</span>
            </div>
          </header>

          <div id="assign-alert"></div>

          <section class="grid-2">
            <!-- Asignar a mí mismo o deportista -->
            <div class="card stack-md">
              <h2 class="section-subheading">Asignar a deportista</h2>
              <div>
                <button
                  type="button"
                  id="btn-assign-self"
                  class="btn btn--secondary btn--block"
                  ${assignedUsers.includes(miUsuario) ? "disabled" : ""}
                >
                  ${ICONS.user} ${assignedUsers.includes(miUsuario) ? "Ya asignado a mí mismo" : `Asignármelo a mí (${escapeHtml(miUsuario)})`}
                </button>
              </div>
              <hr class="divider">
              <form id="form-assign-athlete" class="stack-sm">
                <div class="form-group">
                  <label class="form-label" for="sel-athlete">Deportista autorizado</label>
                  <select id="sel-athlete" class="select" ${myAthletes.length === 0 ? "disabled" : ""}>
                    ${
                      myAthletes.length === 0
                        ? '<option value="">No tienes deportistas autorizados</option>'
                        : `<option value="">Selecciona un deportista…</option>${myAthletes
                            .map((u) => `<option value="${escapeHtml(u)}" ${assignedUsers.includes(u) ? "disabled" : ""}>${escapeHtml(u)}${assignedUsers.includes(u) ? " (ya asignado)" : ""}</option>`)
                            .join("")}`
                    }
                  </select>
                </div>
                <button type="submit" class="btn btn--primary btn--sm" ${myAthletes.length === 0 ? "disabled" : ""}>
                  ${ICONS.send} Asignar deportista
                </button>
              </form>
            </div>

            <!-- Asignar a grupo -->
            <div class="card stack-md">
              <h2 class="section-subheading">Asignar a grupo</h2>
              <p class="text-sm text-muted">Solo aparecen los grupos donde tienes rol de <strong>Entrenador</strong> o <strong>Administrador</strong>.</p>
              <form id="form-assign-group" class="stack-sm">
                <div class="form-group">
                  <label class="form-label" for="sel-group">Grupo</label>
                  <select id="sel-group" class="select" ${assignableGroups.length === 0 ? "disabled" : ""}>
                    ${
                      assignableGroups.length === 0
                        ? '<option value="">No administras ni entrenas ningún grupo</option>'
                        : `<option value="">Selecciona un grupo…</option>${assignableGroups
                            .map((g) => `<option value="${escapeHtml(g.nombre_grupo)}" ${assignedGroups.includes(g.nombre_grupo) ? "disabled" : ""}>${escapeHtml(g.nombre_grupo)} (${escapeHtml(g.mi_rol)})${assignedGroups.includes(g.nombre_grupo) ? " — asignado" : ""}</option>`)
                            .join("")}`
                    }
                  </select>
                </div>
                <button type="submit" class="btn btn--primary btn--sm" ${assignableGroups.length === 0 ? "disabled" : ""}>
                  ${ICONS.users} Asignar grupo
                </button>
              </form>
            </div>
          </section>

          <section class="card stack-md">
            <div class="row-between">
              <h2 class="section-heading">Asignaciones actuales</h2>
              <span class="text-sm text-muted tabular">${assignedGroups.length + assignedUsers.length} total</span>
            </div>

            ${
              locked
                ? renderInlineAlert("Como este entrenamiento es para hoy o una fecha pasada, ya es historial y no se puede desasignar.", "warning")
                : ""
            }

            ${
              assignedGroups.length === 0 && assignedUsers.length === 0
                ? '<p class="text-muted">Este entrenamiento aún no está asignado a ningún grupo ni deportista.</p>'
                : `
                  <div class="stack-sm">
                    ${assignedGroups
                      .map(
                        (g) => `
                          <div class="list-item">
                            <div class="row">
                              <span class="chip chip--group">Grupo</span>
                              <strong>${escapeHtml(g)}</strong>
                            </div>
                            <button
                              type="button"
                              class="btn btn--danger btn--sm"
                              data-unassign-group="${escapeHtml(g)}"
                              ${locked ? "disabled" : ""}
                            >
                              Desasignar
                            </button>
                          </div>
                        `
                      )
                      .join("")}
                    ${assignedUsers
                      .map(
                        (u) => `
                          <div class="list-item">
                            <div class="row">
                              <span class="chip chip--user">Deportista</span>
                              <strong>${escapeHtml(u)}${u === miUsuario ? " (tú)" : ""}</strong>
                            </div>
                            <button
                              type="button"
                              class="btn btn--danger btn--sm"
                              data-unassign-user="${escapeHtml(u)}"
                              ${locked ? "disabled" : ""}
                            >
                              Desasignar
                            </button>
                          </div>
                        `
                      )
                      .join("")}
                  </div>
                `
            }
          </section>
        </div>
      `;

      const alertBox = container.querySelector("#assign-alert");

      async function doAssign(payload, label) {
        alertBox.innerHTML = "";
        try {
          await api.asignarEntrenamiento(id, payload);
          showToast(`Asignado a ${label}.`, "success");
          load();
        } catch (err) {
          alertBox.innerHTML = renderInlineAlert(err.message, "danger");
        }
      }

      container.querySelector("#btn-assign-self")?.addEventListener("click", () => {
        doAssign({ destinatario: miUsuario }, miUsuario);
      });

      container.querySelector("#form-assign-athlete")?.addEventListener("submit", (e) => {
        e.preventDefault();
        const target = container.querySelector("#sel-athlete").value;
        if (!target) return;
        doAssign({ destinatario: target }, target);
      });

      container.querySelector("#form-assign-group")?.addEventListener("submit", (e) => {
        e.preventDefault();
        const target = container.querySelector("#sel-group").value;
        if (!target) return;
        doAssign({ grupo: target }, `grupo "${target}"`);
      });

      container.querySelectorAll("[data-unassign-group]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const g = btn.dataset.unassignGroup;
          const ok = await confirmDialog({
            title: "Desasignar grupo",
            message: `¿Quitar este entrenamiento del grupo "${g}"?`,
            confirmLabel: "Desasignar",
            confirmVariant: "danger"
          });
          if (!ok) return;
          try {
            await api.desasignarEntrenamiento(id, { grupo: g });
            showToast(`Grupo "${g}" desasignado.`, "success");
            load();
          } catch (err) {
            alertBox.innerHTML = renderInlineAlert(err.message, "danger");
          }
        });
      });

      container.querySelectorAll("[data-unassign-user]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const u = btn.dataset.unassignUser;
          const ok = await confirmDialog({
            title: "Desasignar deportista",
            message: `¿Quitar este entrenamiento a "${u}"?`,
            confirmLabel: "Desasignar",
            confirmVariant: "danger"
          });
          if (!ok) return;
          try {
            await api.desasignarEntrenamiento(id, { usuario: u });
            showToast(`Deportista "${u}" desasignado.`, "success");
            load();
          } catch (err) {
            alertBox.innerHTML = renderInlineAlert(err.message, "danger");
          }
        });
      });
    } catch (err) {
      container.innerHTML = `<div class="page-container">${renderErrorState(err)}</div>`;
      container.querySelector("[data-retry-view]")?.addEventListener("click", load);
    }
  }

  await load();
}

/* ==========================================================================
   Vista 9: Seguimiento de registros de un entrenamiento (/entrenamientos/:id/registros)
   ========================================================================== */
export async function renderWorkoutRecordsView(container, ctx, params) {
  const id = params.id;

  async function load() {
    container.innerHTML = `<div class="page-container">${renderLoading("Cargando registros de deportistas…")}</div>`;

    try {
      const [detail, registros] = await Promise.all([
        api.detalleEntrenamiento(id),
        api.listarRegistrosEntrenamiento(id)
      ]);

      const list = Array.isArray(registros) ? registros : [];
      const completed = list.filter((r) => r.completado === true);
      const notCompleted = list.filter((r) => r.completado === false);
      const rpeVals = completed.map((r) => r.esfuerzo).filter((v) => v != null);
      const avgRpe = rpeVals.length
        ? (rpeVals.reduce((a, b) => a + Number(b), 0) / rpeVals.length).toFixed(1).replace(".", ",")
        : "—";

      const title = detail.titulo || `Entrenamiento de ${detail.disciplina}`;

      container.innerHTML = `
        <div class="page-container">
          <div class="row-between">
            <a href="/entrenamientos/${encodeURIComponent(id)}" data-link class="btn btn--ghost btn--sm">
              ${ICONS.arrowLeft} Volver al detalle
            </a>
            <a href="/entrenamientos/${encodeURIComponent(id)}/asignaciones" data-link class="btn btn--secondary btn--sm">
              ${ICONS.send} Gestionar asignaciones
            </a>
          </div>

          <header class="page-header">
            <span class="page-kicker">Seguimiento</span>
            <h1 class="page-title">${escapeHtml(title)}</h1>
            <div class="row">
              ${renderSportBadge(detail.disciplina)}
              <span class="chip tabular">${ICONS.calendar} ${escapeHtml(formatDateReadable(detail.fecha_programada, { withYear: true }))}</span>
            </div>
          </header>

          <section class="grid-4">
            <div class="metric-box">
              <span class="metric-label">Registros</span>
              <span class="metric-value">${list.length}</span>
            </div>
            <div class="metric-box">
              <span class="metric-label">Completados</span>
              <span class="metric-value text-accent">${completed.length}</span>
            </div>
            <div class="metric-box">
              <span class="metric-label">No completados</span>
              <span class="metric-value text-danger">${notCompleted.length}</span>
            </div>
            <div class="metric-box">
              <span class="metric-label">RPE medio</span>
              <span class="metric-value">${avgRpe}</span>
            </div>
          </section>

          ${
            list.length === 0
              ? renderEmptyState({
                  icon: ICONS.barChart,
                  title: "Aún no hay registros",
                  description: "Ningún deportista ha registrado todavía la realización de este entrenamiento."
                })
              : `
                <section class="table-wrap">
                  <table class="data-table">
                    <thead>
                      <tr>
                        <th>Deportista</th>
                        <th>Estado</th>
                        <th>Fecha realización</th>
                        <th>Distancia</th>
                        <th>Esfuerzo</th>
                        <th>Comentario</th>
                        <th>Registrado en</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${list
                        .map((r) => {
                          const athleteName = r.deportista || r.nombre_usuario || r.usuario || "Usuario eliminado";
                          return `
                            <tr>
                              <td><strong>${escapeHtml(athleteName)}</strong></td>
                              <td>
                                ${
                                  r.completado
                                    ? renderStatusPill("done", "Completado", ICONS.check)
                                    : renderStatusPill("not-done", "No completado", ICONS.xCircle)
                                }
                              </td>
                              <td class="tabular">${r.fecha_realizacion ? escapeHtml(formatDateReadable(r.fecha_realizacion, { withYear: true })) : "—"}</td>
                              <td class="tabular">${r.distancia_km != null ? escapeHtml(formatDistanceKm(r.distancia_km)) : "—"}</td>
                              <td class="tabular">${r.esfuerzo != null ? `${escapeHtml(r.esfuerzo)} / 10` : "—"}</td>
                              <td>${r.comentario ? escapeHtml(r.comentario) : '<span class="text-muted">—</span>'}</td>
                              <td class="tabular text-muted text-sm">${escapeHtml(formatTimestamp(r.registrado_en))}</td>
                            </tr>
                          `;
                        })
                        .join("")}
                    </tbody>
                  </table>
                </section>
              `
          }
        </div>
      `;
    } catch (err) {
      container.innerHTML = `<div class="page-container">${renderErrorState(err)}</div>`;
      container.querySelector("[data-retry-view]")?.addEventListener("click", load);
    }
  }

  await load();
}

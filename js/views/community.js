/**
 * Vistas 11, 12 y 13 (Comunidad):
 * - Vista 11: Mis grupos (/grupos)
 * - Vista 12: Entrenadores y deportistas (/entrenadores)
 * - Vista 13: Buzón de peticiones (/peticiones)
 */

import { api } from "../api.js";
import { state, setPendingRequestsCount } from "../state.js";
import { escapeHtml, formatTimestamp, ICONS } from "../utils.js";
import {
  renderLoading,
  renderErrorState,
  renderEmptyState,
  renderInlineAlert,
  openModal,
  confirmDialog,
  showToast
} from "../ui.js";

/* ==========================================================================
   Vista 11: Mis grupos (/grupos)
   ========================================================================== */
export async function renderGroupsView(container, ctx) {
  const miUsuario = state.user?.nombre_usuario || "";

  function openCreateGroupModal() {
    openModal({
      title: "Crear nuevo grupo",
      size: "sm",
      bodyHtml: `
        <div id="cg-alert"></div>
        <form id="cg-form" class="stack-md" novalidate>
          <div class="form-group">
            <label class="form-label" for="cg-name">Nombre del grupo <span class="form-label-req">*</span></label>
            <input id="cg-name" name="nombre_grupo" class="input" type="text" required placeholder="ej. Club Piragua Norte">
          </div>
          <div class="form-group">
            <label class="form-label" for="cg-desc">Descripción (opcional)</label>
            <textarea id="cg-desc" name="descripcion" class="textarea" placeholder="Objetivo, categoría o temporada del grupo…"></textarea>
          </div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn--secondary" data-cg-cancel>Cancelar</button>
        <button type="submit" form="cg-form" id="cg-submit" class="btn btn--primary">Crear grupo</button>
      `,
      onMount(dialog, close) {
        dialog.querySelector("[data-cg-cancel]").addEventListener("click", close);
        const form = dialog.querySelector("#cg-form");
        const alertBox = dialog.querySelector("#cg-alert");
        const submitBtn = dialog.querySelector("#cg-submit");

        form.addEventListener("submit", async (e) => {
          e.preventDefault();
          alertBox.innerHTML = "";
          const nombre_grupo = form.nombre_grupo.value.trim();
          const descripcion = form.descripcion.value.trim();
          if (!nombre_grupo) {
            alertBox.innerHTML = renderInlineAlert("Introduce un nombre para el grupo.", "warning");
            return;
          }
          const payload = { nombre_grupo };
          if (descripcion) payload.descripcion = descripcion;

          submitBtn.disabled = true;
          try {
            await api.crearGrupo(payload);
            close();
            showToast(`Grupo "${nombre_grupo}" creado.`, "success");
            load();
          } catch (err) {
            submitBtn.disabled = false;
            alertBox.innerHTML = renderInlineAlert(err.message, "danger");
          }
        });
      }
    });
  }

  function openJoinRequestModal() {
    openModal({
      title: "Solicitar unirme a un grupo",
      size: "sm",
      bodyHtml: `
        <div id="jr-alert"></div>
        <form id="jr-form" class="stack-md" novalidate>
          <p class="text-sm text-secondary">Escribe el nombre exacto del grupo. Un administrador del grupo deberá aceptar tu solicitud.</p>
          <div class="form-group">
            <label class="form-label" for="jr-group">Nombre del grupo <span class="form-label-req">*</span></label>
            <input id="jr-group" name="grupo" class="input" type="text" required placeholder="ej. Club Piragua Norte">
          </div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn--secondary" data-jr-cancel>Cancelar</button>
        <button type="submit" form="jr-form" id="jr-submit" class="btn btn--primary">Enviar solicitud</button>
      `,
      onMount(dialog, close) {
        dialog.querySelector("[data-jr-cancel]").addEventListener("click", close);
        const form = dialog.querySelector("#jr-form");
        const alertBox = dialog.querySelector("#jr-alert");
        const submitBtn = dialog.querySelector("#jr-submit");

        form.addEventListener("submit", async (e) => {
          e.preventDefault();
          alertBox.innerHTML = "";
          const grupo = form.grupo.value.trim();
          if (!grupo) {
            alertBox.innerHTML = renderInlineAlert("Introduce el nombre del grupo.", "warning");
            return;
          }
          submitBtn.disabled = true;
          try {
            await api.crearPeticionGrupo(grupo, { nombre_usuario: miUsuario });
            close();
            showToast(`Solicitud enviada al grupo "${grupo}".`, "success");
          } catch (err) {
            submitBtn.disabled = false;
            alertBox.innerHTML = renderInlineAlert(err.message, "danger");
          }
        });
      }
    });
  }

  function openInviteModal(groupName) {
    openModal({
      title: `Invitar usuario a "${groupName}"`,
      size: "sm",
      bodyHtml: `
        <div id="inv-alert"></div>
        <form id="inv-form" class="stack-md" novalidate>
          <div class="form-group">
            <label class="form-label" for="inv-user">Nombre de usuario <span class="form-label-req">*</span></label>
            <input id="inv-user" name="nombre_usuario" class="input" type="text" required placeholder="nombre_usuario">
          </div>
          <div class="form-group">
            <label class="form-label" for="inv-rol">Rol inicial</label>
            <select id="inv-rol" name="rol" class="select">
              <option value="DEPORTISTA">DEPORTISTA</option>
              <option value="ENTRENADOR">ENTRENADOR</option>
              <option value="ADMINISTRADOR">ADMINISTRADOR</option>
            </select>
          </div>
        </form>
      `,
      footerHtml: `
        <button type="button" class="btn btn--secondary" data-inv-cancel>Cancelar</button>
        <button type="submit" form="inv-form" id="inv-submit" class="btn btn--primary">Enviar invitación</button>
      `,
      onMount(dialog, close) {
        dialog.querySelector("[data-inv-cancel]").addEventListener("click", close);
        const form = dialog.querySelector("#inv-form");
        const alertBox = dialog.querySelector("#inv-alert");
        const submitBtn = dialog.querySelector("#inv-submit");

        form.addEventListener("submit", async (e) => {
          e.preventDefault();
          alertBox.innerHTML = "";
          const nombre_usuario = form.nombre_usuario.value.trim();
          const rol = form.rol.value;
          if (!nombre_usuario) {
            alertBox.innerHTML = renderInlineAlert("Indica el nombre de usuario a invitar.", "warning");
            return;
          }
          submitBtn.disabled = true;
          try {
            await api.crearPeticionGrupo(groupName, { nombre_usuario, rol });
            close();
            showToast(`Invitación enviada a "${nombre_usuario}".`, "success");
          } catch (err) {
            submitBtn.disabled = false;
            alertBox.innerHTML = renderInlineAlert(err.message, "danger");
          }
        });
      }
    });
  }

  async function load() {
    container.innerHTML = `
      <div class="page-container">
        <header class="page-header">
          <div class="page-header-top">
            <div>
              <span class="page-kicker">Comunidad</span>
              <h1 class="page-title">Mis grupos</h1>
              <p class="page-subtitle">Organiza clubes, equipos y roles de entrenamiento.</p>
            </div>
            <div class="page-actions">
              <button type="button" id="btn-join-group" class="btn btn--secondary">${ICONS.send} Solicitar unirme</button>
              <button type="button" id="btn-create-group" class="btn btn--primary">${ICONS.plus} Crear grupo</button>
            </div>
          </div>
        </header>

        <section id="groups-list" class="stack-md">
          ${renderLoading("Cargando tus grupos…")}
        </section>
      </div>
    `;

    container.querySelector("#btn-create-group").addEventListener("click", openCreateGroupModal);
    container.querySelector("#btn-join-group").addEventListener("click", openJoinRequestModal);

    const listEl = container.querySelector("#groups-list");
    try {
      const grupos = (await api.listarGrupos()) || [];

      if (grupos.length === 0) {
        listEl.innerHTML = renderEmptyState({
          icon: ICONS.users,
          title: "No perteneces a ningún grupo",
          description: "Crea un grupo nuevo para entrenar con tus deportistas o envía una solicitud a un grupo existente.",
          actionHtml: `
            <button type="button" id="empty-create-group" class="btn btn--primary">${ICONS.plus} Crear grupo</button>
            <button type="button" id="empty-join-group" class="btn btn--secondary">Solicitar unirme</button>
          `
        });
        listEl.querySelector("#empty-create-group")?.addEventListener("click", openCreateGroupModal);
        listEl.querySelector("#empty-join-group")?.addEventListener("click", openJoinRequestModal);
        return;
      }

      listEl.innerHTML = grupos
        .map((g) => {
          const miembros = Array.isArray(g.miembros) ? g.miembros : [];
          const isAdmin = g.mi_rol === "ADMINISTRADOR";
          const creatorMember = miembros.find((m) => m.es_creador === true);
          const amICreator = Boolean(creatorMember && creatorMember.nombre_usuario === miUsuario);
          // Puede borrar el grupo el creador, o cualquier administrador si el creador ya no está en el grupo
          const canDeleteGroup = isAdmin && (amICreator || !creatorMember);

          return `
            <article class="card stack-md">
              <div class="row-between">
                <div>
                  <div class="row">
                    <h2 class="section-heading">${escapeHtml(g.nombre_grupo)}</h2>
                    <span class="chip chip--group">Mi rol: ${escapeHtml(g.mi_rol)}</span>
                  </div>
                  ${g.descripcion ? `<p class="text-secondary text-sm" style="margin-top:4px;">${escapeHtml(g.descripcion)}</p>` : ""}
                </div>
                <div class="row">
                  ${isAdmin ? `<button type="button" class="btn btn--primary btn--sm" data-invite-group="${escapeHtml(g.nombre_grupo)}">${ICONS.plus} Invitar usuario</button>` : ""}
                  <button type="button" class="btn btn--secondary btn--sm" data-leave-group="${escapeHtml(g.nombre_grupo)}">Salir del grupo</button>
                  ${canDeleteGroup ? `<button type="button" class="btn btn--danger btn--sm" data-delete-group="${escapeHtml(g.nombre_grupo)}">${ICONS.trash} Borrar grupo</button>` : ""}
                </div>
              </div>

              <div class="table-wrap">
                <table class="data-table">
                  <thead>
                    <tr>
                      <th>Usuario</th>
                      <th>Rol</th>
                      ${isAdmin ? "<th>Acciones de administración</th>" : ""}
                    </tr>
                  </thead>
                  <tbody>
                    ${miembros
                      .map((m) => {
                        const isSelf = m.nombre_usuario === miUsuario;
                        const isCreator = m.es_creador === true;
                        const disableRoleChange = isCreator && !isSelf;
                        const disableKick = isCreator || isSelf;

                        return `
                          <tr>
                            <td>
                              <div class="row">
                                <strong>${escapeHtml(m.nombre_usuario)}</strong>
                                ${isSelf ? '<span class="chip">Tú</span>' : ""}
                                ${isCreator ? '<span class="chip chip--creator">Creador</span>' : ""}
                              </div>
                            </td>
                            <td>
                              ${
                                isAdmin
                                  ? `
                                    <select
                                      class="select"
                                      style="min-height:38px;max-width:200px;"
                                      data-change-role-group="${escapeHtml(g.nombre_grupo)}"
                                      data-change-role-user="${escapeHtml(m.nombre_usuario)}"
                                      ${disableRoleChange ? "disabled" : ""}
                                      aria-label="Rol de ${escapeHtml(m.nombre_usuario)}"
                                    >
                                      <option value="ADMINISTRADOR" ${m.rol === "ADMINISTRADOR" ? "selected" : ""}>ADMINISTRADOR</option>
                                      <option value="ENTRENADOR" ${m.rol === "ENTRENADOR" ? "selected" : ""}>ENTRENADOR</option>
                                      <option value="DEPORTISTA" ${m.rol === "DEPORTISTA" ? "selected" : ""}>DEPORTISTA</option>
                                    </select>
                                  `
                                  : `<span class="chip">${escapeHtml(m.rol)}</span>`
                              }
                            </td>
                            ${
                              isAdmin
                                ? `
                                  <td>
                                    <button
                                      type="button"
                                      class="btn btn--danger btn--sm"
                                      data-kick-group="${escapeHtml(g.nombre_grupo)}"
                                      data-kick-user="${escapeHtml(m.nombre_usuario)}"
                                      ${disableKick ? "disabled" : ""}
                                    >
                                      Expulsar
                                    </button>
                                  </td>
                                `
                                : ""
                            }
                          </tr>
                        `;
                      })
                      .join("")}
                  </tbody>
                </table>
              </div>
            </article>
          `;
        })
        .join("");

      // Invitar
      listEl.querySelectorAll("[data-invite-group]").forEach((btn) => {
        btn.addEventListener("click", () => openInviteModal(btn.dataset.inviteGroup));
      });

      // Salir del grupo
      listEl.querySelectorAll("[data-leave-group]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const groupName = btn.dataset.leaveGroup;
          const ok = await confirmDialog({
            title: `Salir de "${groupName}"`,
            message: `¿Seguro que quieres abandonar el grupo "${groupName}"?`,
            warningText: "Perderás acceso a los entrenamientos futuros asignados al grupo, pero conservarás tu historial de entrenamientos pasados.",
            confirmLabel: "Salir del grupo",
            confirmVariant: "danger"
          });
          if (!ok) return;
          try {
            await api.eliminarMiembroGrupo(groupName, miUsuario);
            showToast(`Has salido del grupo "${groupName}".`, "success");
            load();
          } catch (err) {
            showToast(err.message, "danger");
          }
        });
      });

      // Borrar grupo
      listEl.querySelectorAll("[data-delete-group]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const groupName = btn.dataset.deleteGroup;
          const ok = await confirmDialog({
            title: `Borrar grupo "${groupName}"`,
            message: `¿Seguro que deseas eliminar permanentemente el grupo "${groupName}"?`,
            warningText: "Esta acción eliminará el grupo y sus peticiones pendientes.",
            confirmLabel: "Borrar grupo",
            confirmVariant: "danger"
          });
          if (!ok) return;
          try {
            await api.borrarGrupo(groupName);
            showToast(`Grupo "${groupName}" eliminado.`, "success");
            load();
          } catch (err) {
            showToast(err.message, "danger");
          }
        });
      });

      // Cambiar rol
      listEl.querySelectorAll("[data-change-role-group]").forEach((sel) => {
        sel.addEventListener("change", async () => {
          const groupName = sel.dataset.changeRoleGroup;
          const user = sel.dataset.changeRoleUser;
          const rol = sel.value;
          try {
            await api.cambiarRolMiembro(groupName, user, rol);
            showToast(`Rol de "${user}" actualizado a ${rol}.`, "success");
            load();
          } catch (err) {
            showToast(err.message, "danger");
            load();
          }
        });
      });

      // Expulsar miembro
      listEl.querySelectorAll("[data-kick-group]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const groupName = btn.dataset.kickGroup;
          const user = btn.dataset.kickUser;
          const ok = await confirmDialog({
            title: `Expulsar a "${user}"`,
            message: `¿Seguro que quieres expulsar a "${user}" del grupo "${groupName}"?`,
            confirmLabel: "Expulsar",
            confirmVariant: "danger"
          });
          if (!ok) return;
          try {
            await api.eliminarMiembroGrupo(groupName, user);
            showToast(`"${user}" expulsado del grupo.`, "success");
            load();
          } catch (err) {
            showToast(err.message, "danger");
          }
        });
      });
    } catch (err) {
      listEl.innerHTML = renderErrorState(err);
      listEl.querySelector("[data-retry-view]")?.addEventListener("click", load);
    }
  }

  await load();
}

/* ==========================================================================
   Vista 12: Entrenadores y deportistas (/entrenadores)
   ========================================================================== */
let coachesTab = "entrenadores"; // "entrenadores" | "deportistas"

export async function renderCoachesView(container) {
  const miUsuario = state.user?.nombre_usuario || "";

  async function load() {
    container.innerHTML = `
      <div class="page-container">
        <header class="page-header">
          <span class="page-kicker">Relaciones individuales</span>
          <h1 class="page-title">Entrenadores y deportistas</h1>
          <p class="page-subtitle">Autoriza entrenadores para que te asignen sesiones o gestiona tus deportistas.</p>
        </header>

        <div class="tabs" role="tablist">
          <button type="button" class="tab-btn ${coachesTab === "entrenadores" ? "is-active" : ""}" data-coach-tab="entrenadores">Mis entrenadores</button>
          <button type="button" class="tab-btn ${coachesTab === "deportistas" ? "is-active" : ""}" data-coach-tab="deportistas">Mis deportistas</button>
        </div>

        <div id="coaches-alert"></div>
        <section id="coaches-content" class="stack-md">
          ${renderLoading("Cargando relaciones…")}
        </section>
      </div>
    `;

    container.querySelectorAll("[data-coach-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        coachesTab = btn.dataset.coachTab;
        load();
      });
    });

    const contentEl = container.querySelector("#coaches-content");
    const alertBox = container.querySelector("#coaches-alert");

    try {
      const data = (await api.listarEntrenadores()) || { entrenadores: [], deportistas: [] };
      const entrenadores = (data.entrenadores || []).map((x) =>
        typeof x === "string" ? x : x.entrenador || x.nombre_usuario
      ).filter(Boolean);
      const deportistas = (data.deportistas || []).map((x) =>
        typeof x === "string" ? x : x.deportista || x.nombre_usuario
      ).filter(Boolean);

      if (coachesTab === "entrenadores") {
        contentEl.innerHTML = `
          <section class="card stack-md">
            <h2 class="section-subheading">Solicitar entrenador</h2>
            <p class="text-sm text-secondary">Envía una petición para que un entrenador pueda asignarte entrenamientos y ver tus registros.</p>
            <form id="form-req-coach" class="form-row">
              <div class="form-group">
                <label class="form-label" for="inp-coach-user">Usuario del entrenador</label>
                <input id="inp-coach-user" name="entrenador" class="input" type="text" required placeholder="ej. carlos_coach">
              </div>
              <div class="form-group" style="justify-content:flex-end;">
                <button type="submit" class="btn btn--primary">${ICONS.send} Enviar solicitud</button>
              </div>
            </form>
          </section>

          <section class="card stack-md">
            <div class="row-between">
              <h2 class="section-subheading">Entrenadores autorizados</h2>
              <span class="text-sm text-muted tabular">${entrenadores.length}</span>
            </div>
            ${
              entrenadores.length === 0
                ? '<p class="text-muted">Aún no tienes entrenadores individuales autorizados.</p>'
                : `
                  <div class="stack-sm">
                    ${entrenadores
                      .map(
                        (coach) => `
                          <div class="list-item">
                            <div class="row">
                              <span class="chip chip--accent">Entrenador</span>
                              <strong>${escapeHtml(coach)}</strong>
                            </div>
                            <button type="button" class="btn btn--danger btn--sm" data-end-rel="${escapeHtml(coach)}::${escapeHtml(miUsuario)}">
                              Finalizar relación
                            </button>
                          </div>
                        `
                      )
                      .join("")}
                  </div>
                `
            }
          </section>
        `;

        contentEl.querySelector("#form-req-coach").addEventListener("submit", async (e) => {
          e.preventDefault();
          alertBox.innerHTML = "";
          const entrenador = e.target.entrenador.value.trim();
          if (!entrenador) return;
          try {
            await api.crearPeticionEntrenador({ deportista: miUsuario, entrenador });
            showToast(`Solicitud enviada al entrenador "${entrenador}".`, "success");
            e.target.reset();
          } catch (err) {
            alertBox.innerHTML = renderInlineAlert(err.message, "danger");
          }
        });
      } else {
        contentEl.innerHTML = `
          <section class="card stack-md">
            <h2 class="section-subheading">Ofrecerme como entrenador</h2>
            <p class="text-sm text-secondary">Envía una petición a un deportista para poder planificar y seguir sus sesiones.</p>
            <form id="form-offer-coach" class="form-row">
              <div class="form-group">
                <label class="form-label" for="inp-athlete-user">Usuario del deportista</label>
                <input id="inp-athlete-user" name="deportista" class="input" type="text" required placeholder="ej. ana_runner">
              </div>
              <div class="form-group" style="justify-content:flex-end;">
                <button type="submit" class="btn btn--primary">${ICONS.send} Enviar ofrecimiento</button>
              </div>
            </form>
          </section>

          <section class="card stack-md">
            <div class="row-between">
              <h2 class="section-subheading">Deportistas a mi cargo</h2>
              <span class="text-sm text-muted tabular">${deportistas.length}</span>
            </div>
            ${
              deportistas.length === 0
                ? '<p class="text-muted">Todavía no tienes deportistas individuales asignados.</p>'
                : `
                  <div class="stack-sm">
                    ${deportistas
                      .map(
                        (athlete) => `
                          <div class="list-item">
                            <div class="row">
                              <span class="chip chip--user">Deportista</span>
                              <strong>${escapeHtml(athlete)}</strong>
                            </div>
                            <button type="button" class="btn btn--danger btn--sm" data-end-rel="${escapeHtml(miUsuario)}::${escapeHtml(athlete)}">
                              Finalizar relación
                            </button>
                          </div>
                        `
                      )
                      .join("")}
                  </div>
                `
            }
          </section>
        `;

        contentEl.querySelector("#form-offer-coach").addEventListener("submit", async (e) => {
          e.preventDefault();
          alertBox.innerHTML = "";
          const deportista = e.target.deportista.value.trim();
          if (!deportista) return;
          try {
            await api.crearPeticionEntrenador({ deportista, entrenador: miUsuario });
            showToast(`Petición enviada al deportista "${deportista}".`, "success");
            e.target.reset();
          } catch (err) {
            alertBox.innerHTML = renderInlineAlert(err.message, "danger");
          }
        });
      }

      // Finalizar relación
      contentEl.querySelectorAll("[data-end-rel]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const [entrenador, deportista] = btn.dataset.endRel.split("::");
          const ok = await confirmDialog({
            title: "Finalizar relación",
            message: `¿Seguro que quieres finalizar la relación entre el entrenador "${entrenador}" y el deportista "${deportista}"?`,
            confirmLabel: "Finalizar relación",
            confirmVariant: "danger"
          });
          if (!ok) return;
          try {
            await api.finalizarRelacionEntrenador(entrenador, deportista);
            showToast("Relación finalizada.", "success");
            load();
          } catch (err) {
            alertBox.innerHTML = renderInlineAlert(err.message, "danger");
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

/* ==========================================================================
   Vista 13: Buzón de peticiones (/peticiones)
   ========================================================================== */
let requestsTab = "recibidas"; // "recibidas" | "enviadas"

export async function renderRequestsView(container) {
  async function load() {
    container.innerHTML = `
      <div class="page-container">
        <header class="page-header">
          <span class="page-kicker">Buzón bidireccional</span>
          <h1 class="page-title">Peticiones</h1>
          <p class="page-subtitle">Acepta, rechaza o cancela invitaciones de grupos y solicitudes de entrenadores.</p>
        </header>

        <div class="tabs" role="tablist">
          <button type="button" class="tab-btn ${requestsTab === "recibidas" ? "is-active" : ""}" data-req-tab="recibidas">Recibidas</button>
          <button type="button" class="tab-btn ${requestsTab === "enviadas" ? "is-active" : ""}" data-req-tab="enviadas">Enviadas</button>
        </div>

        <div id="req-alert"></div>
        <section id="req-content" class="stack-md">
          ${renderLoading("Cargando peticiones…")}
        </section>
      </div>
    `;

    container.querySelectorAll("[data-req-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        requestsTab = btn.dataset.reqTab;
        load();
      });
    });

    const contentEl = container.querySelector("#req-content");
    const alertBox = container.querySelector("#req-alert");

    try {
      const [recibidas, enviadas] = await Promise.all([
        api.peticionesRecibidas(),
        api.peticionesEnviadas()
      ]);

      const recGrupos = recibidas?.grupos || [];
      const recEntr = recibidas?.entrenadores || [];
      setPendingRequestsCount(recGrupos.length + recEntr.length);

      const envGrupos = enviadas?.grupos || [];
      const envEntr = enviadas?.entrenadores || [];

      const isReceived = requestsTab === "recibidas";
      const grupos = isReceived ? recGrupos : envGrupos;
      const entrenadores = isReceived ? recEntr : envEntr;

      if (grupos.length === 0 && entrenadores.length === 0) {
        contentEl.innerHTML = renderEmptyState({
          icon: ICONS.inbox,
          title: isReceived ? "No tienes peticiones recibidas" : "No tienes peticiones enviadas",
          description: isReceived
            ? "Cuando alguien te invite a un grupo, solicite entrar a un grupo que administras o te envíe una petición de entrenador aparecerá aquí."
            : "Las solicitudes o invitaciones que envíes y sigan pendientes aparecerán aquí."
        });
        return;
      }

      contentEl.innerHTML = `
        <section class="card stack-md">
          <div class="row-between">
            <h2 class="section-subheading">Grupos</h2>
            <span class="text-sm text-muted tabular">${grupos.length}</span>
          </div>
          ${
            grupos.length === 0
              ? '<p class="text-muted text-sm">Sin peticiones de grupos.</p>'
              : `
                <div class="stack-sm">
                  ${grupos
                    .map((p) => {
                      const grupo = p.nombre_grupo || p.grupo;
                      const usuario = p.nombre_usuario || p.usuario;
                      const tipo = p.tipo || (p.rol ? "INVITACION" : "SOLICITUD");
                      return `
                        <div class="list-item">
                          <div class="stack-sm" style="gap:4px;">
                            <div class="row">
                              <span class="chip chip--group">${escapeHtml(tipo)}</span>
                              <strong>${escapeHtml(grupo)}</strong>
                              ${p.rol ? `<span class="chip">Rol: ${escapeHtml(p.rol)}</span>` : ""}
                            </div>
                            <span class="text-sm text-secondary">
                              Usuario: <strong>${escapeHtml(usuario)}</strong>
                              ${p.creada_en ? ` · ${escapeHtml(formatTimestamp(p.creada_en))}` : ""}
                            </span>
                          </div>
                          <div class="row">
                            ${
                              isReceived
                                ? `
                                  <button type="button" class="btn btn--accent btn--sm" data-grp-resp="true" data-grp="${escapeHtml(grupo)}" data-usr="${escapeHtml(usuario)}">${ICONS.check} Aceptar</button>
                                  <button type="button" class="btn btn--danger btn--sm" data-grp-resp="false" data-grp="${escapeHtml(grupo)}" data-usr="${escapeHtml(usuario)}">Rechazar</button>
                                `
                                : `
                                  <button type="button" class="btn btn--danger btn--sm" data-grp-resp="false" data-grp="${escapeHtml(grupo)}" data-usr="${escapeHtml(usuario)}">Cancelar</button>
                                `
                            }
                          </div>
                        </div>
                      `;
                    })
                    .join("")}
                </div>
              `
          }
        </section>

        <section class="card stack-md">
          <div class="row-between">
            <h2 class="section-subheading">Entrenadores y deportistas</h2>
            <span class="text-sm text-muted tabular">${entrenadores.length}</span>
          </div>
          ${
            entrenadores.length === 0
              ? '<p class="text-muted text-sm">Sin peticiones de entrenadores.</p>'
              : `
                <div class="stack-sm">
                  ${entrenadores
                    .map((p) => {
                      return `
                        <div class="list-item">
                          <div class="stack-sm" style="gap:4px;">
                            <div class="row">
                              <span class="chip chip--user">Entrenador: ${escapeHtml(p.entrenador)}</span>
                              <span class="chip chip--accent">Deportista: ${escapeHtml(p.deportista)}</span>
                            </div>
                            ${p.creada_en ? `<span class="text-sm text-muted">${escapeHtml(formatTimestamp(p.creada_en))}</span>` : ""}
                          </div>
                          <div class="row">
                            ${
                              isReceived
                                ? `
                                  <button type="button" class="btn btn--accent btn--sm" data-coach-resp="true" data-coach="${escapeHtml(p.entrenador)}" data-ath="${escapeHtml(p.deportista)}">${ICONS.check} Aceptar</button>
                                  <button type="button" class="btn btn--danger btn--sm" data-coach-resp="false" data-coach="${escapeHtml(p.entrenador)}" data-ath="${escapeHtml(p.deportista)}">Rechazar</button>
                                `
                                : `
                                  <button type="button" class="btn btn--danger btn--sm" data-coach-resp="false" data-coach="${escapeHtml(p.entrenador)}" data-ath="${escapeHtml(p.deportista)}">Cancelar</button>
                                `
                            }
                          </div>
                        </div>
                      `;
                    })
                    .join("")}
                </div>
              `
          }
        </section>
      `;

      // Responder petición de grupo (aceptar: true | false)
      contentEl.querySelectorAll("[data-grp-resp]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          alertBox.innerHTML = "";
          const aceptar = btn.dataset.grpResp === "true";
          const grupo = btn.dataset.grp;
          const usuario = btn.dataset.usr;
          btn.disabled = true;
          try {
            await api.responderPeticionGrupo(grupo, usuario, aceptar);
            showToast(aceptar ? "Petición aceptada." : (isReceived ? "Petición rechazada." : "Petición cancelada."), "success");
            load();
          } catch (err) {
            btn.disabled = false;
            alertBox.innerHTML = renderInlineAlert(err.message, "danger");
          }
        });
      });

      // Responder petición de entrenador (aceptar: true | false)
      contentEl.querySelectorAll("[data-coach-resp]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          alertBox.innerHTML = "";
          const aceptar = btn.dataset.coachResp === "true";
          const entrenador = btn.dataset.coach;
          const deportista = btn.dataset.ath;
          btn.disabled = true;
          try {
            await api.responderPeticionEntrenador({ deportista, entrenador, aceptar });
            showToast(aceptar ? "Relación aceptada." : (isReceived ? "Petición rechazada." : "Petición cancelada."), "success");
            load();
          } catch (err) {
            btn.disabled = false;
            alertBox.innerHTML = renderInlineAlert(err.message, "danger");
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

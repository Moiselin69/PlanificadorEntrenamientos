/**
 * Vistas 14 y 15:
 * - Vista 14: Mi cuenta (/cuenta) — GET /yo y PUT /yo/passwd
 * - Vista 15: Panel de administración (/admin, solo es_admin === true)
 *   - Pestaña Catálogos: Disciplinas y Ejercicios
 *   - Pestaña Gestión de usuarios: Restablecer contraseña / desbloquear, Eliminar cuenta
 */

import { api } from "../api.js";
import { state, clearSession, setFlashMessage } from "../state.js";
import { escapeHtml, formatTimestamp, ICONS } from "../utils.js";
import {
  renderSportBadge,
  renderLoading,
  renderErrorState,
  renderInlineAlert,
  confirmDialog,
  showToast
} from "../ui.js";

/* ==========================================================================
   Vista 14: Mi cuenta (/cuenta)
   ========================================================================== */
export async function renderAccountView(container, ctx) {
  async function load() {
    container.innerHTML = `<div class="page-container">${renderLoading("Cargando datos de tu sesión…")}</div>`;

    try {
      const me = await api.yo();

      container.innerHTML = `
        <div class="page-container">
          <header class="page-header">
            <span class="page-kicker">Perfil y seguridad</span>
            <h1 class="page-title">Mi cuenta</h1>
          </header>

          <section class="card stack-md">
            <h2 class="section-subheading">Información de la sesión actual</h2>
            <div class="account-session-grid">
              <div class="metric-box account-session-box--user">
                <span class="metric-label">${ICONS.user} Usuario</span>
                <span class="metric-value account-session-value account-session-value--user">${escapeHtml(me.nombre_usuario)}</span>
              </div>
              <div class="metric-box">
                <span class="metric-label">${ICONS.shield} Permisos</span>
                <span class="metric-value account-session-value">${me.es_admin ? "Administrador" : "Estándar"}</span>
              </div>
              <div class="metric-box">
                <span class="metric-label">${ICONS.clock} Expira en</span>
                <span class="metric-value account-session-value account-session-value--date">${escapeHtml(formatTimestamp(me.expira_en))}</span>
              </div>
            </div>
            ${me.creada_en ? `<p class="text-sm text-muted tabular">Sesión iniciada el ${escapeHtml(formatTimestamp(me.creada_en))}</p>` : ""}
          </section>

          <section class="card stack-md">
            <h2 class="section-subheading">Cambiar contraseña</h2>
            <div class="alert alert--warning">
              <span class="alert-icon">${ICONS.alert}</span>
              <div>Al cambiar la contraseña se cerrará tu sesión en todos los dispositivos y tendrás que iniciar sesión de nuevo.</div>
            </div>

            <div id="pwd-alert"></div>

            <form id="change-pwd-form" class="stack-md" novalidate>
              <div class="form-group">
                <label class="form-label" for="pwd-actual">Contraseña actual <span class="form-label-req">*</span></label>
                <input id="pwd-actual" name="passwd_actual" class="input" type="password" autocomplete="current-password" required>
              </div>
              <div class="form-row">
                <div class="form-group">
                  <label class="form-label" for="pwd-nueva">Nueva contraseña <span class="form-label-req">*</span></label>
                  <input id="pwd-nueva" name="passwd_nueva" class="input" type="password" autocomplete="new-password" minlength="8" maxlength="128" required placeholder="8 a 128 caracteres">
                </div>
                <div class="form-group">
                  <label class="form-label" for="pwd-confirm">Confirmar nueva contraseña <span class="form-label-req">*</span></label>
                  <input id="pwd-confirm" name="passwd_confirm" class="input" type="password" autocomplete="new-password" minlength="8" maxlength="128" required>
                </div>
              </div>
              <div>
                <button type="submit" id="btn-pwd-submit" class="btn btn--primary">Actualizar contraseña</button>
              </div>
            </form>
          </section>
        </div>
      `;

      const form = container.querySelector("#change-pwd-form");
      const alertBox = container.querySelector("#pwd-alert");
      const submitBtn = container.querySelector("#btn-pwd-submit");

      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        alertBox.innerHTML = "";

        const passwd_actual = form.passwd_actual.value;
        const passwd_nueva = form.passwd_nueva.value;
        const passwd_confirm = form.passwd_confirm.value;

        if (!passwd_actual || !passwd_nueva) {
          alertBox.innerHTML = renderInlineAlert("Rellena todos los campos de contraseña.", "warning");
          return;
        }
        if (passwd_nueva.length < 8 || passwd_nueva.length > 128) {
          alertBox.innerHTML = renderInlineAlert("La nueva contraseña debe tener entre 8 y 128 caracteres.", "warning");
          return;
        }
        if (passwd_nueva !== passwd_confirm) {
          alertBox.innerHTML = renderInlineAlert("La nueva contraseña y su confirmación no coinciden.", "warning");
          return;
        }

        submitBtn.disabled = true;
        submitBtn.textContent = "Actualizando…";

        try {
          await api.cambiarPasswd({ passwd_actual, passwd_nueva });
          clearSession();
          setFlashMessage("success", "Contraseña actualizada. Todas tus sesiones se han cerrado; inicia sesión con la nueva contraseña.");
          ctx.navigate("/login");
        } catch (err) {
          submitBtn.disabled = false;
          submitBtn.textContent = "Actualizar contraseña";
          alertBox.innerHTML = renderInlineAlert(err.message, "danger");
        }
      });
    } catch (err) {
      container.innerHTML = `<div class="page-container">${renderErrorState(err)}</div>`;
      container.querySelector("[data-retry-view]")?.addEventListener("click", load);
    }
  }

  await load();
}

/* ==========================================================================
   Vista 15: Panel de administración (/admin, solo es_admin === true)
   ========================================================================== */
let adminTab = "catalogos"; // "catalogos" | "usuarios"

export async function renderAdminView(container) {
  if (!state.user?.es_admin) {
    container.innerHTML = `
      <div class="page-container">
        <div class="card state-box state-box--error">
          <div class="state-icon state-icon--danger">${ICONS.shield}</div>
          <h1 class="state-title">Acceso restringido</h1>
          <p class="state-text">Esta sección solo está disponible para administradores de la aplicación.</p>
          <a href="/calendario" data-link class="btn btn--secondary">Volver al calendario</a>
        </div>
      </div>
    `;
    return;
  }

  async function load() {
    container.innerHTML = `
      <div class="page-container">
        <header class="page-header">
          <span class="page-kicker">Administración global</span>
          <h1 class="page-title">Panel de administración</h1>
          <p class="page-subtitle">Gestiona los catálogos globales de disciplinas y ejercicios, o administra cuentas de usuarios.</p>
        </header>

        <div class="tabs" role="tablist">
          <button type="button" class="tab-btn ${adminTab === "catalogos" ? "is-active" : ""}" data-admin-tab="catalogos">Catálogos</button>
          <button type="button" class="tab-btn ${adminTab === "usuarios" ? "is-active" : ""}" data-admin-tab="usuarios">Gestión de usuarios</button>
        </div>

        <section id="admin-content" class="stack-md">
          ${adminTab === "catalogos" ? renderLoading("Cargando catálogos…") : ""}
        </section>
      </div>
    `;

    container.querySelectorAll("[data-admin-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        adminTab = btn.dataset.adminTab;
        load();
      });
    });

    const contentEl = container.querySelector("#admin-content");

    if (adminTab === "catalogos") {
      try {
        const [disciplinas, ejerciciosRaw] = await Promise.all([
          api.listarDisciplinas(),
          api.listarEjercicios()
        ]);
        const discList = Array.isArray(disciplinas) ? disciplinas : [];
        const exList = (Array.isArray(ejerciciosRaw) ? ejerciciosRaw : [])
          .map((e) => (typeof e === "string" ? e : e.nombre))
          .filter(Boolean);

        state.disciplines = discList;
        state.exercises = exList;

        contentEl.innerHTML = `
          <!-- Disciplinas -->
          <section class="card stack-md">
            <div class="row-between">
              <h2 class="section-heading">Disciplinas (${discList.length})</h2>
            </div>

            <div id="disc-alert"></div>

            <form id="form-new-disc" class="stack-md" novalidate>
              <div class="form-group">
                <label class="form-label" for="nd-nombre">Nombre de nueva disciplina <span class="form-label-req">*</span></label>
                <input id="nd-nombre" name="nombre" class="input" type="text" required placeholder="ej. Remo, Trail, Triatlón…">
              </div>

              <div class="grid-2">
                <label class="switch-row">
                  <span>
                    <span class="switch-title">Permite distancia</span>
                    <span class="switch-desc">Habilita DISTANCIA en trabajo y descanso</span>
                  </span>
                  <input type="checkbox" name="permite_distancia">
                </label>

                <label class="switch-row">
                  <span>
                    <span class="switch-title">Permite repeticiones</span>
                    <span class="switch-desc">Habilita REPETICIONES en tipo de trabajo</span>
                  </span>
                  <input type="checkbox" name="permite_repeticiones">
                </label>

                <label class="switch-row">
                  <span>
                    <span class="switch-title">Requiere ejercicio</span>
                    <span class="switch-desc">Exige elegir un ejercicio del catálogo</span>
                  </span>
                  <input type="checkbox" name="requiere_ejercicio">
                </label>

                <label class="switch-row">
                  <span>
                    <span class="switch-title">Permite peso (kg)</span>
                    <span class="switch-desc">Habilita el campo peso_kg en las series</span>
                  </span>
                  <input type="checkbox" name="permite_peso">
                </label>
              </div>

              <div>
                <button type="submit" id="btn-add-disc" class="btn btn--primary">${ICONS.plus} Crear disciplina</button>
              </div>
            </form>

            <hr class="divider">

            ${
              discList.length === 0
                ? '<p class="text-muted">No hay disciplinas creadas.</p>'
                : `
                  <div class="table-wrap">
                    <table class="data-table">
                      <thead>
                        <tr>
                          <th>Disciplina</th>
                          <th>Distancia</th>
                          <th>Repeticiones</th>
                          <th>Ejercicio oblig.</th>
                          <th>Peso (kg)</th>
                        </tr>
                      </thead>
                      <tbody>
                        ${discList
                          .map(
                            (d) => `
                              <tr>
                                <td>${renderSportBadge(d.nombre)}</td>
                                <td>${d.permite_distancia ? '<span class="chip chip--accent">Sí</span>' : '<span class="text-muted">No</span>'}</td>
                                <td>${d.permite_repeticiones ? '<span class="chip chip--accent">Sí</span>' : '<span class="text-muted">No</span>'}</td>
                                <td>${d.requiere_ejercicio ? '<span class="chip chip--creator">Sí</span>' : '<span class="text-muted">No</span>'}</td>
                                <td>${d.permite_peso ? '<span class="chip chip--accent">Sí</span>' : '<span class="text-muted">No</span>'}</td>
                              </tr>
                            `
                          )
                          .join("")}
                      </tbody>
                    </table>
                  </div>
                `
            }
          </section>

          <!-- Ejercicios -->
          <section class="card stack-md">
            <div class="row-between">
              <h2 class="section-heading">Catálogo de ejercicios (${exList.length})</h2>
            </div>

            <div id="ex-alert"></div>

            <form id="form-new-ex" class="form-row" novalidate>
              <div class="form-group">
                <label class="form-label" for="ne-nombre">Nuevo ejercicio <span class="form-label-req">*</span></label>
                <input id="ne-nombre" name="nombre" class="input" type="text" required placeholder="ej. Sentadilla trasera, Press banca…">
              </div>
              <div class="form-group" style="justify-content:flex-end;">
                <button type="submit" id="btn-add-ex" class="btn btn--primary">${ICONS.plus} Añadir ejercicio</button>
              </div>
            </form>

            <hr class="divider">

            ${
              exList.length === 0
                ? '<p class="text-muted">El catálogo de ejercicios está vacío. Añade ejercicios para disciplinas que requieran ejercicio (como Gimnasio).</p>'
                : `
                  <div class="row">
                    ${exList.map((name) => `<span class="chip">${escapeHtml(name)}</span>`).join("")}
                  </div>
                `
            }
          </section>
        `;

        // Crear disciplina (siempre enviar los 4 booleanos explícitamente)
        contentEl.querySelector("#form-new-disc").addEventListener("submit", async (e) => {
          e.preventDefault();
          const alertBox = contentEl.querySelector("#disc-alert");
          alertBox.innerHTML = "";
          const f = e.target;
          const nombre = f.nombre.value.trim();
          if (!nombre) {
            alertBox.innerHTML = renderInlineAlert("Indica un nombre para la disciplina.", "warning");
            return;
          }
          const payload = {
            nombre,
            permite_distancia: Boolean(f.permite_distancia.checked),
            permite_repeticiones: Boolean(f.permite_repeticiones.checked),
            requiere_ejercicio: Boolean(f.requiere_ejercicio.checked),
            permite_peso: Boolean(f.permite_peso.checked)
          };
          const btn = contentEl.querySelector("#btn-add-disc");
          btn.disabled = true;
          try {
            await api.adminCrearDisciplina(payload);
            showToast(`Disciplina "${nombre}" creada.`, "success");
            load();
          } catch (err) {
            btn.disabled = false;
            alertBox.innerHTML = renderInlineAlert(err.message, "danger");
          }
        });

        // Crear ejercicio
        contentEl.querySelector("#form-new-ex").addEventListener("submit", async (e) => {
          e.preventDefault();
          const alertBox = contentEl.querySelector("#ex-alert");
          alertBox.innerHTML = "";
          const nombre = e.target.nombre.value.trim();
          if (!nombre) {
            alertBox.innerHTML = renderInlineAlert("Indica el nombre del ejercicio.", "warning");
            return;
          }
          const btn = contentEl.querySelector("#btn-add-ex");
          btn.disabled = true;
          try {
            await api.adminCrearEjercicio({ nombre });
            showToast(`Ejercicio "${nombre}" añadido.`, "success");
            load();
          } catch (err) {
            btn.disabled = false;
            alertBox.innerHTML = renderInlineAlert(err.message, "danger");
          }
        });
      } catch (err) {
        contentEl.innerHTML = renderErrorState(err);
        contentEl.querySelector("[data-retry-view]")?.addEventListener("click", load);
      }
    } else {
      // Pestaña Gestión de usuarios
      contentEl.innerHTML = `
        <section class="card stack-md">
          <h2 class="section-subheading">Restablecer contraseña / desbloquear cuenta</h2>
          <p class="text-sm text-secondary">Asigna una nueva contraseña temporal a un usuario. Esto desbloquea cuentas bloqueadas por intentos fallidos e invalida todas sus sesiones activas.</p>
          <div id="reset-pwd-alert"></div>
          <form id="form-admin-reset" class="form-row" novalidate>
            <div class="form-group">
              <label class="form-label" for="ar-user">Nombre de usuario <span class="form-label-req">*</span></label>
              <input id="ar-user" name="usuario" class="input" type="text" required placeholder="usuario_objetivo">
            </div>
            <div class="form-group">
              <label class="form-label" for="ar-pwd">Nueva contraseña <span class="form-label-req">*</span></label>
              <input id="ar-pwd" name="passwd_nueva" class="input" type="password" minlength="8" maxlength="128" required placeholder="8 a 128 caracteres">
            </div>
            <div class="row" style="grid-column: 1 / -1;">
              <button type="submit" id="btn-ar-submit" class="btn btn--primary">Restablecer y desbloquear</button>
            </div>
          </form>
        </section>

        <section class="card stack-md" style="border-color: var(--color-danger);">
          <h2 class="section-subheading text-danger">Eliminar cuenta de usuario (irreversible)</h2>
          <div class="alert alert--danger">
            <span class="alert-icon">${ICONS.alert}</span>
            <div>Esta acción borra permanentemente al usuario e invalida sus sesiones. Sus entrenamientos en historial ajeno pasarán a mostrarse como "Usuario eliminado".</div>
          </div>
          <div id="del-user-alert"></div>
          <form id="form-admin-delete" class="form-row" novalidate>
            <div class="form-group">
              <label class="form-label" for="ad-user">Nombre de usuario a eliminar <span class="form-label-req">*</span></label>
              <input id="ad-user" name="usuario" class="input" type="text" required placeholder="usuario_a_eliminar">
            </div>
            <div class="form-group" style="justify-content:flex-end;">
              <button type="submit" id="btn-ad-submit" class="btn btn--danger">${ICONS.trash} Eliminar cuenta</button>
            </div>
          </form>
        </section>
      `;

      // Reset password
      contentEl.querySelector("#form-admin-reset").addEventListener("submit", async (e) => {
        e.preventDefault();
        const alertBox = contentEl.querySelector("#reset-pwd-alert");
        alertBox.innerHTML = "";
        const usuario = e.target.usuario.value.trim();
        const passwd_nueva = e.target.passwd_nueva.value;
        if (!usuario || passwd_nueva.length < 8) {
          alertBox.innerHTML = renderInlineAlert("Introduce un nombre de usuario y una contraseña de al menos 8 caracteres.", "warning");
          return;
        }
        const ok = await confirmDialog({
          title: `Restablecer contraseña de "${usuario}"`,
          message: `¿Confirmas restablecer la contraseña de "${usuario}" e invalidar todas sus sesiones activas?`,
          confirmLabel: "Restablecer",
          confirmVariant: "primary"
        });
        if (!ok) return;

        const btn = contentEl.querySelector("#btn-ar-submit");
        btn.disabled = true;
        try {
          await api.adminResetPasswd(usuario, passwd_nueva);
          showToast(`Contraseña de "${usuario}" restablecida y cuenta desbloqueada.`, "success");
          e.target.reset();
        } catch (err) {
          alertBox.innerHTML = renderInlineAlert(err.message, "danger");
        } finally {
          btn.disabled = false;
        }
      });

      // Eliminar usuario (doble confirmación escribiendo el nombre de usuario)
      contentEl.querySelector("#form-admin-delete").addEventListener("submit", async (e) => {
        e.preventDefault();
        const alertBox = contentEl.querySelector("#del-user-alert");
        alertBox.innerHTML = "";
        const usuario = e.target.usuario.value.trim();
        if (!usuario) {
          alertBox.innerHTML = renderInlineAlert("Introduce el nombre de usuario a eliminar.", "warning");
          return;
        }

        const ok = await confirmDialog({
          title: `Eliminar usuario "${usuario}"`,
          message: `Vas a eliminar de forma irreversible la cuenta "${usuario}".`,
          warningText: "Esta operación NO se puede deshacer.",
          confirmLabel: "Eliminar definitivamente",
          confirmVariant: "danger",
          requireTypedText: usuario
        });
        if (!ok) return;

        const btn = contentEl.querySelector("#btn-ad-submit");
        btn.disabled = true;
        try {
          await api.adminEliminarUsuario(usuario);
          showToast(`Usuario "${usuario}" eliminado definitivamente.`, "success");
          e.target.reset();
        } catch (err) {
          alertBox.innerHTML = renderInlineAlert(err.message, "danger");
        } finally {
          btn.disabled = false;
        }
      });
    }
  }

  await load();
}

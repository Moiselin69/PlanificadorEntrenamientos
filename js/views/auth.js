/**
 * Vistas 1 y 2: Login (/login) y Registro (/registro)
 */

import { api } from "../api.js";
import {
  state,
  setSession,
  getApiBaseUrl,
  setApiBaseUrl,
  setDemoMode,
  setFlashMessage,
  consumeFlashMessage
} from "../state.js";
import { escapeHtml, ICONS } from "../utils.js";
import { renderInlineAlert, showToast, applyRateLimitCooldown } from "../ui.js";
import { resetDemoData } from "../demo-backend.js";

export function renderLoginView(container, ctx) {
  const flash = consumeFlashMessage();
  const currentApiUrl = getApiBaseUrl();

  container.innerHTML = `
    <div class="auth-page">
      <div class="auth-card">
        <div class="auth-brand">
          <div class="row">
            <span class="brand-mark">${ICONS.activity}</span>
            <span class="brand-text">PLANIFICADOR</span>
          </div>
          <h1 class="auth-title">Iniciar sesión</h1>
          <p class="auth-subtitle">Accede a tu calendario, entrenamientos, grupos y seguimiento.</p>
        </div>

        <div id="login-alert">
          ${flash ? renderInlineAlert(flash.text, flash.type) : ""}
        </div>

        <form id="login-form" class="stack" novalidate>
          <div class="form-group">
            <label class="form-label" for="login-identificador">
              Usuario o correo electrónico <span class="form-label-req">*</span>
            </label>
            <input
              id="login-identificador"
              name="identificador"
              class="input"
              type="text"
              autocomplete="username"
              required
              placeholder="tu_usuario o correo@ejemplo.com"
            >
          </div>

          <div class="form-group">
            <label class="form-label" for="login-passwd">
              Contraseña <span class="form-label-req">*</span>
            </label>
            <input
              id="login-passwd"
              name="passwd"
              class="input"
              type="password"
              autocomplete="current-password"
              required
              placeholder="Tu contraseña"
            >
          </div>

          <button type="submit" id="login-submit" class="btn btn--primary btn--block">
            Entrar
          </button>
        </form>

        <div class="auth-footer">
          ¿Aún no tienes cuenta? <a href="/registro" data-link>Crear cuenta nueva</a>
        </div>
      </div>

      <div class="auth-extras">
        <details class="api-config-box">
          <summary>${ICONS.settings} <span>Conexión con la API y modo de prueba</span></summary>
          <div class="stack-md" style="margin-top: 12px;">
            <div class="form-group">
              <label class="form-label" for="api-base-input">URL base de la API</label>
              <input
                id="api-base-input"
                class="input"
                type="text"
                value="${escapeHtml(currentApiUrl)}"
                placeholder="/api o http://localhost:3000"
              >
              <span class="form-hint">Por defecto <code>/api</code> (mismo origen vía Nginx). Cambia solo si usas otro puerto o subdominio.</span>
            </div>
            <div class="row">
              <button type="button" id="btn-save-api" class="btn btn--secondary btn--sm">Guardar URL</button>
              <button type="button" id="btn-test-health" class="btn btn--secondary btn--sm">Comprobar /salud</button>
            </div>
            <div id="health-status" class="text-sm text-muted"></div>
            <hr class="divider">
            <div class="stack-sm">
              <p class="text-sm text-secondary">
                ¿Sin servidor backend activo ahora mismo? Puedes explorar todas las vistas con datos simulados en memoria.
              </p>
              <button type="button" id="btn-enter-demo" class="btn btn--secondary btn--sm">
                Entrar en Modo Demo (Admin + Deportista)
              </button>
            </div>
          </div>
        </details>
      </div>
    </div>
  `;

  const form = container.querySelector("#login-form");
  const alertBox = container.querySelector("#login-alert");
  const submitBtn = container.querySelector("#login-submit");

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    alertBox.innerHTML = "";

    const identificador = form.identificador.value.trim();
    const passwd = form.passwd.value;

    if (!identificador || !passwd) {
      alertBox.innerHTML = renderInlineAlert("Introduce tu usuario/email y contraseña.", "warning");
      return;
    }

    submitBtn.disabled = true;
    const origText = submitBtn.textContent;
    submitBtn.textContent = "Iniciando sesión…";

    try {
      // Asegurar modo real si el usuario envía el formulario manualmente (salvo que haya activado demo)
      const data = await api.login({ identificador, passwd });
      const userObj = data?.usuario || { nombre_usuario: identificador, es_admin: false };
      setSession({ token: data?.token || null, user: userObj });
      await ctx.onLoginSuccess();
    } catch (err) {
      submitBtn.disabled = false;
      submitBtn.textContent = origText;

      if (err.status === 429) {
        alertBox.innerHTML = renderInlineAlert(err.message, "warning");
        applyRateLimitCooldown(submitBtn, 15);
      } else if (err.status === 503) {
        alertBox.innerHTML = renderInlineAlert(err.message, "warning", { retryAttr: "data-retry-login" });
        alertBox.querySelector("[data-retry-login]")?.addEventListener("click", () => form.requestSubmit());
      } else {
        alertBox.innerHTML = renderInlineAlert(err.message || "Error al iniciar sesión.", "danger");
      }
    }
  });

  // Guardar URL base de API
  container.querySelector("#btn-save-api")?.addEventListener("click", () => {
    const val = container.querySelector("#api-base-input").value.trim();
    setDemoMode(false);
    setApiBaseUrl(val);
    showToast(`URL de API configurada en: ${getApiBaseUrl()}`, "success");
  });

  // Comprobar /salud
  container.querySelector("#btn-test-health")?.addEventListener("click", async () => {
    const statusEl = container.querySelector("#health-status");
    const val = container.querySelector("#api-base-input").value.trim();
    setDemoMode(false);
    setApiBaseUrl(val);
    statusEl.textContent = "Comprobando conexión con /salud…";
    try {
      const res = await api.salud();
      statusEl.innerHTML = `<span class="text-accent">Conexión correcta: ${escapeHtml(JSON.stringify(res))}</span>`;
    } catch (err) {
      statusEl.innerHTML = `<span class="text-danger">${escapeHtml(err.message)}</span>`;
    }
  });

  // Modo Demo opcional
  container.querySelector("#btn-enter-demo")?.addEventListener("click", async () => {
    resetDemoData();
    setDemoMode(true);
    try {
      const data = await api.login({ identificador: "moises", passwd: "DemoPassword123" });
      setSession({ token: data.token, user: data.usuario });
      showToast("Modo Demo activado (datos simulados en memoria).", "warning", 5000);
      await ctx.onLoginSuccess();
    } catch (err) {
      setDemoMode(false);
      alertBox.innerHTML = renderInlineAlert(err.message, "danger");
    }
  });
}

export function renderRegisterView(container, ctx) {
  container.innerHTML = `
    <div class="auth-page">
      <div class="auth-card">
        <div class="auth-brand">
          <div class="row">
            <span class="brand-mark">${ICONS.activity}</span>
            <span class="brand-text">PLANIFICADOR</span>
          </div>
          <h1 class="auth-title">Crear cuenta</h1>
          <p class="auth-subtitle">Regístrate como deportista y/o entrenador para empezar a planificar.</p>
        </div>

        <div id="reg-alert"></div>

        <form id="register-form" class="stack-md" novalidate>
          <div class="form-group">
            <label class="form-label" for="reg-username">
              Nombre de usuario <span class="form-label-req">*</span>
            </label>
            <input
              id="reg-username"
              name="nombre_usuario"
              class="input"
              type="text"
              autocomplete="username"
              required
              minlength="3"
              maxlength="32"
              pattern="[A-Za-z0-9_.-]{3,32}"
              placeholder="ej. moises.garcia"
            >
            <span class="form-hint">Entre 3 y 32 caracteres. Solo letras, números y <code>_ . -</code>.</span>
          </div>

          <div class="form-group">
            <label class="form-label" for="reg-email">
              Correo electrónico <span class="form-label-req">*</span>
            </label>
            <input
              id="reg-email"
              name="email"
              class="input"
              type="email"
              autocomplete="email"
              required
              placeholder="nombre@ejemplo.com"
            >
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="reg-passwd">
                Contraseña <span class="form-label-req">*</span>
              </label>
              <input
                id="reg-passwd"
                name="passwd"
                class="input"
                type="password"
                autocomplete="new-password"
                required
                minlength="8"
                maxlength="128"
                placeholder="Mínimo 8 caracteres"
              >
            </div>

            <div class="form-group">
              <label class="form-label" for="reg-passwd-confirm">
                Confirmar contraseña <span class="form-label-req">*</span>
              </label>
              <input
                id="reg-passwd-confirm"
                name="passwd_confirm"
                class="input"
                type="password"
                autocomplete="new-password"
                required
                minlength="8"
                maxlength="128"
                placeholder="Repite la contraseña"
              >
            </div>
          </div>

          <hr class="divider">
          <p class="form-hint">Datos opcionales del perfil</p>

          <div class="form-group">
            <label class="form-label" for="reg-nombre">Nombre</label>
            <input id="reg-nombre" name="nombre_real" class="input" type="text" autocomplete="given-name" placeholder="Opcional">
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="reg-ap1">Primer apellido</label>
              <input id="reg-ap1" name="primer_apellido" class="input" type="text" autocomplete="family-name" placeholder="Opcional">
            </div>
            <div class="form-group">
              <label class="form-label" for="reg-ap2">Segundo apellido</label>
              <input id="reg-ap2" name="segundo_apellido" class="input" type="text" placeholder="Opcional">
            </div>
          </div>

          <button type="submit" id="reg-submit" class="btn btn--primary btn--block">
            Crear cuenta
          </button>
        </form>

        <div class="auth-footer">
          ¿Ya tienes cuenta? <a href="/login" data-link>Iniciar sesión</a>
        </div>
      </div>
    </div>
  `;

  const form = container.querySelector("#register-form");
  const alertBox = container.querySelector("#reg-alert");
  const submitBtn = container.querySelector("#reg-submit");

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    alertBox.innerHTML = "";

    const nombre_usuario = form.nombre_usuario.value.trim();
    const email = form.email.value.trim();
    const passwd = form.passwd.value;
    const passwdConfirm = form.passwd_confirm.value;
    const nombre_real = form.nombre_real.value.trim();
    const primer_apellido = form.primer_apellido.value.trim();
    const segundo_apellido = form.segundo_apellido.value.trim();

    if (!/^[A-Za-z0-9_.-]{3,32}$/.test(nombre_usuario)) {
      alertBox.innerHTML = renderInlineAlert(
        "El nombre de usuario debe tener entre 3 y 32 caracteres y solo usar letras, números, _, . o -.",
        "warning"
      );
      return;
    }

    if (!email || !email.includes("@")) {
      alertBox.innerHTML = renderInlineAlert("Introduce un correo electrónico válido.", "warning");
      return;
    }

    if (passwd.length < 8 || passwd.length > 128) {
      alertBox.innerHTML = renderInlineAlert("La contraseña debe tener entre 8 y 128 caracteres.", "warning");
      return;
    }

    if (passwd !== passwdConfirm) {
      alertBox.innerHTML = renderInlineAlert("Las contraseñas no coinciden.", "warning");
      return;
    }

    const payload = {
      nombre_usuario,
      email,
      passwd
    };
    if (nombre_real) payload.nombre_real = nombre_real;
    if (primer_apellido) payload.primer_apellido = primer_apellido;
    if (segundo_apellido) payload.segundo_apellido = segundo_apellido;

    submitBtn.disabled = true;
    const orig = submitBtn.textContent;
    submitBtn.textContent = "Creando cuenta…";

    try {
      await api.registrarUsuario(payload);
      setFlashMessage("success", `Cuenta "${nombre_usuario}" creada correctamente. Ya puedes iniciar sesión.`);
      ctx.navigate("/login");
    } catch (err) {
      submitBtn.disabled = false;
      submitBtn.textContent = orig;

      if (err.status === 429) {
        alertBox.innerHTML = renderInlineAlert(err.message, "warning");
        applyRateLimitCooldown(submitBtn, 10);
      } else if (err.status === 503) {
        alertBox.innerHTML = renderInlineAlert(err.message, "warning", { retryAttr: "data-retry-reg" });
        alertBox.querySelector("[data-retry-reg]")?.addEventListener("click", () => form.requestSubmit());
      } else {
        alertBox.innerHTML = renderInlineAlert(err.message, "danger");
      }
    }
  });
}

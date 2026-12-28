/**
 * Componentes UI reutilizables: toasts, modales accesibles, badges, alertas y estados de carga/error.
 */

import { escapeHtml, getSportVisual, ICONS } from "./utils.js";

let toastIdCounter = 0;

export function showToast(message, type = "info", durationMs = 4500) {
  const region = document.getElementById("toast-region");
  if (!region) return;

  const id = `toast-${++toastIdCounter}`;
  const el = document.createElement("div");
  el.className = `toast toast--${type}`;
  el.id = id;
  el.setAttribute("role", type === "danger" ? "alert" : "status");

  const icon =
    type === "success" ? ICONS.check :
    type === "danger" || type === "warning" ? ICONS.alert :
    ICONS.note;

  el.innerHTML = `
    <span class="toast-icon">${icon}</span>
    <span class="toast-text">${escapeHtml(message)}</span>
    <button type="button" class="toast-close" aria-label="Cerrar aviso">${ICONS.close}</button>
  `;

  const remove = () => {
    if (el.parentNode) el.parentNode.removeChild(el);
  };

  el.querySelector(".toast-close").addEventListener("click", remove);
  region.appendChild(el);

  if (durationMs > 0) {
    setTimeout(remove, durationMs);
  }
}

/* ==========================================================================
   Modales accesibles (Escape para cerrar, foco inicial, backdrop click)
   ========================================================================== */
let activeModalCleanup = null;

export function closeModal() {
  const root = document.getElementById("modal-root");
  if (!root) return;
  if (activeModalCleanup) {
    activeModalCleanup();
    activeModalCleanup = null;
  }
  root.innerHTML = "";
  root.hidden = true;
  document.body.classList.remove("modal-open");
}

export function openModal({ title, bodyHtml, footerHtml = "", size = "md", onMount, onClose }) {
  closeModal();
  const root = document.getElementById("modal-root");
  if (!root) return;

  const prevFocus = document.activeElement;

  root.innerHTML = `
    <div class="modal-backdrop" data-modal-backdrop>
      <div class="modal-dialog modal-dialog--${escapeHtml(size)}" role="dialog" aria-modal="true" aria-labelledby="modal-title-heading">
        <div class="modal-header">
          <h2 id="modal-title-heading" class="modal-title">${escapeHtml(title)}</h2>
          <button type="button" class="btn-icon btn-icon--sm" data-modal-close aria-label="Cerrar ventana">
            ${ICONS.close}
          </button>
        </div>
        <div class="modal-body">${bodyHtml}</div>
        ${footerHtml ? `<div class="modal-footer">${footerHtml}</div>` : ""}
      </div>
    </div>
  `;

  root.hidden = false;
  document.body.classList.add("modal-open");

  const handleClose = () => {
    closeModal();
    if (onClose) onClose();
    if (prevFocus && typeof prevFocus.focus === "function") {
      prevFocus.focus();
    }
  };

  const onKeyDown = (e) => {
    if (e.key === "Escape") {
      e.preventDefault();
      handleClose();
    }
  };

  document.addEventListener("keydown", onKeyDown);
  root.querySelector("[data-modal-close]")?.addEventListener("click", handleClose);
  root.querySelector("[data-modal-backdrop]")?.addEventListener("click", (e) => {
    if (e.target === e.currentTarget) handleClose();
  });

  activeModalCleanup = () => {
    document.removeEventListener("keydown", onKeyDown);
  };

  const dialog = root.querySelector(".modal-dialog");
  if (onMount) {
    onMount(dialog, handleClose);
  }

  const firstFocusable = dialog.querySelector("input, select, textarea, button:not([data-modal-close])");
  if (firstFocusable) {
    firstFocusable.focus();
  }
}

export function confirmDialog({
  title,
  message,
  warningText = "",
  confirmLabel = "Confirmar",
  confirmVariant = "primary",
  requireTypedText = ""
}) {
  return new Promise((resolve) => {
    let resolved = false;
    const finish = (val) => {
      if (resolved) return;
      resolved = true;
      closeModal();
      resolve(val);
    };

    const typedHtml = requireTypedText
      ? `
        <div class="form-group">
          <label class="form-label" for="confirm-typed-input">
            Escribe <strong>${escapeHtml(requireTypedText)}</strong> para confirmar
          </label>
          <input id="confirm-typed-input" class="input" type="text" autocomplete="off" placeholder="${escapeHtml(requireTypedText)}">
        </div>
      `
      : "";

    openModal({
      title,
      size: "sm",
      bodyHtml: `
        <p class="modal-message">${escapeHtml(message)}</p>
        ${warningText ? `<div class="alert alert--warning"><span class="alert-icon">${ICONS.alert}</span><div>${escapeHtml(warningText)}</div></div>` : ""}
        ${typedHtml}
      `,
      footerHtml: `
        <button type="button" class="btn btn--secondary" data-confirm-cancel>Cancelar</button>
        <button type="button" class="btn btn--${escapeHtml(confirmVariant)}" data-confirm-ok ${requireTypedText ? "disabled" : ""}>${escapeHtml(confirmLabel)}</button>
      `,
      onMount(dialog) {
        const okBtn = dialog.querySelector("[data-confirm-ok]");
        const cancelBtn = dialog.querySelector("[data-confirm-cancel]");
        const typedInput = dialog.querySelector("#confirm-typed-input");

        if (typedInput) {
          typedInput.addEventListener("input", () => {
            okBtn.disabled = typedInput.value.trim() !== requireTypedText;
          });
        }

        cancelBtn.addEventListener("click", () => finish(false));
        okBtn.addEventListener("click", () => finish(true));
      },
      onClose() {
        if (!resolved) {
          resolved = true;
          resolve(false);
        }
      }
    });
  });
}

/* ==========================================================================
   Helpers de renderizado HTML (badges, alertas, estados vacíos/carga)
   ========================================================================== */

export function renderSportBadge(disciplineName) {
  const vis = getSportVisual(disciplineName);
  return `<span class="sport-badge" data-sport="${vis.key}">${vis.icon}<span>${escapeHtml(disciplineName || "Sin disciplina")}</span></span>`;
}

export function renderStatusPill(type, text, icon = "") {
  return `<span class="status-pill status-pill--${escapeHtml(type)}">${icon}<span>${escapeHtml(text)}</span></span>`;
}

export function renderLoading(text = "Cargando datos…") {
  return `
    <div class="state-box" role="status" aria-live="polite">
      <div class="spinner" aria-hidden="true"></div>
      <p class="state-text">${escapeHtml(text)}</p>
    </div>
  `;
}

export function renderErrorState(err, retryAttr = "data-retry-view") {
  const status = err?.status;
  const msg = err?.message || "No se pudo cargar la información.";
  const isNotFound = status === 404;
  const isRetryable = status === 503 || status === 0 || status >= 500;

  return `
    <div class="card state-box state-box--error" role="alert">
      <div class="state-icon state-icon--danger">${ICONS.alert}</div>
      <h2 class="state-title">${isNotFound ? "No encontrado" : "Ocurrió un problema"}</h2>
      <p class="state-text">${escapeHtml(msg)}</p>
      ${isRetryable ? `<button type="button" class="btn btn--primary" ${retryAttr}>Reintentar</button>` : ""}
    </div>
  `;
}

export function renderInlineAlert(message, variant = "danger", { retryAttr = "" } = {}) {
  if (!message) return "";
  return `
    <div class="alert alert--${escapeHtml(variant)}" role="${variant === "danger" ? "alert" : "status"}">
      <span class="alert-icon">${variant === "success" ? ICONS.check : ICONS.alert}</span>
      <div class="alert-body">
        <span>${escapeHtml(message)}</span>
        ${retryAttr ? `<button type="button" class="btn btn--sm btn--secondary" ${retryAttr}>Reintentar</button>` : ""}
      </div>
    </div>
  `;
}

export function renderEmptyState({ icon = ICONS.clipboard, title, description, actionHtml = "" }) {
  return `
    <div class="card state-box">
      <div class="state-icon">${icon}</div>
      <h2 class="state-title">${escapeHtml(title)}</h2>
      ${description ? `<p class="state-text">${escapeHtml(description)}</p>` : ""}
      ${actionHtml ? `<div class="state-actions">${actionHtml}</div>` : ""}
    </div>
  `;
}

/**
 * Deshabilita temporalmente un botón tras HTTP 429 con cuenta atrás visible.
 */
export function applyRateLimitCooldown(button, seconds = 10) {
  if (!button) return;
  const original = button.textContent;
  let remaining = seconds;
  button.disabled = true;
  button.textContent = `Espera ${remaining} s…`;
  const timer = setInterval(() => {
    remaining -= 1;
    if (remaining <= 0) {
      clearInterval(timer);
      button.disabled = false;
      button.textContent = original;
    } else {
      button.textContent = `Espera ${remaining} s…`;
    }
  }, 1000);
}

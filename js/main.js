/**
 * Punto de entrada principal, enrutador SPA y layout general autenticado.
 *
 * Implementa todas las rutas de guia-frontend.md:
 * Públicas:
 *   /login, /registro
 * Autenticadas:
 *   /calendario
 *   /entrenamientos
 *   /entrenamientos/nuevo
 *   /entrenamientos/:id
 *   /entrenamientos/:id/editar
 *   /entrenamientos/:id/asignaciones
 *   /entrenamientos/:id/registros
 *   /plantillas
 *   /plantillas/nueva
 *   /grupos
 *   /entrenadores
 *   /peticiones
 *   /cuenta
 *   /admin (solo es_admin === true)
 */

import { api, onUnauthorized } from "./api.js";
import {
  state,
  setSession,
  clearSession,
  setPendingRequestsCount,
  setDemoMode,
  subscribe
} from "./state.js";
import { escapeHtml, ICONS } from "./utils.js";
import { showToast, closeModal } from "./ui.js";

import { renderLoginView, renderRegisterView } from "./views/auth.js";
import { renderCalendarView } from "./views/calendar.js";
import { renderWorkoutDetailView } from "./views/workout-detail.js";
import {
  renderWorkoutsListView,
  renderAssignmentsView,
  renderWorkoutRecordsView
} from "./views/workouts.js";
import { renderWorkoutEditorView } from "./views/workout-editor.js";
import { renderTemplatesView } from "./views/templates.js";
import {
  renderGroupsView,
  renderCoachesView,
  renderRequestsView
} from "./views/community.js";
import { renderAccountView, renderAdminView } from "./views/account-admin.js";

const PUBLIC_PATHS = new Set(["/login", "/registro"]);

const ROUTES = [
  { pattern: /^\/login$/, public: true, title: "Iniciar sesión", render: renderLoginView },
  { pattern: /^\/registro$/, public: true, title: "Crear cuenta", render: renderRegisterView },
  { pattern: /^\/calendario$/, nav: "/calendario", title: "Calendario", render: renderCalendarView },
  { pattern: /^\/entrenamientos$/, nav: "/entrenamientos", title: "Mis entrenamientos", render: renderWorkoutsListView },
  {
    pattern: /^\/entrenamientos\/nuevo$/,
    nav: "/entrenamientos",
    title: "Nuevo entrenamiento",
    render: (el, ctx, p) => renderWorkoutEditorView(el, ctx, p, { isTemplate: false })
  },
  {
    pattern: /^\/entrenamientos\/([^/]+)\/editar$/,
    nav: "/entrenamientos",
    title: "Editar entrenamiento",
    render: (el, ctx, p) => renderWorkoutEditorView(el, ctx, p)
  },
  {
    pattern: /^\/entrenamientos\/([^/]+)\/asignaciones$/,
    nav: "/entrenamientos",
    title: "Asignaciones",
    render: renderAssignmentsView
  },
  {
    pattern: /^\/entrenamientos\/([^/]+)\/registros$/,
    nav: "/entrenamientos",
    title: "Registros de deportistas",
    render: renderWorkoutRecordsView
  },
  {
    pattern: /^\/entrenamientos\/([^/]+)$/,
    nav: "/calendario",
    title: "Detalle de entrenamiento",
    render: renderWorkoutDetailView
  },
  { pattern: /^\/plantillas$/, nav: "/plantillas", title: "Plantillas", render: renderTemplatesView },
  {
    pattern: /^\/plantillas\/nueva$/,
    nav: "/plantillas",
    title: "Nueva plantilla",
    render: (el, ctx, p) => renderWorkoutEditorView(el, ctx, p, { isTemplate: true })
  },
  { pattern: /^\/grupos$/, nav: "/grupos", title: "Grupos", render: renderGroupsView },
  { pattern: /^\/entrenadores$/, nav: "/entrenadores", title: "Entrenadores y deportistas", render: renderCoachesView },
  { pattern: /^\/peticiones$/, nav: "/peticiones", title: "Peticiones", render: renderRequestsView },
  { pattern: /^\/cuenta$/, nav: "/cuenta", title: "Mi cuenta", render: renderAccountView },
  { pattern: /^\/admin$/, nav: "/admin", title: "Administración", render: renderAdminView }
];

let currentShellMounted = false;
let currentRenderToken = 0;

function getCurrentPath() {
  const path = window.location.pathname || "/";
  if (path === "/" || path === "/index.html") {
    return state.user ? "/calendario" : "/login";
  }
  return path.replace(/\/+$/, "") || "/";
}

function navigate(path, { replace = false } = {}) {
  closeModal();
  state.mobileNavOpen = false;
  syncSidebarDrawer();

  if (replace) {
    window.history.replaceState({}, "", path);
  } else if (window.location.pathname !== path) {
    window.history.pushState({}, "", path);
  }
  renderRoute();
}

async function refreshPendingRequestsBadge() {
  if (!state.user) {
    setPendingRequestsCount(0);
    return;
  }
  try {
    const rec = await api.peticionesRecibidas();
    const count = (rec?.grupos?.length || 0) + (rec?.entrenadores?.length || 0);
    setPendingRequestsCount(count);
  } catch {
    // Silencioso en background
  }
}

async function handleLogout() {
  try {
    await api.logout();
  } catch {
    // Limpiar sesión igualmente
  }
  const wasDemo = state.demoMode;
  clearSession();
  if (wasDemo) setDemoMode(false);
  currentShellMounted = false;
  showToast("Sesión cerrada.", "info");
  navigate("/login", { replace: true });
}

function buildNavItems() {
  const items = [
    { href: "/calendario", label: "Calendario", icon: ICONS.calendar },
    { href: "/entrenamientos", label: "Mis entrenamientos", icon: ICONS.clipboard },
    { href: "/plantillas", label: "Plantillas", icon: ICONS.layers },
    { href: "/grupos", label: "Grupos", icon: ICONS.users },
    { href: "/entrenadores", label: "Entrenadores y deportistas", icon: ICONS.handshake },
    { href: "/peticiones", label: "Peticiones", icon: ICONS.inbox, badge: true },
    { href: "/cuenta", label: "Mi cuenta", icon: ICONS.user }
  ];
  if (state.user?.es_admin) {
    items.push({ href: "/admin", label: "Administración", icon: ICONS.shield });
  }
  return items;
}

function mountAuthenticatedShell() {
  const appRoot = document.getElementById("app");
  const navItems = buildNavItems();

  appRoot.innerHTML = `
    <div class="app-shell">
      <header class="mobile-topbar">
        <button type="button" class="btn-icon" id="btn-open-nav" aria-label="Abrir menú de navegación" aria-expanded="false" aria-controls="app-sidebar">
          ${ICONS.menu}
        </button>
        <a href="/calendario" data-link class="brand-link">
          <span class="brand-mark">${ICONS.activity}</span>
          <span class="brand-text">PLANIFICADOR</span>
        </a>
        <a href="/peticiones" data-link class="btn-icon" aria-label="Buzón de peticiones" style="position:relative;">
          ${ICONS.inbox}
          <span class="nav-badge" data-mobile-badge hidden style="position:absolute;top:-4px;right:-4px;min-width:18px;height:18px;font-size:0.7rem;">0</span>
        </a>
      </header>

      <div class="sidebar-overlay" id="sidebar-overlay" hidden></div>

      <aside id="app-sidebar" class="sidebar" aria-label="Navegación principal">
        <div class="sidebar-header">
          <a href="/calendario" data-link class="brand-link">
            <span class="brand-mark">${ICONS.activity}</span>
            <span class="brand-text">PLANIFICADOR</span>
          </a>
          <button type="button" class="btn-icon btn-icon--sm sidebar-close-btn" id="btn-close-nav" aria-label="Cerrar menú">
            ${ICONS.close}
          </button>
        </div>

        <div class="sidebar-user">
          <div>
            <span class="sidebar-user-name">${escapeHtml(state.user?.nombre_usuario || "")}</span>
            <span class="sidebar-user-role">${state.user?.es_admin ? "Administrador" : "Deportista / Entrenador"}</span>
          </div>
          ${state.demoMode ? '<span class="demo-pill">Demo</span>' : ""}
        </div>

        <nav class="sidebar-nav">
          ${navItems
            .map(
              (item) => `
                <a href="${item.href}" data-link data-nav-href="${item.href}" class="nav-item">
                  <span class="nav-item-main">${item.icon}<span>${escapeHtml(item.label)}</span></span>
                  ${item.badge ? '<span class="nav-badge" data-requests-badge hidden>0</span>' : ""}
                </a>
              `
            )
            .join("")}
        </nav>

        <div class="sidebar-footer">
          <button type="button" id="btn-logout" class="btn btn--secondary btn--block">
            ${ICONS.logout} Cerrar sesión
          </button>
        </div>
      </aside>

      <main id="main-content" class="app-main" tabindex="-1"></main>
    </div>
  `;

  currentShellMounted = true;

  document.getElementById("btn-open-nav")?.addEventListener("click", () => {
    state.mobileNavOpen = true;
    syncSidebarDrawer();
  });

  document.getElementById("btn-close-nav")?.addEventListener("click", () => {
    state.mobileNavOpen = false;
    syncSidebarDrawer();
  });

  document.getElementById("sidebar-overlay")?.addEventListener("click", () => {
    state.mobileNavOpen = false;
    syncSidebarDrawer();
  });

  document.getElementById("btn-logout")?.addEventListener("click", handleLogout);
  syncBadgesUI();
}

function syncSidebarDrawer() {
  const sidebar = document.getElementById("app-sidebar");
  const overlay = document.getElementById("sidebar-overlay");
  const openBtn = document.getElementById("btn-open-nav");
  if (!sidebar || !overlay) return;

  sidebar.classList.toggle("is-open", state.mobileNavOpen);
  overlay.hidden = !state.mobileNavOpen;
  if (openBtn) openBtn.setAttribute("aria-expanded", String(state.mobileNavOpen));
}

function syncBadgesUI() {
  const count = state.pendingRequestsCount;
  document.querySelectorAll("[data-requests-badge], [data-mobile-badge]").forEach((el) => {
    el.textContent = count > 99 ? "99+" : String(count);
    el.hidden = count <= 0;
  });
}

function setActiveNavLink(navHref) {
  document.querySelectorAll("[data-nav-href]").forEach((link) => {
    const active = link.dataset.navHref === navHref;
    link.classList.toggle("is-active", active);
    if (active) {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }
  });
}

function matchRoute(path) {
  for (const r of ROUTES) {
    const m = path.match(r.pattern);
    if (m) {
      return { route: r, params: { id: m[1] ? decodeURIComponent(m[1]) : undefined } };
    }
  }
  return null;
}

const routerContext = {
  navigate,
  refreshBadges: refreshPendingRequestsBadge,
  async onLoginSuccess() {
    currentShellMounted = false;
    await refreshPendingRequestsBadge();
    navigate("/calendario", { replace: true });
  }
};

async function renderRoute() {
  const token = ++currentRenderToken;
  const path = getCurrentPath();
  const isPublic = PUBLIC_PATHS.has(path);

  // Guardias de autenticación
  if (!state.user && !isPublic) {
    currentShellMounted = false;
    window.history.replaceState({}, "", "/login");
    return renderRoute();
  }

  if (state.user && isPublic) {
    window.history.replaceState({}, "", "/calendario");
    return renderRoute();
  }

  const matched = matchRoute(path);
  const appRoot = document.getElementById("app");

  if (!matched) {
    document.title = "No encontrado — Planificador de Entrenamientos";
    if (state.user) {
      if (!currentShellMounted) mountAuthenticatedShell();
      setActiveNavLink("");
      const mainEl = document.getElementById("main-content");
      mainEl.innerHTML = `
        <div class="page-container">
          <div class="card state-box">
            <div class="state-icon">${ICONS.alert}</div>
            <h1 class="state-title">Página no encontrada (404)</h1>
            <p class="state-text">La ruta solicitada no existe en la aplicación.</p>
            <a href="/calendario" data-link class="btn btn--primary">Ir al calendario</a>
          </div>
        </div>
      `;
    } else {
      navigate("/login", { replace: true });
    }
    return;
  }

  const { route, params } = matched;
  document.title = `${route.title} — Planificador de Entrenamientos`;

  if (route.public) {
    currentShellMounted = false;
    await route.render(appRoot, routerContext, params);
    return;
  }

  if (!currentShellMounted) {
    mountAuthenticatedShell();
  }
  setActiveNavLink(route.nav || path);

  const mainEl = document.getElementById("main-content");
  if (token !== currentRenderToken) return;
  await route.render(mainEl, routerContext, params);
  window.scrollTo({ top: 0 });
}

/* ==========================================================================
   Interceptación global de enlaces [data-link], popstate y arranque (GET /yo)
   ========================================================================== */

document.addEventListener("click", (e) => {
  const link = e.target.closest("a[data-link]");
  if (!link) return;
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
  const href = link.getAttribute("href");
  if (!href || !href.startsWith("/")) return;
  e.preventDefault();
  navigate(href);
});

window.addEventListener("popstate", () => {
  closeModal();
  state.mobileNavOpen = false;
  syncSidebarDrawer();
  renderRoute();
});

subscribe((event) => {
  if (event === "badges") {
    syncBadgesUI();
  }
});

onUnauthorized(() => {
  currentShellMounted = false;
  if (window.location.pathname !== "/login") {
    showToast("Tu sesión ha expirado. Inicia sesión de nuevo.", "warning");
    navigate("/login", { replace: true });
  }
});

async function bootstrap() {
  // Comprobar sesión activa en el servidor (cookie HttpOnly o Bearer) mediante GET /yo
  try {
    const me = await api.yo();
    if (me && me.nombre_usuario) {
      setSession({
        user: {
          nombre_usuario: me.nombre_usuario,
          es_admin: Boolean(me.es_admin),
          creada_en: me.creada_en,
          expira_en: me.expira_en
        }
      });
      refreshPendingRequestsBadge();
    } else {
      clearSession();
    }
  } catch (err) {
    // Si responde 401 o no hay backend accesible sin sesión válida, limpiamos estado local
    if (err.status === 401 || !state.user) {
      clearSession();
    }
  }

  await renderRoute();
}

bootstrap();

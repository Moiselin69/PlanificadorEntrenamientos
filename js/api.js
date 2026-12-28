/**
 * Cliente API completo según el contrato de guia-frontend.md.
 *
 * Convenciones implementadas:
 * - Cookie HttpOnly (credentials: "include") + Authorization: Bearer <token> si existe.
 * - Codificación segura con encodeURIComponent en todos los nombres de grupo y usuario.
 * - Omisión de parámetros vacíos ("") en query strings y campos opcionales.
 * - Gestión uniforme de errores HTTP (400, 401, 403, 404, 409, 422, 429, 500, 503).
 */

import { state, getApiBaseUrl, clearSession } from "./state.js";
import { handleDemoRequest } from "./demo-backend.js";

export class ApiError extends Error {
  constructor(status, message, data = null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

let unauthorizedHandler = null;

export function onUnauthorized(fn) {
  unauthorizedHandler = fn;
}

function buildQuery(params) {
  if (!params) return "";
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    // Nunca enviar "" en fechas ni filtros query
    if (v !== null && v !== undefined && v !== "") {
      sp.set(k, String(v));
    }
  }
  const qs = sp.toString();
  return qs ? `?${qs}` : "";
}

function encodeSeg(value) {
  return encodeURIComponent(String(value));
}

async function request(method, path, { body, query, skipAuthRedirect = false } = {}) {
  const fullPath = `${path}${buildQuery(query)}`;

  // Modo Demo opcional (desactivado por defecto)
  if (state.demoMode) {
    const demoRes = await handleDemoRequest(method, fullPath, body);
    if (demoRes.status >= 400) {
      if (demoRes.status === 401 && !skipAuthRedirect) {
        clearSession();
        if (unauthorizedHandler) unauthorizedHandler();
      }
      throw new ApiError(demoRes.status, demoRes.data?.error || "Error en la petición", demoRes.data);
    }
    return demoRes.data;
  }

  const baseUrl = getApiBaseUrl();
  const url = `${baseUrl}${fullPath}`;

  const headers = {
    Accept: "application/json"
  };

  if (state.token) {
    headers["Authorization"] = `Bearer ${state.token}`;
  }

  const options = {
    method,
    headers,
    credentials: "include"
  };

  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(url, options);
  } catch (networkErr) {
    throw new ApiError(
      0,
      "No se pudo conectar con el servidor de la API. Comprueba la conexión o la URL configurada.",
      networkErr
    );
  }

  if (response.status === 204) {
    return null;
  }

  let data = null;
  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    try {
      data = await response.json();
    } catch {
      data = null;
    }
  } else {
    try {
      const text = await response.text();
      if (text) data = { raw: text };
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    const serverMsg = data && typeof data.error === "string" ? data.error : null;

    if (response.status === 401 && !skipAuthRedirect) {
      clearSession();
      if (unauthorizedHandler) unauthorizedHandler();
    }

    let friendlyMsg = serverMsg;
    if (!friendlyMsg) {
      switch (response.status) {
        case 400:
          friendlyMsg = "Petición incorrecta. Revisa los datos enviados.";
          break;
        case 401:
          friendlyMsg = "Sesión caducada o credenciales inválidas.";
          break;
        case 403:
          friendlyMsg = "No tienes permisos para realizar esta acción.";
          break;
        case 404:
          friendlyMsg = "Recurso no encontrado.";
          break;
        case 409:
          friendlyMsg = "Conflicto con el estado actual del recurso.";
          break;
        case 422:
          friendlyMsg = "Algunos datos no superan la validación.";
          break;
        case 429:
          friendlyMsg = "Demasiados intentos. Espera un momento antes de reintentar.";
          break;
        case 503:
          friendlyMsg = "Servicio temporalmente ocupado. Inténtalo de nuevo.";
          break;
        default:
          friendlyMsg = response.status >= 500
            ? "Error interno del servidor."
            : `Error inesperado (HTTP ${response.status}).`;
      }
    } else if (response.status === 500) {
      friendlyMsg = "Error interno del servidor.";
    }

    throw new ApiError(response.status, friendlyMsg, data);
  }

  return data;
}

/* ==========================================================================
   Catálogo completo de endpoints (Sección 3 de guia-frontend.md)
   ========================================================================== */

export const api = {
  // 3.1 Estado y autenticación
  salud: () => request("GET", "/salud", { skipAuthRedirect: true }),
  registrarUsuario: (payload) => request("POST", "/usuarios", { body: payload, skipAuthRedirect: true }),
  login: (payload) => request("POST", "/login", { body: payload, skipAuthRedirect: true }),
  logout: () => request("POST", "/logout", { skipAuthRedirect: true }),
  yo: () => request("GET", "/yo", { skipAuthRedirect: true }),
  cambiarPasswd: (payload) => request("PUT", "/yo/passwd", { body: payload }),

  // 3.2 Calendario e historial (deportista)
  calendario: (desde, hasta) => request("GET", "/calendario", { query: { desde, hasta } }),
  detalleEntrenamiento: (id) => request("GET", `/entrenamientos/${encodeSeg(id)}`),
  registrarRealizacion: (id, payload) =>
    request("POST", `/entrenamientos/${encodeSeg(id)}/registro`, { body: payload }),

  // 3.3 Entrenamientos creados, asignaciones y seguimiento
  listarEntrenamientos: (desde, hasta) =>
    request("GET", "/entrenamientos", { query: { desde, hasta } }),
  crearEntrenamiento: (payload) => request("POST", "/entrenamientos", { body: payload }),
  editarEntrenamiento: (id, payload) =>
    request("PATCH", `/entrenamientos/${encodeSeg(id)}`, { body: payload }),
  eliminarEntrenamiento: (id) => request("DELETE", `/entrenamientos/${encodeSeg(id)}`),
  asignarEntrenamiento: (id, payload) =>
    request("POST", `/entrenamientos/${encodeSeg(id)}/asignaciones`, { body: payload }),
  desasignarEntrenamiento: (id, { grupo, usuario }) =>
    request("DELETE", `/entrenamientos/${encodeSeg(id)}/asignaciones`, {
      query: grupo ? { grupo } : { usuario }
    }),
  listarRegistrosEntrenamiento: (id) =>
    request("GET", `/entrenamientos/${encodeSeg(id)}/registros`),

  // 3.4 Plantillas
  listarPlantillas: () => request("GET", "/plantillas"),
  crearPlantilla: (payload) => request("POST", "/plantillas", { body: payload }),
  usarPlantilla: (id, payload) =>
    request("POST", `/plantillas/${encodeSeg(id)}/entrenamientos`, { body: payload }),

  // 3.5 Grupos
  listarGrupos: () => request("GET", "/grupos"),
  crearGrupo: (payload) => request("POST", "/grupos", { body: payload }),
  borrarGrupo: (grupo) => request("DELETE", `/grupos/${encodeSeg(grupo)}`),
  cambiarRolMiembro: (grupo, usuario, rol) =>
    request("PUT", `/grupos/${encodeSeg(grupo)}/miembros/${encodeSeg(usuario)}/rol`, {
      body: { rol }
    }),
  eliminarMiembroGrupo: (grupo, usuario) =>
    request("DELETE", `/grupos/${encodeSeg(grupo)}/miembros/${encodeSeg(usuario)}`),

  // 3.6 Peticiones y relaciones entrenador-deportista
  crearPeticionGrupo: (grupo, payload) =>
    request("POST", `/grupos/${encodeSeg(grupo)}/peticiones`, { body: payload }),
  responderPeticionGrupo: (grupo, usuario, aceptar) =>
    request("PUT", `/grupos/${encodeSeg(grupo)}/peticiones/${encodeSeg(usuario)}`, {
      body: { aceptar: Boolean(aceptar) }
    }),
  crearPeticionEntrenador: (payload) =>
    request("POST", "/entrenadores/peticiones", { body: payload }),
  responderPeticionEntrenador: ({ deportista, entrenador, aceptar }) =>
    request("PUT", "/entrenadores/peticiones", {
      body: { deportista, entrenador, aceptar: Boolean(aceptar) }
    }),
  peticionesRecibidas: () => request("GET", "/peticiones/recibidas"),
  peticionesEnviadas: () => request("GET", "/peticiones/enviadas"),
  listarEntrenadores: () => request("GET", "/entrenadores"),
  finalizarRelacionEntrenador: (entrenador, deportista) =>
    request("DELETE", `/entrenadores/${encodeSeg(entrenador)}/deportistas/${encodeSeg(deportista)}`),

  // 3.7 Catálogos
  listarDisciplinas: () => request("GET", "/disciplinas"),
  listarEjercicios: () => request("GET", "/ejercicios"),

  // 3.8 Administración (es_admin = true)
  adminCrearDisciplina: (payload) => request("POST", "/admin/disciplinas", { body: payload }),
  adminCrearEjercicio: (payload) => request("POST", "/admin/ejercicios", { body: payload }),
  adminResetPasswd: (usuario, passwd_nueva) =>
    request("PUT", `/admin/usuarios/${encodeSeg(usuario)}/passwd`, {
      body: { passwd_nueva }
    }),
  adminEliminarUsuario: (usuario) =>
    request("DELETE", `/admin/usuarios/${encodeSeg(usuario)}`)
};

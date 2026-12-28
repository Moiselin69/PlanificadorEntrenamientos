/**
 * Configuración del frontend — Planificador de Entrenamientos
 *
 * En producción detrás de Nginx (mismo origen, recomendado en guia-frontend.md):
 *   API_BASE_URL: "/api"
 *
 * En desarrollo contra subdominio o puerto separado:
 *   API_BASE_URL: "http://localhost:3000"
 *   (también se puede ajustar desde el enlace "Configurar API" en /login)
 */
window.APP_CONFIG = {
  API_BASE_URL: "/api"
};

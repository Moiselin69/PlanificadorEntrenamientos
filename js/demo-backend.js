/**
 * Simulador en memoria del contrato API de guia-frontend.md.
 *
 * IMPORTANTE: Está DESACTIVADO por defecto. Solo se ejecuta si el usuario
 * pulsa explícitamente "Entrar en Modo Demo" desde la pantalla de /login.
 * En modo normal todas las peticiones salen vía fetch() real al backend.
 */

import { getTodayISO, addDaysISO } from "./utils.js";

let db = null;

function createInitialDb() {
  const today = getTodayISO();
  const yesterday = addDaysISO(today, -1);
  const twoDaysAgo = addDaysISO(today, -2);
  const tomorrow = addDaysISO(today, 1);
  const inTwoDays = addDaysISO(today, 2);

  return {
    currentUser: "moises",
    nextId: 100,
    users: {
      moises: { nombre_usuario: "moises", email: "moises@ejemplo.com", es_admin: true, passwd: "DemoPassword123" },
      carlos_coach: { nombre_usuario: "carlos_coach", email: "carlos@ejemplo.com", es_admin: false, passwd: "DemoPassword123" },
      ana_runner: { nombre_usuario: "ana_runner", email: "ana@ejemplo.com", es_admin: false, passwd: "DemoPassword123" },
      lucia_kayak: { nombre_usuario: "lucia_kayak", email: "lucia@ejemplo.com", es_admin: false, passwd: "DemoPassword123" }
    },
    disciplinas: [
      { nombre: "Piragua", permite_distancia: true, permite_repeticiones: false, requiere_ejercicio: false, permite_peso: false },
      { nombre: "Gimnasio", permite_distancia: false, permite_repeticiones: true, requiere_ejercicio: true, permite_peso: true },
      { nombre: "Carrera", permite_distancia: true, permite_repeticiones: false, requiere_ejercicio: false, permite_peso: false },
      { nombre: "Natación", permite_distancia: true, permite_repeticiones: false, requiere_ejercicio: false, permite_peso: false },
      { nombre: "Bicicleta", permite_distancia: true, permite_repeticiones: false, requiere_ejercicio: false, permite_peso: false }
    ],
    ejercicios: [
      { nombre: "Sentadilla trasera" },
      { nombre: "Remo con barra" },
      { nombre: "Press banca" },
      { nombre: "Dominadas pronas" },
      { nombre: "Peso muerto rumano" }
    ],
    entrenamientos: [
      {
        id: 1,
        es_plantilla: false,
        disciplina: "Piragua",
        fecha_programada: today,
        titulo: "Series aeróbicas en agua — 1000m",
        notas: "Mantener rotación completa de tronco y cadencia estable. Llevar cubrebañeras.",
        creado_por: "carlos_coach",
        grupos: ["Club Piragua Norte"],
        usuarios: [],
        bloques: [
          {
            bloque_orden: 1,
            bloque_nombre: "Calentamiento",
            vueltas: 1,
            series: [
              { serie_orden: 1, ejercicio: null, cantidad_series: 1, tipo_trabajo: "DISTANCIA", valor_trabajo: 2000, peso_kg: null, tipo_descanso: "NINGUNO", valor_descanso: null, serie_notas: "Paleo continuo Z1-Z2" }
            ]
          },
          {
            bloque_orden: 2,
            bloque_nombre: "Parte principal",
            vueltas: 1,
            series: [
              { serie_orden: 1, ejercicio: null, cantidad_series: 4, tipo_trabajo: "DISTANCIA", valor_trabajo: 1000, peso_kg: null, tipo_descanso: "TIEMPO", valor_descanso: 120, serie_notas: "Ritmo umbral Z3 constante" }
            ]
          },
          {
            bloque_orden: 3,
            bloque_nombre: "Vuelta a la calma",
            vueltas: 1,
            series: [
              { serie_orden: 1, ejercicio: null, cantidad_series: 1, tipo_trabajo: "TIEMPO", valor_trabajo: 600, peso_kg: null, tipo_descanso: "NINGUNO", valor_descanso: null, serie_notas: "Soltura técnica suave" }
            ]
          }
        ]
      },
      {
        id: 2,
        es_plantilla: false,
        disciplina: "Gimnasio",
        fecha_programada: today,
        titulo: "Fuerza específica tren superior",
        notas: "Priorizar fase excéntrica controlada en 3 segundos.",
        creado_por: "moises",
        grupos: [],
        usuarios: ["moises", "lucia_kayak"],
        bloques: [
          {
            bloque_orden: 1,
            bloque_nombre: "Fuerza principal",
            vueltas: 2,
            series: [
              { serie_orden: 1, ejercicio: "Remo con barra", cantidad_series: 4, tipo_trabajo: "REPETICIONES", valor_trabajo: 8, peso_kg: 62.5, tipo_descanso: "TIEMPO", valor_descanso: 90, serie_notas: "Tirón explosivo al esternón" },
              { serie_orden: 2, ejercicio: "Press banca", cantidad_series: 4, tipo_trabajo: "REPETICIONES", valor_trabajo: 8, peso_kg: 55, tipo_descanso: "TIEMPO", valor_descanso: 90, serie_notas: "Escápulas retraídas" }
            ]
          }
        ]
      },
      {
        id: 3,
        es_plantilla: false,
        disciplina: "Carrera",
        fecha_programada: yesterday,
        titulo: "Rodaje continuo progresivo",
        notas: "Terminar los últimos 15 minutos en Z3 cómodo.",
        creado_por: null, // Simula autor borrado ("Usuario eliminado")
        grupos: ["Club Piragua Norte"],
        usuarios: [],
        bloques: [
          {
            bloque_orden: 1,
            bloque_nombre: "Rodaje",
            vueltas: 1,
            series: [
              { serie_orden: 1, ejercicio: null, cantidad_series: 1, tipo_trabajo: "DISTANCIA", valor_trabajo: 8000, peso_kg: null, tipo_descanso: "NINGUNO", valor_descanso: null, serie_notas: "Cadencia 175 ppm" }
            ]
          }
        ]
      },
      {
        id: 4,
        es_plantilla: false,
        disciplina: "Natación",
        fecha_programada: twoDaysAgo,
        titulo: "Aeróbico piscina 25m",
        notas: "Respiración bilateral en el calentamiento.",
        creado_por: "carlos_coach",
        grupos: [],
        usuarios: ["moises"],
        bloques: [
          {
            bloque_orden: 1,
            bloque_nombre: "Bloque aeróbico",
            vueltas: 1,
            series: [
              { serie_orden: 1, ejercicio: null, cantidad_series: 8, tipo_trabajo: "DISTANCIA", valor_trabajo: 200, peso_kg: null, tipo_descanso: "TIEMPO", valor_descanso: 25, serie_notas: "Ritmo sostenido" }
            ]
          }
        ]
      },
      {
        id: 5,
        es_plantilla: false,
        disciplina: "Bicicleta",
        fecha_programada: tomorrow,
        titulo: "Fondo aeróbico Z2 en carretera",
        notas: "Llevar 2 bidones y mantener 85-95 rpm.",
        creado_por: "moises",
        grupos: ["Club Piragua Norte"],
        usuarios: ["ana_runner"],
        bloques: [
          {
            bloque_orden: 1,
            bloque_nombre: "Fondo continuo",
            vueltas: 1,
            series: [
              { serie_orden: 1, ejercicio: null, cantidad_series: 1, tipo_trabajo: "TIEMPO", valor_trabajo: 5400, peso_kg: null, tipo_descanso: "NINGUNO", valor_descanso: null, serie_notas: "Sin pasar de Z3 en repechos" }
            ]
          }
        ]
      },
      {
        id: 6,
        es_plantilla: false,
        disciplina: "Carrera",
        fecha_programada: inTwoDays,
        titulo: "Series cortas de velocidad",
        notas: "Calentar bien tobillos antes de empezar.",
        creado_por: "moises",
        grupos: [],
        usuarios: [],
        bloques: [
          {
            bloque_orden: 1,
            bloque_nombre: "Velocidad",
            vueltas: 1,
            series: [
              { serie_orden: 1, ejercicio: null, cantidad_series: 10, tipo_trabajo: "DISTANCIA", valor_trabajo: 200, peso_kg: null, tipo_descanso: "DISTANCIA", valor_descanso: 200, serie_notas: "Trote suave de recuperación" }
            ]
          }
        ]
      },
      // Plantillas
      {
        id: 50,
        es_plantilla: true,
        disciplina: "Piragua",
        fecha_programada: null,
        titulo: "Test 4 × 1000m ritmo competición",
        notas: "Plantilla base para microciclo de carga.",
        creado_por: "moises",
        grupos: [],
        usuarios: [],
        bloques: [
          {
            bloque_orden: 1,
            bloque_nombre: "Series test",
            vueltas: 1,
            series: [
              { serie_orden: 1, ejercicio: null, cantidad_series: 4, tipo_trabajo: "DISTANCIA", valor_trabajo: 1000, peso_kg: null, tipo_descanso: "TIEMPO", valor_descanso: 180, serie_notas: "Anotar tiempos parciales" }
            ]
          }
        ]
      },
      {
        id: 51,
        es_plantilla: true,
        disciplina: "Gimnasio",
        fecha_programada: null,
        titulo: "Full-body fuerza máxima",
        notas: "Calentamiento articular previo 10 min.",
        creado_por: "moises",
        grupos: [],
        usuarios: [],
        bloques: [
          {
            bloque_orden: 1,
            bloque_nombre: "Básicos",
            vueltas: 1,
            series: [
              { serie_orden: 1, ejercicio: "Sentadilla trasera", cantidad_series: 5, tipo_trabajo: "REPETICIONES", valor_trabajo: 5, peso_kg: 80, tipo_descanso: "TIEMPO", valor_descanso: 150, serie_notas: "RIR 2" },
              { serie_orden: 2, ejercicio: "Dominadas pronas", cantidad_series: 4, tipo_trabajo: "REPETICIONES", valor_trabajo: 8, peso_kg: 10, tipo_descanso: "TIEMPO", valor_descanso: 120, serie_notas: "Rango completo" }
            ]
          }
        ]
      }
    ],
    registros: [
      {
        entrenamiento_id: 4,
        deportista: "moises",
        completado: true,
        fecha_realizacion: twoDaysAgo,
        distancia_km: 1.6,
        esfuerzo: 7,
        comentario: "Buenas sensaciones en el agua, ritmo clavado en 1:45/100m.",
        registrado_en: `${twoDaysAgo} 19:15:00`
      },
      {
        entrenamiento_id: 2,
        deportista: "lucia_kayak",
        completado: true,
        fecha_realizacion: today,
        distancia_km: null,
        esfuerzo: 8,
        comentario: "Última serie de remo exigente pero limpia.",
        registrado_en: `${today} 11:20:00`
      }
    ],
    grupos: [
      {
        nombre_grupo: "Club Piragua Norte",
        descripcion: "Grupo senior de piragüismo de velocidad y fondo.",
        miembros: [
          { nombre_usuario: "moises", rol: "ADMINISTRADOR", es_creador: true },
          { nombre_usuario: "carlos_coach", rol: "ENTRENADOR", es_creador: false },
          { nombre_usuario: "lucia_kayak", rol: "DEPORTISTA", es_creador: false }
        ]
      }
    ],
    relaciones: [
      { entrenador: "carlos_coach", deportista: "moises" },
      { entrenador: "moises", deportista: "ana_runner" },
      { entrenador: "moises", deportista: "lucia_kayak" }
    ],
    peticionesGrupos: [
      {
        nombre_grupo: "Club Piragua Norte",
        nombre_usuario: "ana_runner",
        tipo: "SOLICITUD",
        rol: null,
        creada_en: `${today} 09:30:00`
      }
    ],
    peticionesEntrenadores: [
      {
        entrenador: "carlos_coach",
        deportista: "ana_runner",
        enviada_por: "carlos_coach",
        creada_en: `${yesterday} 18:00:00`
      }
    ]
  };
}

export function resetDemoData() {
  db = createInitialDb();
}

function ensureDb() {
  if (!db) db = createInitialDb();
  return db;
}

function mapInputBlocksToStored(bloques) {
  return (bloques || []).map((b, bi) => ({
    bloque_orden: bi + 1,
    bloque_nombre: b.nombre,
    vueltas: Number(b.vueltas) || 1,
    series: (b.series || []).map((s, si) => ({
      serie_orden: si + 1,
      ejercicio: s.ejercicio || null,
      cantidad_series: Number(s.cantidad) || 1,
      tipo_trabajo: s.tipo_trabajo,
      valor_trabajo: Number(s.valor_trabajo),
      peso_kg: s.peso_kg != null ? Number(s.peso_kg) : null,
      tipo_descanso: s.tipo_descanso,
      valor_descanso: s.tipo_descanso === "NINGUNO" ? null : Number(s.valor_descanso),
      serie_notas: s.notas || null
    }))
  }));
}

export async function handleDemoRequest(method, fullPath, body) {
  const store = ensureDb();
  const [rawPath, rawQuery] = fullPath.split("?");
  const query = new URLSearchParams(rawQuery || "");
  const me = store.currentUser;
  const today = getTodayISO();

  const ok = (data, status = 200) => ({ status, data });
  const fail = (status, error) => ({ status, data: { error } });

  // 3.1 Auth
  if (method === "GET" && rawPath === "/salud") return ok({ estado: "ok", modo: "demo" });

  if (method === "POST" && rawPath === "/usuarios") {
    if (store.users[body.nombre_usuario]) return fail(409, "Ese nombre de usuario ya existe.");
    store.users[body.nombre_usuario] = { ...body, es_admin: false };
    return ok({ creado: true }, 201);
  }

  if (method === "POST" && rawPath === "/login") {
    const user = Object.values(store.users).find(
      (u) => u.nombre_usuario === body.identificador || u.email === body.identificador
    );
    if (!user) return fail(401, "Credenciales incorrectas.");
    store.currentUser = user.nombre_usuario;
    return ok({
      token: "demo-token-jwt",
      expira_en: `${addDaysISO(today, 7)} 23:59:59`,
      usuario: { nombre_usuario: user.nombre_usuario, es_admin: user.es_admin }
    });
  }

  if (method === "POST" && rawPath === "/logout") return ok(null, 204);

  if (method === "GET" && rawPath === "/yo") {
    const u = store.users[me];
    if (!u) return fail(401, "Sin sesión activa.");
    return ok({
      nombre_usuario: u.nombre_usuario,
      es_admin: u.es_admin,
      creada_en: `${today} 08:00:00`,
      expira_en: `${addDaysISO(today, 7)} 23:59:59`
    });
  }

  if (method === "PUT" && rawPath === "/yo/passwd") {
    return ok(null, 204);
  }

  // 3.2 Calendario
  if (method === "GET" && rawPath === "/calendario") {
    const desde = query.get("desde");
    const hasta = query.get("hasta");
    if (!desde || !hasta) return fail(422, "Los parámetros desde y hasta son obligatorios.");
    const myGroups = store.grupos
      .filter((g) => g.miembros.some((m) => m.nombre_usuario === me))
      .map((g) => g.nombre_grupo);

    const assigned = store.entrenamientos
      .filter((w) => {
        if (w.es_plantilla || !w.fecha_programada) return false;
        if (w.fecha_programada < desde || w.fecha_programada > hasta) return false;
        const direct = w.usuarios.includes(me);
        const viaGroup = w.grupos.some((g) => myGroups.includes(g));
        return direct || viaGroup;
      })
      .map((w) => {
        const reg = store.registros.find((r) => r.entrenamiento_id === w.id && r.deportista === me);
        return {
          id: w.id,
          disciplina: w.disciplina,
          fecha_programada: w.fecha_programada,
          titulo: w.titulo,
          notas: w.notas,
          creado_por: w.creado_por,
          asignado_directamente: w.usuarios.includes(me),
          grupos: w.grupos.filter((g) => myGroups.includes(g)),
          completado: reg ? reg.completado : null,
          fecha_realizacion: reg ? reg.fecha_realizacion : null,
          distancia_km: reg ? reg.distancia_km : null,
          esfuerzo: reg ? reg.esfuerzo : null,
          comentario: reg ? reg.comentario : null
        };
      });
    return ok(assigned);
  }

  // Detalle / Editar / Eliminar entrenamiento o plantilla
  let m = rawPath.match(/^\/entrenamientos\/([^/]+)$/);
  if (m) {
    const id = Number(decodeURIComponent(m[1]));
    const idx = store.entrenamientos.findIndex((w) => w.id === id);
    if (idx === -1) return fail(404, "Entrenamiento no encontrado.");
    const w = store.entrenamientos[idx];

    if (method === "GET") return ok({ ...w });

    const isLocked = !w.es_plantilla && w.fecha_programada <= today && (w.grupos.length > 0 || w.usuarios.length > 0);
    if (isLocked) return fail(409, "No se puede modificar ni borrar un entrenamiento que ya pertenece al historial.");

    if (method === "PATCH") {
      if (body.disciplina) w.disciplina = body.disciplina;
      if (body.fecha_programada) w.fecha_programada = body.fecha_programada;
      if (body.titulo !== undefined && body.titulo !== null) w.titulo = body.titulo || null;
      if (body.notas !== undefined && body.notas !== null) w.notas = body.notas || null;
      if (body.bloques) w.bloques = mapInputBlocksToStored(body.bloques);
      return ok(null, 204);
    }

    if (method === "DELETE") {
      store.entrenamientos.splice(idx, 1);
      return ok(null, 204);
    }
  }

  // Registrar realización
  m = rawPath.match(/^\/entrenamientos\/([^/]+)\/registro$/);
  if (m && method === "POST") {
    const id = Number(decodeURIComponent(m[1]));
    const workout = store.entrenamientos.find((w) => w.id === id);
    if (!workout) return fail(404, "Entrenamiento no encontrado.");
    const exists = store.registros.some((r) => r.entrenamiento_id === id && r.deportista === me);
    if (exists) return fail(409, "Ya has registrado la realización de este entrenamiento.");

    const completado = Boolean(body.completado);
    let distanciaKm = null;
    if (completado && body.distancia_km !== undefined && body.distancia_km !== null) {
      const disc = store.disciplinas.find((d) => d.nombre === workout.disciplina);
      if (disc && !disc.permite_distancia) {
        return fail(422, "Esta disciplina no permite registrar distancia.");
      }
      const num = Number(body.distancia_km);
      if (!Number.isFinite(num) || num < 0.001 || num > 999.999) {
        return fail(422, "La distancia debe estar entre 0.001 y 999.999 km.");
      }
      distanciaKm = num;
    }

    store.registros.push({
      entrenamiento_id: id,
      deportista: me,
      completado,
      fecha_realizacion: completado ? (body.fecha_realizacion || today) : null,
      distancia_km: distanciaKm,
      esfuerzo: completado ? (body.esfuerzo ?? null) : null,
      comentario: body.comentario || null,
      registrado_en: `${today} ${new Date().toTimeString().slice(0, 8)}`
    });
    return ok({ registrado: true }, 201);
  }

  // Listar registros de un entrenamiento
  m = rawPath.match(/^\/entrenamientos\/([^/]+)\/registros$/);
  if (m && method === "GET") {
    const id = Number(decodeURIComponent(m[1]));
    return ok(store.registros.filter((r) => r.entrenamiento_id === id));
  }

  // Asignaciones
  m = rawPath.match(/^\/entrenamientos\/([^/]+)\/asignaciones$/);
  if (m) {
    const id = Number(decodeURIComponent(m[1]));
    const w = store.entrenamientos.find((x) => x.id === id);
    if (!w) return fail(404, "Entrenamiento no encontrado.");

    if (method === "POST") {
      if (body.grupo) {
        if (w.grupos.includes(body.grupo)) return fail(409, "Ya está asignado a ese grupo.");
        w.grupos.push(body.grupo);
      } else if (body.destinatario) {
        if (w.usuarios.includes(body.destinatario)) return fail(409, "Ya está asignado a ese usuario.");
        w.usuarios.push(body.destinatario);
      }
      return ok({ asignado: true }, 201);
    }

    if (method === "DELETE") {
      if (w.fecha_programada <= today) return fail(409, "No se puede desasignar un entrenamiento en historial.");
      const g = query.get("grupo");
      const u = query.get("usuario");
      if (g) w.grupos = w.grupos.filter((x) => x !== g);
      if (u) w.usuarios = w.usuarios.filter((x) => x !== u);
      return ok(null, 204);
    }
  }

  // Entrenamientos creados
  if (rawPath === "/entrenamientos") {
    if (method === "GET") {
      const desde = query.get("desde");
      const hasta = query.get("hasta");
      const list = store.entrenamientos.filter((w) => {
        if (w.es_plantilla || w.creado_por !== me) return false;
        if (desde && w.fecha_programada < desde) return false;
        if (hasta && w.fecha_programada > hasta) return false;
        return true;
      });
      return ok(list);
    }
    if (method === "POST") {
      const newId = ++store.nextId;
      store.entrenamientos.push({
        id: newId,
        es_plantilla: false,
        disciplina: body.disciplina,
        fecha_programada: body.fecha_programada,
        titulo: body.titulo || null,
        notas: body.notas || null,
        creado_por: me,
        grupos: [],
        usuarios: [],
        bloques: mapInputBlocksToStored(body.bloques)
      });
      return ok({ id: newId }, 201);
    }
  }

  // Plantillas
  if (rawPath === "/plantillas") {
    if (method === "GET") {
      return ok(store.entrenamientos.filter((w) => w.es_plantilla && w.creado_por === me));
    }
    if (method === "POST") {
      const newId = ++store.nextId;
      store.entrenamientos.push({
        id: newId,
        es_plantilla: true,
        disciplina: body.disciplina,
        fecha_programada: null,
        titulo: body.titulo,
        notas: body.notas || null,
        creado_por: me,
        grupos: [],
        usuarios: [],
        bloques: mapInputBlocksToStored(body.bloques)
      });
      return ok({ id: newId }, 201);
    }
  }

  m = rawPath.match(/^\/plantillas\/([^/]+)\/entrenamientos$/);
  if (m && method === "POST") {
    const tplId = Number(decodeURIComponent(m[1]));
    const tpl = store.entrenamientos.find((w) => w.id === tplId && w.es_plantilla);
    if (!tpl) return fail(404, "Plantilla no encontrada.");
    const newId = ++store.nextId;
    store.entrenamientos.push({
      id: newId,
      es_plantilla: false,
      disciplina: tpl.disciplina,
      fecha_programada: body.fecha_programada,
      titulo: body.titulo || tpl.titulo,
      notas: body.notas !== undefined ? body.notas : tpl.notas,
      creado_por: me,
      grupos: [],
      usuarios: [],
      bloques: body.bloques ? mapInputBlocksToStored(body.bloques) : JSON.parse(JSON.stringify(tpl.bloques))
    });
    return ok({ id: newId }, 201);
  }

  // Grupos
  if (rawPath === "/grupos") {
    if (method === "GET") {
      const myGroups = store.grupos
        .filter((g) => g.miembros.some((mb) => mb.nombre_usuario === me))
        .map((g) => ({
          ...g,
          mi_rol: g.miembros.find((mb) => mb.nombre_usuario === me).rol
        }));
      return ok(myGroups);
    }
    if (method === "POST") {
      if (store.grupos.some((g) => g.nombre_grupo === body.nombre_grupo)) {
        return fail(409, "Ya existe un grupo con ese nombre.");
      }
      store.grupos.push({
        nombre_grupo: body.nombre_grupo,
        descripcion: body.descripcion || null,
        miembros: [{ nombre_usuario: me, rol: "ADMINISTRADOR", es_creador: true }]
      });
      return ok({ creado: true }, 201);
    }
  }

  m = rawPath.match(/^\/grupos\/([^/]+)$/);
  if (m && method === "DELETE") {
    const gName = decodeURIComponent(m[1]);
    store.grupos = store.grupos.filter((g) => g.nombre_grupo !== gName);
    return ok(null, 204);
  }

  m = rawPath.match(/^\/grupos\/([^/]+)\/miembros\/([^/]+)\/rol$/);
  if (m && method === "PUT") {
    const gName = decodeURIComponent(m[1]);
    const uName = decodeURIComponent(m[2]);
    const grp = store.grupos.find((g) => g.nombre_grupo === gName);
    if (!grp) return fail(404, "Grupo no encontrado.");
    const mb = grp.miembros.find((x) => x.nombre_usuario === uName);
    if (!mb) return fail(404, "Miembro no encontrado.");
    mb.rol = body.rol;
    return ok(null, 204);
  }

  m = rawPath.match(/^\/grupos\/([^/]+)\/miembros\/([^/]+)$/);
  if (m && method === "DELETE") {
    const gName = decodeURIComponent(m[1]);
    const uName = decodeURIComponent(m[2]);
    const grp = store.grupos.find((g) => g.nombre_grupo === gName);
    if (!grp) return fail(404, "Grupo no encontrado.");
    grp.miembros = grp.miembros.filter((x) => x.nombre_usuario !== uName);
    return ok(null, 204);
  }

  // Peticiones de grupo
  m = rawPath.match(/^\/grupos\/([^/]+)\/peticiones$/);
  if (m && method === "POST") {
    const gName = decodeURIComponent(m[1]);
    store.peticionesGrupos.push({
      nombre_grupo: gName,
      nombre_usuario: body.nombre_usuario,
      tipo: body.nombre_usuario === me ? "SOLICITUD" : "INVITACION",
      rol: body.rol || null,
      creada_en: `${today} 12:00:00`
    });
    return ok({ enviada: true }, 201);
  }

  m = rawPath.match(/^\/grupos\/([^/]+)\/peticiones\/([^/]+)$/);
  if (m && method === "PUT") {
    const gName = decodeURIComponent(m[1]);
    const uName = decodeURIComponent(m[2]);
    const idx = store.peticionesGrupos.findIndex((p) => p.nombre_grupo === gName && p.nombre_usuario === uName);
    if (idx === -1) return fail(404, "Petición no encontrada.");
    const [pet] = store.peticionesGrupos.splice(idx, 1);
    if (body.aceptar) {
      const grp = store.grupos.find((g) => g.nombre_grupo === gName);
      if (grp && !grp.miembros.some((x) => x.nombre_usuario === uName)) {
        grp.miembros.push({ nombre_usuario: uName, rol: pet.rol || "DEPORTISTA", es_creador: false });
      }
    }
    return ok(null, 204);
  }

  // Entrenadores y peticiones
  if (rawPath === "/entrenadores" && method === "GET") {
    return ok({
      entrenadores: store.relaciones.filter((r) => r.deportista === me).map((r) => r.entrenador),
      deportistas: store.relaciones.filter((r) => r.entrenador === me).map((r) => r.deportista)
    });
  }

  m = rawPath.match(/^\/entrenadores\/([^/]+)\/deportistas\/([^/]+)$/);
  if (m && method === "DELETE") {
    const ent = decodeURIComponent(m[1]);
    const dep = decodeURIComponent(m[2]);
    store.relaciones = store.relaciones.filter((r) => !(r.entrenador === ent && r.deportista === dep));
    return ok(null, 204);
  }

  if (rawPath === "/entrenadores/peticiones") {
    if (method === "POST") {
      store.peticionesEntrenadores.push({
        entrenador: body.entrenador,
        deportista: body.deportista,
        enviada_por: me,
        creada_en: `${today} 12:00:00`
      });
      return ok({ enviada: true }, 201);
    }
    if (method === "PUT") {
      const idx = store.peticionesEntrenadores.findIndex(
        (p) => p.entrenador === body.entrenador && p.deportista === body.deportista
      );
      if (idx === -1) return fail(404, "Petición no encontrada.");
      store.peticionesEntrenadores.splice(idx, 1);
      if (body.aceptar) {
        store.relaciones.push({ entrenador: body.entrenador, deportista: body.deportista });
      }
      return ok(null, 204);
    }
  }

  if (rawPath === "/peticiones/recibidas" && method === "GET") {
    const adminGroups = store.grupos
      .filter((g) => g.miembros.some((mb) => mb.nombre_usuario === me && mb.rol === "ADMINISTRADOR"))
      .map((g) => g.nombre_grupo);
    return ok({
      grupos: store.peticionesGrupos.filter(
        (p) => (p.tipo === "INVITACION" && p.nombre_usuario === me) || (p.tipo === "SOLICITUD" && adminGroups.includes(p.nombre_grupo))
      ),
      entrenadores: store.peticionesEntrenadores.filter(
        (p) => p.enviada_por !== me && (p.entrenador === me || p.deportista === me)
      )
    });
  }

  if (rawPath === "/peticiones/enviadas" && method === "GET") {
    const adminGroups = store.grupos
      .filter((g) => g.miembros.some((mb) => mb.nombre_usuario === me && mb.rol === "ADMINISTRADOR"))
      .map((g) => g.nombre_grupo);
    return ok({
      grupos: store.peticionesGrupos.filter(
        (p) => (p.tipo === "SOLICITUD" && p.nombre_usuario === me) || (p.tipo === "INVITACION" && adminGroups.includes(p.nombre_grupo))
      ),
      entrenadores: store.peticionesEntrenadores.filter((p) => p.enviada_por === me)
    });
  }

  // Catálogos y Admin
  if (rawPath === "/disciplinas" && method === "GET") return ok(store.disciplinas);
  if (rawPath === "/ejercicios" && method === "GET") return ok(store.ejercicios);

  if (rawPath === "/admin/disciplinas" && method === "POST") {
    if (store.disciplinas.some((d) => d.nombre.toLowerCase() === body.nombre.toLowerCase())) {
      return fail(409, "Ya existe una disciplina con ese nombre.");
    }
    store.disciplinas.push({ ...body });
    return ok({ creada: true }, 201);
  }

  if (rawPath === "/admin/ejercicios" && method === "POST") {
    if (store.ejercicios.some((e) => e.nombre.toLowerCase() === body.nombre.toLowerCase())) {
      return fail(409, "Ya existe ese ejercicio.");
    }
    store.ejercicios.push({ nombre: body.nombre });
    return ok({ creado: true }, 201);
  }

  m = rawPath.match(/^\/admin\/usuarios\/([^/]+)\/passwd$/);
  if (m && method === "PUT") {
    const uName = decodeURIComponent(m[1]);
    if (!store.users[uName]) return fail(404, "Usuario no encontrado.");
    store.users[uName].passwd = body.passwd_nueva;
    return ok(null, 204);
  }

  m = rawPath.match(/^\/admin\/usuarios\/([^/]+)$/);
  if (m && method === "DELETE") {
    const uName = decodeURIComponent(m[1]);
    if (!store.users[uName]) return fail(404, "Usuario no encontrado.");
    delete store.users[uName];
    return ok(null, 204);
  }

  return fail(404, `Ruta demo no implementada: ${method} ${rawPath}`);
}

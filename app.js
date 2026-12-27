/* ==========================================================================
   Prototipo UI/UX — Visualizador Diario de Entrenamientos
   JavaScript puro (sin frameworks, sin backend ni APIs)
   ========================================================================== */

(function () {
  "use strict";

  /* ------------------------------------------------------------------------
     Catálogo de disciplinas e iconos SVG inline (sin emojis)
     ------------------------------------------------------------------------ */
  const SPORTS = {
    kayak: {
      name: "Piragua",
      icon: '<svg class="icon icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 17c2-1 4-1 6 0s4 1 6 0 4-1 6 0"></path><path d="M4 13h16l-2 3H6l-2-3Z"></path><path d="M9 5l6 10"></path><path d="M7.5 4.5l3 1"></path></svg>'
    },
    gym: {
      name: "Gimnasio",
      icon: '<svg class="icon icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6.5 6.5v11"></path><path d="M17.5 6.5v11"></path><path d="M3 9v6"></path><path d="M21 9v6"></path><path d="M6.5 12h11"></path></svg>'
    },
    run: {
      name: "Carrera",
      icon: '<svg class="icon icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="14" cy="4" r="2"></circle><path d="M10 9l4 1 2 4"></path><path d="M7 13l3-4 2 4-3 5"></path><path d="M13 14l4 2 2 4"></path></svg>'
    },
    bike: {
      name: "Bicicleta",
      icon: '<svg class="icon icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="6" cy="17" r="3"></circle><circle cx="18" cy="17" r="3"></circle><path d="M6 17l4-8h4l4 8"></path><path d="M10 9l2 8"></path><path d="M13 6h3"></path></svg>'
    },
    swim: {
      name: "Natación",
      icon: '<svg class="icon icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="16" cy="6" r="2"></circle><path d="M4 15c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 4 0"></path><path d="M4 19c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 4 0"></path><path d="M6 12l4-3 3 2 3-1"></path></svg>'
    }
  };

  const ICONS = {
    clock: '<svg class="icon icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle><polyline points="12 7 12 12 15 14"></polyline></svg>',
    distance: '<svg class="icon icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="6" cy="18" r="2"></circle><circle cx="18" cy="6" r="2"></circle><path d="M6 16V9a3 3 0 0 1 3-3h7"></path></svg>',
    intensity: '<svg class="icon icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="22 12 18 12 15 20 9 4 6 12 2 12"></polyline></svg>',
    note: '<svg class="icon icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>',
    check: '<svg class="icon icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"></polyline></svg>',
    chevron: '<svg class="icon block-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"></polyline></svg>',
    rest: '<svg class="icon icon-lg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>'
  };

  /* ------------------------------------------------------------------------
     Datos estáticos de muestra para el prototipo semanal (7 días)
     Incluye las 5 disciplinas, sesiones dobles y 1 día de descanso.
     ------------------------------------------------------------------------ */
  const TODAY_INDEX = 6; // Domingo 27 Dic (HOY)

  const WEEK_PLAN = [
    {
      id: "lun-21",
      abbr: "L",
      dayNum: "21",
      fullLabel: "Lun 21 Dic",
      sessions: [
        {
          id: "s-lun-run",
          sport: "run",
          slot: "Sesión única · Tarde",
          title: "Series de umbral en pista",
          subtitle: "Ritmo constante sin reventar las dos últimas repeticiones",
          duration: "50 min",
          volume: "9,5 km",
          intensity: "Z4",
          intensitySub: "4:10 /km",
          coachNote: "Busca cadencia ágil (175–180 ppm). Si el viento pega fuerte en la contrarrecta, guíate por esfuerzo y no por el reloj.",
          gear: "Zapatillas mixtas, reloj GPS",
          blocks: [
            {
              id: "b-lun-1",
              phase: "Calentamiento",
              title: "Activación y técnica de carrera",
              summary: "15 min · Z1–Z2",
              expanded: false,
              done: true,
              exercises: [
                { name: "Trote suave progresivo", prescription: "12 min", detail: "Ritmo cómodo, respiración nasal los primeros minutos." },
                { name: "Progresivos en recta", prescription: "4 × 80 m", detail: "Recuperación caminando de vuelta." }
              ]
            },
            {
              id: "b-lun-2",
              phase: "Parte principal",
              title: "Intervalos largos a ritmo umbral",
              summary: "6 × 800 m · Rec 1'30\"",
              expanded: true,
              done: true,
              exercises: [
                { name: "Repeticiones de 800 m", prescription: "6 × 800 m", detail: "Objetivo 3'20\" por serie. Recuperación trotando muy suave 1'30\"." }
              ]
            },
            {
              id: "b-lun-3",
              phase: "Vuelta a la calma",
              title: "Soltura y movilidad",
              summary: "10 min · Z1",
              expanded: false,
              done: true,
              exercises: [
                { name: "Trote de descarga", prescription: "10 min", detail: "Estiramientos suaves de gemelos e isquios al terminar." }
              ]
            }
          ]
        }
      ]
    },
    {
      id: "mar-22",
      abbr: "M",
      dayNum: "22",
      fullLabel: "Mar 22 Dic",
      sessions: [
        {
          id: "s-mar-swim",
          sport: "swim",
          slot: "Sesión única · Mañana",
          title: "Técnica de agarre y aeróbico continuo",
          subtitle: "Piscina de 25 m enfocada en deslizamiento limpio",
          duration: "55 min",
          volume: "2.400 m",
          intensity: "Z2–Z3",
          intensitySub: "Ritmo controlado",
          coachNote: "Prioriza codo alto en la fase de tracción. Usa pullboy solo en el bloque indicado para no perder alineación de cadera.",
          gear: "Pullboy, palas pequeñas, tabla",
          blocks: [
            {
              id: "b-mar-1",
              phase: "Calentamiento",
              title: "Nado suave y sensibilidad",
              summary: "500 m · Z1",
              expanded: false,
              done: true,
              exercises: [
                { name: "Crol continuo suave", prescription: "300 m", detail: "Respiración bilateral cada 3 brazadas." },
                { name: "Punto muerto + recobro", prescription: "4 × 50 m", detail: "Descanso 15\" entre repeticiones." }
              ]
            },
            {
              id: "b-mar-2",
              phase: "Parte principal",
              title: "Bloque aeróbico con pullboy y nado completo",
              summary: "1.600 m · Z3",
              expanded: true,
              done: true,
              exercises: [
                { name: "Crol con pullboy y palas", prescription: "4 × 200 m", detail: "Descanso 25\". Ritmo sostenido sin perder longitud de brazada." },
                { name: "Crol completo progresivo", prescription: "8 × 100 m", detail: "Descanso 20\". De 1 a 4 cómodo, de 5 a 8 a ritmo firme." }
              ]
            },
            {
              id: "b-mar-3",
              phase: "Vuelta a la calma",
              title: "Descarga dorsal y espalda",
              summary: "300 m · Z1",
              expanded: false,
              done: true,
              exercises: [
                { name: "Espalda suave + crol lento", prescription: "300 m", detail: "Alternando 50 m espalda y 50 m crol." }
              ]
            }
          ]
        }
      ]
    },
    {
      id: "mie-23",
      abbr: "X",
      dayNum: "23",
      fullLabel: "Mié 23 Dic",
      sessions: [
        {
          id: "s-mie-bike",
          sport: "bike",
          slot: "Sesión única · Mañana",
          title: "Fondo aeróbico con cadencia alegre",
          subtitle: "Terreno ondulado manteniendo pulso estable",
          duration: "1h 50m",
          volume: "52 km",
          intensity: "Z2",
          intensitySub: "85–95 rpm",
          coachNote: "Hidrátate cada 20 minutos aunque haga frío. En los repechos cortos sube sentado manteniendo cadencia por encima de 80 rpm.",
          gear: "2 bidones (isotónico + agua), cortavientos",
          blocks: [
            {
              id: "b-mie-1",
              phase: "Calentamiento",
              title: "Rodaje progresivo en llano",
              summary: "20 min · Z1–Z2",
              expanded: false,
              done: true,
              exercises: [
                { name: "Pedaleo ligero", prescription: "20 min", detail: "Desarrollo suave, subiendo cadencia poco a poco hasta 90 rpm." }
              ]
            },
            {
              id: "b-mie-2",
              phase: "Parte principal",
              title: "Bloque de fondo + cambios de ritmo cortos",
              summary: "75 min · Z2 / Z3",
              expanded: true,
              done: true,
              exercises: [
                { name: "Fondo continuo en Z2", prescription: "55 min", detail: "Sin pasar de Z3 en subidas." },
                { name: "Cambios de ritmo sentados", prescription: "4 × 5 min", detail: "Z3 medio con 3 min suaves en Z1 entre bloques." }
              ]
            },
            {
              id: "b-mie-3",
              phase: "Vuelta a la calma",
              title: "Soltura final de piernas",
              summary: "15 min · Z1",
              expanded: false,
              done: true,
              exercises: [
                { name: "Llano muy suave", prescription: "15 min", detail: "Cadencia alta (>90 rpm) sin tensión muscular." }
              ]
            }
          ]
        }
      ]
    },
    {
      id: "jue-24",
      abbr: "J",
      dayNum: "24",
      fullLabel: "Jue 24 Dic",
      restMessage: "Día de recuperación completa para asimilar la carga de carrera, natación y bici. Si te apetece moverte, haz solo 15 minutos de movilidad suave de hombros y cadera.",
      sessions: []
    },
    {
      id: "vie-25",
      abbr: "V",
      dayNum: "25",
      fullLabel: "Vie 25 Dic",
      sessions: [
        {
          id: "s-vie-kayak",
          sport: "kayak",
          slot: "Sesión 1 · Mañana",
          title: "Salidas y cambios de ritmo cortos",
          subtitle: "Trabajo de chispa y frecuencia de paleo en agua plana",
          duration: "50 min",
          volume: "8 km",
          intensity: "Z4",
          intensitySub: "Alta frecuencia",
          coachNote: "En las salidas busca 5 paladas muy explosivas con rotación completa de tronco antes de estabilizar el ritmo.",
          gear: "K1, cubrebañeras, cronómetro de cubierta",
          blocks: [
            {
              id: "b-vie-1",
              phase: "Calentamiento",
              title: "Paleo técnico y apoyo",
              summary: "15 min · 2,5 km",
              expanded: false,
              done: true,
              exercises: [
                { name: "Paleo largo y fluido", prescription: "2 km", detail: "Enfocado en entrada limpia de la hoja." },
                { name: "Aceleraciones cortas", prescription: "4 × 15 paladas", detail: "Recuperación 1 min suave." }
              ]
            },
            {
              id: "b-vie-2",
              phase: "Parte principal",
              title: "Series de velocidad 250 m",
              summary: "8 × 250 m · Rec 2'30\"",
              expanded: true,
              done: true,
              exercises: [
                { name: "Salidas lanzadas 250 m", prescription: "8 × 250 m", detail: "Esfuerzo alto controlado. Recupera remando muy suave 2'30\"." }
              ]
            },
            {
              id: "b-vie-3",
              phase: "Vuelta a la calma",
              title: "Regreso suave al embarcadero",
              summary: "12 min · 2 km",
              expanded: false,
              done: true,
              exercises: [
                { name: "Paleo regenerativo", prescription: "2 km", detail: "Hombros relajados y respiración profunda." }
              ]
            }
          ]
        },
        {
          id: "s-vie-run",
          sport: "run",
          slot: "Sesión 2 · Tarde",
          title: "Rodaje regenerativo suave",
          subtitle: "Soltura aeróbica sin presión de ritmo",
          duration: "30 min",
          volume: "5,5 km",
          intensity: "Z1–Z2",
          intensitySub: "Muy cómodo",
          coachNote: "Debes poder hablar con frases completas durante todo el rodaje. Sirve para activar circulación tras la piragua.",
          gear: "Zapatillas de entrenamiento diario",
          blocks: [
            {
              id: "b-vie-r1",
              phase: "Bloque único",
              title: "Carrera continua regenerativa",
              summary: "30 min · Z1–Z2",
              expanded: true,
              done: true,
              exercises: [
                { name: "Rodaje suave en terreno blando", prescription: "30 min", detail: "Preferiblemente parque o camino de tierra." }
              ]
            }
          ]
        }
      ]
    },
    {
      id: "sab-26",
      abbr: "S",
      dayNum: "26",
      fullLabel: "Sáb 26 Dic",
      sessions: [
        {
          id: "s-sab-bike",
          sport: "bike",
          slot: "Sesión 1 · Mañana",
          title: "Tirada larga de resistencia",
          subtitle: "Salida de fondo acumulando volumen aeróbico",
          duration: "2h 20m",
          volume: "68 km",
          intensity: "Z2",
          intensitySub: "Constante",
          coachNote: "Come un plátano o barrita cada 45 minutos. No entres en piques en las subidas; reserva energía para mañana en piragua.",
          gear: "2 bidones, 2 barritas, manguitos",
          blocks: [
            {
              id: "b-sab-1",
              phase: "Calentamiento",
              title: "Inicio progresivo",
              summary: "20 min · Z1",
              expanded: false,
              done: true,
              exercises: [
                { name: "Rodaje fácil", prescription: "20 min", detail: "Activación progresiva sin atrancarse." }
              ]
            },
            {
              id: "b-sab-2",
              phase: "Parte principal",
              title: "Fondo continuo con 2 puertos suaves",
              summary: "1h 45m · Z2",
              expanded: true,
              done: true,
              exercises: [
                { name: "Bloque aeróbico sostenido", prescription: "55 km", detail: "Mantener pulso estable en Z2 alto." }
              ]
            },
            {
              id: "b-sab-3",
              phase: "Vuelta a la calma",
              title: "Soltura final",
              summary: "15 min · Z1",
              expanded: false,
              done: true,
              exercises: [
                { name: "Pedaleo muy ágil", prescription: "15 min", detail: "Cadencia alta para descargar cuádriceps." }
              ]
            }
          ]
        }
      ]
    },
    {
      id: "dom-27",
      abbr: "D",
      dayNum: "27",
      fullLabel: "Dom 27 Dic",
      sessions: [
        {
          id: "s-dom-kayak",
          sport: "kayak",
          slot: "Sesión 1 · Mañana (09:00)",
          title: "Series aeróbicas en agua — 1000 m",
          subtitle: "Ritmo sostenido de crucero con técnica limpia bajo fatiga",
          duration: "65 min",
          volume: "12 km",
          intensity: "Z3",
          intensitySub: "Ritmo medio",
          coachNote: "Mantén la rotación de tronco y empuje de piernas en los últimos 250 m de cada mil. Si notas que acortas la palada, baja 2 golpes por minuto y alarga.",
          gear: "K1, pala habitual, cubrebañeras, agua en bañera",
          blocks: [
            {
              id: "b-dom-k1",
              phase: "Calentamiento",
              title: "Entrada al agua y técnica de apoyo",
              summary: "15 min · 2,5 km · Z1–Z2",
              expanded: false,
              done: true,
              exercises: [
                { name: "Paleo continuo suave", prescription: "2 km", detail: "Frecuencia baja (55–60 ppm), buscando deslizamiento del barco." },
                { name: "Progresivos técnicos", prescription: "4 × 100 m", detail: "Sube ritmo progresivo sin perder postura. Rec 1 min suave." }
              ]
            },
            {
              id: "b-dom-k2",
              phase: "Parte principal",
              title: "Series de 1000 m a ritmo aeróbico",
              summary: "4 × 1000 m · Rec 2'00\" · Z3",
              expanded: true,
              done: false,
              exercises: [
                { name: "Repetición de 1000 m", prescription: "4 × 1000 m", detail: "Ritmo uniforme de principio a fin (Z3 estable). Recuperación remando muy suave 2 minutos entre series." },
                { name: "Transferencia técnica continua", prescription: "1.500 m", detail: "Al terminar las 4 series, 1.500 m en Z2 consolidando agarre." }
              ]
            },
            {
              id: "b-dom-k3",
              phase: "Vuelta a la calma",
              title: "Soltura y regreso al club",
              summary: "12 min · 2 km · Z1",
              expanded: false,
              done: false,
              exercises: [
                { name: "Paleo regenerativo", prescription: "2 km", detail: "Brazos sueltos. Al bajar del barco, 5 min de movilidad torácica." }
              ]
            }
          ]
        },
        {
          id: "s-dom-gym",
          sport: "gym",
          slot: "Sesión 2 · Tarde (18:00)",
          title: "Fuerza de tracción, empuje y core",
          subtitle: "Transferencia específica para estabilidad y paleo",
          duration: "50 min",
          volume: "16 series",
          intensity: "RPE 7–8",
          intensitySub: "2 reps en recámara",
          coachNote: "Descansa mínimo 90 segundos en los ejercicios principales para mover la carga con intención rápida en la fase concéntrica. No llegues al fallo muscular.",
          gear: "Banda elástica, magnesio opcional, toalla",
          blocks: [
            {
              id: "b-dom-g1",
              phase: "Calentamiento",
              title: "Movilidad escapular y activación",
              summary: "10 min · 2 vueltas",
              expanded: false,
              done: false,
              exercises: [
                { name: "Dislocaciones con banda + face pull", prescription: "2 × 12", detail: "Controlado, activando zona escapular." },
                { name: "Plancha frontal con toque de hombros", prescription: "2 × 30\"", detail: "Cadera estable sin balanceos." }
              ]
            },
            {
              id: "b-dom-g2",
              phase: "Parte principal",
              title: "Fuerza tren superior y rotación",
              summary: "12 series · Rec 90\"–2'",
              expanded: true,
              done: false,
              exercises: [
                { name: "Dominadas estrictas (o asistidas)", prescription: "4 × 8", detail: "Subida potente, bajada controlada en 2 segundos." },
                { name: "Press de banca con barra", prescription: "4 × 8", detail: "Carga moderada-alta (RPE 7,5). Pies firmes en el suelo." },
                { name: "Remo con mancuerna a una mano", prescription: "4 × 10 / lado", detail: "Pausa breve arriba, torso bloqueado." }
              ]
            },
            {
              id: "b-dom-g3",
              phase: "Vuelta a la calma",
              title: "Core antirrotación y descarga",
              summary: "10 min · 4 series",
              expanded: false,
              done: false,
              exercises: [
                { name: "Press Pallof en polea o goma", prescription: "4 × 12 / lado", detail: "Sostén 2 segundos en extensión completa." }
              ]
            }
          ]
        }
      ]
    }
  ];

  /* ------------------------------------------------------------------------
     Estado de la interfaz (solo estado visual en memoria del prototipo)
     ------------------------------------------------------------------------ */
  const state = {
    dayIndex: TODAY_INDEX,
    activeSessionIndex: 0
  };

  /* Referencias DOM */
  const els = {
    dateLabel: document.getElementById("current-date-label"),
    btnPrevDay: document.getElementById("btn-prev-day"),
    btnNextDay: document.getElementById("btn-next-day"),
    btnGoToday: document.getElementById("btn-go-today"),
    weekStrip: document.getElementById("week-strip"),
    progressText: document.getElementById("progress-text"),
    progressPercent: document.getElementById("progress-percent"),
    progressBar: document.getElementById("progress-bar"),
    progressFill: document.getElementById("progress-fill"),
    activeRegion: document.getElementById("active-session-region"),
    secondaryRegion: document.getElementById("secondary-sessions-region")
  };

  /* ------------------------------------------------------------------------
     Utilidades de estado
     ------------------------------------------------------------------------ */
  function isSessionDone(session) {
    return session.blocks.length > 0 && session.blocks.every(function (b) { return b.done; });
  }

  function countDoneBlocks(session) {
    return session.blocks.filter(function (b) { return b.done; }).length;
  }

  function getDayStats(day) {
    if (!day.sessions.length) {
      return { totalSessions: 0, doneSessions: 0, totalBlocks: 0, doneBlocks: 0, percent: 100 };
    }
    var totalBlocks = 0;
    var doneBlocks = 0;
    var doneSessions = 0;
    day.sessions.forEach(function (s) {
      totalBlocks += s.blocks.length;
      doneBlocks += countDoneBlocks(s);
      if (isSessionDone(s)) doneSessions += 1;
    });
    var percent = totalBlocks > 0 ? Math.round((doneBlocks / totalBlocks) * 100) : 0;
    return {
      totalSessions: day.sessions.length,
      doneSessions: doneSessions,
      totalBlocks: totalBlocks,
      doneBlocks: doneBlocks,
      percent: percent
    };
  }

  function escapeHTML(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  /* ------------------------------------------------------------------------
     Renderizado: Header (fecha, tira semanal y barra de progreso)
     ------------------------------------------------------------------------ */
  function renderHeader() {
    var day = WEEK_PLAN[state.dayIndex];
    var isToday = state.dayIndex === TODAY_INDEX;

    els.dateLabel.textContent = (isToday ? "HOY · " : "") + day.fullLabel;
    els.btnGoToday.hidden = isToday;
    els.btnPrevDay.disabled = state.dayIndex === 0;
    els.btnNextDay.disabled = state.dayIndex === WEEK_PLAN.length - 1;

    // Tira semanal (L–D)
    els.weekStrip.innerHTML = WEEK_PLAN.map(function (d, idx) {
      var stats = getDayStats(d);
      var classes = ["day-pill"];
      if (idx === state.dayIndex) classes.push("is-selected");
      if (idx === TODAY_INDEX) classes.push("is-today");

      var dots = "";
      if (d.sessions.length === 0) {
        dots = '<span class="day-dot day-dot--rest" aria-hidden="true"></span>';
      } else {
        dots = d.sessions.map(function (s) {
          var doneCls = isSessionDone(s) ? " day-dot--done" : "";
          return '<span class="day-dot' + doneCls + '" aria-hidden="true"></span>';
        }).join("");
      }

      var srStatus = d.sessions.length === 0
        ? "Día de descanso"
        : d.sessions.length + (d.sessions.length === 1 ? " sesión" : " sesiones") + ", " + stats.doneSessions + " completadas";

      return (
        '<button type="button" class="' + classes.join(" ") + '"' +
        ' role="tab"' +
        ' aria-selected="' + (idx === state.dayIndex ? "true" : "false") + '"' +
        ' aria-label="' + escapeHTML(d.fullLabel + " — " + srStatus) + '"' +
        ' data-day-index="' + idx + '">' +
          '<span class="day-pill-abbr">' + escapeHTML(d.abbr) + '</span>' +
          '<span class="day-pill-num">' + escapeHTML(d.dayNum) + '</span>' +
          '<span class="day-pill-dots">' + dots + '</span>' +
        '</button>'
      );
    }).join("");

    // Progreso diario
    var dayStats = getDayStats(day);
    if (dayStats.totalSessions === 0) {
      els.progressText.textContent = "Día de descanso planificado";
      els.progressPercent.textContent = "Descanso";
      els.progressBar.setAttribute("aria-valuenow", "100");
      els.progressFill.style.width = "100%";
    } else {
      var sesWord = dayStats.totalSessions === 1 ? "sesión" : "sesiones";
      els.progressText.textContent =
        dayStats.doneSessions + " de " + dayStats.totalSessions + " " + sesWord +
        " · " + dayStats.doneBlocks + "/" + dayStats.totalBlocks + " bloques";
      els.progressPercent.textContent = dayStats.percent + "%";
      els.progressBar.setAttribute("aria-valuenow", String(dayStats.percent));
      els.progressFill.style.width = dayStats.percent + "%";
    }
  }

  /* ------------------------------------------------------------------------
     Renderizado: Columna principal (Hero + Bloques o Día de descanso)
     ------------------------------------------------------------------------ */
  function renderActiveSession() {
    var day = WEEK_PLAN[state.dayIndex];

    if (!day.sessions.length) {
      renderRestDay(day);
      return;
    }

    if (state.activeSessionIndex >= day.sessions.length) {
      state.activeSessionIndex = 0;
    }

    var session = day.sessions[state.activeSessionIndex];
    var sport = SPORTS[session.sport];
    var done = isSessionDone(session);
    var doneBlocks = countDoneBlocks(session);

    var statusBadge = done
      ? '<span class="status-pill status-pill--done">' + ICONS.check + '<span>Completado</span></span>'
      : '<span class="status-pill status-pill--pending">Pendiente</span>';

    var heroHTML =
      '<article class="card hero-card" data-sport="' + escapeHTML(session.sport) + '">' +
        '<div class="hero-top">' +
          '<div class="hero-meta-row">' +
            '<span class="sport-badge">' + sport.icon + '<span>' + escapeHTML(sport.name) + '</span></span>' +
            '<span class="session-slot">' + escapeHTML(session.slot) + '</span>' +
          '</div>' +
          statusBadge +
        '</div>' +
        '<div>' +
          '<h2 class="hero-title">' + escapeHTML(session.title) + '</h2>' +
          '<p class="hero-subtitle">' + escapeHTML(session.subtitle) + '</p>' +
        '</div>' +
        '<div class="metrics-grid" aria-label="Métricas principales de la sesión">' +
          '<div class="metric-box">' +
            '<span class="metric-label">' + ICONS.clock + '<span>Duración</span></span>' +
            '<span class="metric-value">' + escapeHTML(session.duration) + '</span>' +
          '</div>' +
          '<div class="metric-box">' +
            '<span class="metric-label">' + ICONS.distance + '<span>Volumen</span></span>' +
            '<span class="metric-value">' + escapeHTML(session.volume) + '</span>' +
          '</div>' +
          '<div class="metric-box">' +
            '<span class="metric-label">' + ICONS.intensity + '<span>Intensidad</span></span>' +
            '<span class="metric-value">' + escapeHTML(session.intensity) + '</span>' +
            '<span class="metric-sub">' + escapeHTML(session.intensitySub) + '</span>' +
          '</div>' +
        '</div>' +
        '<div class="coach-note">' +
          '<span class="coach-note-title">' + ICONS.note + '<span>Indicaciones del entrenador</span></span>' +
          '<p class="coach-note-body">' + escapeHTML(session.coachNote) + '</p>' +
          '<p class="coach-gear"><strong>Material:</strong> ' + escapeHTML(session.gear) + '</p>' +
        '</div>' +
      '</article>';

    // Bloques paso a paso
    var blocksHTML =
      '<section aria-label="Bloques de la sesión">' +
        '<div class="section-header">' +
          '<h3 class="section-title">Bloques de la sesión</h3>' +
          '<span class="section-counter">' + doneBlocks + ' de ' + session.blocks.length + ' hechos</span>' +
        '</div>' +
        '<div class="blocks-list">' +
          session.blocks.map(function (block, bIdx) {
            var bodyId = "block-body-" + block.id;
            var exercisesHTML = block.exercises.map(function (ex) {
              return (
                '<li class="exercise-item">' +
                  '<div class="exercise-main">' +
                    '<span class="exercise-name">' + escapeHTML(ex.name) + '</span>' +
                    '<span class="exercise-prescription">' + escapeHTML(ex.prescription) + '</span>' +
                  '</div>' +
                  '<p class="exercise-detail">' + escapeHTML(ex.detail) + '</p>' +
                '</li>'
              );
            }).join("");

            return (
              '<article class="block-card' + (block.done ? " is-done" : "") + '">' +
                '<div class="block-header">' +
                  '<button type="button" class="block-toggle"' +
                    ' aria-expanded="' + (block.expanded ? "true" : "false") + '"' +
                    ' aria-controls="' + bodyId + '"' +
                    ' data-toggle-block="' + bIdx + '">' +
                    '<span class="block-heading-group">' +
                      '<span class="block-phase">' + escapeHTML(block.phase) + '</span>' +
                      '<span class="block-title">' + escapeHTML(block.title) + '</span>' +
                      '<span class="block-summary">' + escapeHTML(block.summary) + '</span>' +
                    '</span>' +
                    ICONS.chevron +
                  '</button>' +
                  '<button type="button" class="btn-check"' +
                    ' aria-pressed="' + (block.done ? "true" : "false") + '"' +
                    ' aria-label="' + escapeHTML((block.done ? "Desmarcar " : "Marcar como hecho: ") + block.title) + '"' +
                    ' data-done-block="' + bIdx + '">' +
                    ICONS.check +
                    '<span>' + (block.done ? "Hecho" : "Marcar") + '</span>' +
                  '</button>' +
                '</div>' +
                '<div class="block-body" id="' + bodyId + '"' + (block.expanded ? "" : " hidden") + '>' +
                  '<ul class="exercise-list">' + exercisesHTML + '</ul>' +
                '</div>' +
              '</article>'
            );
          }).join("") +
        '</div>' +
        '<div class="session-actions">' +
          '<button type="button" class="btn ' + (done ? "btn-completed" : "btn-primary") + '" id="btn-toggle-session">' +
            ICONS.check +
            '<span>' + (done ? "Sesión completada (pulsar para reabrir)" : "Marcar toda la sesión como completada") + '</span>' +
          '</button>' +
        '</div>' +
      '</section>';

    els.activeRegion.innerHTML = heroHTML + blocksHTML;
  }

  function renderRestDay(day) {
    // Buscar el próximo día con entrenamiento para el botón de salto
    var nextWorkoutIdx = -1;
    for (var i = state.dayIndex + 1; i < WEEK_PLAN.length; i++) {
      if (WEEK_PLAN[i].sessions.length > 0) {
        nextWorkoutIdx = i;
        break;
      }
    }

    var nextBtnHTML = nextWorkoutIdx !== -1
      ? '<button type="button" class="btn btn-primary" data-jump-day="' + nextWorkoutIdx + '">Ver próximo entrenamiento (' + escapeHTML(WEEK_PLAN[nextWorkoutIdx].fullLabel) + ')</button>'
      : "";

    els.activeRegion.innerHTML =
      '<article class="card rest-card">' +
        '<div class="rest-icon-wrap">' + ICONS.rest + '</div>' +
        '<div>' +
          '<span class="app-kicker">Recuperación</span>' +
          '<h2 class="rest-title">Día de descanso</h2>' +
        '</div>' +
        '<p class="rest-description">' + escapeHTML(day.restMessage || "No hay entrenamientos asignados para hoy.") + '</p>' +
        nextBtnHTML +
      '</article>';
  }

  /* ------------------------------------------------------------------------
     Renderizado: Columna lateral (Sesiones dobles + Disciplinas de la semana)
     ------------------------------------------------------------------------ */
  function renderSecondaryColumn() {
    var day = WEEK_PLAN[state.dayIndex];
    var parts = [];

    // Si hay más de 1 sesión en el día, mostrar las sesiones adicionales
    if (day.sessions.length > 1) {
      var others = day.sessions
        .map(function (s, idx) { return { session: s, index: idx }; })
        .filter(function (item) { return item.index !== state.activeSessionIndex; });

      var cardsHTML = others.map(function (item) {
        var s = item.session;
        var sport = SPORTS[s.sport];
        var done = isSessionDone(s);

        return (
          '<article class="secondary-card" data-sport="' + escapeHTML(s.sport) + '">' +
            '<div class="secondary-card-top">' +
              '<span class="sport-badge">' + sport.icon + '<span>' + escapeHTML(sport.name) + '</span></span>' +
              (done
                ? '<span class="status-pill status-pill--done">' + ICONS.check + '<span>Hecha</span></span>'
                : '<span class="status-pill status-pill--pending">Pendiente</span>') +
            '</div>' +
            '<div>' +
              '<span class="session-slot">' + escapeHTML(s.slot) + '</span>' +
              '<h3 class="secondary-card-title">' + escapeHTML(s.title) + '</h3>' +
            '</div>' +
            '<div class="secondary-card-meta">' +
              '<span>' + ICONS.clock + ' ' + escapeHTML(s.duration) + '</span>' +
              '<span>' + ICONS.distance + ' ' + escapeHTML(s.volume) + '</span>' +
              '<span>' + ICONS.intensity + ' ' + escapeHTML(s.intensity) + '</span>' +
            '</div>' +
            '<button type="button" class="btn btn-secondary" data-select-session="' + item.index + '">' +
              'Abrir esta sesión' +
            '</button>' +
          '</article>'
        );
      }).join("");

      parts.push(
        '<section aria-label="Otras sesiones del día">' +
          '<div class="section-header">' +
            '<h3 class="section-title">Siguiente sesión del día</h3>' +
            '<span class="section-counter">' + day.sessions.length + ' hoy</span>' +
          '</div>' +
          '<div class="secondary-list">' + cardsHTML + '</div>' +
        '</section>'
      );
    }

    // Resumen visual de disciplinas del sistema
    var legendBadges = Object.keys(SPORTS).map(function (key) {
      var sp = SPORTS[key];
      return '<span class="sport-badge" data-sport="' + key + '">' + sp.icon + '<span>' + escapeHTML(sp.name) + '</span></span>';
    }).join("");

    parts.push(
      '<section class="card week-overview-card" aria-label="Disciplinas planificadas">' +
        '<h3 class="week-overview-title">Disciplinas del plan</h3>' +
        '<p class="exercise-detail">Navega por la tira semanal de arriba (L–D) para ver ejemplos de los 5 deportes, sesiones dobles y día de descanso.</p>' +
        '<div class="disciplines-legend">' + legendBadges + '</div>' +
      '</section>'
    );

    els.secondaryRegion.innerHTML = parts.join("");
  }

  function renderAll() {
    renderHeader();
    renderActiveSession();
    renderSecondaryColumn();
  }

  /* ------------------------------------------------------------------------
     Manejadores de interacción (delegación de eventos ligera)
     ------------------------------------------------------------------------ */
  function selectDay(newIndex) {
    if (newIndex < 0 || newIndex >= WEEK_PLAN.length) return;
    state.dayIndex = newIndex;
    state.activeSessionIndex = 0;
    renderAll();
  }

  els.btnPrevDay.addEventListener("click", function () {
    selectDay(state.dayIndex - 1);
  });

  els.btnNextDay.addEventListener("click", function () {
    selectDay(state.dayIndex + 1);
  });

  els.btnGoToday.addEventListener("click", function () {
    selectDay(TODAY_INDEX);
  });

  els.weekStrip.addEventListener("click", function (e) {
    var btn = e.target.closest("[data-day-index]");
    if (!btn) return;
    selectDay(Number(btn.getAttribute("data-day-index")));
  });

  els.activeRegion.addEventListener("click", function (e) {
    var day = WEEK_PLAN[state.dayIndex];

    var jumpBtn = e.target.closest("[data-jump-day]");
    if (jumpBtn) {
      selectDay(Number(jumpBtn.getAttribute("data-jump-day")));
      return;
    }

    if (!day.sessions.length) return;
    var session = day.sessions[state.activeSessionIndex];

    var toggleBlockBtn = e.target.closest("[data-toggle-block]");
    if (toggleBlockBtn) {
      var idx = Number(toggleBlockBtn.getAttribute("data-toggle-block"));
      session.blocks[idx].expanded = !session.blocks[idx].expanded;
      renderActiveSession();
      return;
    }

    var doneBlockBtn = e.target.closest("[data-done-block]");
    if (doneBlockBtn) {
      var bIdx = Number(doneBlockBtn.getAttribute("data-done-block"));
      session.blocks[bIdx].done = !session.blocks[bIdx].done;
      renderAll();
      return;
    }

    var toggleSessionBtn = e.target.closest("#btn-toggle-session");
    if (toggleSessionBtn) {
      var markAsDone = !isSessionDone(session);
      session.blocks.forEach(function (b) { b.done = markAsDone; });
      renderAll();
    }
  });

  els.secondaryRegion.addEventListener("click", function (e) {
    var btn = e.target.closest("[data-select-session]");
    if (!btn) return;
    state.activeSessionIndex = Number(btn.getAttribute("data-select-session"));
    renderAll();
    els.activeRegion.scrollIntoView({ behavior: "auto", block: "start" });
  });

  // Render inicial
  renderAll();
})();

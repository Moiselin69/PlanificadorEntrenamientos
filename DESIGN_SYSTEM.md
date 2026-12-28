# DESIGN SYSTEM — Dark Mode Deportivo OLED

> **Proyecto:** Visualizador diario de entrenamientos planificados por entrenador  
> **Disciplinas cubiertas:** Piragua, Gimnasio, Carrera, Bicicleta y Natación  
> **Estilo base (`ui-ux-pro-max`):** Dark Mode (OLED) + Vibrant & Block-based  
> **Stack técnico:** HTML5, CSS3 y JavaScript puro (sin frameworks ni librerías externas)  
> **Prioridad de diseño:** Mobile-first, alto contraste y máximo rendimiento en móviles antiguos

---

## 1. Concepto Visual y Principios

Interfaz deportiva de **alto contraste en modo oscuro**, inspirada en relojes multideporte y paneles de entrenamiento de resistencia. Prioriza la lectura rápida de los entrenamientos que un entrenador ha preparado para el día, minimizando el esfuerzo visual y el consumo de batería/CPU en dispositivos antiguos.

### Principios rectores
1. **Legibilidad instantánea:** Qué deporte toca, cuánto dura, qué bloques tiene y qué notas dejó el entrenador deben verse sin desplazamientos innecesarios.
2. **Contraste garantizado (WCAG AA ≥ 5:1):** Toda combinación texto/fondo cumple y supera los estándares de accesibilidad, evitando grises apagados.
3. **Rendimiento en móviles antiguos:** Cero `backdrop-filter` (blur), cero sombras multicapa pesadas, cero librerías JS/CSS. Profundidad construida con capas tonales y bordes de `1px`.
4. **Touch-first:** Controles grandes (mínimo `44×44 px`, recomendado `48×48 px` en acciones principales) con separación suficiente (`≥ 8 px`) para usar antes, durante o después de entrenar.
5. **Color nunca en solitario:** Cada deporte y estado se identifica combinando **icono SVG + etiqueta de texto + color**.

---

## 2. Paleta de Colores

### 2.1 Colores base y semánticos

| Token CSS | Nombre | HEX | Uso principal | Contraste verificado |
| :--- | :--- | :--- | :--- | :--- |
| `--bg-canvas` | Azul Noche OLED | `#0F172A` | Fondo principal de la aplicación | Base |
| `--bg-surface` | Pizarra Oscura | `#1E293B` | Tarjetas principales, header, bloques | — |
| `--bg-surface-alt` | Pizarra Elevada | `#273449` | Sub-bloques, filas activas, hover sutil | — |
| `--border-subtle` | Borde Pizarra | `#334155` | Contorno de tarjetas y divisores (`1px`) | — |
| `--border-strong` | Borde Destacado | `#475569` | Bordes de inputs, tabs inactivos y foco secundario | — |
| `--text-primary` | Blanco Roto | `#F8FAFC` | Títulos, métricas principales, texto base | `17.06:1` sobre canvas / `13.98:1` sobre tarjeta |
| `--text-secondary` | Gris Claro | `#CBD5E1` | Descripciones de series, subtítulos | `9.85:1` sobre tarjeta |
| `--text-muted` | Gris Técnico | `#94A3B8` | Metadatos, etiquetas de métrica, fechas | `5.71:1` sobre tarjeta |
| `--color-primary` | Naranja Deportivo | `#F97316` | CTA principal, sesión activa, indicadores clave | `6.37:1` con texto `#0F172A` / `5.22:1` sobre tarjeta |
| `--color-primary-hover` | Naranja Activo | `#EA580C` | Estado hover/pressed del botón primario | `5.02:1` con texto `#0F172A` |
| `--color-on-primary` | Texto sobre Primario | `#0F172A` | Texto e iconos dentro de botones naranjas | `6.37:1` |
| `--color-accent` | Verde Completado | `#22C55E` | Estado "Hecho", barra de progreso completada | `7.83:1` con texto `#0F172A` / `6.42:1` sobre tarjeta |
| `--color-on-accent` | Texto sobre Acento | `#0F172A` | Texto e iconos sobre verde completado | `7.83:1` |
| `--color-warning` | Ámbar Aviso | `#FBBF24` | Avisos de intensidad alta / nota destacada | `8.76:1` sobre tarjeta |
| `--color-danger` | Rojo Alerta | `#F87171` | Zonas máximas (Z5), alertas o errores | `5.29:1` sobre tarjeta |

### 2.2 Colores por disciplina deportiva

Se usan exclusivamente en **badges/etiquetas** (texto e icono sobre fondo `#0F172A` con borde `1px` en el color de la disciplina o acento lateral de `4px` en la tarjeta), siempre acompañados de icono SVG y nombre visible:

| Disciplina | Token CSS | HEX (texto/icono/borde) | Fondo del badge | Contraste sobre `#0F172A` |
| :--- | :--- | :--- | :--- | :--- |
| **Piragua** | `--sport-kayak` | `#38BDF8` | `#0F172A` | `8.33:1` |
| **Natación** | `--sport-swim` | `#2DD4BF` | `#0F172A` | `9.59:1` |
| **Gimnasio** | `--sport-gym` | `#C084FC` | `#0F172A` | `6.76:1` |
| **Carrera** | `--sport-run` | `#FB923C` | `#0F172A` | `7.89:1` |
| **Bicicleta** | `--sport-bike` | `#A3E635` | `#0F172A` | `11.84:1` |

---

## 3. Tipografía

### 3.1 Familias seleccionadas
- **Titulares y métricas:** `Barlow Condensed` (Google Fonts, solo pesos **600** y **700**). Su anchura condensada permite mostrar títulos de sesión, series y métricas grandes en pantallas estrechas (`320px–360px`) sin desbordamientos.
- **Cuerpo e instrucciones:** `Barlow` (Google Fonts, solo pesos **400** y **500**) con fallback directo al sistema para que el texto sea legible desde el primer milisegundo (`font-display: swap`).

#### Carga optimizada (mínimo peso para móvil antiguo)
```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700&family=Barlow:wght@400;500&display=swap" rel="stylesheet">
```

```css
:root {
  --font-display: "Barlow Condensed", "Arial Narrow", system-ui, -apple-system, sans-serif;
  --font-body: "Barlow", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
}
```

### 3.2 Escala tipográfica

| Rol | Familia | Tamaño | Peso | Interlineado | Uso |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `display-lg` | `--font-display` | `2rem` (`32px`) | `700` | `1.1` | Día actual / título principal de sesión |
| `display-md` | `--font-display` | `1.5rem` (`24px`) | `700` | `1.15` | Métricas Hero (`55 min`, `10 km`, `Z3`) y títulos de tarjeta |
| `heading-sm` | `--font-display` | `1.25rem` (`20px`) | `600` | `1.2` | Cabeceras de bloque (`Calentamiento`, `Parte principal`) |
| `body-md` | `--font-body` | `1rem` (`16px`) | `400` | `1.5` | Instrucciones de ejercicios y notas del entrenador |
| `body-strong` | `--font-body` | `1rem` (`16px`) | `500` | `1.45` | Repeticiones, series y botones |
| `label-sm` | `--font-body` | `0.8125rem` (`13px`) | `500` | `1.3` | Badges de deporte, etiquetas de métricas (`uppercase`, `letter-spacing: 0.04em`) |

- **Regla numérica:** Aplicar `font-variant-numeric: tabular-nums;` en métricas, tiempos, distancias, repeticiones y fechas para mantener alineación vertical perfecta.
- **Tamaño mínimo:** Nunca usar texto de cuerpo por debajo de `14px` (ni etiquetas por debajo de `12px`).

---

## 4. Tokens CSS Base (`:root`)

```css
:root {
  /* Colores */
  --bg-canvas: #0F172A;
  --bg-surface: #1E293B;
  --bg-surface-alt: #273449;
  --border-subtle: #334155;
  --border-strong: #475569;

  --text-primary: #F8FAFC;
  --text-secondary: #CBD5E1;
  --text-muted: #94A3B8;

  --color-primary: #F97316;
  --color-primary-hover: #EA580C;
  --color-on-primary: #0F172A;

  --color-accent: #22C55E;
  --color-on-accent: #0F172A;

  --color-warning: #FBBF24;
  --color-danger: #F87171;

  /* Disciplinas */
  --sport-kayak: #38BDF8;
  --sport-swim: #2DD4BF;
  --sport-gym: #C084FC;
  --sport-run: #FB923C;
  --sport-bike: #A3E635;

  /* Tipografía */
  --font-display: "Barlow Condensed", "Arial Narrow", system-ui, -apple-system, sans-serif;
  --font-body: "Barlow", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;

  /* Espaciado (base 4px) */
  --space-1: 0.25rem;  /* 4px */
  --space-2: 0.5rem;   /* 8px */
  --space-3: 0.75rem;  /* 12px */
  --space-4: 1rem;     /* 16px */
  --space-5: 1.25rem;  /* 20px */
  --space-6: 1.5rem;   /* 24px */
  --space-8: 2rem;     /* 32px */

  /* Radios */
  --radius-sm: 6px;
  --radius-md: 10px;
  --radius-lg: 14px;
  --radius-pill: 9999px;

  /* Layout */
  --container-max: 760px;
  --touch-min: 44px;
  --touch-primary: 48px;

  /* Transiciones ligeras */
  --transition-fast: 150ms ease;
}
```

---

## 5. Layout y Diseño Responsive (Mobile-First)

### 5.1 Breakpoints
- **Móvil base (`< 640px`):** 1 columna fluida, padding horizontal `16px`, cero scroll horizontal.
- **Tablet (`≥ 640px`):** Contenedor centrado hasta `760px`, padding `24px`, tarjetas secundarias pueden pasar a rejilla de 2 columnas si existen varias sesiones.
- **Escritorio (`≥ 1024px`):** Contenedor centrado hasta `960px` (opcionalmente 2 columnas: sesión principal a la izquierda ~62% y resumen semanal/sesiones adicionales a la derecha ~38%).

### 5.2 Estructura de la página principal (Vista Diaria)

1. **Barra superior de estado (`<header>`):**
   - Línea superior: Identificador de la vista / nombre del atleta + indicador de quién planificó (`Planificado por [Entrenador]`).
   - Navegador de fecha: Botón `Anterior` (`44×44 px`), indicador central (`HOY · Dom 27 Dic`) con botón rápido para volver a hoy si se está en otro día, y botón `Siguiente` (`44×44 px`).
   - Tira semanal compacta (L M X J V S D) con puntos indicadores en los días que tienen sesión asignada.
   - Barra de progreso diaria (`6px` de alto, fondo `#334155`, relleno `#22C55E`) con texto accesible (`1 de 2 sesiones completadas`).

2. **Tarjeta Hero — Entrenamiento principal del día:**
   - Borde superior o izquierdo de `4px` en el color de la disciplina.
   - Cabecera: Badge de disciplina (icono SVG + nombre) + estado (`Pendiente` / `Completado`) + título de la sesión (ej. *"Series aeróbicas en agua — 1000m"*).
   - **Rejilla de 3 métricas clave** (3 columnas iguales sobre `#0F172A`, `border-radius: 10px`):
     1. **Duración** (ej. `65 min`)
     2. **Volumen / Carga** (ej. `12 km` o `18 series`)
     3. **Intensidad / Objetivo** (ej. `Z3 · Ritmo medio`)
   - **Franja "Indicaciones del entrenador":** Caja diferenciada con borde izquierdo `3px` en `--color-warning` (`#FBBF24`), icono de comentario y texto breve con consejos técnicos o material necesario.

3. **Bloques del entrenamiento (Lista / Acordeón paso a paso):**
   - Fases diferenciadas: **Calentamiento**, **Parte principal**, **Vuelta a la calma**.
   - Cada bloque muestra título de fase, resumen (ej. `4 × 1000m · Rec 2'`), detalle de ejercicios/series y un **botón táctil "Hecho"** (`≥ 48×48 px`) a la derecha o al pie del bloque.
   - Al marcar un bloque como hecho, su borde cambia a `--color-accent` (`#22C55E`), el botón muestra icono de check en `#22C55E` y la barra de progreso se actualiza.

4. **Sección "Siguiente sesión del día" (sesiones dobles):**
   - Solo visible si el entrenador asignó más de un entrenamiento ese día (ej. Piragua mañana + Gimnasio tarde).
   - Tarjetas compactas en `#1E293B` con badge de deporte, título, duración y botón para expandir/abrir como sesión activa.

5. **Estado de día de descanso:**
   - Cuando no hay sesiones asignadas para la fecha seleccionada, se muestra una tarjeta limpia en `#1E293B` con icono SVG de descanso, mensaje del entrenador (si existe) y botón para ir al próximo día con entrenamiento.

---

## 6. Catálogo de Componentes UI

### 6.1 Botones
- **Primario (Acción principal / Completar sesión):**
  - Fondo `#F97316`, texto `#0F172A`, peso `600`, `min-height: 48px`, `border-radius: 10px`.
  - Hover/Active: fondo `#EA580C`.
- **Completado (Estado confirmado):**
  - Fondo `#22C55E`, texto `#0F172A`, icono check SVG a la izquierda, `min-height: 48px`.
- **Secundario (Expandir / Navegar día / Ver detalle):**
  - Fondo `#1E293B`, borde `1px solid #475569`, texto `#F8FAFC`, `min-height: 44px`, `border-radius: 10px`.
  - Hover/Active: fondo `#273449`.
- **Foco teclado (obligatorio en todos los controles):**
  - `outline: 2px solid #F97316; outline-offset: 2px;` (nunca eliminar el anillo de foco).

### 6.2 Badges de disciplina
- Fondo `#0F172A`, borde `1px solid` en el color de la disciplina (`--sport-*`), texto e icono SVG (`16×16 px`) en ese mismo color.
- Padding: `4px 10px`, `border-radius: 9999px`, `font-size: 13px`, `font-weight: 500`, `white-space: nowrap`.

### 6.3 Tarjetas (`Card`)
- Fondo `#1E293B`, borde `1px solid #334155`, `border-radius: 14px`, padding `16px` en móvil (`20px` en tablet/escritorio).
- **Sin `box-shadow` pesados ni blur.** La jerarquía se marca con `#0F172A` vs `#1E293B` vs `#273449` y bordes limpios.

### 6.4 Barra de progreso
- Contenedor: `height: 6px`, fondo `#334155`, `border-radius: 9999px`, `overflow: hidden`.
- Relleno: fondo `#22C55E`, transición `width 200ms ease` (desactivada si `prefers-reduced-motion: reduce`).
- Atributos ARIA obligatorios: `role="progressbar"`, `aria-valuenow`, `aria-valuemin="0"`, `aria-valuemax="100"`.

---

## 7. Iconografía

- **Formato:** SVG inline minimalistas (`viewBox="0 0 24 24"`, `fill="none"`, `stroke="currentColor"`, `stroke-width="2"`, `stroke-linecap="round"`, `stroke-linejoin="round"`).
- **Prohibido usar emojis** como iconos de UI (renderizan distinto y con menor legibilidad en móviles antiguos).
- **Iconos requeridos:**
  - Disciplinas: Piragua (pala/embarcación), Gimnasio (mancuerna), Carrera (zapatilla/silueta corriendo), Bicicleta (bici), Natación (olas/nadador).
  - Interfaz: Flecha izquierda/derecha, reloj (duración), distancia/ruta, llama/pulso (intensidad), nota del entrenador, check (completado), chevron (desplegar bloque), descanso.
- **Accesibilidad:** Todo icono decorativo lleva `aria-hidden="true"`. Todo botón con solo icono lleva `aria-label` descriptivo (ej. `aria-label="Día anterior"`).

---

## 8. Accesibilidad y Rendimiento (Móviles Antiguos)

1. **HTML semántico:** Uso estricto de `<header>`, `<nav>`, `<main>`, `<section>`, `<article>`, `<button>` (nunca `<div>` clicables).
2. **Reduced Motion:** Respetar `@media (prefers-reduced-motion: reduce)` eliminando todas las transiciones.
3. **Propiedades CSS animables:** Solo `background-color`, `border-color`, `opacity` y `transform` (`150ms ease`). Nunca animar `height`, `top`, `left` ni `box-shadow`.
4. **Sin bloqueo de zoom:** `<meta name="viewport" content="width=device-width, initial-scale=1">` (nunca `user-scalable=no`).
5. **Cero dependencias externas pesadas:** Todo el layout se resuelve con CSS Flexbox/Grid nativo y JavaScript vanilla ligero.
6. **Contraste al cambiar de estado:** Al marcar bloques como completados, reducir ligeramente el énfasis visual con color `--text-muted` (`#94A3B8`, contraste `5.71:1`) en lugar de `opacity` baja que rompa la legibilidad.

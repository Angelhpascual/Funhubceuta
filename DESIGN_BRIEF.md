# FunHub Ceuta — Design Brief para Claude Design

Documento de contexto para trabajar en diseño de marketing, onboarding e instalación de la app.  
Leer completo antes de proponer cualquier pantalla o componente.

---

## Qué es esta app

**FunHub Ceuta** es la app fan oficial del **AD Ceuta FC**, club de fútbol que compite en la **Liga Hypermotion** (Segunda División española). Es una Progressive Web App (PWA) instalable en móvil, pensada exclusivamente para pantalla de teléfono (390×844px, viewport móvil).

La app cubre:
- Próximo partido y seguimiento en vivo con marcador
- Clasificación de la liga con posición del Ceuta destacada
- Calendario de partidos de la temporada
- Mercado de fichajes (altas, bajas, renovaciones, rumores)
- Estadísticas y plantilla del club
- Noticias del club y del entorno

**Stack**: Next.js 15, Tailwind CSS, Supabase, Vercel. No es una app nativa — se instala desde el navegador como PWA.

---

## Identidad visual del club

**Nombre oficial**: AD Ceuta FC  
**Colores del escudo**: Rojo (#DA1A22) y negro (#0E0E0E) sobre blanco  
**Ciudad**: Ceuta, España (ciudad autónoma en el norte de África)  
**Escudo**: Cruz de San Andrés en azul y blanco, con corona  
**Personalidad de marca**: Pasional, directa, local, orgullosa. Nada corporativo.

---

## Sistema de diseño — reglas obligatorias

### Paleta de colores

| Token | Hex | Uso |
|-------|-----|-----|
| `--red` | `#DA1A22` | Color primario. CTAs, acentos, victorias |
| `--red-dark` | `#A8141B` | Hover/pressed del rojo |
| `--red-soft` | `#FCE9EA` | Fondos suaves, fila Ceuta en tabla |
| `--gold` | `#F4C300` | **Solo logros y ascenso. Nunca decorativo.** |
| `--black` | `#0E0E0E` | Texto principal, superficies oscuras |
| `--white` | `#FFFFFF` | Fondo general |
| `--bone` | `#F4F2EE` | Fondos de sección suaves |
| `--muted` | `#7A786F` | Texto secundario, metadatos |
| `--border` | `#E6E3DD` | Bordes de tarjeta |

**Regla**: nunca usar hex directamente. Siempre el token CSS.

### Tipografía

Solo dos fuentes:
- **Barlow Condensed** — todo lo display (títulos, números, etiquetas, chips). Siempre en MAYÚSCULAS con tracking amplio.
- **Barlow** — texto corrido y datos.

| Nivel | Fuente | Tamaño | Weight |
|-------|--------|--------|--------|
| Hero / Display | Barlow Condensed | 38–56px | 900 |
| Título sección | Barlow Condensed | 28px | 800 |
| Eyebrow | Barlow Condensed | 11–12px | 700 — tracking 0.16em |
| Chip / label | Barlow Condensed | 9–11px | 700 — uppercase |
| Cuerpo | Barlow | 13–16px | 400–500 |

### Espaciado

Escala base 4px. Márgenes de pantalla: 12–16px laterales.

### Radios

| Uso | Radio |
|-----|-------|
| Botones, thumbnails | 8px |
| Tarjetas | 14px |
| Contenedores grandes | 18px |
| Chips, pills | 999px |

### Sombras

- Tarjeta estándar: `0 1px 2px rgba(0,0,0,0.04)`
- Tarjeta destacada AD Ceuta: `6px 6px 0 #DA1A22` (sombra dura, característica de la app)
- Modales/flotantes: `0 12px 40px rgba(0,0,0,0.10)`

### Patrón visual firma

Las cabeceras de página (hero) son **fondo negro** con **franjas diagonales en blanco** al 6% de opacidad en la esquina derecha, recortadas con clip-path. Eyebrow en rojo con una línea horizontal de 18px a la izquierda.

Ejemplo del patrón hero:
```
[fondo negro]
───  TEMPORADA 2026–27 · LIGA HYPERMOTION   ← eyebrow rojo, 11px
PRÓXIMO
PARTIDO                                      ← título blanco, 38px bold
```

---

## Componentes existentes que debes respetar

### Chips de navegación
```
[  Renovados  ] [  Fichados  ] [  Salidas  ] [  Rumores  ]
```
Chip activo: fondo de color (rojo, negro, verde o dorado según contexto). Chip inactivo: borde `--border`, fondo blanco, barra de color en la parte superior.

### Tarjeta de partido destacada
- Grid 3 columnas: equipo local | VS+fecha | equipo visitante
- Escudos circulares con ring de color
- VS en `--muted`, fecha y hora en Barlow Condensed bold
- Fondo negro, texto blanco

### Bottom navigation (5 tabs)
- Inicio · Mercado · Clasificación · Partidos · Club
- Tab activa: icono + label en negro + punto rojo en la parte superior
- Fondo blanco, borde superior `--border`

---

## Proyecto actual: Onboarding de instalación y notificaciones

### Contexto
La app es una PWA. Para que el usuario saque el máximo partido necesita:
1. **Instalarla** en la pantalla de inicio (iOS: "Añadir a pantalla de inicio" en Safari / Android: banner de instalación automático en Chrome)
2. **Activar notificaciones push** para recibir alertas de goles, resultado final, día de partido, fichajes

### Lo que ya existe en la app
- Sistema de push notifications funcional (web-push con VAPID)
- Botón de suscripción a notificaciones ya implementado en la home
- La PWA ya tiene `manifest.json` e icono del club

### Lo que necesita diseño
Pantallas o flows que expliquen al usuario de forma visualmente atractiva:

**A) Pantalla de bienvenida / prompt de instalación**
- Aparece la primera vez que alguien visita la app desde móvil
- Explica qué es FunHub Ceuta y por qué instalarlo
- CTA: "Añadir a pantalla de inicio"
- Instrucciones claras para iOS (menú compartir → añadir) y Android (banner automático)

**B) Prompt de notificaciones**
- Explica qué tipo de notificaciones recibirá: goles, resultado, fichajes, día de partido
- Tono: directo y emocionante, no técnico
- CTA: "Quiero las alertas"
- Manejo del caso: ya aceptó / rechazó antes

**C) Pantalla de confirmación post-instalación**
- Confirmación visual de que ya tiene la app instalada y las notificaciones activas
- Puede incluir un resumen de lo que recibirá

### Tono de comunicación

- **Directo y futbolero**: "No te pierdas un gol del Ceuta" no "Activa las notificaciones para recibir actualizaciones"
- **Local y cercano**: hablar al aficionado ceutí, no a un usuario genérico
- **Urgencia emocional**: los partidos son en tiempo real, no hay segunda oportunidad
- **Castellano**, sin anglicismos innecesarios

### Ejemplos de copy que encajan con la marca

✅ "Cada gol. Cada fichaje. En tu bolsillo."  
✅ "El Ceuta juega. Tú te enteras primero."  
✅ "No más resultados de segunda mano."  
✅ "Instala FunHub y sé el primero en saberlo."  

❌ "Enable push notifications for a better experience"  
❌ "Stay up to date with the latest news"  
❌ "Download our app"  

---

## Restricciones de diseño

1. **Solo móvil** — diseñar siempre en 390×844px (iPhone 14 / Pixel 7). No pensar en desktop.
2. **No inventar colores** — usar solo la paleta definida. Si se necesita un verde es `#1E7F47` (renovaciones), no uno genérico.
3. **Tipografía Barlow siempre** — no usar otra fuente bajo ningún concepto.
4. **El oro (`--gold`) es sagrado** — solo para logros, ascenso. No para botones ni decoración.
5. **Los CTAs principales van en rojo** — `background: var(--red)`, texto blanco, Barlow Condensed uppercase.
6. **Nombres del club**: AD Ceuta FC (formal) / AD Ceuta (tablas). Nunca "Ceuta FC" solo.

---

## Referencias visuales de la app actual

Las pantallas actuales siguen este patrón en todas las secciones:
- Hero negro con franjas diagonales → CeutaCard/datos destacados (con sombra dura roja) → chips de navegación → contenido en blanco
- La "sombra dura" (`6px 6px 0 var(--red)`) es el elemento más característico y diferenciador de la app

Para ver la app en vivo: https://funhubceuta.vercel.app  
(abrir desde móvil para ver el diseño real)

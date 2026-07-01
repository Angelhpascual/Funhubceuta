# Guía de operaciones — FunHub Ceuta

Documento de referencia para mantener la app funcionando al 100%, incluyendo días de partido.

---

## 1. Crons automáticos (QStash) — no requieren intervención

Estos se ejecutan solos. Solo hay que asegurarse de que QStash esté activo en el dashboard de Upstash.

| Cron | Frecuencia | Qué hace |
|------|-----------|----------|
| `/api/cron/news` | Cada hora | Scraping de noticias (adceuta.com, ceutadeportiva.com, RSS) |
| `/api/cron/matches` | Cada 6h | Sincroniza próximos partidos + últimos resultados + forma del equipo |
| `/api/cron/stats` | Cada 6h | Actualiza líderes estadísticos desde LaLiga |
| `/api/cron/backfill-images` | Cada 6h | Rellena imágenes que faltan en noticias |
| `/api/cron/squad` | Manual o semanal | Sincroniza plantilla desde ESPN |
| `/api/cron/player-stats` | Manual o semanal | Sincroniza estadísticas individuales desde ESPN |
| `/api/cron/tweets` | Cada hora | Scraping de tweets de @ADCeuta_FC |

---

## 2. Inicio de temporada (cada año, ~julio)

Hacer **una sola vez** al comenzar la nueva temporada. El año pasado fue julio 2026 para la 26/27.

### 2.1 Actualizar constantes en código

Editar `src/lib/constants.ts`:

```ts
export const CURRENT_SEASON = '2027-2028'   // ← nueva temporada
export const PREVIOUS_SEASON = '2026-2027'  // ← la que acaba de terminar
```

Hacer commit, push a main y esperar el deploy de Vercel.

### 2.2 Insertar partidos de la nueva temporada

Una vez que ESPN publique el calendario (normalmente junio/julio):

```
GET https://funhubceuta.vercel.app/api/matches/seed?secret=TU_TEST_SECRET
```

Devuelve `{ ok: true, inserted: 42 }`. Verifica que el número de partidos es correcto (normalmente 42 en Liga Hypermotion, 21 jornadas × 2).

### 2.3 Insertar logos de los equipos nuevos

Después de hacer el seed de partidos, actualizar los escudos:

```
GET https://funhubceuta.vercel.app/api/teams/logos?secret=TU_TEST_SECRET
```

⚠️ Si algún equipo nuevo tiene logo roto (imagen de otro club o 404), hay que buscar su ID correcto en ESPN:
- Buscar en `https://site.api.espn.com/apis/site/v2/sports/soccer/esp.2/teams`
- Actualizar el ID en `src/app/api/teams/logos/route.ts` y hacer push

### 2.4 Sincronizar clasificación inicial

```
GET https://funhubceuta.vercel.app/api/standings/sync
```

Al inicio de temporada todos los equipos salen con 0 puntos (normal). La app muestra `–` automáticamente hasta que se juegue el primer partido.

### 2.5 Actualizar plantilla (cuando se cierre el mercado)

```
POST https://funhubceuta.vercel.app/api/cron/squad   (vía QStash o admin panel)
```

O desde el admin panel en `/admin`.

---

## 3. Día de partido

### 3 horas antes — notificación automática
QStash envía automáticamente la push notification de "hoy hay partido" a todos los suscriptores. No requiere intervención.

Si quieres lanzarla manualmente:
```
POST https://funhubceuta.vercel.app/api/cron/match-day   (requiere firma QStash)
```

### Durante el partido — seguimiento en vivo
El componente de inicio (`LiveMatchCard`) consulta `/api/live` cada 30 segundos automáticamente. ESPN actualiza el marcador en tiempo real.

El botón de **Alineación** aparece automáticamente 20 minutos antes del pitido inicial. No requiere intervención.

### Si el partido está en vivo y la app no lo detecta
Verificar que no haya un `live_match_mock` corrupto en Supabase:
```sql
SELECT * FROM app_config WHERE key = 'live_match_mock';
DELETE FROM app_config WHERE key = 'live_match_mock';
```
URL del SQL Editor: https://supabase.com/dashboard/project/onguesyapdtatsadsxmc/sql/new

### Después del partido
El resultado aparece automáticamente (ESPN lo actualiza). El cron de partidos (cada 6h) moverá el partido a "resultados" en la siguiente ejecución.

Si necesitas forzarlo antes:
```
GET https://funhubceuta.vercel.app/api/cron/matches?secret=TU_TEST_SECRET
```

---

## 4. Mercado de fichajes

Todo se gestiona desde el panel de administración en `/admin/mercado`.

- **Añadir fichaje/salida/renovación/rumor**: formulario en `/admin/mercado`
- **Editar o eliminar**: desde la misma pantalla
- Los cambios se reflejan inmediatamente en la app (no hay caché de mercado)

---

## 5. Noticias

Las noticias se actualizan solas cada hora. Si quieres forzar una actualización:

```
POST https://funhubceuta.vercel.app/api/cron/news   (vía QStash)
```

Las noticias vienen de tres fuentes:
- **adceuta.com** — web oficial del club
- **ceutadeportiva.com** — medio local
- RSS configurado en el código

---

## 6. Variables de entorno críticas

Guardadas en Vercel → Settings → Environment Variables. Nunca compartir:

| Variable | Para qué |
|----------|----------|
| `NEXT_PUBLIC_SUPABASE_URL` | Base de datos |
| `SUPABASE_SERVICE_ROLE_KEY` | Escritura en BD |
| `QSTASH_TOKEN` | Disparar crons desde Upstash |
| `QSTASH_CURRENT_SIGNING_KEY` | Verificar firma de QStash |
| `QSTASH_NEXT_SIGNING_KEY` | Rotación de firma |
| `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` | Push notifications |
| `TEST_SECRET` | Llamar endpoints manuales en producción |

---

## 7. URLs útiles

| Recurso | URL |
|---------|-----|
| App en producción | https://funhubceuta.vercel.app |
| Panel admin | https://funhubceuta.vercel.app/admin |
| Vercel dashboard | https://vercel.com/dashboard |
| Supabase SQL Editor | https://supabase.com/dashboard/project/onguesyapdtatsadsxmc/sql/new |
| QStash dashboard | https://console.upstash.com/qstash |
| ESPN API Ceuta | https://site.api.espn.com/apis/site/v2/sports/soccer/esp.2/teams/5404 |

---

## 8. Checklist inicio de temporada

```
[ ] Actualizar CURRENT_SEASON y PREVIOUS_SEASON en constants.ts
[ ] Push a main → esperar deploy Vercel
[ ] Llamar /api/matches/seed para insertar calendario
[ ] Llamar /api/teams/logos para insertar escudos
[ ] Verificar logos (buscar imágenes rotas en Partidos)
[ ] Llamar /api/standings/sync
[ ] Actualizar plantilla desde /admin o cron squad
[ ] Comprobar que la home muestra el primer partido correctamente
[ ] Comprobar que Clasificación muestra '–' hasta que empiece la liga
```

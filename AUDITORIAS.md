# Auditorías por zonas

Cada zona tiene su agente de solo lectura en `.claude/agents/`. Se lanzan solo las zonas que toca el cambio; **audit-mocks se pasa siempre antes de desplegar**.

| Zona | Agente | Última auditoría | Estado |
|------|--------|------------------|--------|
| Modo directo y cadena de ticks | audit-live | 2026-11-25 | 2 rondas; ver hallazgos abajo |
| Autenticación y secretos | audit-auth | 2026-11-25 | 3 altos abiertos |
| Push y suscripciones | audit-push | pendiente | – |
| Crons y cuotas de QStash | audit-crons | 2026-11-25 | 1 crítico (cuota) y 5 altos abiertos |
| Datos y Supabase | audit-data | pendiente | – |
| Fronteras mockeadas por los tests | audit-mocks | 2026-11-25 | 5 medios abiertos |

## Registro de hallazgos

### 2026-11-25 · audit-live (rama fix/live-max-duration-guard)
- Corregido: cadena muerta si ESPN falla, cadenas duplicadas (chainId), `live_last_tick` tras publicar, línea base de otro partido, modo test apagando el directo real, DELETE sin limpiar, `eventCount` reseteado, tick manual creando segunda cadena, fallos persistentes sin aviso, **body consumido por la verificación de QStash** (lo detectó el autor, no los revisores: nace audit-mocks).
- Aceptado: marcador que parpadea reenvía un gol (precio de renotificar VAR); doble tick una vez en un reinicio del watchdog.
- Pendiente: secreto en URL (`?secret=`) y rotación del token de QStash.

### 2026-11-25 · audit-auth (abiertos)
- Alto: cookie `admin_session` = sha256(contraseña+constante), 30 días, sin caducidad en servidor; sin rate limit en /api/admin/auth y comparación no constante; `TEST_SECRET` en la URL (`?secret=`) en ~14 rutas.
- Medio: autenticación duplicada en ~10 rutas; GET que escriben; proxy/image sin límite ni control de redirecciones; votos con fingerprint del cliente y rate limit en memoria; `apiError` devuelve `err.message`.
- Limpio: historial git sin secretos, /api/admin/* con `checkAdminAuth` y `timingSafeEqual`, sin CORS permisivo.

### 2026-11-25 · audit-crons (abiertos)
- Crítico: se esperan 13-15 schedules y el plan admite 10.
- Alto: admin/trigger responde ok sin encolar; ensureSchedule no recrea; errores sin logCron en news/tweets/squad/backfill-*; scrapers con 0 resultados registrados como éxito; sin freshness check del próximo partido.
- Medio: sin maxDuration en live; match-day no idempotente; markMatchFinished fallido reactiva el directo; getNextMatch en UTC.

### 2026-11-25 · audit-mocks (abiertos)
- Medio: Receiver de QStash falso (sin firma real); `new Receiver` fuera del catch (500 en vez de 401 sin claves); ESPN degradado y publishJSON rechazando sin test; standings/sync duplica la verificación.
- Bajo: web-push con VAPID vacío; sin tests contra Supabase local.

### 2026-12-01 · seguimiento
- Corregido: errores y scrapers a cero visibles (runCron), admin/trigger falla de verdad, ensureSchedule recrea, firma de QStash sin claves = 401 y tests con Receiver real, match-day idempotente, getNextMatch en hora de Madrid, aviso sin próximo partido, auto-activate-live con respaldo de ESPN (29-nov Granada–Ceuta no se activó porque no había partido en la BD).
- Cuota QStash resuelta: 7 de 10 schedules. Despachadores `dispatch/daily` y `dispatch/weekly` publican mensajes (no cuentan contra el límite); `tweets` vuelve a correr.
- Decisión del usuario: no rotar tokens ni secretos.
- Pendiente: prueba real de la cadena del directo en producción; bloque B de seguridad de acceso (sesión admin, límite de intentos, `?secret=` en cabecera); CI en GitHub Actions; audit-push y audit-data sin lanzar.

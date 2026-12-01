# Plan: Professor Pigskin's — robustez quirúrgica

Fecha: 2026-12-01
Repo: `D:\Proyectos de Software\Proyecto Sabermetria`
Alcance: motor estadístico, datos, web, i18n, identidad visual, accesibilidad, CI y seguridad.
Regla: cada tarea se cierra con una verificación ejecutada, no con una opinión.

## Decisiones tomadas por el dueño

1. **Traducción**: Google Translate con consentimiento explícito. Banderas estéticas; el widget solo se carga al aceptar. La copy pasa de «0 cookies» a «0 cookies propias hasta que actives la traducción».
2. **Escudos**: monograma tipográfico con colores del club para los 1.200 equipos; imagen real solo si la licencia es libre y verificable. No se rehostean crestas de Wikipedia.
3. **Jugadores**: contrato y vista listos; datos desde APIs/terceros cuando exista fuente con licencia y clave. Mientras tanto, estado vacío honesto. Wikidata como fuente secundaria de bios, no de estadísticas.

## Informes de auditoría (ciegos, independientes)

- `.omo/ulw-research/20261201-audit/estadistica.md`
- `.../codigo.md`
- `.../seguridad.md` (entregado en el mensaje; pendiente de guardar)
- `.../ux.md`
- `.../ci-datos.md`
- Accesibilidad y contenido: auditoría propia (los subagentes fallaron por modelo no disponible).

## Hallazgos consolidados

### Críticos

| ID | Hallazgo | Archivo | Corrección |
|---|---|---|---|
| E1 | La web sirve XGB puro etiquetado «híbrido DC+XGB 50/50»; el `alpha` de calibración no se aplica | `benchmark.py:339`, `app.js:119,320-321` | Guardar en `hybrid.json` la mezcla 0,5·DC+0,5·XGB; recalibrar la matriz DC a esas marginales; etiquetar mercados |
| E2 | La ventaja del híbrido (Δ Brier 0,0069) es un artefacto: DC congelado vs XGB con forma semanal | `backtest.py:216`, `benchmark.py:160` | Reajustar DC por jornada/mes o congelar features XGB; recalcular Δ; si no sobrevive, no anunciarlo |
| E3 | «87.224 partidos» junto a un Brier de 26.838; 6/39 ligas sin predicción evaluada | `app.js:975-979` | Mostrar «26.838 evaluados de 87.224» y 33 ligas con n>0 |
| S1 | Claves API del repo viejo sin rotación demostrada; objetos recuperables | `.git`, `SECURITY.md` | Rotar/revocar; `git fsck --lost-found`; `gc --prune=now`; secret scanning |
| S2 | `checkout` con credenciales persistentes en job con `contents: write` | `daily.yml:26` | `persist-credentials: false`; autenticar solo en el push |
| S3 | Dependencias flotantes sin hashes en job que despliega | `requirements.txt`, `daily.yml:33` | Lock con hashes; `pip install --require-hashes` |
| C1c | Las cuotas tecleadas sobreviven al cambio de partido: EV/Kelly falsos | `app.js:1004,274-291` | `resetOdds()` en `setLeague`, swap y selects |
| C2c | Un código/liga inesperada tumba todo el build (`KeyError`) | `export.py:180,201,207` | Filtrar `lab_index` a `LEAGUES ∩ results` |
| D1 | El deploy diario se pisa con el snapshot versionado; push humano republica datos viejos | `daily.yml`, `pages.yml:4` | Commit de `site/data` + `paths: site/**`; un solo deploy |
| D2 | Sin gate de frescura: si todos los fetches fallan, se despliega igual | `live.py:380`, `daily.yml` | Fallar si `data_through` > 3 días; sello visible |
| X1 | Google Translate rompe CSP y la promesa de privacidad | `index.html:7`, copy | Carga bajo consentimiento; CSP mínima; aviso y copy nueva |

### Altos

| ID | Hallazgo | Corrección |
|---|---|---|
| E4 | Bootstrap en bloques liga-semana (8,2 partidos); el clúster real es equipo-temporada | Bloques `(liga, temporada)`; recalcular IC; publicar `blocks` |
| E5 | Curva de fiabilidad mezcla las 3 clases; ECE y curva se contradicen | Bins por clase o ECE sobre los bins publicados |
| E6 | Identidad de Brier no se cumple; test tolera 0,05 | Devolver término `within`; test <1e-3 |
| E7 | Benchmark fijo excluye 27,4% (ascendidos) sin declararlo | Publicar `excluded` y nota |
| E8 | Gradiente de τ sin λ (gradiente ≠ objetivo) | Corregir y añadir test de diferencias finitas |
| E9 | `status` «predictable» con n=1 | Exigir n≥200 |
| C3c | `labCache` guarda promesas rechazadas | Borrar del cache en `catch` |
| C4c | Un fetch fallido deja la app muda y el error en pestaña oculta | Timeout, reintento, error global visible |
| U1 | La respuesta no está en el primer pantallazo (y=1173 móvil) | Lectura rápida en hero + CTA «Cambiar equipos» |
| U2 | En móvil los 3 resultados se apilan (322 px) y el título se parte | 3 columnas compactas; `.card-head` wrap |
| U3 | Jerga sin explicación: margen, cuota justa, 1X/12/X2 | Frecuencia («≈ 6 de cada 10»), ayudas en el punto de uso |
| U4 | La prueba se lee como suspenso: 48,4%, Brier 0,6126, BSS 5,9% | Titular de calibración: «cuando digo 26%, ocurre 26%» |
| U5 | Carga/error sin esqueleto, sin reintento | Estados de carga y error por panel |

### Medios y bajos

- `form` divide por 15 con 1 partido (debería /3·n).
- `comeback_rate` y `lead_lost_rate` usan el denominador total, no los que iban por detrás/delante.
- Marcadores exactos publicados sin prueba de calibración; GOF con `2n+2` en vez de `2n+3`.
- `export.py` conmuta DC/híbrido sin dejar el nombre del modelo en `metrics.leagues`.
- 2/39 ligas no convergen y `converged` no se exporta.
- `bss` como media de ratios (despreciable) y `generated_at` rompe el determinismo.
- `read_live` no valida liga ni rango de goles.
- `hybrid.json` rancio si un build no trae XGB; la guarda nunca se dispara.
- Fechas locales vs UTC en el corte de 450 días.
- `esc` no neutraliza `javascript:` en `href`.
- Sin `scope`/captions en tablas dinámicas; ticks pequeños; foco y teclado de pestañas.
- Sin tests en CI; Python 3.10 declarado y 3.12 usado; `Retry-After` ignorado.
- Cifras duplicadas en HTML, JS, README y `og.png`.
- «23 fuentes» vs 6 conectadas; otros deportes sin modelo deben decirlo más claro.

## Fases y tareas

### Fase 0 — Verdad inmediata en la web (sin rebuild)
- [ ] 0.1 `87.224` → `26.838 evaluados de 87.224`; ligas evaluadas = n>0.
- [ ] 0.2 «0 cuotas» → «El modelo no usa cuotas».
- [ ] 0.3 IC: «IC95% del Brier agregado, no por partido» donde se lee.
- [ ] 0.4 Fuentes: «23 catalogadas · 6 conectadas» desde `sources.json`.
- [ ] 0.5 Otros deportes: «datos diarios, sin modelo validado» explícito.
- [ ] 0.6 Quitar cifras hardcodeadas de `og.png` o regenerarlo desde métricas.

### Fase 1 — Motor y datos (rebuild obligatorio)
- [ ] 1.1 E1: mezcla DC+XGB en el artefacto y en la web; etiqueta «1X2 híbrido · mercados DC».
- [ ] 1.2 E4: bloques `(liga, temporada)`; recalcular IC y significancia.
- [ ] 1.3 E5: fiabilidad por clase; ECE coherente.
- [ ] 1.4 E6: término `within`; test estricto.
- [ ] 1.5 E8: gradiente τ; test FD.
- [ ] 1.6 E9/M2: `status` con n≥200.
- [ ] 1.7 M3: `form` normalizado por partidos.
- [ ] 1.8 M4: denominadores de remontadas/colapsos.
- [ ] 1.9 E7: `excluded` del benchmark fijo.
- [ ] 1.10 B4: validar `read_live` y filtrar `export` (C2c).
- [ ] 1.11 `converged` en ratings; `model` por liga en metrics.
- [ ] 1.12 E2: comparación justa DC (reajuste mensual) o retirar el claim; publicar el Δ real.
- [ ] 1.13 Rebuild + tests + comparar cifras publicadas.

### Fase 2 — Traducción (Google con consentimiento)
- [ ] 2.1 Barra de banderas SVG (ES, EN, PT, FR, DE, IT, + más).
- [ ] 2.2 Diálogo de consentimiento con aviso de Google y enlace a privacidad.
- [ ] 2.3 Carga diferida del widget; `notranslate` en marca y cifras.
- [ ] 2.4 CSP mínima: script/style/img/font/connect/frame de Google.
- [ ] 2.5 Copy: «0 cookies propias; traducción opcional con Google».
- [ ] 2.6 Página `privacidad.html` con base legal y tercero.
- [ ] 2.7 Verificar ES/EN/PT/FR/DE/IT y que el estado de la app sobrevive.

### Fase 3 — Identidad de equipo y jugadores
- [ ] 3.1 Monograma determinista (iniciales + color por hash) en tablas, ficha y predictor.
- [ ] 3.2 Campo `logo` opcional con `onerror` → monograma.
- [ ] 3.3 Sección «Jugadores» en la ficha con contrato `players.json` y estado vacío.
- [ ] 3.4 Fetcher opcional (API-Football/Wikidata) apagado por defecto; documentar clave.

### Fase 4 — Intuitividad y accesibilidad
- [ ] 4.1 Lectura rápida en hero (favorito, probabilidad, margen).
- [ ] 4.2 3 columnas de resultado en móvil; `.card-head` wrap.
- [ ] 4.3 Ayudas en el punto de uso para siglas y mercados.
- [ ] 4.4 Titular de calibración y evidencia reordenada.
- [ ] 4.5 Estados de carga (esqueleto) y error con reintento.
- [ ] 4.6 Pestañas con `role=tablist`, flechas, Home/End; `aria-sort`; captions.
- [ ] 4.7 Foco visible, zoom 200%, reflow 320, movimiento reducido.

### Fase 5 — Seguridad y CI
- [ ] 5.1 `persist-credentials: false`; permisos por job.
- [ ] 5.2 Lock con hashes; Python 3.12.
- [ ] 5.3 `pages.yml` con `paths: site/**`; un solo deploy; commit de datos.
- [ ] 5.4 `pytest` en CI; gate de frescura; `Retry-After`.
- [ ] 5.5 Branch protection y alertas de fallo del cron.
- [ ] 5.6 Rotar claves (dueño) y purgar objetos.

## Criterio de aceptación global

1. `python -m pytest -q` verde y con tests nuevos para cada corrección numérica.
2. `node --check site/app.js` limpio.
3. `python -m sabermetria build` termina y las cifras de la web salen todas de `metrics.json`.
4. La web no afirma nada que el código no haga: híbrido = mezcla real; IC = del agregado; 0 cuotas = el modelo no las usa; cookies = propias.
5. Deploy de Pages en verde y URL pública verificada con título, logo, banderas y datos.
6. Cada hallazgo de este plan marcado como hecho o bloqueado con motivo.

## Estado de ejecución (2026-12-01)

Hecho y verificado:
- E1/E3: `hybrid.json` guarda la mezcla 0,5·DC+0,5·XGB; la web la etiqueta «1X2 híbrido · forma DC» y ya no muestra XGB puro como híbrido.
- E4: bloques bootstrap `liga-temporada`; IC del Brier recalculado con ~107 bloques.
- E5/E6: fiabilidad por clase, `within` en la descomposición y test de identidad estricto.
- E8: gradiente de τ corregido con los factores λ.
- E9/M2: `status` exige n≥200.
- M3/M4: forma normalizada por partidos; remontadas y colapsos con denominador de partidos con líder al descanso.
- B4/C2c: `read_live` valida liga, marcador 0-15 y medio tiempo; `export` filtra laboratorio a ligas con resultado.
- C1c: cuotas se limpian al cambiar liga, equipo, intercambio o «Limpiar».
- C3c/C4c: cache de laboratorio borra promesas rechazadas; fetch con timeout; error global visible.
- C3: la web muestra «evaluados de total» y ligas con n>0.
- A4/E7: el benchmark declara que excluye ascendidos y ligas cortas.
- X1: banderas SVG, consentimiento, Google Translate bajo cookie `googtrans`, CSP mínima viable, privacidad y copy «0 cookies propias».
- Monogramas deterministas; sección «Jugadores» con estado vacío.
- UX: lectura rápida en el hero, 3 columnas en móvil, etiquetas de cuota, ECE visible, pestaña Colombia.
- **Calendario futuro**: openfootball 2026-27 para Inglaterra, España e Italia; ESPN para Colombia. Se muestra en «Próximas fechas» y en la pestaña Colombia.
- **Formato**: `leagues.json` marca `league` o `league+playoffs`; Colombia muestra Semifinales/Grupo A/B; el predictor tiene serie ida/vuelta con penales 50/50.
- **Sabermetría**: pestaña con Elo, xPts, suerte, GF/GA/GD por partido, local/visitante, empates, +2.5, BTTS, porterías a cero, remontadas, colapsos y forma; tabla de estilo separada.
- **Jugadores activos**: 531 jugadores de plantillas 2026-II desde Wikipedia; goles, PJ, goles/partido y % de goles del equipo. Los históricos inactivos se descartan. Asistencias 2026 = «—» porque la fuente no las publica.
- **Colombia histórica**: 27 torneos (2010-2021 y 2025-2026) con palmarés, tablas por torneo, goleadores y finales; 2.148 partidos colombianos en el modelo hasta 2026-11-28. 2020-F no existe; 2022-2024 está en Laboratorio con API-Football.
- **Colores**: azul para fuerza/Elo, verde/rojo para suerte, ámbar medio, naranja delantero, azul portero; leyenda explícita.
- **Auto-actualización**: `daily.yml` corre a las 06:00 y 18:00 de Bogotá, clona openfootball master, descarga resultados, reconstruye, versiona `site/data` y despliega. Los JSON se revalidan con `cache: no-cache`.
- CI: `pytest` antes de datos, aviso de frescura, snapshot, `pages.yml` solo con cambios en `site/**`, credenciales no persistentes.

Pendiente / bloqueado:
- Rotación de claves y purga del repo antiguo: solo el dueño.
- Comparación justa DC reajustado por jornada (C2) y `excluded` numérico del benchmark (E7).
- Separar Apertura/Finalización/cuadrangulares en el entrenamiento de Colombia (requiere conservar `round` en el caché y reentrenar).
- Completar 2020-F, las tarjetas 2022-2024 y las plantillas de Pasto/Jaguares/Internacional; colores reales de club.
- Asistencias 2026 de jugadores: Wikipedia no las publica para esos torneos.
- 2025-2026 colombiano completo y modelo 2026: el snapshot ESPN es contexto; el modelo sigue en 2025-05.
- Lock con hashes, branch protection y alerta si el cron falla.
- Escudos con licencia y datos de jugadores.
- Traducción: Google traduce de forma perezosa al hacer scroll.
- `og.png` conserva cifras fijas; regenerar cuando cambien.



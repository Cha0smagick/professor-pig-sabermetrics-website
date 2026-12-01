# Fútbol colombiano — dossier Professor Pigskin's

Generado: 2026-12-01 · Fuentes: openfootball (CC BY-SA), API-Football 2022-2024 y ESPN (snapshot 2026).

## Resumen

- **1.499 partidos** con marcador entre 2022 y 2025; **25 equipos**; datos hasta **2026-11-28**.
- **Formato**: Apertura y Finalización, cada uno con fase regular, cuadrangulares/semifinales y final. La liga no es una tabla única de puntos.
- **2026 en curso**: Semifinales · formato: Apertura y Finalización, cuadrangulares y final (ESPN).
- **Modelo**: el motor histórico llega a 2025-05; las probabilidades de partidos 2026 son una extrapolación del modelo, no una validación de la temporada actual.

## Formato y eliminatorias

- **Liga**: Apertura y Finalización, cada uno con fase regular (puntos), cuadrangulares/semifinales y final.
- **Copas**: las competiciones de copa y eliminatorias a doble partido están **excluidas** del modelo (`EXCLUDED` en `leagues.py`) porque rompen el supuesto de ventaja local constante.
- **Serie a dos partidos**: el predictor incluye un simulador de ida/vuelta con empate global a penales 50/50; no se aplica a la liga de puntos.
- **Colombia 2026**: la fase actual son semifinales en dos grupos (partido único); la final puede ser a dos partidos. Las probabilidades publicadas son por partido, no de clasificación.

## 2026: fase actual (ESPN)

### Semifinales - Grupo A

| # | Equipo | PJ | G | E | P | GF | GC | DG | Pts |
|---|---|---|---|---|---|---|---|---|---|
| 1 | Independiente Medellín | 3 | 2 | 0 | 1 | 3 | 3 | +0 | **6** |
| 2 | Atlético Nacional | 3 | 1 | 2 | 0 | 4 | 2 | +2 | **5** |
| 3 | Santa Fe | 3 | 1 | 1 | 1 | 4 | 2 | +2 | **4** |
| 4 | Once Caldas | 3 | 0 | 1 | 2 | 0 | 4 | -4 | **1** |

### Semifinales - Grupo B

| # | Equipo | PJ | G | E | P | GF | GC | DG | Pts |
|---|---|---|---|---|---|---|---|---|---|
| 1 | América de Cali | 3 | 1 | 2 | 0 | 4 | 3 | +1 | **5** |
| 2 | Millonarios | 3 | 1 | 2 | 0 | 4 | 1 | +3 | **5** |
| 3 | Deportivo Cali | 3 | 0 | 2 | 1 | 2 | 3 | -1 | **2** |
| 4 | Atlético Bucaramanga | 3 | 0 | 2 | 1 | 4 | 7 | -3 | **2** |

### Próximos partidos

| Fecha (UTC) | Local | Visitante | Fase |
|---|---|---|---|
| 2026-12-01 23:20 | Atlético Bucaramanga | Deportivo Cali | Semifinales - Grupo B |
| 2026-12-02 01:30 | América de Cali | Millonarios | Semifinales - Grupo B |
| 2026-12-02 23:20 | Once Caldas | Independiente Medellín | Semifinales - Grupo A |
| 2026-12-03 01:30 | Atlético Nacional | Santa Fe | Semifinales - Grupo A |

### Goleadores 2026 (ESPN)

| Jugador | Equipo | Goles | Pos. |
|---|---|---|---|
| Yeison Guzmán | América de Cali | 20 | M |
| Luciano Pons | Atlético Bucaramanga | 18 | F |
| Alfredo Morelos | Atlético Nacional | 18 | F |
| Hugo Rodallega | Santa Fe | 18 | F |
| Dayro Moreno | Once Caldas | 17 | F |
| Steven Rodríguez | Deportivo Cali | 13 | F |
| Leonardo Castro | Millonarios | 12 | F |
| John Montaño | Independiente Medellín | 8 | F |

## Histórico 2022-2025

| Métrica | Valor |
|---|---|
| Partidos | 2148 |
| Goles | 4937 (2.30 por partido) |
| Victoria local | 47.3% (IC95 45%–49%) |
| Empate | 29.3% |
| Victoria visitante | 23.4% |
| Más de 2,5 goles | 40.8% |
| Ambos marcan | 47.7% |
| 0-0 | 10.1% |
| Remontadas | 6.5% de los partidos con líder al descanso |
| Ventajas perdidas | 24.5% |
| Empate al descanso | 44.8% |
| Goles 1ª parte | 1.06 |
| Goles 2ª parte | 1.15 |

### Por temporada

| Temporada | PJ | Goles/P | Local | Empate | Visitante | +2,5 | BTTS |
|---|---|---|---|---|---|---|---|
| 2022 | 451 | 2.25 | 47.4% | 29.3% | 23.3% | 38.4% | 48.3% |
| 2023 | 450 | 2.26 | 48.2% | 32.7% | 19.1% | 38.7% | 49.1% |
| 2024 | 431 | 2.16 | 46.4% | 26.7% | 26.9% | 37.6% | 42.7% |
| 2025 | 213 | 2.19 | 46.9% | 29.1% | 23.9% | 38.5% | 42.7% |
| 2025-F | 214 | 2.45 | 47.2% | 26.6% | 26.2% | 47.7% | 49.1% |
| 2026-A | 193 | 2.53 | 49.7% | 29.5% | 20.7% | 48.2% | 52.8% |
| 2026-F | 196 | 2.50 | 44.9% | 30.6% | 24.5% | 46.4% | 53.1% |

### Finales 2022-2024 (API-Football)

| Año | Torneo | Finalistas | Global | Nota |
|---|---|---|---|---|
| 2022 | Apertura · Final | Atletico Nacional vs Deportes Tolima | 4-3 |  |
| 2022 | Clausura · Final | Independiente Medellin vs Deportivo Pereira | 1-1 | penales (marcador no incluido) |
| 2023 | Apertura · Final | Atletico Nacional vs Millonarios | 1-1 | penales (marcador no incluido) |
| 2023 | Clausura · Final | Junior vs Independiente Medellin | 4-4 | penales (marcador no incluido) |
| 2024 | Apertura · Final | Bucaramanga vs Santa Fe | 3-3 | penales (marcador no incluido) |
| 2024 | Clausura · Final | Deportes Tolima vs Atletico Nacional | 1-3 |  |

Las finales son a dos partidos. Cuando el global empata, el título se decide por penales; el marcador de penales no está en estos datos, así que no se declara campeón.

### Rendimiento agregado por equipo (todas las fases)

| # | Equipo | PJ | G | E | P | GF | GC | DG | Pts | PPG | Elo | xPts | Suerte | GF/P | GA/P |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Atlético Nacional | 234 | 115 | 66 | 53 | 364 | 226 | +138 | 411 | 1.76 | 1664.5 | 428.2 | -17.2 | 1.56 | 0.97 |
| 2 | Deportes Tolima | 235 | 112 | 61 | 62 | 318 | 227 | +91 | 397 | 1.69 | 1581.9 | 422.0 | -25.0 | 1.35 | 0.97 |
| 3 | Millonarios | 236 | 109 | 68 | 59 | 315 | 216 | +99 | 395 | 1.67 | 1590.1 | 423.5 | -28.5 | 1.33 | 0.92 |
| 4 | Independiente Medellín | 232 | 105 | 65 | 62 | 324 | 248 | +76 | 380 | 1.64 | 1595.8 | 400.7 | -20.7 | 1.40 | 1.07 |
| 5 | Atlético Junior | 238 | 100 | 62 | 76 | 315 | 255 | +60 | 362 | 1.52 | 1574.6 | 389.2 | -27.2 | 1.32 | 1.07 |
| 6 | Santa Fe | 229 | 99 | 64 | 66 | 299 | 244 | +55 | 361 | 1.58 | 1611.4 | 381.8 | -20.8 | 1.31 | 1.07 |
| 7 | América de Cali | 223 | 95 | 63 | 65 | 290 | 209 | +81 | 348 | 1.56 | 1614.0 | 377.8 | -29.8 | 1.30 | 0.94 |
| 8 | Atlético Bucaramanga | 212 | 85 | 59 | 68 | 257 | 215 | +42 | 314 | 1.48 | 1579.2 | 339.5 | -25.5 | 1.21 | 1.01 |
| 9 | Águilas Doradas | 214 | 79 | 69 | 66 | 253 | 241 | +12 | 306 | 1.43 | 1518.5 | 340.4 | -34.4 | 1.18 | 1.13 |
| 10 | Once Caldas | 212 | 74 | 72 | 66 | 230 | 222 | +8 | 294 | 1.39 | 1569.3 | 328.8 | -34.8 | 1.08 | 1.05 |
| 11 | Deportivo Pasto | 214 | 73 | 56 | 85 | 222 | 243 | -21 | 275 | 1.28 | 1472.7 | 310.3 | -35.3 | 1.04 | 1.14 |
| 12 | Deportivo Pereira | 209 | 64 | 62 | 83 | 229 | 271 | -42 | 254 | 1.22 | 1423.7 | 285.1 | -31.1 | 1.10 | 1.30 |
| 13 | Alianza Valledupar | 202 | 62 | 54 | 86 | 208 | 261 | -53 | 240 | 1.19 | 1450.9 | 267.5 | -27.5 | 1.03 | 1.29 |
| 14 | Deportivo Cali | 203 | 54 | 70 | 79 | 209 | 250 | -41 | 232 | 1.14 | 1560.2 | 271.6 | -39.6 | 1.03 | 1.23 |
| 15 | Internacional de Bogotá | 168 | 52 | 69 | 47 | 191 | 193 | -2 | 225 | 1.34 | 1505.3 | 253.1 | -28.1 | 1.14 | 1.15 |

La tabla suma Apertura, Finalización, cuadrangulares y finales; **no es una tabla oficial** de un torneo. xPts = puntos esperados por goles (Pythagorean); Suerte = Pts − xPts.

### Marcadores más frecuentes

| Marcador | Veces |
|---|---|
| 1-0 | 308 |
| 1-1 | 304 |
| 2-1 | 230 |
| 0-0 | 216 |
| 2-0 | 184 |
| 0-1 | 180 |
| 1-2 | 124 |
| 2-2 | 99 |
| 3-0 | 87 |
| 3-1 | 82 |

### Árbitros con más partidos

| Árbitro | PJ | Local | Empate | +2,5 | Goles/P |
|---|---|---|---|---|---|
| W. Roldán | 92 | 52.2% | 27.2% | 35.9% | 2.12 |
| C. Betancur | 83 | 47.0% | 28.9% | 43.4% | 2.52 |
| C. Ortega | 78 | 50.0% | 20.5% | 35.9% | 2.10 |
| J. Hinestroza | 70 | 47.1% | 31.4% | 34.3% | 2.23 |
| A. Rojas | 67 | 50.7% | 28.4% | 40.3% | 2.39 |
| J. Ospina | 65 | 49.2% | 29.2% | 44.6% | 2.43 |
| L. Matorel | 63 | 49.2% | 27.0% | 42.9% | 2.16 |
| B. Santiago | 57 | 35.1% | 28.1% | 33.3% | 2.28 |
| D. Ulloa | 54 | 40.7% | 40.7% | 27.8% | 1.89 |
| L. Delgado | 51 | 62.7% | 13.7% | 45.1% | 2.27 |

### Palmarés 2010-2026

| Torneo | Campeón | Subcampeón | Final | Goleador |
|---|---|---|---|---|
| Finalización 2010 | Once Caldas | Deportes Tolima | 4-3 | Wilder Medina 16 |
| Apertura 2011 | Atlético Nacional | La Equidad | 3-3 (penales) | Carlos Rentería 12 |
| Apertura 2012 | Santa Fe | Deportivo Pasto | 2-1 | Robin Ramírez 13 |
| Apertura 2013 | Atlético Nacional | Santa Fe | 2-0 | Wilder Medina 12 |
| Finalización 2013 | Atlético Nacional | Deportivo Cali | 2-0 | Luis Carlos Ruiz 16 |
| Apertura 2014 | Atlético Nacional | Junior | 2-2 (penales) | Dayro Moreno 13 |
| Finalización 2014 | Santa Fe | Independiente Medellín | 3-2 | Germán Cano 16 |
| Apertura 2015 | Deportivo Cali | Independiente Medellín | 2-1 | Fernando Uribe 15 |
| Finalización 2015 | Atlético Nacional | Junior | 2-2 (penales) | Jefferson Duque 15 |
| Apertura 2016 | Independiente Medellín | Junior | 3-1 | Miguel Borja 19 |
| Finalización 2016 | Santa Fe | Deportes Tolima | 1-0 | Ayron del Valle 12 |
| Apertura 2017 | Atlético Nacional | Deportivo Cali | 5-3 | Dayro Moreno 14 |
| Finalización 2017 | Millonarios | Santa Fe | 3-2 | Yimmi Chará 11 |
| Apertura 2018 | Deportes Tolima | Atlético Nacional | 2-2 (penales) | Germán Cano 12 |
| Finalización 2018 | Junior | Independiente Medellín | 5-4 | Germán Cano 20 |
| Apertura 2019 | Junior | Deportivo Pasto | 1-1 (penales) | Germán Cano 21 |
| Finalización 2019 | América de Cali | Junior | 2-0 | Germán Cano 13 |
| Apertura 2020 | América de Cali | Millonarios | — | Miguel Borja 14 |
| Apertura 2021 | Deportes Tolima | Millonarios | 3-2 | Jefferson Duque 11 |
| Finalización 2021 | Deportivo Cali | Deportes Tolima | 3-2 | Harold Preciado 13 |
| Apertura 2025 | Santa Fe | Independiente Medellín | 2-1 | Hugo Rodallega 16 |
| Finalización 2025 | Junior | Deportes Tolima | 4-0 | Francisco Fydriszewski 12 |
| Apertura 2026 | Junior | Atlético Nacional | 3-1 | Andrey Estupiñán 13 |
| Finalización 2026 | — | — | — | Luciano Pons 11 |

### Jugadores activos 2026 (solo plantillas vigentes)

| Jugador | Equipo | Pos. | Edad | Goles F-2026 |
|---|---|---|---|---|
| Luciano Pons | Atlético Bucaramanga | FW | 36 | 11 |
| Yeison Guzmán | América de Cali | MF | 28 | 10 |
| Franco Fagúndez | Santa Fe | MF | 26 | 8 |
| Emerson Batalla | Atlético Bucaramanga | FW | 25 | 8 |
| Nahuel Bustos | Santa Fe | FW | 28 | 7 |
| Dayro Moreno | Once Caldas | FW | 41 | 7 |
| Andrés Sarmiento | Atlético Nacional | FW | 28 | 7 |
| Alfredo Morelos | Atlético Nacional | FW | 30 | 7 |
| Edwin Cardona | Atlético Nacional | MF | 33 | 6 |
| Andrés Rentería | Jaguares | FW | 33 | 6 |
| Óscar Caicedo | Boyacá Chicó | FW | 20 | 0 |
| Ómar Bertel | América de Cali | DF | 30 | 0 |
| Ítalo Montaño | Fortaleza | FW | 27 | 0 |
| Ángel Cortés | Águilas Doradas | MF | 20 | 0 |
| Álex Moreno | Millonarios | DF | 24 | 0 |
| Yúber Quiñones | Deportivo Pereira | MF | 24 | 0 |
| Yílmar Velásquez | Santa Fe | MF | 27 | 0 |
| Yorleys Mena | Llaneros | FW | 35 | 0 |
| Yordan Osorio | Deportes Tolima | DF | 32 | 0 |
| Yony González | Independiente Medellín | FW | 32 | 0 |

Plantillas activas: 531 jugadores. Los goleadores históricos que ya no están en plantilla se excluyen.

## Límites de estos datos

- No hay datos de 2026 en el modelo: solo el snapshot de ESPN para contexto y calendario.
- 2025 está incompleto (Apertura; falta Finalización).
- No hay estadísticas de jugador completas, tarjetas, xG ni alineaciones.
- El formato Apertura/Finalización no está separado en el entrenamiento: el modelo ve todos los partidos como una sola liga. La tabla agregada no sustituye una tabla oficial.
- Los equipos que no aparecen en el histórico no reciben probabilidad; se muestran como «sin historial».

## Fuentes y actualización

- **openfootball** (CC BY-SA): resultados históricos y calendario 2026-27 de las ligas que cubre.
- **API-Football** (2022-2024): 1.499 partidos colombianos con medio tiempo, árbitro y sede.
- **ESPN**: snapshot 2026 de la Primera A (semifinales, grupos, calendario y goleadores).
- El job diario reconstruye estos artefactos a las 06:00 y 18:00 de Bogotá.

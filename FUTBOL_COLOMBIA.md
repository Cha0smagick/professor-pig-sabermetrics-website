# Fútbol colombiano — dossier Professor Pigskin's

Generado: 2026-12-01 · Fuentes: Wikipedia (CC BY-SA), openfootball, API-Football 2022-2024 y ESPN.

## Resumen

- **26 equipos** y **2148 partidos** en el modelo, con datos hasta **2026-11-28**.
- **Formato**: Apertura y Finalización, cada uno con fase regular, cuadrangulares/semifinales y final. No es una tabla única de puntos.
- **2026 en curso**: Semifinales · Apertura y Finalización, cuadrangulares y final (ESPN).
- **Modelo**: el motor histórico usa 2022-2026; 2010-2021 queda como histórico consultable en el tablero.

## Formato y eliminatorias

- **Liga**: puntos en fase regular; después cuadrangulares/semifinales y final.
- **Copas**: las competiciones de copa y eliminatorias a doble partido están **excluidas** del modelo (`EXCLUDED` en `leagues.py`).
- **Serie a dos partidos**: el predictor incluye ida/vuelta con empate global a penales 50/50; no se aplica a la liga de puntos.
- **Colombia 2026**: semifinales en dos grupos a partido único; la final puede ser a dos partidos. Las probabilidades son por partido.

## 2026: fase actual (ESPN)

### Semifinales - Grupo A

| # | Equipo | PJ | DG | Pts |
|---|---|---|---|---|
| 1 | Independiente Medellín | 3 | +0 | **6** |
| 2 | Atlético Nacional | 3 | +2 | **5** |
| 3 | Santa Fe | 3 | +2 | **4** |
| 4 | Once Caldas | 3 | -4 | **1** |

### Semifinales - Grupo B

| # | Equipo | PJ | DG | Pts |
|---|---|---|---|---|
| 1 | América de Cali | 3 | +1 | **5** |
| 2 | Millonarios | 3 | +3 | **5** |
| 3 | Deportivo Cali | 3 | -1 | **2** |
| 4 | Atlético Bucaramanga | 3 | -3 | **2** |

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

## Palmarés 2010-2026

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

## Finales 2022-2024 (API-Football)

| Año | Torneo | Finalistas | Global | Nota |
|---|---|---|---|---|
| 2022 | Apertura · Final | Atletico Nacional vs Deportes Tolima | 4-3 |  |
| 2022 | Clausura · Final | Independiente Medellin vs Deportivo Pereira | 1-1 | penales (marcador no incluido) |
| 2023 | Apertura · Final | Atletico Nacional vs Millonarios | 1-1 | penales (marcador no incluido) |
| 2023 | Clausura · Final | Junior vs Independiente Medellin | 4-4 | penales (marcador no incluido) |
| 2024 | Apertura · Final | Bucaramanga vs Santa Fe | 3-3 | penales (marcador no incluido) |
| 2024 | Clausura · Final | Deportes Tolima vs Atletico Nacional | 1-3 |  |

## Jugadores activos 2026 (solo plantillas vigentes)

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

Plantillas activas: 531 jugadores. Los goleadores históricos que ya no están en plantilla se excluyen. Asistencias 2026 no publicadas por la fuente.

## Sabermetría por equipo (2022-2026)

| # | Equipo | PJ | Pts | Elo | xPts | Suerte | GF/P | GA/P | GD/P |
|---|---|---|---|---|---|---|---|---|---|
| 1 | Atlético Nacional | 234 | 411 | 1664.5 | 428.2 | -17.2 | 1.56 | 0.97 | 0.59 |
| 2 | Deportes Tolima | 235 | 397 | 1581.9 | 422.0 | -25.0 | 1.35 | 0.97 | 0.39 |
| 3 | Millonarios | 236 | 395 | 1590.1 | 423.5 | -28.5 | 1.33 | 0.92 | 0.42 |
| 4 | Independiente Medellín | 232 | 380 | 1595.8 | 400.7 | -20.7 | 1.40 | 1.07 | 0.33 |
| 5 | Atlético Junior | 238 | 362 | 1574.6 | 389.2 | -27.2 | 1.32 | 1.07 | 0.25 |
| 6 | Santa Fe | 229 | 361 | 1611.4 | 381.8 | -20.8 | 1.31 | 1.07 | 0.24 |
| 7 | América de Cali | 223 | 348 | 1614.0 | 377.8 | -29.8 | 1.30 | 0.94 | 0.36 |
| 8 | Atlético Bucaramanga | 212 | 314 | 1579.2 | 339.5 | -25.5 | 1.21 | 1.01 | 0.20 |
| 9 | Águilas Doradas | 214 | 306 | 1518.5 | 340.4 | -34.4 | 1.18 | 1.13 | 0.06 |
| 10 | Once Caldas | 212 | 294 | 1569.3 | 328.8 | -34.8 | 1.08 | 1.05 | 0.04 |
| 11 | Deportivo Pasto | 214 | 275 | 1472.7 | 310.3 | -35.3 | 1.04 | 1.14 | -0.10 |
| 12 | Deportivo Pereira | 209 | 254 | 1423.7 | 285.1 | -31.1 | 1.10 | 1.30 | -0.20 |
| 13 | Alianza Valledupar | 202 | 240 | 1450.9 | 267.5 | -27.5 | 1.03 | 1.29 | -0.26 |
| 14 | Deportivo Cali | 203 | 232 | 1560.2 | 271.6 | -39.6 | 1.03 | 1.23 | -0.20 |
| 15 | Internacional de Bogotá | 168 | 225 | 1505.3 | 253.1 | -28.1 | 1.14 | 1.15 | -0.01 |

xPts = puntos esperados por goles (Pythagorean). Suerte = Pts − xPts. La tabla suma todas las fases; no es una tabla oficial de un torneo.

## Histórico agregado

| Métrica | Valor |
|---|---|
| Partidos | 2148 |
| Goles | 4937 (2.30 por partido) |
| Victoria local | 47.3% |
| Empate | 29.3% |
| Victoria visitante | 23.4% |
| Más de 2,5 goles | 40.8% |
| Ambos marcan | 47.7% |
| Remontadas | 6.5% de los partidos con líder al descanso |
| Ventajas perdidas | 24.5% |

## Límites de estos datos

- 2020-F no tiene página de Wikipedia; 2022-2024 está en el Laboratorio con API-Football.
- Las plantillas de Deportivo Pasto, Jaguares e Internacional de Bogotá están incompletas en Wikipedia.
- No hay minutos, xG, tarjetas, alineaciones ni asistencias 2026 completas.
- El formato Apertura/Finalización no está separado en el entrenamiento: el modelo ve todos los partidos como una liga.
- Los equipos sin historial no reciben probabilidad; se muestran como «sin historial».

## Fuentes y actualización

- **Wikipedia** (CC BY-SA): torneos 2010-2021 y 2025-2026, plantillas 2026 y palmarés.
- **openfootball**: resultados históricos y calendario 2026-27.
- **API-Football** (2022-2024): 2.148 partidos colombianos en el modelo, con medio tiempo, árbitro y sede.
- **ESPN**: snapshot 2026 de la Primera A (fase, grupos, calendario y goleadores).
- El job diario reconstruye resultados, calendario y snapshot; la historia de Wikipedia se refresca con los scripts de `data/colombia`.

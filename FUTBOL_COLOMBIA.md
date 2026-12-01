# Fútbol colombiano — dossier Professor Pigskin's

Generado: 2026-12-01 · Fuentes: openfootball (CC BY-SA), API-Football 2022-2024 y ESPN (snapshot 2026).

## Resumen

- **1.499 partidos** con marcador entre 2022 y 2025; **25 equipos**; datos hasta **2025-05-04**.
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
| Partidos | 1499 |
| Goles | 3313 (2.21 por partido) |
| Victoria local | 47.2% (IC95 45%–50%) |
| Empate | 30.0% |
| Victoria visitante | 22.8% |
| Más de 2,5 goles | 37.8% |
| Ambos marcan | 46.0% |
| 0-0 | 10.9% |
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
| 2025 | 167 | 2.07 | 45.5% | 33.5% | 21.0% | 34.1% | 39.5% |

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

| # | Equipo | PJ | G | E | P | GF | GC | DG | Pts | PPG | Elo |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Millonarios | 171 | 84 | 46 | 41 | 220 | 144 | +76 | 298 | 1.74 | 1637.6 |
| 2 | Atlético Nacional | 164 | 76 | 51 | 37 | 239 | 152 | +87 | 279 | 1.70 | 1628.5 |
| 3 | Deportes Tolima | 162 | 77 | 44 | 41 | 218 | 154 | +64 | 275 | 1.70 | 1600.7 |
| 4 | Independiente Medellín | 160 | 70 | 52 | 38 | 210 | 158 | +52 | 262 | 1.64 | 1612.2 |
| 5 | Atlético Junior | 166 | 67 | 46 | 53 | 204 | 165 | +39 | 247 | 1.49 | 1579.7 |
| 6 | América de Cali | 160 | 65 | 47 | 48 | 204 | 153 | +51 | 242 | 1.51 | 1588.9 |
| 7 | Santa Fe | 154 | 64 | 43 | 47 | 193 | 170 | +23 | 235 | 1.53 | 1564.7 |
| 8 | Águilas Doradas | 153 | 56 | 51 | 46 | 176 | 165 | +11 | 219 | 1.43 | 1456.8 |
| 9 | Atlético Bucaramanga | 148 | 57 | 37 | 54 | 157 | 149 | +8 | 208 | 1.41 | 1524.4 |
| 10 | Deportivo Pasto | 153 | 54 | 42 | 57 | 151 | 156 | -5 | 204 | 1.33 | 1527.1 |
| 11 | Deportivo Pereira | 147 | 54 | 40 | 53 | 175 | 173 | +2 | 202 | 1.37 | 1532.0 |
| 12 | Once Caldas | 146 | 51 | 48 | 47 | 147 | 143 | +4 | 201 | 1.38 | 1551.5 |
| 13 | Internacional de Bogotá | 130 | 40 | 54 | 36 | 140 | 142 | -2 | 174 | 1.34 | 1487.5 |
| 14 | Alianza Valledupar | 141 | 44 | 38 | 59 | 144 | 176 | -32 | 170 | 1.21 | 1465.6 |
| 15 | Deportivo Cali | 141 | 33 | 49 | 59 | 138 | 188 | -50 | 148 | 1.05 | 1479.4 |

La tabla suma Apertura, Finalización, cuadrangulares y finales; **no es una tabla oficial** de un torneo.

### Marcadores más frecuentes

| Marcador | Veces |
|---|---|
| 1-0 | 228 |
| 1-1 | 221 |
| 0-0 | 164 |
| 2-1 | 157 |
| 0-1 | 135 |
| 2-0 | 128 |
| 1-2 | 77 |
| 3-1 | 59 |
| 3-0 | 58 |
| 2-2 | 58 |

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

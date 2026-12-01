"""Calendario futuro y snapshot de Colombia.

Fuentes:
- openfootball 2026-27 (CC BY-SA) para Inglaterra, España, Italia y otras ligas.
- ESPN (endpoint público) solo para la Primera A colombiana, que openfootball no cubre.

El módulo no inventa: si un equipo no se puede mapear al modelo, la fila queda
con `resolved: false` y la web no publica probabilidad para ese partido.
"""

from __future__ import annotations

import json
import urllib.error
import urllib.request
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

from . import ingest
from .leagues import LEAGUES

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "openfootball_data" / "football.json"
ESPN_SCOREBOARD = "https://site.web.api.espn.com/apis/site/v2/sports/soccer/{slug}/scoreboard?dates={day}"
ESPN_STANDINGS = "https://site.web.api.espn.com/apis/v2/sports/soccer/{slug}/standings?season={season}"
PRIORITY = ("en.1", "co.1", "it.1", "es.1")
ESPN_SLUGS = {"co.1": "col.1"}

MANUAL_ALIASES = {
    "co.1": {
        "independiente santa fe": "Santa Fe",
        "santa fe": "Santa Fe",
        "atletico nacional": "Atlético Nacional",
        "independiente medellin": "Independiente Medellín",
        "america de cali": "América de Cali",
        "atletico bucaramanga": "Atlético Bucaramanga",
        "deportivo cali": "Deportivo Cali",
        "millonarios": "Millonarios",
        "once caldas": "Once Caldas",
        "aguilas doradas": "Águilas Doradas",
    },
}


def _today() -> date:
    return datetime.now(timezone.utc).date()


def _resolver(code: str, teams: list[str]):
    index = {ingest.normalize_team(name): name for name in teams}
    for variant, key in ingest.LEAGUE_ALIASES.get(code, {}).items():
        if key in index:
            index.setdefault(variant, index[key])
    for variant, display in MANUAL_ALIASES.get(code, {}).items():
        if display in teams:
            index[ingest.normalize_team(variant)] = display
    def resolve(name: str) -> str | None:
        if not name:
            return None
        return index.get(ingest.normalize_team(name))
    return resolve


def _get_json(url: str):
    request = urllib.request.Request(url, headers={"User-Agent": "ProfessorPigskin/1.0 (fixtures)"})
    with urllib.request.urlopen(request, timeout=12) as response:
        return json.loads(response.read().decode("utf-8"))


def _openfootball(raw_root: Path, code: str, resolve, today: date, days: int) -> list[dict]:
    end = today + timedelta(days=days)
    season_dirs = sorted(
        (path for path in raw_root.glob("20*-*") if path.is_dir()),
        reverse=True,
    )[:2]
    rows = []
    for folder in season_dirs:
        path = folder / f"{code}.json"
        if not path.exists():
            continue
        try:
            payload = json.loads(path.read_text(encoding="utf-8-sig"))
        except (OSError, json.JSONDecodeError):
            continue
        for match in payload.get("matches", []):
            if match.get("score"):
                continue
            try:
                day = date.fromisoformat(match["date"])
            except (KeyError, ValueError):
                continue
            if not (today <= day <= end):
                continue
            home_raw, away_raw = match.get("team1"), match.get("team2")
            home, away = resolve(home_raw), resolve(away_raw)
            rows.append(
                {
                    "date": day.isoformat(),
                    "time": match.get("time"),
                    "home": home or home_raw,
                    "away": away or away_raw,
                    "resolved": bool(home and away),
                    "round": match.get("round"),
                    "source": "openfootball",
                }
            )
        if rows:
            break
    rows.sort(key=lambda row: (row["date"], row["time"] or ""))
    return rows[:24]


def _espn_fixtures(code: str, resolve, today: date, days: int) -> list[dict]:
    slug = ESPN_SLUGS.get(code, code)
    rows = []
    for offset in range(days + 1):
        day = today + timedelta(days=offset)
        try:
            payload = _get_json(ESPN_SCOREBOARD.format(slug=slug, day=day.strftime("%Y%m%d")))
        except (urllib.error.URLError, TimeoutError, json.JSONDecodeError, OSError):
            continue
        for event in payload.get("events", []):
            competition = (event.get("competitions") or [{}])[0]
            status = (competition.get("status") or {}).get("type") or {}
            if status.get("state") != "pre":
                continue
            home = away = None
            for competitor in competition.get("competitors") or []:
                name = (competitor.get("team") or {}).get("displayName")
                if competitor.get("homeAway") == "home":
                    home = name
                elif competitor.get("homeAway") == "away":
                    away = name
            if not home or not away:
                continue
            home_model, away_model = resolve(home), resolve(away)
            start = event.get("date")
            rows.append(
                {
                    "date": start[:10] if start else day.isoformat(),
                    "time": start[11:16] if start and len(start) >= 16 else None,
                    "home": home_model or home,
                    "away": away_model or away,
                    "resolved": bool(home_model and away_model),
                    "round": _es_label((competition.get("group") or {}).get("name")),
                    "venue": (competition.get("venue") or {}).get("fullName"),
                    "source": "ESPN",
                }
            )
    rows.sort(key=lambda row: (row["date"], row["time"] or ""))
    return rows[:24]


def _es_label(value: str | None) -> str | None:
    if not value:
        return value
    text = str(value)
    for english, spanish in (
        ("Playoffs - ", ""),
        ("Semifinals", "Semifinales"),
        ("Quarterfinals", "Cuartos de final"),
        ("Finals", "Final"),
        ("Group A", "Grupo A"),
        ("Group B", "Grupo B"),
        ("- Group", "· Grupo"),
    ):
        text = text.replace(english, spanish)
    return text.strip(" -·")


def _espn_colombia(teams: list[str], today: date, days: int) -> dict:
    resolve = _resolver("co.1", teams)
    season = today.year
    payload = _get_json(ESPN_STANDINGS.format(slug="col.1", season=season))
    groups = []
    for child in payload.get("children", []):
        standings = child.get("standings") or {}
        entries = standings.get("entries") or []
        if not entries:
            continue
        table = []
        for entry in entries:
            team = (entry.get("team") or {}).get("displayName")
            stats = {stat.get("name"): stat.get("value") for stat in entry.get("stats", [])}
            model = resolve(team)
            table.append(
                {
                    "team": model or team,
                    "espn_team": team,
                    "resolved": bool(model),
                    "played": int(stats.get("gamesPlayed") or 0),
                    "wins": int(stats.get("wins") or 0),
                    "draws": int(stats.get("ties") or 0),
                    "losses": int(stats.get("losses") or 0),
                    "goals_for": int(stats.get("pointsFor") or 0),
                    "goals_against": int(stats.get("pointsAgainst") or 0),
                    "goal_diff": int(stats.get("pointDifferential") or 0),
                    "points": int(stats.get("points") or 0),
                    "rank": int(stats.get("rank") or 0),
                }
            )
        table.sort(key=lambda row: row["rank"])
        groups.append({"name": _es_label(child.get("name")), "standings": table})
    phase = None
    try:
        board = _get_json(ESPN_SCOREBOARD.format(slug="col.1", day=today.strftime("%Y%m%d")))
        phase = _es_label((((board.get("leagues") or [{}])[0].get("season") or {}).get("type") or {}).get("name"))
    except (urllib.error.URLError, TimeoutError, json.JSONDecodeError, OSError):
        pass
    fixtures = _espn_fixtures("co.1", resolve, today, days)
    scorers = {}
    try:
        for offset in range(days + 1):
            day = today + timedelta(days=offset)
            board = _get_json(ESPN_SCOREBOARD.format(slug="col.1", day=day.strftime("%Y%m%d")))
            for event in board.get("events", []):
                competition = (event.get("competitions") or [{}])[0]
                for competitor in competition.get("competitors") or []:
                    for group in competitor.get("leaders") or []:
                        if group.get("name") not in {"goals", "goalsLeaders"}:
                            continue
                        for leader in group.get("leaders") or []:
                            athlete = leader.get("athlete") or {}
                            name = athlete.get("displayName")
                            if not name:
                                continue
                            scorers[name] = {
                                "player": name,
                                "team": resolve((competitor.get("team") or {}).get("displayName")) or (competitor.get("team") or {}).get("displayName"),
                                "goals": int(leader.get("value") or 0),
                                "position": (athlete.get("position") or {}).get("abbreviation"),
                            }
    except (urllib.error.URLError, TimeoutError, json.JSONDecodeError, OSError):
        pass
    return {
        "generated_at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "season": season,
        "phase": phase,
        "source": "ESPN",
        "format": "Apertura y Finalización, cuadrangulares y final",
        "groups": groups,
        "fixtures": fixtures,
        "top_scorers": sorted(scorers.values(), key=lambda row: row["goals"], reverse=True)[:12],
    }


def build_artifacts(out_dir: Path, teams_by_league: dict[str, list[str]], days: int = 14, raw_root: Path | None = None) -> dict:
    today = _today()
    raw_root = Path(raw_root) if raw_root else RAW
    leagues = {}
    for code in PRIORITY:
        teams = teams_by_league.get(code, [])
        if not teams:
            continue
        resolve = _resolver(code, teams)
        if code == "co.1":
            rows = _espn_fixtures(code, resolve, today, days)
        else:
            rows = _openfootball(raw_root, code, resolve, today, days)
        country, name, _ = LEAGUES[code]
        leagues[code] = {
            "country": country,
            "name": name,
            "fixtures": rows,
        }
    payload = {
        "generated_at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "days": days,
        "source": "openfootball (CC BY-SA) y ESPN",
        "leagues": leagues,
    }
    out_dir.mkdir(parents=True, exist_ok=True)
    (out_dir / "fixtures.json").write_text(
        json.dumps(payload, ensure_ascii=False, separators=(",", ":")), encoding="utf-8"
    )
    if teams_by_league.get("co.1"):
        colombia = _espn_colombia(teams_by_league["co.1"], today, days)
        (out_dir / "colombia.json").write_text(
            json.dumps(colombia, ensure_ascii=False, separators=(",", ":")), encoding="utf-8"
        )
    return {"leagues": len(leagues)}

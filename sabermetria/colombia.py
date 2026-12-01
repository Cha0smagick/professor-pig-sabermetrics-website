"""Historia, equipos y jugadores activos de Colombia (Wikipedia, CC BY-SA)."""

from __future__ import annotations

import json
import re
import unicodedata
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BASE = ROOT / "data" / "colombia"

TEAM_ALIASES = {
    "fortaleza": "Fortaleza CEIF",
    "fortaleza fc": "Fortaleza CEIF",
    "fortaleza ceif": "Fortaleza CEIF",
    "junior": "Atlético Junior",
    "atletico junior": "Atlético Junior",
    "llaneros": "Llaneros",
    "llaneros fc": "Llaneros",
    "envigado f c": "Envigado",
    "envigado fc": "Envigado",
    "envigado": "Envigado",
}


def normalize(value: str) -> str:
    text = "".join(
        char for char in unicodedata.normalize("NFD", str(value or ""))
        if unicodedata.category(char) != "Mn"
    ).lower()
    return re.sub(r"[^a-z0-9 ]", " ", text).strip()


def team_name(value: str) -> str:
    return TEAM_ALIASES.get(normalize(value), value)


def build_history(out_dir: Path) -> dict:
    current_path = BASE / "seasons.json"
    history_path = BASE / "seasons_history.json"
    teams_path = BASE / "teams.json"
    teams_history_path = BASE / "teams_history.json"
    players_path = BASE / "players_active.json"
    if not current_path.exists():
        return {"available": False}
    seasons = json.loads(current_path.read_text(encoding="utf-8"))
    if history_path.exists():
        history = json.loads(history_path.read_text(encoding="utf-8"))
        for key, season in history.items():
            seasons.setdefault(key, season)
    teams = {}
    for path in (teams_history_path, teams_path):
        if path.exists():
            teams.update(json.loads(path.read_text(encoding="utf-8")))

    cleaned = {}
    for key, season in seasons.items():
        finals = season.get("finals") or {}
        aggregate = finals.get("aggregate") or {}
        infobox = season.get("infobox") or {}
        winner = finals.get("winner") or infobox.get("champion")
        runner = next((team for team in aggregate if team != winner), None) if winner else None
        final_score = None
        if len(aggregate) == 2:
            if winner and winner in aggregate and runner and runner in aggregate:
                final_score = f"{aggregate[winner]}-{aggregate[runner]}"
            else:
                a, b = list(aggregate)
                final_score = f"{aggregate[a]}-{aggregate[b]}"
        cleaned[key] = {
            "name": season.get("name"),
            "year": season.get("year"),
            "champion": winner,
            "runner_up": runner,
            "final_score": final_score,
            "tied": bool(finals.get("tied")),
            "final_legs": finals.get("legs") or [],
            "standings": season.get("standings") or [],
            "top_scorers": season.get("top_scorers") or [],
            "top_assists": season.get("top_assists") or [],
            "match_count": len(season.get("matches") or []),
        }

    players = []
    if players_path.exists():
        squads = json.loads(players_path.read_text(encoding="utf-8")).get("teams", {})
        # Goles de la Finalización 2026: la plantilla activa es 2026-II.
        goals = {}
        for row in (seasons.get("2026-F", {}).get("top_scorers") or []):
            name = normalize(row.get("player"))
            goals[name] = {
                "goals": int(row.get("goles") or 0),
                "played": int(row.get("played") or 0),
                "competition": "2026-F",
            }
        apertura = {}
        for row in (seasons.get("2026-A", {}).get("top_scorers") or []):
            apertura[normalize(row.get("player"))] = int(row.get("goles") or 0)
        assists = {}
        assists_available = bool(seasons.get("2026-F", {}).get("top_assists"))
        for row in (seasons.get("2026-F", {}).get("top_assists") or []):
            assists[normalize(row.get("player"))] = int(row.get("asistencias") or 0)
        team_goals = {}
        for row in (seasons.get("2026-F", {}).get("standings") or []):
            team_goals[team_name(row.get("team"))] = row.get("goals_for") or 0
        for team, squad in squads.items():
            display_team = team_name(team)
            for player in squad:
                name = normalize(player.get("name"))
                stats = goals.get(name)
                goals_for = int(stats["goals"]) if stats else 0
                played = int(stats["played"]) if stats and stats.get("played") else None
                assists_for = int(assists.get(name, 0)) if assists_available else None
                players.append(
                    {
                        "name": player.get("name"),
                        "team": display_team,
                        "position": player.get("position"),
                        "age": player.get("age"),
                        "goals_2026": goals_for,
                        "goals_apertura": apertura.get(name, 0),
                        "assists_2026": assists_for,
                        "apps_2026": played,
                        "goals_per_match": round(goals_for / played, 2) if played else None,
                        "assists_per_match": round(assists_for / played, 2) if played and assists_for else None,
                        "contributions_per_match": round((goals_for + (assists_for or 0)) / played, 2) if played and assists_for is not None else None,
                        "team_goals_2026": team_goals.get(display_team),
                        "goal_share": round(goals_for / team_goals[display_team], 3)
                        if team_goals.get(display_team) and goals_for
                        else None,
                        "competition": "2026-F" if stats else None,
                        "active": True,
                    }
                )
        players.sort(key=lambda row: (-row["goals_2026"], row["name"] or ""))

    payload = {
        "generated_at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "source": "Wikipedia (CC BY-SA)",
        "seasons": cleaned,
        "teams": teams,
        "players": players,
        "active_players": len(players),
    }
    out_dir.mkdir(parents=True, exist_ok=True)
    (out_dir / "colombia_history.json").write_text(
        json.dumps(payload, ensure_ascii=False, separators=(",", ":")), encoding="utf-8"
    )
    return {"available": True, "seasons": len(cleaned), "teams": len(teams), "players": len(players)}

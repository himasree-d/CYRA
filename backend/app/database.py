from __future__ import annotations

import json
import sqlite3
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

DB_PATH = Path(__file__).resolve().parents[1] / "cyra_sessions.db"


def _connect() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db() -> None:
    with _connect() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS sessions (
                id TEXT PRIMARY KEY,
                created_at TEXT NOT NULL,
                completed_at TEXT,
                pre_valence REAL NOT NULL,
                pre_arousal REAL NOT NULL,
                goal TEXT NOT NULL,
                rho REAL NOT NULL,
                scenario TEXT NOT NULL,
                decision TEXT NOT NULL,
                margin_mean REAL NOT NULL,
                threshold_lambda REAL NOT NULL,
                candidates_json TEXT NOT NULL,
                selected_track_id TEXT,
                selected_track_title TEXT,
                selected_track_artist TEXT,
                played_track_id TEXT,
                played_track_title TEXT,
                played_track_artist TEXT,
                post_valence REAL,
                post_arousal REAL,
                fit_rating INTEGER,
                reflection_note TEXT
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS music_library (
                id TEXT PRIMARY KEY,
                video_id TEXT UNIQUE,
                source_type TEXT NOT NULL DEFAULT 'youtube',
                title TEXT NOT NULL,
                artist TEXT NOT NULL,
                youtube_url TEXT NOT NULL,
                canonical_url TEXT,
                duration_sec_full INTEGER,
                clip_start_sec REAL NOT NULL,
                clip_end_sec REAL NOT NULL,
                clip_duration_sec REAL NOT NULL,
                clip_window_label TEXT NOT NULL,
                extraction_mode TEXT DEFAULT 'centre_crop',
                predicted_valence REAL NOT NULL,
                predicted_arousal REAL NOT NULL,
                prediction_source TEXT NOT NULL DEFAULT 'mert_ridge_predicted',
                device TEXT,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            )
            """
        )
        conn.commit()


def create_session(payload: dict[str, Any]) -> dict[str, Any]:
    session_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    sel = payload.get("selected_track")
    with _connect() as conn:
        conn.execute(
            """
            INSERT INTO sessions (
                id, created_at, pre_valence, pre_arousal, goal, rho, scenario,
                decision, margin_mean, threshold_lambda, candidates_json,
                selected_track_id, selected_track_title, selected_track_artist,
                played_track_id, played_track_title, played_track_artist
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                session_id,
                now,
                float(payload["input_state"]["pre_valence"]),
                float(payload["input_state"]["pre_arousal"]),
                str(payload["input_state"]["goal"]),
                float(payload["input_state"]["rho"]),
                str(payload["input_state"]["scenario"]),
                str(payload["decision"]),
                float(payload["selection_math"]["margin_mean"]),
                float(payload["selection_math"]["threshold_lambda"]),
                json.dumps(payload["candidates"]),
                sel["id"] if sel else None,
                sel["title"] if sel else None,
                sel["artist"] if sel else None,
                sel["id"] if sel else None,
                sel["title"] if sel else None,
                sel["artist"] if sel else None,
            ),
        )
        conn.commit()
    return get_session(session_id)  # type: ignore[return-value]


def update_played_track(session_id: str, track_id: str, title: str, artist: str) -> dict[str, Any] | None:
    with _connect() as conn:
        conn.execute(
            """
            UPDATE sessions
            SET played_track_id = ?, played_track_title = ?, played_track_artist = ?
            WHERE id = ?
            """,
            (track_id, title, artist, session_id),
        )
        conn.commit()
    return get_session(session_id)


def submit_reflection(
    session_id: str,
    post_valence: float,
    post_arousal: float,
    fit_rating: int,
    reflection_note: str,
    played_track_id: str | None = None,
    played_track_title: str | None = None,
    played_track_artist: str | None = None,
) -> dict[str, Any] | None:
    now = datetime.now(timezone.utc).isoformat()
    with _connect() as conn:
        if played_track_id is not None:
            conn.execute(
                """
                UPDATE sessions
                SET post_valence = ?, post_arousal = ?, fit_rating = ?, reflection_note = ?,
                    completed_at = ?, played_track_id = ?, played_track_title = ?, played_track_artist = ?
                WHERE id = ?
                """,
                (
                    post_valence,
                    post_arousal,
                    fit_rating,
                    reflection_note,
                    now,
                    played_track_id,
                    played_track_title,
                    played_track_artist,
                    session_id,
                ),
            )
        else:
            conn.execute(
                """
                UPDATE sessions
                SET post_valence = ?, post_arousal = ?, fit_rating = ?, reflection_note = ?, completed_at = ?
                WHERE id = ?
                """,
                (post_valence, post_arousal, fit_rating, reflection_note, now, session_id),
            )
        conn.commit()
    return get_session(session_id)


def _row_to_dict(row: sqlite3.Row) -> dict[str, Any]:
    d = dict(row)
    d["candidates"] = json.loads(d.pop("candidates_json"))
    if d["post_valence"] is not None and d["post_arousal"] is not None:
        d["delta_valence"] = round(d["post_valence"] - d["pre_valence"], 3)
        d["delta_arousal"] = round(d["post_arousal"] - d["pre_arousal"], 3)
    else:
        d["delta_valence"] = None
        d["delta_arousal"] = None
    return d


def get_session(session_id: str) -> dict[str, Any] | None:
    with _connect() as conn:
        row = conn.execute("SELECT * FROM sessions WHERE id = ?", (session_id,)).fetchone()
    return _row_to_dict(row) if row else None


def list_sessions() -> list[dict[str, Any]]:
    with _connect() as conn:
        rows = conn.execute("SELECT * FROM sessions ORDER BY created_at DESC").fetchall()
    return [_row_to_dict(r) for r in rows]


def delete_session(session_id: str) -> bool:
    with _connect() as conn:
        cur = conn.execute("DELETE FROM sessions WHERE id = ?", (session_id,))
        conn.commit()
        return cur.rowcount > 0


def get_journal_summary() -> dict[str, Any]:
    sessions = list_sessions()
    completed = [s for s in sessions if s["completed_at"] is not None]
    adapted = [s for s in sessions if s["decision"] == "adapt"]
    abstained = [s for s in sessions if s["decision"] == "abstain"]

    mean_dv = (
        round(sum(s["delta_valence"] for s in completed if s["delta_valence"] is not None) / len(completed), 3)
        if completed
        else None
    )
    mean_da = (
        round(sum(s["delta_arousal"] for s in completed if s["delta_arousal"] is not None) / len(completed), 3)
        if completed
        else None
    )
    mean_fit = (
        round(sum(s["fit_rating"] for s in completed if s["fit_rating"] is not None) / len(completed), 2)
        if completed
        else None
    )

    # Personal k-shot residual offset note (mirrors Task 2 shrinkage formula: sum(residuals)/(k + 5))
    # Computed honestly from user's completed post-listening ratings vs track valence/arousal scores
    residuals_v = []
    residuals_a = []
    for s in completed:
        if s["played_track_id"]:
            c = next((x for x in s["candidates"] if x["id"] == s["played_track_id"]), None)
            if c and s["post_valence"] is not None and s["post_arousal"] is not None:
                tv = c.get("predicted_valence", c.get("demo_valence"))
                ta = c.get("predicted_arousal", c.get("demo_arousal"))
                if tv is not None and ta is not None:
                    residuals_v.append(s["post_valence"] - float(tv))
                    residuals_a.append(s["post_arousal"] - float(ta))

    k_n = len(residuals_a)
    shrink = 5.0
    offset_v = round(sum(residuals_v) / (k_n + shrink), 3) if k_n > 0 else 0.0
    offset_a = round(sum(residuals_a) / (k_n + shrink), 3) if k_n > 0 else 0.0

    return {
        "total_sessions": len(sessions),
        "completed_sessions": len(completed),
        "adapt_count": len(adapted),
        "abstain_count": len(abstained),
        "mean_delta_valence": mean_dv,
        "mean_delta_arousal": mean_da,
        "mean_fit_rating": mean_fit,
        "personal_calibration": {
            "k_completed_with_track": k_n,
            "shrinkage_constant": shrink,
            "valence_offset": offset_v,
            "arousal_offset": offset_a,
            "research_caveat": (
                "Per Task 2 & Task 3B, k-shot shrinkage calibration adjusts baseline rating level "
                "but did not improve within-listener 6-song ranking over audio-only selection."
            ),
        },
        "sessions": sessions,
    }


def _library_row_to_dict(row: sqlite3.Row) -> dict[str, Any]:
    d = dict(row)
    # Expose valence/arousal aliases alongside predicted_valence/predicted_arousal for seamless reuse
    d["valence"] = d["predicted_valence"]
    d["arousal"] = d["predicted_arousal"]
    d["score_source"] = d["prediction_source"]
    return d


def get_library_song(song_id: str) -> dict[str, Any] | None:
    with _connect() as conn:
        row = conn.execute("SELECT * FROM music_library WHERE id = ?", (song_id,)).fetchone()
    return _library_row_to_dict(row) if row else None


def get_library_song_by_video_id(video_id: str) -> dict[str, Any] | None:
    if not video_id:
        return None
    with _connect() as conn:
        row = conn.execute("SELECT * FROM music_library WHERE video_id = ?", (video_id,)).fetchone()
    return _library_row_to_dict(row) if row else None


def list_library_songs(query: str | None = None) -> list[dict[str, Any]]:
    with _connect() as conn:
        if query and query.strip():
            like = f"%{query.strip().lower()}%"
            rows = conn.execute(
                """
                SELECT * FROM music_library
                WHERE lower(title) LIKE ? OR lower(artist) LIKE ? OR lower(COALESCE(video_id, '')) LIKE ?
                ORDER BY created_at DESC
                """,
                (like, like, like),
            ).fetchall()
        else:
            rows = conn.execute("SELECT * FROM music_library ORDER BY created_at DESC").fetchall()
    return [_library_row_to_dict(r) for r in rows]


def save_library_song(payload: dict[str, Any], overwrite: bool = False) -> dict[str, Any]:
    video_id = (payload.get("video_id") or "").strip() or None
    song_id = (payload.get("id") or "").strip() or (
        f"yt-{video_id}" if video_id else f"lib-{uuid.uuid4().hex[:8]}"
    )

    existing = get_library_song_by_video_id(video_id) if video_id else get_library_song(song_id)
    if existing is None and song_id:
        existing = get_library_song(song_id)

    if existing is not None and not overwrite:
        return {
            "saved": False,
            "already_exists": True,
            "updated": False,
            "song": existing,
            "message": f"'{existing['title']}' is already saved in your Music Library.",
        }

    now = datetime.now(timezone.utc).isoformat()
    clip_start = float(payload.get("clip_start_sec") or 0.0)
    clip_end = float(payload.get("clip_end_sec") or (clip_start + float(payload.get("clip_duration_sec") or 30.0)))
    clip_dur = float(payload.get("clip_duration_sec") or max(0.0, clip_end - clip_start))
    val = float(payload.get("predicted_valence", payload.get("valence", 0.5)))
    aro = float(payload.get("predicted_arousal", payload.get("arousal", 0.5)))

    if existing is not None and overwrite:
        with _connect() as conn:
            conn.execute(
                """
                UPDATE music_library
                SET title = ?, artist = ?, youtube_url = ?, canonical_url = ?,
                    duration_sec_full = ?, clip_start_sec = ?, clip_end_sec = ?,
                    clip_duration_sec = ?, clip_window_label = ?, extraction_mode = ?,
                    predicted_valence = ?, predicted_arousal = ?, prediction_source = ?,
                    device = ?, updated_at = ?
                WHERE id = ?
                """,
                (
                    str(payload.get("title") or existing["title"]),
                    str(payload.get("artist") or existing["artist"]),
                    str(payload.get("youtube_url") or existing["youtube_url"]),
                    payload.get("canonical_url") or existing.get("canonical_url"),
                    payload.get("duration_sec_full") if payload.get("duration_sec_full") is not None else existing.get("duration_sec_full"),
                    clip_start,
                    clip_end,
                    clip_dur,
                    str(payload.get("clip_window_label") or existing["clip_window_label"]),
                    str(payload.get("extraction_mode") or existing.get("extraction_mode") or "centre_crop"),
                    val,
                    aro,
                    str(payload.get("score_source") or payload.get("prediction_source") or "mert_ridge_predicted"),
                    payload.get("device") or existing.get("device"),
                    now,
                    existing["id"],
                ),
            )
            conn.commit()
        updated = get_library_song(existing["id"])
        return {
            "saved": True,
            "already_exists": True,
            "updated": True,
            "song": updated,
            "message": f"Updated '{updated['title']}' in your Music Library.",
        }

    with _connect() as conn:
        conn.execute(
            """
            INSERT INTO music_library (
                id, video_id, source_type, title, artist, youtube_url, canonical_url,
                duration_sec_full, clip_start_sec, clip_end_sec, clip_duration_sec,
                clip_window_label, extraction_mode, predicted_valence, predicted_arousal,
                prediction_source, device, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                song_id,
                video_id,
                str(payload.get("source_type") or "youtube"),
                str(payload.get("title") or "Untitled Song"),
                str(payload.get("artist") or "YouTube"),
                str(payload.get("youtube_url") or ""),
                payload.get("canonical_url"),
                payload.get("duration_sec_full"),
                clip_start,
                clip_end,
                clip_dur,
                str(payload.get("clip_window_label") or "00:00–00:30"),
                str(payload.get("extraction_mode") or "centre_crop"),
                val,
                aro,
                str(payload.get("score_source") or payload.get("prediction_source") or "mert_ridge_predicted"),
                payload.get("device"),
                now,
                now,
            ),
        )
        conn.commit()
    created = get_library_song(song_id)
    return {
        "saved": True,
        "already_exists": False,
        "updated": False,
        "song": created,
        "message": f"Saved '{created['title']}' to your Music Library.",
    }


def delete_library_song(song_id: str) -> bool:
    with _connect() as conn:
        cur = conn.execute("DELETE FROM music_library WHERE id = ?", (song_id,))
        conn.commit()
        return cur.rowcount > 0


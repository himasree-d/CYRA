from __future__ import annotations

import os
import tempfile
import threading
import uuid
from pathlib import Path
from typing import Any

from fastapi import Body, FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from .adaptation_engine import GOAL_SPEC, GoalType, ScenarioType, evaluate_selection
from .database import (
    create_session,
    delete_library_song,
    delete_session,
    get_journal_summary,
    get_library_song_by_video_id,
    get_session,
    init_db,
    list_library_songs,
    save_library_song,
    submit_reflection,
    update_played_track,
)
from .demo_catalogue import get_demo_catalogue
from .evaluation_service import build_computational_evaluation
from .research_loader import ARCHIVE_DIR, load_all_research
from .youtube_extractor import extract_youtube_clip_and_predict, validate_youtube_url

try:
    from .audio_predictor import config as PREDICTOR_CONFIG, predict_audio

    PREDICTOR_IMPORT_ERROR: str | None = None
except Exception as exc:  # pragma: no cover - surfaced cleanly via HTTP 503 if wrong venv
    PREDICTOR_CONFIG = {}
    predict_audio = None  # type: ignore[assignment]
    PREDICTOR_IMPORT_ERROR = str(exc)

_PREDICT_LOCK = threading.Lock()
ALLOWED_AUDIO_EXTENSIONS = {".wav", ".mp3", ".flac", ".ogg", ".m4a", ".aac"}

app = FastAPI(
    title="CYRA Research & Reflective Music API",
    version="1.0.0",
    description="Backend API for CYRA: self-reported emotional check-in, selective music adaptation, reflection persistence, and archived research evidence.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173", "http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

if ARCHIVE_DIR.exists():
    app.mount("/research-assets", StaticFiles(directory=str(ARCHIVE_DIR)), name="research-assets")


@app.on_event("startup")
def startup() -> None:
    init_db()


class UploadedCandidateInput(BaseModel):
    id: str | None = None
    library_song_id: str | None = None
    source_type: str | None = None
    youtube_url: str | None = None
    video_id: str | None = None
    duration_sec_full: int | None = None
    clip_start_sec: float | None = None
    clip_end_sec: float | None = None
    clip_duration_sec: float | None = None
    clip_window_label: str | None = None
    extraction_mode: str | None = None
    title: str | None = None
    artist: str | None = None
    filename: str | None = None
    valence: float = Field(..., ge=0.0, le=1.0)
    arousal: float = Field(..., ge=0.0, le=1.0)
    device: str | None = None


class YouTubeAnalyzeRequest(BaseModel):
    url: str = Field(..., min_length=1, max_length=1000)
    start_sec: float | None = Field(None, ge=0.0, le=3600.0)
    duration_sec: float = Field(30.0, ge=5.0, le=60.0)
    force_reanalyze: bool = False


class YouTubeBatchAnalyzeRequest(BaseModel):
    links: list[YouTubeAnalyzeRequest] = Field(..., min_length=1)


class SaveLibrarySongRequest(BaseModel):
    id: str | None = None
    video_id: str | None = None
    source_type: str = "youtube"
    title: str = Field(..., min_length=1, max_length=300)
    artist: str = Field("YouTube", max_length=200)
    youtube_url: str = Field(..., min_length=1, max_length=1000)
    canonical_url: str | None = None
    duration_sec_full: int | None = None
    clip_start_sec: float = Field(0.0, ge=0.0)
    clip_end_sec: float = Field(30.0, ge=0.0)
    clip_duration_sec: float = Field(30.0, ge=0.0)
    clip_window_label: str = "00:00–00:30"
    extraction_mode: str = "centre_crop"
    valence: float = Field(..., ge=0.0, le=1.0)
    arousal: float = Field(..., ge=0.0, le=1.0)
    score_source: str = "mert_ridge_predicted"
    device: str | None = None
    overwrite: bool = False


class RedrawRequest(BaseModel):
    uploaded_candidates: list[UploadedCandidateInput] | None = None
    seed: int | None = None


class SessionStartRequest(BaseModel):
    pre_valence: float = Field(..., ge=0.0, le=1.0)
    pre_arousal: float = Field(..., ge=0.0, le=1.0)
    goal: GoalType
    rho: float = Field(0.75, ge=0.5, le=0.9)
    scenario: ScenarioType = "random"
    seed: int | None = None
    uploaded_candidates: list[UploadedCandidateInput] = Field(default_factory=list)


class TrackOverrideRequest(BaseModel):
    track_id: str


class ReflectionRequest(BaseModel):
    post_valence: float = Field(..., ge=0.0, le=1.0)
    post_arousal: float = Field(..., ge=0.0, le=1.0)
    fit_rating: int = Field(..., ge=1, le=5)
    reflection_note: str = Field("", max_length=1000)
    played_track_id: str | None = None


@app.get("/api/health")
def health() -> dict[str, Any]:
    return {
        "status": "ok",
        "service": "cyra-backend",
        "audio_predictor_ready": predict_audio is not None,
        "predictor_error": PREDICTOR_IMPORT_ERROR,
    }


@app.post("/api/audio/analyze")
async def analyze_audio(
    file: UploadFile = File(...),
    title: str | None = Form(None),
    artist: str | None = Form(None),
) -> dict[str, Any]:
    if predict_audio is None:
        raise HTTPException(
            status_code=503,
            detail=f"Audio predictor is unavailable in this Python environment: {PREDICTOR_IMPORT_ERROR}",
        )

    filename = Path(file.filename or "uploaded_audio.wav").name
    suffix = Path(filename).suffix.lower() or ".wav"
    if suffix not in ALLOWED_AUDIO_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported audio format '{suffix}'. Supported: {', '.join(sorted(ALLOWED_AUDIO_EXTENSIONS))}",
        )

    contents = await file.read()
    if not contents:
        raise HTTPException(status_code=400, detail="Uploaded audio file is empty.")

    tmp_path: str | None = None
    try:
        with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
            tmp.write(contents)
            tmp_path = tmp.name

        with _PREDICT_LOCK:
            pred = predict_audio(tmp_path)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Audio analysis failed: {exc}") from exc
    finally:
        if tmp_path and os.path.exists(tmp_path):
            os.remove(tmp_path)

    clean_title = (title or "").strip() or Path(filename).stem
    clean_artist = (artist or "").strip() or "Uploaded Audio"
    return {
        "id": f"upload-{uuid.uuid4().hex[:8]}",
        "source_type": "upload",
        "filename": filename,
        "title": clean_title,
        "artist": clean_artist,
        "valence": round(float(pred["valence"]), 4),
        "arousal": round(float(pred["arousal"]), 4),
        "device": str(pred["device"]),
        "score_source": "mert_ridge_predicted",
        "model_config": PREDICTOR_CONFIG,
    }


def _run_youtube_analysis(
    url: str,
    start_sec: float | None = None,
    duration_sec: float = 30.0,
    force_reanalyze: bool = False,
) -> dict[str, Any]:
    canonical_url, video_id = validate_youtube_url(url)
    existing = get_library_song_by_video_id(video_id)
    if existing is not None and not force_reanalyze and start_sec is None:
        return {
            **existing,
            "already_in_library": True,
            "reused_from_library": True,
            "notice": f"'{existing['title']}' is already saved in your Music Library — reusing saved prediction.",
            "status": "completed",
            "model_config": PREDICTOR_CONFIG,
        }

    if predict_audio is None:
        raise RuntimeError(
            f"Audio predictor is unavailable in this Python environment: {PREDICTOR_IMPORT_ERROR}"
        )
    result = extract_youtube_clip_and_predict(
        raw_url=url,
        predict_fn=predict_audio,
        predict_lock=_PREDICT_LOCK,
        start_sec=start_sec,
        duration_sec=duration_sec,
    )
    return {
        **result,
        "already_in_library": existing is not None,
        "reused_from_library": False,
        "notice": (
            f"Re-analyzed '{result['title']}'; existing library entry remains unchanged unless updated."
            if existing is not None
            else None
        ),
        "status": "completed",
        "model_config": PREDICTOR_CONFIG,
    }


@app.post("/api/youtube/analyze")
def analyze_youtube_link(req: YouTubeAnalyzeRequest) -> dict[str, Any]:
    try:
        return _run_youtube_analysis(
            req.url,
            start_sec=req.start_sec,
            duration_sec=req.duration_sec,
            force_reanalyze=req.force_reanalyze,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except RuntimeError as exc:
        if "audio predictor is unavailable" in str(exc).lower():
            raise HTTPException(status_code=503, detail=str(exc)) from exc
        raise HTTPException(status_code=502, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"YouTube audio analysis failed: {exc}") from exc


@app.post("/api/youtube/analyze-batch")
def analyze_youtube_batch(req: YouTubeBatchAnalyzeRequest) -> dict[str, Any]:
    results: list[dict[str, Any]] = []
    completed = 0
    failed = 0
    for item in req.links:
        try:
            analyzed = _run_youtube_analysis(
                item.url,
                start_sec=item.start_sec,
                duration_sec=item.duration_sec,
                force_reanalyze=item.force_reanalyze,
            )
            completed += 1
            results.append({"url": item.url, "status": "completed", "candidate": analyzed, "error": None})
        except Exception as exc:
            failed += 1
            results.append({"url": item.url, "status": "failed", "candidate": None, "error": str(exc)})

    return {
        "results": results,
        "summary": {"total": len(req.links), "completed": completed, "failed": failed},
    }


@app.get("/api/library")
def get_music_library(q: str | None = None) -> dict[str, Any]:
    songs = list_library_songs(query=q)
    return {"songs": songs, "count": len(songs)}


@app.post("/api/library")
def save_to_music_library(req: SaveLibrarySongRequest) -> dict[str, Any]:
    payload = req.model_dump()
    if not payload.get("video_id"):
        try:
            canonical, vid = validate_youtube_url(req.youtube_url)
            payload["video_id"] = vid
            payload["canonical_url"] = payload.get("canonical_url") or canonical
        except ValueError:
            pass
    return save_library_song(payload, overwrite=req.overwrite)


@app.delete("/api/library/{song_id}")
def remove_from_music_library(song_id: str) -> dict[str, Any]:
    ok = delete_library_song(song_id)
    if not ok:
        raise HTTPException(status_code=404, detail="Library song not found")
    return {"deleted": True, "id": song_id}


@app.get("/api/research")
def get_research() -> dict:
    return load_all_research()


@app.get("/api/evaluation")
def get_computational_evaluation() -> dict:
    return build_computational_evaluation()


@app.get("/api/catalogue")
def get_catalogue() -> dict:
    return {
        "mode": "demo_catalogue",
        "tracks": get_demo_catalogue(),
        "goals": GOAL_SPEC,
    }


@app.post("/api/sessions/evaluate")
def evaluate_only(req: SessionStartRequest) -> dict:
    return evaluate_selection(
        pre_valence=req.pre_valence,
        pre_arousal=req.pre_arousal,
        goal=req.goal,
        rho=req.rho,
        scenario=req.scenario,
        seed=req.seed,
        uploaded_candidates=[u.model_dump() for u in req.uploaded_candidates],
    )


@app.post("/api/sessions")
def start_session(req: SessionStartRequest) -> dict:
    evaluation = evaluate_selection(
        pre_valence=req.pre_valence,
        pre_arousal=req.pre_arousal,
        goal=req.goal,
        rho=req.rho,
        scenario=req.scenario,
        seed=req.seed,
        uploaded_candidates=[u.model_dump() for u in req.uploaded_candidates],
    )
    saved = create_session(evaluation)
    return {
        "session": saved,
        "evaluation": evaluation,
    }


@app.post("/api/sessions/{session_id}/redraw")
def redraw_session(
    session_id: str,
    scenario: ScenarioType = "random",
    seed: int | None = None,
    req: RedrawRequest | None = Body(default=None),
) -> dict:
    existing = get_session(session_id)
    if not existing:
        raise HTTPException(status_code=404, detail="Session not found")

    if req and req.uploaded_candidates is not None:
        preserved_uploads = [u.model_dump() for u in req.uploaded_candidates]
    else:
        preserved_uploads = [
            {
                "id": c.get("id"),
                "library_song_id": c.get("library_song_id"),
                "source_type": c.get("source_type"),
                "youtube_url": c.get("youtube_url"),
                "video_id": c.get("video_id"),
                "duration_sec_full": c.get("duration_sec_full"),
                "clip_start_sec": c.get("clip_start_sec"),
                "clip_end_sec": c.get("clip_end_sec"),
                "clip_duration_sec": c.get("clip_duration_sec"),
                "clip_window_label": c.get("clip_window_label"),
                "extraction_mode": c.get("extraction_mode"),
                "title": c.get("title"),
                "artist": c.get("artist"),
                "filename": c.get("album"),
                "valence": c.get("predicted_valence", c.get("demo_valence")),
                "arousal": c.get("predicted_arousal", c.get("demo_arousal")),
                "device": c.get("device"),
            }
            for c in existing["candidates"]
            if c.get("score_source") == "mert_ridge_predicted"
        ]

    effective_seed = req.seed if (req and req.seed is not None) else seed
    if effective_seed is None and len(preserved_uploads) > 6 and scenario == "random":
        # Allow redraw to sample a fresh 6-song subset from >6 analyzed candidates
        effective_seed = int(uuid.uuid4().int % 1_000_000)

    evaluation = evaluate_selection(
        pre_valence=existing["pre_valence"],
        pre_arousal=existing["pre_arousal"],
        goal=existing["goal"],
        rho=existing["rho"],
        scenario=scenario,
        seed=effective_seed,
        uploaded_candidates=preserved_uploads,
    )
    saved = create_session(evaluation)
    return {"session": saved, "evaluation": evaluation}


@app.patch("/api/sessions/{session_id}/track")
def choose_candidate_track(session_id: str, req: TrackOverrideRequest) -> dict:
    existing = get_session(session_id)
    if not existing:
        raise HTTPException(status_code=404, detail="Session not found")
    match = next((c for c in existing["candidates"] if c["id"] == req.track_id), None)
    if not match:
        raise HTTPException(status_code=400, detail="Track is not in this session's 6 candidates")
    updated = update_played_track(session_id, match["id"], match["title"], match["artist"])
    return {"session": updated}


@app.post("/api/sessions/{session_id}/reflect")
def save_reflection(session_id: str, req: ReflectionRequest) -> dict:
    existing = get_session(session_id)
    if not existing:
        raise HTTPException(status_code=404, detail="Session not found")

    played_id = None
    played_title = None
    played_artist = None
    if req.played_track_id is not None:
        if req.played_track_id == "__abstain__":
            played_id = ""
            played_title = "Abstained (no music intervention)"
            played_artist = "CYRA Selective Adaptation"
        else:
            match = next((c for c in existing["candidates"] if c["id"] == req.played_track_id), None)
            if not match:
                raise HTTPException(status_code=400, detail="Track is not in this session's 6 candidates")
            played_id, played_title, played_artist = match["id"], match["title"], match["artist"]

    updated = submit_reflection(
        session_id=session_id,
        post_valence=req.post_valence,
        post_arousal=req.post_arousal,
        fit_rating=req.fit_rating,
        reflection_note=req.reflection_note,
        played_track_id=played_id,
        played_track_title=played_title,
        played_track_artist=played_artist,
    )
    return {"session": updated}


@app.get("/api/journal")
def get_journal() -> dict:
    return get_journal_summary()


@app.delete("/api/sessions/{session_id}")
def remove_session(session_id: str) -> dict:
    ok = delete_session(session_id)
    if not ok:
        raise HTTPException(status_code=404, detail="Session not found")
    return {"deleted": True, "id": session_id}


FRONTEND_DIST = Path(__file__).resolve().parents[2] / "frontend" / "dist"
if (FRONTEND_DIST / "assets").exists():
    app.mount("/assets", StaticFiles(directory=str(FRONTEND_DIST / "assets")), name="frontend-assets")


@app.get("/")
def serve_frontend_root() -> FileResponse:
    index_file = FRONTEND_DIST / "index.html"
    if not index_file.exists():
        raise HTTPException(status_code=404, detail="Frontend build not found")
    return FileResponse(index_file)

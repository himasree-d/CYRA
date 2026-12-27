from __future__ import annotations

import os
import re
import shutil
import tempfile
import threading
from pathlib import Path
from typing import Any, Callable
from urllib.parse import parse_qs, urlparse

import yt_dlp
from yt_dlp.utils import DownloadError, download_range_func

YOUTUBE_HOSTS = {"youtube.com", "youtu.be", "youtube-nocookie.com"}
VIDEO_ID_RE = re.compile(r"^[A-Za-z0-9_-]{6,20}$")


def format_mmss(seconds: float) -> str:
    total = max(0, int(round(seconds)))
    mins, secs = divmod(total, 60)
    return f"{mins:02d}:{secs:02d}"


def validate_youtube_url(raw_url: str) -> tuple[str, str]:
    """
    Validate a YouTube URL and return (canonical_watch_url, video_id).
    Strips playlist parameters so yt-dlp only processes the single song.
    """
    url = (raw_url or "").strip()
    if not url:
        raise ValueError("Please enter a YouTube URL.")

    parsed = urlparse(url)
    if parsed.scheme not in ("http", "https"):
        raise ValueError("URL must start with http:// or https://.")

    host = parsed.netloc.lower().split(":")[0]
    for prefix in ("www.", "m.", "music."):
        if host.startswith(prefix):
            host = host[len(prefix) :]
            break

    if host not in YOUTUBE_HOSTS:
        raise ValueError("Only YouTube URLs (youtube.com, youtu.be, music.youtube.com) are supported.")

    video_id: str | None = None
    path_parts = [p for p in parsed.path.split("/") if p]

    if host == "youtu.be":
        if path_parts:
            video_id = path_parts[0]
    else:
        if parsed.path == "/watch" or (not path_parts and "v" in parse_qs(parsed.query)):
            qs = parse_qs(parsed.query)
            video_id = qs.get("v", [None])[0]
        elif len(path_parts) >= 2 and path_parts[0] in ("shorts", "embed", "live", "v"):
            video_id = path_parts[1]

    if not video_id or not VIDEO_ID_RE.match(video_id):
        raise ValueError(
            "Could not find a valid YouTube video ID in that link. Use a standard watch, youtu.be, or shorts URL."
        )

    canonical = f"https://www.youtube.com/watch?v={video_id}"
    return canonical, video_id


def compute_clip_window(
    full_duration: float | None,
    start_sec: float | None = None,
    duration_sec: float = 30.0,
) -> tuple[float, float, str]:
    """
    Compute (clip_start, clip_end, extraction_mode).
    Defaults to the centre 30 seconds ((duration - 30) / 2) when start_sec is None,
    safely clamping songs <= 30s to [0, duration].
    """
    clip_duration = max(5.0, min(60.0, float(duration_sec)))

    if full_duration is not None:
        full_duration_f = float(full_duration)
        if full_duration_f < 1.0:
            raise ValueError("YouTube audio is shorter than 1 second.")

        if start_sec is None:
            if full_duration_f <= clip_duration:
                clip_start = 0.0
                clip_end = full_duration_f
            else:
                clip_start = (full_duration_f - clip_duration) / 2.0
                clip_end = clip_start + clip_duration
            return clip_start, clip_end, "centre_crop"

        clip_start = max(0.0, float(start_sec))
        if clip_start >= full_duration_f - 1.0:
            clip_start = 0.0
        clip_end = min(full_duration_f, clip_start + clip_duration)
        return clip_start, clip_end, "explicit_start"

    if start_sec is None:
        return 0.0, clip_duration, "centre_crop"
    clip_start = max(0.0, float(start_sec))
    return clip_start, clip_start + clip_duration, "explicit_start"


def _pick_extracted_audio(tmp_dir: str) -> str:
    wav_path = os.path.join(tmp_dir, "clip.wav")
    if os.path.exists(wav_path) and os.path.getsize(wav_path) > 0:
        return wav_path

    candidates = [
        p
        for p in sorted(Path(tmp_dir).iterdir())
        if p.is_file() and not p.name.endswith(".part") and p.stat().st_size > 0
    ]
    if not candidates:
        raise RuntimeError("Audio extraction finished without producing a usable clip.")
    return str(candidates[0])


def extract_youtube_clip_and_predict(
    raw_url: str,
    predict_fn: Callable[[str], dict[str, Any]],
    predict_lock: threading.Lock,
    start_sec: float | None = None,
    duration_sec: float = 30.0,
) -> dict[str, Any]:
    """
    Validate a YouTube URL, extract a temporary <=30-second audio clip via yt-dlp + ffmpeg
    (defaulting to the centre 30 seconds when start_sec is None), run the existing MERT + Ridge
    predict_audio() pipeline under predict_lock, and always remove temporary files in finally.
    """
    canonical_url, video_id = validate_youtube_url(raw_url)
    original_url = raw_url.strip()

    tmp_dir = tempfile.mkdtemp(prefix="cyra_yt_")
    try:
        meta_opts: dict[str, Any] = {
            "quiet": True,
            "no_warnings": True,
            "noplaylist": True,
            "socket_timeout": 20,
            "retries": 1,
        }
        try:
            with yt_dlp.YoutubeDL(meta_opts) as ydl:
                info = ydl.extract_info(canonical_url, download=False)
        except DownloadError as exc:
            raise RuntimeError(f"Could not access YouTube video metadata: {exc}") from exc

        if not info:
            raise RuntimeError("YouTube returned no video metadata.")
        if info.get("is_live"):
            raise ValueError("Live streams are not supported; please provide a standard video/song link.")

        full_duration = info.get("duration")
        clip_start, clip_end, extraction_mode = compute_clip_window(
            float(full_duration) if full_duration is not None else None,
            start_sec=start_sec,
            duration_sec=duration_sec,
        )

        dl_opts: dict[str, Any] = {
            "format": "bestaudio[ext=m4a]/bestaudio[acodec^=mp4a]/bestaudio[acodec=opus]/bestaudio/best",
            "noplaylist": True,
            "quiet": True,
            "no_warnings": True,
            "socket_timeout": 20,
            "retries": 1,
            "outtmpl": os.path.join(tmp_dir, "clip.%(ext)s"),
            "download_ranges": download_range_func(None, [(clip_start, clip_end)]),
            "postprocessors": [{"key": "FFmpegExtractAudio", "preferredcodec": "wav"}],
        }

        try:
            with yt_dlp.YoutubeDL(dl_opts) as ydl:
                ydl.download([canonical_url])
        except DownloadError as exc:
            raise RuntimeError(f"Could not extract audio clip: {exc}") from exc

        clip_path = _pick_extracted_audio(tmp_dir)
        with predict_lock:
            pred = predict_fn(clip_path)

        title = str(info.get("track") or info.get("title") or f"YouTube ({video_id})").strip()
        artist = str(info.get("artist") or info.get("uploader") or info.get("channel") or "YouTube").strip()
        window_label = f"{format_mmss(clip_start)}–{format_mmss(clip_end)}"

        return {
            "id": f"yt-{video_id}",
            "source_type": "youtube",
            "youtube_url": original_url,
            "canonical_url": canonical_url,
            "video_id": video_id,
            "title": title,
            "artist": artist,
            "duration_sec_full": int(round(float(full_duration))) if full_duration is not None else None,
            "clip_start_sec": round(clip_start, 1),
            "clip_end_sec": round(clip_end, 1),
            "clip_duration_sec": round(clip_end - clip_start, 1),
            "clip_window_label": window_label,
            "extraction_mode": extraction_mode,
            "valence": round(float(pred["valence"]), 4),
            "arousal": round(float(pred["arousal"]), 4),
            "device": str(pred["device"]),
            "score_source": "mert_ridge_predicted",
        }
    finally:
        shutil.rmtree(tmp_dir, ignore_errors=True)

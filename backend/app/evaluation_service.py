from __future__ import annotations

import json
from pathlib import Path
from typing import Any

import joblib
import numpy as np

from .adaptation_engine import GOAL_SPEC, VALID_RHOS, evaluate_selection
from .database import list_library_songs, list_sessions
from .research_loader import load_all_research

MODEL_DIR = Path(__file__).resolve().parents[1] / "models"

# Observed diagnostic comparison from live MERT-v1-95M + DEAM Ridge runs (2026-12-02)
# comparing first 30s (00:00-00:30) vs centre 30s ((duration - 30) / 2).
OBSERVED_CENTRE_CROP_DIAGNOSTICS: list[dict[str, Any]] = [
    {
        "category": "Indian High-Energy Dance",
        "title": "Kala Chashma (Baar Baar Dekho)",
        "video_id": "cCmZ7aFU1xY",
        "duration_sec": 192,
        "intro_window": "00:00–00:30",
        "intro_valence": 0.6320,
        "intro_arousal": 0.6635,
        "centre_window": "01:21–01:51",
        "centre_valence": 0.6779,
        "centre_arousal": 0.6683,
    },
    {
        "category": "Indian Upbeat / Bright",
        "title": "Ilahi (Yeh Jawaani Hai Deewani)",
        "video_id": "fdubeMFwuGs",
        "duration_sec": 203,
        "intro_window": "00:00–00:30",
        "intro_valence": 0.6306,
        "intro_arousal": 0.6896,
        "centre_window": "01:26–01:56",
        "centre_valence": 0.6053,
        "centre_arousal": 0.6353,
    },
    {
        "category": "Indian Sad / Melancholic",
        "title": "Channa Mereya (Ae Dil Hai Mushkil)",
        "video_id": "bzSTpdcs-EI",
        "duration_sec": 345,
        "intro_window": "00:00–00:30",
        "intro_valence": 0.4976,
        "intro_arousal": 0.4986,
        "centre_window": "02:37–03:07",
        "centre_valence": 0.6406,
        "centre_arousal": 0.5501,
    },
    {
        "category": "Indian Energetic Anthem",
        "title": "RRR: Naatu Naatu",
        "video_id": "UIOsRQaRIEY",
        "duration_sec": 214,
        "intro_window": "00:00–00:30",
        "intro_valence": 0.5610,
        "intro_arousal": 0.5582,
        "centre_window": "01:32–02:02",
        "centre_valence": 0.6936,
        "centre_arousal": 0.6483,
    },
    {
        "category": "Western Upbeat Pop",
        "title": "Pharrell Williams — Happy",
        "video_id": "ZbZSe6N_BXs",
        "duration_sec": 241,
        "intro_window": "00:00–00:30",
        "intro_valence": 0.5377,
        "intro_arousal": 0.5407,
        "centre_window": "01:45–02:15",
        "centre_valence": 0.6151,
        "centre_arousal": 0.6051,
    },
    {
        "category": "Western Calm Acoustic",
        "title": "Ludovico Einaudi — Nuvole Bianche",
        "video_id": "VUCI-1vIbUo",
        "duration_sec": 386,
        "intro_window": "00:00–00:30",
        "intro_valence": 0.1816,
        "intro_arousal": 0.2159,
        "centre_window": "02:58–03:28",
        "centre_valence": 0.2491,
        "centre_arousal": 0.3068,
    },
]


def _read_model_summary() -> dict[str, Any]:
    cfg_path = MODEL_DIR / "model_config.json"
    val_path = MODEL_DIR / "valence_ridge.joblib"
    aro_path = MODEL_DIR / "arousal_ridge.joblib"
    cfg = json.loads(cfg_path.read_text(encoding="utf-8")) if cfg_path.exists() else {}

    out: dict[str, Any] = {"config": cfg, "loaded": False}
    if val_path.exists() and aro_path.exists():
        try:
            vm = joblib.load(val_path)
            am = joblib.load(aro_path)
            vr = vm.named_steps.get("ridgecv")
            ar = am.named_steps.get("ridgecv")
            sc = vm.named_steps.get("standardscaler")
            out.update(
                {
                    "loaded": True,
                    "n_samples_seen": int(getattr(sc, "n_samples_seen_", 0)) if sc is not None else None,
                    "n_features": int(getattr(sc, "n_features_in_", 0)) if sc is not None else None,
                    "valence_alpha": float(vr.alpha_) if vr is not None else None,
                    "valence_intercept": round(float(vr.intercept_), 4) if vr is not None else None,
                    "arousal_alpha": float(ar.alpha_) if ar is not None else None,
                    "arousal_intercept": round(float(ar.intercept_), 4) if ar is not None else None,
                }
            )
        except Exception:
            pass
    return out


def _compute_histogram(values: list[float]) -> list[dict[str, Any]]:
    bins = [(0.0, 0.2), (0.2, 0.4), (0.4, 0.6), (0.6, 0.8), (0.8, 1.01)]
    labels = ["0.0–0.2", "0.2–0.4", "0.4–0.6", "0.6–0.8", "0.8–1.0"]
    out = []
    for (lo, hi), label in zip(bins, labels):
        count = sum(1 for v in values if lo <= v < hi)
        out.append({"bucket": label, "count": count})
    return out


def build_computational_evaluation() -> dict[str, Any]:
    research = load_all_research()
    library_songs = list_library_songs()
    sessions = list_sessions()
    model_summary = _read_model_summary()

    # 1. Task 1 live prediction distribution from saved library songs
    val_scores = [float(s["predicted_valence"]) for s in library_songs]
    aro_scores = [float(s["predicted_arousal"]) for s in library_songs]

    task1_live_stats = {
        "count": len(library_songs),
        "valence": {
            "min": round(min(val_scores), 4) if val_scores else None,
            "mean": round(float(np.mean(val_scores)), 4) if val_scores else None,
            "max": round(max(val_scores), 4) if val_scores else None,
            "std": round(float(np.std(val_scores)), 4) if val_scores else None,
            "histogram": _compute_histogram(val_scores),
        },
        "arousal": {
            "min": round(min(aro_scores), 4) if aro_scores else None,
            "mean": round(float(np.mean(aro_scores)), 4) if aro_scores else None,
            "max": round(max(aro_scores), 4) if aro_scores else None,
            "std": round(float(np.std(aro_scores)), 4) if aro_scores else None,
            "histogram": _compute_histogram(aro_scores),
        },
        "songs": [
            {
                "id": s["id"],
                "title": s["title"],
                "artist": s["artist"],
                "clip_window_label": s["clip_window_label"],
                "valence": s["predicted_valence"],
                "arousal": s["predicted_arousal"],
                "youtube_url": s["youtube_url"],
            }
            for s in library_songs
        ],
    }

    # 2. Centre-crop sensitivity rows with computed deltas
    cc_rows = []
    d_vals = []
    d_aros = []
    for item in OBSERVED_CENTRE_CROP_DIAGNOSTICS:
        dv = round(item["centre_valence"] - item["intro_valence"], 4)
        da = round(item["centre_arousal"] - item["intro_arousal"], 4)
        d_vals.append(dv)
        d_aros.append(da)
        cc_rows.append({**item, "delta_valence": dv, "delta_arousal": da})

    centre_crop_summary = {
        "n_songs": len(cc_rows),
        "mean_delta_valence": round(float(np.mean(d_vals)), 4),
        "mean_delta_arousal": round(float(np.mean(d_aros)), 4),
        "max_delta_valence": round(float(max(d_vals)), 4),
        "max_delta_arousal": round(float(max(d_aros)), 4),
        "rows": cc_rows,
    }

    # 3 & 4. Live Task 3B & Task 4 evaluation on the actual saved music_library songs
    task3b_live: list[dict[str, Any]] = []
    task4_live_grid: list[dict[str, Any]] = []

    if len(library_songs) >= 1:
        for goal in ("calm", "energize", "uplift"):
            spec = GOAL_SPEC[goal]
            sign = int(spec["sign"])
            ev = evaluate_selection(
                pre_valence=0.5,
                pre_arousal=0.5,
                goal=goal,
                rho=0.75,
                scenario="random",
                seed=None,
                uploaded_candidates=library_songs,
            )
            cands = ev["candidates"]
            top = ev["top_ranked_candidate"]
            expected_best = max(cands, key=lambda c: sign * float(c["target_score"]))
            rule_verified = bool(top["id"] == expected_best["id"])

            task3b_live.append(
                {
                    "goal": goal,
                    "goal_label": spec["label"],
                    "dimension": spec["dimension"],
                    "sign": sign,
                    "mode": ev["mode"],
                    "rule_verified": rule_verified,
                    "selected_candidate": top,
                    "decision": ev["decision"],
                    "selection_math": ev["selection_math"],
                    "candidates": cands,
                    "excluded_candidates": ev.get("excluded_candidates", []),
                }
            )

            for rho in VALID_RHOS:
                ev_r = evaluate_selection(
                    pre_valence=0.5,
                    pre_arousal=0.5,
                    goal=goal,
                    rho=rho,
                    scenario="random",
                    seed=None,
                    uploaded_candidates=library_songs,
                )
                sm = ev_r["selection_math"]
                task4_live_grid.append(
                    {
                        "goal": goal,
                        "goal_label": spec["label"],
                        "rho": rho,
                        "margin_mean": sm["margin_mean"],
                        "threshold_lambda": sm["threshold_lambda"],
                        "decision": ev_r["decision"],
                        "top_candidate_title": ev_r["top_ranked_candidate"]["title"],
                        "top_candidate_score": ev_r["top_ranked_candidate"]["target_score"],
                        "pool_mean_target": sm["pool_mean_target"],
                    }
                )

    # Recorded SQLite session decisions (real application history)
    adapt_sessions = sum(1 for s in sessions if s["decision"] == "adapt")
    abstain_sessions = sum(1 for s in sessions if s["decision"] == "abstain")
    completed_reflections = sum(1 for s in sessions if s["completed_at"] is not None)
    by_goal: dict[str, dict[str, int]] = {}
    for g in ("calm", "energize", "uplift"):
        gs = [s for s in sessions if s["goal"] == g]
        by_goal[g] = {
            "total": len(gs),
            "adapt": sum(1 for s in gs if s["decision"] == "adapt"),
            "abstain": sum(1 for s in gs if s["decision"] == "abstain"),
        }

    session_records_summary = {
        "total_sessions": len(sessions),
        "adapt_count": adapt_sessions,
        "abstain_count": abstain_sessions,
        "completed_reflections": completed_reflections,
        "by_goal": by_goal,
        "records": [
            {
                "id": s["id"],
                "created_at": s["created_at"],
                "goal": s["goal"],
                "rho": s["rho"],
                "scenario": s["scenario"],
                "decision": s["decision"],
                "margin_mean": s["margin_mean"],
                "threshold_lambda": s["threshold_lambda"],
                "selected_track_title": s["selected_track_title"],
                "played_track_title": s["played_track_title"],
                "has_reflection": s["completed_at"] is not None,
                "fit_rating": s["fit_rating"],
            }
            for s in sessions
        ],
    }

    return {
        "model_summary": model_summary,
        "task1": {
            "live_distribution": task1_live_stats,
            "archived_summary": research["task1"]["summary"],
            "archived_extras": research["task1"]["extras"],
            "archived_binary": research["task1"]["binary_accuracy"],
            "figure": research["task1"]["figure"],
            "unavailable_note": (
                "Per-song DEAM/PMEmo prediction CSVs and cached embedding bundles (stacked.npz) are not "
                "included in the archive, so cross-dataset scatter metrics come from saved Task 1 CSVs "
                "while live prediction distributions come from songs analyzed in this application."
            ),
        },
        "centre_crop_sensitivity": centre_crop_summary,
        "task3b": {
            "live_evaluations": task3b_live,
            "archived_summary": research["task3b"]["adaptation_summary"],
            "figure": research["task3b"]["figure"],
            "unavailable_note": (
                "Oracle gain in rating points requires participant ground-truth felt ratings across all 6 "
                "candidates (as in HKU956 offline evaluation); without a participant study, live Task 3B "
                "verifies the argmax(sign * score) ranking and candidate scores."
            ),
        },
        "task4": {
            "live_rho_grid": task4_live_grid,
            "recorded_sessions": session_records_summary,
            "archived_rho_grid": research["task4"]["primary_rho_grid"],
            "archived_holm": research["task4"]["holm"],
            "archived_h3": research["task4"]["h3"],
            "archived_negative_control": research["task4"]["negative_control"],
            "figure": research["task4"]["figure"],
            "unavailable_note": (
                "Live held-out harm rate cannot be computed without ground-truth post-listening ratings for "
                "all 6 candidates; threshold lambda uses the archived Task 4 coverage-matched calibration."
            ),
        },
        "task2": research["task2"],
        "task3a": research["task3a"],
        "scope_boundary": {
            "offline_research_only": [
                "Task 1 cross-dataset perceived emotion benchmarks (DEAM ↔ PMEmo, N=1802 / 767)",
                "Task 2 felt emotion, TIPI personality, k-shot calibration & Empatica E4 physiology (HKU956, 30 listeners)",
                "Task 3A sustained-attention meta-analysis & arousal-focus slopes (OSF 8u6bm & n9w5m)",
                "Task 3B & Task 4 offline episodic gain, conformal harm rate & Holm tests (HKU956)",
            ],
            "live_application_functionality": [
                "Live YouTube centre-30s extraction & local audio upload via MERT-v1-95M (L3–8) + DEAM Ridge",
                "Persistent SQLite Saved Music Library (metadata & predictions only, no stored audio)",
                "Live 6-candidate Task 3B ranking & Task 4 margin > lambda adapt/abstain gating",
                "Self-reported emotional check-in, post-listening reflection & SQLite session journal",
            ],
        },
    }

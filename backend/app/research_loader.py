from __future__ import annotations

import json
import math
from pathlib import Path
from typing import Any

import pandas as pd

ARCHIVE_DIR = Path(__file__).resolve().parents[2] / "CYRA"


def _clean_value(v: Any) -> Any:
    if isinstance(v, float) and (math.isnan(v) or math.isinf(v)):
        return None
    if hasattr(v, "item"):
        v = v.item()
        if isinstance(v, float) and (math.isnan(v) or math.isinf(v)):
            return None
    return v


def _read_csv_records(filename: str) -> list[dict[str, Any]]:
    path = ARCHIVE_DIR / filename
    if not path.exists():
        return []
    df = pd.read_csv(path)
    records: list[dict[str, Any]] = []
    for row in df.to_dict(orient="records"):
        records.append({k: _clean_value(v) for k, v in row.items()})
    return records


def _read_json(filename: str) -> dict[str, Any]:
    path = ARCHIVE_DIR / filename
    if not path.exists():
        return {}
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)


def get_archive_inventory() -> dict[str, Any]:
    available_csvs = sorted(p.name for p in ARCHIVE_DIR.glob("*.csv")) if ARCHIVE_DIR.exists() else []
    available_pngs = sorted(p.name for p in ARCHIVE_DIR.glob("*.png")) if ARCHIVE_DIR.exists() else []
    available_jsons = sorted(p.name for p in ARCHIVE_DIR.glob("*.json")) if ARCHIVE_DIR.exists() else []
    available_nbs = sorted(p.name for p in ARCHIVE_DIR.glob("*.ipynb")) if ARCHIVE_DIR.exists() else []
    models_dir = Path(__file__).resolve().parents[1] / "models"
    has_live_models = (
        (models_dir / "valence_ridge.joblib").exists()
        and (models_dir / "arousal_ridge.joblib").exists()
        and (models_dir / "model_config.json").exists()
    )

    missing_items = [
        "Cached MERT-v1-95M dataset embeddings (emb/stacked.npz, emb_hku/hku_start.npz)",
        "Cached Task 4 LOLO predictions (results_task4/lolo_global_preds.npz)",
        "Per-song Task 1 and Task 2 dataset prediction CSVs",
        "Raw research audio datasets (DEAM, PMEmo2019, HKU956 Jamendo MP3s) and raw HKU956/OSF tables",
    ]
    if not has_live_models:
        missing_items.insert(0, "Serialized RidgeCV model weights (.joblib / .pkl)")

    live_items = [
        "Interactive self-reported emotional check-in (Pleasantness & Energy)",
        "Exact Task 3B 6-candidate goal selection and Task 4 margin/abstention evaluation",
        "Task 4 risk-posture threshold exploration grounded in archived rho-grid coverage rates",
        "Task 3A illustrative arousal-to-focus logistic projection using osf_slopes.json",
        "SQLite session persistence and cross-session reflection trajectory",
    ]
    if has_live_models:
        live_items.insert(
            0,
            "Live audio valence/arousal prediction via MERT-v1-95M (L3-8) + trained DEAM Ridge models (backend/models/)",
        )

    return {
        "archive_path": str(ARCHIVE_DIR),
        "notebooks": available_nbs,
        "csv_files": available_csvs,
        "json_files": available_jsons,
        "figures": available_pngs,
        "live_audio_models_loaded": has_live_models,
        "missing_for_live_audio_inference": missing_items,
        "live_capabilities": live_items,
    }


def load_all_research() -> dict[str, Any]:
    return {
        "inventory": get_archive_inventory(),
        "task1": {
            "summary": _read_csv_records("summary_task1.csv"),
            "regression": _read_csv_records("regression_results.csv"),
            "binary_accuracy": _read_csv_records("binary_accuracy.csv"),
            "extras": _read_csv_records("extras_task1.csv"),
            "margin_analysis": _read_csv_records("margin_analysis.csv"),
            "figure": "/research-assets/scatter_cross_dataset.png",
        },
        "task2": {
            "audio_baselines": _read_csv_records("audio_baselines.csv"),
            "coldstart": _read_csv_records("coldstart_personality_calibration.csv"),
            "physiology": _read_csv_records("physiology_models.csv"),
            "task1_on_felt": _read_csv_records("task1_models_on_felt.csv"),
            "gate0_icc": _read_csv_records("gate0_icc.csv"),
            "figure": "/research-assets/task2_summary.png",
        },
        "task3a": {
            "music_effects_models": _read_csv_records("osf_music_effects_models.csv"),
            "arousal_focus_models": _read_csv_records("osf_arousal_focus_models.csv"),
            "per_study_effects": _read_csv_records("osf_per_study_effects.csv"),
            "pooled_effects": _read_csv_records("osf_pooled_effects.csv"),
            "consistency_check": _read_csv_records("osf_consistency_check.csv"),
            "slopes": _read_json("osf_slopes.json"),
            "figure": "/research-assets/osf_forest.png",
        },
        "task3b": {
            "adaptation_summary": _read_csv_records("adaptation_summary.csv"),
            "figure": "/research-assets/adaptation_figure.png",
        },
        "task4": {
            "primary_rho_grid": _read_csv_records("task4_primary_rho_grid.csv"),
            "holm": _read_csv_records("task4_holm.csv"),
            "h3": _read_csv_records("task4_h3.csv"),
            "robustness": _read_csv_records("task4_robustness.csv"),
            "negative_control": _read_csv_records("negative_control_repeated.csv"),
            "figure": "/research-assets/task4_figure.png",
        },
    }


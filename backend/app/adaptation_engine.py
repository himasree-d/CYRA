from __future__ import annotations

import math
from typing import Any, Literal

import numpy as np
from scipy.special import expit, logit

from .demo_catalogue import get_demo_catalogue
from .research_loader import load_all_research

GoalType = Literal["calm", "energize", "uplift"]
ScenarioType = Literal["random", "clear_contrast", "ambiguous"]

GOAL_SPEC: dict[GoalType, dict[str, Any]] = {
    "calm": {
        "label": "Calm",
        "task3b_name": "calm (min arousal)",
        "task4_name": "calm",
        "dimension": "arousal",
        "sign": -1,
        "description": "Ease intensity and settle into a quieter, lower-arousal musical space.",
        "evidence_note": "In Task 2 & Task 3B, predicted arousal captures 63.5% of achievable calm gain (k = 0).",
    },
    "energize": {
        "label": "Energize",
        "task3b_name": "energize (max arousal)",
        "task4_name": "energize",
        "dimension": "arousal",
        "sign": +1,
        "description": "Lift energy and alertness with higher-arousal rhythmic or textural drive.",
        "evidence_note": "In Task 2 & Task 3B, predicted arousal captures 59.9% of achievable energize gain (k = 0).",
    },
    "uplift": {
        "label": "Uplift",
        "task3b_name": "uplift (max valence)",
        "task4_name": "uplift",
        "dimension": "valence",
        "sign": +1,
        "description": "Shift toward brighter, warmer, more positive emotional tone.",
        "evidence_note": "Valence is far more listener-specific: audio captures only 16.7% of achievable uplift gain (Task 3B).",
    },
}

VALID_RHOS = (0.5, 0.6, 0.75, 0.9)


def _closest_rho(rho: float) -> float:
    return min(VALID_RHOS, key=lambda r: abs(r - rho))


def _calibrate_demo_thresholds() -> dict[tuple[GoalType, float], float]:
    """
    Because lolo_global_preds.npz is not in the archive, the 30-fold LOLO lambda values
    cannot be loaded directly. For the Demo Catalogue, we compute the exact Task 4 margin_mean
    distribution across 4,000 random 6-song draws and pick the threshold whose coverage matches
    the archived empirical coverage rate in task4_primary_rho_grid.csv.
    """
    research = load_all_research()
    rho_grid = research["task4"]["primary_rho_grid"]
    cov_lookup: dict[tuple[str, float], float] = {}
    for row in rho_grid:
        cov_lookup[(str(row["goal"]), float(row["rho"]))] = float(row["cover"])

    catalogue = get_demo_catalogue()
    rng = np.random.default_rng(42)
    n_draws = 4000
    thresholds: dict[tuple[GoalType, float], float] = {}

    for goal, spec in GOAL_SPEC.items():
        dim = "demo_arousal" if spec["dimension"] == "arousal" else "demo_valence"
        sign = float(spec["sign"])
        scores = np.array([t[dim] for t in catalogue], dtype=float)
        margins = np.empty(n_draws, dtype=float)
        for i in range(n_draws):
            idx = rng.choice(len(scores), size=6, replace=False)
            cand = scores[idx]
            signed = sign * cand
            margins[i] = float(np.max(signed) - np.mean(signed))

        for rho in VALID_RHOS:
            target_cover = cov_lookup.get((spec["task4_name"], rho), 0.70)
            # margin > lam holds for fraction target_cover -> lam is (1 - target_cover) quantile
            lam = float(np.quantile(margins, max(0.0, min(1.0, 1.0 - target_cover))))
            thresholds[(goal, rho)] = round(lam, 4)

    return thresholds


DEMO_THRESHOLDS = _calibrate_demo_thresholds()


def _format_mmss(seconds: float) -> str:
    total = max(0, int(round(seconds)))
    mins, secs = divmod(total, 60)
    return f"{mins:02d}:{secs:02d}"


def _format_duration(seconds: int | None, fallback: str) -> str:
    if seconds is None or seconds <= 0:
        return fallback
    mins, secs = divmod(int(seconds), 60)
    return f"{mins}:{secs:02d}"


def _normalize_uploaded_candidate(u: dict[str, Any], index: int) -> dict[str, Any]:
    val = round(float(np.clip(float(u["valence"]), 0.0, 1.0)), 4)
    aro = round(float(np.clip(float(u["arousal"]), 0.0, 1.0)), 4)
    source_type = str(u.get("source_type") or ("youtube" if u.get("youtube_url") else "upload"))
    raw_title = str(u.get("title") or u.get("filename") or f"Track {index + 1}")
    title = raw_title.rsplit(".", 1)[0] if "." in raw_title and not u.get("title") else raw_title
    artist = str(u.get("artist") or ("YouTube" if source_type == "youtube" else "Uploaded Audio"))
    youtube_url = u.get("youtube_url")
    duration_full = u.get("duration_sec_full")
    clip_start = float(u.get("clip_start_sec") or 0.0)
    clip_dur = float(u.get("clip_duration_sec") or 30.0)
    clip_end = float(u.get("clip_end_sec") if u.get("clip_end_sec") is not None else (clip_start + clip_dur))
    clip_window_label = str(u.get("clip_window_label") or f"{_format_mmss(clip_start)}–{_format_mmss(clip_end)}")
    extraction_mode = str(u.get("extraction_mode") or "centre_crop")

    if source_type == "youtube":
        album = f"YouTube · {clip_window_label}"
        genre = "YouTube · MERT-v1-95M + Ridge (DEAM)"
        duration_label = _format_duration(duration_full, f"{int(round(clip_dur))}s clip")
        character = (
            f"Analyzed from YouTube segment {clip_window_label} ({int(round(clip_dur))}s) using "
            "frozen MERT-v1-95M (layers 3-8) and trained DEAM Ridge regression models."
        )
        palette = ["#1E1B4B", "#5B21B6", "#38BDF8"]
    else:
        album = str(u.get("filename") or "Uploaded Audio")
        genre = "MERT-v1-95M + Ridge (DEAM)"
        duration_label = "Uploaded"
        character = (
            "Analyzed live from uploaded audio using frozen MERT-v1-95M (layers 3-8) "
            "and trained DEAM Ridge regression models."
        )
        palette = ["#0F172A", "#6D28D9", "#34D399"]

    return {
        "id": str(u.get("id") or f"upload-{index + 1}"),
        "library_song_id": u.get("library_song_id") or (u.get("id") if str(u.get("id") or "").startswith("yt-") else None),
        "source_type": source_type,
        "youtube_url": str(youtube_url) if youtube_url else None,
        "video_id": u.get("video_id"),
        "duration_sec_full": duration_full,
        "clip_start_sec": round(clip_start, 1),
        "clip_end_sec": round(clip_end, 1),
        "clip_duration_sec": round(clip_dur, 1),
        "clip_window_label": clip_window_label,
        "extraction_mode": extraction_mode,
        "title": title,
        "artist": artist,
        "album": album,
        "year": 2026,
        "duration": duration_label,
        "genre": genre,
        "tempo_bpm": 0,
        "demo_valence": val,
        "demo_arousal": aro,
        "predicted_valence": val,
        "predicted_arousal": aro,
        "device": str(u.get("device") or "cpu"),
        "musical_character": character,
        "palette": palette,
        "motif": "pulse",
        "synth_preset": {
            "base_freq": 220.0 + aro * 110.0,
            "ratios": [1.0, 1.25, 1.5, 1.875],
            "pulse_bpm": int(60 + aro * 64),
            "brightness": round(0.25 + val * 0.6, 2),
        },
        "score_source": "mert_ridge_predicted",
        "spotify_url": None,
        "youtube_music_url": None,
        "apple_music_url": None,
    }


def _select_six_candidates(
    catalogue: list[dict[str, Any]],
    goal: GoalType,
    scenario: ScenarioType,
    seed: int | None,
    uploaded_candidates: list[dict[str, Any]] | None = None,
) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    spec = GOAL_SPEC[goal]
    dim_key = "demo_arousal" if spec["dimension"] == "arousal" else "demo_valence"
    sign = spec["sign"]

    normalized_uploads = [
        _normalize_uploaded_candidate(u, idx) for idx, u in enumerate(uploaded_candidates or [])
    ]

    if len(normalized_uploads) > 6:
        ranked_all = sorted(normalized_uploads, key=lambda t: sign * float(t[dim_key]), reverse=True)
        for idx, item in enumerate(ranked_all):
            item["overall_rank"] = idx + 1

        if scenario == "clear_contrast":
            indices = sorted(set(np.linspace(0, len(ranked_all) - 1, 6, dtype=int).tolist()))
            pool_6 = [ranked_all[i] for i in indices]
        elif scenario == "ambiguous":
            mid = len(ranked_all) // 2
            start = max(0, min(len(ranked_all) - 6, mid - 3))
            pool_6 = ranked_all[start : start + 6]
        elif seed is not None:
            rng = np.random.default_rng(seed)
            picked_idx = rng.choice(len(ranked_all), size=6, replace=False)
            pool_6 = [ranked_all[int(i)] for i in picked_idx]
        else:
            pool_6 = ranked_all[:6]

        pool_ids = {c["id"] for c in pool_6}
        outside_pool = [c for c in ranked_all if c["id"] not in pool_ids]
        return pool_6, outside_pool

    if len(normalized_uploads) == 6:
        return normalized_uploads, []

    needed = 6 - len(normalized_uploads)
    ranked = sorted(catalogue, key=lambda t: sign * t[dim_key], reverse=True)

    if scenario == "clear_contrast":
        spread_pool = [ranked[0], ranked[-1], ranked[2], ranked[-3], ranked[7], ranked[10]]
        fillers = spread_pool[:needed]
        combined = normalized_uploads + fillers
        rng = np.random.default_rng(seed if seed is not None else 7)
        perm = rng.permutation(len(combined))
        return [combined[int(i)] for i in perm], []

    if scenario == "ambiguous":
        if normalized_uploads:
            anchor = float(np.mean([u[dim_key] for u in normalized_uploads]))
            fillers = sorted(catalogue, key=lambda t: abs(float(t[dim_key]) - anchor))[:needed]
        else:
            mid = len(ranked) // 2
            fillers = ranked[mid - 3 : mid + 3]
        combined = normalized_uploads + fillers
        rng = np.random.default_rng(seed if seed is not None else 11)
        perm = rng.permutation(len(combined))
        return [combined[int(i)] for i in perm], []

    rng = np.random.default_rng(seed)
    idx = rng.choice(len(catalogue), size=needed, replace=False)
    fillers = [catalogue[int(i)] for i in idx]
    combined = normalized_uploads + fillers
    perm = rng.permutation(len(combined))
    return [combined[int(i)] for i in perm], []


def _task3a_illustrative_projection(goal: GoalType, expected_gain_pts_demo: float) -> dict[str, Any]:
    """
    Computes the illustrative Task 3A focus projection using osf_slopes.json
    and the formula in Task2_HKU956.ipynb Cell 23.
    Only meaningful directionally for arousal goals (calm/energize); returned with explicit caveats.
    """
    research = load_all_research()
    slopes = research["task3a"]["slopes"]
    # Reference HKU within-listener arousal SD from Task 2 Cell 23 output:
    # audio-only energize gain 3.03 / 0.735 = 4.122 HKU rating points
    hku_within_sd_pts = 3.03 / 0.735

    if goal == "uplift":
        return {
            "applicable": False,
            "note": "Task 3A modeled within-person arousal vs. task-focus; no valence-to-focus slope is modeled.",
            "studies": [],
        }

    # Calm decreases arousal; Energize increases arousal
    signed_arousal_delta_pts = expected_gain_pts_demo if goal == "energize" else -expected_gain_pts_demo
    gain_sd = signed_arousal_delta_pts / hku_within_sd_pts
    studies = []
    for study_name, s in slopes.items():
        p0 = float(s["base_focus_silence"])
        sd_w = float(s["sd_within"])
        p_mid = float(expit(logit(p0) + float(s["beta"]) * sd_w * gain_sd))
        p_lo = float(expit(logit(p0) + float(s["lo"]) * sd_w * gain_sd))
        p_hi = float(expit(logit(p0) + float(s["hi"]) * sd_w * gain_sd))
        studies.append(
            {
                "study": study_name,
                "baseline_focus_silence": round(p0, 3),
                "projected_focus": round(p_mid, 3),
                "change_pts": round((p_mid - p0) * 100.0, 2),
                "ci_change_pts": [round((p_lo - p0) * 100.0, 2), round((p_hi - p0) * 100.0, 2)],
            }
        )

    return {
        "applicable": True,
        "note": (
            "Illustrative extrapolation only (Task 2 Cell 23): assumes OSF within-person arousal-focus "
            "correlation transfers and is causal. Not real-time attention detection."
        ),
        "studies": studies,
    }


def evaluate_selection(
    pre_valence: float,
    pre_arousal: float,
    goal: GoalType,
    rho: float = 0.75,
    scenario: ScenarioType = "random",
    seed: int | None = None,
    uploaded_candidates: list[dict[str, Any]] | None = None,
) -> dict[str, Any]:
    rho_clean = _closest_rho(rho)
    spec = GOAL_SPEC[goal]
    dim = spec["dimension"]
    dim_key = "demo_arousal" if dim == "arousal" else "demo_valence"
    sign = float(spec["sign"])

    catalogue = get_demo_catalogue()
    candidates, outside_pool = _select_six_candidates(
        catalogue,
        goal=goal,
        scenario=scenario,
        seed=seed,
        uploaded_candidates=uploaded_candidates,
    )

    n_predicted = sum(1 for c in candidates if c.get("score_source") == "mert_ridge_predicted")
    total_analyzed = len(uploaded_candidates or [])
    if n_predicted == len(candidates):
        mode = "live_mert_ridge"
        if outside_pool:
            mode_notice = (
                f"Live MERT + Ridge Mode: 6 of {total_analyzed} analyzed tracks formed the evaluation pool "
                f"via Task 3B goal ranking; {len(outside_pool)} remaining analyzed track(s) are listed below "
                "outside the 6-song episode."
            )
        else:
            mode_notice = (
                "Live MERT + Ridge Mode: all 6 candidates carry real valence/arousal predictions from "
                "MERT-v1-95M (L3-8) + trained DEAM Ridge models. Abstention thresholds match archived Task 4 coverage."
            )
    elif n_predicted > 0:
        mode = "hybrid_mert_and_demo"
        mode_notice = (
            f"Hybrid Live + Demo Pool: {n_predicted} track(s) carry real MERT-v1-95M + DEAM Ridge "
            f"predictions, paired with {len(candidates) - n_predicted} demo catalogue reference tracks "
            "to form the 6-candidate Task 3B/4 episode."
        )
    else:
        mode = "demo_catalogue"
        mode_notice = (
            "Demo Catalogue Mode: track profiles are curated illustrative metadata (analyze YouTube links "
            "or upload audio to run live MERT-v1-95M + Ridge predictions), while selection math and risk-control "
            "benchmarks come directly from Tasks 3B and 4."
        )

    raw_scores = np.array([float(c[dim_key]) for c in candidates], dtype=float)
    signed_scores = sign * raw_scores
    best_idx = int(np.argmax(signed_scores))
    sorted_signed = np.sort(signed_scores)[::-1]

    # Exact Task 4 confidence signals
    margin_mean = float(signed_scores[best_idx] - np.mean(signed_scores))
    margin_top2 = float(sorted_signed[0] - sorted_signed[1])
    spread = float(np.std(raw_scores))

    threshold_lam = DEMO_THRESHOLDS[(goal, rho_clean)]
    decision: Literal["adapt", "abstain"] = "adapt" if margin_mean > threshold_lam else "abstain"

    # Expected relative shift on the -10..+10 HKU rating scale (purely from demo profiles)
    demo_expected_delta_pts = round(margin_mean * 20.0, 2)

    # Pull actual empirical Task 3B and Task 4 benchmarks for this goal and rho
    research = load_all_research()
    t4_row = next(
        (
            r
            for r in research["task4"]["primary_rho_grid"]
            if str(r["goal"]) == spec["task4_name"] and math.isclose(float(r["rho"]), rho_clean, rel_tol=1e-4)
        ),
        None,
    )
    t3b_rows = [
        r
        for r in research["task3b"]["adaptation_summary"]
        if str(r["goal"]) == spec["task3b_name"] and int(r["k"]) == 0
    ]
    t3b_audio = next((r for r in t3b_rows if r["policy"] == "audio-only"), None)
    holm_row = next(
        (r for r in research["task4"]["holm"] if str(r["test"]).lower() == f"h2 {spec['task4_name']}"),
        None,
    )

    enriched_candidates = []
    mean_raw = float(np.mean(raw_scores))
    for i, c in enumerate(candidates):
        signed_val = float(signed_scores[i])
        rel_margin = round(signed_val - float(np.mean(signed_scores)), 4)
        enriched_candidates.append(
            {
                **c,
                "candidate_rank": int(np.sum(signed_scores > signed_val)) + 1,
                "target_dimension": dim,
                "target_score": round(float(c[dim_key]), 3),
                "goal_alignment_score": round(float((signed_val + 1.0) / 2.0 if sign < 0 else signed_val), 3),
                "margin_vs_pool_mean": rel_margin,
                "is_top_pick": i == best_idx,
                "pool_mean_target": round(mean_raw, 3),
            }
        )

    enriched_candidates.sort(key=lambda x: x["candidate_rank"])
    selected_candidate = enriched_candidates[0]

    enriched_outside = []
    for c in outside_pool:
        signed_val = sign * float(c[dim_key])
        enriched_outside.append(
            {
                **c,
                "target_dimension": dim,
                "target_score": round(float(c[dim_key]), 3),
                "goal_alignment_score": round(float((signed_val + 1.0) / 2.0 if sign < 0 else signed_val), 3),
                "included_in_pool": False,
            }
        )

    # Build human-readable rationale
    state_gap = (
        round((0.5 - pre_arousal) if goal == "energize" else (pre_arousal - 0.5) if goal == "calm" else (0.5 - pre_valence), 2)
    )
    source_label = (
        "MERT+Ridge predicted"
        if selected_candidate.get("score_source") == "mert_ridge_predicted"
        else "demo"
    )
    if decision == "adapt":
        rationale = (
            f"Selected '{selected_candidate['title']}' because its {source_label} {dim} score "
            f"({selected_candidate['target_score']:.3f}) stands +{margin_mean:.3f} above the 6-track "
            f"candidate average ({mean_raw:.3f}), clearing the risk-controlled margin threshold ({threshold_lam:.3f})."
        )
    else:
        rationale = (
            f"CYRA chose to abstain. The top candidate ('{selected_candidate['title']}', {source_label} "
            f"{dim} {selected_candidate['target_score']:.3f}) only separated from the 6-track average "
            f"({mean_raw:.3f}) by +{margin_mean:.3f}, below the risk-controlled threshold ({threshold_lam:.3f}). "
            f"Per Task 4, holding back avoids forced, low-confidence recommendations."
        )

    return {
        "mode": mode,
        "mode_notice": mode_notice,
        "n_predicted_candidates": n_predicted,
        "total_analyzed_candidates": total_analyzed,
        "excluded_candidates": enriched_outside,
        "input_state": {
            "pre_valence": round(pre_valence, 3),
            "pre_arousal": round(pre_arousal, 3),
            "goal": goal,
            "goal_label": spec["label"],
            "rho": rho_clean,
            "scenario": scenario,
            "state_gap_hint": state_gap,
        },
        "decision": decision,
        "selected_track": selected_candidate if decision == "adapt" else None,
        "top_ranked_candidate": selected_candidate,
        "candidates": enriched_candidates,
        "selection_math": {
            "target_dimension": dim,
            "goal_sign": int(sign),
            "margin_mean": round(margin_mean, 4),
            "margin_top2": round(margin_top2, 4),
            "candidate_spread": round(spread, 4),
            "threshold_lambda": threshold_lam,
            "threshold_source": "demo_quantile_matched_to_task4_coverage",
            "pool_mean_target": round(mean_raw, 3),
            "demo_expected_delta_pts": demo_expected_delta_pts if decision == "adapt" else 0.0,
        },
        "rationale": rationale,
        "research_context": {
            "task3b_k0_audio_only": t3b_audio,
            "task4_at_rho": t4_row,
            "task4_h2_holm": holm_row,
            "goal_evidence_note": spec["evidence_note"],
        },
        "task3a_projection": _task3a_illustrative_projection(
            goal=goal,
            expected_gain_pts_demo=float(t4_row["gain_per_adapted"]) if (decision == "adapt" and t4_row) else 0.0,
        ),
    }


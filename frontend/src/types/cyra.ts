export type GoalType = "calm" | "energize" | "uplift";
export type ScenarioType = "random" | "clear_contrast" | "ambiguous";
export type ViewTab = "session" | "library" | "journal" | "research";
export type SessionStep = "welcome" | "checkin" | "goal" | "selection" | "reflection";

export interface SynthPreset {
  base_freq: number;
  ratios: number[];
  pulse_bpm: number;
  brightness: number;
}

export type YouTubeLinkStatus =
  | "waiting"
  | "extracting"
  | "analyzing"
  | "completed"
  | "failed";

export interface AudioAnalysisResult {
  id: string;
  library_song_id?: string | null;
  source_type?: "upload" | "youtube";
  youtube_url?: string;
  canonical_url?: string;
  video_id?: string;
  duration_sec_full?: number | null;
  clip_start_sec?: number;
  clip_end_sec?: number;
  clip_duration_sec?: number;
  clip_window_label?: string;
  extraction_mode?: string;
  already_in_library?: boolean;
  reused_from_library?: boolean;
  notice?: string | null;
  filename?: string;
  title: string;
  artist: string;
  valence: number;
  arousal: number;
  device: string;
  score_source: "mert_ridge_predicted";
  model_config?: {
    layers?: number[];
    layer_name?: string;
    training_dataset?: string;
    feature_extractor?: string;
    feature_scale?: string;
  };
}

export interface LibrarySong {
  id: string;
  video_id: string | null;
  source_type: string;
  title: string;
  artist: string;
  youtube_url: string;
  canonical_url: string | null;
  duration_sec_full: number | null;
  clip_start_sec: number;
  clip_end_sec: number;
  clip_duration_sec: number;
  clip_window_label: string;
  extraction_mode: string;
  predicted_valence: number;
  predicted_arousal: number;
  valence: number;
  arousal: number;
  prediction_source: string;
  score_source: string;
  device: string | null;
  created_at: string;
  updated_at: string;
}

export interface SaveLibraryResponse {
  saved: boolean;
  already_exists: boolean;
  updated: boolean;
  song: LibrarySong;
  message: string;
}

export interface YouTubeLinkItem {
  localId: string;
  url: string;
  customStartSec: string;
  status: YouTubeLinkStatus;
  error: string | null;
  result: AudioAnalysisResult | null;
}

export interface TrackCandidate {
  id: string;
  library_song_id?: string | null;
  source_type?: "upload" | "youtube" | "demo";
  youtube_url?: string | null;
  video_id?: string | null;
  duration_sec_full?: number | null;
  clip_start_sec?: number | null;
  clip_end_sec?: number | null;
  clip_duration_sec?: number | null;
  clip_window_label?: string | null;
  extraction_mode?: string | null;
  overall_rank?: number;
  included_in_pool?: boolean;
  title: string;
  artist: string;
  album: string;
  year: number;
  duration: string;
  genre: string;
  tempo_bpm: number;
  demo_valence: number;
  demo_arousal: number;
  predicted_valence?: number;
  predicted_arousal?: number;
  device?: string;
  musical_character: string;
  palette: [string, string, string];
  motif: "ripples" | "horizon" | "halo" | "orbit" | "pulse" | "rays" | "waves" | "prism";
  synth_preset: SynthPreset;
  score_source: string;
  spotify_url: string | null;
  youtube_music_url: string | null;
  apple_music_url: string | null;
  candidate_rank: number;
  target_dimension: "valence" | "arousal";
  target_score: number;
  goal_alignment_score: number;
  margin_vs_pool_mean: number;
  is_top_pick: boolean;
  pool_mean_target: number;
}

export interface SelectionEvaluation {
  mode: string;
  mode_notice: string;
  n_predicted_candidates?: number;
  total_analyzed_candidates?: number;
  excluded_candidates?: TrackCandidate[];
  input_state: {
    pre_valence: number;
    pre_arousal: number;
    goal: GoalType;
    goal_label: string;
    rho: number;
    scenario: ScenarioType;
    state_gap_hint: number;
  };
  decision: "adapt" | "abstain";
  selected_track: TrackCandidate | null;
  top_ranked_candidate: TrackCandidate;
  candidates: TrackCandidate[];
  selection_math: {
    target_dimension: "valence" | "arousal";
    goal_sign: number;
    margin_mean: number;
    margin_top2: number;
    candidate_spread: number;
    threshold_lambda: number;
    threshold_source: string;
    pool_mean_target: number;
    demo_expected_delta_pts: number;
  };
  rationale: string;
  research_context: {
    task3b_k0_audio_only: Record<string, number | string> | null;
    task4_at_rho: Record<string, number | string | boolean> | null;
    task4_h2_holm: Record<string, number | string> | null;
    goal_evidence_note: string;
  };
  task3a_projection: {
    applicable: boolean;
    note: string;
    studies: Array<{
      study: string;
      baseline_focus_silence: number;
      projected_focus: number;
      change_pts: number;
      ci_change_pts: [number, number];
    }>;
  };
}

export interface SessionRecord {
  id: string;
  created_at: string;
  completed_at: string | null;
  pre_valence: number;
  pre_arousal: number;
  goal: GoalType;
  rho: number;
  scenario: ScenarioType;
  decision: "adapt" | "abstain";
  margin_mean: number;
  threshold_lambda: number;
  candidates: TrackCandidate[];
  selected_track_id: string | null;
  selected_track_title: string | null;
  selected_track_artist: string | null;
  played_track_id: string | null;
  played_track_title: string | null;
  played_track_artist: string | null;
  post_valence: number | null;
  post_arousal: number | null;
  delta_valence: number | null;
  delta_arousal: number | null;
  fit_rating: number | null;
  reflection_note: string | null;
}

export interface JournalSummary {
  total_sessions: number;
  completed_sessions: number;
  adapt_count: number;
  abstain_count: number;
  mean_delta_valence: number | null;
  mean_delta_arousal: number | null;
  mean_fit_rating: number | null;
  personal_calibration: {
    k_completed_with_track: number;
    shrinkage_constant: number;
    valence_offset: number;
    arousal_offset: number;
    research_caveat: string;
  };
  sessions: SessionRecord[];
}

export interface ResearchBundle {
  inventory: {
    archive_path: string;
    notebooks: string[];
    csv_files: string[];
    json_files: string[];
    figures: string[];
    missing_for_live_audio_inference: string[];
    live_capabilities: string[];
  };
  task1: {
    summary: Array<Record<string, string | number | null>>;
    regression: Array<Record<string, string | number | null>>;
    binary_accuracy: Array<Record<string, string | number | null>>;
    extras: Array<Record<string, string | number | null>>;
    margin_analysis: Array<Record<string, string | number | null>>;
    figure: string;
  };
  task2: {
    audio_baselines: Array<Record<string, string | number | null>>;
    coldstart: Array<Record<string, string | number | null>>;
    physiology: Array<Record<string, string | number | null>>;
    task1_on_felt: Array<Record<string, string | number | null>>;
    gate0_icc: Array<Record<string, string | number | null>>;
    figure: string;
  };
  task3a: {
    music_effects_models: Array<Record<string, string | number | null>>;
    arousal_focus_models: Array<Record<string, string | number | null>>;
    per_study_effects: Array<Record<string, string | number | null>>;
    pooled_effects: Array<Record<string, string | number | null>>;
    consistency_check: Array<Record<string, string | number | null>>;
    slopes: Record<string, { beta: number; lo: number; hi: number; sd_within: number; base_focus_silence: number }>;
    figure: string;
  };
  task3b: {
    adaptation_summary: Array<Record<string, string | number | null>>;
    figure: string;
  };
  task4: {
    primary_rho_grid: Array<Record<string, string | number | boolean | null>>;
    holm: Array<Record<string, string | number | null>>;
    h3: Array<Record<string, string | number | boolean | null>>;
    robustness: Array<Record<string, string | number | boolean | null>>;
    negative_control: Array<Record<string, string | number | null>>;
    figure: string;
  };
}

export interface EvaluationHistogramBucket {
  bucket: string;
  count: number;
}

export interface EvaluationDimensionStats {
  min: number | null;
  mean: number | null;
  max: number | null;
  std: number | null;
  histogram: EvaluationHistogramBucket[];
}

export interface ComputationalEvaluationBundle {
  model_summary: {
    loaded: boolean;
    config: Record<string, unknown>;
    n_samples_seen?: number | null;
    n_features?: number | null;
    valence_alpha?: number | null;
    valence_intercept?: number | null;
    arousal_alpha?: number | null;
    arousal_intercept?: number | null;
  };
  task1: {
    live_distribution: {
      count: number;
      valence: EvaluationDimensionStats;
      arousal: EvaluationDimensionStats;
      songs: Array<{
        id: string;
        title: string;
        artist: string;
        clip_window_label: string;
        valence: number;
        arousal: number;
        youtube_url: string;
      }>;
    };
    archived_summary: Array<Record<string, string | number | null>>;
    archived_extras: Array<Record<string, string | number | null>>;
    archived_binary: Array<Record<string, string | number | null>>;
    figure: string;
    unavailable_note: string;
  };
  centre_crop_sensitivity: {
    n_songs: number;
    mean_delta_valence: number;
    mean_delta_arousal: number;
    max_delta_valence: number;
    max_delta_arousal: number;
    rows: Array<{
      category: string;
      title: string;
      video_id: string;
      duration_sec: number;
      intro_window: string;
      intro_valence: number;
      intro_arousal: number;
      centre_window: string;
      centre_valence: number;
      centre_arousal: number;
      delta_valence: number;
      delta_arousal: number;
    }>;
  };
  task3b: {
    live_evaluations: Array<{
      goal: GoalType;
      goal_label: string;
      dimension: "valence" | "arousal";
      sign: number;
      mode: string;
      rule_verified: boolean;
      selected_candidate: TrackCandidate;
      decision: "adapt" | "abstain";
      selection_math: SelectionEvaluation["selection_math"];
      candidates: TrackCandidate[];
      excluded_candidates: TrackCandidate[];
    }>;
    archived_summary: Array<Record<string, string | number | null>>;
    figure: string;
    unavailable_note: string;
  };
  task4: {
    live_rho_grid: Array<{
      goal: GoalType;
      goal_label: string;
      rho: number;
      margin_mean: number;
      threshold_lambda: number;
      decision: "adapt" | "abstain";
      top_candidate_title: string;
      top_candidate_score: number;
      pool_mean_target: number;
    }>;
    recorded_sessions: {
      total_sessions: number;
      adapt_count: number;
      abstain_count: number;
      completed_reflections: number;
      by_goal: Record<string, { total: number; adapt: number; abstain: number }>;
      records: Array<{
        id: string;
        created_at: string;
        goal: GoalType;
        rho: number;
        scenario: string;
        decision: "adapt" | "abstain";
        margin_mean: number;
        threshold_lambda: number;
        selected_track_title: string | null;
        played_track_title: string | null;
        has_reflection: boolean;
        fit_rating: number | null;
      }>;
    };
    archived_rho_grid: Array<Record<string, string | number | boolean | null>>;
    archived_holm: Array<Record<string, string | number | null>>;
    archived_h3: Array<Record<string, string | number | boolean | null>>;
    archived_negative_control: Array<Record<string, string | number | null>>;
    figure: string;
    unavailable_note: string;
  };
  task2: ResearchBundle["task2"];
  task3a: ResearchBundle["task3a"];
  scope_boundary: {
    offline_research_only: string[];
    live_application_functionality: string[];
  };
}


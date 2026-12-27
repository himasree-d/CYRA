import type {
  AudioAnalysisResult,
  ComputationalEvaluationBundle,
  GoalType,
  JournalSummary,
  LibrarySong,
  ResearchBundle,
  SaveLibraryResponse,
  ScenarioType,
  SelectionEvaluation,
  SessionRecord,
} from "../types/cyra";

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json", ...(options?.headers ?? {}) },
    ...options,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || `Request failed (${res.status})`);
  }
  return res.json() as Promise<T>;
}

export interface CandidateInputPayload {
  id?: string;
  library_song_id?: string | null;
  source_type?: string;
  youtube_url?: string;
  video_id?: string;
  duration_sec_full?: number | null;
  clip_start_sec?: number;
  clip_end_sec?: number;
  clip_duration_sec?: number;
  clip_window_label?: string;
  extraction_mode?: string;
  title?: string;
  artist?: string;
  filename?: string;
  valence: number;
  arousal: number;
  device?: string;
}

export function validateYouTubeUrlClient(rawUrl: string): string | null {
  const url = rawUrl.trim();
  if (!url) return "Enter a YouTube URL.";
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return "URL must start with http:// or https://.";
    }
    const host = parsed.hostname.toLowerCase().replace(/^(www\.|m\.|music\.)/, "");
    if (!["youtube.com", "youtu.be", "youtube-nocookie.com"].includes(host)) {
      return "Must be a YouTube link (youtube.com, youtu.be, or music.youtube.com).";
    }
    const parts = parsed.pathname.split("/").filter(Boolean);
    let vid: string | null = null;
    if (host === "youtu.be") {
      vid = parts[0] ?? null;
    } else if (parsed.pathname === "/watch" || (!parts.length && parsed.searchParams.has("v"))) {
      vid = parsed.searchParams.get("v");
    } else if (parts.length >= 2 && ["shorts", "embed", "live", "v"].includes(parts[0])) {
      vid = parts[1];
    }
    if (!vid || !/^[A-Za-z0-9_-]{6,20}$/.test(vid)) {
      return "Missing or invalid YouTube video ID.";
    }
    return null;
  } catch {
    return "Invalid URL format.";
  }
}

export const api = {
  async analyzeAudio(file: File, title?: string, artist?: string): Promise<AudioAnalysisResult> {
    const form = new FormData();
    form.append("file", file);
    if (title) form.append("title", title);
    if (artist) form.append("artist", artist);

    const res = await fetch("/api/audio/analyze", {
      method: "POST",
      body: form,
    });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(text || `Audio analysis failed (${res.status})`);
    }
    return res.json() as Promise<AudioAnalysisResult>;
  },

  async analyzeYouTubeLink(
    url: string,
    startSec: number | null = null,
    durationSec = 30,
    forceReanalyze = false
  ): Promise<AudioAnalysisResult> {
    const res = await fetch("/api/youtube/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        url,
        start_sec: startSec,
        duration_sec: durationSec,
        force_reanalyze: forceReanalyze,
      }),
    });
    if (!res.ok) {
      let message = `YouTube analysis failed (${res.status})`;
      try {
        const parsed = (await res.json()) as { detail?: string };
        if (parsed.detail) message = parsed.detail;
      } catch {
        const text = await res.text();
        if (text) message = text;
      }
      throw new Error(message);
    }
    return res.json() as Promise<AudioAnalysisResult>;
  },

  getLibrary(query?: string) {
    const qs = query && query.trim() ? `?q=${encodeURIComponent(query.trim())}` : "";
    return request<{ songs: LibrarySong[]; count: number }>(`/api/library${qs}`);
  },

  saveToLibrary(
    song: {
      id?: string;
      video_id?: string | null;
      source_type?: string;
      title: string;
      artist: string;
      youtube_url: string;
      canonical_url?: string | null;
      duration_sec_full?: number | null;
      clip_start_sec?: number;
      clip_end_sec?: number;
      clip_duration_sec?: number;
      clip_window_label?: string;
      extraction_mode?: string;
      valence: number;
      arousal: number;
      score_source?: string;
      device?: string | null;
    },
    overwrite = false
  ) {
    return request<SaveLibraryResponse>("/api/library", {
      method: "POST",
      body: JSON.stringify({ ...song, overwrite }),
    });
  },

  deleteLibrarySong(songId: string) {
    return request<{ deleted: boolean; id: string }>(`/api/library/${encodeURIComponent(songId)}`, {
      method: "DELETE",
    });
  },

  startSession(payload: {
    pre_valence: number;
    pre_arousal: number;
    goal: GoalType;
    rho: number;
    scenario: ScenarioType;
    seed?: number;
    uploaded_candidates?: CandidateInputPayload[];
  }) {
    return request<{ session: SessionRecord; evaluation: SelectionEvaluation }>("/api/sessions", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  redrawSession(
    sessionId: string,
    scenario: ScenarioType,
    uploaded_candidates?: CandidateInputPayload[]
  ) {
    return request<{ session: SessionRecord; evaluation: SelectionEvaluation }>(
      `/api/sessions/${sessionId}/redraw?scenario=${encodeURIComponent(scenario)}`,
      {
        method: "POST",
        body: uploaded_candidates ? JSON.stringify({ uploaded_candidates }) : undefined,
      }
    );
  },

  chooseTrack(sessionId: string, trackId: string) {
    return request<{ session: SessionRecord }>(`/api/sessions/${sessionId}/track`, {
      method: "PATCH",
      body: JSON.stringify({ track_id: trackId }),
    });
  },

  submitReflection(
    sessionId: string,
    payload: {
      post_valence: number;
      post_arousal: number;
      fit_rating: number;
      reflection_note: string;
      played_track_id?: string | null;
    }
  ) {
    return request<{ session: SessionRecord }>(`/api/sessions/${sessionId}/reflect`, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  getJournal() {
    return request<JournalSummary>("/api/journal");
  },

  deleteSession(sessionId: string) {
    return request<{ deleted: boolean; id: string }>(`/api/sessions/${sessionId}`, {
      method: "DELETE",
    });
  },

  getResearch() {
    return request<ResearchBundle>("/api/research");
  },

  getEvaluation() {
    return request<ComputationalEvaluationBundle>("/api/evaluation");
  },
};


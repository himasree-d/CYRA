import { useEffect, useRef, useState } from "react";
import { AnimatePresence } from "framer-motion";
import { api, type CandidateInputPayload, validateYouTubeUrlClient } from "./api/client";
import { AmbientBackground } from "./components/AmbientBackground";
import { CheckInScreen } from "./components/CheckInScreen";
import { GoalScreen } from "./components/GoalScreen";
import { JournalView } from "./components/JournalView";
import { LibraryView } from "./components/LibraryView";
import { Navbar } from "./components/Navbar";
import { ReflectionScreen } from "./components/ReflectionScreen";
import { ResearchView } from "./components/ResearchView";
import { SelectionScreen } from "./components/SelectionScreen";
import { WelcomeScreen } from "./components/WelcomeScreen";
import type {
  AudioAnalysisResult,
  GoalType,
  LibrarySong,
  ScenarioType,
  SelectionEvaluation,
  SessionRecord,
  SessionStep,
  TrackCandidate,
  ViewTab,
  YouTubeLinkItem,
} from "./types/cyra";

function makeBlankYouTubeRow(): YouTubeLinkItem {
  return {
    localId: `ytrow-${Math.random().toString(36).slice(2, 10)}`,
    url: "",
    customStartSec: "",
    status: "waiting",
    error: null,
    result: null,
  };
}

function librarySongToResult(s: LibrarySong): AudioAnalysisResult {
  return {
    id: s.id,
    library_song_id: s.id,
    source_type: "youtube",
    youtube_url: s.youtube_url,
    canonical_url: s.canonical_url ?? undefined,
    video_id: s.video_id ?? undefined,
    duration_sec_full: s.duration_sec_full,
    clip_start_sec: s.clip_start_sec,
    clip_end_sec: s.clip_end_sec,
    clip_duration_sec: s.clip_duration_sec,
    clip_window_label: s.clip_window_label,
    extraction_mode: s.extraction_mode,
    already_in_library: true,
    reused_from_library: true,
    title: s.title,
    artist: s.artist,
    valence: s.predicted_valence,
    arousal: s.predicted_arousal,
    device: s.device ?? "cpu",
    score_source: "mert_ridge_predicted",
  };
}

function toCandidatePayload(t: AudioAnalysisResult): CandidateInputPayload {
  return {
    id: t.id,
    library_song_id: t.library_song_id ?? null,
    source_type: t.source_type,
    youtube_url: t.youtube_url,
    video_id: t.video_id,
    duration_sec_full: t.duration_sec_full,
    clip_start_sec: t.clip_start_sec,
    clip_end_sec: t.clip_end_sec,
    clip_duration_sec: t.clip_duration_sec,
    clip_window_label: t.clip_window_label,
    extraction_mode: t.extraction_mode,
    title: t.title,
    artist: t.artist,
    filename: t.filename,
    valence: t.valence,
    arousal: t.arousal,
    device: t.device,
  };
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ViewTab>("session");
  const [step, setStep] = useState<SessionStep>("welcome");

  const [preValence, setPreValence] = useState<number>(0.45);
  const [preArousal, setPreArousal] = useState<number>(0.35);
  const [goal, setGoal] = useState<GoalType>("calm");
  const [rho, setRho] = useState<number>(0.75);
  const [scenario, setScenario] = useState<ScenarioType>("random");

  const [youtubeLinks, setYoutubeLinks] = useState<YouTubeLinkItem[]>([makeBlankYouTubeRow()]);
  const [analyzingYouTube, setAnalyzingYouTube] = useState(false);
  const youtubeLinksRef = useRef<YouTubeLinkItem[]>(youtubeLinks);
  youtubeLinksRef.current = youtubeLinks;

  const [uploadedTracks, setUploadedTracks] = useState<AudioAnalysisResult[]>([]);
  const [localAudioUrls, setLocalAudioUrls] = useState<Record<string, string>>({});
  const [analyzingAudio, setAnalyzingAudio] = useState(false);

  const [librarySongs, setLibrarySongs] = useState<LibrarySong[]>([]);
  const [libraryLoading, setLibraryLoading] = useState(true);
  const [selectedLibraryIds, setSelectedLibraryIds] = useState<string[]>([]);
  const [savingLibraryId, setSavingLibraryId] = useState<string | null>(null);

  const [session, setSession] = useState<SessionRecord | null>(null);
  const [evaluation, setEvaluation] = useState<SelectionEvaluation | null>(null);
  const [activeTrackId, setActiveTrackId] = useState<string | null>(null);
  const [completedSession, setCompletedSession] = useState<SessionRecord | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refreshLibrary = async () => {
    try {
      setLibraryLoading(true);
      const res = await api.getLibrary();
      setLibrarySongs(res.songs);
    } catch {
      // Non-fatal on initial load
    } finally {
      setLibraryLoading(false);
    }
  };

  useEffect(() => {
    void refreshLibrary();
  }, []);

  const startFreshSession = () => {
    setSession(null);
    setEvaluation(null);
    setActiveTrackId(null);
    setCompletedSession(null);
    setError(null);
    setStep("checkin");
    setActiveTab("session");
  };

  const analyzeFiles = async (files: FileList): Promise<AudioAnalysisResult[]> => {
    setAnalyzingAudio(true);
    setError(null);
    const newlyAdded: AudioAnalysisResult[] = [];
    try {
      for (const file of Array.from(files)) {
        const result = await api.analyzeAudio(file);
        const objectUrl = URL.createObjectURL(file);
        newlyAdded.push(result);
        setLocalAudioUrls((prev) => ({ ...prev, [result.id]: objectUrl }));
      }
      setUploadedTracks((prev) => [...prev, ...newlyAdded]);
      return newlyAdded;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Audio analysis failed");
      return newlyAdded;
    } finally {
      setAnalyzingAudio(false);
    }
  };

  const collectAllRealTracks = (
    linksSnapshot: YouTubeLinkItem[],
    uploadsSnapshot: AudioAnalysisResult[],
    selectedLibIdsSnapshot: string[] = selectedLibraryIds,
    libSongsSnapshot: LibrarySong[] = librarySongs
  ): AudioAnalysisResult[] => {
    const out: AudioAnalysisResult[] = [];
    const seen = new Set<string>();
    for (const item of linksSnapshot) {
      if (item.status === "completed" && item.result) {
        const key = item.result.video_id ? `yt-${item.result.video_id}` : item.result.id;
        if (!seen.has(key)) {
          seen.add(key);
          out.push(item.result);
        }
      }
    }
    for (const t of uploadsSnapshot) {
      if (!seen.has(t.id)) {
        seen.add(t.id);
        out.push(t);
      }
    }
    for (const s of libSongsSnapshot) {
      if (selectedLibIdsSnapshot.includes(s.id)) {
        const key = s.video_id ? `yt-${s.video_id}` : s.id;
        if (!seen.has(key)) {
          seen.add(key);
          out.push(librarySongToResult(s));
        }
      }
    }
    return out;
  };

  const updateYouTubeRow = (localId: string, patch: Partial<YouTubeLinkItem>) => {
    setYoutubeLinks((prev) => {
      const next = prev.map((row) => (row.localId === localId ? { ...row, ...patch } : row));
      youtubeLinksRef.current = next;
      return next;
    });
  };

  const handleAddYouTubeRow = () => {
    setYoutubeLinks((prev) => {
      const next = [...prev, makeBlankYouTubeRow()];
      youtubeLinksRef.current = next;
      return next;
    });
  };

  const handleUpdateYouTubeUrl = (localId: string, url: string) => {
    updateYouTubeRow(localId, { url, status: "waiting", error: null, result: null });
  };

  const handleUpdateYouTubeStartSec = (localId: string, customStartSec: string) => {
    updateYouTubeRow(localId, { customStartSec, status: "waiting", error: null, result: null });
  };

  const handleRemoveYouTubeRow = (localId: string) => {
    setYoutubeLinks((prev) => {
      const filtered = prev.filter((r) => r.localId !== localId);
      const next = filtered.length > 0 ? filtered : [makeBlankYouTubeRow()];
      youtubeLinksRef.current = next;
      return next;
    });
  };

  const analyzeSingleYouTubeItem = async (item: YouTubeLinkItem, forceReanalyze = false) => {
    const trimmed = item.url.trim();
    const clientErr = validateYouTubeUrlClient(trimmed);
    if (clientErr) {
      updateYouTubeRow(item.localId, { status: "failed", error: clientErr, result: null });
      return;
    }

    const parsedStart =
      item.customStartSec.trim() !== "" && !Number.isNaN(Number(item.customStartSec))
        ? Math.max(0, Number(item.customStartSec))
        : null;

    updateYouTubeRow(item.localId, { status: "extracting", error: null, result: null });
    const stageTimer = window.setTimeout(() => {
      const current = youtubeLinksRef.current.find((r) => r.localId === item.localId);
      if (current && current.status === "extracting") {
        updateYouTubeRow(item.localId, { status: "analyzing" });
      }
    }, 3000);

    try {
      const res = await api.analyzeYouTubeLink(trimmed, parsedStart, 30, forceReanalyze);
      window.clearTimeout(stageTimer);
      updateYouTubeRow(item.localId, { status: "completed", error: null, result: res });
    } catch (err) {
      window.clearTimeout(stageTimer);
      updateYouTubeRow(item.localId, {
        status: "failed",
        error: err instanceof Error ? err.message : "YouTube extraction or prediction failed.",
        result: null,
      });
    }
  };

  const handleAnalyzeYouTubeLinks = async () => {
    const targets = youtubeLinksRef.current.filter(
      (r) => r.url.trim().length > 0 && r.status !== "completed"
    );
    if (targets.length === 0) return;

    setAnalyzingYouTube(true);
    setError(null);
    for (const item of targets) {
      updateYouTubeRow(item.localId, { status: "waiting", error: null });
    }
    try {
      for (const item of targets) {
        const latest = youtubeLinksRef.current.find((r) => r.localId === item.localId);
        if (!latest || !latest.url.trim()) continue;
        await analyzeSingleYouTubeItem(latest, false);
      }
    } finally {
      setAnalyzingYouTube(false);
    }
  };

  const handleRetryYouTubeLink = async (localId: string, forceReanalyze = false) => {
    const target = youtubeLinksRef.current.find((r) => r.localId === localId);
    if (!target) return;
    setAnalyzingYouTube(true);
    try {
      await analyzeSingleYouTubeItem(target, forceReanalyze);
    } finally {
      setAnalyzingYouTube(false);
    }
  };

  const handleSaveToLibrary = async (track: AudioAnalysisResult, overwrite = false) => {
    if (!track.youtube_url) return;
    setSavingLibraryId(track.id);
    setError(null);
    try {
      const res = await api.saveToLibrary(
        {
          id: track.id,
          video_id: track.video_id ?? null,
          source_type: track.source_type ?? "youtube",
          title: track.title,
          artist: track.artist,
          youtube_url: track.youtube_url,
          canonical_url: track.canonical_url ?? null,
          duration_sec_full: track.duration_sec_full ?? null,
          clip_start_sec: track.clip_start_sec ?? 0,
          clip_end_sec: track.clip_end_sec ?? 30,
          clip_duration_sec: track.clip_duration_sec ?? 30,
          clip_window_label: track.clip_window_label ?? "00:00–00:30",
          extraction_mode: track.extraction_mode ?? "centre_crop",
          valence: track.valence,
          arousal: track.arousal,
          score_source: track.score_source,
          device: track.device,
        },
        overwrite
      );
      await refreshLibrary();
      setSelectedLibraryIds((prev) =>
        prev.includes(res.song.id) ? prev : [...prev, res.song.id]
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save song to library");
    } finally {
      setSavingLibraryId(null);
    }
  };

  const handleSaveCandidateToLibrary = async (track: TrackCandidate) => {
    if (!track.youtube_url) return;
    setSavingLibraryId(track.id);
    setError(null);
    try {
      const res = await api.saveToLibrary({
        id: track.id,
        video_id: track.video_id ?? null,
        source_type: "youtube",
        title: track.title,
        artist: track.artist,
        youtube_url: track.youtube_url,
        duration_sec_full: track.duration_sec_full ?? null,
        clip_start_sec: track.clip_start_sec ?? 0,
        clip_end_sec: track.clip_end_sec ?? 30,
        clip_duration_sec: track.clip_duration_sec ?? 30,
        clip_window_label: track.clip_window_label ?? "00:00–00:30",
        extraction_mode: track.extraction_mode ?? "centre_crop",
        valence: track.predicted_valence ?? track.demo_valence,
        arousal: track.predicted_arousal ?? track.demo_arousal,
        score_source: track.score_source,
        device: track.device ?? "cpu",
      });
      await refreshLibrary();
      setSelectedLibraryIds((prev) =>
        prev.includes(res.song.id) ? prev : [...prev, res.song.id]
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save candidate to library");
    } finally {
      setSavingLibraryId(null);
    }
  };

  const handleToggleLibrarySong = (songId: string) => {
    setSelectedLibraryIds((prev) =>
      prev.includes(songId) ? prev.filter((id) => id !== songId) : [...prev, songId]
    );
  };

  const handleDeleteLibrarySong = async (songId: string) => {
    await api.deleteLibrarySong(songId);
    setSelectedLibraryIds((prev) => prev.filter((id) => id !== songId));
    await refreshLibrary();
  };

  const handleRemoveAnalyzedTrack = (track: AudioAnalysisResult) => {
    if (track.reused_from_library && track.library_song_id) {
      setSelectedLibraryIds((prev) => prev.filter((id) => id !== track.library_song_id));
    }
    if (track.source_type === "youtube") {
      setYoutubeLinks((prev) => {
        const remaining = prev.filter((r) => r.result?.id !== track.id);
        const next = remaining.length > 0 ? remaining : [makeBlankYouTubeRow()];
        youtubeLinksRef.current = next;
        return next;
      });
      if (track.id) {
        setSelectedLibraryIds((prev) => prev.filter((id) => id !== track.id));
      }
      return;
    }
    setUploadedTracks((prev) => prev.filter((t) => t.id !== track.id));
    setLocalAudioUrls((prev) => {
      const next = { ...prev };
      if (next[track.id]) {
        URL.revokeObjectURL(next[track.id]);
        delete next[track.id];
      }
      return next;
    });
  };

  const runSessionEvaluation = async (tracksList: AudioAnalysisResult[]) => {
    const res = await api.startSession({
      pre_valence: preValence,
      pre_arousal: preArousal,
      goal,
      rho,
      scenario,
      uploaded_candidates: tracksList.map(toCandidatePayload),
    });
    setSession(res.session);
    setEvaluation(res.evaluation);
    setActiveTrackId(res.evaluation.selected_track?.id ?? null);
    setCompletedSession(null);
    setStep("selection");
  };

  const handleEvaluateCandidates = async () => {
    try {
      setLoading(true);
      setError(null);
      await runSessionEvaluation(
        collectAllRealTracks(youtubeLinksRef.current, uploadedTracks)
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to evaluate candidate pool");
    } finally {
      setLoading(false);
    }
  };

  const handleUploadAndReevaluate = async (files: FileList) => {
    const added = await analyzeFiles(files);
    if (added.length === 0) return;
    const combinedUploads = [...uploadedTracks, ...added];
    try {
      setLoading(true);
      setError(null);
      await runSessionEvaluation(
        collectAllRealTracks(youtubeLinksRef.current, combinedUploads)
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to re-evaluate candidate pool");
    } finally {
      setLoading(false);
    }
  };

  const handleRedraw = async (nextScenario: ScenarioType) => {
    if (!session) return;
    try {
      setLoading(true);
      setError(null);
      const realTracks = collectAllRealTracks(youtubeLinksRef.current, uploadedTracks);
      const res = await api.redrawSession(
        session.id,
        nextScenario,
        realTracks.length > 0 ? realTracks.map(toCandidatePayload) : undefined
      );
      setScenario(nextScenario);
      setSession(res.session);
      setEvaluation(res.evaluation);
      setActiveTrackId(res.evaluation.selected_track?.id ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to redraw candidates");
    } finally {
      setLoading(false);
    }
  };

  const handleSelectTrack = async (track: TrackCandidate) => {
    if (!session) return;
    setActiveTrackId(track.id);
    try {
      const res = await api.chooseTrack(session.id, track.id);
      setSession(res.session);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update track choice");
    }
  };

  const handleSubmitReflection = async (payload: {
    post_valence: number;
    post_arousal: number;
    fit_rating: number;
    reflection_note: string;
  }) => {
    if (!session) return;
    try {
      setLoading(true);
      setError(null);
      const res = await api.submitReflection(session.id, {
        ...payload,
        played_track_id: activeTrackId ?? "__abstain__",
      });
      setCompletedSession(res.session);
      setSession(res.session);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save reflection");
    } finally {
      setLoading(false);
    }
  };

  const activeTrack =
    evaluation?.candidates.find((c) => c.id === activeTrackId) ??
    evaluation?.selected_track ??
    null;

  return (
    <div className="relative min-h-screen text-zinc-100">
      <AmbientBackground valence={preValence} arousal={preArousal} />

      <div className="relative z-10 flex min-h-screen flex-col">
        <Navbar
          activeTab={activeTab}
          onTabChange={setActiveTab}
          sessionStep={step}
          libraryCount={librarySongs.length}
        />

        <main className="mx-auto w-full max-w-5xl flex-1 px-5 py-8 sm:px-8">
          {error && (
            <div className="mb-6 rounded-2xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
              {error}
            </div>
          )}

          {activeTab === "session" && (
            <AnimatePresence mode="wait">
              {step === "welcome" && (
                <WelcomeScreen
                  key="welcome"
                  onStart={startFreshSession}
                  onOpenResearch={() => setActiveTab("research")}
                />
              )}

              {step === "checkin" && (
                <CheckInScreen
                  key="checkin"
                  valence={preValence}
                  arousal={preArousal}
                  onChange={(v, a) => {
                    setPreValence(v);
                    setPreArousal(a);
                  }}
                  onBack={() => setStep("welcome")}
                  onNext={() => setStep("goal")}
                />
              )}

              {step === "goal" && (
                <GoalScreen
                  key="goal"
                  valence={preValence}
                  arousal={preArousal}
                  goal={goal}
                  rho={rho}
                  scenario={scenario}
                  loading={loading}
                  analyzingAudio={analyzingAudio}
                  analyzingYouTube={analyzingYouTube}
                  savingLibraryId={savingLibraryId}
                  youtubeLinks={youtubeLinks}
                  uploadedTracks={uploadedTracks}
                  librarySongs={librarySongs}
                  selectedLibraryIds={selectedLibraryIds}
                  localAudioUrls={localAudioUrls}
                  onSelectGoal={setGoal}
                  onChangeRho={setRho}
                  onChangeScenario={setScenario}
                  onAddYouTubeRow={handleAddYouTubeRow}
                  onUpdateYouTubeUrl={handleUpdateYouTubeUrl}
                  onUpdateYouTubeStartSec={handleUpdateYouTubeStartSec}
                  onRemoveYouTubeRow={handleRemoveYouTubeRow}
                  onAnalyzeYouTubeLinks={() => {
                    void handleAnalyzeYouTubeLinks();
                  }}
                  onRetryYouTubeLink={(localId, force) => {
                    void handleRetryYouTubeLink(localId, force);
                  }}
                  onSaveToLibrary={(track, overwrite) => {
                    void handleSaveToLibrary(track, overwrite);
                  }}
                  onToggleLibrarySong={handleToggleLibrarySong}
                  onUploadFiles={(files) => {
                    void analyzeFiles(files);
                  }}
                  onRemoveAnalyzedTrack={handleRemoveAnalyzedTrack}
                  onBack={() => setStep("checkin")}
                  onSubmit={handleEvaluateCandidates}
                />
              )}

              {step === "selection" && evaluation && (
                <SelectionScreen
                  key="selection"
                  evaluation={evaluation}
                  activeTrackId={activeTrackId}
                  redrawing={loading}
                  analyzingAudio={analyzingAudio}
                  savingLibraryId={savingLibraryId}
                  librarySongs={librarySongs}
                  localAudioUrls={localAudioUrls}
                  onSelectTrack={handleSelectTrack}
                  onRedraw={handleRedraw}
                  onUploadAndReevaluate={(files) => {
                    void handleUploadAndReevaluate(files);
                  }}
                  onSaveTrackToLibrary={(track) => {
                    void handleSaveCandidateToLibrary(track);
                  }}
                  onBack={() => setStep("goal")}
                  onContinueToReflection={() => setStep("reflection")}
                />
              )}

              {step === "reflection" && session && (
                <ReflectionScreen
                  key="reflection"
                  session={session}
                  playedTrackTitle={activeTrack?.title ?? null}
                  playedTrackArtist={activeTrack?.artist ?? null}
                  playedTrackUrl={activeTrack?.youtube_url ?? null}
                  submitting={loading}
                  completedSession={completedSession}
                  onBack={() => setStep("selection")}
                  onSubmit={handleSubmitReflection}
                  onOpenJournal={() => setActiveTab("journal")}
                  onNewSession={startFreshSession}
                />
              )}
            </AnimatePresence>
          )}

          {activeTab === "library" && (
            <LibraryView
              songs={librarySongs}
              loading={libraryLoading}
              selectedIds={selectedLibraryIds}
              onToggleSelect={handleToggleLibrarySong}
              onClearSelection={() => setSelectedLibraryIds([])}
              onDeleteSong={handleDeleteLibrarySong}
              onStartSessionWithSelected={startFreshSession}
            />
          )}

          {activeTab === "journal" && <JournalView onStartSession={startFreshSession} />}

          {activeTab === "research" && <ResearchView />}
        </main>
      </div>
    </div>
  );
}


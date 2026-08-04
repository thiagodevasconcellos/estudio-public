import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type MouseEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";

type StemDecodeState = "pending" | "ready" | "error";
type StemRole =
  | "instrumental"
  | "vocals"
  | "drums"
  | "bass"
  | "guitar"
  | "keys"
  | "metronome"
  | "strings"
  | "other";

type SelectableStemRole = Exclude<StemRole, "metronome">;

type StemRoleDescriptor = {
  role: SelectableStemRole;
  label: string;
  shortLabel: string;
  sortOrder: number;
};

type StemAssetSource =
  | {
      kind: "file";
      file: File;
    }
  | {
      kind: "url";
      url: string;
    };

type ImportedStemAsset = {
  fileName: string;
  relativePath: string;
  source: StemAssetSource;
};

type WaveformPeaks = {
  upperPeaks: number[];
  lowerPeaks: number[];
  averages: number[];
  pointCount: number;
  durationSeconds: number | null;
  sampleRateHz: number | null;
};

type WaveformCacheManifest = {
  version: number;
  generatedAt: string;
  pointCount: number;
  stems: Record<string, WaveformPeaks>;
};

type StudioStem = {
  id: string;
  fileName: string;
  relativePath: string;
  label: string;
  role: StemRole;
  roleLabel: string;
  sortOrder: number;
  active: boolean;
  muted: boolean;
  soloed: boolean;
  volume: number;
  durationSeconds: number | null;
  sampleRateHz: number | null;
  decodeState: StemDecodeState;
  errorMessage: string | null;
  waveformPeaks: WaveformPeaks | null;
  waveformPath: string | null;
  waveformTracePath: string | null;
  peakCount: number;
};

type StemRuntime = {
  assetSource: StemAssetSource;
  cacheKey: string;
  buffer: AudioBuffer | null;
  playbackSource: AudioBufferSourceNode | null;
  gainNode: GainNode | null;
};

type CatalogSession = {
  videoId: string;
  watchedAt: string;
  watchTitle: string;
  trackId: string;
  trackTitle: string;
  slug: string;
  artist?: string | null;
  album?: string | null;
  artworkPath?: string | null;
  year?: number | null;
  bpm: number | null;
  key: string | null;
  durationSeconds: number | null;
  availableStems: string[];
  requestedStems: string[];
  files: {
    original: string | null;
    stems: Record<string, string>;
    metronome: Record<string, string>;
    analysis: Record<string, string>;
  };
};

type CatalogManifest = {
  generatedAt: string;
  windowHours: number;
  sessions: CatalogSession[];
};

type CatalogFolder = {
  id: string;
  name: string;
  sessions: CatalogSession[];
};

type TransportClock = {
  isPlaying: boolean;
  startedAtContextTime: number;
  startedOffsetSeconds: number;
  pausedAtSeconds: number;
};

type LoopPreset = {
  id: string;
  label: string;
  startSeconds: number;
  endSeconds: number;
  repeatCount: number;
  createdAt: string;
  updatedAt: string;
};

type PlaybackCue = {
  id: string;
  kind: "marker" | "region";
  label: string;
  startSeconds: number;
  endSeconds: number | null;
  createdAt: string;
  updatedAt: string;
};

type MixSnapshotStemState = {
  relativePath: string;
  active: boolean;
  muted: boolean;
  soloed: boolean;
  volume: number;
};

type MixSnapshot = {
  id: string;
  label: string;
  primaryStemRelativePath: string | null;
  stems: MixSnapshotStemState[];
  createdAt: string;
  updatedAt: string;
};

type AnnotationEditorDraft = {
  label?: string;
  startSeconds?: string;
  endSeconds?: string;
};

type LoopSchedulerState = {
  activePresetId: string | null;
  activePassCount: number;
  completedPresetIds: string[];
};

type LoopDragState = {
  handle: "start" | "end" | "range";
  pointerId: number;
  originClientX: number;
  originStartSeconds: number;
  originEndSeconds: number;
  waveformElement: HTMLButtonElement;
};

type TransportSelection = {
  startSeconds: number;
  endSeconds: number;
};

type TransportSelectionDragState = {
  pointerId: number;
  originClientX: number;
  originTimeSeconds: number;
  didMove: boolean;
  waveformElement: HTMLButtonElement;
  viewportStartSeconds: number;
  viewportDurationSeconds: number;
  durationSeconds: number;
};

type PlaybackCueDragState = {
  cueId: string;
  handle: "marker" | "start" | "end";
  pointerId: number;
  originClientX: number;
  didMove: boolean;
  waveformElement: HTMLButtonElement;
};

type AppScreen = "studio" | "playlist" | "library" | "markers";
type RepeatMode = "off" | "one" | "all";
type PlaybackItemSource = "queue" | "saved";
type DrawerLibraryTab = "playlists" | "albums" | "artists";
type DrawerSortMode = "recent" | "name";
type LibraryViewMode = "songs" | "albums" | "artists" | "playlists";
type PlaybackMixTagId = "vocals" | "guitar" | "bass" | "drums" | "keys" | "other";

type PlaylistItem = {
  id: string;
  sessionSlug: string;
  useSavedLoopAutomation: boolean;
  selectedStemRoles: SelectableStemRole[] | null;
  createdAt: string;
};

type SavedPlaylist = {
  id: string;
  name: string;
  items: PlaylistItem[];
  repeatEnabled: boolean;
  createdAt: string;
  updatedAt: string;
};

type SavedPlaylistsApiPayload = {
  playlists?: unknown[];
};

type StudioAuthUser = {
  email: string;
  displayName: string;
  role: "owner" | "guest";
  source: "robotineeko" | "estudio-demo";
};

type StudioAuthState = {
  authenticated: boolean;
  ownerEmail: string | null;
  loginHintEmail: string | null;
  demoEnabled: true;
  user: StudioAuthUser | null;
  session: {
    createdAt: number;
    expiresAt: number;
  } | null;
  error: string | null;
};

type SessionLoadOptions = {
  autoplay?: boolean;
  playlistItemId?: string | null;
  playbackItemSource?: PlaybackItemSource | null;
  useSavedLoopAutomation?: boolean;
  playlistStemRoles?: SelectableStemRole[] | null;
  preserveScreen?: boolean;
  preloadPlayback?: boolean;
};

type TimelineMarker = {
  id: string;
  timeSeconds: number;
  leftPercent: number;
  label: string | null;
  kind: "measure" | "beat" | "subdivision";
};

const WAVEFORM_WIDTH = 1000;
const WAVEFORM_HEIGHT = 92;
const WAVEFORM_POINTS = 1536;
const WAVEFORM_CACHE_FILE_NAME = "peaks.json";
const LAST_SESSION_STORAGE_KEY = "nara-estudio-last-session";
const PLAYLIST_STORAGE_KEY = "nara-estudio-playlist";
const SAVED_PLAYLISTS_STORAGE_KEY = "nara-estudio-saved-playlists";
const SAVED_PLAYLIST_SELECTION_STORAGE_KEY = "nara-estudio-selected-saved-playlist";
const METRONOME_ENABLED_STORAGE_KEY = "nara-estudio-metronome-enabled";
const SESSION_LOOP_PREFERENCES_STORAGE_KEY = "nara-estudio-session-loop-preferences";
const SAVED_LOOP_AUTOMATION_STORAGE_KEY = "nara-estudio-saved-loop-automation";
const SESSION_DISPLAY_STORAGE_KEY = "nara-estudio-session-display-metadata";
const DEFAULT_STEM_ROLES_STORAGE_KEY = "nara-estudio-default-stem-roles";
const COUNT_IN_ENABLED_STORAGE_KEY = "nara-estudio-count-in-enabled";
const MAGNET_ENABLED_STORAGE_KEY = "nara-estudio-magnet-enabled";
const LIBRARY_ACTIONS_VISIBLE_PLAYLIST_COUNT = 6;
const PLAYLIST_RENDER_BATCH_SIZE = 24;
const MIN_PLAYBACK_RATE = 0.5;
const MAX_PLAYBACK_RATE = 1.5;
const DEFAULT_GLOBAL_VOLUME = 1.35;
const MAX_GLOBAL_VOLUME = 2;
const DEFAULT_TRANSPORT_VIEWPORT_SECONDS = 36;
const MIN_TRANSPORT_VIEWPORT_SECONDS = 4;
const TRANSPORT_VIEWPORT_ZOOM_IN_FACTOR = 0.7;
const TRANSPORT_VIEWPORT_ZOOM_OUT_FACTOR = 1.45;
const LOOP_PRESET_STORAGE_KEY_PREFIX = "nara-estudio-loop-presets";
const PLAYBACK_CUE_STORAGE_KEY_PREFIX = "nara-estudio-playback-cues";
const MIX_SNAPSHOT_STORAGE_KEY_PREFIX = "nara-estudio-mix-snapshots";
const NAVIGATION_POINT_EPSILON_SECONDS = 0.05;
const SMART_END_ENERGY_FLOOR = 0.002;
const SMART_END_MIN_TRAILING_SILENCE_SECONDS = 1.2;
const SMART_END_PADDING_SECONDS = 0.12;
const SELECTABLE_STEM_ROLES = [
  "instrumental",
  "vocals",
  "drums",
  "bass",
  "guitar",
  "keys",
  "strings",
  "other",
] as const satisfies readonly SelectableStemRole[];
const PLAYBACK_MIX_TAGS = [
  { id: "vocals", label: "Vocal", roles: ["vocals"] },
  { id: "guitar", label: "Guitar", roles: ["guitar"] },
  { id: "bass", label: "Bass", roles: ["bass"] },
  { id: "drums", label: "Drums", roles: ["drums"] },
  { id: "keys", label: "Keys", roles: ["keys"] },
  { id: "other", label: "Other", roles: ["instrumental", "strings", "other"] },
] as const satisfies readonly {
  id: PlaybackMixTagId;
  label: string;
  roles: readonly SelectableStemRole[];
}[];
const PUBLIC_STUDIO_DEMO = import.meta.env.VITE_STUDIO_PUBLIC_DEMO === "1";
const PUBLIC_STUDIO_DEMO_EMAIL = "public-demo@estudio.local";
const PUBLIC_STUDIO_DEMO_STATE: StudioAuthState = {
  authenticated: true,
  ownerEmail: PUBLIC_STUDIO_DEMO_EMAIL,
  loginHintEmail: null,
  demoEnabled: true,
  user: {
    email: PUBLIC_STUDIO_DEMO_EMAIL,
    displayName: "Public Demo",
    role: "guest",
    source: "estudio-demo",
  },
  session: {
    createdAt: 0,
    expiresAt: 4102444800000,
  },
  error: null,
};

function clampNumber(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function formatDuration(value: number) {
  if (!Number.isFinite(value) || value < 0) {
    return "00:00";
  }

  const wholeSeconds = Math.floor(value);
  const minutes = Math.floor(wholeSeconds / 60);
  const seconds = wholeSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function slugify(value: string) {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}+/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function normalizeStorageOwnerEmail(value: string | null | undefined) {
  if (typeof value !== "string" || !value.trim()) {
    return null;
  }

  return value.trim().toLowerCase();
}

function buildUserScopedStorageKey(baseKey: string, ownerEmail: string | null | undefined) {
  const normalizedOwnerEmail = normalizeStorageOwnerEmail(ownerEmail);
  return normalizedOwnerEmail ? `${baseKey}:${normalizedOwnerEmail}` : baseKey;
}

function normalizeStemLabel(fileName: string) {
  return fileName
    .replace(/\.[a-z0-9]+$/i, "")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function classifyStemRole(fileName: string) {
  const normalized = normalizeStemLabel(fileName).toLowerCase();

  if (
    /\b(inst|instrumental|mix|master|backing|playback|accompaniment|music)\b/.test(
      normalized,
    )
  ) {
    return { role: "instrumental" as const, label: "Base instrumental", sortOrder: 0 };
  }
  if (
    /\b(vocal|vocals|voice|voices|voz|vozes|lead vocal|lead vocals|backing vocal|backing vocals|choir|choral|harmony|harmonies)\b/.test(
      normalized,
    )
  ) {
    return { role: "vocals" as const, label: "Vozes", sortOrder: 1 };
  }
  if (/\b(drum|drums|bateria|percussion|perc)\b/.test(normalized)) {
    return { role: "drums" as const, label: "Bateria e percussão", sortOrder: 2 };
  }
  if (/\b(bass|baixo)\b/.test(normalized)) {
    return { role: "bass" as const, label: "Baixo", sortOrder: 3 };
  }
  if (/\b(guitar|guitars|gtr|gtrs|guitarra|guitarras|violao|violoes)\b/.test(normalized)) {
    return { role: "guitar" as const, label: "Guitarras", sortOrder: 4 };
  }
  if (/\b(keys|keyboard|keyboards|piano|synth|synths|pad|pads|organ|organs|tecla|teclas)\b/.test(normalized)) {
    return { role: "keys" as const, label: "Teclas e synths", sortOrder: 5 };
  }
  if (/\b(metronome|click|metro)\b/.test(normalized)) {
    return { role: "metronome" as const, label: "Metronomo", sortOrder: 6 };
  }
  if (/\b(strings|violin|cello|orchestra|orchestral)\b/.test(normalized)) {
    return { role: "strings" as const, label: "Cordas", sortOrder: 7 };
  }
  if (/\b(other|extra|extras|fx|sfx|misc|miscellaneous|aux|auxiliary)\b/.test(normalized)) {
    return { role: "other" as const, label: "Outros", sortOrder: 8 };
  }

  return { role: "other" as const, label: "Outros", sortOrder: 8 };
}

function isSelectableStemRole(role: StemRole): role is SelectableStemRole {
  return role !== "metronome";
}

function getStemRoleDescriptor(role: SelectableStemRole): StemRoleDescriptor {
  switch (role) {
    case "instrumental":
      return { role, label: "Base instrumental", shortLabel: "Base", sortOrder: 0 };
    case "vocals":
      return { role, label: "Vozes", shortLabel: "Voz", sortOrder: 1 };
    case "drums":
      return { role, label: "Bateria e percussao", shortLabel: "Bateria", sortOrder: 2 };
    case "bass":
      return { role, label: "Baixo", shortLabel: "Baixo", sortOrder: 3 };
    case "guitar":
      return { role, label: "Guitarras", shortLabel: "Guitarra", sortOrder: 4 };
    case "keys":
      return { role, label: "Teclas e synths", shortLabel: "Teclas", sortOrder: 5 };
    case "strings":
      return { role, label: "Cordas", shortLabel: "Cordas", sortOrder: 7 };
    case "other":
      return { role, label: "Outros", shortLabel: "Other", sortOrder: 8 };
  }
}

function sortSelectableStemRoles(roles: SelectableStemRole[]) {
  return [...new Set(roles)].sort((left, right) => {
    const leftDescriptor = getStemRoleDescriptor(left);
    const rightDescriptor = getStemRoleDescriptor(right);
    if (leftDescriptor.sortOrder !== rightDescriptor.sortOrder) {
      return leftDescriptor.sortOrder - rightDescriptor.sortOrder;
    }
    return leftDescriptor.label.localeCompare(rightDescriptor.label, "pt-BR");
  });
}

function sanitizeSelectableStemRoles(candidate: unknown) {
  if (candidate === null || candidate === undefined) {
    return null;
  }

  if (!Array.isArray(candidate)) {
    return null;
  }

  const roles = candidate.filter(
    (role): role is SelectableStemRole =>
      typeof role === "string" &&
      SELECTABLE_STEM_ROLES.includes(role as SelectableStemRole),
  );
  return sortSelectableStemRoles(roles);
}

function normalizeStoredSelectableStemRoles(selectedStemRoles: SelectableStemRole[] | null) {
  if (!selectedStemRoles?.length) {
    return null;
  }

  return sortSelectableStemRoles(selectedStemRoles);
}

function getPlaybackMixTagIds(selectedStemRoles: SelectableStemRole[] | null) {
  if (!selectedStemRoles?.length) {
    return PLAYBACK_MIX_TAGS.map((descriptor) => descriptor.id);
  }

  const effectiveRoles = new Set<SelectableStemRole>(selectedStemRoles);

  return PLAYBACK_MIX_TAGS.filter((descriptor) =>
    descriptor.roles.some((role) => effectiveRoles.has(role)),
  ).map((descriptor) => descriptor.id);
}

function expandPlaybackMixTagIds(selectedTagIds: PlaybackMixTagId[]) {
  const selectedTagSet = new Set(selectedTagIds);
  const resolvedRoles = PLAYBACK_MIX_TAGS.flatMap((descriptor) =>
    selectedTagSet.has(descriptor.id) ? [...descriptor.roles] : [],
  );
  return sortSelectableStemRoles(resolvedRoles);
}

function buildStemId(relativePath: string) {
  return slugify(relativePath) || `stem-${Math.random().toString(36).slice(2, 10)}`;
}

function resolvePublicAssetUrl(relativePath: string) {
  const normalizedBase = import.meta.env.BASE_URL.endsWith("/")
    ? import.meta.env.BASE_URL
    : `${import.meta.env.BASE_URL}/`;
  return `${normalizedBase}${relativePath.replace(/^\/+/, "")}`;
}

function resolveStudioApiUrl(relativePath: string) {
  return resolvePublicAssetUrl(`api/${relativePath.replace(/^\/+/, "")}`);
}

function resolvePublicCatalogUrl() {
  return resolvePublicAssetUrl("library/catalog.json");
}

function buildStemAssetCacheKey(relativePath: string, source: StemAssetSource) {
  return source.kind === "url" ? relativePath : `${relativePath}:${source.file.name}:${source.file.size}`;
}

function isPromiseLike<T>(value: Promise<T> | T | null | undefined): value is Promise<T> {
  return Boolean(value) && typeof (value as Promise<T>).then === "function";
}

function buildPresetAssets(session: CatalogSession): ImportedStemAsset[] {
  const assets: ImportedStemAsset[] = [];

  const stemEntries = Object.entries(session.files.stems)
    .filter(([, relativePath]) => Boolean(relativePath))
    .sort(([leftStemName], [rightStemName]) => {
      const leftClassification = classifyStemRole(leftStemName);
      const rightClassification = classifyStemRole(rightStemName);
      if (leftClassification.sortOrder !== rightClassification.sortOrder) {
        return leftClassification.sortOrder - rightClassification.sortOrder;
      }
      return leftStemName.localeCompare(rightStemName, "pt-BR");
    });

  for (const [stemName, relativePath] of stemEntries) {
    assets.push({
      fileName: `${stemName}.m4a`,
      relativePath,
      source: {
        kind: "url",
        url: resolvePublicAssetUrl(relativePath),
      },
    });
  }

  const metronomePath = session.files.metronome.metronome;
  if (metronomePath) {
    assets.push({
      fileName: "metronome.m4a",
      relativePath: metronomePath,
      source: {
        kind: "url",
        url: resolvePublicAssetUrl(metronomePath),
      },
    });
  }

  return assets;
}

function deriveCatalogLocation(session: CatalogSession) {
  const sourcePath =
    session.files.original ??
    Object.values(session.files.stems).find((value) => Boolean(value)) ??
    session.slug;
  const segments = sourcePath.split("/").filter(Boolean);
  const libraryIndex = segments.indexOf("library");

  if (libraryIndex >= 0) {
    const root = segments[libraryIndex + 1] ?? "library";
    const sessionDirectory = segments[libraryIndex + 2] ?? session.slug;
    return {
      root,
      sessionDirectory,
      relativePath: `${root}/${sessionDirectory}`,
    };
  }

  return {
    root: "library",
    sessionDirectory: session.slug,
    relativePath: session.slug,
  };
}

function buildCatalogFolders(catalog: CatalogManifest | null) {
  if (!catalog?.sessions.length) {
    return [] satisfies CatalogFolder[];
  }

  const folders = new Map<string, CatalogFolder>();

  for (const session of catalog.sessions) {
    const location = deriveCatalogLocation(session);
    const currentFolder = folders.get(location.root);

    if (currentFolder) {
      currentFolder.sessions.push(session);
      continue;
    }

    folders.set(location.root, {
      id: location.root,
      name: location.root
        .split(/[-_]+/g)
        .filter(Boolean)
        .map((segment) => segment[0]?.toUpperCase() + segment.slice(1))
        .join(" "),
      sessions: [session],
    });
  }

  return [...folders.values()]
    .sort((left, right) => left.name.localeCompare(right.name, "pt-BR"))
    .map((folder) => ({
      ...folder,
      sessions: [...folder.sessions].sort((left, right) => {
        return deriveCatalogLocation(left).sessionDirectory.localeCompare(
          deriveCatalogLocation(right).sessionDirectory,
          "pt-BR",
        );
      }),
    }));
}

function sortStems(stems: StudioStem[]) {
  return [...stems].sort((left, right) => {
    if (left.sortOrder !== right.sortOrder) {
      return left.sortOrder - right.sortOrder;
    }
    return left.label.localeCompare(right.label, "pt-BR");
  });
}

function isMetronomeStem(stem: StudioStem) {
  return stem.role === "metronome";
}

function getMetronomeStem(stems: StudioStem[]) {
  return stems.find((stem) => isMetronomeStem(stem)) ?? null;
}

function getVisibleStems(stems: StudioStem[]) {
  return stems.filter((stem) => !isMetronomeStem(stem));
}

function getSelectedStemRolesFromStems(stems: StudioStem[]) {
  const selectedStemRoles = getVisibleStems(stems).reduce<SelectableStemRole[]>(
    (roles, stem) => {
      if (stem.active && isSelectableStemRole(stem.role)) {
        roles.push(stem.role);
      }
      return roles;
    },
    [],
  );
  return sortSelectableStemRoles(selectedStemRoles);
}

function getSelectableStemRolesForSession(session: CatalogSession | null) {
  if (!session) {
    return [] satisfies StemRoleDescriptor[];
  }

  const descriptors = new Map<SelectableStemRole, StemRoleDescriptor>();
  for (const asset of buildPresetAssets(session)) {
    const classification = classifyStemRole(asset.fileName);
    if (!isSelectableStemRole(classification.role)) {
      continue;
    }

    descriptors.set(classification.role, getStemRoleDescriptor(classification.role));
  }

  return [...descriptors.values()].sort((left, right) => {
    if (left.sortOrder !== right.sortOrder) {
      return left.sortOrder - right.sortOrder;
    }
    return left.label.localeCompare(right.label, "pt-BR");
  });
}

function getAllSelectableStemRolesForSession(session: CatalogSession | null) {
  return getSelectableStemRolesForSession(session).map((descriptor) => descriptor.role);
}

function getDefaultPlaylistStemRoles(session: CatalogSession | null) {
  const availableRoles = getAllSelectableStemRolesForSession(session);
  if (!availableRoles.length) {
    return [] satisfies SelectableStemRole[];
  }

  return sortSelectableStemRoles(availableRoles);
}

function resolvePreferredStemRolesForSession(
  session: CatalogSession | null,
  preferredStemRoles: SelectableStemRole[] | null,
) {
  if (!preferredStemRoles?.length) {
    return getDefaultPlaylistStemRoles(session);
  }

  const availableRoles = getAllSelectableStemRolesForSession(session);
  if (!availableRoles.length) {
    return [] satisfies SelectableStemRole[];
  }

  const preferredRoleSet = new Set(preferredStemRoles);
  const matchingRoles = availableRoles.filter((role) => preferredRoleSet.has(role));
  return matchingRoles.length
    ? sortSelectableStemRoles(matchingRoles)
    : getDefaultPlaylistStemRoles(session);
}

function formatPlaylistStemRolesSummary(
  selectedStemRoles: SelectableStemRole[],
  availableStemRoles: StemRoleDescriptor[],
) {
  if (!selectedStemRoles.length) {
    return "sem instrumentos";
  }

  if (selectedStemRoles.length === availableStemRoles.length) {
    return "todos os instrumentos";
  }

  return selectedStemRoles
    .map((role) => getStemRoleDescriptor(role).shortLabel)
    .join(" + ");
}

function formatStoredStemRolesSummary(selectedStemRoles: SelectableStemRole[] | null) {
  if (!selectedStemRoles?.length) {
    return "todos os instrumentos";
  }

  return selectedStemRoles.map((role) => getStemRoleDescriptor(role).shortLabel).join(" + ");
}

function choosePrimaryStemId(stems: StudioStem[]) {
  return (
    stems.find((stem) => !isMetronomeStem(stem) && stem.role === "instrumental")?.id ??
    stems.find((stem) => !isMetronomeStem(stem))?.id ??
    null
  );
}

function formatCatalogTimestamp(value: string | null) {
  if (!value) {
    return "sincronizacao local";
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "sincronizacao local";
  }

  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(date);
}

type WaveformSummary = {
  peaks: WaveformPeaks;
  envelopePath: string | null;
  tracePath: string | null;
  peakCount: number;
};

function buildWaveformSummaryFromPeaks(peaks: WaveformPeaks): WaveformSummary {
  const middle = WAVEFORM_HEIGHT / 2;
  const amplitude = middle - 4;
  const top = peaks.upperPeaks.map((peak, index) => {
    const x = (index / Math.max(peaks.upperPeaks.length - 1, 1)) * WAVEFORM_WIDTH;
    const y = middle - peak * amplitude;
    return `${x.toFixed(2)},${y.toFixed(2)}`;
  });
  const bottom = [...peaks.lowerPeaks].reverse().map((peak, reverseIndex) => {
    const index = peaks.lowerPeaks.length - 1 - reverseIndex;
    const x = (index / Math.max(peaks.lowerPeaks.length - 1, 1)) * WAVEFORM_WIDTH;
    const y = middle - peak * amplitude;
    return `${x.toFixed(2)},${y.toFixed(2)}`;
  });
  const trace = peaks.averages.map((average, index) => {
    const x = (index / Math.max(peaks.averages.length - 1, 1)) * WAVEFORM_WIDTH;
    const y = middle - average * amplitude;
    return `${x.toFixed(2)},${y.toFixed(2)}`;
  });

  return {
    peaks,
    envelopePath: top.length ? `M ${top.join(" L ")} L ${bottom.join(" L ")} Z` : null,
    tracePath: trace.length ? `M ${trace.join(" L ")}` : null,
    peakCount: peaks.pointCount,
  };
}

function buildWaveformSummary(buffer: AudioBuffer, points = WAVEFORM_POINTS): WaveformSummary {
  const sampleLength = Math.max(1, Math.floor(buffer.length / points));
  const upperPeaks: number[] = [];
  const lowerPeaks: number[] = [];
  const averages: number[] = [];

  for (let pointIndex = 0; pointIndex < points; pointIndex += 1) {
    const start = pointIndex * sampleLength;
    const end = Math.min(buffer.length, start + sampleLength);
    let maxSample = Number.NEGATIVE_INFINITY;
    let minSample = Number.POSITIVE_INFINITY;
    let total = 0;
    let count = 0;

    for (let channelIndex = 0; channelIndex < buffer.numberOfChannels; channelIndex += 1) {
      const channel = buffer.getChannelData(channelIndex);
      for (let sampleIndex = start; sampleIndex < end; sampleIndex += 1) {
        const value = channel[sampleIndex] ?? 0;
        maxSample = Math.max(maxSample, value);
        minSample = Math.min(minSample, value);
        total += value;
        count += 1;
      }
    }

    if (!Number.isFinite(maxSample) || !Number.isFinite(minSample) || count === 0) {
      upperPeaks.push(0);
      lowerPeaks.push(0);
      averages.push(0);
      continue;
    }

    upperPeaks.push(clampNumber(maxSample, 0, 1));
    lowerPeaks.push(clampNumber(minSample, -1, 0));
    averages.push(clampNumber(total / count, -1, 1));
  }

  return buildWaveformSummaryFromPeaks({
    upperPeaks,
    lowerPeaks,
    averages,
    pointCount: upperPeaks.length,
    durationSeconds: buffer.duration,
    sampleRateHz: buffer.sampleRate,
  });
}

function sanitizeWaveformPeaks(source: WaveformPeaks | null | undefined) {
  if (!source) {
    return null;
  }

  const pointCount = Math.min(
    source.pointCount || 0,
    source.upperPeaks.length,
    source.lowerPeaks.length,
    source.averages.length,
  );

  if (!pointCount) {
    return null;
  }

  return {
    upperPeaks: source.upperPeaks
      .slice(0, pointCount)
      .map((value) => clampNumber(Number(value) || 0, 0, 1)),
    lowerPeaks: source.lowerPeaks
      .slice(0, pointCount)
      .map((value) => clampNumber(Number(value) || 0, -1, 0)),
    averages: source.averages
      .slice(0, pointCount)
      .map((value) => clampNumber(Number(value) || 0, -1, 1)),
    pointCount,
    durationSeconds:
      typeof source.durationSeconds === "number" && Number.isFinite(source.durationSeconds)
        ? source.durationSeconds
        : null,
    sampleRateHz:
      typeof source.sampleRateHz === "number" && Number.isFinite(source.sampleRateHz)
        ? source.sampleRateHz
        : null,
  } satisfies WaveformPeaks;
}

function getWaveformPointEnergy(peaks: WaveformPeaks, pointIndex: number) {
  return Math.max(
    Math.abs(peaks.upperPeaks[pointIndex] ?? 0),
    Math.abs(peaks.lowerPeaks[pointIndex] ?? 0),
    Math.abs(peaks.averages[pointIndex] ?? 0),
  );
}

function resolveWaveformSmartEndSeconds(peaks: WaveformPeaks | null) {
  if (!peaks?.pointCount || !peaks.durationSeconds || peaks.durationSeconds <= 0) {
    return peaks?.durationSeconds ?? null;
  }

  const secondsPerPoint = peaks.durationSeconds / peaks.pointCount;
  if (!Number.isFinite(secondsPerPoint) || secondsPerPoint <= 0) {
    return peaks.durationSeconds;
  }

  const minimumTrailingSilencePoints = Math.max(
    2,
    Math.round(SMART_END_MIN_TRAILING_SILENCE_SECONDS / secondsPerPoint),
  );
  let trailingSilentPoints = 0;

  for (let pointIndex = peaks.pointCount - 1; pointIndex >= 0; pointIndex -= 1) {
    if (getWaveformPointEnergy(peaks, pointIndex) <= SMART_END_ENERGY_FLOOR) {
      trailingSilentPoints += 1;
      continue;
    }
    break;
  }

  if (
    trailingSilentPoints < minimumTrailingSilencePoints ||
    trailingSilentPoints >= peaks.pointCount - 1
  ) {
    return peaks.durationSeconds;
  }

  const audiblePointCount = Math.max(1, peaks.pointCount - trailingSilentPoints);
  const paddingPoints = Math.max(1, Math.round(SMART_END_PADDING_SECONDS / secondsPerPoint));
  const paddedPointCount = Math.min(peaks.pointCount, audiblePointCount + paddingPoints);

  return clampNumber(
    paddedPointCount * secondsPerPoint,
    secondsPerPoint,
    peaks.durationSeconds,
  );
}

function trimWaveformPeaksToDuration(
  peaks: WaveformPeaks | null,
  durationSeconds: number | null,
) {
  if (
    !peaks ||
    !peaks.pointCount ||
    !peaks.durationSeconds ||
    !durationSeconds ||
    durationSeconds >= peaks.durationSeconds - NAVIGATION_POINT_EPSILON_SECONDS
  ) {
    return peaks;
  }

  const trimmedPointCount = Math.max(
    1,
    Math.min(
      peaks.pointCount,
      Math.ceil((durationSeconds / peaks.durationSeconds) * peaks.pointCount),
    ),
  );
  if (trimmedPointCount >= peaks.pointCount) {
    return peaks;
  }

  return {
    upperPeaks: peaks.upperPeaks.slice(0, trimmedPointCount),
    lowerPeaks: peaks.lowerPeaks.slice(0, trimmedPointCount),
    averages: peaks.averages.slice(0, trimmedPointCount),
    pointCount: trimmedPointCount,
    durationSeconds,
    sampleRateHz: peaks.sampleRateHz,
  } satisfies WaveformPeaks;
}

function buildStemWaveformPresentation(peaks: WaveformPeaks | null) {
  if (!peaks) {
    return {
      durationSeconds: null,
      summary: null,
    };
  }

  const effectiveDurationSeconds =
    resolveWaveformSmartEndSeconds(peaks) ?? peaks.durationSeconds ?? null;
  const displayPeaks = trimWaveformPeaksToDuration(peaks, effectiveDurationSeconds);

  return {
    durationSeconds: effectiveDurationSeconds,
    summary: displayPeaks ? buildWaveformSummaryFromPeaks(displayPeaks) : null,
  };
}

function combineWaveformPeaks(peaksCollection: WaveformPeaks[]) {
  if (!peaksCollection.length) {
    return null;
  }

  const pointCount = Math.min(...peaksCollection.map((peaks) => peaks.pointCount));
  if (!pointCount) {
    return null;
  }

  const upperPeaks: number[] = [];
  const lowerPeaks: number[] = [];
  const averages: number[] = [];
  const energyScale = Math.max(1, Math.sqrt(peaksCollection.length));

  for (let pointIndex = 0; pointIndex < pointCount; pointIndex += 1) {
    let upperTotal = 0;
    let lowerTotal = 0;
    let averageTotal = 0;

    for (const peaks of peaksCollection) {
      upperTotal += peaks.upperPeaks[pointIndex] ?? 0;
      lowerTotal += Math.abs(peaks.lowerPeaks[pointIndex] ?? 0);
      averageTotal += peaks.averages[pointIndex] ?? 0;
    }

    upperPeaks.push(clampNumber(upperTotal / energyScale, 0, 1));
    lowerPeaks.push(clampNumber(-(lowerTotal / energyScale), -1, 0));
    averages.push(clampNumber(averageTotal / energyScale, -1, 1));
  }

  return {
    upperPeaks,
    lowerPeaks,
    averages,
    pointCount,
    durationSeconds: peaksCollection.reduce((longest, peaks) => {
      if (!peaks.durationSeconds) {
        return longest;
      }
      return Math.max(longest, peaks.durationSeconds);
    }, 0) || null,
    sampleRateHz:
      peaksCollection.find(
        (peaks) => typeof peaks.sampleRateHz === "number" && Number.isFinite(peaks.sampleRateHz),
      )?.sampleRateHz ?? null,
  } satisfies WaveformPeaks;
}

function buildSessionWaveformCacheUrl(session: CatalogSession) {
  const location = deriveCatalogLocation(session);
  return resolvePublicAssetUrl(`library/${location.relativePath}/${WAVEFORM_CACHE_FILE_NAME}`);
}

function buildTransportWaveformSummary(stems: StudioStem[]) {
  const peaksCollection = stems
    .filter((stem) => isStemIncludedInMix(stem, stems))
    .map((stem) => trimWaveformPeaksToDuration(stem.waveformPeaks, stem.durationSeconds))
    .filter((peaks): peaks is WaveformPeaks => Boolean(peaks));

  const combinedPeaks = combineWaveformPeaks(peaksCollection);
  return combinedPeaks ? buildWaveformSummaryFromPeaks(combinedPeaks) : null;
}

function computeTransportDuration(stems: StudioStem[]) {
  return stems.reduce((longest, stem) => {
    if (
      stem.decodeState !== "ready" ||
      !stem.durationSeconds ||
      !isStemIncludedInMix(stem, stems)
    ) {
      return longest;
    }
    return Math.max(longest, stem.durationSeconds);
  }, 0);
}

function percentageFromTime(currentTime: number, durationSeconds: number) {
  if (!Number.isFinite(durationSeconds) || durationSeconds <= 0) {
    return 0;
  }

  return clampNumber((currentTime / durationSeconds) * 100, 0, 100);
}

function clampTransportViewportSeconds(viewportSeconds: number, durationSeconds: number) {
  if (!Number.isFinite(durationSeconds) || durationSeconds <= 0) {
    return DEFAULT_TRANSPORT_VIEWPORT_SECONDS;
  }

  const minimumViewportSeconds = Math.min(MIN_TRANSPORT_VIEWPORT_SECONDS, durationSeconds);
  return clampNumber(viewportSeconds, minimumViewportSeconds, durationSeconds);
}

function getDefaultTransportViewportSeconds(durationSeconds: number) {
  if (!Number.isFinite(durationSeconds) || durationSeconds <= 0) {
    return DEFAULT_TRANSPORT_VIEWPORT_SECONDS;
  }

  return clampTransportViewportSeconds(
    Math.min(DEFAULT_TRANSPORT_VIEWPORT_SECONDS, durationSeconds),
    durationSeconds,
  );
}

function getTransportViewportRange(
  currentTimeSeconds: number,
  durationSeconds: number,
  viewportSeconds: number,
) {
  if (!Number.isFinite(durationSeconds) || durationSeconds <= 0) {
    return {
      startSeconds: 0,
      endSeconds: 0,
      durationSeconds: 0,
    };
  }

  const clampedViewportSeconds = clampTransportViewportSeconds(viewportSeconds, durationSeconds);
  if (clampedViewportSeconds >= durationSeconds) {
    return {
      startSeconds: 0,
      endSeconds: durationSeconds,
      durationSeconds,
    };
  }

  const maximumStartSeconds = Math.max(0, durationSeconds - clampedViewportSeconds);
  const startSeconds = clampNumber(
    currentTimeSeconds - clampedViewportSeconds / 2,
    0,
    maximumStartSeconds,
  );
  return {
    startSeconds,
    endSeconds: startSeconds + clampedViewportSeconds,
    durationSeconds: clampedViewportSeconds,
  };
}

function percentageFromViewportTime(
  timeSeconds: number,
  viewportStartSeconds: number,
  viewportDurationSeconds: number,
) {
  if (!Number.isFinite(viewportDurationSeconds) || viewportDurationSeconds <= 0) {
    return 0;
  }

  return clampNumber(
    ((timeSeconds - viewportStartSeconds) / viewportDurationSeconds) * 100,
    0,
    100,
  );
}

function percentageFromViewportSpan(spanSeconds: number, viewportDurationSeconds: number) {
  if (!Number.isFinite(viewportDurationSeconds) || viewportDurationSeconds <= 0) {
    return 0;
  }

  return clampNumber((spanSeconds / viewportDurationSeconds) * 100, 0, 100);
}

function buildViewportRegionStyle(
  startSeconds: number,
  endSeconds: number,
  viewportStartSeconds: number,
  viewportEndSeconds: number,
  viewportDurationSeconds: number,
) {
  const clippedStartSeconds = Math.max(startSeconds, viewportStartSeconds);
  const clippedEndSeconds = Math.min(endSeconds, viewportEndSeconds);
  if (clippedEndSeconds <= clippedStartSeconds) {
    return null;
  }

  return {
    left: `${percentageFromViewportTime(
      clippedStartSeconds,
      viewportStartSeconds,
      viewportDurationSeconds,
    )}%`,
    width: `max(${percentageFromViewportSpan(
      clippedEndSeconds - clippedStartSeconds,
      viewportDurationSeconds,
    )}%, 2px)`,
  };
}

function decodeErrorMessage(error: unknown) {
  if (error instanceof Error && error.message.trim()) {
    return error.message.trim();
  }
  return "Nao consegui decodificar este audio no navegador.";
}

function formatPlaybackRate(value: number) {
  return `${value.toFixed(2).replace(/\.?0+$/, "")}x`;
}

function formatEditorSecondsValue(value: number | null | undefined) {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return "";
  }

  return value.toFixed(2).replace(/\.?0+$/, "");
}

function parseEditorSecondsValue(value: string) {
  const normalizedValue = value.trim().replace(",", ".");
  if (!normalizedValue) {
    return null;
  }

  const parsed = Number.parseFloat(normalizedValue);
  return Number.isFinite(parsed) ? parsed : null;
}

function clampRepeatCount(value: number) {
  return Math.max(1, Math.floor(Number.isFinite(value) ? value : 1));
}

function buildLoopPresetId() {
  return `ab-${Math.random().toString(36).slice(2, 10)}`;
}

function buildLoopPresetLabel(index: number) {
  return `AB ${String(index + 1).padStart(2, "0")}`;
}

function buildPlaylistItemId() {
  return `set-${Math.random().toString(36).slice(2, 10)}`;
}

function buildSavedPlaylistId() {
  return `lib-${Math.random().toString(36).slice(2, 10)}`;
}

function buildPlaybackCueId() {
  return `cue-${Math.random().toString(36).slice(2, 10)}`;
}

function buildMixSnapshotId() {
  return `snap-${Math.random().toString(36).slice(2, 10)}`;
}

function buildLoopPresetStorageKey(
  sessionIdentity: string,
  ownerEmail: string | null | undefined,
) {
  return buildUserScopedStorageKey(`${LOOP_PRESET_STORAGE_KEY_PREFIX}:${sessionIdentity}`, ownerEmail);
}

function buildPlaybackCueStorageKey(
  sessionIdentity: string,
  ownerEmail: string | null | undefined,
) {
  return buildUserScopedStorageKey(
    `${PLAYBACK_CUE_STORAGE_KEY_PREFIX}:${sessionIdentity}`,
    ownerEmail,
  );
}

function buildMixSnapshotStorageKey(
  sessionIdentity: string,
  ownerEmail: string | null | undefined,
) {
  return buildUserScopedStorageKey(
    `${MIX_SNAPSHOT_STORAGE_KEY_PREFIX}:${sessionIdentity}`,
    ownerEmail,
  );
}

function buildMixSnapshotLabel(index: number) {
  return `Snapshot ${String(index + 1).padStart(2, "0")}`;
}

function sortLoopPresets(loopPresets: LoopPreset[]) {
  return [...loopPresets].sort((left, right) => {
    if (left.startSeconds !== right.startSeconds) {
      return left.startSeconds - right.startSeconds;
    }

    if (left.endSeconds !== right.endSeconds) {
      return left.endSeconds - right.endSeconds;
    }

    return left.label.localeCompare(right.label, "pt-BR");
  });
}

function sortPlaybackCues(playbackCues: PlaybackCue[]) {
  return [...playbackCues].sort((left, right) => {
    if (left.startSeconds !== right.startSeconds) {
      return left.startSeconds - right.startSeconds;
    }

    const leftEnd = left.endSeconds ?? left.startSeconds;
    const rightEnd = right.endSeconds ?? right.startSeconds;
    if (leftEnd !== rightEnd) {
      return leftEnd - rightEnd;
    }

    if (left.kind !== right.kind) {
      return left.kind.localeCompare(right.kind, "pt-BR");
    }

    return left.label.localeCompare(right.label, "pt-BR");
  });
}

function sortMixSnapshots(mixSnapshots: MixSnapshot[]) {
  return [...mixSnapshots].sort((left, right) => {
    const leftUpdatedAt = Date.parse(left.updatedAt);
    const rightUpdatedAt = Date.parse(right.updatedAt);
    if (Number.isFinite(leftUpdatedAt) && Number.isFinite(rightUpdatedAt) && leftUpdatedAt !== rightUpdatedAt) {
      return rightUpdatedAt - leftUpdatedAt;
    }

    return left.label.localeCompare(right.label, "pt-BR");
  });
}

function sanitizeLoopPreset(candidate: unknown) {
  if (!candidate || typeof candidate !== "object") {
    return null;
  }

  const loopPreset = candidate as Partial<LoopPreset>;
  const startSeconds = Number(loopPreset.startSeconds);
  const endSeconds = Number(loopPreset.endSeconds);

  if (!Number.isFinite(startSeconds) || !Number.isFinite(endSeconds) || endSeconds <= startSeconds) {
    return null;
  }

  return {
    id:
      typeof loopPreset.id === "string" && loopPreset.id.trim()
        ? loopPreset.id
        : buildLoopPresetId(),
    label:
      typeof loopPreset.label === "string" && loopPreset.label.trim()
        ? loopPreset.label.trim()
        : buildLoopPresetLabel(0),
    startSeconds,
    endSeconds,
    repeatCount: clampRepeatCount(Number(loopPreset.repeatCount)),
    createdAt:
      typeof loopPreset.createdAt === "string" && loopPreset.createdAt.trim()
        ? loopPreset.createdAt
        : new Date(0).toISOString(),
    updatedAt:
      typeof loopPreset.updatedAt === "string" && loopPreset.updatedAt.trim()
        ? loopPreset.updatedAt
        : new Date(0).toISOString(),
  } satisfies LoopPreset;
}

function sanitizePlaybackCue(candidate: unknown) {
  if (!candidate || typeof candidate !== "object") {
    return null;
  }

  const playbackCue = candidate as Partial<PlaybackCue>;
  const kind = playbackCue.kind === "region" ? "region" : playbackCue.kind === "marker" ? "marker" : null;
  const startSeconds = Number(playbackCue.startSeconds);
  const rawEndSeconds = Number(playbackCue.endSeconds);

  if (!kind || !Number.isFinite(startSeconds)) {
    return null;
  }

  const endSeconds =
    kind === "region" && Number.isFinite(rawEndSeconds) && rawEndSeconds > startSeconds
      ? rawEndSeconds
      : kind === "marker"
        ? null
        : null;

  if (kind === "region" && endSeconds === null) {
    return null;
  }

  return {
    id:
      typeof playbackCue.id === "string" && playbackCue.id.trim()
        ? playbackCue.id
        : buildPlaybackCueId(),
    kind,
    label:
      typeof playbackCue.label === "string" && playbackCue.label.trim()
        ? playbackCue.label.trim()
        : kind === "marker"
          ? "Marca 01"
          : "Regiao 01",
    startSeconds,
    endSeconds,
    createdAt:
      typeof playbackCue.createdAt === "string" && playbackCue.createdAt.trim()
        ? playbackCue.createdAt
        : new Date(0).toISOString(),
    updatedAt:
      typeof playbackCue.updatedAt === "string" && playbackCue.updatedAt.trim()
        ? playbackCue.updatedAt
        : new Date(0).toISOString(),
  } satisfies PlaybackCue;
}

function sanitizeMixSnapshotStemState(candidate: unknown) {
  if (!candidate || typeof candidate !== "object") {
    return null;
  }

  const mixSnapshotStemState = candidate as Partial<MixSnapshotStemState>;
  if (
    typeof mixSnapshotStemState.relativePath !== "string" ||
    !mixSnapshotStemState.relativePath.trim()
  ) {
    return null;
  }

  return {
    relativePath: mixSnapshotStemState.relativePath.trim(),
    active: Boolean(mixSnapshotStemState.active),
    muted: Boolean(mixSnapshotStemState.muted),
    soloed: Boolean(mixSnapshotStemState.soloed),
    volume: clampNumber(Number(mixSnapshotStemState.volume) || 0, 0, 1),
  } satisfies MixSnapshotStemState;
}

function sanitizeMixSnapshot(candidate: unknown) {
  if (!candidate || typeof candidate !== "object") {
    return null;
  }

  const mixSnapshot = candidate as Partial<MixSnapshot>;
  const sanitizedStemStates = (Array.isArray(mixSnapshot.stems) ? mixSnapshot.stems : [])
    .map((stemState) => sanitizeMixSnapshotStemState(stemState))
    .filter((stemState): stemState is MixSnapshotStemState => Boolean(stemState));

  if (!sanitizedStemStates.length) {
    return null;
  }

  return {
    id:
      typeof mixSnapshot.id === "string" && mixSnapshot.id.trim()
        ? mixSnapshot.id
        : buildMixSnapshotId(),
    label:
      typeof mixSnapshot.label === "string" && mixSnapshot.label.trim()
        ? mixSnapshot.label.trim()
        : buildMixSnapshotLabel(0),
    primaryStemRelativePath:
      typeof mixSnapshot.primaryStemRelativePath === "string" &&
      mixSnapshot.primaryStemRelativePath.trim()
        ? mixSnapshot.primaryStemRelativePath.trim()
        : null,
    stems: sanitizedStemStates,
    createdAt:
      typeof mixSnapshot.createdAt === "string" && mixSnapshot.createdAt.trim()
        ? mixSnapshot.createdAt
        : new Date(0).toISOString(),
    updatedAt:
      typeof mixSnapshot.updatedAt === "string" && mixSnapshot.updatedAt.trim()
        ? mixSnapshot.updatedAt
        : new Date(0).toISOString(),
  } satisfies MixSnapshot;
}

function sanitizePlaylistItem(candidate: unknown) {
  if (!candidate || typeof candidate !== "object") {
    return null;
  }

  const playlistItem = candidate as Partial<PlaylistItem>;
  if (typeof playlistItem.sessionSlug !== "string" || !playlistItem.sessionSlug.trim()) {
    return null;
  }

  return {
    id:
      typeof playlistItem.id === "string" && playlistItem.id.trim()
        ? playlistItem.id
        : buildPlaylistItemId(),
    sessionSlug: playlistItem.sessionSlug.trim(),
    useSavedLoopAutomation: Boolean(playlistItem.useSavedLoopAutomation),
    selectedStemRoles: sanitizeSelectableStemRoles(playlistItem.selectedStemRoles),
    createdAt:
      typeof playlistItem.createdAt === "string" && playlistItem.createdAt.trim()
        ? playlistItem.createdAt
        : new Date(0).toISOString(),
  } satisfies PlaylistItem;
}

function sanitizeSavedPlaylist(candidate: unknown) {
  if (!candidate || typeof candidate !== "object") {
    return null;
  }

  const savedPlaylist = candidate as Partial<SavedPlaylist>;
  const sanitizedItems = (Array.isArray(savedPlaylist.items) ? savedPlaylist.items : [])
    .map((playlistItem) => sanitizePlaylistItem(playlistItem))
    .filter((playlistItem): playlistItem is PlaylistItem => Boolean(playlistItem));

  if (
    typeof savedPlaylist.name !== "string" ||
    !savedPlaylist.name.trim() ||
    !sanitizedItems.length
  ) {
    return null;
  }

  return {
    id:
      typeof savedPlaylist.id === "string" && savedPlaylist.id.trim()
        ? savedPlaylist.id
        : buildSavedPlaylistId(),
    name: savedPlaylist.name.trim(),
    items: sanitizedItems,
    repeatEnabled: Boolean(savedPlaylist.repeatEnabled),
    createdAt:
      typeof savedPlaylist.createdAt === "string" && savedPlaylist.createdAt.trim()
        ? savedPlaylist.createdAt
        : new Date(0).toISOString(),
    updatedAt:
      typeof savedPlaylist.updatedAt === "string" && savedPlaylist.updatedAt.trim()
        ? savedPlaylist.updatedAt
        : new Date(0).toISOString(),
  } satisfies SavedPlaylist;
}

function cloneSavedPlaylists(playlists: SavedPlaylist[]) {
  return playlists.map((savedPlaylist) => ({
    ...savedPlaylist,
    items: savedPlaylist.items.map((playlistItem) => ({
      ...playlistItem,
      selectedStemRoles: playlistItem.selectedStemRoles ? [...playlistItem.selectedStemRoles] : null,
    })),
  }));
}

function buildSavedPlaylistsSignature(playlists: SavedPlaylist[]) {
  return JSON.stringify(playlists);
}

function getSavedPlaylistTouchedAt(savedPlaylist: SavedPlaylist) {
  const updatedAt = Date.parse(savedPlaylist.updatedAt);
  if (Number.isFinite(updatedAt)) {
    return updatedAt;
  }

  const createdAt = Date.parse(savedPlaylist.createdAt);
  return Number.isFinite(createdAt) ? createdAt : 0;
}

function mergeSavedPlaylists(
  remotePlaylists: SavedPlaylist[],
  localPlaylists: SavedPlaylist[],
) {
  const mergedById = new Map<string, SavedPlaylist>();

  for (const savedPlaylist of [...remotePlaylists, ...localPlaylists]) {
    const currentSavedPlaylist = mergedById.get(savedPlaylist.id) ?? null;
    if (!currentSavedPlaylist) {
      mergedById.set(savedPlaylist.id, savedPlaylist);
      continue;
    }

    if (getSavedPlaylistTouchedAt(savedPlaylist) >= getSavedPlaylistTouchedAt(currentSavedPlaylist)) {
      mergedById.set(savedPlaylist.id, savedPlaylist);
    }
  }

  return [...mergedById.values()].sort((leftSavedPlaylist, rightSavedPlaylist) => {
    const touchedAtDelta =
      getSavedPlaylistTouchedAt(rightSavedPlaylist) - getSavedPlaylistTouchedAt(leftSavedPlaylist);
    if (touchedAtDelta !== 0) {
      return touchedAtDelta;
    }

    return leftSavedPlaylist.name.localeCompare(rightSavedPlaylist.name, "pt-BR");
  });
}

function readScopedStorageValue(scopedKey: string, legacyKey: string) {
  const scopedValue = window.localStorage.getItem(scopedKey);
  if (scopedValue !== null || scopedKey === legacyKey) {
    return scopedValue;
  }

  const legacyValue = window.localStorage.getItem(legacyKey);
  if (legacyValue === null) {
    return null;
  }

  window.localStorage.setItem(scopedKey, legacyValue);
  window.localStorage.removeItem(legacyKey);
  return legacyValue;
}

function buildMixSnapshotFromStems(
  stems: StudioStem[],
  primaryStemId: string | null,
  label: string,
) {
  const timestamp = new Date().toISOString();
  const primaryStem = stems.find((stem) => stem.id === primaryStemId && !isMetronomeStem(stem)) ?? null;

  return {
    id: buildMixSnapshotId(),
    label,
    primaryStemRelativePath: primaryStem?.relativePath ?? null,
    stems: getVisibleStems(stems).map((stem) => ({
      relativePath: stem.relativePath,
      active: stem.active,
      muted: stem.muted,
      soloed: stem.soloed,
      volume: clampNumber(stem.volume, 0, 1),
    })),
    createdAt: timestamp,
    updatedAt: timestamp,
  } satisfies MixSnapshot;
}

function applyMixSnapshotToStems(stems: StudioStem[], mixSnapshot: MixSnapshot) {
  const mixSnapshotStemStateByPath = new Map(
    mixSnapshot.stems.map((stemState) => [stemState.relativePath, stemState] as const),
  );

  const nextStems = stems.map((stem) => {
    if (isMetronomeStem(stem)) {
      return stem;
    }

    const storedStemState = mixSnapshotStemStateByPath.get(stem.relativePath);
    if (!storedStemState) {
      return {
        ...stem,
        active: false,
        muted: false,
        soloed: false,
      };
    }

    return {
      ...stem,
      active: storedStemState.active,
      muted: storedStemState.muted,
      soloed: storedStemState.soloed,
      volume: clampNumber(storedStemState.volume, 0, 1),
    };
  });

  const nextPrimaryStemId =
    (mixSnapshot.primaryStemRelativePath
      ? nextStems.find((stem) => stem.relativePath === mixSnapshot.primaryStemRelativePath)?.id
      : null) ?? choosePrimaryStemId(nextStems);

  return {
    nextStems,
    nextPrimaryStemId,
  };
}

function getNextMixSnapshotLabel(mixSnapshots: MixSnapshot[]) {
  const usedLabels = new Set(mixSnapshots.map((mixSnapshot) => mixSnapshot.label));
  let index = 0;

  while (true) {
    const candidateLabel = buildMixSnapshotLabel(index);
    if (!usedLabels.has(candidateLabel)) {
      return candidateLabel;
    }
    index += 1;
  }
}

function formatMixSnapshotTimestamp(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "agora";
  }

  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(date);
}

function formatMixSnapshotSummary(mixSnapshot: MixSnapshot, stems: StudioStem[]) {
  const activeStemCount = mixSnapshot.stems.filter((stemState) => stemState.active).length;
  const mutedStemCount = mixSnapshot.stems.filter((stemState) => stemState.muted).length;
  const soloStemCount = mixSnapshot.stems.filter((stemState) => stemState.soloed).length;
  const primaryStemLabel =
    (mixSnapshot.primaryStemRelativePath
      ? stems.find((stem) => stem.relativePath === mixSnapshot.primaryStemRelativePath)?.label
      : null) ??
    mixSnapshot.stems.find((stemState) => stemState.active)?.relativePath
      ?.split("/")
      .pop()
      ?.replace(/\.[^.]+$/, "") ??
    "sem base";
  const summaryParts = [`${activeStemCount} ativas`, `base ${primaryStemLabel}`];

  if (soloStemCount > 0) {
    summaryParts.push(`${soloStemCount} solo`);
  }

  if (mutedStemCount > 0) {
    summaryParts.push(`${mutedStemCount} mute`);
  }

  return summaryParts.join(" · ");
}

function formatLoopPresetRange(loopPreset: LoopPreset, bpm: number | null) {
  return `${formatMusicalPosition(loopPreset.startSeconds, bpm)} - ${formatMusicalPosition(
    loopPreset.endSeconds,
    bpm,
  )}`;
}

function getLoopPresetDuration(loopPreset: LoopPreset) {
  return Math.max(0, loopPreset.endSeconds - loopPreset.startSeconds);
}

function getPlaybackCueDuration(playbackCue: PlaybackCue) {
  return playbackCue.endSeconds === null
    ? 0
    : Math.max(0, playbackCue.endSeconds - playbackCue.startSeconds);
}

function formatPlaybackCueRange(playbackCue: PlaybackCue, bpm: number | null) {
  if (playbackCue.kind === "marker" || playbackCue.endSeconds === null) {
    return formatMusicalPosition(playbackCue.startSeconds, bpm);
  }

  return `${formatMusicalPosition(playbackCue.startSeconds, bpm)} - ${formatMusicalPosition(
    playbackCue.endSeconds,
    bpm,
  )}`;
}

function collectTransportNavigationTimes(
  durationSeconds: number,
  playbackCues: PlaybackCue[],
  loopPresets: LoopPreset[],
  loopStartSeconds: number | null,
  loopEndSeconds: number | null,
) {
  const candidates = [0, Math.max(0, durationSeconds)];

  for (const playbackCue of playbackCues) {
    candidates.push(playbackCue.startSeconds);
    if (playbackCue.endSeconds !== null) {
      candidates.push(playbackCue.endSeconds);
    }
  }

  for (const loopPreset of loopPresets) {
    candidates.push(loopPreset.startSeconds, loopPreset.endSeconds);
  }

  if (loopStartSeconds !== null) {
    candidates.push(loopStartSeconds);
  }

  if (loopEndSeconds !== null) {
    candidates.push(loopEndSeconds);
  }

  return candidates
    .filter((value) => Number.isFinite(value))
    .map((value) => clampNumber(value, 0, Math.max(0, durationSeconds)))
    .sort((left, right) => left - right)
    .filter((value, index, ordered) => {
      if (index === 0) {
        return true;
      }

      return Math.abs(value - ordered[index - 1]) > NAVIGATION_POINT_EPSILON_SECONDS;
    });
}

function createEmptyLoopSchedulerState(): LoopSchedulerState {
  return {
    activePresetId: null,
    activePassCount: 0,
    completedPresetIds: [],
  };
}

function createLoopSchedulerStateForPosition(
  positionSeconds: number,
  loopPresets: LoopPreset[],
): LoopSchedulerState {
  const completedPresetIds = loopPresets
    .filter((loopPreset) => loopPreset.endSeconds <= positionSeconds)
    .map((loopPreset) => loopPreset.id);
  const activeLoopPreset =
    loopPresets.find((loopPreset) => {
      return (
        !completedPresetIds.includes(loopPreset.id) &&
        loopPreset.startSeconds <= positionSeconds &&
        positionSeconds < loopPreset.endSeconds
      );
    }) ?? null;

  return {
    activePresetId: activeLoopPreset?.id ?? null,
    activePassCount: activeLoopPreset ? 1 : 0,
    completedPresetIds,
  };
}

function buildTimelineTicks(durationSeconds: number) {
  const boundedDuration = Math.max(durationSeconds, 1);
  const stepCount =
    boundedDuration <= 45 ? 6 : boundedDuration <= 120 ? 8 : boundedDuration <= 240 ? 10 : 12;

  return Array.from({ length: stepCount + 1 }, (_, index) => {
    const ratio = index / stepCount;
    return {
      id: `tick-${index}`,
      leftPercent: ratio * 100,
      label: formatDuration(ratio * boundedDuration),
    };
  });
}

function buildMusicalTimeline(
  durationSeconds: number,
  bpm: number | null,
  beatsPerMeasure = 4,
  subdivisionsPerBeat = 4,
) {
  if (!bpm || !Number.isFinite(bpm) || bpm <= 0) {
    return {
      bpm: null,
      beatDurationSeconds: null,
      snapStepSeconds: null,
      markers: buildTimelineTicks(durationSeconds).map((tick) => ({
        ...tick,
        timeSeconds: (tick.leftPercent / 100) * durationSeconds,
        kind: "measure" as const,
      })),
    };
  }

  const beatDurationSeconds = 60 / bpm;
  const snapStepSeconds = beatDurationSeconds / subdivisionsPerBeat;
  const totalSteps = Math.max(1, Math.floor(durationSeconds / snapStepSeconds));
  const totalMeasures = Math.max(
    1,
    Math.ceil(durationSeconds / (beatDurationSeconds * beatsPerMeasure)),
  );
  const labelEveryMeasures =
    totalMeasures <= 16
      ? 1
      : totalMeasures <= 32
        ? 2
        : totalMeasures <= 64
          ? 4
          : totalMeasures <= 128
            ? 8
            : 16;
  const markers: TimelineMarker[] = [];

  for (let stepIndex = 0; stepIndex <= totalSteps; stepIndex += 1) {
    const timeSeconds = Math.min(durationSeconds, stepIndex * snapStepSeconds);
    const beatIndex = Math.floor(stepIndex / subdivisionsPerBeat);
    const subdivisionIndex = stepIndex % subdivisionsPerBeat;
    const isBeat = subdivisionIndex === 0;
    const isMeasure = isBeat && beatIndex % beatsPerMeasure === 0;
    const measureIndex = Math.floor(beatIndex / beatsPerMeasure);

    markers.push({
      id: `marker-${stepIndex}`,
      timeSeconds,
      leftPercent: percentageFromTime(timeSeconds, durationSeconds),
      label:
        isMeasure && (measureIndex === 0 || measureIndex % labelEveryMeasures === 0)
          ? String(measureIndex + 1)
          : null,
      kind: isMeasure ? "measure" : isBeat ? "beat" : "subdivision",
    });
  }

  return {
    bpm,
    beatDurationSeconds,
    snapStepSeconds,
    markers,
  };
}

function snapTimeToGrid(timeSeconds: number, snapStepSeconds: number | null, durationSeconds: number) {
  if (!snapStepSeconds || !Number.isFinite(snapStepSeconds) || snapStepSeconds <= 0) {
    return clampNumber(timeSeconds, 0, durationSeconds || 0);
  }

  const snapped = Math.round(timeSeconds / snapStepSeconds) * snapStepSeconds;
  return clampNumber(snapped, 0, durationSeconds || 0);
}

function snapTimeToGridWithinBounds(
  timeSeconds: number,
  snapStepSeconds: number | null,
  minSeconds: number,
  maxSeconds: number,
  durationSeconds: number,
) {
  const safeMinSeconds = clampNumber(minSeconds, 0, durationSeconds || 0);
  const safeMaxSeconds = clampNumber(maxSeconds, safeMinSeconds, durationSeconds || 0);

  if (!snapStepSeconds || !Number.isFinite(snapStepSeconds) || snapStepSeconds <= 0) {
    return clampNumber(timeSeconds, safeMinSeconds, safeMaxSeconds);
  }

  const snapped = snapTimeToGrid(timeSeconds, snapStepSeconds, durationSeconds);
  if (
    snapped >= safeMinSeconds - NAVIGATION_POINT_EPSILON_SECONDS &&
    snapped <= safeMaxSeconds + NAVIGATION_POINT_EPSILON_SECONDS
  ) {
    return clampNumber(snapped, safeMinSeconds, safeMaxSeconds);
  }

  const nextSnappedMin =
    Math.ceil((safeMinSeconds - NAVIGATION_POINT_EPSILON_SECONDS) / snapStepSeconds) *
    snapStepSeconds;
  const nextSnappedMax =
    Math.floor((safeMaxSeconds + NAVIGATION_POINT_EPSILON_SECONDS) / snapStepSeconds) *
    snapStepSeconds;

  if (snapped < safeMinSeconds && nextSnappedMin <= safeMaxSeconds + NAVIGATION_POINT_EPSILON_SECONDS) {
    return clampNumber(nextSnappedMin, safeMinSeconds, safeMaxSeconds);
  }

  if (snapped > safeMaxSeconds && nextSnappedMax >= safeMinSeconds - NAVIGATION_POINT_EPSILON_SECONDS) {
    return clampNumber(nextSnappedMax, safeMinSeconds, safeMaxSeconds);
  }

  return clampNumber(timeSeconds, safeMinSeconds, safeMaxSeconds);
}

function formatMusicalPosition(
  timeSeconds: number | null,
  bpm: number | null,
  beatsPerMeasure = 4,
  subdivisionsPerBeat = 4,
) {
  if (timeSeconds === null || !Number.isFinite(timeSeconds)) {
    return "--:--";
  }

  if (!bpm || !Number.isFinite(bpm) || bpm <= 0) {
    return formatDuration(timeSeconds);
  }

  const beatDurationSeconds = 60 / bpm;
  const totalSubdivisions = Math.round(timeSeconds / (beatDurationSeconds / subdivisionsPerBeat));
  const subdivisionsPerMeasure = beatsPerMeasure * subdivisionsPerBeat;
  const measure = Math.floor(totalSubdivisions / subdivisionsPerMeasure) + 1;
  const remainderInMeasure = totalSubdivisions % subdivisionsPerMeasure;
  const beat = Math.floor(remainderInMeasure / subdivisionsPerBeat) + 1;
  const subdivision = (remainderInMeasure % subdivisionsPerBeat) + 1;
  return `${measure}.${beat}.${subdivision}`;
}

function isStemIncludedInMix(stem: StudioStem, stems: StudioStem[]) {
  if (isMetronomeStem(stem)) {
    return false;
  }

  if (!stem.active || stem.muted) {
    return false;
  }

  const hasSolo = stems.some((candidate) => candidate.active && candidate.soloed);
  if (!hasSolo) {
    return true;
  }

  return stem.soloed;
}

function isStemAudible(stem: StudioStem, stems: StudioStem[], metronomeEnabled = false) {
  if (isMetronomeStem(stem)) {
    return metronomeEnabled && stem.decodeState === "ready";
  }

  return isStemIncludedInMix(stem, stems) && stem.decodeState === "ready";
}

function ChevronIcon({ direction }: { direction: "up" | "down" }) {
  const path = direction === "up" ? "M3.5 10.5 8 6l4.5 4.5" : "M3.5 5.5 8 10l4.5-4.5";

  return (
    <svg className="studio-chevron-icon" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d={path}
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function TransportIcon({
  name,
}: {
  name: "start" | "rewind" | "play" | "pause" | "stop" | "forward" | "end";
}) {
  return (
    <svg className="studio-transport-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      {name === "start" ? (
        <>
          <path d="M17 5.1 9.1 12l7.9 6.9z" fill="currentColor" />
          <path d="M7 5.7v12.6" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
        </>
      ) : null}
      {name === "rewind" ? (
        <>
          <path d="M16.8 5.1 10 12l6.8 6.9z" fill="currentColor" />
          <path d="M10.8 5.1 4 12l6.8 6.9z" fill="currentColor" opacity="0.9" />
        </>
      ) : null}
      {name === "play" ? <path d="M8.1 4.7 17.7 12l-9.6 7.3z" fill="currentColor" /> : null}
      {name === "pause" ? (
        <>
          <rect x="7" y="5.2" width="3.8" height="13.6" rx="1.4" fill="currentColor" />
          <rect x="13.2" y="5.2" width="3.8" height="13.6" rx="1.4" fill="currentColor" />
        </>
      ) : null}
      {name === "stop" ? <rect x="6.2" y="6.2" width="11.6" height="11.6" rx="2.4" fill="currentColor" /> : null}
      {name === "forward" ? (
        <>
          <path d="M7.2 5.1 14 12l-6.8 6.9z" fill="currentColor" opacity="0.9" />
          <path d="M13.2 5.1 20 12l-6.8 6.9z" fill="currentColor" />
        </>
      ) : null}
      {name === "end" ? (
        <>
          <path d="M7 5.1 14.9 12 7 18.9z" fill="currentColor" />
          <path d="M17 5.7v12.6" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
        </>
      ) : null}
    </svg>
  );
}

function VolumeIcon() {
  return (
    <svg className="studio-volume-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M4.2 9h4.1l4.7-4v14l-4.7-4H4.2z"
        fill="currentColor"
      />
      <path
        d="M15.2 8.1a5.1 5.1 0 0 1 0 7.8"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <path
        d="M18.3 5.4a8.8 8.8 0 0 1 0 13.2"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        opacity="0.72"
      />
    </svg>
  );
}

function SpeedIcon() {
  return (
    <svg className="studio-speed-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M5.3 16.9a7.8 7.8 0 1 1 13.4 0"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <path
        d="m12.1 12.3 4.9-3.2"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <circle cx="12" cy="12.4" r="1.7" fill="currentColor" />
      <path
        d="M8.1 18.8h7.8"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        opacity="0.72"
      />
    </svg>
  );
}

function MetronomeIcon() {
  return (
    <svg className="studio-metronome-icon" viewBox="4 3 16 18" fill="none" aria-hidden="true">
      <path
        d="M8 19.4h8L13.8 5h-3.6z"
        fill="currentColor"
        opacity="0.18"
      />
      <path
        d="M12 4.6 18.1 18.8H5.9Z"
        stroke="currentColor"
        strokeWidth="3.05"
        strokeLinejoin="round"
      />
      <path
        d="M12 7v6.4"
        stroke="currentColor"
        strokeWidth="3.05"
        strokeLinecap="round"
      />
      <path
        d="m9.8 10.9 5.8-2.8"
        stroke="currentColor"
        strokeWidth="3.05"
        strokeLinecap="round"
      />
      <path
        d="M8.1 20.2h7.8"
        stroke="currentColor"
        strokeWidth="3.05"
        strokeLinecap="round"
        opacity="0.78"
      />
    </svg>
  );
}

function MagnetIcon() {
  return (
    <svg className="studio-magnet-icon" viewBox="4 3 16 18" fill="none" aria-hidden="true">
      <path
        d="M6.8 4h3.8v5.6H6.8zm6.6 0h3.8v5.6h-3.8z"
        fill="currentColor"
      />
      <path
        d="M6.8 9.2v3a5.2 5.2 0 1 0 10.4 0v-3h-3.4v3a1.8 1.8 0 0 1-3.6 0v-3z"
        fill="currentColor"
      />
      <path
        d="M9.9 15.8h4.2"
        stroke="currentColor"
        strokeWidth="2.75"
        strokeLinecap="round"
        opacity="0.82"
      />
    </svg>
  );
}

function resolveRepeatMode(
  trackRepeatEnabled: boolean,
  playlistRepeatEnabled: boolean,
): RepeatMode {
  if (trackRepeatEnabled) {
    return "one";
  }
  if (playlistRepeatEnabled) {
    return "all";
  }
  return "off";
}

function getNextRepeatMode(currentRepeatMode: RepeatMode): RepeatMode {
  if (currentRepeatMode === "off") {
    return "one";
  }
  if (currentRepeatMode === "one") {
    return "all";
  }
  return "off";
}

function formatRepeatModeLabel(repeatMode: RepeatMode) {
  if (repeatMode === "one") {
    return "repeat faixa";
  }
  if (repeatMode === "all") {
    return "repeat lista";
  }
  return "sem repetição";
}

function formatRepeatModeControlTitle(repeatMode: RepeatMode) {
  if (repeatMode === "one") {
    return "Repetindo a faixa atual. Clique para repetir a lista inteira.";
  }
  if (repeatMode === "all") {
    return "Repetindo a lista inteira. Clique para desligar a repetição.";
  }
  return "Sem repetição. Clique para repetir a faixa atual.";
}

function RepeatModeIcon({ mode }: { mode: RepeatMode }) {
  return (
    <svg className="studio-nav-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M6 7h9.5"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="m13.5 4.8 2.9 2.2-2.9 2.2"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M18 7v3" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      <path
        d="M18 17H8.5"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="m10.5 14.8-2.9 2.2 2.9 2.2"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M6 17v-3" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      {mode === "one" ? (
        <text
          x="12"
          y="15.1"
          textAnchor="middle"
          fontSize="9"
          fontWeight="700"
          fill="currentColor"
        >
          1
        </text>
      ) : null}
      {mode === "off" ? (
        <path
          d="M7 5 17 19"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      ) : null}
    </svg>
  );
}

function MixIcon() {
  return (
    <svg className="studio-nav-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M6 6v12M12 4v16M18 8v8"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <circle cx="6" cy="10" r="2.2" fill="currentColor" />
      <circle cx="12" cy="14" r="2.2" fill="currentColor" />
      <circle cx="18" cy="11" r="2.2" fill="currentColor" />
    </svg>
  );
}

function LibraryIcon() {
  return (
    <svg className="studio-nav-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M5.5 6.2a1.7 1.7 0 0 1 1.7-1.7H18a1.5 1.5 0 0 1 1.5 1.5v12.3a1.2 1.2 0 0 1-1.2 1.2H8.2a2.7 2.7 0 0 0-2.7-2.7z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M8.2 4.5v15M10.8 8h6"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

function QueueIcon() {
  return (
    <svg className="studio-nav-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M5 7.5h8M5 12h8M5 16.5h8"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M15.8 8.1 20 10.5l-4.2 2.4zM15.8 13.5 20 15.9l-4.2 2.4z"
        fill="currentColor"
        stroke="currentColor"
        strokeWidth="1"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function MarkersIcon() {
  return (
    <svg className="studio-nav-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M7 4.8h8.6a1.9 1.9 0 0 1 1.9 1.9v12.5l-4.7-2.8-4.7 2.8V6.7A1.9 1.9 0 0 1 7 4.8Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M10 9.2h5.1M10 12.5h3.6"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <circle cx="8.2" cy="9.2" r="1.1" fill="currentColor" />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg className="studio-nav-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="11" cy="11" r="5.7" stroke="currentColor" strokeWidth="1.8" />
      <path
        d="M15.3 15.3 19 19"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg className="studio-nav-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 5v14M5 12h14"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

function SortIcon() {
  return (
    <svg className="studio-nav-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M8 6v12M8 18l-3-3M8 18l3-3M16 18V6M16 6l-3 3M16 6l3 3"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function GridIcon() {
  return (
    <svg className="studio-nav-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M5.2 5.2h5.3v5.3H5.2zM13.5 5.2h5.3v5.3h-5.3zM5.2 13.5h5.3v5.3H5.2zM13.5 13.5h5.3v5.3h-5.3z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function GripIcon() {
  return (
    <svg className="studio-grip-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M8 6.5h8M8 12h8M8 17.5h8"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

type SessionDisplay = {
  title: string;
  artist: string;
  album: string | null;
  subtitle: string;
  caption: string;
  artworkUrl: string | null;
};

type SessionDisplayMetadata = {
  title: string;
  artist: string;
  album: string | null;
  artworkUrl: string | null;
  updatedAt: string;
};

type ArtworkTileData = {
  id: string;
  title: string;
  subtitle: string;
  artworkUrl?: string | null;
};

type LibrarySongEntry = {
  session: CatalogSession;
  display: SessionDisplay;
  artworkItems: ArtworkTileData[];
  searchableText: string;
  durationLabel: string;
  roleLabels: string[];
  lastTouchedAt: number;
  active: boolean;
};

type LibraryCollectionEntry = {
  id: string;
  title: string;
  subtitle: string;
  artworkItems: ArtworkTileData[];
  searchableText: string;
  sessions: CatalogSession[];
  lastTouchedAt: number;
  active: boolean;
  badge: string;
};

const ARTWORK_BACKGROUNDS = [
  "radial-gradient(circle at 24% 18%, rgba(255, 212, 168, 0.28), transparent 28%), linear-gradient(145deg, #b77a4f 0%, #513328 44%, #161214 100%)",
  "radial-gradient(circle at 74% 16%, rgba(255, 232, 194, 0.2), transparent 24%), linear-gradient(160deg, #5c6373 0%, #1b2029 48%, #120f13 100%)",
  "radial-gradient(circle at 50% 78%, rgba(255, 250, 236, 0.16), transparent 26%), linear-gradient(155deg, #6e2c23 0%, #2d1521 48%, #100d12 100%)",
  "radial-gradient(circle at 18% 76%, rgba(247, 216, 173, 0.2), transparent 22%), linear-gradient(150deg, #2d303c 0%, #151821 52%, #09090d 100%)",
  "radial-gradient(circle at 82% 70%, rgba(255, 226, 188, 0.2), transparent 24%), linear-gradient(145deg, #725f49 0%, #35271f 44%, #111112 100%)",
  "radial-gradient(circle at 24% 28%, rgba(232, 237, 255, 0.18), transparent 24%), linear-gradient(145deg, #415063 0%, #202632 48%, #0f0f12 100%)",
] as const;

const SESSION_METADATA_OVERRIDES: Record<
  string,
  Partial<Pick<SessionDisplayMetadata, "title" | "artist" | "album" | "artworkUrl">>
> = {
  "nightwish-nemo-official-video": {
    title: "Nemo",
    artist: "Nightwish",
    album: "Once",
  },
  "nightwish-storytime-wacken-2013": {
    title: "Storytime",
    artist: "Nightwish",
    album: "Imaginaerum",
  },
  "nightwish-ghost-love-score-wacken-2013": {
    title: "Ghost Love Score",
    artist: "Nightwish",
    album: "Once",
  },
  "nightwish-song-of-myself-live": {
    title: "Song of Myself",
    artist: "Nightwish",
    album: "Imaginaerum",
  },
};

function hashString(value: string) {
  let hash = 0;

  for (let index = 0; index < value.length; index += 1) {
    hash = (hash << 5) - hash + value.charCodeAt(index);
    hash |= 0;
  }

  return Math.abs(hash);
}

function cleanSessionText(value: string) {
  return value
    .replace(/\s*\[[^\]]*(official|video|audio|lyrics?|hd|4k)[^\]]*\]\s*/gi, " ")
    .replace(/\s*\([^)]*(official|video|audio|lyrics?|hd|4k)[^)]*\)\s*/gi, " ")
    .replace(/\s*\([^)]*(youtube|wacken|live|remaster(?:ed)?|roadrunner|records?)[^)]*\)\s*/gi, " ")
    .replace(/\s*-\s*[^-]*(youtube|records?)\b.*$/gi, "")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeMusicLookupText(value: string) {
  return cleanSessionText(value)
    .normalize("NFD")
    .replace(/\p{Diacritic}+/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function buildArtworkMonogram(value: string) {
  const tokens = value
    .split(/[\s:/-]+/)
    .map((segment) => segment.trim())
    .filter(Boolean);

  if (!tokens.length) {
    return "NA";
  }

  return tokens
    .slice(0, 2)
    .map((token) => token[0] ?? "")
    .join("")
    .toUpperCase();
}

function getArtworkBackground(seed: string, index: number) {
  return ARTWORK_BACKGROUNDS[(hashString(seed) + index) % ARTWORK_BACKGROUNDS.length];
}

function buildBaseSessionDisplay(session: CatalogSession | null): SessionDisplay {
  if (!session) {
    return {
      title: "Biblioteca de ensaio",
      artist: "Rauhanara",
      album: null,
      subtitle: "Biblioteca publicada",
      caption: "Biblioteca publicada no servidor",
      artworkUrl: null,
    };
  }

  const location = deriveCatalogLocation(session);
  const watchTitleParts = session.watchTitle
    .split(" - ")
    .map((segment) => cleanSessionText(segment))
    .filter(Boolean);
  const artist = session.artist?.trim() || watchTitleParts[0] || location.root;
  const title =
    cleanSessionText(watchTitleParts.slice(1).join(" - ")) ||
    cleanSessionText(session.trackTitle) ||
    cleanSessionText(session.watchTitle);
  const override = SESSION_METADATA_OVERRIDES[session.slug];
  const resolvedArtist = override?.artist?.trim() || artist;
  const resolvedTitle = override?.title?.trim() || title || session.watchTitle;
  const resolvedAlbum = override?.album?.trim() || session.album?.trim() || null;
  const resolvedArtworkUrl = override?.artworkUrl ?? (session.artworkPath ? resolvePublicAssetUrl(session.artworkPath) : null);

  return {
    title: resolvedTitle,
    artist: resolvedArtist,
    album: resolvedAlbum,
    subtitle: resolvedAlbum ? `${resolvedArtist} • ${resolvedAlbum}` : resolvedArtist,
    caption: location.relativePath,
    artworkUrl: resolvedArtworkUrl,
  };
}

function buildSessionDisplay(
  session: CatalogSession | null,
  metadata: SessionDisplayMetadata | null = null,
): SessionDisplay {
  const base = buildBaseSessionDisplay(session);

  if (!metadata) {
    return base;
  }

  const artist = metadata.artist?.trim() || base.artist;
  const album = metadata.album?.trim() || base.album;
  return {
    title: metadata.title?.trim() || base.title,
    artist,
    album,
    subtitle: album ? `${artist} • ${album}` : artist,
    caption: base.caption,
    artworkUrl: metadata.artworkUrl?.trim() || base.artworkUrl,
  };
}

function upscaleArtworkUrl(value: string | null) {
  if (!value) {
    return null;
  }

  return value.replace(/\/100x100[^/]*\.jpg$/i, "/600x600bb.jpg");
}

function rankCatalogTrackCandidate(
  candidate: {
    artistName?: string;
    trackName?: string;
    collectionName?: string;
    artworkUrl100?: string;
  },
  artist: string,
  title: string,
) {
  const normalizedArtist = normalizeMusicLookupText(artist);
  const normalizedTitle = normalizeMusicLookupText(title);
  const candidateArtist = normalizeMusicLookupText(candidate.artistName ?? "");
  const candidateTitle = normalizeMusicLookupText(candidate.trackName ?? "");
  const candidateAlbum = normalizeMusicLookupText(candidate.collectionName ?? "");

  let score = 0;

  if (candidateArtist === normalizedArtist) {
    score += 8;
  } else if (candidateArtist.includes(normalizedArtist) || normalizedArtist.includes(candidateArtist)) {
    score += 4;
  }

  if (candidateTitle === normalizedTitle) {
    score += 10;
  } else if (candidateTitle.includes(normalizedTitle) || normalizedTitle.includes(candidateTitle)) {
    score += 5;
  }

  if (!/\blive\b/.test(candidateAlbum) && !/\blive\b/.test(candidateTitle)) {
    score += 2;
  }

  if (!/\bkaraoke\b/.test(candidateTitle)) {
    score += 1;
  }

  return score;
}

function ArtworkCard({
  size,
  items,
}: {
  size: "hero" | "row" | "mini" | "playlist";
  items: ArtworkTileData[];
}) {
  const safeItems =
    items.length > 0
      ? items
      : [
          {
            id: "fallback",
            title: "Estudio",
            subtitle: "Servidor",
          } satisfies ArtworkTileData,
        ];
  const tileItems =
    size === "hero" || size === "playlist" ? safeItems.slice(0, 4) : safeItems.slice(0, 1);

  return (
    <div
      className={`studio-artwork studio-artwork-${size} ${tileItems.length === 1 ? "studio-artwork-single" : ""}`.trim()}
      aria-hidden="true"
    >
      {tileItems.map((item, index) => (
        <div
          key={`${item.id}-${size}-${index}`}
          className="studio-artwork-tile"
          style={{
            backgroundImage: getArtworkBackground(item.id, index),
          }}
        >
          {item.artworkUrl ? (
            <img
              className="studio-artwork-image"
              src={item.artworkUrl}
              alt=""
              loading="lazy"
              draggable={false}
            />
          ) : null}
          <span className="studio-artwork-tile-kicker">{item.subtitle}</span>
          <strong>{buildArtworkMonogram(item.title)}</strong>
          <small>{item.title}</small>
        </div>
      ))}
    </div>
  );
}

function ArtworkAvatar({ label, seed }: { label: string; seed: string }) {
  return (
    <span
      className="studio-artwork-avatar"
      style={{
        backgroundImage: getArtworkBackground(seed, 0),
      }}
      aria-hidden="true"
    >
      {buildArtworkMonogram(label)}
    </span>
  );
}

export function App() {
  const [screen, setScreen] = useState<AppScreen>("library");
  const [stems, setStems] = useState<StudioStem[]>([]);
  const [primaryStemId, setPrimaryStemId] = useState<string | null>(null);
  const [transportDuration, setTransportDuration] = useState(0);
  const [transportWaveform, setTransportWaveform] = useState<WaveformSummary | null>(null);
  const [transportViewportSeconds, setTransportViewportSeconds] = useState(
    DEFAULT_TRANSPORT_VIEWPORT_SECONDS,
  );
  const [currentTime, setCurrentTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [importing, setImporting] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [catalog, setCatalog] = useState<CatalogManifest | null>(null);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [selectedSessionSlug, setSelectedSessionSlug] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [transportCollapsed, setTransportCollapsed] = useState(true);
  const [transportAuxPanel, setTransportAuxPanel] = useState<"speed" | "volume" | null>(
    null,
  );
  const [globalVolume, setGlobalVolume] = useState(DEFAULT_GLOBAL_VOLUME);
  const [metronomeEnabled, setMetronomeEnabled] = useState(false);
  const [countInEnabled, setCountInEnabled] = useState(false);
  const [magnetEnabled, setMagnetEnabled] = useState(true);
  const [trackRepeatEnabled, setTrackRepeatEnabled] = useState(false);
  const [savedLoopAutomationEnabled, setSavedLoopAutomationEnabled] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [loopStartSeconds, setLoopStartSeconds] = useState<number | null>(null);
  const [loopEndSeconds, setLoopEndSeconds] = useState<number | null>(null);
  const [transportSelection, setTransportSelection] = useState<TransportSelection | null>(null);
  const [loopPresets, setLoopPresets] = useState<LoopPreset[]>([]);
  const [selectedLoopPresetId, setSelectedLoopPresetId] = useState<string | null>(null);
  const [loadedLoopPresetIds, setLoadedLoopPresetIds] = useState<string[]>([]);
  const [activeScheduledLoopId, setActiveScheduledLoopId] = useState<string | null>(null);
  const [activeScheduledLoopPassCount, setActiveScheduledLoopPassCount] = useState(0);
  const [playbackCueDraftLabel, setPlaybackCueDraftLabel] = useState("");
  const [loopPresetEditorDrafts, setLoopPresetEditorDrafts] = useState<
    Record<string, AnnotationEditorDraft>
  >({});
  const [playbackCues, setPlaybackCues] = useState<PlaybackCue[]>([]);
  const [playbackCueEditorDrafts, setPlaybackCueEditorDrafts] = useState<
    Record<string, AnnotationEditorDraft>
  >({});
  const [selectedPlaybackCueId, setSelectedPlaybackCueId] = useState<string | null>(null);
  const [mixSnapshots, setMixSnapshots] = useState<MixSnapshot[]>([]);
  const [playlistItems, setPlaylistItems] = useState<PlaylistItem[]>([]);
  const [playlistRepeatEnabled, setPlaylistRepeatEnabled] = useState(false);
  const [activePlaylistItemId, setActivePlaylistItemId] = useState<string | null>(null);
  const [activePlaybackSource, setActivePlaybackSource] = useState<PlaybackItemSource | null>(
    null,
  );
  const [savedPlaylists, setSavedPlaylists] = useState<SavedPlaylist[]>([]);
  const [selectedSavedPlaylistId, setSelectedSavedPlaylistId] = useState<string | null>(null);
  const [playlistDraftName, setPlaylistDraftName] = useState("");
  const [playlistVisibleCount, setPlaylistVisibleCount] = useState(PLAYLIST_RENDER_BATCH_SIZE);
  const [studioAuthState, setStudioAuthState] = useState<StudioAuthState | null>(null);
  const [authOwnerEmail, setAuthOwnerEmail] = useState<string | null | undefined>(undefined);
  const [studioLoginEmail, setStudioLoginEmail] = useState("");
  const [studioLoginPassword, setStudioLoginPassword] = useState("");
  const [studioLoginSubmitting, setStudioLoginSubmitting] = useState(false);
  const [studioLoginError, setStudioLoginError] = useState<string | null>(null);
  const [drawerLibraryTab, setDrawerLibraryTab] = useState<DrawerLibraryTab>("playlists");
  const [drawerSortMode, setDrawerSortMode] = useState<DrawerSortMode>("recent");
  const [drawerSearchOpen, setDrawerSearchOpen] = useState(false);
  const [drawerSearchQuery, setDrawerSearchQuery] = useState("");
  const [drawerCompactView, setDrawerCompactView] = useState(false);
  const [libraryViewMode, setLibraryViewMode] = useState<LibraryViewMode>("songs");
  const [librarySortMode, setLibrarySortMode] = useState<DrawerSortMode>("name");
  const [librarySearchQuery, setLibrarySearchQuery] = useState("");
  const [libraryPlaylistFeedback, setLibraryPlaylistFeedback] = useState<string | null>(null);
  const [sessionLoopPreferences, setSessionLoopPreferences] = useState<Record<string, boolean>>({});
  const [defaultStemRoles, setDefaultStemRoles] = useState<SelectableStemRole[] | null>(null);
  const [sessionDisplayMetadata, setSessionDisplayMetadata] = useState<
    Record<string, SessionDisplayMetadata>
  >({});

  const transportWaveformButtonRef = useRef<HTMLButtonElement | null>(null);
  const stemsRef = useRef<StudioStem[]>([]);
  const selectedSessionSlugRef = useRef<string | null>(null);
  const primaryStemIdRef = useRef<string | null>(null);
  const transportDurationRef = useRef(0);
  const transportViewportSecondsRef = useRef(DEFAULT_TRANSPORT_VIEWPORT_SECONDS);
  const transportViewportDirtyRef = useRef(false);
  const animationFrameRef = useRef<number | null>(null);
  const loadingTokenRef = useRef(0);
  const playbackGenerationRef = useRef(0);
  const audioContextRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const assetArrayBufferCacheRef = useRef<Record<string, ArrayBuffer | Promise<ArrayBuffer>>>({});
  const decodedBufferCacheRef = useRef<Record<string, AudioBuffer | Promise<AudioBuffer>>>({});
  const sessionWarmPromisesRef = useRef<Record<string, Promise<void>>>({});
  const globalVolumeRef = useRef(DEFAULT_GLOBAL_VOLUME);
  const metronomeEnabledRef = useRef(false);
  const countInEnabledRef = useRef(false);
  const magnetEnabledRef = useRef(true);
  const trackRepeatEnabledRef = useRef(false);
  const savedLoopAutomationEnabledRef = useRef(false);
  const playbackRateRef = useRef(1);
  const loopStartRef = useRef<number | null>(null);
  const loopEndRef = useRef<number | null>(null);
  const transportClockRef = useRef<TransportClock>({
    isPlaying: false,
    startedAtContextTime: 0,
    startedOffsetSeconds: 0,
    pausedAtSeconds: 0,
  });
  const stemRuntimeRef = useRef<Record<string, StemRuntime>>({});
  const countInSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const countInGainNodeRef = useRef<GainNode | null>(null);
  const catalogAutoLoadRef = useRef(false);
  const waveformCacheBySessionRef = useRef<Record<string, Record<string, WaveformPeaks>>>({});
  const loopPresetsRef = useRef<LoopPreset[]>([]);
  const loadedLoopPresetIdsRef = useRef<string[]>([]);
  const loopSchedulerRef = useRef<LoopSchedulerState>(createEmptyLoopSchedulerState());
  const loopDragRef = useRef<LoopDragState | null>(null);
  const transportSelectionRef = useRef<TransportSelection | null>(null);
  const transportSelectionDragRef = useRef<TransportSelectionDragState | null>(null);
  const playbackCueDragRef = useRef<PlaybackCueDragState | null>(null);
  const suppressNextWaveformSeekRef = useRef(false);
  const loadedLoopPresetStorageKeyRef = useRef<string | null>(null);
  const playbackCuesRef = useRef<PlaybackCue[]>([]);
  const loadedPlaybackCueStorageKeyRef = useRef<string | null>(null);
  const loadedMixSnapshotStorageKeyRef = useRef<string | null>(null);
  const playlistItemsRef = useRef<PlaylistItem[]>([]);
  const playlistRepeatEnabledRef = useRef(false);
  const activePlaylistItemIdRef = useRef<string | null>(null);
  const activePlaybackSourceRef = useRef<PlaybackItemSource | null>(null);
  const savedPlaylistsRef = useRef<SavedPlaylist[]>([]);
  const selectedSavedPlaylistIdRef = useRef<string | null>(null);
  const savedPlaylistsSyncChainRef = useRef<Promise<unknown>>(Promise.resolve());
  const savedPlaylistsRemoteReadyRef = useRef(false);
  const savedPlaylistsSyncSkipRef = useRef(false);
  const savedPlaylistsLastSyncedSignatureRef = useRef<string | null>(null);
  const playlistDraftBindingRef = useRef<{
    playlistId: string | null;
    playlistName: string;
  }>({
    playlistId: null,
    playlistName: "",
  });
  const sessionLoopPreferencesRef = useRef<Record<string, boolean>>({});
  const defaultStemRolesRef = useRef<SelectableStemRole[] | null>(null);
  const sessionDisplayMetadataRef = useRef<Record<string, SessionDisplayMetadata>>({});

  const currentSessionIdentity = selectedSessionSlug ? `catalog:${selectedSessionSlug}` : null;

  const currentSessionStorageKey =
    studioAuthState?.authenticated && currentSessionIdentity && authOwnerEmail
      ? buildLoopPresetStorageKey(currentSessionIdentity, authOwnerEmail)
      : null;
  const currentPlaybackCueStorageKey =
    studioAuthState?.authenticated && currentSessionIdentity && authOwnerEmail
      ? buildPlaybackCueStorageKey(currentSessionIdentity, authOwnerEmail)
      : null;
  const currentMixSnapshotStorageKey =
    studioAuthState?.authenticated && currentSessionIdentity && authOwnerEmail
      ? buildMixSnapshotStorageKey(currentSessionIdentity, authOwnerEmail)
      : null;
  const lastSessionStorageKey = buildUserScopedStorageKey(LAST_SESSION_STORAGE_KEY, authOwnerEmail);
  const sessionDisplayStorageKey = buildUserScopedStorageKey(
    SESSION_DISPLAY_STORAGE_KEY,
    authOwnerEmail,
  );
  const currentSessionLegacyStorageKey = currentSessionIdentity
    ? buildLoopPresetStorageKey(currentSessionIdentity, null)
    : null;
  const currentPlaybackLegacyStorageKey = currentSessionIdentity
    ? buildPlaybackCueStorageKey(currentSessionIdentity, null)
    : null;
  const currentMixSnapshotLegacyStorageKey = currentSessionIdentity
    ? buildMixSnapshotStorageKey(currentSessionIdentity, null)
    : null;
  const playlistStorageKey = buildUserScopedStorageKey(PLAYLIST_STORAGE_KEY, authOwnerEmail);
  const savedPlaylistsStorageKey = buildUserScopedStorageKey(
    SAVED_PLAYLISTS_STORAGE_KEY,
    authOwnerEmail,
  );
  const savedPlaylistSelectionStorageKey = buildUserScopedStorageKey(
    SAVED_PLAYLIST_SELECTION_STORAGE_KEY,
    authOwnerEmail,
  );
  const metronomeEnabledStorageKey = buildUserScopedStorageKey(
    METRONOME_ENABLED_STORAGE_KEY,
    authOwnerEmail,
  );
  const countInEnabledStorageKey = buildUserScopedStorageKey(
    COUNT_IN_ENABLED_STORAGE_KEY,
    authOwnerEmail,
  );
  const magnetEnabledStorageKey = buildUserScopedStorageKey(
    MAGNET_ENABLED_STORAGE_KEY,
    authOwnerEmail,
  );
  const sessionLoopPreferencesStorageKey = buildUserScopedStorageKey(
    SESSION_LOOP_PREFERENCES_STORAGE_KEY,
    authOwnerEmail,
  );
  const savedLoopAutomationStorageKey = buildUserScopedStorageKey(
    SAVED_LOOP_AUTOMATION_STORAGE_KEY,
    authOwnerEmail,
  );
  const defaultStemRolesStorageKey = buildUserScopedStorageKey(
    DEFAULT_STEM_ROLES_STORAGE_KEY,
    authOwnerEmail,
  );
  const commitStudioAuthState = (payload: StudioAuthState) => {
    setStudioAuthState(payload);
    const nextOwnerEmail =
      payload.authenticated && payload.user
        ? normalizeStorageOwnerEmail(payload.user.email)
        : null;
    setAuthOwnerEmail(nextOwnerEmail);
    setStudioLoginError(null);
    if (!payload.authenticated && payload.loginHintEmail) {
      setStudioLoginEmail((currentValue) =>
        currentValue.trim() ? currentValue : payload.loginHintEmail ?? "",
      );
    }
  };

  useEffect(() => {
    if (PUBLIC_STUDIO_DEMO) {
      commitStudioAuthState(PUBLIC_STUDIO_DEMO_STATE);
      return;
    }

    let cancelled = false;

    void fetch(resolveStudioApiUrl("auth/session"), {
      credentials: "same-origin",
    })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error(`Falha ao buscar a sessão do Estudio (${response.status}).`);
        }

        if (!cancelled) {
          commitStudioAuthState((await response.json()) as StudioAuthState);
        }
      })
      .catch((error) => {
        if (!cancelled) {
          setStudioAuthState({
            authenticated: false,
            ownerEmail: null,
            loginHintEmail: null,
            demoEnabled: true,
            user: null,
            session: null,
            error: null,
          });
          setAuthOwnerEmail(null);
          setStudioLoginError(decodeErrorMessage(error));
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!studioAuthState?.authenticated && studioAuthState?.loginHintEmail) {
      setStudioLoginEmail((currentValue) =>
        currentValue.trim() ? currentValue : studioAuthState.loginHintEmail ?? "",
      );
    }
  }, [studioAuthState]);

  useEffect(() => {
    if (authOwnerEmail === undefined || !studioAuthState?.authenticated) {
      return;
    }

    try {
      const rawPlaylist = readScopedStorageValue(playlistStorageKey, PLAYLIST_STORAGE_KEY);
      if (rawPlaylist) {
        const parsed = JSON.parse(rawPlaylist) as {
          items?: unknown[];
          repeatEnabled?: unknown;
        };
        const nextPlaylistItems = (Array.isArray(parsed.items) ? parsed.items : [])
          .map((candidate) => sanitizePlaylistItem(candidate))
          .filter((candidate): candidate is PlaylistItem => Boolean(candidate));
        playlistItemsRef.current = nextPlaylistItems;
        setPlaylistItems(nextPlaylistItems);
        playlistRepeatEnabledRef.current = Boolean(parsed.repeatEnabled);
        setPlaylistRepeatEnabled(Boolean(parsed.repeatEnabled));
      } else {
        playlistItemsRef.current = [];
        playlistRepeatEnabledRef.current = false;
        setPlaylistItems([]);
        setPlaylistRepeatEnabled(false);
      }
    } catch {
      playlistItemsRef.current = [];
      playlistRepeatEnabledRef.current = false;
      setPlaylistItems([]);
      setPlaylistRepeatEnabled(false);
    }

    try {
      const rawSavedPlaylists = readScopedStorageValue(
        savedPlaylistsStorageKey,
        SAVED_PLAYLISTS_STORAGE_KEY,
      );
      const rawSelectedSavedPlaylistId = readScopedStorageValue(
        savedPlaylistSelectionStorageKey,
        SAVED_PLAYLIST_SELECTION_STORAGE_KEY,
      );
      if (rawSavedPlaylists) {
        const parsed = JSON.parse(rawSavedPlaylists) as {
          playlists?: unknown[];
          selectedPlaylistId?: unknown;
        };
        const nextSavedPlaylists = (Array.isArray(parsed.playlists) ? parsed.playlists : [])
          .map((candidate) => sanitizeSavedPlaylist(candidate))
          .filter((candidate): candidate is SavedPlaylist => Boolean(candidate));
        const nextSelectedSavedPlaylistId =
          typeof rawSelectedSavedPlaylistId === "string" && rawSelectedSavedPlaylistId.trim()
            ? rawSelectedSavedPlaylistId.trim()
            : typeof parsed.selectedPlaylistId === "string" && parsed.selectedPlaylistId.trim()
              ? parsed.selectedPlaylistId.trim()
            : null;

        savedPlaylistsRef.current = nextSavedPlaylists;
        selectedSavedPlaylistIdRef.current = nextSelectedSavedPlaylistId;
        setSavedPlaylists(nextSavedPlaylists);
        setSelectedSavedPlaylistId(nextSelectedSavedPlaylistId);
      } else if (typeof rawSelectedSavedPlaylistId === "string" && rawSelectedSavedPlaylistId.trim()) {
        savedPlaylistsRef.current = [];
        selectedSavedPlaylistIdRef.current = rawSelectedSavedPlaylistId.trim();
        setSavedPlaylists([]);
        setSelectedSavedPlaylistId(rawSelectedSavedPlaylistId.trim());
      } else {
        savedPlaylistsRef.current = [];
        selectedSavedPlaylistIdRef.current = null;
        setSavedPlaylists([]);
        setSelectedSavedPlaylistId(null);
      }
    } catch {
      savedPlaylistsRef.current = [];
      selectedSavedPlaylistIdRef.current = null;
      setSavedPlaylists([]);
      setSelectedSavedPlaylistId(null);
    }

    try {
      const rawSessionDisplayMetadata = readScopedStorageValue(
        sessionDisplayStorageKey,
        SESSION_DISPLAY_STORAGE_KEY,
      );
      if (rawSessionDisplayMetadata) {
        const parsed = JSON.parse(rawSessionDisplayMetadata) as Record<string, unknown>;
        const nextSessionDisplayMetadata = Object.fromEntries(
          Object.entries(parsed ?? {})
            .map(([sessionSlug, candidate]) => {
              if (!candidate || typeof candidate !== "object") {
                return null;
              }

              const entry = candidate as Partial<SessionDisplayMetadata>;
              if (
                typeof entry.title !== "string" ||
                !entry.title.trim() ||
                typeof entry.artist !== "string" ||
                !entry.artist.trim()
              ) {
                return null;
              }

              return [
                sessionSlug,
                {
                  title: entry.title.trim(),
                  artist: entry.artist.trim(),
                  album:
                    typeof entry.album === "string" && entry.album.trim()
                      ? entry.album.trim()
                      : null,
                  artworkUrl:
                    typeof entry.artworkUrl === "string" && entry.artworkUrl.trim()
                      ? entry.artworkUrl.trim()
                      : null,
                  updatedAt:
                    typeof entry.updatedAt === "string" && entry.updatedAt.trim()
                      ? entry.updatedAt
                      : new Date(0).toISOString(),
                } satisfies SessionDisplayMetadata,
              ] as const;
            })
            .filter(
              (
                candidate,
              ): candidate is readonly [string, SessionDisplayMetadata] => Boolean(candidate),
            ),
        );

        sessionDisplayMetadataRef.current = nextSessionDisplayMetadata;
        setSessionDisplayMetadata(nextSessionDisplayMetadata);
      } else {
        sessionDisplayMetadataRef.current = {};
        setSessionDisplayMetadata({});
      }
    } catch {
      sessionDisplayMetadataRef.current = {};
      setSessionDisplayMetadata({});
    }

    try {
      const rawMetronomeEnabled = readScopedStorageValue(
        metronomeEnabledStorageKey,
        METRONOME_ENABLED_STORAGE_KEY,
      );
      metronomeEnabledRef.current =
        rawMetronomeEnabled === null ? false : Boolean(JSON.parse(rawMetronomeEnabled));
      setMetronomeEnabled(metronomeEnabledRef.current);
    } catch {
      metronomeEnabledRef.current = false;
      setMetronomeEnabled(false);
    }

    try {
      const rawCountInEnabled = readScopedStorageValue(
        countInEnabledStorageKey,
        COUNT_IN_ENABLED_STORAGE_KEY,
      );
      countInEnabledRef.current =
        rawCountInEnabled === null ? false : Boolean(JSON.parse(rawCountInEnabled));
      setCountInEnabled(countInEnabledRef.current);
    } catch {
      countInEnabledRef.current = false;
      setCountInEnabled(false);
    }

    try {
      const rawMagnetEnabled = readScopedStorageValue(
        magnetEnabledStorageKey,
        MAGNET_ENABLED_STORAGE_KEY,
      );
      magnetEnabledRef.current =
        rawMagnetEnabled === null ? true : Boolean(JSON.parse(rawMagnetEnabled));
      setMagnetEnabled(magnetEnabledRef.current);
    } catch {
      magnetEnabledRef.current = true;
      setMagnetEnabled(true);
    }

    try {
      const rawSavedLoopAutomation = readScopedStorageValue(
        savedLoopAutomationStorageKey,
        SAVED_LOOP_AUTOMATION_STORAGE_KEY,
      );
      savedLoopAutomationEnabledRef.current =
        rawSavedLoopAutomation === null ? false : Boolean(JSON.parse(rawSavedLoopAutomation));
      setSavedLoopAutomationEnabled(savedLoopAutomationEnabledRef.current);
    } catch {
      savedLoopAutomationEnabledRef.current = false;
      setSavedLoopAutomationEnabled(false);
    }

    try {
      const rawPreferences = readScopedStorageValue(
        sessionLoopPreferencesStorageKey,
        SESSION_LOOP_PREFERENCES_STORAGE_KEY,
      );
      if (!rawPreferences) {
        sessionLoopPreferencesRef.current = {};
        setSessionLoopPreferences({});
        return;
      }

      const parsed = JSON.parse(rawPreferences) as Record<string, unknown>;
      const sanitizedPreferences = Object.fromEntries(
        Object.entries(parsed ?? {}).map(([sessionIdentity, value]) => [
          sessionIdentity,
          Boolean(value),
        ]),
      );
      sessionLoopPreferencesRef.current = sanitizedPreferences;
      setSessionLoopPreferences(sanitizedPreferences);
    } catch {
      sessionLoopPreferencesRef.current = {};
      setSessionLoopPreferences({});
    }
  }, [
    authOwnerEmail,
    countInEnabledStorageKey,
    magnetEnabledStorageKey,
    metronomeEnabledStorageKey,
    playlistStorageKey,
    savedPlaylistsStorageKey,
    savedPlaylistSelectionStorageKey,
    savedLoopAutomationStorageKey,
    sessionDisplayStorageKey,
    sessionLoopPreferencesStorageKey,
  ]);

  useEffect(() => {
    if (authOwnerEmail === undefined || !studioAuthState?.authenticated) {
      return;
    }

    try {
      const scopedRawDefaultStemRoles = window.localStorage.getItem(defaultStemRolesStorageKey);
      const legacyRawDefaultStemRoles =
        defaultStemRolesStorageKey === DEFAULT_STEM_ROLES_STORAGE_KEY
          ? null
          : window.localStorage.getItem(DEFAULT_STEM_ROLES_STORAGE_KEY);
      const rawDefaultStemRoles = scopedRawDefaultStemRoles ?? legacyRawDefaultStemRoles;

      if (!rawDefaultStemRoles) {
        defaultStemRolesRef.current = null;
        setDefaultStemRoles(null);
        return;
      }

      const parsed = JSON.parse(rawDefaultStemRoles) as unknown;
      const nextDefaultStemRoles = normalizeStoredSelectableStemRoles(
        sanitizeSelectableStemRoles(parsed),
      );
      defaultStemRolesRef.current = nextDefaultStemRoles;
      setDefaultStemRoles(nextDefaultStemRoles);

      if (!scopedRawDefaultStemRoles && legacyRawDefaultStemRoles && authOwnerEmail) {
        window.localStorage.setItem(defaultStemRolesStorageKey, legacyRawDefaultStemRoles);
      }
    } catch {
      defaultStemRolesRef.current = null;
      setDefaultStemRoles(null);
    }
  }, [authOwnerEmail, defaultStemRolesStorageKey]);

  useEffect(() => {
    if (authOwnerEmail === undefined || !studioAuthState?.authenticated) {
      return;
    }

    let cancelled = false;
    savedPlaylistsRemoteReadyRef.current = false;

    if (PUBLIC_STUDIO_DEMO) {
      savedPlaylistsRemoteReadyRef.current = true;
      setLibraryPlaylistFeedback("Playlists stay in local browser storage in the public demo.");
      return;
    }

    void (async () => {
      try {
        const response = await fetch(resolveStudioApiUrl("playlists"), {
          credentials: "same-origin",
        });
        if (!response.ok) {
          throw new Error(`Nao consegui carregar as playlists do servidor (${response.status}).`);
        }

        const payload = (await response.json()) as SavedPlaylistsApiPayload;
        const remotePlaylists = (Array.isArray(payload.playlists) ? payload.playlists : [])
          .map((candidate) => sanitizeSavedPlaylist(candidate))
          .filter((candidate): candidate is SavedPlaylist => Boolean(candidate));

        if (cancelled) {
          return;
        }

        const localPlaylists = cloneSavedPlaylists(savedPlaylistsRef.current);
        const mergedPlaylists = mergeSavedPlaylists(remotePlaylists, localPlaylists);
        const remoteSignature = buildSavedPlaylistsSignature(remotePlaylists);
        const mergedSignature = buildSavedPlaylistsSignature(mergedPlaylists);
        const shouldSyncMergedPlaylists = mergedSignature !== remoteSignature;

        savedPlaylistsSyncSkipRef.current = true;
        savedPlaylistsLastSyncedSignatureRef.current = shouldSyncMergedPlaylists
          ? remoteSignature
          : mergedSignature;
        commitSavedPlaylists(mergedPlaylists);

        if (
          selectedSavedPlaylistIdRef.current &&
          !mergedPlaylists.some(
            (savedPlaylist) => savedPlaylist.id === selectedSavedPlaylistIdRef.current,
          )
        ) {
          commitSelectedSavedPlaylistId(null);
        }

        if (shouldSyncMergedPlaylists) {
          queueSavedPlaylistsSync(mergedPlaylists);

          if (!remotePlaylists.length && localPlaylists.length) {
            setLibraryPlaylistFeedback("Playlists antigas migradas para a sua conta.");
          } else if (remotePlaylists.length && localPlaylists.length) {
            setLibraryPlaylistFeedback(
              "Playlists locais reconciliadas antes de sincronizar com a sua conta.",
            );
          }
        }
      } catch (error) {
        if (!cancelled) {
          setLibraryPlaylistFeedback(decodeErrorMessage(error));
        }
      } finally {
        if (!cancelled) {
          savedPlaylistsRemoteReadyRef.current = true;
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [authOwnerEmail]);

  useEffect(() => {
    if (authOwnerEmail === undefined || !studioAuthState?.authenticated) {
      return;
    }

    window.localStorage.setItem(
      playlistStorageKey,
      JSON.stringify({
        items: playlistItems,
        repeatEnabled: playlistRepeatEnabled,
      }),
    );
  }, [authOwnerEmail, playlistItems, playlistRepeatEnabled, playlistStorageKey]);

  useEffect(() => {
    if (authOwnerEmail === undefined || !studioAuthState?.authenticated) {
      return;
    }

    window.localStorage.setItem(
      savedPlaylistsStorageKey,
      JSON.stringify({
        playlists: savedPlaylists,
        selectedPlaylistId: selectedSavedPlaylistId,
      }),
    );
  }, [authOwnerEmail, savedPlaylists, selectedSavedPlaylistId, savedPlaylistsStorageKey]);

  useEffect(() => {
    if (authOwnerEmail === undefined || !studioAuthState?.authenticated || !savedPlaylistsRemoteReadyRef.current) {
      return;
    }

    if (savedPlaylistsSyncSkipRef.current) {
      savedPlaylistsSyncSkipRef.current = false;
      return;
    }

    const nextSignature = buildSavedPlaylistsSignature(savedPlaylists);
    if (savedPlaylistsLastSyncedSignatureRef.current === nextSignature) {
      return;
    }

    queueSavedPlaylistsSync(savedPlaylists);
  }, [authOwnerEmail, savedPlaylists]);

  useEffect(() => {
    if (authOwnerEmail === undefined || !studioAuthState?.authenticated) {
      return;
    }

    if (selectedSavedPlaylistId) {
      window.localStorage.setItem(
        savedPlaylistSelectionStorageKey,
        selectedSavedPlaylistId,
      );
      return;
    }

    window.localStorage.removeItem(savedPlaylistSelectionStorageKey);
  }, [authOwnerEmail, selectedSavedPlaylistId, savedPlaylistSelectionStorageKey]);

  useEffect(() => {
    if (authOwnerEmail === undefined || !studioAuthState?.authenticated) {
      return;
    }

    window.localStorage.setItem(
      sessionDisplayStorageKey,
      JSON.stringify(sessionDisplayMetadata),
    );
  }, [authOwnerEmail, sessionDisplayMetadata, sessionDisplayStorageKey]);

  useEffect(() => {
    if (authOwnerEmail === undefined || !studioAuthState?.authenticated) {
      return;
    }

    if (!defaultStemRoles?.length) {
      window.localStorage.removeItem(defaultStemRolesStorageKey);
      return;
    }

    window.localStorage.setItem(
      defaultStemRolesStorageKey,
      JSON.stringify(defaultStemRoles),
    );
  }, [authOwnerEmail, defaultStemRoles, defaultStemRolesStorageKey]);

  useEffect(() => {
    if (authOwnerEmail === undefined || !studioAuthState?.authenticated) {
      return;
    }

    window.localStorage.setItem(
      metronomeEnabledStorageKey,
      JSON.stringify(metronomeEnabled),
    );
  }, [authOwnerEmail, metronomeEnabled, metronomeEnabledStorageKey]);

  useEffect(() => {
    if (authOwnerEmail === undefined || !studioAuthState?.authenticated) {
      return;
    }

    window.localStorage.setItem(
      countInEnabledStorageKey,
      JSON.stringify(countInEnabled),
    );
  }, [authOwnerEmail, countInEnabled, countInEnabledStorageKey]);

  useEffect(() => {
    if (authOwnerEmail === undefined || !studioAuthState?.authenticated) {
      return;
    }

    window.localStorage.setItem(
      magnetEnabledStorageKey,
      JSON.stringify(magnetEnabled),
    );
  }, [authOwnerEmail, magnetEnabled, magnetEnabledStorageKey]);

  useEffect(() => {
    if (!selectedSavedPlaylistId) {
      playlistDraftBindingRef.current = {
        playlistId: null,
        playlistName: "",
      };
      setPlaylistDraftName("");
      return;
    }

    const selectedSavedPlaylist =
      savedPlaylists.find((savedPlaylist) => savedPlaylist.id === selectedSavedPlaylistId) ?? null;
    if (!selectedSavedPlaylist) {
      return;
    }

    const previousBinding = playlistDraftBindingRef.current;
    const nextPlaylistName = selectedSavedPlaylist.name;
    const selectionChanged = previousBinding.playlistId !== selectedSavedPlaylist.id;

    setPlaylistDraftName((currentDraftName) => {
      if (selectionChanged || currentDraftName === previousBinding.playlistName) {
        return nextPlaylistName;
      }

      return currentDraftName;
    });

    playlistDraftBindingRef.current = {
      playlistId: selectedSavedPlaylist.id,
      playlistName: nextPlaylistName,
    };
  }, [savedPlaylists, selectedSavedPlaylistId]);

  useEffect(() => {
    setPlaylistVisibleCount(PLAYLIST_RENDER_BATCH_SIZE);
  }, [selectedSavedPlaylistId, screen]);

  useEffect(() => {
    if (authOwnerEmail === undefined || !studioAuthState?.authenticated) {
      return;
    }

    window.localStorage.setItem(
      savedLoopAutomationStorageKey,
      JSON.stringify(savedLoopAutomationEnabled),
    );
  }, [authOwnerEmail, savedLoopAutomationEnabled, savedLoopAutomationStorageKey]);

  useEffect(() => {
    if (authOwnerEmail === undefined || !studioAuthState?.authenticated) {
      return;
    }

    window.localStorage.setItem(
      sessionLoopPreferencesStorageKey,
      JSON.stringify(sessionLoopPreferences),
    );
  }, [authOwnerEmail, sessionLoopPreferences, sessionLoopPreferencesStorageKey]);

  useEffect(() => {
    return () => {
      stopAnimationLoop();
      stopAllSources();
      const context = audioContextRef.current;
      masterGainRef.current = null;
      if (context) {
        void context.close().catch(() => {});
      }
    };
  }, []);

  useEffect(() => {
    if (!currentSessionStorageKey) {
      loopPresetsRef.current = [];
      loadedLoopPresetIdsRef.current = [];
      loopSchedulerRef.current = createEmptyLoopSchedulerState();
      loadedLoopPresetStorageKeyRef.current = currentSessionStorageKey;
      setLoopPresets([]);
      setSelectedLoopPresetId(null);
      setLoadedLoopPresetIds([]);
      setActiveScheduledLoopId(null);
      setActiveScheduledLoopPassCount(0);
      return;
    }

    try {
      const raw = readScopedStorageValue(
        currentSessionStorageKey,
        currentSessionLegacyStorageKey ?? currentSessionStorageKey,
      );
      if (!raw) {
        loopPresetsRef.current = [];
        loadedLoopPresetIdsRef.current = [];
        loopSchedulerRef.current = createEmptyLoopSchedulerState();
        loadedLoopPresetStorageKeyRef.current = currentSessionStorageKey;
        setLoopPresets([]);
        setSelectedLoopPresetId(null);
        setLoadedLoopPresetIds([]);
        setActiveScheduledLoopId(null);
        setActiveScheduledLoopPassCount(0);
        return;
      }

      const parsed = JSON.parse(raw) as unknown[];
      const nextLoopPresets = sortLoopPresets(
        (Array.isArray(parsed) ? parsed : [])
          .map((candidate) => sanitizeLoopPreset(candidate))
          .filter((candidate): candidate is LoopPreset => Boolean(candidate)),
      );
      loopPresetsRef.current = nextLoopPresets;
      loadedLoopPresetIdsRef.current = [];
      loopSchedulerRef.current = createEmptyLoopSchedulerState();
      loadedLoopPresetStorageKeyRef.current = currentSessionStorageKey;
      setLoopPresets(nextLoopPresets);
      setSelectedLoopPresetId(null);
      setLoadedLoopPresetIds([]);
      setActiveScheduledLoopId(null);
      setActiveScheduledLoopPassCount(0);
    } catch {
      loopPresetsRef.current = [];
      loadedLoopPresetIdsRef.current = [];
      loopSchedulerRef.current = createEmptyLoopSchedulerState();
      loadedLoopPresetStorageKeyRef.current = currentSessionStorageKey;
      setLoopPresets([]);
      setSelectedLoopPresetId(null);
      setLoadedLoopPresetIds([]);
      setActiveScheduledLoopId(null);
      setActiveScheduledLoopPassCount(0);
    }
  }, [currentSessionLegacyStorageKey, currentSessionStorageKey]);

  useEffect(() => {
    if (
      !currentSessionStorageKey ||
      loadedLoopPresetStorageKeyRef.current !== currentSessionStorageKey
    ) {
      return;
    }

    window.localStorage.setItem(currentSessionStorageKey, JSON.stringify(loopPresets));
  }, [currentSessionStorageKey, loopPresets]);

  useEffect(() => {
    if (!savedLoopAutomationEnabledRef.current) {
      return;
    }

    const nextLoadedLoopPresetIds = sortLoopPresets(loopPresets).map(
      (loopPreset) => loopPreset.id,
    );

    if (!nextLoadedLoopPresetIds.length) {
      clearLoadedLoopAutomation();
      return;
    }

    if (
      areOrderedStringArraysEqual(
        loadedLoopPresetIdsRef.current,
        nextLoadedLoopPresetIds,
      )
    ) {
      return;
    }

    commitLoadedLoopPresetIds(nextLoadedLoopPresetIds);
    resetLoopSchedulerForPosition(getCurrentTransportTime(), nextLoadedLoopPresetIds);
  }, [loopPresets, savedLoopAutomationEnabled]);

  useEffect(() => {
    if (!currentPlaybackCueStorageKey) {
      playbackCuesRef.current = [];
      loadedPlaybackCueStorageKeyRef.current = currentPlaybackCueStorageKey;
      setPlaybackCues([]);
      setSelectedPlaybackCueId(null);
      setPlaybackCueDraftLabel("");
      return;
    }

    try {
      const raw = readScopedStorageValue(
        currentPlaybackCueStorageKey,
        currentPlaybackLegacyStorageKey ?? currentPlaybackCueStorageKey,
      );
      if (!raw) {
        playbackCuesRef.current = [];
        loadedPlaybackCueStorageKeyRef.current = currentPlaybackCueStorageKey;
        setPlaybackCues([]);
        setSelectedPlaybackCueId(null);
        setPlaybackCueDraftLabel("");
        return;
      }

      const parsed = JSON.parse(raw) as unknown[];
      const nextPlaybackCues = sortPlaybackCues(
        (Array.isArray(parsed) ? parsed : [])
          .map((candidate) => sanitizePlaybackCue(candidate))
          .filter((candidate): candidate is PlaybackCue => Boolean(candidate)),
      );
      playbackCuesRef.current = nextPlaybackCues;
      loadedPlaybackCueStorageKeyRef.current = currentPlaybackCueStorageKey;
      setPlaybackCues(nextPlaybackCues);
      setSelectedPlaybackCueId(null);
      setPlaybackCueDraftLabel("");
    } catch {
      playbackCuesRef.current = [];
      loadedPlaybackCueStorageKeyRef.current = currentPlaybackCueStorageKey;
      setPlaybackCues([]);
      setSelectedPlaybackCueId(null);
      setPlaybackCueDraftLabel("");
    }
  }, [currentPlaybackCueStorageKey, currentPlaybackLegacyStorageKey]);

  useEffect(() => {
    if (
      !currentPlaybackCueStorageKey ||
      loadedPlaybackCueStorageKeyRef.current !== currentPlaybackCueStorageKey
    ) {
      return;
    }

    window.localStorage.setItem(currentPlaybackCueStorageKey, JSON.stringify(playbackCues));
  }, [currentPlaybackCueStorageKey, playbackCues]);

  useEffect(() => {
    if (!currentMixSnapshotStorageKey) {
      loadedMixSnapshotStorageKeyRef.current = currentMixSnapshotStorageKey;
      setMixSnapshots([]);
      return;
    }

    try {
      const raw = readScopedStorageValue(
        currentMixSnapshotStorageKey,
        currentMixSnapshotLegacyStorageKey ?? currentMixSnapshotStorageKey,
      );
      if (!raw) {
        loadedMixSnapshotStorageKeyRef.current = currentMixSnapshotStorageKey;
        setMixSnapshots([]);
        return;
      }

      const parsed = JSON.parse(raw) as unknown[];
      const nextMixSnapshots = sortMixSnapshots(
        (Array.isArray(parsed) ? parsed : [])
          .map((candidate) => sanitizeMixSnapshot(candidate))
          .filter((candidate): candidate is MixSnapshot => Boolean(candidate)),
      );
      loadedMixSnapshotStorageKeyRef.current = currentMixSnapshotStorageKey;
      setMixSnapshots(nextMixSnapshots);
    } catch {
      loadedMixSnapshotStorageKeyRef.current = currentMixSnapshotStorageKey;
      setMixSnapshots([]);
    }
  }, [currentMixSnapshotLegacyStorageKey, currentMixSnapshotStorageKey]);

  useEffect(() => {
    if (
      !currentMixSnapshotStorageKey ||
      loadedMixSnapshotStorageKeyRef.current !== currentMixSnapshotStorageKey
    ) {
      return;
    }

    window.localStorage.setItem(currentMixSnapshotStorageKey, JSON.stringify(mixSnapshots));
  }, [currentMixSnapshotStorageKey, mixSnapshots]);

  useEffect(() => {
    transportViewportDirtyRef.current = false;
  }, [selectedSessionSlug]);

  useEffect(() => {
    if (!transportDuration) {
      return;
    }

    const nextViewportSeconds = transportViewportDirtyRef.current
      ? clampTransportViewportSeconds(transportViewportSecondsRef.current, transportDuration)
      : getDefaultTransportViewportSeconds(transportDuration);

    if (nextViewportSeconds !== transportViewportSecondsRef.current) {
      commitTransportViewportSeconds(nextViewportSeconds);
      return;
    }

    setTransportViewportSeconds(nextViewportSeconds);
  }, [selectedSessionSlug, transportDuration]);

  useEffect(() => {
    if (authOwnerEmail === undefined) {
      return;
    }

    if (!studioAuthState?.authenticated) {
      setCatalog(null);
      setCatalogLoading(false);
      setCatalogError(null);
      return;
    }

    let cancelled = false;

    async function loadCatalog() {
      try {
        setCatalogLoading(true);
        setCatalogError(null);
        const response = PUBLIC_STUDIO_DEMO
          ? await fetch(resolvePublicCatalogUrl())
          : await fetch(resolveStudioApiUrl("library"), {
              credentials: "same-origin",
            });
        if (!PUBLIC_STUDIO_DEMO && response.status === 401) {
          if (!cancelled) {
            setStudioAuthState((currentValue) =>
              currentValue
                ? {
                    ...currentValue,
                    authenticated: false,
                    ownerEmail: null,
                    user: null,
                    session: null,
                  }
                : currentValue,
            );
            setAuthOwnerEmail(null);
          }
          return;
        }

        if (!response.ok) {
          throw new Error(`Nao consegui ler o manifesto da biblioteca (${response.status}).`);
        }

        const nextCatalog = (await response.json()) as CatalogManifest;
        if (!cancelled) {
          setCatalog(nextCatalog);
        }
      } catch (error) {
        if (!cancelled) {
          setCatalogError(decodeErrorMessage(error));
        }
      } finally {
        if (!cancelled) {
          setCatalogLoading(false);
        }
      }
    }

    void loadCatalog();

    return () => {
      cancelled = true;
    };
  }, [authOwnerEmail, studioAuthState?.authenticated]);

  useEffect(() => {
    const catalogSessions = catalog?.sessions ?? [];

    if (!catalogSessions.length) {
      return;
    }

    let cancelled = false;

    async function enrichCatalogDisplayMetadata() {
      const pendingSessions = catalogSessions.filter((session) => {
        const metadata = sessionDisplayMetadataRef.current[session.slug];
        const baseDisplay = buildBaseSessionDisplay(session);
        return (
          !metadata ||
          ((!metadata.album || !metadata.album.trim()) && !baseDisplay.album) ||
          ((!metadata.artworkUrl || !metadata.artworkUrl.trim()) && !baseDisplay.artworkUrl)
        );
      });

      if (!pendingSessions.length) {
        return;
      }

      const nextMetadataEntries: Record<string, SessionDisplayMetadata> = {};

      for (const session of pendingSessions) {
        const baseDisplay = buildBaseSessionDisplay(session);
        nextMetadataEntries[session.slug] = {
          title: baseDisplay.title,
          artist: baseDisplay.artist,
          album: baseDisplay.album,
          artworkUrl: baseDisplay.artworkUrl,
          updatedAt: new Date().toISOString(),
        };
      }

      if (cancelled || !Object.keys(nextMetadataEntries).length) {
        return;
      }

      const mergedMetadata = {
        ...sessionDisplayMetadataRef.current,
        ...nextMetadataEntries,
      };
      sessionDisplayMetadataRef.current = mergedMetadata;
      setSessionDisplayMetadata(mergedMetadata);
    }

    void enrichCatalogDisplayMetadata();

    return () => {
      cancelled = true;
    };
  }, [catalog]);

  useEffect(() => {
    if (
      authOwnerEmail === undefined ||
      !studioAuthState?.authenticated ||
      catalogAutoLoadRef.current ||
      catalogLoading ||
      importing ||
      !catalog?.sessions.length
    ) {
      return;
    }

    if (stemsRef.current.length > 0) {
      return;
    }

    const savedSlug = readScopedStorageValue(lastSessionStorageKey, LAST_SESSION_STORAGE_KEY);
    const session =
      catalog.sessions.find((item) => item.slug === savedSlug) ?? catalog.sessions[0] ?? null;

    if (!session) {
      return;
    }

    catalogAutoLoadRef.current = true;
    void handleCatalogSessionLoad(session, {
      preserveScreen: true,
      preloadPlayback: false,
    }).catch((error) => {
      setLoadError(decodeErrorMessage(error));
      catalogAutoLoadRef.current = false;
    });
  }, [authOwnerEmail, catalog, catalogLoading, importing, lastSessionStorageKey, studioAuthState?.authenticated]);

  useEffect(() => {
    if (!catalog?.sessions.length || !playing) {
      return;
    }

    const sessionBySlug = new Map(catalog.sessions.map((session) => [session.slug, session]));
    const warmedSessionSlugs = new Set<string>();
    const selectedSavedPlaylist =
      savedPlaylists.find((savedPlaylist) => savedPlaylist.id === selectedSavedPlaylistId) ?? null;
    const selectedSavedPlaylistItems = selectedSavedPlaylist?.items ?? [];
    const lookaheadTargets: PlaylistItem[] = [];
    const pushLookaheadTarget = (playlistItem: PlaylistItem | null) => {
      if (!playlistItem) {
        return;
      }

      lookaheadTargets.push(playlistItem);
    };

    if (activePlaybackSource === "saved" && activePlaylistItemId) {
      const currentSavedPlaylistIndex = selectedSavedPlaylistItems.findIndex(
        (playlistItem) => playlistItem.id === activePlaylistItemId,
      );
      const nextSavedPlaylistItem =
        currentSavedPlaylistIndex >= 0
          ? selectedSavedPlaylistItems[currentSavedPlaylistIndex + 1] ?? null
          : null;
      pushLookaheadTarget(nextSavedPlaylistItem);

      if (!nextSavedPlaylistItem) {
        pushLookaheadTarget(playlistItems[0] ?? null);
      }

      if (!nextSavedPlaylistItem && !playlistItems.length && playlistRepeatEnabled) {
        pushLookaheadTarget(selectedSavedPlaylistItems[0] ?? null);
      }

      if (lookaheadTargets.length < 2) {
        pushLookaheadTarget(
          nextSavedPlaylistItem
            ? selectedSavedPlaylistItems[currentSavedPlaylistIndex + 2] ?? playlistItems[0] ?? null
            : playlistItems[1] ?? null,
        );
      }
    } else if (activePlaybackSource === "queue" && activePlaylistItemId) {
      const currentQueueIndex = playlistItems.findIndex(
        (playlistItem) => playlistItem.id === activePlaylistItemId,
      );
      pushLookaheadTarget(
        currentQueueIndex >= 0 ? playlistItems[currentQueueIndex + 1] ?? null : null,
      );

      if (lookaheadTargets.length < 2) {
        const shouldLoopBackToSavedPlaylist =
          currentQueueIndex >= 0 &&
          currentQueueIndex + 1 >= playlistItems.length &&
          playlistRepeatEnabled;
        pushLookaheadTarget(
          shouldLoopBackToSavedPlaylist ? selectedSavedPlaylistItems[0] ?? null : null,
        );
      }
    } else if (selectedSavedPlaylistItems.length) {
      pushLookaheadTarget(selectedSavedPlaylistItems[0] ?? null);
      pushLookaheadTarget(selectedSavedPlaylistItems[1] ?? playlistItems[0] ?? null);
    } else {
      pushLookaheadTarget(playlistItems[0] ?? null);
      pushLookaheadTarget(playlistItems[1] ?? null);
    }

    for (const playlistItem of lookaheadTargets) {
      if (warmedSessionSlugs.has(playlistItem.sessionSlug)) {
        continue;
      }
      const session = sessionBySlug.get(playlistItem.sessionSlug) ?? null;
      if (!session) {
        continue;
      }
      warmedSessionSlugs.add(playlistItem.sessionSlug);
      const preferredStemRoles = resolvePlaybackItemStemRoles(playlistItem, session);
      void warmSessionForPlayback(session, preferredStemRoles);
    }
  }, [
    activePlaybackSource,
    activePlaylistItemId,
    catalog,
    defaultStemRoles,
    playing,
    playlistItems,
    playlistRepeatEnabled,
    savedPlaylists,
    selectedSavedPlaylistId,
  ]);

  useEffect(() => {
    function handlePointerMove(event: PointerEvent) {
      const currentLoopDragState = loopDragRef.current;
      if (currentLoopDragState) {
        const transportRect = currentLoopDragState.waveformElement.getBoundingClientRect();
        if (transportRect.width <= 0) {
          return;
        }
        const durationSeconds = transportDurationRef.current || 0;
        if (durationSeconds <= 0) {
          return;
        }

        const snapStepSeconds = getActiveSnapStepSeconds();
        const minimumGapSeconds = getLoopMinimumGapSeconds();
        const ratio = clampNumber(
          (event.clientX - transportRect.left) / transportRect.width,
          0,
          1,
        );
        const viewportRange = getTransportViewportRange(
          getCurrentTransportTime(),
          durationSeconds,
          transportViewportSecondsRef.current,
        );
        const pointedTime = snapTimeToGrid(
          viewportRange.startSeconds + ratio * viewportRange.durationSeconds,
          snapStepSeconds,
          durationSeconds,
        );

        if (currentLoopDragState.handle === "start") {
          const currentLoopEnd = loopEndRef.current ?? currentLoopDragState.originEndSeconds;
          const nextLoopStart = snapTimeToGridWithinBounds(
            pointedTime,
            snapStepSeconds,
            0,
            Math.max(0, currentLoopEnd - minimumGapSeconds),
            durationSeconds,
          );
          setLoopBounds(nextLoopStart, currentLoopEnd);
          return;
        }

        if (currentLoopDragState.handle === "end") {
          const currentLoopStart = loopStartRef.current ?? currentLoopDragState.originStartSeconds;
          const nextLoopEnd = snapTimeToGridWithinBounds(
            pointedTime,
            snapStepSeconds,
            currentLoopStart + minimumGapSeconds,
            durationSeconds,
            durationSeconds,
          );
          setLoopBounds(currentLoopStart, nextLoopEnd);
          return;
        }

        const deltaSeconds =
          ((event.clientX - currentLoopDragState.originClientX) / transportRect.width) *
          viewportRange.durationSeconds;
        const nextLoopStart = snapTimeToGridWithinBounds(
          currentLoopDragState.originStartSeconds + deltaSeconds,
          snapStepSeconds,
          0,
          Math.max(0, durationSeconds - minimumGapSeconds),
          durationSeconds,
        );
        const nextLoopEnd = snapTimeToGridWithinBounds(
          currentLoopDragState.originEndSeconds + deltaSeconds,
          snapStepSeconds,
          nextLoopStart + minimumGapSeconds,
          durationSeconds,
          durationSeconds,
        );
        setLoopBounds(nextLoopStart, nextLoopEnd);
        return;
      }

      const currentPlaybackCueDragState = playbackCueDragRef.current;
      if (currentPlaybackCueDragState) {
        if (currentPlaybackCueDragState.waveformElement.getBoundingClientRect().width <= 0) {
          return;
        }

        const durationSeconds = transportDurationRef.current || 0;
        if (durationSeconds <= 0) {
          return;
        }

        if (
          !currentPlaybackCueDragState.didMove &&
          Math.abs(event.clientX - currentPlaybackCueDragState.originClientX) >= 2
        ) {
          currentPlaybackCueDragState.didMove = true;
        }

        const viewportRange = getTransportViewportRange(
          getCurrentTransportTime(),
          durationSeconds,
          transportViewportSecondsRef.current,
        );
        const pointedTime = resolveWaveformPointedTime(
          event.clientX,
          currentPlaybackCueDragState.waveformElement,
          viewportRange.startSeconds,
          viewportRange.durationSeconds,
          durationSeconds,
        );
        if (pointedTime === null) {
          return;
        }

        handlePlaybackCueDragMove(
          currentPlaybackCueDragState.cueId,
          currentPlaybackCueDragState.handle,
          snapTimeToGrid(pointedTime, getActiveSnapStepSeconds(), durationSeconds),
          durationSeconds,
        );
        return;
      }

      const currentTransportSelectionDrag = transportSelectionDragRef.current;
      if (!currentTransportSelectionDrag) {
        return;
      }

      const selectionRect = currentTransportSelectionDrag.waveformElement.getBoundingClientRect();
      if (selectionRect.width <= 0) {
        return;
      }

      if (
        !currentTransportSelectionDrag.didMove &&
        Math.abs(event.clientX - currentTransportSelectionDrag.originClientX) >= 4
      ) {
        currentTransportSelectionDrag.didMove = true;
      }

      if (!currentTransportSelectionDrag.didMove) {
        return;
      }

      const ratio = clampNumber(
        (event.clientX - selectionRect.left) / selectionRect.width,
        0,
        1,
      );
      const pointedTime = snapTimeToGrid(
        currentTransportSelectionDrag.viewportStartSeconds +
          ratio * currentTransportSelectionDrag.viewportDurationSeconds,
        getActiveSnapStepSeconds(),
        currentTransportSelectionDrag.durationSeconds,
      );
      commitTransportSelection(
        createTransportSelection(
          currentTransportSelectionDrag.originTimeSeconds,
          pointedTime,
        ),
      );
    }

    function handlePointerUp(event: PointerEvent) {
      if (loopDragRef.current && loopDragRef.current.pointerId === event.pointerId) {
        loopDragRef.current = null;
        return;
      }

      if (
        playbackCueDragRef.current &&
        playbackCueDragRef.current.pointerId === event.pointerId
      ) {
        if (playbackCueDragRef.current.didMove) {
          suppressNextWaveformSeekRef.current = true;
        }
        playbackCueDragRef.current = null;
        return;
      }

      if (
        transportSelectionDragRef.current &&
        transportSelectionDragRef.current.pointerId === event.pointerId
      ) {
        if (transportSelectionDragRef.current.didMove) {
          suppressNextWaveformSeekRef.current = true;
        }
        transportSelectionDragRef.current = null;
      }
    }

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
    window.addEventListener("pointercancel", handlePointerUp);

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", handlePointerUp);
    };
  }, [catalog, selectedSessionSlug]);

  function commitStems(nextStems: StudioStem[]) {
    const ordered = sortStems(nextStems);
    stemsRef.current = ordered;
    setStems(ordered);
    setTransportWaveform(buildTransportWaveformSummary(ordered));
    const nextDuration = computeTransportDuration(ordered);
    transportDurationRef.current = nextDuration;
    setTransportDuration(nextDuration);
    if (!transportClockRef.current.isPlaying) {
      const boundedPausedAtSeconds = clampNumber(
        transportClockRef.current.pausedAtSeconds,
        0,
        nextDuration || 0,
      );
      transportClockRef.current.pausedAtSeconds = boundedPausedAtSeconds;
      setCurrentTime(boundedPausedAtSeconds);
    }
  }

  function commitSelectedSessionSlug(nextSelectedSessionSlug: string | null) {
    selectedSessionSlugRef.current = nextSelectedSessionSlug;
    setSelectedSessionSlug(nextSelectedSessionSlug);
  }

  function commitTransportViewportSeconds(nextTransportViewportSeconds: number) {
    transportViewportSecondsRef.current = nextTransportViewportSeconds;
    setTransportViewportSeconds(nextTransportViewportSeconds);
  }

  function commitTransportSelection(nextTransportSelection: TransportSelection | null) {
    transportSelectionRef.current = nextTransportSelection;
    setTransportSelection(nextTransportSelection);
  }

  function commitPrimaryStemId(nextPrimaryStemId: string | null) {
    primaryStemIdRef.current = nextPrimaryStemId;
    setPrimaryStemId(nextPrimaryStemId);
  }

  function commitMixSnapshots(nextMixSnapshots: MixSnapshot[]) {
    setMixSnapshots(sortMixSnapshots(nextMixSnapshots));
  }

  function createTransportSelection(
    firstTimeSeconds: number,
    secondTimeSeconds: number,
  ): TransportSelection | null {
    const startSeconds = Math.min(firstTimeSeconds, secondTimeSeconds);
    const endSeconds = Math.max(firstTimeSeconds, secondTimeSeconds);
    return endSeconds > startSeconds + NAVIGATION_POINT_EPSILON_SECONDS
      ? {
          startSeconds,
          endSeconds,
        }
      : null;
  }

  function getSelectedTransportRange() {
    const currentTransportSelection = transportSelectionRef.current;
    if (
      !currentTransportSelection ||
      currentTransportSelection.endSeconds <=
        currentTransportSelection.startSeconds + NAVIGATION_POINT_EPSILON_SECONDS
    ) {
      return null;
    }

    return currentTransportSelection;
  }

  function getCurrentLoopRange() {
    if (
      loopStartRef.current === null ||
      loopEndRef.current === null ||
      loopEndRef.current <= loopStartRef.current + NAVIGATION_POINT_EPSILON_SECONDS
    ) {
      return null;
    }

    return {
      startSeconds: loopStartRef.current,
      endSeconds: loopEndRef.current,
    } satisfies TransportSelection;
  }

  function resolveWaveformPointedTime(
    clientX: number,
    waveformElement: HTMLButtonElement,
    viewportStartSeconds: number,
    viewportDurationSeconds: number,
    durationSeconds: number,
  ) {
    const rect = waveformElement.getBoundingClientRect();
    if (rect.width <= 0 || durationSeconds <= 0) {
      return null;
    }

    const ratio = clampNumber((clientX - rect.left) / rect.width, 0, 1);
    return clampNumber(
      viewportStartSeconds + ratio * viewportDurationSeconds,
      0,
      durationSeconds,
    );
  }

  function buildLoopPresetLabelFromDraft(index: number) {
    const customLabel = playbackCueDraftLabel.trim();
    return customLabel || buildLoopPresetLabel(index);
  }

  function areOrderedStringArraysEqual(currentValues: string[], nextValues: string[]) {
    return (
      currentValues.length === nextValues.length &&
      currentValues.every((currentValue, index) => currentValue === nextValues[index])
    );
  }

  function commitLoopPresets(nextLoopPresets: LoopPreset[]) {
    const ordered = sortLoopPresets(nextLoopPresets);
    loopPresetsRef.current = ordered;
    setLoopPresets(ordered);
  }

  function commitPlaybackCues(nextPlaybackCues: PlaybackCue[]) {
    const ordered = sortPlaybackCues(nextPlaybackCues);
    playbackCuesRef.current = ordered;
    setPlaybackCues(ordered);
  }

  function commitLoadedLoopPresetIds(nextLoadedLoopPresetIds: string[]) {
    loadedLoopPresetIdsRef.current = nextLoadedLoopPresetIds;
    setLoadedLoopPresetIds(nextLoadedLoopPresetIds);
  }

  function commitLoopScheduler(nextLoopSchedulerState: LoopSchedulerState) {
    loopSchedulerRef.current = nextLoopSchedulerState;
    setActiveScheduledLoopId(nextLoopSchedulerState.activePresetId);
    setActiveScheduledLoopPassCount(nextLoopSchedulerState.activePassCount);
  }

  function commitPlaylistItems(nextPlaylistItems: PlaylistItem[]) {
    playlistItemsRef.current = nextPlaylistItems;
    setPlaylistItems(nextPlaylistItems);
  }

  function commitPlaylistRepeatEnabled(nextPlaylistRepeatEnabled: boolean) {
    playlistRepeatEnabledRef.current = nextPlaylistRepeatEnabled;
    setPlaylistRepeatEnabled(nextPlaylistRepeatEnabled);
  }

  function commitActivePlaybackTarget(
    nextActivePlaylistItemId: string | null,
    nextActivePlaybackSource: PlaybackItemSource | null,
  ) {
    activePlaylistItemIdRef.current = nextActivePlaylistItemId;
    setActivePlaylistItemId(nextActivePlaylistItemId);
    activePlaybackSourceRef.current = nextActivePlaybackSource;
    setActivePlaybackSource(nextActivePlaybackSource);
  }

  function commitSavedPlaylists(nextSavedPlaylists: SavedPlaylist[]) {
    savedPlaylistsRef.current = nextSavedPlaylists;
    setSavedPlaylists(nextSavedPlaylists);
  }

  function commitSelectedSavedPlaylistId(nextSelectedSavedPlaylistId: string | null) {
    selectedSavedPlaylistIdRef.current = nextSelectedSavedPlaylistId;
    setSelectedSavedPlaylistId(nextSelectedSavedPlaylistId);
  }

  async function persistSavedPlaylistsToServer(nextSavedPlaylists: SavedPlaylist[]) {
    if (PUBLIC_STUDIO_DEMO) {
      const normalizedPlaylists = cloneSavedPlaylists(nextSavedPlaylists);
      const signature = buildSavedPlaylistsSignature(normalizedPlaylists);
      savedPlaylistsLastSyncedSignatureRef.current = signature;
      return normalizedPlaylists;
    }

    const response = await fetch(resolveStudioApiUrl("playlists"), {
      method: "PUT",
      credentials: "same-origin",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        playlists: cloneSavedPlaylists(nextSavedPlaylists),
      }),
    });

    if (!response.ok) {
      throw new Error(`Nao consegui salvar as playlists no servidor (${response.status}).`);
    }

    const payload = (await response.json()) as SavedPlaylistsApiPayload;
    const normalizedPlaylists = (Array.isArray(payload.playlists) ? payload.playlists : [])
      .map((candidate) => sanitizeSavedPlaylist(candidate))
      .filter((candidate): candidate is SavedPlaylist => Boolean(candidate));
    const signature = buildSavedPlaylistsSignature(normalizedPlaylists);
    savedPlaylistsLastSyncedSignatureRef.current = signature;
    return normalizedPlaylists;
  }

  function queueSavedPlaylistsSync(nextSavedPlaylists: SavedPlaylist[]) {
    if (PUBLIC_STUDIO_DEMO) {
      void persistSavedPlaylistsToServer(nextSavedPlaylists).catch((error) => {
        savedPlaylistsLastSyncedSignatureRef.current = null;
        setLibraryPlaylistFeedback(decodeErrorMessage(error));
      });
      return;
    }

    savedPlaylistsSyncChainRef.current = savedPlaylistsSyncChainRef.current
      .catch(() => {})
      .then(() => persistSavedPlaylistsToServer(nextSavedPlaylists))
      .catch((error) => {
        savedPlaylistsLastSyncedSignatureRef.current = null;
        setLibraryPlaylistFeedback(decodeErrorMessage(error));
      });
  }

  function commitSessionLoopPreferences(nextSessionLoopPreferences: Record<string, boolean>) {
    sessionLoopPreferencesRef.current = nextSessionLoopPreferences;
    setSessionLoopPreferences(nextSessionLoopPreferences);
  }

  function commitDefaultStemRoles(nextDefaultStemRoles: SelectableStemRole[] | null) {
    const normalizedStemRoles = normalizeStoredSelectableStemRoles(nextDefaultStemRoles);
    defaultStemRolesRef.current = normalizedStemRoles;
    setDefaultStemRoles(normalizedStemRoles);
  }

  function commitSessionDisplayMetadata(
    nextSessionDisplayMetadata: Record<string, SessionDisplayMetadata>,
  ) {
    sessionDisplayMetadataRef.current = nextSessionDisplayMetadata;
    setSessionDisplayMetadata(nextSessionDisplayMetadata);
  }

  function updateLoopPresetEditorDraft(
    loopPresetId: string,
    patch: AnnotationEditorDraft,
  ) {
    setLoopPresetEditorDrafts((currentDrafts) => ({
      ...currentDrafts,
      [loopPresetId]: {
        ...(currentDrafts[loopPresetId] ?? {}),
        ...patch,
      },
    }));
  }

  function clearLoopPresetEditorDraftField(
    loopPresetId: string,
    field: keyof AnnotationEditorDraft,
  ) {
    setLoopPresetEditorDrafts((currentDrafts) => {
      const currentDraft = currentDrafts[loopPresetId];
      if (!currentDraft || !(field in currentDraft)) {
        return currentDrafts;
      }

      const nextDraft = { ...currentDraft };
      delete nextDraft[field];

      if (Object.keys(nextDraft).length === 0) {
        const nextDrafts = { ...currentDrafts };
        delete nextDrafts[loopPresetId];
        return nextDrafts;
      }

      return {
        ...currentDrafts,
        [loopPresetId]: nextDraft,
      };
    });
  }

  function updatePlaybackCueEditorDraft(
    playbackCueId: string,
    patch: AnnotationEditorDraft,
  ) {
    setPlaybackCueEditorDrafts((currentDrafts) => ({
      ...currentDrafts,
      [playbackCueId]: {
        ...(currentDrafts[playbackCueId] ?? {}),
        ...patch,
      },
    }));
  }

  function clearPlaybackCueEditorDraftField(
    playbackCueId: string,
    field: keyof AnnotationEditorDraft,
  ) {
    setPlaybackCueEditorDrafts((currentDrafts) => {
      const currentDraft = currentDrafts[playbackCueId];
      if (!currentDraft || !(field in currentDraft)) {
        return currentDrafts;
      }

      const nextDraft = { ...currentDraft };
      delete nextDraft[field];

      if (Object.keys(nextDraft).length === 0) {
        const nextDrafts = { ...currentDrafts };
        delete nextDrafts[playbackCueId];
        return nextDrafts;
      }

      return {
        ...currentDrafts,
        [playbackCueId]: nextDraft,
      };
    });
  }

  function getCurrentSessionDurationSeconds() {
    const loadedDurationSeconds = transportDurationRef.current;
    if (loadedDurationSeconds > 0) {
      return loadedDurationSeconds;
    }

    const currentSession =
      catalog?.sessions.find((session) => session.slug === selectedSessionSlugRef.current) ?? null;
    return currentSession?.durationSeconds ?? 0;
  }

  function getSessionDisplay(session: CatalogSession | null) {
    return buildSessionDisplay(
      session,
      session ? sessionDisplayMetadataRef.current[session.slug] ?? null : null,
    );
  }

  function commitPlaybackRate(nextPlaybackRate: number) {
    const boundedRate = clampNumber(nextPlaybackRate, MIN_PLAYBACK_RATE, MAX_PLAYBACK_RATE);
    playbackRateRef.current = boundedRate;
    setPlaybackRate(boundedRate);
  }

  function commitGlobalVolume(nextGlobalVolume: number) {
    const boundedVolume = clampNumber(nextGlobalVolume, 0, MAX_GLOBAL_VOLUME);
    globalVolumeRef.current = boundedVolume;
    setGlobalVolume(boundedVolume);
  }

  function commitMetronomeEnabled(nextMetronomeEnabled: boolean) {
    metronomeEnabledRef.current = nextMetronomeEnabled;
    setMetronomeEnabled(nextMetronomeEnabled);
  }

  function commitCountInEnabled(nextCountInEnabled: boolean) {
    countInEnabledRef.current = nextCountInEnabled;
    setCountInEnabled(nextCountInEnabled);
  }

  function commitMagnetEnabled(nextMagnetEnabled: boolean) {
    magnetEnabledRef.current = nextMagnetEnabled;
    setMagnetEnabled(nextMagnetEnabled);
  }

  function commitTrackRepeatEnabled(nextTrackRepeatEnabled: boolean) {
    trackRepeatEnabledRef.current = nextTrackRepeatEnabled;
    setTrackRepeatEnabled(nextTrackRepeatEnabled);
  }

  function commitRepeatMode(nextRepeatMode: RepeatMode) {
    commitTrackRepeatEnabled(nextRepeatMode === "one");
    commitPlaylistRepeatEnabled(nextRepeatMode === "all");
  }

  function commitSavedLoopAutomationEnabled(nextSavedLoopAutomationEnabled: boolean) {
    savedLoopAutomationEnabledRef.current = nextSavedLoopAutomationEnabled;
    setSavedLoopAutomationEnabled(nextSavedLoopAutomationEnabled);
  }

  function commitLoopStart(nextLoopStart: number | null) {
    loopStartRef.current = nextLoopStart;
    setLoopStartSeconds(nextLoopStart);
  }

  function commitLoopEnd(nextLoopEnd: number | null) {
    loopEndRef.current = nextLoopEnd;
    setLoopEndSeconds(nextLoopEnd);
  }

  function getCurrentSnapStepSeconds() {
    const currentSession =
      catalog?.sessions.find((session) => session.slug === selectedSessionSlugRef.current) ?? null;
    if (!currentSession?.bpm) {
      return null;
    }

    return 60 / currentSession.bpm / 4;
  }

  function getActiveSnapStepSeconds() {
    if (!magnetEnabledRef.current) {
      return null;
    }

    return getCurrentSnapStepSeconds();
  }

  function getCurrentSessionBeatDurationSeconds() {
    const currentSession =
      catalog?.sessions.find((session) => session.slug === selectedSessionSlugRef.current) ?? null;
    if (!currentSession?.bpm || !Number.isFinite(currentSession.bpm) || currentSession.bpm <= 0) {
      return null;
    }

    return 60 / currentSession.bpm;
  }

  function getLoopMinimumGapSeconds() {
    return Math.max(getActiveSnapStepSeconds() ?? 0.05, 0.05);
  }

  function getLoadedLoopPresets(explicitLoadedLoopPresetIds = loadedLoopPresetIdsRef.current) {
    const selectedLoopPresetIds = new Set(explicitLoadedLoopPresetIds);
    return sortLoopPresets(
      loopPresetsRef.current.filter((loopPreset) => selectedLoopPresetIds.has(loopPreset.id)),
    );
  }

  function hasActiveLoopBounds(
    loopStartSeconds = loopStartRef.current,
    loopEndSeconds = loopEndRef.current,
  ) {
    return (
      loopStartSeconds !== null &&
      loopEndSeconds !== null &&
      loopEndSeconds > loopStartSeconds
    );
  }

  function resetLoopSchedulerForPosition(
    positionSeconds: number,
    explicitLoadedLoopPresetIds = loadedLoopPresetIdsRef.current,
  ) {
    if (hasActiveLoopBounds()) {
      commitLoopScheduler(createEmptyLoopSchedulerState());
      return;
    }

    const loadedLoopPresets = getLoadedLoopPresets(explicitLoadedLoopPresetIds);
    if (!loadedLoopPresets.length) {
      commitLoopScheduler(createEmptyLoopSchedulerState());
      return;
    }

    const nextLoopSchedulerState = createLoopSchedulerStateForPosition(
      positionSeconds,
      loadedLoopPresets,
    );
    commitLoopScheduler(nextLoopSchedulerState);
  }

  function setLoopBounds(nextLoopStart: number | null, nextLoopEnd: number | null) {
    commitLoopStart(nextLoopStart);
    commitLoopEnd(nextLoopEnd);

    if (savedLoopAutomationEnabledRef.current || loadedLoopPresetIdsRef.current.length) {
      resetLoopSchedulerForPosition(getCurrentTransportTime());
    }
  }

  function clearLoadedLoopAutomation() {
    if (
      !loadedLoopPresetIdsRef.current.length &&
      !loopSchedulerRef.current.activePresetId &&
      !loopSchedulerRef.current.completedPresetIds.length
    ) {
      return;
    }

    commitLoadedLoopPresetIds([]);
    commitLoopScheduler(createEmptyLoopSchedulerState());
  }

  function readStoredLoopPresets(sessionIdentity: string | null) {
    if (!sessionIdentity || authOwnerEmail === undefined || !studioAuthState?.authenticated || !authOwnerEmail) {
      return [] satisfies LoopPreset[];
    }

    try {
      const raw = readScopedStorageValue(
        buildLoopPresetStorageKey(sessionIdentity, authOwnerEmail),
        buildLoopPresetStorageKey(sessionIdentity, null),
      );
      if (!raw) {
        return [] satisfies LoopPreset[];
      }

      const parsed = JSON.parse(raw) as unknown[];
      return sortLoopPresets(
        (Array.isArray(parsed) ? parsed : [])
          .map((candidate) => sanitizeLoopPreset(candidate))
          .filter((candidate): candidate is LoopPreset => Boolean(candidate)),
      );
    } catch {
      return [] satisfies LoopPreset[];
    }
  }

  function resolvePlaybackCueLabel(kind: PlaybackCue["kind"]) {
    const customLabel = playbackCueDraftLabel.trim();
    if (customLabel) {
      return customLabel;
    }

    const nextIndex = playbackCuesRef.current.filter((playbackCue) => playbackCue.kind === kind).length;
    return kind === "marker"
      ? `Marca ${String(nextIndex + 1).padStart(2, "0")}`
      : `Regiao ${String(nextIndex + 1).padStart(2, "0")}`;
  }

  function getSavedLoopAutomationPreference(sessionIdentity: string | null) {
    if (!sessionIdentity) {
      return Boolean(savedLoopAutomationEnabledRef.current);
    }

    const scopedPreference = sessionLoopPreferencesRef.current[sessionIdentity];
    if (typeof scopedPreference === "boolean") {
      return scopedPreference;
    }

    return Boolean(savedLoopAutomationEnabledRef.current);
  }

  function applySavedLoopAutomationToCurrentSession(
    shouldUseSavedLoops: boolean,
    explicitLoopPresets = loopPresetsRef.current,
    positionSeconds = getCurrentTransportTime(),
  ) {
    if (!shouldUseSavedLoops) {
      clearLoadedLoopAutomation();
      return;
    }

    const orderedLoopPresets = sortLoopPresets(explicitLoopPresets);
    if (!orderedLoopPresets.length) {
      clearLoadedLoopAutomation();
      return;
    }

    const nextLoadedLoopPresetIds = orderedLoopPresets.map((loopPreset) => loopPreset.id);
    commitLoadedLoopPresetIds(nextLoadedLoopPresetIds);
    resetLoopSchedulerForPosition(positionSeconds, nextLoadedLoopPresetIds);
  }

  function getCurrentTransportTime() {
    const clock = transportClockRef.current;
    if (!clock.isPlaying) {
      return clock.pausedAtSeconds;
    }

    const context = audioContextRef.current;
    if (!context) {
      return clock.pausedAtSeconds;
    }

    return Math.max(
      clock.startedOffsetSeconds,
      clock.startedOffsetSeconds +
        (context.currentTime - clock.startedAtContextTime) * playbackRateRef.current,
    );
  }

  function stopAnimationLoop() {
    if (animationFrameRef.current !== null) {
      window.cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
  }

  function stopCountInSource() {
    if (countInGainNodeRef.current) {
      try {
        countInGainNodeRef.current.disconnect();
      } catch {
        // Ignora desconexões tardias.
      }
    }
    if (countInSourceRef.current) {
      try {
        countInSourceRef.current.stop();
      } catch {
        // Ignora fontes já encerradas.
      }
      try {
        countInSourceRef.current.disconnect();
      } catch {
        // Ignora desconexões tardias.
      }
    }
    countInSourceRef.current = null;
    countInGainNodeRef.current = null;
  }

  function finalizeTransportEnded() {
    stopAllSources();
    stopAnimationLoop();
    transportClockRef.current.isPlaying = false;
    transportClockRef.current.pausedAtSeconds = transportDurationRef.current;
    setPlaying(false);
    setCurrentTime(transportDurationRef.current);
  }

  function restartTransportFromBeginning() {
    transportClockRef.current.pausedAtSeconds = 0;
    resetLoopSchedulerForPosition(0);
    setCurrentTime(0);
    void syncPlayback(stemsRef.current, 0);
  }

  function handleTransportEnded() {
    const repeatMode = resolveRepeatMode(
      trackRepeatEnabledRef.current,
      playlistRepeatEnabledRef.current,
    );

    if (activePlaylistItemIdRef.current) {
      if (repeatMode === "one") {
        restartTransportFromBeginning();
        return;
      }

      void handleAdvancePlaylistPlayback();
      return;
    }

    if (repeatMode === "one") {
      restartTransportFromBeginning();
      return;
    }

    finalizeTransportEnded();
  }

  function startAnimationLoop() {
    stopAnimationLoop();

    const tick = () => {
      const nextTime = getCurrentTransportTime();
      const duration = transportDurationRef.current;
      const nextLoopStart = loopStartRef.current;
      const nextLoopEnd = loopEndRef.current;
      const loadedLoopPresets = getLoadedLoopPresets();
      const manualLoopIsActive = hasActiveLoopBounds(nextLoopStart, nextLoopEnd);

      if (
        manualLoopIsActive &&
        nextLoopStart !== null &&
        nextLoopEnd !== null &&
        nextTime >= nextLoopEnd
      ) {
        void syncPlayback(stemsRef.current, nextLoopStart);
        return;
      }

      if (!manualLoopIsActive && loadedLoopPresets.length > 0) {
        const currentLoopSchedulerState = loopSchedulerRef.current;
        const activeLoopPreset =
          loadedLoopPresets.find(
            (loopPreset) => loopPreset.id === currentLoopSchedulerState.activePresetId,
          ) ?? null;

        if (activeLoopPreset && nextTime >= activeLoopPreset.endSeconds) {
          const nextRepeatCount = clampRepeatCount(activeLoopPreset.repeatCount);

          if (currentLoopSchedulerState.activePassCount < nextRepeatCount) {
            commitLoopScheduler({
              ...currentLoopSchedulerState,
              activePassCount: currentLoopSchedulerState.activePassCount + 1,
            });
            void syncPlayback(stemsRef.current, activeLoopPreset.startSeconds);
            return;
          }

          commitLoopScheduler({
            activePresetId: null,
            activePassCount: 0,
            completedPresetIds: [
              ...new Set([
                ...currentLoopSchedulerState.completedPresetIds,
                activeLoopPreset.id,
              ]),
            ],
          });
        }

        const nextLoopSchedulerState = loopSchedulerRef.current;
        if (!nextLoopSchedulerState.activePresetId) {
          const nextActiveLoopPreset =
            loadedLoopPresets.find((loopPreset) => {
              return (
                !nextLoopSchedulerState.completedPresetIds.includes(loopPreset.id) &&
                nextTime >= loopPreset.startSeconds &&
                nextTime < loopPreset.endSeconds
              );
            }) ?? null;

          if (nextActiveLoopPreset) {
            commitLoopScheduler({
              ...nextLoopSchedulerState,
              activePresetId: nextActiveLoopPreset.id,
              activePassCount: 1,
            });
          }
        }
      }

      if (duration > 0 && nextTime >= duration + 0.08) {
        handleTransportEnded();
        return;
      }

      setCurrentTime(nextTime);
      animationFrameRef.current = window.requestAnimationFrame(tick);
    };

    animationFrameRef.current = window.requestAnimationFrame(tick);
  }

  async function ensureAudioContext() {
    if (audioContextRef.current) {
      return audioContextRef.current;
    }

    const audioWindow = window as Window & {
      webkitAudioContext?: typeof AudioContext;
    };
    const AudioContextCtor = globalThis.AudioContext ?? audioWindow.webkitAudioContext;

    if (!AudioContextCtor) {
      throw new Error("Este navegador nao oferece Web Audio para tocar as stems.");
    }

    const context = new AudioContextCtor({
      latencyHint: "interactive",
    });
    const masterGain = context.createGain();
    masterGain.gain.setValueAtTime(globalVolumeRef.current, context.currentTime);
    masterGain.connect(context.destination);
    audioContextRef.current = context;
    masterGainRef.current = masterGain;
    return context;
  }

  function stopAllSources() {
    stopCountInSource();

    for (const runtime of Object.values(stemRuntimeRef.current)) {
      if (runtime.gainNode) {
        try {
          runtime.gainNode.disconnect();
        } catch {
          // Ignora desconexões tardias.
        }
      }
      if (runtime.playbackSource) {
        try {
          runtime.playbackSource.stop();
        } catch {
          // Ignora fontes já encerradas.
        }
        try {
          runtime.playbackSource.disconnect();
        } catch {
          // Ignora desconexões tardias.
        }
      }
      runtime.playbackSource = null;
      runtime.gainNode = null;
    }
  }

  function updateStem(stemId: string, mutate: (stem: StudioStem) => StudioStem) {
    const nextStems = stemsRef.current.map((stem) => {
      if (stem.id !== stemId) {
        return stem;
      }
      return mutate(stem);
    });
    commitStems(nextStems);
  }

  async function readAssetSource(source: StemAssetSource) {
    if (source.kind === "file") {
      return source.file.arrayBuffer();
    }

    const response = await fetch(source.url);
    if (!response.ok) {
      throw new Error(`Nao consegui baixar o audio remoto (${response.status}).`);
    }

    return response.arrayBuffer();
  }

  function getDecodedBufferFromCache(cacheKey: string) {
    const cachedEntry = decodedBufferCacheRef.current[cacheKey];
    return cachedEntry instanceof AudioBuffer ? cachedEntry : null;
  }

  async function readAssetSourceCached(cacheKey: string, source: StemAssetSource) {
    const cachedEntry = assetArrayBufferCacheRef.current[cacheKey];
    if (cachedEntry instanceof ArrayBuffer) {
      return cachedEntry;
    }
    if (isPromiseLike(cachedEntry)) {
      return cachedEntry;
    }

    const nextPromise = readAssetSource(source)
      .then((audioData) => {
        assetArrayBufferCacheRef.current[cacheKey] = audioData;
        return audioData;
      })
      .catch((error) => {
        delete assetArrayBufferCacheRef.current[cacheKey];
        throw error;
      });
    assetArrayBufferCacheRef.current[cacheKey] = nextPromise;
    return nextPromise;
  }

  async function decodeStemBufferCached(
    cacheKey: string,
    source: StemAssetSource,
    context: AudioContext,
  ) {
    const cachedEntry = decodedBufferCacheRef.current[cacheKey];
    if (cachedEntry instanceof AudioBuffer) {
      return cachedEntry;
    }
    if (isPromiseLike(cachedEntry)) {
      return cachedEntry;
    }

    const nextPromise = (async () => {
      const audioData = await readAssetSourceCached(cacheKey, source);
      const decodedBuffer = await context.decodeAudioData(audioData.slice(0));
      decodedBufferCacheRef.current[cacheKey] = decodedBuffer;
      return decodedBuffer;
    })().catch((error) => {
      delete decodedBufferCacheRef.current[cacheKey];
      throw error;
    });
    decodedBufferCacheRef.current[cacheKey] = nextPromise;
    return nextPromise;
  }

  function applyDecodedStemToState(stemId: string, decodedBuffer: AudioBuffer) {
    updateStem(stemId, (currentStem) => {
      const decodedWaveform =
        currentStem.waveformPeaks && currentStem.waveformPeaks.pointCount > 0
          ? null
          : buildWaveformSummary(decodedBuffer);
      const waveformPeaks = currentStem.waveformPeaks ?? decodedWaveform?.peaks ?? null;
      const waveformPresentation = buildStemWaveformPresentation(waveformPeaks);
      return {
        ...currentStem,
        durationSeconds: waveformPresentation.durationSeconds ?? decodedBuffer.duration,
        sampleRateHz: decodedBuffer.sampleRate,
        decodeState: "ready",
        errorMessage: null,
        waveformPeaks,
        waveformPath: waveformPresentation.summary?.envelopePath ?? decodedWaveform?.envelopePath ?? null,
        waveformTracePath:
          waveformPresentation.summary?.tracePath ?? decodedWaveform?.tracePath ?? null,
        peakCount: waveformPresentation.summary?.peakCount ?? decodedWaveform?.peakCount ?? 0,
      };
    });
  }

  async function warmStemBuffer(
    stemId: string,
    currentToken: number,
    contextPromise: Promise<AudioContext>,
  ) {
    const runtime = stemRuntimeRef.current[stemId];
    if (!runtime) {
      return null;
    }
    if (runtime.buffer) {
      return runtime.buffer;
    }

    try {
      const context = await contextPromise;
      const decodedBuffer = await decodeStemBufferCached(runtime.cacheKey, runtime.assetSource, context);
      if (loadingTokenRef.current !== currentToken || stemRuntimeRef.current[stemId] !== runtime) {
        return decodedBuffer;
      }
      runtime.buffer = decodedBuffer;
      applyDecodedStemToState(stemId, decodedBuffer);
      return decodedBuffer;
    } catch (error) {
      if (loadingTokenRef.current !== currentToken || stemRuntimeRef.current[stemId] !== runtime) {
        return null;
      }

      updateStem(stemId, (currentStem) => ({
        ...currentStem,
        decodeState: "error",
        errorMessage: decodeErrorMessage(error),
        waveformPeaks: currentStem.waveformPeaks,
        waveformPath: currentStem.waveformPath,
        waveformTracePath: currentStem.waveformTracePath,
      }));
      return null;
    }
  }

  async function ensureBuffersForPlayback(
    nextStems: StudioStem[],
    context: AudioContext,
    nextPosition = getCurrentTransportTime(),
  ) {
    const currentToken = loadingTokenRef.current;
    const requiredStems = nextStems.filter((stem) =>
      isMetronomeStem(stem)
        ? metronomeEnabledRef.current
        : isStemIncludedInMix(stem, nextStems),
    );
    const metronomeStem = getMetronomeStem(nextStems);
    const shouldWarmCountInMetronome =
      countInEnabledRef.current &&
      nextPosition <= NAVIGATION_POINT_EPSILON_SECONDS &&
      Boolean(getCurrentSessionBeatDurationSeconds()) &&
      Boolean(metronomeStem);

    if (
      shouldWarmCountInMetronome &&
      metronomeStem &&
      !requiredStems.some((stem) => stem.id === metronomeStem.id)
    ) {
      requiredStems.push(metronomeStem);
    }

    if (!requiredStems.length) {
      return;
    }

    await Promise.all(
      requiredStems.map(async (stem) => {
        const runtime = stemRuntimeRef.current[stem.id];
        if (!runtime || runtime.buffer) {
          return;
        }

        const decodedBuffer = await warmStemBuffer(stem.id, currentToken, Promise.resolve(context));
        if (!decodedBuffer) {
          return;
        }
        runtime.buffer = decodedBuffer;
      }),
    );
  }

  function getCountInDelaySeconds(nextStems: StudioStem[], nextPosition: number) {
    if (
      !countInEnabledRef.current ||
      nextPosition > NAVIGATION_POINT_EPSILON_SECONDS
    ) {
      return 0;
    }

    const beatDurationSeconds = getCurrentSessionBeatDurationSeconds();
    if (!beatDurationSeconds) {
      return 0;
    }

    const metronomeStem = getMetronomeStem(nextStems);
    if (!metronomeStem) {
      return 0;
    }

    const metronomeRuntime = stemRuntimeRef.current[metronomeStem.id];
    if (!metronomeRuntime?.buffer) {
      return 0;
    }

    const countInMusicDurationSeconds = Math.min(
      beatDurationSeconds * 4,
      metronomeRuntime.buffer.duration,
    );
    if (countInMusicDurationSeconds <= 0) {
      return 0;
    }

    return countInMusicDurationSeconds / playbackRateRef.current;
  }

  function scheduleCountInIfNeeded(
    context: AudioContext,
    nextStems: StudioStem[],
    nextPosition: number,
  ) {
    const countInDelaySeconds = getCountInDelaySeconds(nextStems, nextPosition);
    if (countInDelaySeconds <= 0) {
      return 0;
    }

    const metronomeStem = getMetronomeStem(nextStems);
    if (!metronomeStem) {
      return 0;
    }

    const metronomeRuntime = stemRuntimeRef.current[metronomeStem.id];
    if (!metronomeRuntime?.buffer) {
      return 0;
    }

    const countInMusicDurationSeconds = countInDelaySeconds * playbackRateRef.current;
    const countInSource = context.createBufferSource();
    countInSource.buffer = metronomeRuntime.buffer;
    countInSource.playbackRate.setValueAtTime(playbackRateRef.current, context.currentTime);
    const gainNode = context.createGain();
    gainNode.gain.setValueAtTime(metronomeStem.volume, context.currentTime);
    countInSource.connect(gainNode);
    gainNode.connect(masterGainRef.current ?? context.destination);
    countInSource.start(context.currentTime, 0, countInMusicDurationSeconds);
    countInSourceRef.current = countInSource;
    countInGainNodeRef.current = gainNode;
    countInSource.onended = () => {
      if (countInSourceRef.current === countInSource) {
        countInSourceRef.current = null;
      }
      if (countInGainNodeRef.current === gainNode) {
        try {
          gainNode.disconnect();
        } catch {
          // Ignora desconexões tardias.
        }
        countInGainNodeRef.current = null;
      }
    };

    return countInDelaySeconds;
  }

  async function syncPlayback(nextStems = stemsRef.current, nextPosition = getCurrentTransportTime()) {
    if (!transportClockRef.current.isPlaying) {
      return;
    }

    const context = await ensureAudioContext();
    if (context.state === "suspended") {
      await context.resume();
    }

    await ensureBuffersForPlayback(nextStems, context, nextPosition);
    if (!transportClockRef.current.isPlaying) {
      return;
    }

    const playbackGeneration = playbackGenerationRef.current + 1;
    playbackGenerationRef.current = playbackGeneration;
    stopAllSources();
    const now = context.currentTime;
    const playbackDelaySeconds = scheduleCountInIfNeeded(context, nextStems, nextPosition);
    const playbackStartAtContextTime = now + playbackDelaySeconds;
    const transportEndSeconds = computeTransportDuration(nextStems);
    transportClockRef.current.startedOffsetSeconds = nextPosition;
    transportClockRef.current.startedAtContextTime = playbackStartAtContextTime;

    let controllingSource: AudioBufferSourceNode | null = null;
    let controllingSourceDurationSeconds = -1;
    for (const stem of nextStems) {
      const shouldStartStem = isMetronomeStem(stem)
        ? metronomeEnabledRef.current
        : isStemIncludedInMix(stem, nextStems);
      if (!shouldStartStem) {
        continue;
      }

      const runtime = stemRuntimeRef.current[stem.id];
      if (!runtime?.buffer) {
        continue;
      }

      const stemEndSeconds = isMetronomeStem(stem)
        ? transportEndSeconds
        : stem.durationSeconds ?? runtime.buffer.duration;
      const boundedStemEndSeconds = clampNumber(
        stemEndSeconds,
        0,
        runtime.buffer.duration,
      );

      if (
        nextPosition >= runtime.buffer.duration ||
        boundedStemEndSeconds <= nextPosition + NAVIGATION_POINT_EPSILON_SECONDS
      ) {
        continue;
      }

      const source = context.createBufferSource();
      source.buffer = runtime.buffer;
      source.playbackRate.setValueAtTime(playbackRateRef.current, now);
      const gainNode = context.createGain();
      gainNode.gain.setValueAtTime(0, now);
      gainNode.gain.linearRampToValueAtTime(stem.volume, now + 0.03);
      source.connect(gainNode);
      gainNode.connect(masterGainRef.current ?? context.destination);
      const sourceDurationSeconds = boundedStemEndSeconds - nextPosition;
      source.start(playbackStartAtContextTime, nextPosition, sourceDurationSeconds);
      runtime.playbackSource = source;
      runtime.gainNode = gainNode;

      const playbackDurationSeconds = sourceDurationSeconds / playbackRateRef.current;
      if (playbackDurationSeconds > controllingSourceDurationSeconds) {
        controllingSourceDurationSeconds = playbackDurationSeconds;
        controllingSource = source;
      }
    }

    if (controllingSource) {
      controllingSource.onended = () => {
        if (playbackGenerationRef.current !== playbackGeneration) {
          return;
        }
        if (!transportClockRef.current.isPlaying) {
          return;
        }
        handleTransportEnded();
      };
    }

    setCurrentTime(nextPosition);
    startAnimationLoop();
  }

  function pauseTransport() {
    const pausedAtSeconds = clampNumber(getCurrentTransportTime(), 0, transportDurationRef.current || 0);
    transportClockRef.current.isPlaying = false;
    transportClockRef.current.pausedAtSeconds = pausedAtSeconds;
    stopAnimationLoop();
    stopAllSources();
    setPlaying(false);
    setCurrentTime(pausedAtSeconds);
  }

  async function playTransport(targetStems = stemsRef.current) {
    const context = await ensureAudioContext();
    if (context.state === "suspended") {
      await context.resume();
    }

    const nextStems = targetStems;

    if (
      savedLoopAutomationEnabledRef.current &&
      !loadedLoopPresetIdsRef.current.length &&
      loopPresetsRef.current.length
    ) {
      applySavedLoopAutomationToCurrentSession(true, loopPresetsRef.current);
    }

    const nextOffset = clampNumber(
      transportClockRef.current.pausedAtSeconds,
      0,
      transportDurationRef.current || 0,
    );
    resetLoopSchedulerForPosition(nextOffset);
    transportClockRef.current.isPlaying = true;
    transportClockRef.current.startedOffsetSeconds = nextOffset;
    transportClockRef.current.startedAtContextTime = context.currentTime;
    setPlaying(true);
    await syncPlayback(nextStems, nextOffset);
  }

  function resetTransport() {
    const shouldKeepPlaying = transportClockRef.current.isPlaying;
    transportClockRef.current.pausedAtSeconds = 0;
    resetLoopSchedulerForPosition(0);
    setCurrentTime(0);

    if (shouldKeepPlaying) {
      void syncPlayback(stemsRef.current, 0);
      return;
    }

    stopAllSources();
  }

  function stopTransport() {
    transportClockRef.current.isPlaying = false;
    transportClockRef.current.pausedAtSeconds = 0;
    resetLoopSchedulerForPosition(0);
    stopAnimationLoop();
    stopAllSources();
    setPlaying(false);
    setCurrentTime(0);
  }

  function handleTogglePlayback() {
    if (playing) {
      pauseTransport();
      return;
    }

    void playTransport();
  }

  function clearLoadedSession() {
    stopAnimationLoop();
    stopAllSources();
    transportClockRef.current = {
      isPlaying: false,
      startedAtContextTime: 0,
      startedOffsetSeconds: 0,
      pausedAtSeconds: 0,
    };
    stemRuntimeRef.current = {};
    setSelectedLoopPresetId(null);
    clearLoadedLoopAutomation();
    commitLoopStart(null);
    commitLoopEnd(null);
    commitTransportSelection(null);
    transportSelectionDragRef.current = null;
    suppressNextWaveformSeekRef.current = false;
    commitPlaybackRate(1);
    commitMetronomeEnabled(false);
    setPlaying(false);
    setCurrentTime(0);
    setTransportWaveform(null);
    setLoopPresetEditorDrafts({});
    setPlaybackCueEditorDrafts({});
    transportDurationRef.current = 0;
    setTransportDuration(0);
  }

  async function loadSessionWaveformCache(session: CatalogSession) {
    const cached = waveformCacheBySessionRef.current[session.slug];
    if (cached) {
      return cached;
    }

    try {
      const response = await fetch(buildSessionWaveformCacheUrl(session));
      if (!response.ok) {
        waveformCacheBySessionRef.current[session.slug] = {};
        return {};
      }

      const payload = (await response.json()) as WaveformCacheManifest;
      const sanitized = Object.fromEntries(
        Object.entries(payload.stems ?? {})
          .map(([relativePath, peaks]) => [relativePath, sanitizeWaveformPeaks(peaks)])
          .filter((entry): entry is [string, WaveformPeaks] => Boolean(entry[1])),
      );
      waveformCacheBySessionRef.current[session.slug] = sanitized;
      return sanitized;
    } catch {
      waveformCacheBySessionRef.current[session.slug] = {};
      return {};
    }
  }

  function applyWaveformCacheToLoadedSession(
    sessionSlug: string,
    waveformCacheByPath: Record<string, WaveformPeaks>,
  ) {
    if (selectedSessionSlugRef.current !== sessionSlug) {
      return;
    }

    let changed = false;
    const nextStems = stemsRef.current.map((stem) => {
      const cachedWaveform = sanitizeWaveformPeaks(waveformCacheByPath[stem.relativePath]);
      if (!cachedWaveform) {
        return stem;
      }

      const waveformPresentation = buildStemWaveformPresentation(cachedWaveform);
      const nextDurationSeconds = waveformPresentation.durationSeconds ?? stem.durationSeconds;
      const nextSampleRateHz = cachedWaveform.sampleRateHz ?? stem.sampleRateHz;
      if (
        stem.waveformPeaks === cachedWaveform &&
        stem.waveformPath === waveformPresentation.summary?.envelopePath &&
        stem.waveformTracePath === waveformPresentation.summary?.tracePath &&
        stem.durationSeconds === nextDurationSeconds &&
        stem.sampleRateHz === nextSampleRateHz
      ) {
        return stem;
      }

      changed = true;
      return {
        ...stem,
        durationSeconds: nextDurationSeconds,
        sampleRateHz: nextSampleRateHz,
        waveformPeaks: cachedWaveform,
        waveformPath: waveformPresentation.summary?.envelopePath ?? null,
        waveformTracePath: waveformPresentation.summary?.tracePath ?? null,
        peakCount: waveformPresentation.summary?.peakCount ?? 0,
      };
    });

    if (changed) {
      commitStems(nextStems);
    }
  }

  async function warmSessionForPlayback(
    session: CatalogSession,
    preferredStemRoles: SelectableStemRole[] | null = null,
  ) {
    const cachedTask = sessionWarmPromisesRef.current[session.slug];
    if (cachedTask) {
      return cachedTask;
    }

    const nextTask = (async () => {
      const context = await ensureAudioContext();
      const resolvedPreferredStemRoles =
        preferredStemRoles ?? resolvePreferredStemRolesForSession(session, defaultStemRolesRef.current);
      const preferredRoleSet = new Set(resolvedPreferredStemRoles);
      const selectedAssets = buildPresetAssets(session);
      const priorityAssets = selectedAssets.filter((asset) => {
        const classification = classifyStemRole(asset.fileName);
        return (
          (isSelectableStemRole(classification.role) &&
            preferredRoleSet.has(classification.role)) ||
          (classification.role === "metronome" &&
            (countInEnabledRef.current || metronomeEnabledRef.current))
        );
      });
      if (!priorityAssets.length) {
        return;
      }

      await Promise.all(
        priorityAssets.map(async (asset) => {
          const cacheKey = buildStemAssetCacheKey(asset.relativePath, asset.source);
          await decodeStemBufferCached(cacheKey, asset.source, context);
        }),
      );
    })().catch((error) => {
      delete sessionWarmPromisesRef.current[session.slug];
      throw error;
    });

    sessionWarmPromisesRef.current[session.slug] = nextTask;
    return nextTask;
  }

  async function loadImportedAssets(
    selectedAssets: ImportedStemAsset[],
    cachedWaveformsByPath: Record<string, WaveformPeaks> = {},
    preferredStemRoles: SelectableStemRole[] | null = null,
    options: {
      preloadPlayback?: boolean;
    } = {},
  ) {
    loadingTokenRef.current += 1;
    const currentToken = loadingTokenRef.current;
    setLoadError(null);
    setImporting(true);
    clearLoadedSession();

    const selectedStemRoleSet = preferredStemRoles ? new Set(preferredStemRoles) : null;
    const preparedStems = selectedAssets.map((asset) => {
      const classification = classifyStemRole(asset.fileName);
      const cacheKey = buildStemAssetCacheKey(asset.relativePath, asset.source);
      const cachedWaveform = sanitizeWaveformPeaks(cachedWaveformsByPath[asset.relativePath]);
      const cachedBuffer = getDecodedBufferFromCache(cacheKey);
      const decodedWaveform = !cachedWaveform && cachedBuffer ? buildWaveformSummary(cachedBuffer) : null;
      const waveformPeaks = cachedWaveform ?? decodedWaveform?.peaks ?? null;
      const waveformPresentation = buildStemWaveformPresentation(waveformPeaks);
      return {
        id: buildStemId(asset.relativePath),
        fileName: asset.fileName,
        relativePath: asset.relativePath,
        label: normalizeStemLabel(asset.fileName),
        role: classification.role,
        roleLabel: classification.label,
        sortOrder: classification.sortOrder,
        active: false,
        muted: false,
        soloed: false,
        volume: 0.85,
        durationSeconds: waveformPresentation.durationSeconds ?? cachedBuffer?.duration ?? null,
        sampleRateHz: waveformPeaks?.sampleRateHz ?? cachedBuffer?.sampleRate ?? null,
        decodeState: cachedBuffer ? ("ready" as const) : ("pending" as const),
        errorMessage: null,
        waveformPeaks,
        waveformPath:
          waveformPresentation.summary?.envelopePath ?? decodedWaveform?.envelopePath ?? null,
        waveformTracePath:
          waveformPresentation.summary?.tracePath ?? decodedWaveform?.tracePath ?? null,
        peakCount: waveformPresentation.summary?.peakCount ?? decodedWaveform?.peakCount ?? 0,
      } satisfies StudioStem;
    });

    const sortedStems = sortStems(preparedStems);
    const defaultPrimaryStemId = choosePrimaryStemId(sortedStems);
    const nextPrimaryStemId =
      selectedStemRoleSet && selectedStemRoleSet.size > 0
        ? sortedStems.find(
            (stem) =>
              !isMetronomeStem(stem) &&
              stem.role === "instrumental" &&
              selectedStemRoleSet.has(stem.role),
          )?.id ??
          sortedStems.find(
            (stem) =>
              !isMetronomeStem(stem) &&
              isSelectableStemRole(stem.role) &&
              selectedStemRoleSet.has(stem.role),
          )?.id ??
          defaultPrimaryStemId
        : defaultPrimaryStemId;
    const activatedStems = sortedStems.map((stem) => ({
      ...stem,
      active: isMetronomeStem(stem)
        ? false
        : selectedStemRoleSet && selectedStemRoleSet.size > 0
          ? isSelectableStemRole(stem.role) && selectedStemRoleSet.has(stem.role)
          : stem.id === nextPrimaryStemId,
    }));
    const runtimeByStemId = Object.fromEntries(
      selectedAssets.map((asset) => {
        const stemId = buildStemId(asset.relativePath);
        const cacheKey = buildStemAssetCacheKey(asset.relativePath, asset.source);
        return [
          stemId,
          {
            assetSource: asset.source,
            cacheKey,
            buffer: getDecodedBufferFromCache(cacheKey),
            playbackSource: null,
            gainNode: null,
          } satisfies StemRuntime,
        ] as const;
      }),
    );

    stemRuntimeRef.current = runtimeByStemId;

    commitPrimaryStemId(nextPrimaryStemId);
    commitStems(activatedStems);

    if (options.preloadPlayback ?? true) {
      const contextPromise = ensureAudioContext();
      void contextPromise.catch((error) => {
        if (loadingTokenRef.current === currentToken) {
          setLoadError(decodeErrorMessage(error));
        }
      });

      for (const stem of activatedStems) {
        const runtime = stemRuntimeRef.current[stem.id];
        if (!runtime || runtime.buffer) {
          continue;
        }
        void warmStemBuffer(stem.id, currentToken, contextPromise);
      }
    }

    if (loadingTokenRef.current === currentToken) {
      setImporting(false);
    }
  }

  async function handleCatalogSessionLoad(
    session: CatalogSession,
    options: SessionLoadOptions = {},
  ) {
    const sessionIdentity = `catalog:${session.slug}`;
    const nextSessionStemRoles =
      options.playlistStemRoles ??
      resolvePreferredStemRolesForSession(session, defaultStemRolesRef.current);
    const nextUseSavedLoopAutomation =
      options.useSavedLoopAutomation ?? getSavedLoopAutomationPreference(sessionIdentity);
    const storedLoopPresets = readStoredLoopPresets(sessionIdentity);
    const waveformCachePromise = loadSessionWaveformCache(session);

    if (options.playlistItemId) {
      commitActivePlaybackTarget(
        options.playlistItemId,
        options.playbackItemSource ?? "queue",
      );
    } else {
      commitActivePlaybackTarget(null, null);
      if (!options.preserveScreen) {
        setScreen("studio");
      }
    }

    commitSavedLoopAutomationEnabled(nextUseSavedLoopAutomation);
    commitSelectedSessionSlug(session.slug);
    if (authOwnerEmail !== undefined) {
      window.localStorage.setItem(lastSessionStorageKey, session.slug);
    }
    setMenuOpen(false);
    const waveformCache = waveformCacheBySessionRef.current[session.slug] ?? {};
    await loadImportedAssets(
      buildPresetAssets(session),
      waveformCache,
      nextSessionStemRoles,
      {
        preloadPlayback: options.preloadPlayback,
      },
    );
    void waveformCachePromise
      .then((resolvedWaveformCache) => {
        applyWaveformCacheToLoadedSession(session.slug, resolvedWaveformCache);
      })
      .catch(() => {});
    commitLoopPresets(storedLoopPresets);
    applySavedLoopAutomationToCurrentSession(nextUseSavedLoopAutomation, storedLoopPresets, 0);

    if (options.autoplay) {
      await playTransport();
    }
  }

  async function handleAdvancePlaylistPlayback() {
    const activePlaybackTarget = resolvePlaybackItemTarget();
    if (!activePlaybackTarget) {
      commitActivePlaybackTarget(null, null);
      finalizeTransportEnded();
      return;
    }

    const repeatMode = resolveRepeatMode(
      trackRepeatEnabledRef.current,
      playlistRepeatEnabledRef.current,
    );
    let nextPlaybackTarget:
      | {
          source: PlaybackItemSource;
          item: PlaylistItem;
        }
      | null = null;

    if (repeatMode === "one") {
      nextPlaybackTarget = {
        source: activePlaybackTarget.source,
        item: activePlaybackTarget.item,
      };
    } else if (activePlaybackTarget.source === "saved") {
      const nextSavedPlaylistItem =
        activePlaybackTarget.savedPlaylist?.items[activePlaybackTarget.index + 1] ?? null;
      const firstQueuedItem = playlistItemsRef.current[0] ?? null;
      const loopedSavedPlaylistItem =
        !nextSavedPlaylistItem && !firstQueuedItem && playlistRepeatEnabledRef.current
          ? activePlaybackTarget.savedPlaylist?.items[0] ?? null
          : null;

      nextPlaybackTarget = nextSavedPlaylistItem
        ? {
            source: "saved",
            item: nextSavedPlaylistItem,
          }
        : firstQueuedItem
          ? {
              source: "queue",
              item: firstQueuedItem,
            }
          : loopedSavedPlaylistItem
            ? {
                source: "saved",
                item: loopedSavedPlaylistItem,
              }
            : null;
    } else {
      const nextQueueItems = playlistItemsRef.current.filter(
        (playlistItem) => playlistItem.id !== activePlaybackTarget.item.id,
      );
      commitPlaylistItems(nextQueueItems);

      const nextQueueItem = nextQueueItems[0] ?? null;
      const selectedSavedPlaylist = getSelectedSavedPlaylist();
      const loopedSavedPlaylistItem =
        !nextQueueItem && playlistRepeatEnabledRef.current
          ? selectedSavedPlaylist?.items[0] ?? null
          : null;

      nextPlaybackTarget = nextQueueItem
        ? {
            source: "queue",
            item: nextQueueItem,
          }
        : loopedSavedPlaylistItem
          ? {
              source: "saved",
              item: loopedSavedPlaylistItem,
            }
          : null;
    }

    if (!nextPlaybackTarget) {
      commitActivePlaybackTarget(null, null);
      finalizeTransportEnded();
      return;
    }

    const nextSession =
      catalog?.sessions.find((session) => session.slug === nextPlaybackTarget.item.sessionSlug) ??
      null;

    if (!nextSession) {
      setLoadError("Nao consegui continuar a playlist porque uma das musicas nao esta na biblioteca.");
      commitActivePlaybackTarget(null, null);
      finalizeTransportEnded();
      return;
    }

    const nextPlaylistStemRoles = resolvePlaybackItemStemRoles(
      nextPlaybackTarget.item,
      nextSession,
    );

    try {
      await warmSessionForPlayback(nextSession, nextPlaylistStemRoles);
      await handleCatalogSessionLoad(nextSession, {
        autoplay: true,
        playlistItemId: nextPlaybackTarget.item.id,
        playbackItemSource: nextPlaybackTarget.source,
        useSavedLoopAutomation: nextPlaybackTarget.item.useSavedLoopAutomation,
        playlistStemRoles: nextPlaylistStemRoles,
      });
    } catch (error) {
      setLoadError(decodeErrorMessage(error));
      commitActivePlaybackTarget(null, null);
      finalizeTransportEnded();
    }
  }

  function handleSeek(nextTime: number) {
    const boundedTime = clampNumber(nextTime, 0, transportDurationRef.current || 0);
    transportClockRef.current.pausedAtSeconds = boundedTime;
    resetLoopSchedulerForPosition(boundedTime);
    setCurrentTime(boundedTime);

    if (transportClockRef.current.isPlaying) {
      void syncPlayback(stemsRef.current, boundedTime);
    }
  }

  function handleSeekFromWaveform(event: MouseEvent<HTMLButtonElement>) {
    if (suppressNextWaveformSeekRef.current) {
      suppressNextWaveformSeekRef.current = false;
      return;
    }

    const target = event.currentTarget;
    const rect = target.getBoundingClientRect();
    const ratio = clampNumber((event.clientX - rect.left) / rect.width, 0, 1);
    const durationSeconds = transportDurationRef.current || 0;
    const viewportRange = getTransportViewportRange(
      getCurrentTransportTime(),
      durationSeconds,
      transportViewportSecondsRef.current,
    );
    commitTransportSelection(null);
    handleSeek(viewportRange.startSeconds + ratio * viewportRange.durationSeconds);
  }

  function handleTransportSelectionPointerDown(event: ReactPointerEvent<HTMLButtonElement>) {
    if (event.button !== 0) {
      return;
    }

    const durationSeconds = transportDurationRef.current || 0;
    if (durationSeconds <= 0) {
      return;
    }

    const viewportRange = getTransportViewportRange(
      getCurrentTransportTime(),
      durationSeconds,
      transportViewportSecondsRef.current,
    );
    const pointedTime = resolveWaveformPointedTime(
      event.clientX,
      event.currentTarget,
      viewportRange.startSeconds,
      viewportRange.durationSeconds,
      durationSeconds,
    );
    if (pointedTime === null) {
      return;
    }

    transportSelectionDragRef.current = {
      pointerId: event.pointerId,
      originClientX: event.clientX,
      originTimeSeconds: snapTimeToGrid(
        pointedTime,
        getActiveSnapStepSeconds(),
        durationSeconds,
      ),
      didMove: false,
      waveformElement: event.currentTarget,
      viewportStartSeconds: viewportRange.startSeconds,
      viewportDurationSeconds: viewportRange.durationSeconds,
      durationSeconds,
    };
  }

  function getWaveformButtonFromOverlayElement(element: HTMLElement) {
    const waveformButton = element.closest(".studio-waveform-button");
    if (waveformButton instanceof HTMLButtonElement) {
      return waveformButton;
    }

    return transportWaveformButtonRef.current;
  }

  function handleLoopDragPointerDown(
    handle: LoopDragState["handle"],
    event: ReactPointerEvent<HTMLElement>,
  ) {
    if (loopStartRef.current === null || loopEndRef.current === null || loopEndRef.current <= loopStartRef.current) {
      return;
    }

    const waveformElement = getWaveformButtonFromOverlayElement(event.currentTarget);
    if (!waveformElement) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();
    loopDragRef.current = {
      handle,
      pointerId: event.pointerId,
      originClientX: event.clientX,
      originStartSeconds: loopStartRef.current,
      originEndSeconds: loopEndRef.current,
      waveformElement,
    };
  }

  function handlePlaybackCueDragMove(
    cueId: string,
    handle: PlaybackCueDragState["handle"],
    pointedTime: number,
    durationSeconds: number,
  ) {
    const minimumGapSeconds = getLoopMinimumGapSeconds();
    const timestamp = new Date().toISOString();

    commitPlaybackCues(
      playbackCuesRef.current.map((playbackCue) => {
        if (playbackCue.id !== cueId) {
          return playbackCue;
        }

        if (handle === "marker" || playbackCue.kind === "marker" || playbackCue.endSeconds === null) {
          const nextStartSeconds = snapTimeToGridWithinBounds(
            pointedTime,
            getActiveSnapStepSeconds(),
            0,
            durationSeconds,
            durationSeconds,
          );
          if (Math.abs(nextStartSeconds - playbackCue.startSeconds) <= NAVIGATION_POINT_EPSILON_SECONDS) {
            return playbackCue;
          }

          return {
            ...playbackCue,
            startSeconds: nextStartSeconds,
            updatedAt: timestamp,
          };
        }

        if (handle === "start") {
          const nextStartSeconds = snapTimeToGridWithinBounds(
            pointedTime,
            getActiveSnapStepSeconds(),
            0,
            Math.max(0, playbackCue.endSeconds - minimumGapSeconds),
            durationSeconds,
          );
          if (Math.abs(nextStartSeconds - playbackCue.startSeconds) <= NAVIGATION_POINT_EPSILON_SECONDS) {
            return playbackCue;
          }

          return {
            ...playbackCue,
            startSeconds: nextStartSeconds,
            updatedAt: timestamp,
          };
        }

        const nextEndSeconds = snapTimeToGridWithinBounds(
          pointedTime,
          getActiveSnapStepSeconds(),
          playbackCue.startSeconds + minimumGapSeconds,
          durationSeconds,
          durationSeconds,
        );
        if (Math.abs(nextEndSeconds - playbackCue.endSeconds) <= NAVIGATION_POINT_EPSILON_SECONDS) {
          return playbackCue;
        }

        return {
          ...playbackCue,
          endSeconds: nextEndSeconds,
          updatedAt: timestamp,
        };
      }),
    );
    setSelectedPlaybackCueId(cueId);
  }

  function handlePlaybackCueDragPointerDown(
    cueId: string,
    handle: PlaybackCueDragState["handle"],
    event: ReactPointerEvent<HTMLElement>,
  ) {
    if (event.button !== 0) {
      return;
    }

    const waveformElement = getWaveformButtonFromOverlayElement(event.currentTarget);
    if (!waveformElement) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();
    setSelectedPlaybackCueId(cueId);
    playbackCueDragRef.current = {
      cueId,
      handle,
      pointerId: event.pointerId,
      originClientX: event.clientX,
      didMove: false,
      waveformElement,
    };
  }

  function stopLoopOverlayEvent(event: MouseEvent<HTMLElement> | ReactPointerEvent<HTMLElement>) {
    event.preventDefault();
    event.stopPropagation();
  }

  function renderPlaybackCueOverlayLabel(playbackCue: PlaybackCue) {
    return (
      <span className="studio-playback-cue-label">
        <span className="studio-playback-cue-label-text">{playbackCue.label}</span>
        <span
          className="studio-playback-cue-label-delete"
          role="button"
          aria-label={`Apagar ${playbackCue.kind === "marker" ? "marcação" : "região"} ${playbackCue.label}`}
          title="Apagar"
          onPointerDown={stopLoopOverlayEvent}
          onClick={(event) => {
            stopLoopOverlayEvent(event);
            handleDeletePlaybackCue(playbackCue.id);
          }}
        >
          ×
        </span>
      </span>
    );
  }

  function closeLibraryActionsMenu(target: EventTarget | null) {
    const element = target instanceof Element ? target : null;
    if (!element) {
      return;
    }

    document
      .querySelectorAll("details.studio-library-actions-menu[open]")
      .forEach((candidate) => {
        if (candidate instanceof HTMLDetailsElement && candidate.contains(element)) {
          candidate.open = false;
        }
      });
  }

  function collapseNestedLibraryActions(detailsElement: HTMLDetailsElement) {
    detailsElement
      .querySelectorAll("details.studio-library-actions-menu[open]")
      .forEach((candidate) => {
        if (candidate instanceof HTMLDetailsElement) {
          candidate.open = false;
        }
      });
  }

  function handleTransportViewportZoom(direction: "in" | "out") {
    const durationSeconds = transportDurationRef.current || 0;
    if (durationSeconds <= 0) {
      return;
    }

    transportViewportDirtyRef.current = true;
    const zoomFactor =
      direction === "in"
        ? TRANSPORT_VIEWPORT_ZOOM_IN_FACTOR
        : TRANSPORT_VIEWPORT_ZOOM_OUT_FACTOR;
    commitTransportViewportSeconds(
      clampTransportViewportSeconds(
        transportViewportSecondsRef.current * zoomFactor,
        durationSeconds,
      ),
    );
  }

  function commitPlaylistItemStemRoles(
    playlistItemId: string,
    nextSelectedStemRoles: SelectableStemRole[] | null,
  ) {
    const sanitizedRoles =
      nextSelectedStemRoles === null ? null : sortSelectableStemRoles(nextSelectedStemRoles);
    commitPlaylistItems(
      playlistItemsRef.current.map((playlistItem) => {
        if (playlistItem.id !== playlistItemId) {
          return playlistItem;
        }

        return {
          ...playlistItem,
          selectedStemRoles: sanitizedRoles,
        };
      }),
    );
  }

  function syncActivePlaylistItemStemRoles(nextStems: StudioStem[]) {
    const activePlaybackTarget = resolvePlaybackItemTarget();
    if (!activePlaybackTarget) {
      return;
    }

    const nextSelectedStemRoles = getSelectedStemRolesFromStems(nextStems);
    if (activePlaybackTarget.source === "queue") {
      commitPlaylistItemStemRoles(activePlaybackTarget.item.id, nextSelectedStemRoles);
      return;
    }

    handleSetSelectedSavedPlaylistItemStemRoles(
      activePlaybackTarget.item.id,
      nextSelectedStemRoles,
    );
  }

  function applySelectedStemRolesToCurrentSession(nextSelectedStemRoles: SelectableStemRole[]) {
    const selectedRoles = new Set(nextSelectedStemRoles);
    const nextStems = stemsRef.current.map((stem) => {
      if (isMetronomeStem(stem)) {
        return stem;
      }

      return {
        ...stem,
        active: isSelectableStemRole(stem.role) ? selectedRoles.has(stem.role) : false,
        muted: false,
        soloed: false,
      };
    });
    const nextPrimaryStemId =
      nextStems.find((stem) => !isMetronomeStem(stem) && stem.active && stem.role === "instrumental")
        ?.id ??
      nextStems.find((stem) => !isMetronomeStem(stem) && stem.active)?.id ??
      primaryStemIdRef.current ??
      choosePrimaryStemId(nextStems);

    commitPrimaryStemId(nextPrimaryStemId);
    commitStems(nextStems);
    if (transportClockRef.current.isPlaying) {
      void syncPlayback(nextStems);
    }
  }

  function clearStoredPlaylistStemRoleOverrides() {
    const nextPlaylistItems = playlistItemsRef.current.map((playlistItem) =>
      playlistItem.selectedStemRoles === null
        ? playlistItem
        : {
            ...playlistItem,
            selectedStemRoles: null,
          },
    );
    const playlistChanged = nextPlaylistItems.some(
      (playlistItem, index) => playlistItem !== playlistItemsRef.current[index],
    );
    if (playlistChanged) {
      commitPlaylistItems(nextPlaylistItems);
    }

    let savedPlaylistsChanged = false;
    const nextSavedPlaylists = savedPlaylistsRef.current.map((savedPlaylist) => {
      let playlistItemChanged = false;
      const nextItems = savedPlaylist.items.map((playlistItem) => {
        if (playlistItem.selectedStemRoles === null) {
          return playlistItem;
        }

        playlistItemChanged = true;
        return {
          ...playlistItem,
          selectedStemRoles: null,
        };
      });

      if (!playlistItemChanged) {
        return savedPlaylist;
      }

      savedPlaylistsChanged = true;
      return {
        ...savedPlaylist,
        items: nextItems,
        updatedAt: new Date().toISOString(),
      };
    });

    if (savedPlaylistsChanged) {
      commitSavedPlaylists(nextSavedPlaylists);
    }
  }

  function handleTogglePlaybackMixTag(tagId: PlaybackMixTagId) {
    const currentTagIds = getPlaybackMixTagIds(defaultStemRoles);
    const nextTagIds = currentTagIds.includes(tagId)
      ? currentTagIds.length > 1
        ? currentTagIds.filter((candidateTagId) => candidateTagId !== tagId)
        : currentTagIds
      : [...currentTagIds, tagId];
    const nextDefaultStemRoles = expandPlaybackMixTagIds(nextTagIds);

    commitDefaultStemRoles(nextDefaultStemRoles);
    clearStoredPlaylistStemRoleOverrides();

    if (!stemsRef.current.length) {
      return;
    }

    const availableRoles = new Set<SelectableStemRole>();
    for (const stem of getVisibleStems(stemsRef.current)) {
      if (isSelectableStemRole(stem.role)) {
        availableRoles.add(stem.role);
      }
    }

    applySelectedStemRolesToCurrentSession(
      nextDefaultStemRoles.filter((role) => availableRoles.has(role)),
    );
  }

  function handleToggleStem(stemId: string) {
    const nextStems = stemsRef.current.map((stem) => {
      if (stem.id !== stemId) {
        return stem;
      }
      return {
        ...stem,
        active: !stem.active,
      };
    });

    commitStems(nextStems);
    syncActivePlaylistItemStemRoles(nextStems);
    if (transportClockRef.current.isPlaying) {
      void syncPlayback(nextStems);
    }
  }

  function handleToggleMute(stemId: string) {
    const nextStems = stemsRef.current.map((stem) => {
      if (stem.id !== stemId) {
        return stem;
      }

      return {
        ...stem,
        active: true,
        muted: !stem.muted,
      };
    });

    commitStems(nextStems);
    syncActivePlaylistItemStemRoles(nextStems);
    if (transportClockRef.current.isPlaying) {
      void syncPlayback(nextStems);
    }
  }

  function handleToggleSolo(stemId: string) {
    const nextStems = stemsRef.current.map((stem) => {
      if (stem.id !== stemId) {
        return stem;
      }

      return {
        ...stem,
        active: true,
        soloed: !stem.soloed,
        muted: false,
      };
    });

    commitStems(nextStems);
    syncActivePlaylistItemStemRoles(nextStems);
    if (transportClockRef.current.isPlaying) {
      void syncPlayback(nextStems);
    }
  }

  function handleActivateAll() {
    const nextStems = stemsRef.current.map((stem) => ({
      ...stem,
      active:
        !isMetronomeStem(stem) &&
        (stem.decodeState === "ready" || stem.decodeState === "pending"),
      muted: false,
      soloed: false,
    }));
    commitStems(nextStems);
    syncActivePlaylistItemStemRoles(nextStems);
    if (transportClockRef.current.isPlaying) {
      void syncPlayback(nextStems);
    }
  }

  function handleDeactivateAll() {
    const nextStems = stemsRef.current.map((stem) => {
      if (isMetronomeStem(stem)) {
        return stem;
      }

      return {
        ...stem,
        active: false,
        muted: false,
        soloed: false,
      };
    });
    commitStems(nextStems);
    syncActivePlaylistItemStemRoles(nextStems);
    if (transportClockRef.current.isPlaying) {
      void syncPlayback(nextStems);
    }
  }

  function handleKeepOnlyPrimary() {
    const selectedPrimaryId = primaryStemIdRef.current ?? choosePrimaryStemId(stemsRef.current);
    const nextStems = stemsRef.current.map((stem) => ({
      ...stem,
      active: !isMetronomeStem(stem) && stem.id === selectedPrimaryId,
      muted: false,
      soloed: false,
    }));
    commitPrimaryStemId(selectedPrimaryId);
    commitStems(nextStems);
    syncActivePlaylistItemStemRoles(nextStems);
    if (transportClockRef.current.isPlaying) {
      void syncPlayback(nextStems);
    }
  }

  function handleSaveCurrentStemSelectionAsDefault() {
    commitDefaultStemRoles(getSelectedStemRolesFromStems(stemsRef.current));
  }

  function handleClearDefaultStemRoles() {
    commitDefaultStemRoles(null);
  }

  function handlePrimaryStemSelection(stemId: string) {
    const nextStems = stemsRef.current.map((stem) => ({
      ...stem,
      active: stem.id === stemId ? true : stem.active,
      muted: stem.id === stemId ? false : stem.muted,
    }));
    commitPrimaryStemId(stemId);
    commitStems(nextStems);
    syncActivePlaylistItemStemRoles(nextStems);
    if (transportClockRef.current.isPlaying) {
      void syncPlayback(nextStems);
    }
  }

  function handleVolumeChange(stemId: string, value: number) {
    const nextStems = stemsRef.current.map((stem) => {
      if (stem.id !== stemId) {
        return stem;
      }
      return {
        ...stem,
        volume: value,
      };
    });
    commitStems(nextStems);

    const runtime = stemRuntimeRef.current[stemId];
    const context = audioContextRef.current;
    if (runtime?.gainNode && context) {
      runtime.gainNode.gain.cancelScheduledValues(context.currentTime);
      runtime.gainNode.gain.linearRampToValueAtTime(value, context.currentTime + 0.03);
    }
  }

  function handleSaveMixSnapshot() {
    if (!currentMixSnapshotStorageKey || !visibleStems.length) {
      return;
    }

    const nextMixSnapshot = buildMixSnapshotFromStems(
      stemsRef.current,
      primaryStemIdRef.current,
      getNextMixSnapshotLabel(mixSnapshots),
    );
    commitMixSnapshots([nextMixSnapshot, ...mixSnapshots]);
  }

  function handleApplyMixSnapshot(mixSnapshotId: string) {
    const selectedMixSnapshot =
      mixSnapshots.find((mixSnapshot) => mixSnapshot.id === mixSnapshotId) ?? null;
    if (!selectedMixSnapshot || !stemsRef.current.length) {
      return;
    }

    const { nextStems, nextPrimaryStemId } = applyMixSnapshotToStems(
      stemsRef.current,
      selectedMixSnapshot,
    );
    commitPrimaryStemId(nextPrimaryStemId);
    commitStems(nextStems);
    syncActivePlaylistItemStemRoles(nextStems);
    if (transportClockRef.current.isPlaying) {
      void syncPlayback(nextStems);
    }
  }

  function handleDeleteMixSnapshot(mixSnapshotId: string) {
    commitMixSnapshots(
      mixSnapshots.filter((mixSnapshot) => mixSnapshot.id !== mixSnapshotId),
    );
  }

  function handleJumpBy(deltaSeconds: number) {
    handleSeek(getCurrentTransportTime() + deltaSeconds);
  }

  function handleJumpToEnd() {
    handleSeek(transportDurationRef.current || 0);
  }

  function handleJumpToNavigationPoint(direction: -1 | 1) {
    const durationSeconds = transportDurationRef.current || 0;
    if (durationSeconds <= 0) {
      return;
    }

    const navigationTimes = collectTransportNavigationTimes(
      durationSeconds,
      playbackCuesRef.current,
      loopPresetsRef.current,
      loopStartRef.current,
      loopEndRef.current,
    );
    const currentPositionSeconds = clampNumber(getCurrentTransportTime(), 0, durationSeconds);

    if (direction < 0) {
      const previousNavigationTime =
        [...navigationTimes]
          .reverse()
          .find((navigationTime) => navigationTime < currentPositionSeconds - NAVIGATION_POINT_EPSILON_SECONDS) ??
        0;
      handleSeek(previousNavigationTime);
      return;
    }

    const nextNavigationTime =
      navigationTimes.find(
        (navigationTime) => navigationTime > currentPositionSeconds + NAVIGATION_POINT_EPSILON_SECONDS,
      ) ?? durationSeconds;
    handleSeek(nextNavigationTime);
  }

  function handlePlaybackRateChange(value: number) {
    const boundedRate = clampNumber(value, MIN_PLAYBACK_RATE, MAX_PLAYBACK_RATE);
    const nextPosition = clampNumber(getCurrentTransportTime(), 0, transportDurationRef.current || 0);
    transportClockRef.current.pausedAtSeconds = nextPosition;
    commitPlaybackRate(boundedRate);
    setCurrentTime(nextPosition);

    if (transportClockRef.current.isPlaying) {
      void syncPlayback(stemsRef.current, nextPosition);
    }
  }

  function handleGlobalVolumeChange(value: number) {
    const boundedVolume = clampNumber(value, 0, MAX_GLOBAL_VOLUME);
    commitGlobalVolume(boundedVolume);

    const context = audioContextRef.current;
    const masterGain = masterGainRef.current;
    if (context && masterGain) {
      masterGain.gain.cancelScheduledValues(context.currentTime);
      masterGain.gain.linearRampToValueAtTime(boundedVolume, context.currentTime + 0.03);
    }
  }

  function handleToggleMetronome() {
    const nextMetronomeEnabled = !metronomeEnabledRef.current;
    const nextPosition = clampNumber(
      getCurrentTransportTime(),
      0,
      transportDurationRef.current || 0,
    );
    transportClockRef.current.pausedAtSeconds = nextPosition;
    commitMetronomeEnabled(nextMetronomeEnabled);
    setCurrentTime(nextPosition);

    if (transportClockRef.current.isPlaying) {
      void syncPlayback(stemsRef.current, nextPosition);
    }
  }

  function handleToggleCountIn() {
    commitCountInEnabled(!countInEnabledRef.current);
  }

  function handleToggleMagnet() {
    commitMagnetEnabled(!magnetEnabledRef.current);
  }

  function handleSetLoopStart() {
    const nextPosition = snapTimeToGrid(
      clampNumber(getCurrentTransportTime(), 0, transportDurationRef.current || 0),
      getActiveSnapStepSeconds(),
      transportDurationRef.current || 0,
    );
    const currentLoopEnd = loopEndRef.current;

    if (loopStartRef.current !== null) {
      setLoopBounds(null, currentLoopEnd);
      return;
    }

    setLoopBounds(
      nextPosition,
      currentLoopEnd !== null && currentLoopEnd <= nextPosition + getLoopMinimumGapSeconds()
        ? null
        : currentLoopEnd,
    );
  }

  function handleSetLoopEnd() {
    const nextPosition = snapTimeToGrid(
      clampNumber(getCurrentTransportTime(), 0, transportDurationRef.current || 0),
      getActiveSnapStepSeconds(),
      transportDurationRef.current || 0,
    );
    const currentLoopStart = loopStartRef.current;

    if (loopEndRef.current !== null) {
      setLoopBounds(currentLoopStart, null);
      return;
    }

    setLoopBounds(
      currentLoopStart !== null && nextPosition <= currentLoopStart + getLoopMinimumGapSeconds()
        ? null
        : currentLoopStart,
      nextPosition,
    );
  }

  function handleSaveCurrentLoopPreset() {
    const nextLoopRange = getSelectedTransportRange() ?? getCurrentLoopRange();
    if (!nextLoopRange) {
      return;
    }

    setLoopBounds(nextLoopRange.startSeconds, nextLoopRange.endSeconds);
    const timestamp = new Date().toISOString();
    const nextLoopPreset = {
      id: buildLoopPresetId(),
      label: buildLoopPresetLabelFromDraft(loopPresetsRef.current.length),
      startSeconds: nextLoopRange.startSeconds,
      endSeconds: nextLoopRange.endSeconds,
      repeatCount: 1,
      createdAt: timestamp,
      updatedAt: timestamp,
    } satisfies LoopPreset;
    commitLoopPresets([...loopPresetsRef.current, nextLoopPreset]);
    setSelectedLoopPresetId(nextLoopPreset.id);
    setPlaybackCueDraftLabel("");
  }

  function handleUpdateSelectedLoopPreset() {
    const nextLoopRange = getSelectedTransportRange() ?? getCurrentLoopRange();
    if (!selectedLoopPresetId || !nextLoopRange) {
      return;
    }

    setLoopBounds(nextLoopRange.startSeconds, nextLoopRange.endSeconds);
    const customLabel = playbackCueDraftLabel.trim();
    commitLoopPresets(
      loopPresetsRef.current.map((loopPreset) => {
        if (loopPreset.id !== selectedLoopPresetId) {
          return loopPreset;
        }

        return {
          ...loopPreset,
          label: customLabel || loopPreset.label,
          startSeconds: nextLoopRange.startSeconds,
          endSeconds: nextLoopRange.endSeconds,
          updatedAt: new Date().toISOString(),
        };
      }),
    );
    if (customLabel) {
      setPlaybackCueDraftLabel("");
    }

    if (loadedLoopPresetIdsRef.current.includes(selectedLoopPresetId)) {
      resetLoopSchedulerForPosition(getCurrentTransportTime());
    }
  }

  function handleLoopPresetInlineEdit(
    loopPresetId: string,
    updates: Partial<Pick<LoopPreset, "label" | "startSeconds" | "endSeconds">>,
  ) {
    const loopPreset = loopPresetsRef.current.find((candidate) => candidate.id === loopPresetId) ?? null;
    if (!loopPreset) {
      return;
    }

    const snapStepSeconds = getActiveSnapStepSeconds();
    const minimumGapSeconds = getLoopMinimumGapSeconds();
    const effectiveDurationSeconds = Math.max(
      getCurrentSessionDurationSeconds(),
      loopPreset.endSeconds,
      minimumGapSeconds,
    );
    let nextStartSeconds = loopPreset.startSeconds;
    let nextEndSeconds = loopPreset.endSeconds;

    if (typeof updates.startSeconds === "number") {
      const snappedStartSeconds = snapTimeToGrid(
        clampNumber(updates.startSeconds, 0, effectiveDurationSeconds),
        snapStepSeconds,
        effectiveDurationSeconds,
      );
      nextStartSeconds = clampNumber(
        snappedStartSeconds,
        0,
        Math.max(0, nextEndSeconds - minimumGapSeconds),
      );
    }

    if (typeof updates.endSeconds === "number") {
      const snappedEndSeconds = snapTimeToGrid(
        clampNumber(updates.endSeconds, 0, effectiveDurationSeconds),
        snapStepSeconds,
        effectiveDurationSeconds,
      );
      nextEndSeconds = clampNumber(
        snappedEndSeconds,
        Math.min(effectiveDurationSeconds, nextStartSeconds + minimumGapSeconds),
        effectiveDurationSeconds,
      );
    }

    const nextLabel =
      typeof updates.label === "string" && updates.label.trim()
        ? updates.label.trim()
        : loopPreset.label;
    const nextUpdatedAt = new Date().toISOString();

    commitLoopPresets(
      loopPresetsRef.current.map((candidate) =>
        candidate.id === loopPresetId
          ? {
              ...candidate,
              label: nextLabel,
              startSeconds: nextStartSeconds,
              endSeconds: nextEndSeconds,
              updatedAt: nextUpdatedAt,
            }
          : candidate,
      ),
    );

    if (selectedLoopPresetId === loopPresetId) {
      setLoopBounds(nextStartSeconds, nextEndSeconds);
    }

    if (loadedLoopPresetIdsRef.current.includes(loopPresetId)) {
      resetLoopSchedulerForPosition(getCurrentTransportTime());
    }
  }

  function handleLoopPresetInlineLabelCommit(loopPresetId: string) {
    const nextLabel = loopPresetEditorDrafts[loopPresetId]?.label;
    if (nextLabel === undefined) {
      return;
    }

    handleLoopPresetInlineEdit(loopPresetId, { label: nextLabel });
    clearLoopPresetEditorDraftField(loopPresetId, "label");
  }

  function handleLoopPresetInlineTimeCommit(
    loopPresetId: string,
    field: "startSeconds" | "endSeconds",
  ) {
    const draftValue = loopPresetEditorDrafts[loopPresetId]?.[field];
    if (draftValue === undefined) {
      return;
    }

    const nextSeconds = parseEditorSecondsValue(draftValue);
    if (nextSeconds === null) {
      clearLoopPresetEditorDraftField(loopPresetId, field);
      return;
    }

    handleLoopPresetInlineEdit(loopPresetId, { [field]: nextSeconds });
    clearLoopPresetEditorDraftField(loopPresetId, field);
  }

  function handleLoadLoopPresetOnTrack(loopPresetId: string) {
    const loopPreset = loopPresetsRef.current.find((candidate) => candidate.id === loopPresetId);
    if (!loopPreset) {
      return;
    }

    setSelectedLoopPresetId(loopPresetId);
    setLoopBounds(loopPreset.startSeconds, loopPreset.endSeconds);
  }

  function handleLoadAllLoopPresets() {
    const nextLoadedLoopPresetIds = sortLoopPresets(loopPresetsRef.current).map(
      (loopPreset) => loopPreset.id,
    );
    if (!nextLoadedLoopPresetIds.length) {
      return;
    }

    commitSavedLoopAutomationEnabled(true);
    commitLoadedLoopPresetIds(nextLoadedLoopPresetIds);
    resetLoopSchedulerForPosition(getCurrentTransportTime(), nextLoadedLoopPresetIds);
  }

  function handleLoopPresetRepeatCountChange(loopPresetId: string, nextRepeatCount: number) {
    commitLoopPresets(
      loopPresetsRef.current.map((loopPreset) => {
        if (loopPreset.id !== loopPresetId) {
          return loopPreset;
        }

        return {
          ...loopPreset,
          repeatCount: clampRepeatCount(nextRepeatCount),
          updatedAt: new Date().toISOString(),
        };
      }),
    );

    if (loadedLoopPresetIdsRef.current.includes(loopPresetId)) {
      resetLoopSchedulerForPosition(getCurrentTransportTime());
    }
  }

  function handleDeleteLoopPreset(loopPresetId: string) {
    const nextLoopPresets = loopPresetsRef.current.filter(
      (loopPreset) => loopPreset.id !== loopPresetId,
    );
    const nextLoadedLoopPresetIds = loadedLoopPresetIdsRef.current.filter(
      (loadedLoopPresetId) => loadedLoopPresetId !== loopPresetId,
    );
    const deletedSelectedLoopPreset = selectedLoopPresetId === loopPresetId;
    const fallbackLoopPreset =
      nextLoopPresets.find((loopPreset) => nextLoadedLoopPresetIds.includes(loopPreset.id)) ??
      nextLoopPresets[0] ??
      null;

    commitLoopPresets(nextLoopPresets);

    if (nextLoadedLoopPresetIds.length) {
      commitLoadedLoopPresetIds(nextLoadedLoopPresetIds);
      resetLoopSchedulerForPosition(getCurrentTransportTime(), nextLoadedLoopPresetIds);
      return;
    }

    clearLoadedLoopAutomation();
    if (savedLoopAutomationEnabledRef.current) {
      commitSavedLoopAutomationEnabled(false);
    }

    if (!deletedSelectedLoopPreset) {
      return;
    }

    setSelectedLoopPresetId(fallbackLoopPreset?.id ?? null);
    if (fallbackLoopPreset) {
      setLoopBounds(fallbackLoopPreset.startSeconds, fallbackLoopPreset.endSeconds);
      return;
    }

    setLoopBounds(null, null);
  }

  function handleCreatePlaybackMarker() {
    if (!currentSessionIdentity) {
      return;
    }

    const durationSeconds = transportDurationRef.current || 0;
    const selectedTransportRange = getSelectedTransportRange();
    const nextPosition =
      selectedTransportRange?.startSeconds ??
      snapTimeToGrid(
        clampNumber(getCurrentTransportTime(), 0, durationSeconds),
        getActiveSnapStepSeconds(),
        durationSeconds,
      );
    const timestamp = new Date().toISOString();
    const nextPlaybackCue = {
      id: buildPlaybackCueId(),
      kind: "marker" as const,
      label: resolvePlaybackCueLabel("marker"),
      startSeconds: nextPosition,
      endSeconds: null,
      createdAt: timestamp,
      updatedAt: timestamp,
    } satisfies PlaybackCue;
    commitPlaybackCues([...playbackCuesRef.current, nextPlaybackCue]);
    setSelectedPlaybackCueId(nextPlaybackCue.id);
    setPlaybackCueDraftLabel("");
  }

  function handleCreatePlaybackRegion() {
    const selectedRange = getSelectedTransportRange() ?? getCurrentLoopRange();
    if (!currentSessionIdentity || !selectedRange) {
      return;
    }

    const timestamp = new Date().toISOString();
    const nextPlaybackCue = {
      id: buildPlaybackCueId(),
      kind: "region" as const,
      label: resolvePlaybackCueLabel("region"),
      startSeconds: selectedRange.startSeconds,
      endSeconds: selectedRange.endSeconds,
      createdAt: timestamp,
      updatedAt: timestamp,
    } satisfies PlaybackCue;
    commitPlaybackCues([...playbackCuesRef.current, nextPlaybackCue]);
    setSelectedPlaybackCueId(nextPlaybackCue.id);
    setPlaybackCueDraftLabel("");
  }

  function handlePlaybackCueInlineEdit(
    playbackCueId: string,
    updates: Partial<Pick<PlaybackCue, "label" | "startSeconds" | "endSeconds">>,
  ) {
    const playbackCue =
      playbackCuesRef.current.find((candidate) => candidate.id === playbackCueId) ?? null;
    if (!playbackCue) {
      return;
    }

    const snapStepSeconds = getActiveSnapStepSeconds();
    const minimumGapSeconds = getLoopMinimumGapSeconds();
    const effectiveDurationSeconds = Math.max(
      getCurrentSessionDurationSeconds(),
      playbackCue.endSeconds ?? playbackCue.startSeconds,
      minimumGapSeconds,
    );
    let nextStartSeconds = playbackCue.startSeconds;
    let nextEndSeconds = playbackCue.endSeconds;

    if (typeof updates.startSeconds === "number") {
      const snappedStartSeconds = snapTimeToGrid(
        clampNumber(updates.startSeconds, 0, effectiveDurationSeconds),
        snapStepSeconds,
        effectiveDurationSeconds,
      );
      nextStartSeconds =
        playbackCue.kind === "region" && nextEndSeconds !== null
          ? clampNumber(
              snappedStartSeconds,
              0,
              Math.max(0, nextEndSeconds - minimumGapSeconds),
            )
          : snappedStartSeconds;
    }

    if (
      playbackCue.kind === "region" &&
      typeof updates.endSeconds === "number" &&
      nextEndSeconds !== null
    ) {
      const snappedEndSeconds = snapTimeToGrid(
        clampNumber(updates.endSeconds, 0, effectiveDurationSeconds),
        snapStepSeconds,
        effectiveDurationSeconds,
      );
      nextEndSeconds = clampNumber(
        snappedEndSeconds,
        Math.min(effectiveDurationSeconds, nextStartSeconds + minimumGapSeconds),
        effectiveDurationSeconds,
      );
    }

    const nextLabel =
      typeof updates.label === "string" && updates.label.trim()
        ? updates.label.trim()
        : playbackCue.label;
    const nextUpdatedAt = new Date().toISOString();

    commitPlaybackCues(
      playbackCuesRef.current.map((candidate) =>
        candidate.id === playbackCueId
          ? {
              ...candidate,
              label: nextLabel,
              startSeconds: nextStartSeconds,
              endSeconds: candidate.kind === "region" ? nextEndSeconds : null,
              updatedAt: nextUpdatedAt,
            }
          : candidate,
      ),
    );

    if (
      selectedPlaybackCueId === playbackCueId &&
      playbackCue.kind === "region" &&
      nextEndSeconds !== null
    ) {
      setLoopBounds(nextStartSeconds, nextEndSeconds);
    }
  }

  function handlePlaybackCueInlineLabelCommit(playbackCueId: string) {
    const nextLabel = playbackCueEditorDrafts[playbackCueId]?.label;
    if (nextLabel === undefined) {
      return;
    }

    handlePlaybackCueInlineEdit(playbackCueId, { label: nextLabel });
    clearPlaybackCueEditorDraftField(playbackCueId, "label");
  }

  function handlePlaybackCueInlineTimeCommit(
    playbackCueId: string,
    field: "startSeconds" | "endSeconds",
  ) {
    const draftValue = playbackCueEditorDrafts[playbackCueId]?.[field];
    if (draftValue === undefined) {
      return;
    }

    const nextSeconds = parseEditorSecondsValue(draftValue);
    if (nextSeconds === null) {
      clearPlaybackCueEditorDraftField(playbackCueId, field);
      return;
    }

    handlePlaybackCueInlineEdit(playbackCueId, { [field]: nextSeconds });
    clearPlaybackCueEditorDraftField(playbackCueId, field);
  }

  function handleLoadPlaybackCue(playbackCueId: string) {
    const playbackCue =
      playbackCuesRef.current.find((candidate) => candidate.id === playbackCueId) ?? null;
    if (!playbackCue) {
      return;
    }

    setSelectedPlaybackCueId(playbackCue.id);
    handleSeek(playbackCue.startSeconds);

    if (playbackCue.kind === "region" && playbackCue.endSeconds !== null) {
      clearLoadedLoopAutomation();
      commitSavedLoopAutomationEnabled(false);
      setLoopBounds(playbackCue.startSeconds, playbackCue.endSeconds);
    }
  }

  function handleDeletePlaybackCue(playbackCueId: string) {
    commitPlaybackCues(
      playbackCuesRef.current.filter((playbackCue) => playbackCue.id !== playbackCueId),
    );

    if (selectedPlaybackCueId === playbackCueId) {
      setSelectedPlaybackCueId(null);
    }
  }

  function handleCycleRepeatMode() {
    commitRepeatMode(
      getNextRepeatMode(
        resolveRepeatMode(trackRepeatEnabledRef.current, playlistRepeatEnabledRef.current),
      ),
    );
  }

  function handleToggleSavedLoopAutomationMode() {
    const nextSavedLoopAutomationEnabled = !savedLoopAutomationEnabledRef.current;
    commitSavedLoopAutomationEnabled(nextSavedLoopAutomationEnabled);

    const activePlaybackTarget = resolvePlaybackItemTarget();
    if (activePlaybackTarget?.source === "queue") {
      commitPlaylistItems(
        playlistItemsRef.current.map((playlistItem) => {
          if (playlistItem.id !== activePlaybackTarget.item.id) {
            return playlistItem;
          }

          return {
            ...playlistItem,
            useSavedLoopAutomation: nextSavedLoopAutomationEnabled,
          };
        }),
      );
    } else if (activePlaybackTarget?.source === "saved") {
      updateSelectedSavedPlaylistItems((currentPlaylistItems) =>
        currentPlaylistItems.map((playlistItem) =>
          playlistItem.id !== activePlaybackTarget.item.id
            ? playlistItem
            : {
                ...playlistItem,
                useSavedLoopAutomation: nextSavedLoopAutomationEnabled,
          },
        ),
      );
    }

    if (currentSessionIdentity) {
      commitSessionLoopPreferences({
        ...sessionLoopPreferencesRef.current,
        [currentSessionIdentity]: nextSavedLoopAutomationEnabled,
      });
    }

    applySavedLoopAutomationToCurrentSession(nextSavedLoopAutomationEnabled);
  }

  function buildArtworkTileForSession(session: CatalogSession) {
    const display = getSessionDisplay(session);
    return {
      id: session.slug,
      title: display.title,
      subtitle: display.subtitle,
      artworkUrl: display.artworkUrl,
    } satisfies ArtworkTileData;
  }

  function buildPlaylistItemFromSessionSlug(sessionSlug: string): PlaylistItem | null {
    const sessionIdentity = `catalog:${sessionSlug}`;
    const session =
      catalog?.sessions.find((catalogSession) => catalogSession.slug === sessionSlug) ?? null;

    if (!session) {
      return null;
    }

    return {
      id: buildPlaylistItemId(),
      sessionSlug,
      useSavedLoopAutomation: getSavedLoopAutomationPreference(sessionIdentity),
      selectedStemRoles: null,
      createdAt: new Date().toISOString(),
    } satisfies PlaylistItem;
  }

  function getSelectedSavedPlaylist(
    savedPlaylistId: string | null = selectedSavedPlaylistIdRef.current,
  ) {
    if (!savedPlaylistId) {
      return null;
    }

    return (
      savedPlaylistsRef.current.find((savedPlaylist) => savedPlaylist.id === savedPlaylistId) ??
      null
    );
  }

  function resolvePlaybackItemStemRoles(
    playlistItem: PlaylistItem,
    session: CatalogSession,
  ) {
    return (
      playlistItem.selectedStemRoles ??
      (defaultStemRolesRef.current !== null
        ? resolvePreferredStemRolesForSession(session, defaultStemRolesRef.current)
        : getDefaultPlaylistStemRoles(session))
    );
  }

  function resolvePlaybackItemTarget(
    playlistItemId: string | null = activePlaylistItemIdRef.current,
    playbackSource: PlaybackItemSource | null = activePlaybackSourceRef.current,
  ) {
    if (!playlistItemId || !playbackSource) {
      return null;
    }

    if (playbackSource === "queue") {
      const itemIndex = playlistItemsRef.current.findIndex(
        (playlistItem) => playlistItem.id === playlistItemId,
      );
      if (itemIndex < 0) {
        return null;
      }

      return {
        source: "queue" as const,
        item: playlistItemsRef.current[itemIndex],
        index: itemIndex,
        savedPlaylist: null,
      };
    }

    const selectedSavedPlaylist = getSelectedSavedPlaylist();
    if (!selectedSavedPlaylist) {
      return null;
    }

    const itemIndex = selectedSavedPlaylist.items.findIndex(
      (playlistItem) => playlistItem.id === playlistItemId,
    );
    if (itemIndex < 0) {
      return null;
    }

    return {
      source: "saved" as const,
      item: selectedSavedPlaylist.items[itemIndex],
      index: itemIndex,
      savedPlaylist: selectedSavedPlaylist,
    };
  }

  function clonePlaylistItemForQueue(sourceItem: PlaylistItem): PlaylistItem {
    return {
      ...sourceItem,
      id: buildPlaylistItemId(),
      createdAt: new Date().toISOString(),
    } satisfies PlaylistItem;
  }

  function clonePlaylistItemsForQueue(sourceItems: PlaylistItem[]) {
    return sourceItems.map((sourceItem) => clonePlaylistItemForQueue(sourceItem));
  }

  function createSavedPlaylistFromSessionSlugs(sessionSlugs: string[], baseName: string) {
    const uniqueSessionSlugs = sessionSlugs.filter(
      (sessionSlug, index) => sessionSlugs.indexOf(sessionSlug) === index,
    );
    const nextPlaylistItems = uniqueSessionSlugs
      .map((sessionSlug) => buildPlaylistItemFromSessionSlug(sessionSlug))
      .filter((playlistItem): playlistItem is PlaylistItem => playlistItem !== null);

    if (!nextPlaylistItems.length) {
      return null;
    }

    const trimmedName = baseName.trim() || "Nova lista";
    const timestamp = new Date().toISOString();
    const nextSavedPlaylist = {
      id: buildSavedPlaylistId(),
      name: trimmedName,
      items: nextPlaylistItems,
      repeatEnabled: false,
      createdAt: timestamp,
      updatedAt: timestamp,
    } satisfies SavedPlaylist;

    commitSavedPlaylists([nextSavedPlaylist, ...savedPlaylistsRef.current]);
    commitSelectedSavedPlaylistId(nextSavedPlaylist.id);
    setPlaylistDraftName(nextSavedPlaylist.name);
    setLibraryPlaylistFeedback(
      `${nextPlaylistItems.length} musica(s) salvas em ${nextSavedPlaylist.name}.`,
    );
    return nextSavedPlaylist;
  }

  function commitSelectedSavedPlaylistMutation(
    mutateSelectedPlaylist: (selectedSavedPlaylist: SavedPlaylist) => SavedPlaylist,
  ) {
    const selectedSavedPlaylistId = selectedSavedPlaylistIdRef.current;
    if (!selectedSavedPlaylistId) {
      return null;
    }

    let nextSelectedSavedPlaylist: SavedPlaylist | null = null;
    commitSavedPlaylists(
      savedPlaylistsRef.current.map((savedPlaylist) => {
        if (savedPlaylist.id !== selectedSavedPlaylistId) {
          return savedPlaylist;
        }

        const mutatedSavedPlaylist = mutateSelectedPlaylist(savedPlaylist);
        nextSelectedSavedPlaylist = mutatedSavedPlaylist;
        return mutatedSavedPlaylist;
      }),
    );

    return nextSelectedSavedPlaylist;
  }

  function updateSelectedSavedPlaylistItems(
    mutateItems: (currentPlaylistItems: PlaylistItem[]) => PlaylistItem[],
  ) {
    commitSelectedSavedPlaylistMutation((selectedSavedPlaylist) => ({
      ...selectedSavedPlaylist,
      items: mutateItems(selectedSavedPlaylist.items),
      updatedAt: new Date().toISOString(),
    }));
  }

  async function handleReplaceQueueAndPlay(
    sourceItems: PlaylistItem[],
    options: {
      startIndex?: number;
      repeatEnabled?: boolean;
    } = {},
  ) {
    const startIndex = options.startIndex ?? 0;
    const nextQueueItems = clonePlaylistItemsForQueue(sourceItems.slice(startIndex));
    const firstQueueItem = nextQueueItems[0] ?? null;

    if (!firstQueueItem) {
      return;
    }

    commitPlaylistItems(nextQueueItems);
    commitPlaylistRepeatEnabled(Boolean(options.repeatEnabled));
    commitActivePlaybackTarget(null, null);
    await handleOpenPlaylistItem(firstQueueItem.id, true);
  }

  async function handlePlayCatalogSessionNow(session: CatalogSession) {
    const nextQueueItem = buildPlaylistItemFromSessionSlug(session.slug);
    if (!nextQueueItem) {
      setLoadError("Nao consegui abrir esta musica porque ela nao esta na biblioteca publicada.");
      return;
    }

    commitPlaylistItems([nextQueueItem]);
    commitPlaylistRepeatEnabled(false);
    commitActivePlaybackTarget(null, null);
    await handleOpenPlaylistItem(nextQueueItem.id, true);
  }

  function handleAddSessionToPlaylist(sessionSlug: string) {
    const nextPlaylistItem = buildPlaylistItemFromSessionSlug(sessionSlug);
    if (!nextPlaylistItem) {
      setLoadError("Nao consegui adicionar esta musica porque ela nao esta no catalogo publicado.");
      return;
    }

    commitPlaylistItems([...playlistItemsRef.current, nextPlaylistItem]);
  }

  function handleAddSessionsToPlaylistQueue(sessionSlugs: string[]) {
    const nextPlaylistItems = sessionSlugs
      .map((sessionSlug) => buildPlaylistItemFromSessionSlug(sessionSlug))
      .filter((playlistItem): playlistItem is PlaylistItem => playlistItem !== null);

    if (!nextPlaylistItems.length) {
      return;
    }

    commitPlaylistItems([...playlistItemsRef.current, ...nextPlaylistItems]);
    setLibraryPlaylistFeedback(
      `${nextPlaylistItems.length} musica(s) enviada(s) para a fila atual.`,
    );
  }

  function handleAddSessionsToSavedPlaylist(savedPlaylistId: string, sessionSlugs: string[]) {
    const nextPlaylistItems = sessionSlugs
      .map((sessionSlug) => buildPlaylistItemFromSessionSlug(sessionSlug))
      .filter((playlistItem): playlistItem is PlaylistItem => playlistItem !== null);
    const savedPlaylist =
      savedPlaylistsRef.current.find((candidate) => candidate.id === savedPlaylistId) ?? null;

    if (!nextPlaylistItems.length || !savedPlaylist) {
      return;
    }

    const timestamp = new Date().toISOString();
    commitSavedPlaylists(
      savedPlaylistsRef.current.map((candidate) =>
        candidate.id === savedPlaylistId
          ? {
              ...candidate,
              items: [...candidate.items, ...nextPlaylistItems],
              updatedAt: timestamp,
            }
          : candidate,
      ),
    );
    commitSelectedSavedPlaylistId(savedPlaylist.id);
    setPlaylistDraftName(savedPlaylist.name);
    setLibraryPlaylistFeedback(
      `${nextPlaylistItems.length} musica(s) adicionada(s) em ${savedPlaylist.name}.`,
    );
  }

  async function handlePlaySelectedSavedPlaylistFromIndex(startIndex: number) {
    const selectedSavedPlaylist = getSelectedSavedPlaylist();

    if (!selectedSavedPlaylist) {
      return;
    }

    const playlistItem = selectedSavedPlaylist.items[startIndex] ?? null;
    const session =
      catalog?.sessions.find((catalogSession) => catalogSession.slug === playlistItem?.sessionSlug) ??
      null;

    if (!playlistItem || !session) {
      setLoadError("Nao consegui abrir esta musica da lista porque ela nao esta na biblioteca.");
      return;
    }

    commitPlaylistRepeatEnabled(selectedSavedPlaylist.repeatEnabled);
    await handleCatalogSessionLoad(session, {
      autoplay: true,
      playlistItemId: playlistItem.id,
      playbackItemSource: "saved",
      useSavedLoopAutomation: playlistItem.useSavedLoopAutomation,
      playlistStemRoles: resolvePlaybackItemStemRoles(playlistItem, session),
      preserveScreen: true,
    });
  }

  function handleMoveSelectedSavedPlaylistItem(playlistItemId: string, direction: -1 | 1) {
    updateSelectedSavedPlaylistItems((currentPlaylistItems) => {
      const currentIndex = currentPlaylistItems.findIndex(
        (playlistItem) => playlistItem.id === playlistItemId,
      );
      const nextIndex = currentIndex + direction;

      if (
        currentIndex < 0 ||
        nextIndex < 0 ||
        nextIndex >= currentPlaylistItems.length
      ) {
        return currentPlaylistItems;
      }

      const nextPlaylistItems = [...currentPlaylistItems];
      const [movedItem] = nextPlaylistItems.splice(currentIndex, 1);
      nextPlaylistItems.splice(nextIndex, 0, movedItem);
      return nextPlaylistItems;
    });
  }

  function handleRemoveSelectedSavedPlaylistItem(playlistItemId: string) {
    updateSelectedSavedPlaylistItems((currentPlaylistItems) =>
      currentPlaylistItems.filter((playlistItem) => playlistItem.id !== playlistItemId),
    );
  }

  function handleToggleSelectedSavedPlaylistItemSavedLoops(playlistItemId: string) {
    updateSelectedSavedPlaylistItems((currentPlaylistItems) =>
      currentPlaylistItems.map((playlistItem) =>
        playlistItem.id !== playlistItemId
          ? playlistItem
          : {
              ...playlistItem,
              useSavedLoopAutomation: !playlistItem.useSavedLoopAutomation,
            },
      ),
    );
  }

  function handleSetSelectedSavedPlaylistItemStemRoles(
    playlistItemId: string,
    nextSelectedStemRoles: SelectableStemRole[],
  ) {
    const sanitizedRoles = sortSelectableStemRoles(nextSelectedStemRoles);
    updateSelectedSavedPlaylistItems((currentPlaylistItems) =>
      currentPlaylistItems.map((playlistItem) =>
        playlistItem.id !== playlistItemId
          ? playlistItem
          : {
              ...playlistItem,
              selectedStemRoles: sanitizedRoles,
            },
      ),
    );
  }

  function handleToggleSelectedSavedPlaylistItemStemRole(
    playlistItemId: string,
    stemRole: SelectableStemRole,
    selectedStemRoles: SelectableStemRole[],
  ) {
    const nextSelectedStemRoles = selectedStemRoles.includes(stemRole)
      ? selectedStemRoles.filter((role) => role !== stemRole)
      : [...selectedStemRoles, stemRole];
    handleSetSelectedSavedPlaylistItemStemRoles(playlistItemId, nextSelectedStemRoles);
  }

  function handleMovePlaylistItem(playlistItemId: string, direction: -1 | 1) {
    const currentIndex = playlistItemsRef.current.findIndex(
      (playlistItem) => playlistItem.id === playlistItemId,
    );
    const nextIndex = currentIndex + direction;

    if (
      currentIndex < 0 ||
      nextIndex < 0 ||
      nextIndex >= playlistItemsRef.current.length
    ) {
      return;
    }

    const nextPlaylistItems = [...playlistItemsRef.current];
    const [movedItem] = nextPlaylistItems.splice(currentIndex, 1);
    nextPlaylistItems.splice(nextIndex, 0, movedItem);
    commitPlaylistItems(nextPlaylistItems);
  }

  function handleRemovePlaylistItem(playlistItemId: string) {
    commitPlaylistItems(
      playlistItemsRef.current.filter((playlistItem) => playlistItem.id !== playlistItemId),
    );

    if (
      activePlaybackSourceRef.current === "queue" &&
      activePlaylistItemIdRef.current === playlistItemId
    ) {
      commitActivePlaybackTarget(null, null);
    }
  }

  function handleTogglePlaylistItemSavedLoops(playlistItemId: string) {
    let nextSavedLoopAutomationEnabled = savedLoopAutomationEnabledRef.current;

    commitPlaylistItems(
      playlistItemsRef.current.map((playlistItem) => {
        if (playlistItem.id !== playlistItemId) {
          return playlistItem;
        }

        nextSavedLoopAutomationEnabled = !playlistItem.useSavedLoopAutomation;

        return {
          ...playlistItem,
          useSavedLoopAutomation: nextSavedLoopAutomationEnabled,
        };
      }),
    );

    if (
      activePlaybackSourceRef.current === "queue" &&
      activePlaylistItemIdRef.current === playlistItemId
    ) {
      commitSavedLoopAutomationEnabled(nextSavedLoopAutomationEnabled);
      applySavedLoopAutomationToCurrentSession(nextSavedLoopAutomationEnabled);
    }
  }

  function handleSetPlaylistItemStemRoles(
    playlistItemId: string,
    nextSelectedStemRoles: SelectableStemRole[],
  ) {
    commitPlaylistItemStemRoles(playlistItemId, nextSelectedStemRoles);

    if (
      activePlaybackSourceRef.current === "queue" &&
      activePlaylistItemIdRef.current === playlistItemId
    ) {
      applySelectedStemRolesToCurrentSession(nextSelectedStemRoles);
    }
  }

  function handleTogglePlaylistItemStemRole(
    playlistItemId: string,
    stemRole: SelectableStemRole,
    selectedStemRoles: SelectableStemRole[],
  ) {
    const nextSelectedStemRoles = selectedStemRoles.includes(stemRole)
      ? selectedStemRoles.filter((role) => role !== stemRole)
      : [...selectedStemRoles, stemRole];
    handleSetPlaylistItemStemRoles(playlistItemId, nextSelectedStemRoles);
  }

  async function handleOpenPlaylistItem(playlistItemId: string, autoplay: boolean) {
    const playlistItem =
      playlistItemsRef.current.find((candidate) => candidate.id === playlistItemId) ?? null;
    const session =
      catalog?.sessions.find((candidate) => candidate.slug === playlistItem?.sessionSlug) ?? null;

    if (!playlistItem || !session) {
      setLoadError("Nao consegui abrir esta musica da playlist porque ela nao esta na biblioteca.");
      return;
    }

    await handleCatalogSessionLoad(session, {
      autoplay,
      playlistItemId: playlistItem.id,
      playbackItemSource: "queue",
      useSavedLoopAutomation: playlistItem.useSavedLoopAutomation,
      playlistStemRoles: resolvePlaybackItemStemRoles(playlistItem, session),
    });
  }

  function handlePlayPlaylistFromStart() {
    const selectedSavedPlaylist = getSelectedSavedPlaylist();
    if (selectedSavedPlaylist?.items.length) {
      void handlePlaySelectedSavedPlaylistFromIndex(0);
      return;
    }

    const firstPlaylistItem = playlistItemsRef.current[0] ?? null;
    if (!firstPlaylistItem) {
      return;
    }

    void handleOpenPlaylistItem(firstPlaylistItem.id, true);
  }

  function handleClearPlaylist() {
    commitPlaylistItems([]);
    if (activePlaybackSourceRef.current === "queue") {
      commitActivePlaybackTarget(null, null);
    }
  }

  function buildDefaultPlaylistName() {
    const firstSession =
      catalog?.sessions.find((session) => session.slug === playlistItemsRef.current[0]?.sessionSlug) ??
      null;
    const baseTitle = firstSession ? getSessionDisplay(firstSession).title : "Nova lista";
    return playlistItemsRef.current.length > 1 ? `${baseTitle} e mais` : baseTitle;
  }

  function handleSaveCurrentPlaylist() {
    if (selectedSavedPlaylistIdRef.current) {
      handleUpdateSelectedSavedPlaylist();
      return;
    }

    if (!playlistItemsRef.current.length) {
      return;
    }

    const trimmedName = playlistDraftName.trim() || buildDefaultPlaylistName();
    const timestamp = new Date().toISOString();
    const nextSavedPlaylist = {
      id: buildSavedPlaylistId(),
      name: trimmedName,
      items: playlistItemsRef.current,
      repeatEnabled: playlistRepeatEnabledRef.current,
      createdAt: timestamp,
      updatedAt: timestamp,
    } satisfies SavedPlaylist;

    commitSavedPlaylists([nextSavedPlaylist, ...savedPlaylistsRef.current]);
    commitSelectedSavedPlaylistId(nextSavedPlaylist.id);
    setPlaylistDraftName(nextSavedPlaylist.name);
    setMenuOpen(true);
  }

  function handleUpdateSelectedSavedPlaylist() {
    if (!selectedSavedPlaylistIdRef.current) {
      return;
    }

    const timestamp = new Date().toISOString();
    commitSelectedSavedPlaylistMutation((selectedSavedPlaylist) => ({
      ...selectedSavedPlaylist,
      name: playlistDraftName.trim() || selectedSavedPlaylist.name,
      updatedAt: timestamp,
    }));
  }

  function handleSaveSelectedPlaylistAsNew() {
    const selectedSavedPlaylist =
      savedPlaylistsRef.current.find(
        (savedPlaylist) => savedPlaylist.id === selectedSavedPlaylistIdRef.current,
      ) ?? null;

    if (!selectedSavedPlaylist || !selectedSavedPlaylist.items.length) {
      return;
    }

    const trimmedName =
      playlistDraftName.trim() || `${selectedSavedPlaylist.name} (copia)`;
    const timestamp = new Date().toISOString();
    const nextSavedPlaylist = {
      id: buildSavedPlaylistId(),
      name: trimmedName,
      items: selectedSavedPlaylist.items.map((playlistItem) => ({
        ...playlistItem,
        id: buildPlaylistItemId(),
      })),
      repeatEnabled: selectedSavedPlaylist.repeatEnabled,
      createdAt: timestamp,
      updatedAt: timestamp,
    } satisfies SavedPlaylist;

    commitSavedPlaylists([nextSavedPlaylist, ...savedPlaylistsRef.current]);
    commitSelectedSavedPlaylistId(nextSavedPlaylist.id);
    setPlaylistDraftName(nextSavedPlaylist.name);
  }

  async function handleLoadSavedPlaylist(savedPlaylistId: string) {
    const savedPlaylist =
      savedPlaylistsRef.current.find((playlist) => playlist.id === savedPlaylistId) ?? null;

    if (!savedPlaylist) {
      return;
    }

    commitSelectedSavedPlaylistId(savedPlaylist.id);
    setPlaylistDraftName(savedPlaylist.name);
    setScreen("playlist");
    setMenuOpen(false);
    commitPlaylistRepeatEnabled(savedPlaylist.repeatEnabled);

    if (savedPlaylist.items.length) {
      await handlePlaySelectedSavedPlaylistFromIndex(0);
    }
  }

  function handleSavedPlaylistSelection(
    event: MouseEvent<HTMLButtonElement>,
    savedPlaylistId: string,
  ) {
    event.preventDefault();
    event.stopPropagation();
    void handleLoadSavedPlaylist(savedPlaylistId);
  }

  function handleMenuToggle(event: MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();
    setMenuOpen((currentValue) => !currentValue);
  }

  function handleDeleteSavedPlaylist(savedPlaylistId: string) {
    commitSavedPlaylists(
      savedPlaylistsRef.current.filter((savedPlaylist) => savedPlaylist.id !== savedPlaylistId),
    );

    if (selectedSavedPlaylistIdRef.current === savedPlaylistId) {
      commitSelectedSavedPlaylistId(null);
      setPlaylistDraftName("");

      if (activePlaybackSourceRef.current === "saved") {
        commitActivePlaybackTarget(null, null);
      }
    }
  }

  function handleCloseOpenedPlaylist() {
    commitSelectedSavedPlaylistId(null);
    setPlaylistDraftName("");
    setScreen("playlist");
  }

  function handleCreateNewPlaylistQueue() {
    commitPlaylistItems([]);
    commitPlaylistRepeatEnabled(false);
    commitActivePlaybackTarget(null, null);
    commitSelectedSavedPlaylistId(null);
    setPlaylistDraftName("");
    setScreen("playlist");
  }

  function renderStudioScreen() {
    if (!stems.length) {
      return (
        <section className="studio-empty">
          <strong>
            {catalogSessionCount > 0
              ? "Selecione uma musica na biblioteca publicada"
              : "Nenhuma musica publicada disponivel"}
          </strong>
          <p className="studio-muted">
            O estúdio agora usa só o catálogo publicado no servidor.
          </p>
          <p className="studio-muted">
            Abra a biblioteca para carregar uma sessão e preencher a visualização de stems.
          </p>
          <button
            className="studio-control studio-control-primary"
            type="button"
            onClick={() => setScreen("library")}
          >
            Abrir biblioteca
          </button>
        </section>
      );
    }

    return (
      <section className="studio-collection-panel">
        <div className="studio-section-heading">
          <div className="studio-section-heading-copy">
            <strong>Instrumentos</strong>
            <span>
              {activeStemCount} ativos · {mixStemCount} no mix · base {currentPrimaryStemLabel} · próximas {defaultStemRolesSummary}
            </span>
          </div>
        </div>

        <div className="studio-tool-grid">
          <button
            className="studio-control"
            type="button"
            onClick={handleActivateAll}
            disabled={!visibleStems.length || allVisibleStemsSelected}
            title="Ativar todas as pistas visíveis desta música"
          >
            Selecionar tudo
          </button>
          <button
            className="studio-control"
            type="button"
            onClick={handleDeactivateAll}
            disabled={!visibleStems.length || noVisibleStemsSelected}
            title="Desativar todas as pistas visíveis desta música"
          >
            Desselecionar tudo
          </button>
          <button
            className="studio-control"
            type="button"
            onClick={handleKeepOnlyPrimary}
            disabled={!stems.length}
            title="Manter apenas a base principal ligada"
          >
            Manter só a base
          </button>
          <button
            className={`studio-control ${defaultStemRoles ? "studio-control-marker-active" : ""}`.trim()}
            type="button"
            onClick={handleSaveCurrentStemSelectionAsDefault}
            disabled={!visibleStems.length || noVisibleStemsSelected}
            title="Salvar os instrumentos ativos desta mixagem como padrão para as próximas músicas"
          >
            Salvar padrão
          </button>
          <button
            className="studio-control"
            type="button"
            onClick={handleClearDefaultStemRoles}
            disabled={!defaultStemRoles}
            title="Voltar a abrir as próximas músicas com todos os instrumentos"
          >
            Restaurar todos
          </button>
        </div>

        <div className="studio-mix-snapshot-panel">
          <div className="studio-section-heading">
            <div className="studio-section-heading-copy">
              <strong>Snapshots</strong>
              <span>{mixSnapshotsSummary}</span>
            </div>
          </div>

          <div className="studio-tool-grid">
            <button
              className="studio-control"
              type="button"
              onClick={handleSaveMixSnapshot}
              disabled={!visibleStems.length || !currentMixSnapshotStorageKey}
              title={saveMixSnapshotTitle}
            >
              Salvar snapshot
            </button>
          </div>

          {mixSnapshots.length ? (
            <div className="studio-mix-snapshot-list">
              {mixSnapshots.map((mixSnapshot) => (
                <article key={mixSnapshot.id} className="studio-mix-snapshot-row">
                  <div className="studio-mix-snapshot-copy">
                    <strong>{mixSnapshot.label}</strong>
                    <span>{formatMixSnapshotSummary(mixSnapshot, stems)}</span>
                  </div>
                  <div className="studio-mix-snapshot-meta">
                    <span>{formatMixSnapshotTimestamp(mixSnapshot.updatedAt)}</span>
                    <button
                      className="studio-control"
                      type="button"
                      onClick={() => handleApplyMixSnapshot(mixSnapshot.id)}
                      title="Aplicar esta combinacao de mix"
                    >
                      Aplicar
                    </button>
                    <button
                      className="studio-control"
                      type="button"
                      onClick={() => handleDeleteMixSnapshot(mixSnapshot.id)}
                      title="Excluir este snapshot salvo"
                    >
                      Excluir
                    </button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <p className="studio-muted">
              Salve balances de estudo, versoes sem voz ou combinacoes por instrumento para recuperar depois.
            </p>
          )}
        </div>

        <div className="studio-mix-timeline-shell" aria-hidden="true">
          <div className="studio-mix-timeline-meta">
            <span>Janela {transportViewportLabel}</span>
            <strong>
              {formatDuration(currentTime)} / {formatDuration(transportDuration)}
            </strong>
          </div>
          <div className="studio-mix-timeline-band">
            <div className="studio-timeline-ruler studio-mix-timeline-ruler">
              {transportVisibleMarkers.map((marker) => (
                <div
                  key={`mix-ruler-${marker.id}`}
                  className={`studio-timeline-tick studio-timeline-tick-${marker.kind}`.trim()}
                  style={{ left: `${marker.leftPercent}%` }}
                >
                  {marker.label ? <span>{marker.label}</span> : null}
                </div>
              ))}
            </div>
            <div className="studio-playhead studio-mix-timeline-playhead" style={{ left: `${transportProgress}%` }} />
          </div>
        </div>

        <div className="studio-stem-list studio-scroll-panel">
          {visibleStems.map((stem) => {
            const isPrimary = stem.id === primaryStemId;
            const isAudible = isStemAudible(stem, stems);
            const trackStatus =
              stem.decodeState === "error"
                ? "falhou"
                : stem.decodeState === "pending"
                  ? "lendo audio"
                  : !stem.active
                    ? "desligada"
                    : stem.muted
                      ? "mutada"
                      : soloStemCount > 0 && !stem.soloed
                        ? "fora do solo"
                        : playing && isAudible
                          ? "tocando"
                          : "pronta";

            return (
              <article
                key={stem.id}
                className={`studio-stem-row ${stem.active ? "studio-stem-row-active" : ""} ${playing && isAudible ? "studio-stem-row-playing" : ""}`.trim()}
              >
                <div className="studio-stem-row-head">
                  <button
                    className={`studio-stem-row-main ${stem.active ? "" : "studio-stem-row-main-inactive"}`.trim()}
                    type="button"
                    onClick={() => handleToggleStem(stem.id)}
                    title={stem.relativePath}
                  >
                    <ArtworkCard
                      size="row"
                      items={[
                        {
                          id: stem.id,
                          title: stem.label,
                          subtitle: stem.roleLabel,
                        },
                      ]}
                    />
                    <div className="studio-stem-row-copy">
                      <strong>{stem.label}</strong>
                      <span>
                        {stem.roleLabel} · {trackStatus}
                      </span>
                    </div>
                  </button>

                  <div className="studio-stem-row-actions">
                    <button
                      className={`studio-track-switch ${stem.muted ? "studio-track-switch-active" : ""}`.trim()}
                      type="button"
                      onClick={() => handleToggleMute(stem.id)}
                      title="Mute"
                    >
                      M
                    </button>
                    <button
                      className={`studio-track-switch ${stem.soloed ? "studio-track-switch-active" : ""}`.trim()}
                      type="button"
                      onClick={() => handleToggleSolo(stem.id)}
                      title="Solo"
                    >
                      S
                    </button>
                    <button
                      className={`studio-track-switch ${isPrimary ? "studio-track-switch-base" : ""}`.trim()}
                      type="button"
                      onClick={() => handlePrimaryStemSelection(stem.id)}
                      title="Base de transporte"
                    >
                      B
                    </button>
                  </div>
                </div>

                <button
                  className={`studio-waveform-button studio-mix-stem-waveform-button ${stem.active ? "studio-mix-stem-waveform-button-active" : ""}`.trim()}
                  type="button"
                  onClick={handleSeekFromWaveform}
                  onPointerDown={handleTransportSelectionPointerDown}
                  disabled={transportDuration <= 0}
                  aria-label={`Mover cursor de reprodução da pista ${stem.label}`}
                  title="Clique para mudar a posição da música"
                >
                  <div className="studio-waveform-frame studio-mix-stem-waveform-frame">
                    <div className="studio-waveform-grid">
                      {transportVisibleMarkers.map((marker) => (
                        <div
                          key={`mix-grid-${stem.id}-${marker.id}`}
                          className={`studio-waveform-grid-line studio-waveform-grid-line-${marker.kind}`.trim()}
                          style={{ left: `${marker.leftPercent}%` }}
                        />
                      ))}
                    </div>

                    {stem.waveformPath ? (
                      <svg
                        className="studio-waveform-svg studio-mix-stem-waveform-svg"
                        viewBox={`${transportWaveformViewBoxX} 0 ${transportWaveformViewBoxWidth} ${WAVEFORM_HEIGHT}`}
                        preserveAspectRatio="none"
                        aria-hidden="true"
                      >
                        <path
                          className={`studio-waveform-fill ${stem.active ? "studio-waveform-fill-active" : ""}`.trim()}
                          d={stem.waveformPath}
                        />
                        {stem.waveformTracePath ? (
                          <path
                            className={`studio-waveform-trace ${stem.active ? "studio-waveform-trace-active" : ""}`.trim()}
                            d={stem.waveformTracePath}
                          />
                        ) : null}
                        <line
                          className="studio-waveform-line"
                          x1="0"
                          y1={String(WAVEFORM_HEIGHT / 2)}
                          x2={String(WAVEFORM_WIDTH)}
                          y2={String(WAVEFORM_HEIGHT / 2)}
                        />
                      </svg>
                    ) : stem.decodeState === "error" ? (
                      <div className="studio-waveform-error">
                        <strong>Falha ao ler a faixa</strong>
                        <span>{stem.errorMessage ?? "Tente carregar a música novamente."}</span>
                      </div>
                    ) : (
                      <div className="studio-waveform-placeholder" />
                    )}

                    {selectedTransportRangeStyle ? (
                      <div
                        className="studio-transport-selection-region studio-mix-stem-selection-region"
                        style={selectedTransportRangeStyle}
                      />
                    ) : null}

                    {renderLoadedLoopPresetRegions(
                      "mix",
                      transportViewportStartSeconds,
                      transportViewportEndSeconds,
                      transportViewportDuration,
                    )}

                    {playbackCues.map((playbackCue) => {
                      if (playbackCue.kind === "region" && playbackCue.endSeconds !== null) {
                        const playbackCueRegionStyle = buildViewportRegionStyle(
                          playbackCue.startSeconds,
                          playbackCue.endSeconds,
                          transportViewportStartSeconds,
                          transportViewportEndSeconds,
                          transportViewportDuration,
                        );
                        if (!playbackCueRegionStyle) {
                          return null;
                        }
                        return (
                          <div
                            key={`mix-${stem.id}-${playbackCue.id}`}
                            className={`studio-playback-cue-region studio-transport-cue-region studio-mix-stem-cue-region ${playbackCue.id === selectedPlaybackCueId ? "studio-playback-cue-region-selected" : ""}`.trim()}
                            style={playbackCueRegionStyle}
                            onClick={stopLoopOverlayEvent}
                          >
                            {renderPlaybackCueOverlayLabel(playbackCue)}
                            <div
                              className="studio-playback-cue-handle studio-playback-cue-handle-start"
                              onPointerDown={(event) => handlePlaybackCueDragPointerDown(playbackCue.id, "start", event)}
                            />
                            <div
                              className="studio-playback-cue-handle studio-playback-cue-handle-end"
                              onPointerDown={(event) => handlePlaybackCueDragPointerDown(playbackCue.id, "end", event)}
                            />
                          </div>
                        );
                      }

                      if (
                        playbackCue.startSeconds < transportViewportStartSeconds - NAVIGATION_POINT_EPSILON_SECONDS ||
                        playbackCue.startSeconds > transportViewportEndSeconds + NAVIGATION_POINT_EPSILON_SECONDS
                      ) {
                        return null;
                      }

                      return (
                        <div
                          key={`mix-${stem.id}-${playbackCue.id}`}
                          className={`studio-playback-cue-marker studio-transport-cue-marker studio-mix-stem-cue-marker ${playbackCue.id === selectedPlaybackCueId ? "studio-playback-cue-marker-selected" : ""}`.trim()}
                          style={{
                            left: `${percentageFromViewportTime(
                              playbackCue.startSeconds,
                              transportViewportStartSeconds,
                              transportViewportDuration,
                            )}%`,
                          }}
                          onPointerDown={(event) => handlePlaybackCueDragPointerDown(playbackCue.id, "marker", event)}
                          onClick={stopLoopOverlayEvent}
                        >
                          {renderPlaybackCueOverlayLabel(playbackCue)}
                        </div>
                      );
                    })}

                    {loopIsActive &&
                    loopStartSeconds !== null &&
                    loopEndSeconds !== null &&
                    buildViewportRegionStyle(
                      loopStartSeconds,
                      loopEndSeconds,
                      transportViewportStartSeconds,
                      transportViewportEndSeconds,
                      transportViewportDuration,
                    ) ? (
                      <div
                        className="studio-timeline-loop-region studio-mix-stem-loop-region studio-transport-loop-region-interactive"
                        style={
                          buildViewportRegionStyle(
                            loopStartSeconds,
                            loopEndSeconds,
                            transportViewportStartSeconds,
                            transportViewportEndSeconds,
                            transportViewportDuration,
                          ) ?? undefined
                        }
                        onPointerDown={(event) => handleLoopDragPointerDown("range", event)}
                        onClick={stopLoopOverlayEvent}
                      />
                    ) : null}
                    {loopStartSeconds !== null &&
                    loopStartSeconds >= transportViewportStartSeconds - NAVIGATION_POINT_EPSILON_SECONDS &&
                    loopStartSeconds <= transportViewportEndSeconds + NAVIGATION_POINT_EPSILON_SECONDS ? (
                      <div
                        className="studio-timeline-marker studio-timeline-marker-a studio-mix-stem-marker studio-transport-marker-interactive"
                        style={{
                          left: `${percentageFromViewportTime(
                            loopStartSeconds,
                            transportViewportStartSeconds,
                            transportViewportDuration,
                          )}%`,
                        }}
                        onPointerDown={(event) => handleLoopDragPointerDown("start", event)}
                        onClick={stopLoopOverlayEvent}
                      >
                        <span>A</span>
                      </div>
                    ) : null}
                    {loopEndSeconds !== null &&
                    loopEndSeconds >= transportViewportStartSeconds - NAVIGATION_POINT_EPSILON_SECONDS &&
                    loopEndSeconds <= transportViewportEndSeconds + NAVIGATION_POINT_EPSILON_SECONDS ? (
                      <div
                        className="studio-timeline-marker studio-timeline-marker-b studio-mix-stem-marker studio-transport-marker-interactive"
                        style={{
                          left: `${percentageFromViewportTime(
                            loopEndSeconds,
                            transportViewportStartSeconds,
                            transportViewportDuration,
                          )}%`,
                        }}
                        onPointerDown={(event) => handleLoopDragPointerDown("end", event)}
                        onClick={stopLoopOverlayEvent}
                      >
                        <span>B</span>
                      </div>
                    ) : null}

                    <div className="studio-playhead studio-mix-stem-playhead" style={{ left: `${transportProgress}%` }} />
                  </div>
                </button>

                <div className="studio-stem-row-badges">
                  <span
                    className={`studio-track-card-badge ${stem.active ? "studio-track-card-badge-active" : ""}`.trim()}
                  >
                    {stem.active ? "ativa" : "off"}
                  </span>
                  {isPrimary ? (
                    <span className="studio-track-card-badge studio-track-card-badge-base">base</span>
                  ) : null}
                  {stem.soloed ? (
                    <span className="studio-track-card-badge studio-track-card-badge-solo">solo</span>
                  ) : null}
                  {stem.muted ? <span className="studio-track-card-badge">mute</span> : null}
                </div>

                <div className="studio-stem-row-footer">
                  <label className="studio-volume studio-stem-row-volume">
                    <span>Volume</span>
                    <input
                      className="studio-slider"
                      type="range"
                      min={0}
                      max={1}
                      step={0.01}
                      value={stem.volume}
                      onChange={(event) =>
                        handleVolumeChange(stem.id, Number.parseFloat(event.target.value) || 0)
                      }
                    />
                  </label>
                  <div className="studio-stem-row-meta">
                    <span>{stem.durationSeconds ? formatDuration(stem.durationSeconds) : "--:--"}</span>
                    <span>pk {stem.peakCount || "--"}</span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    );
  }

  function renderPlaylistScreen() {
    const selectedSavedPlaylist =
      savedPlaylists.find((savedPlaylist) => savedPlaylist.id === selectedSavedPlaylistId) ?? null;
    const openedPlaylistItems = selectedSavedPlaylist?.items ?? [];
    const activeQueueIndex =
      activePlaybackSource === "queue"
        ? playlistItems.findIndex((playlistItem) => playlistItem.id === activePlaylistItemId)
        : -1;
    const renderedQueueItemCount = Math.min(
      playlistItems.length,
      Math.max(
        playlistVisibleCount,
        activeQueueIndex >= 0 ? activeQueueIndex + 1 : 0,
      ),
    );
    const visibleQueueItems = playlistItems.slice(0, renderedQueueItemCount);
    const hiddenQueueItemCount = playlistItems.length - visibleQueueItems.length;

    function renderPlaylistCollectionRow(
      playlistItem: PlaylistItem,
      options: {
        keyPrefix: string;
        index: number;
        collectionSize: number;
        active: boolean;
        onPlay: () => void;
        onOpenWithoutPlaying: () => void;
        onToggleSavedLoops: () => void;
        onSetStemRoles: (nextSelectedStemRoles: SelectableStemRole[]) => void;
        onToggleStemRole: (
          stemRole: SelectableStemRole,
          selectedStemRoles: SelectableStemRole[],
        ) => void;
        onMove: (direction: -1 | 1) => void;
        onRemove: () => void;
        removeLabel: string;
      },
    ) {
      const session =
        catalog?.sessions.find((catalogSession) => catalogSession.slug === playlistItem.sessionSlug) ??
        null;
      const display = getSessionDisplay(session);
      const availableStemRoles = getSelectableStemRolesForSession(session);
      const selectedStemRoles =
        playlistItem.selectedStemRoles ?? getDefaultPlaylistStemRoles(session);

      return (
        <article
          key={`${options.keyPrefix}-${playlistItem.id}`}
          className={`studio-song-row studio-playlist-row ${options.active ? "studio-song-row-active" : ""}`.trim()}
        >
          <div className="studio-playlist-row-shell">
            <div className="studio-song-row-order studio-playlist-row-grip" aria-hidden="true">
              <GripIcon />
            </div>
            <button
              className="studio-song-row-main studio-playlist-row-main"
              type="button"
              onClick={options.onPlay}
            >
              <div className="studio-song-row-order">
                {String(options.index + 1).padStart(2, "0")}
              </div>
              <ArtworkCard
                size="row"
                items={[
                  {
                    id: session?.slug ?? playlistItem.id,
                    title: display.title,
                    subtitle: display.subtitle,
                    artworkUrl: display.artworkUrl,
                  },
                ]}
              />
              <div className="studio-song-row-copy">
                <strong>{display.title}</strong>
                <span>{display.subtitle}</span>
              </div>
            </button>

            <div className="studio-song-row-side studio-playlist-row-side">
              <span>{formatDuration(session?.durationSeconds ?? 0)}</span>
              <details
                className="studio-library-actions-menu studio-playlist-item-actions-menu"
                onToggle={(event) => {
                  if (!event.currentTarget.open) {
                    collapseNestedLibraryActions(event.currentTarget);
                  }
                }}
              >
                <summary
                  className="studio-library-actions-trigger"
                  aria-label={`Mais ações de ${display.title}`}
                  title={`Mais ações de ${display.title}`}
                  onClick={(event) => event.stopPropagation()}
                >
                  ...
                </summary>
                <div
                  className="studio-library-actions-popup"
                  role="menu"
                  aria-label={`Ações de ${display.title}`}
                >
                  <button
                    className="studio-library-actions-item"
                    type="button"
                    onClick={(event) => {
                      options.onPlay();
                      closeLibraryActionsMenu(event.currentTarget);
                    }}
                  >
                    Tocar daqui
                  </button>
                  <button
                    className="studio-library-actions-item"
                    type="button"
                    onClick={(event) => {
                      options.onOpenWithoutPlaying();
                      closeLibraryActionsMenu(event.currentTarget);
                    }}
                  >
                    Abrir sem tocar
                  </button>
                  <button
                    className="studio-library-actions-item"
                    type="button"
                    onClick={(event) => {
                      options.onToggleSavedLoops();
                      closeLibraryActionsMenu(event.currentTarget);
                    }}
                  >
                    {playlistItem.useSavedLoopAutomation ? "Desligar ABs salvos" : "Usar ABs salvos"}
                  </button>

                  <div className="studio-library-actions-separator" />

                  <details className="studio-library-actions-menu studio-library-actions-submenu">
                    <summary className="studio-library-actions-item studio-library-actions-submenu-trigger">
                      <span>Instrumentos</span>
                      <span className="studio-library-actions-submenu-caret" aria-hidden="true">
                        ›
                      </span>
                    </summary>

                    <div
                      className="studio-library-actions-popup studio-library-actions-submenu-popup"
                      role="menu"
                      aria-label={`Instrumentos de ${display.title}`}
                    >
                      <button
                        className="studio-library-actions-item"
                        type="button"
                        onClick={(event) => {
                          options.onSetStemRoles(
                            availableStemRoles.map((descriptor) => descriptor.role),
                          );
                          closeLibraryActionsMenu(event.currentTarget);
                        }}
                      >
                        Selecionar todos
                      </button>
                      <button
                        className="studio-library-actions-item"
                        type="button"
                        onClick={(event) => {
                          options.onSetStemRoles([]);
                          closeLibraryActionsMenu(event.currentTarget);
                        }}
                      >
                        Desselecionar todos
                      </button>

                      <div className="studio-library-actions-separator" />

                      {availableStemRoles.map((descriptor) => {
                        const selected = selectedStemRoles.includes(descriptor.role);
                        return (
                          <button
                            key={`${options.keyPrefix}-${playlistItem.id}-${descriptor.role}`}
                            className="studio-library-actions-item"
                            type="button"
                            onClick={(event) => {
                              options.onToggleStemRole(descriptor.role, selectedStemRoles);
                              closeLibraryActionsMenu(event.currentTarget);
                            }}
                          >
                            <span>{descriptor.label}</span>
                            <span>{selected ? "ligado" : "desligado"}</span>
                          </button>
                        );
                      })}
                    </div>
                  </details>

                  <div className="studio-library-actions-separator" />

                  <button
                    className="studio-library-actions-item"
                    type="button"
                    onClick={(event) => {
                      options.onMove(-1);
                      closeLibraryActionsMenu(event.currentTarget);
                    }}
                    disabled={options.index === 0}
                  >
                    Mover acima
                  </button>
                  <button
                    className="studio-library-actions-item"
                    type="button"
                    onClick={(event) => {
                      options.onMove(1);
                      closeLibraryActionsMenu(event.currentTarget);
                    }}
                    disabled={options.index === options.collectionSize - 1}
                  >
                    Mover abaixo
                  </button>
                  <button
                    className="studio-library-actions-item"
                    type="button"
                    onClick={(event) => {
                      options.onRemove();
                      closeLibraryActionsMenu(event.currentTarget);
                    }}
                  >
                    {options.removeLabel}
                  </button>
                </div>
              </details>
            </div>
          </div>

          <small className="studio-playlist-row-summary">
            {playlistItem.useSavedLoopAutomation ? "ABs salvos" : "sem ABs"} ·{" "}
            {formatPlaylistStemRolesSummary(selectedStemRoles, availableStemRoles)}
          </small>
        </article>
      );
    }

    return (
      <section className="studio-playlist-screen studio-screen-grid">
        <section className="studio-collection-panel">
          <div className="studio-section-heading">
            <div className="studio-section-heading-copy">
              <strong>Fila temporária</strong>
              <span>
                {playlistItems.length
                  ? `${playlistItems.length} faixa(s) entram depois da lista aberta e saem da fila após tocar`
                  : activePlaybackSource === "saved" && activePlaylistSession
                    ? `Tocando ${getSessionDisplay(activePlaylistSession).title}; a fila manual entra ao final da lista`
                    : activePlaylistItem
                    ? `Tocando ${getSessionDisplay(activePlaylistSession).title}`
                    : "Adicione músicas à fila ou toque uma faixa de uma lista aberta"}
              </span>
            </div>
            <div className="studio-section-heading-actions">
              <button
                className="studio-control studio-control-primary"
                type="button"
                onClick={handlePlayPlaylistFromStart}
                disabled={(!playlistItems.length && !openedPlaylistItems.length) || catalogLoading}
              >
                {openedPlaylistItems.length ? "Tocar lista" : "Tocar fila"}
              </button>
            </div>
          </div>

          <div className="studio-playlist-save-strip">
            <label className="studio-playlist-name-field">
              <span>{selectedSavedPlaylist ? "Nome da lista aberta" : "Salvar fila como lista"}</span>
              <input
                className="studio-playback-cue-input"
                type="text"
                value={playlistDraftName}
                onChange={(event) => setPlaylistDraftName(event.target.value)}
                placeholder="Ex.: Tributo PR"
                maxLength={64}
              />
            </label>

            <div className="studio-playlist-save-actions">
              <button
                className="studio-control"
                type="button"
                onClick={handleSaveCurrentPlaylist}
                disabled={selectedSavedPlaylist ? false : !playlistItems.length}
              >
                {selectedSavedPlaylist ? "Salvar alterações" : "Salvar fila"}
              </button>
              {selectedSavedPlaylist ? (
                <button
                  className="studio-control"
                  type="button"
                  onClick={handleSaveSelectedPlaylistAsNew}
                  disabled={!openedPlaylistItems.length}
                >
                  Salvar como nova
                </button>
              ) : null}
              <button
                className="studio-control"
                type="button"
                onClick={handleClearPlaylist}
                disabled={!playlistItems.length}
              >
                Limpar fila
              </button>
            </div>
          </div>

          {playlistItems.length ? (
            <div className="studio-song-list studio-scroll-panel">
              {visibleQueueItems.map((playlistItem, index) =>
                renderPlaylistCollectionRow(playlistItem, {
                  keyPrefix: "queue",
                  index,
                  collectionSize: playlistItems.length,
                  active:
                    activePlaybackSource === "queue" &&
                    playlistItem.id === activePlaylistItemId,
                  onPlay: () => {
                    void handleOpenPlaylistItem(playlistItem.id, true);
                  },
                  onOpenWithoutPlaying: () => {
                    void handleOpenPlaylistItem(playlistItem.id, false);
                  },
                  onToggleSavedLoops: () => handleTogglePlaylistItemSavedLoops(playlistItem.id),
                  onSetStemRoles: (nextSelectedStemRoles) =>
                    handleSetPlaylistItemStemRoles(playlistItem.id, nextSelectedStemRoles),
                  onToggleStemRole: (stemRole, selectedStemRoles) =>
                    handleTogglePlaylistItemStemRole(
                      playlistItem.id,
                      stemRole,
                      selectedStemRoles,
                    ),
                  onMove: (direction) => handleMovePlaylistItem(playlistItem.id, direction),
                  onRemove: () => handleRemovePlaylistItem(playlistItem.id),
                  removeLabel: "Remover da fila",
                }),
              )}
              {hiddenQueueItemCount > 0 ? (
                <button
                  className="studio-control studio-playlist-load-more"
                  type="button"
                  onClick={() =>
                    setPlaylistVisibleCount((currentValue) => currentValue + PLAYLIST_RENDER_BATCH_SIZE)
                  }
                >
                  Mostrar mais {Math.min(hiddenQueueItemCount, PLAYLIST_RENDER_BATCH_SIZE)} faixa(s)
                </button>
              ) : null}
            </div>
          ) : (
            <div className="studio-drawer-empty">
              Esta fila é temporária. Ela toca em ordem e remove automaticamente a música depois que terminar.
            </div>
          )}
        </section>

        <section className="studio-collection-panel">
          <div className="studio-section-heading">
            <div className="studio-section-heading-copy">
              <strong>{selectedSavedPlaylist ? "Lista aberta" : "Música selecionada"}</strong>
              <span>
                {selectedSavedPlaylist
                  ? `${selectedSavedPlaylist.name} · ${openedPlaylistItems.length} faixa(s)`
                  : selectedCatalogSession
                    ? `${getSessionDisplay(selectedCatalogSession).subtitle}`
                    : "Abra uma playlist salva ou selecione uma música para ver este painel"}
              </span>
            </div>
            <div className="studio-section-heading-actions">
              {selectedSavedPlaylist ? (
                <>
                  <button
                    className="studio-control studio-control-primary"
                    type="button"
                    onClick={() => {
                      void handlePlaySelectedSavedPlaylistFromIndex(0);
                    }}
                    disabled={!openedPlaylistItems.length || catalogLoading}
                  >
                    Tocar lista
                  </button>
                  <button
                    className="studio-control"
                    type="button"
                    onClick={handleCloseOpenedPlaylist}
                  >
                    Fechar lista
                  </button>
                </>
              ) : selectedCatalogSession ? (
                <>
                  <button
                    className="studio-control studio-control-primary"
                    type="button"
                    onClick={() => {
                      void handlePlayCatalogSessionNow(selectedCatalogSession);
                    }}
                  >
                    Tocar agora
                  </button>
                  <button
                    className="studio-control"
                    type="button"
                    onClick={() => handleAddSessionToPlaylist(selectedCatalogSession.slug)}
                  >
                    Adicionar à fila
                  </button>
                </>
              ) : null}
            </div>
          </div>

          {selectedSavedPlaylist ? (
            openedPlaylistItems.length ? (
              <div className="studio-song-list studio-scroll-panel">
                {openedPlaylistItems.map((playlistItem, index) =>
                renderPlaylistCollectionRow(playlistItem, {
                  keyPrefix: "saved",
                  index,
                  collectionSize: openedPlaylistItems.length,
                  active:
                    activePlaybackSource === "saved" &&
                    playlistItem.id === activePlaylistItemId,
                    onPlay: () => {
                      void handlePlaySelectedSavedPlaylistFromIndex(index);
                    },
                    onOpenWithoutPlaying: () => {
                      const session =
                        catalog?.sessions.find(
                          (catalogSession) => catalogSession.slug === playlistItem.sessionSlug,
                        ) ?? null;
                      if (!session) {
                        return;
                      }

                      const selectedStemRoles =
                        playlistItem.selectedStemRoles ??
                        (defaultStemRolesRef.current !== null
                          ? resolvePreferredStemRolesForSession(session, defaultStemRolesRef.current)
                          : getDefaultPlaylistStemRoles(session));
                      void handleCatalogSessionLoad(session, {
                        autoplay: false,
                        preserveScreen: true,
                        useSavedLoopAutomation: playlistItem.useSavedLoopAutomation,
                        playlistStemRoles: selectedStemRoles,
                      });
                    },
                    onToggleSavedLoops: () =>
                      handleToggleSelectedSavedPlaylistItemSavedLoops(playlistItem.id),
                    onSetStemRoles: (nextSelectedStemRoles) =>
                      handleSetSelectedSavedPlaylistItemStemRoles(
                        playlistItem.id,
                        nextSelectedStemRoles,
                      ),
                    onToggleStemRole: (stemRole, selectedStemRoles) =>
                      handleToggleSelectedSavedPlaylistItemStemRole(
                        playlistItem.id,
                        stemRole,
                        selectedStemRoles,
                      ),
                    onMove: (direction) =>
                      handleMoveSelectedSavedPlaylistItem(playlistItem.id, direction),
                    onRemove: () => handleRemoveSelectedSavedPlaylistItem(playlistItem.id),
                    removeLabel: "Remover da lista",
                  }),
                )}
              </div>
            ) : (
              <div className="studio-drawer-empty">
                Esta lista está vazia por enquanto.
              </div>
            )
          ) : selectedCatalogSession ? (
            <article className="studio-song-row studio-library-song-row studio-song-row-active">
              <div className="studio-song-row-head">
                <button
                  className="studio-song-row-main"
                  type="button"
                  onClick={() => {
                    void handlePlayCatalogSessionNow(selectedCatalogSession);
                  }}
                >
                  <ArtworkCard
                    size="row"
                    items={[
                      buildArtworkTileForSession(selectedCatalogSession),
                    ]}
                  />
                  <div className="studio-song-row-copy">
                    <strong>{getSessionDisplay(selectedCatalogSession).title}</strong>
                    <span>{getSessionDisplay(selectedCatalogSession).subtitle}</span>
                  </div>
                </button>

                <div className="studio-song-row-side">
                  <span>{formatDuration(selectedCatalogSession.durationSeconds ?? 0)}</span>
                </div>
              </div>
            </article>
          ) : (
            <div className="studio-drawer-empty">
              Abra uma playlist salva para navegar a lista completa ou selecione uma música na biblioteca.
            </div>
          )}
        </section>
      </section>
    );
  }

  function renderMarkersScreen() {
    const selectionSummaryLabel = selectedTransportRange
      ? `${formatMusicalPosition(selectedTransportRange.startSeconds, musicalTimeline.bpm)} - ${formatMusicalPosition(selectedTransportRange.endSeconds, musicalTimeline.bpm)} · ${formatDuration(selectedTransportRange.endSeconds - selectedTransportRange.startSeconds)}`
      : "Arraste sobre os peaks do playback ou do mix para selecionar um trecho.";

    return (
      <section className="studio-screen-grid">
        <section className="studio-collection-panel">
          <div className="studio-section-heading">
            <div className="studio-section-heading-copy">
              <strong>Marcas e automações</strong>
              <span>A/B, marcadores, regiões e atalhos da sessão atual</span>
            </div>
          </div>

          <div className="studio-tool-grid studio-playback-tools-grid">
            <button
              className={`studio-control ${loopStartSeconds !== null ? "studio-control-marker-active" : ""}`.trim()}
              type="button"
              onClick={handleSetLoopStart}
              disabled={!stems.length}
              title="Definir marcador A"
            >
              A {formatMusicalPosition(loopStartSeconds, musicalTimeline.bpm)}
            </button>
            <button
              className={`studio-control ${loopEndSeconds !== null ? "studio-control-marker-active" : ""}`.trim()}
              type="button"
              onClick={handleSetLoopEnd}
              disabled={!stems.length}
              title="Definir marcador B"
            >
              B {formatMusicalPosition(loopEndSeconds, musicalTimeline.bpm)}
            </button>
            <button
              className="studio-control"
              type="button"
              onClick={handleSaveCurrentLoopPreset}
              disabled={!creationSourceRange}
              title={
                selectedTransportRange
                  ? "Salvar um AB usando a selecao atual"
                  : "Salvar o AB atual"
              }
            >
              {selectedTransportRange ? "Salvar AB da selecao" : "Salvar AB"}
            </button>
            <button
              className="studio-control"
              type="button"
              onClick={handleUpdateSelectedLoopPreset}
              disabled={!selectedLoopPreset || !creationSourceRange}
              title={
                selectedTransportRange
                  ? "Atualizar o AB selecionado com a selecao atual"
                  : "Atualizar o AB selecionado com a posicao atual"
              }
            >
              {selectedTransportRange ? "Atualizar AB com selecao" : "Atualizar AB"}
            </button>
            <button
              className={`studio-control ${savedLoopAutomationEnabled ? "studio-control-marker-active" : ""}`.trim()}
              type="button"
              onClick={handleToggleSavedLoopAutomationMode}
              disabled={!loopPresets.length}
              title="Tocar esta música com ou sem os ABs salvos"
            >
              {savedLoopAutomationLabel}
            </button>
          </div>
        </section>

        <section className="studio-collection-panel">
          <div className="studio-section-heading">
            <div className="studio-section-heading-copy">
              <strong>Status do playback</strong>
              <span>Resumo da janela, transporte e mix atual</span>
            </div>
          </div>

          <div className="studio-transport-stats studio-transport-stats-panel">
            <span>{musicalTimeline.bpm ? `${musicalTimeline.bpm} bpm` : "sem bpm"}</span>
            <span>{mixStemCount} no mix</span>
            <span>{audibleStemCount} soando</span>
            <span>{activeStemCount} ativas</span>
            <span>{mutedStemCount} mutadas</span>
            <span>{soloStemCount} solo</span>
            {activePlaylistItem ? (
              <span>
                {activePlaybackSource === "saved" ? "lista" : "fila"}{" "}
                {activePlaylistItemIndex + 1}
              </span>
            ) : null}
            {repeatMode !== "off" ? <span>{repeatModeLabel}</span> : null}
            {hasMetronomeStem && metronomeEnabled ? <span>metronomo on</span> : null}
            <span>janela {transportViewportLabel}</span>
            <span>{currentPrimaryStemLabel}</span>
          </div>
        </section>

        <section className="studio-collection-panel studio-loop-preset-shelf">
          <div className="studio-loop-preset-head">
            <div className="studio-loop-preset-head-copy">
              <strong>ABs salvos</strong>
              <span>
                {selectedLoopPreset
                  ? `${selectedLoopPreset.label} carregado na track`
                  : selectedTransportRange
                    ? "Selecao pronta para virar um AB salvo"
                    : loopIsActive
                    ? "AB atual pronto para salvar"
                    : "Defina A e B para salvar"}
              </span>
            </div>
          </div>

          {loopPresets.length ? (
            <div className="studio-loop-preset-list">
              {loopPresets.map((loopPreset) => {
                const selected = loopPreset.id === selectedLoopPresetId;
                const loaded = loadedLoopPresetIds.includes(loopPreset.id);
                const active = loopPreset.id === activeScheduledLoopId;

                return (
                  <article
                    key={loopPreset.id}
                    className={`studio-loop-preset-item ${selected ? "studio-loop-preset-item-selected" : ""} ${loaded ? "studio-loop-preset-item-loaded" : ""} ${active ? "studio-loop-preset-item-active" : ""}`.trim()}
                  >
                    <div className="studio-loop-preset-item-head">
                      <button
                        className="studio-loop-preset-track-button"
                        type="button"
                        onClick={() => handleLoadLoopPresetOnTrack(loopPreset.id)}
                        title="Carregar este AB na track"
                      >
                        <span>{loopPreset.label}</span>
                        <small>{formatLoopPresetRange(loopPreset, musicalTimeline.bpm)}</small>
                      </button>
                      <button
                        className="studio-annotation-delete-button"
                        type="button"
                        onClick={() => handleDeleteLoopPreset(loopPreset.id)}
                        title="Apagar este AB salvo"
                        aria-label={`Apagar AB ${loopPreset.label}`}
                      >
                        Apagar
                      </button>
                    </div>

                    <div className="studio-annotation-editor-grid">
                      <label className="studio-annotation-field">
                        <span>Nome</span>
                        <input
                          className="studio-annotation-input"
                          type="text"
                          value={loopPresetEditorDrafts[loopPreset.id]?.label ?? loopPreset.label}
                          onChange={(event) =>
                            updateLoopPresetEditorDraft(loopPreset.id, {
                              label: event.target.value,
                            })
                          }
                          onBlur={() => handleLoopPresetInlineLabelCommit(loopPreset.id)}
                          onKeyDown={(event) => {
                            if (event.key === "Enter") {
                              event.currentTarget.blur();
                            }
                            if (event.key === "Escape") {
                              clearLoopPresetEditorDraftField(loopPreset.id, "label");
                              event.currentTarget.blur();
                            }
                          }}
                          maxLength={48}
                        />
                      </label>

                      <label className="studio-annotation-field">
                        <span>Início</span>
                        <input
                          className="studio-annotation-input"
                          type="text"
                          inputMode="decimal"
                          value={
                            loopPresetEditorDrafts[loopPreset.id]?.startSeconds ??
                            formatEditorSecondsValue(loopPreset.startSeconds)
                          }
                          onChange={(event) =>
                            updateLoopPresetEditorDraft(loopPreset.id, {
                              startSeconds: event.target.value,
                            })
                          }
                          onBlur={() => handleLoopPresetInlineTimeCommit(loopPreset.id, "startSeconds")}
                          onKeyDown={(event) => {
                            if (event.key === "Enter") {
                              event.currentTarget.blur();
                            }
                            if (event.key === "Escape") {
                              clearLoopPresetEditorDraftField(loopPreset.id, "startSeconds");
                              event.currentTarget.blur();
                            }
                          }}
                        />
                      </label>

                      <label className="studio-annotation-field">
                        <span>Fim</span>
                        <input
                          className="studio-annotation-input"
                          type="text"
                          inputMode="decimal"
                          value={
                            loopPresetEditorDrafts[loopPreset.id]?.endSeconds ??
                            formatEditorSecondsValue(loopPreset.endSeconds)
                          }
                          onChange={(event) =>
                            updateLoopPresetEditorDraft(loopPreset.id, {
                              endSeconds: event.target.value,
                            })
                          }
                          onBlur={() => handleLoopPresetInlineTimeCommit(loopPreset.id, "endSeconds")}
                          onKeyDown={(event) => {
                            if (event.key === "Enter") {
                              event.currentTarget.blur();
                            }
                            if (event.key === "Escape") {
                              clearLoopPresetEditorDraftField(loopPreset.id, "endSeconds");
                              event.currentTarget.blur();
                            }
                          }}
                        />
                      </label>
                    </div>

                    <label className="studio-loop-preset-repeat">
                      <span>vezes</span>
                      <input
                        className="studio-loop-preset-repeat-input"
                        type="number"
                        min={1}
                        step={1}
                        value={clampRepeatCount(loopPreset.repeatCount)}
                        onChange={(event) =>
                          handleLoopPresetRepeatCountChange(
                            loopPreset.id,
                            Number.parseInt(event.target.value, 10) || 1,
                          )
                        }
                      />
                    </label>

                    <div className="studio-loop-preset-meta">
                      <span>{formatDuration(getLoopPresetDuration(loopPreset))}</span>
                      {loaded ? <span>na automacao</span> : null}
                      {active ? (
                        <span>
                          passo {activeScheduledLoopPassCount}/
                          {clampRepeatCount(loopPreset.repeatCount)}
                        </span>
                      ) : null}
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="studio-loop-preset-empty">
              Salve um trecho A/B para ele aparecer aqui de forma persistente nesta música.
            </div>
          )}
        </section>

        <section className="studio-collection-panel studio-playback-cue-shelf">
          <div className="studio-loop-preset-head">
            <div className="studio-loop-preset-head-copy">
              <strong>Marcacoes e regioes</strong>
              <span>
                {selectedPlaybackCue
                  ? `${selectedPlaybackCue.label} selecionado na track`
                  : selectedTransportRange
                    ? "Use a selecao da track para criar marcador, regiao ou AB"
                    : "Use a legenda abaixo para criar pontos no cursor atual ou regioes a partir do A/B"}
              </span>
            </div>
          </div>

          <div className="studio-playback-cue-editor">
            <div
              className={`studio-selection-summary ${selectedTransportRange ? "studio-selection-summary-active" : ""}`.trim()}
            >
              <div className="studio-selection-summary-copy">
                <strong>{selectedTransportRange ? "Selecao ativa na track" : "Sem selecao ativa"}</strong>
                <span>{selectionSummaryLabel}</span>
              </div>
              {selectedTransportRange ? (
                <button
                  className="studio-control"
                  type="button"
                  onClick={() => commitTransportSelection(null)}
                  title="Limpar a selecao atual da track"
                >
                  Limpar selecao
                </button>
              ) : null}
            </div>

            <label className="studio-playback-cue-input-shell">
              <span>Legenda</span>
              <input
                className="studio-playback-cue-input"
                type="text"
                value={playbackCueDraftLabel}
                onChange={(event) => setPlaybackCueDraftLabel(event.target.value)}
                placeholder="Ex.: Intro, Solo, Refrão"
                maxLength={48}
              />
            </label>

            <div className="studio-playback-cue-actions">
              <button
                className="studio-control"
                type="button"
                onClick={handleCreatePlaybackMarker}
                disabled={!stems.length}
                title={
                  selectedTransportRange
                    ? "Salvar uma marca no inicio da selecao atual"
                    : "Salvar uma marca no cursor atual"
                }
              >
                {selectedTransportRange ? "Marcar inicio" : "Marcar ponto"}
              </button>
              <button
                className="studio-control"
                type="button"
                onClick={handleCreatePlaybackRegion}
                disabled={!creationSourceRange}
                title={
                  selectedTransportRange
                    ? "Salvar uma regiao usando a selecao atual"
                    : "Salvar uma regiao usando o A/B atual"
                }
              >
                {selectedTransportRange ? "Salvar regiao da selecao" : "Salvar regiao"}
              </button>
              <button
                className="studio-control"
                type="button"
                onClick={() => {
                  if (selectedPlaybackCue) {
                    handleLoadPlaybackCue(selectedPlaybackCue.id);
                  }
                }}
                disabled={!selectedPlaybackCue}
                title="Carregar a marcacao ou regiao selecionada"
              >
                Carregar
              </button>
              <button
                className="studio-control"
                type="button"
                onClick={() => {
                  if (selectedPlaybackCue) {
                    handleDeletePlaybackCue(selectedPlaybackCue.id);
                  }
                }}
                disabled={!selectedPlaybackCue}
                title="Remover a marcacao ou regiao selecionada"
              >
                Remover
              </button>
            </div>
          </div>

          {playbackCues.length ? (
            <div className="studio-playback-cue-list">
              {playbackCues.map((playbackCue) => {
                const selected = playbackCue.id === selectedPlaybackCueId;
                return (
                  <article
                    key={playbackCue.id}
                    className={`studio-playback-cue-item ${selected ? "studio-playback-cue-item-selected" : ""}`.trim()}
                  >
                    <div className="studio-playback-cue-item-head">
                      <button
                        className="studio-playback-cue-track-button"
                        type="button"
                        onClick={() => handleLoadPlaybackCue(playbackCue.id)}
                        title="Carregar esta marcacao na track"
                      >
                        <span>{playbackCue.label}</span>
                        <small>
                          {playbackCue.kind === "marker" ? "marca" : "regiao"} ·{" "}
                          {formatPlaybackCueRange(playbackCue, musicalTimeline.bpm)}
                        </small>
                      </button>
                      <button
                        className="studio-annotation-delete-button"
                        type="button"
                        onClick={() => handleDeletePlaybackCue(playbackCue.id)}
                        title={`Apagar ${playbackCue.kind === "marker" ? "esta marcação" : "esta região"}`}
                        aria-label={`Apagar ${playbackCue.kind === "marker" ? "marcação" : "região"} ${playbackCue.label}`}
                      >
                        Apagar
                      </button>
                    </div>

                    <div
                      className={`studio-annotation-editor-grid ${playbackCue.kind === "marker" ? "studio-annotation-editor-grid-marker" : ""}`.trim()}
                    >
                      <label className="studio-annotation-field">
                        <span>Nome</span>
                        <input
                          className="studio-annotation-input"
                          type="text"
                          value={playbackCueEditorDrafts[playbackCue.id]?.label ?? playbackCue.label}
                          onChange={(event) =>
                            updatePlaybackCueEditorDraft(playbackCue.id, {
                              label: event.target.value,
                            })
                          }
                          onBlur={() => handlePlaybackCueInlineLabelCommit(playbackCue.id)}
                          onKeyDown={(event) => {
                            if (event.key === "Enter") {
                              event.currentTarget.blur();
                            }
                            if (event.key === "Escape") {
                              clearPlaybackCueEditorDraftField(playbackCue.id, "label");
                              event.currentTarget.blur();
                            }
                          }}
                          maxLength={48}
                        />
                      </label>

                      <label className="studio-annotation-field">
                        <span>Início</span>
                        <input
                          className="studio-annotation-input"
                          type="text"
                          inputMode="decimal"
                          value={
                            playbackCueEditorDrafts[playbackCue.id]?.startSeconds ??
                            formatEditorSecondsValue(playbackCue.startSeconds)
                          }
                          onChange={(event) =>
                            updatePlaybackCueEditorDraft(playbackCue.id, {
                              startSeconds: event.target.value,
                            })
                          }
                          onBlur={() => handlePlaybackCueInlineTimeCommit(playbackCue.id, "startSeconds")}
                          onKeyDown={(event) => {
                            if (event.key === "Enter") {
                              event.currentTarget.blur();
                            }
                            if (event.key === "Escape") {
                              clearPlaybackCueEditorDraftField(playbackCue.id, "startSeconds");
                              event.currentTarget.blur();
                            }
                          }}
                        />
                      </label>

                      {playbackCue.kind === "region" ? (
                        <label className="studio-annotation-field">
                          <span>Fim</span>
                          <input
                            className="studio-annotation-input"
                            type="text"
                            inputMode="decimal"
                            value={
                              playbackCueEditorDrafts[playbackCue.id]?.endSeconds ??
                              formatEditorSecondsValue(playbackCue.endSeconds)
                            }
                            onChange={(event) =>
                              updatePlaybackCueEditorDraft(playbackCue.id, {
                                endSeconds: event.target.value,
                              })
                            }
                            onBlur={() => handlePlaybackCueInlineTimeCommit(playbackCue.id, "endSeconds")}
                            onKeyDown={(event) => {
                              if (event.key === "Enter") {
                                event.currentTarget.blur();
                              }
                              if (event.key === "Escape") {
                                clearPlaybackCueEditorDraftField(playbackCue.id, "endSeconds");
                                event.currentTarget.blur();
                              }
                            }}
                          />
                        </label>
                      ) : null}
                    </div>

                    <div className="studio-playback-cue-meta">
                      <span>
                        {playbackCue.kind === "marker"
                          ? "ponto"
                          : formatDuration(getPlaybackCueDuration(playbackCue))}
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="studio-loop-preset-empty">
              Crie uma marcacao no cursor ou use o A/B atual para salvar uma regiao com legenda.
            </div>
          )}
        </section>
      </section>
    );
  }

  function renderLibraryScreen() {
    const libraryEmptyLabel = catalogLoading
      ? PUBLIC_STUDIO_DEMO
        ? "Loading published library"
        : "Carregando biblioteca publicada"
      : librarySearchNeedle
        ? `Nenhum resultado para "${librarySearchQuery.trim()}".`
        : libraryViewMode === "playlists"
          ? PUBLIC_STUDIO_DEMO
            ? "No personal playlist saved yet."
            : "Nenhuma playlist pessoal salva ainda."
          : PUBLIC_STUDIO_DEMO
            ? "No published item matched this view."
            : "Nenhum item publicado apareceu nesta visão.";

    function renderLibraryActionsMenu(
      sessionSlugs: string[],
      defaultPlaylistName: string,
      compact = false,
    ) {
      const uniqueSessionSlugs = sessionSlugs.filter(
        (sessionSlug, index) => sessionSlugs.indexOf(sessionSlug) === index,
      );
      if (!uniqueSessionSlugs.length) {
        return null;
      }

      const visibleSavedPlaylists = savedPlaylists.slice(
        0,
        LIBRARY_ACTIONS_VISIBLE_PLAYLIST_COUNT,
      );

      return (
        <details
          className={`studio-library-actions-menu ${compact ? "studio-library-actions-menu-compact" : ""}`.trim()}
          onToggle={(event) => {
            if (!event.currentTarget.open) {
              collapseNestedLibraryActions(event.currentTarget);
            }
          }}
        >
          <summary
            className="studio-library-actions-trigger"
            aria-label="Mais ações"
            title="Mais ações"
          >
            ...
          </summary>
          <div className="studio-library-actions-popup" role="menu" aria-label="Ações da música">
            <details className="studio-library-actions-menu studio-library-actions-submenu">
              <summary className="studio-library-actions-item studio-library-actions-submenu-trigger">
                <span>Adicionar à lista</span>
                <span className="studio-library-actions-submenu-caret" aria-hidden="true">
                  ›
                </span>
              </summary>

              <div
                className="studio-library-actions-popup studio-library-actions-submenu-popup"
                role="menu"
                aria-label="Listas disponíveis"
              >
                <button
                  className="studio-library-actions-item"
                  type="button"
                  onClick={(event) => {
                    createSavedPlaylistFromSessionSlugs(uniqueSessionSlugs, defaultPlaylistName);
                    closeLibraryActionsMenu(event.currentTarget);
                  }}
                >
                  Nova lista
                </button>

                <div className="studio-library-actions-separator" />

                {visibleSavedPlaylists.length ? (
                  <>
                    {visibleSavedPlaylists.map((savedPlaylist) => (
                      <button
                        key={`library-menu-${savedPlaylist.id}-${defaultPlaylistName}`}
                        className="studio-library-actions-item"
                        type="button"
                        onClick={(event) => {
                          handleAddSessionsToSavedPlaylist(savedPlaylist.id, uniqueSessionSlugs);
                          closeLibraryActionsMenu(event.currentTarget);
                        }}
                      >
                        {savedPlaylist.name}
                      </button>
                    ))}
                  </>
                ) : (
                  <div className="studio-library-actions-empty">Nenhuma lista salva ainda.</div>
                )}

                <button
                  className="studio-library-actions-item studio-library-actions-item-emphasis"
                  type="button"
                  onClick={(event) => {
                    setLibraryViewMode("playlists");
                    closeLibraryActionsMenu(event.currentTarget);
                  }}
                >
                  <em>Ver mais</em>
                </button>
              </div>
            </details>

            <button
              className="studio-library-actions-item"
              type="button"
              onClick={(event) => {
                handleAddSessionsToPlaylistQueue(uniqueSessionSlugs);
                closeLibraryActionsMenu(event.currentTarget);
              }}
            >
              Adicionar à fila
            </button>
          </div>
        </details>
      );
    }

    function renderSongEntry(entry: LibrarySongEntry) {
      const { session, display } = entry;

      return (
        <article
          key={session.slug}
          className={`studio-song-row studio-library-song-row ${entry.active ? "studio-song-row-active" : ""}`.trim()}
        >
          <div className="studio-song-row-head">
            <button
              className="studio-song-row-main"
              type="button"
              onClick={() => {
                void handlePlayCatalogSessionNow(session);
              }}
            >
              <ArtworkCard size="row" items={entry.artworkItems} />
              <div className="studio-song-row-copy">
                <strong>{display.title}</strong>
                <span>{display.subtitle}</span>
              </div>
            </button>

            <div className="studio-song-row-side">
              <span>{entry.durationLabel}</span>
              <div className="studio-library-song-row-meta">
                <small>{session.year ? `${session.year}` : `${entry.roleLabels.length} stems`}</small>
                {renderLibraryActionsMenu([session.slug], display.title)}
              </div>
            </div>
          </div>
        </article>
      );
    }

    function renderCollectionEntry(entry: LibraryCollectionEntry, previewLimit?: number) {
      const visibleSessions =
        typeof previewLimit === "number" ? entry.sessions.slice(0, previewLimit) : entry.sessions;
      const hiddenCount = entry.sessions.length - visibleSessions.length;

      return (
        <article
          key={entry.id}
          className={`studio-library-collection-card ${entry.active ? "studio-library-collection-card-active" : ""}`.trim()}
        >
          <div className="studio-library-collection-head">
            <button
              className="studio-library-collection-main"
              type="button"
              onClick={() => {
                void handleCatalogSessionLoad(entry.sessions[0] ?? null);
              }}
            >
              <ArtworkCard size="playlist" items={entry.artworkItems} />
              <div className="studio-library-collection-copy">
                <strong>{entry.title}</strong>
                <span>{entry.subtitle}</span>
              </div>
            </button>

            <div className="studio-library-collection-meta">
              <span>{entry.badge}</span>
              <small>
                {entry.lastTouchedAt
                  ? formatCatalogTimestamp(new Date(entry.lastTouchedAt).toISOString())
                  : "sem historico"}
              </small>
            </div>
          </div>

          <div className="studio-library-collection-actions">
            <button
              className="studio-control"
              type="button"
              onClick={() => handleAddSessionsToPlaylistQueue(entry.sessions.map((session) => session.slug))}
            >
              Fila completa
            </button>
            <button
              className="studio-control"
              type="button"
              onClick={() => {
                void handleCatalogSessionLoad(entry.sessions[0] ?? null);
              }}
            >
              Abrir primeira
            </button>
            {renderLibraryActionsMenu(
              entry.sessions.map((session) => session.slug),
              entry.title,
              true,
            )}
          </div>

          <div className="studio-library-collection-song-list">
            {visibleSessions.map((session, index) => {
              const display = getSessionDisplay(session);
              return (
                <div key={session.slug} className="studio-library-collection-song-row">
                  <button
                    className="studio-library-collection-song"
                    type="button"
                    onClick={() => {
                      void handlePlayCatalogSessionNow(session);
                    }}
                  >
                    <span className="studio-song-row-order">{String(index + 1).padStart(2, "0")}</span>
                    <div className="studio-library-collection-song-copy">
                      <strong>{display.title}</strong>
                      <span>{display.subtitle}</span>
                    </div>
                    <small>{formatDuration(session.durationSeconds ?? 0)}</small>
                  </button>
                  {renderLibraryActionsMenu([session.slug], display.title, true)}
                </div>
              );
            })}
            {hiddenCount > 0 ? (
              <div className="studio-library-collection-more">+{hiddenCount} faixa(s) nesta visão</div>
            ) : null}
          </div>
        </article>
      );
    }

    function renderPlaylistEntry(entry: LibraryCollectionEntry) {
      return (
        <article
          key={entry.id}
          className={`studio-library-playlist-card ${entry.active ? "studio-library-playlist-card-active" : ""}`.trim()}
        >
          <button
            className="studio-library-playlist-main"
            type="button"
            onClick={(event) => handleSavedPlaylistSelection(event, entry.id)}
          >
            <ArtworkCard size="playlist" items={entry.artworkItems} />
            <div className="studio-library-playlist-copy">
              <strong>{entry.title}</strong>
              <span>{entry.subtitle}</span>
            </div>
          </button>

          <div className="studio-library-playlist-actions">
            <button
              className="studio-control"
              type="button"
              onClick={(event) => handleSavedPlaylistSelection(event, entry.id)}
            >
              Abrir
            </button>
            <button
              className="studio-control"
              type="button"
              onClick={() => handleDeleteSavedPlaylist(entry.id)}
            >
              Remover
            </button>
          </div>
        </article>
      );
    }

    return (
      <section className="studio-screen-grid">
        <section className="studio-collection-panel studio-library-panel">
          <div className="studio-library-toolbar-card">
            <div className="studio-library-toolbar-main">
              <label className="studio-library-search-field">
                <SearchIcon />
                <input
                  className="studio-library-search-input"
                  type="text"
                  value={librarySearchQuery}
                  onChange={(event) => setLibrarySearchQuery(event.target.value)}
                  placeholder={
                    PUBLIC_STUDIO_DEMO
                      ? "Search by song, album, or artist"
                      : "Buscar por musica, album ou artista"
                  }
                  maxLength={120}
                />
              </label>

              <div className="studio-library-toolbar-actions">
                <button
                  className="studio-drawer-sort-button"
                  type="button"
                  onClick={() =>
                    setLibrarySortMode((currentValue) =>
                      currentValue === "recent" ? "name" : "recent",
                    )
                  }
                >
                  <SortIcon />
                  <span>
                    {librarySortMode === "recent"
                      ? PUBLIC_STUDIO_DEMO
                        ? "Recent"
                        : "Recentes"
                      : PUBLIC_STUDIO_DEMO
                        ? "Name"
                        : "Nome"}
                  </span>
                </button>
                <button
                  className="studio-control"
                  type="button"
                  onClick={() => setLibrarySearchQuery("")}
                  disabled={!librarySearchQuery.trim()}
                >
                  {PUBLIC_STUDIO_DEMO ? "Clear search" : "Limpar busca"}
                </button>
              </div>
            </div>

            <div className="studio-drawer-chip-row" role="tablist" aria-label="Visoes da biblioteca">
              <button
                className={`studio-drawer-chip ${libraryViewMode === "songs" ? "studio-drawer-chip-active" : ""}`.trim()}
                type="button"
                role="tab"
                aria-selected={libraryViewMode === "songs"}
                onClick={() => setLibraryViewMode("songs")}
              >
                {PUBLIC_STUDIO_DEMO ? "Songs" : "Musicas"}
              </button>
              <button
                className={`studio-drawer-chip ${libraryViewMode === "albums" ? "studio-drawer-chip-active" : ""}`.trim()}
                type="button"
                role="tab"
                aria-selected={libraryViewMode === "albums"}
                onClick={() => setLibraryViewMode("albums")}
              >
                {PUBLIC_STUDIO_DEMO ? "Albums" : "Albuns"}
              </button>
              <button
                className={`studio-drawer-chip ${libraryViewMode === "artists" ? "studio-drawer-chip-active" : ""}`.trim()}
                type="button"
                role="tab"
                aria-selected={libraryViewMode === "artists"}
                onClick={() => setLibraryViewMode("artists")}
              >
                {PUBLIC_STUDIO_DEMO ? "Artists" : "Artistas"}
              </button>
              <button
                className={`studio-drawer-chip ${libraryViewMode === "playlists" ? "studio-drawer-chip-active" : ""}`.trim()}
                type="button"
                role="tab"
                aria-selected={libraryViewMode === "playlists"}
                onClick={() => setLibraryViewMode("playlists")}
              >
                Playlists
              </button>
            </div>

            <div className="studio-library-summary-grid">
              <article className="studio-library-summary-card">
                <strong>{catalogSessionCount}</strong>
                <span>{PUBLIC_STUDIO_DEMO ? "Tracks in catalog" : "Faixas no servidor"}</span>
              </article>
              <article className="studio-library-summary-card">
                <strong>{libraryAlbumCount}</strong>
                <span>{PUBLIC_STUDIO_DEMO ? "Albums found" : "Albuns encontrados"}</span>
              </article>
              <article className="studio-library-summary-card">
                <strong>{libraryArtistCount}</strong>
                <span>{PUBLIC_STUDIO_DEMO ? "Artists grouped" : "Artistas organizados"}</span>
              </article>
              <article className="studio-library-summary-card">
                <strong>{savedPlaylists.length}</strong>
                <span>{PUBLIC_STUDIO_DEMO ? "Personal playlists" : "Playlists pessoais"}</span>
              </article>
            </div>
          </div>

          {libraryPlaylistFeedback ? (
            <div className="studio-library-feedback">{libraryPlaylistFeedback}</div>
          ) : null}

          <div className="studio-library-layout">
            <section className="studio-library-browser-card">
              <div className="studio-section-heading">
                <div className="studio-section-heading-copy">
                  <strong>{libraryCurrentViewTitle}</strong>
                  <span>
                    {libraryVisibleResultCount} {libraryCurrentViewLabel}
                  </span>
                </div>
              </div>

              <div className="studio-scroll-panel studio-library-results">
                {catalogLoading ? (
                  <div className="studio-drawer-empty">
                    {PUBLIC_STUDIO_DEMO ? "Loading library" : "Carregando biblioteca"}
                  </div>
                ) : libraryViewMode === "songs" && librarySongEntries.length ? (
                  <div className="studio-song-list studio-song-list-library">
                    {librarySongEntries.map((entry) => renderSongEntry(entry))}
                  </div>
                ) : libraryViewMode === "albums" && libraryAlbumEntries.length ? (
                  <div className="studio-library-collection-list">
                    {libraryAlbumEntries.map((entry) => renderCollectionEntry(entry))}
                  </div>
                ) : libraryViewMode === "artists" && libraryArtistEntries.length ? (
                  <div className="studio-library-collection-list">
                    {libraryArtistEntries.map((entry) => renderCollectionEntry(entry, 6))}
                  </div>
                ) : libraryViewMode === "playlists" && libraryPlaylistEntries.length ? (
                  <div className="studio-library-playlist-list">
                    {libraryPlaylistEntries.map((entry) => renderPlaylistEntry(entry))}
                  </div>
                ) : (
                  <div className="studio-drawer-empty">{libraryEmptyLabel}</div>
                )}
              </div>
            </section>

            <aside className="studio-library-curation-card">
              <div className="studio-library-saved-playlists-panel">
                <div className="studio-library-saved-playlists-head">
                  <strong>{PUBLIC_STUDIO_DEMO ? "Saved playlists" : "Playlists salvas"}</strong>
                  <button
                    className="studio-control"
                    type="button"
                    onClick={handleCreateNewPlaylistQueue}
                  >
                    {PUBLIC_STUDIO_DEMO ? "New empty playlist" : "Nova lista vazia"}
                  </button>
                </div>

                <div className="studio-library-saved-playlists-list">
                  {libraryPlaylistEntries.length ? (
                    libraryPlaylistEntries.map((entry) => (
                      <article
                        key={`sidebar-${entry.id}`}
                        className={`studio-library-saved-playlist-row ${entry.active ? "studio-library-saved-playlist-row-active" : ""}`.trim()}
                      >
                        <button
                          className="studio-library-saved-playlist-main"
                          type="button"
                          onClick={(event) => handleSavedPlaylistSelection(event, entry.id)}
                        >
                          <div className="studio-library-saved-playlist-copy">
                            <strong>{entry.title}</strong>
                            <span>{entry.subtitle}</span>
                          </div>
                        </button>

                        <div className="studio-library-saved-playlist-actions">
                          <button
                            className="studio-control"
                            type="button"
                            onClick={(event) => handleSavedPlaylistSelection(event, entry.id)}
                          >
                            {PUBLIC_STUDIO_DEMO ? "Open" : "Abrir"}
                          </button>
                        </div>
                      </article>
                    ))
                  ) : (
                    <div className="studio-drawer-empty">
                      {PUBLIC_STUDIO_DEMO
                        ? "Your playlists appear here so you can collect songs without leaving the library."
                        : "Suas playlists aparecem aqui para receber musicas sem sair da biblioteca."}
                    </div>
                  )}
                </div>
              </div>
            </aside>
          </div>
        </section>
      </section>
    );
  }

  const visibleStems = getVisibleStems(stems);
  const hasMetronomeStem = stems.some((stem) => isMetronomeStem(stem));
  const readyStemCount = visibleStems.filter((stem) => stem.decodeState === "ready").length;
  const pendingStemCount = visibleStems.filter((stem) => stem.decodeState === "pending").length;
  const activeStemCount = visibleStems.filter((stem) => stem.active).length;
  const allVisibleStemsSelected = visibleStems.length > 0 && activeStemCount === visibleStems.length;
  const noVisibleStemsSelected = activeStemCount === 0;
  const mixStemCount = visibleStems.filter((stem) => isStemIncludedInMix(stem, stems)).length;
  const mutedStemCount = visibleStems.filter((stem) => stem.muted).length;
  const soloStemCount = visibleStems.filter((stem) => stem.soloed).length;
  const audibleStemCount = visibleStems.filter((stem) => isStemAudible(stem, stems)).length;
  const displayStemCount = visibleStems.length || stems.length;
  const catalogSessions = catalog?.sessions ?? [];
  const catalogSessionCount = catalogSessions.length;
  const catalogUpdatedLabel = formatCatalogTimestamp(catalog?.generatedAt ?? null);
  const selectedCatalogSession =
    catalogSessions.find((session) => session.slug === selectedSessionSlug) ?? null;
  const selectedSavedPlaylist =
    savedPlaylists.find((savedPlaylist) => savedPlaylist.id === selectedSavedPlaylistId) ?? null;
  const openedPlaylistItems = selectedSavedPlaylist?.items ?? [];
  const activePlaylistItem =
    activePlaybackSource === "saved"
      ? openedPlaylistItems.find((playlistItem) => playlistItem.id === activePlaylistItemId) ?? null
      : playlistItems.find((playlistItem) => playlistItem.id === activePlaylistItemId) ?? null;
  const activePlaylistItemIndex = activePlaylistItem
    ? activePlaybackSource === "saved"
      ? openedPlaylistItems.findIndex((playlistItem) => playlistItem.id === activePlaylistItem.id)
      : playlistItems.findIndex((playlistItem) => playlistItem.id === activePlaylistItem.id)
    : -1;
  const activePlaylistSession =
    catalogSessions.find((session) => session.slug === activePlaylistItem?.sessionSlug) ?? null;
  const openedPlaylistSessions = openedPlaylistItems
    .map(
      (playlistItem) =>
        catalogSessions.find((session) => session.slug === playlistItem.sessionSlug) ?? null,
    )
    .filter((session): session is CatalogSession => session !== null);
  const selectedCatalogLocation = selectedCatalogSession
    ? deriveCatalogLocation(selectedCatalogSession)
    : null;
  const currentSessionTitle =
    screen === "playlist"
      ? selectedSavedPlaylist?.name ??
        (selectedCatalogSession ? getSessionDisplay(selectedCatalogSession).title : "Fila atual")
      : screen === "library"
        ? PUBLIC_STUDIO_DEMO
          ? "Published library"
          : "Biblioteca publicada"
        : screen === "markers"
          ? "Marcas e automações"
          : selectedCatalogSession
            ? getSessionDisplay(selectedCatalogSession).title
            : "Nenhuma sessão carregada";
  const currentSessionPath =
    screen === "playlist"
      ? selectedSavedPlaylist
        ? `lista/${selectedSavedPlaylist.items.length}-faixas`
        : selectedCatalogSession
          ? `musica/${selectedCatalogLocation?.relativePath ?? selectedCatalogSession.slug}`
          : activePlaylistSession
            ? `fila/${playlistItems.length}-faixas - tocando ${activePlaylistSession.slug}`
            : `fila/${playlistItems.length}-faixas`
      : screen === "library"
        ? PUBLIC_STUDIO_DEMO
          ? `catalog/${catalogSessionCount}-tracks`
          : `catalogo/${catalogSessionCount}-musicas`
        : screen === "markers"
          ? `marcas/${selectedCatalogLocation?.relativePath ?? "sem-sessao"}`
          : selectedCatalogLocation?.relativePath ?? "sem sessao";
  const currentPrimaryStemLabel =
  stems.find((stem) => stem.id === primaryStemId)?.label ?? "Nenhuma base definida";
  const currentSessionBpm = selectedCatalogSession?.bpm ?? null;
  const countInAvailable =
    hasMetronomeStem &&
    typeof currentSessionBpm === "number" &&
    Number.isFinite(currentSessionBpm) &&
    currentSessionBpm > 0;
  const countInControlTitle = countInAvailable
    ? countInEnabled
      ? "Desligar contagem de entrada de 4 tempos"
      : "Começar com 4 tiques de metrônomo"
    : "Esta música precisa ter metrônomo e BPM para usar a contagem";
  const globalVolumePercentLabel = `${Math.round(globalVolume * 100)}%`;
  const defaultStemRolesSummary = formatStoredStemRolesSummary(defaultStemRoles);
  const mixSnapshotsSummary = currentMixSnapshotStorageKey
    ? mixSnapshots.length
      ? `${mixSnapshots.length} snapshot${mixSnapshots.length === 1 ? "" : "s"} salvo${mixSnapshots.length === 1 ? "" : "s"} nesta musica`
      : "Salve combinacoes de stems, solo, mute e volume para reutilizar rapido"
    : "Entre com seu usuario para persistir snapshots desta musica";
  const saveMixSnapshotTitle = !currentMixSnapshotStorageKey
    ? "Entre com seu usuario para salvar snapshots desta musica"
    : "Salvar a mixagem atual com stems, solo, mute, volume e base";
  const selectedLoopPreset =
    loopPresets.find((loopPreset) => loopPreset.id === selectedLoopPresetId) ?? null;
  const selectedPlaybackCue =
    playbackCues.find((playbackCue) => playbackCue.id === selectedPlaybackCueId) ?? null;
  const loadedLoopPresets = getLoadedLoopPresets(loadedLoopPresetIds);
  const activeScheduledLoopPreset =
    loopPresets.find((loopPreset) => loopPreset.id === activeScheduledLoopId) ?? null;
  const transportStatusLabel = importing
    ? `Preparando audio de ${pendingStemCount || displayStemCount} pista(s).`
    : readyStemCount > 0
      ? `${readyStemCount} pista(s) pronta(s) para tocar em sincronia.`
      : catalogSessionCount > 0
        ? "Escolha uma musica da biblioteca publicada."
        : "Nenhuma musica publicada disponivel no servidor.";
  const musicalTimeline = buildMusicalTimeline(transportDuration, currentSessionBpm);
  const transportViewportRange = getTransportViewportRange(
    currentTime,
    transportDuration,
    transportViewportSeconds,
  );
  const transportViewportStartSeconds = transportViewportRange.startSeconds;
  const transportViewportEndSeconds = transportViewportRange.endSeconds;
  const transportViewportDuration = transportViewportRange.durationSeconds;
  const transportProgress = percentageFromViewportTime(
    currentTime,
    transportViewportStartSeconds,
    transportViewportDuration,
  );
  const transportWaveformViewBoxX =
    transportDuration > 0
      ? (transportViewportStartSeconds / transportDuration) * WAVEFORM_WIDTH
      : 0;
  const transportWaveformViewBoxWidth =
    transportDuration > 0 && transportViewportDuration > 0
      ? Math.max(
          1,
          (transportViewportDuration / transportDuration) * WAVEFORM_WIDTH,
        )
      : WAVEFORM_WIDTH;
  const transportVisibleMarkers = musicalTimeline.markers
    .filter(
      (marker) =>
        marker.timeSeconds >= transportViewportStartSeconds - NAVIGATION_POINT_EPSILON_SECONDS &&
        marker.timeSeconds <= transportViewportEndSeconds + NAVIGATION_POINT_EPSILON_SECONDS,
    )
    .map((marker) => ({
      ...marker,
      leftPercent: percentageFromViewportTime(
        marker.timeSeconds,
        transportViewportStartSeconds,
        transportViewportDuration,
      ),
    }));
  const transportVisibleMetronomeMarkers = transportVisibleMarkers.filter(
    (marker) => musicalTimeline.bpm !== null || marker.kind === "measure",
  );
  const magnetControlTitle = musicalTimeline.snapStepSeconds
    ? magnetEnabled
      ? "Magnet ligado. Marcadores, regiões e seleção snapam no metrônomo."
      : "Magnet desligado. Marcadores, regiões e seleção movem livremente."
    : "Esta música precisa ter BPM para snapar no metrônomo.";
  const transportViewportLabel =
    transportDuration > 0 &&
    transportViewportDuration >= transportDuration - NAVIGATION_POINT_EPSILON_SECONDS
      ? "faixa inteira"
      : formatDuration(transportViewportDuration);
  const canZoomIn =
    transportDuration > 0 &&
    transportViewportDuration >
      Math.min(MIN_TRANSPORT_VIEWPORT_SECONDS, transportDuration) +
        NAVIGATION_POINT_EPSILON_SECONDS;
  const canZoomOut =
    transportDuration > 0 &&
    transportViewportDuration < transportDuration - NAVIGATION_POINT_EPSILON_SECONDS;
  const loopIsActive =
    loopStartSeconds !== null && loopEndSeconds !== null && loopEndSeconds > loopStartSeconds;
  const selectedTransportRange =
    transportSelection &&
    transportSelection.endSeconds >
      transportSelection.startSeconds + NAVIGATION_POINT_EPSILON_SECONDS
      ? transportSelection
      : null;
  const selectedTransportRangeStyle = selectedTransportRange
    ? buildViewportRegionStyle(
        selectedTransportRange.startSeconds,
        selectedTransportRange.endSeconds,
        transportViewportStartSeconds,
        transportViewportEndSeconds,
        transportViewportDuration,
      )
    : null;
  const creationSourceRange =
    selectedTransportRange ??
    (loopIsActive && loopStartSeconds !== null && loopEndSeconds !== null
      ? {
          startSeconds: loopStartSeconds,
          endSeconds: loopEndSeconds,
        }
      : null);
  const loopTransportStatusLabel = loopIsActive
    ? `loop ${formatMusicalPosition(loopStartSeconds, musicalTimeline.bpm)} - ${formatMusicalPosition(loopEndSeconds, musicalTimeline.bpm)}`
    : loadedLoopPresets.length
      ? activeScheduledLoopPreset
        ? `${activeScheduledLoopPreset.label} ${activeScheduledLoopPassCount}/${clampRepeatCount(
            activeScheduledLoopPreset.repeatCount,
          )} em execucao`
        : `${loadedLoopPresets.length} AB(s) armados na automacao`
      : transportStatusLabel;
  const savedLoopAutomationLabel = savedLoopAutomationEnabled
    ? "ABs salvos on"
    : "ABs salvos off";

  function renderLoadedLoopPresetOverlayLabel(loopPreset: LoopPreset) {
    return (
      <span
        className="studio-loop-preset-overlay-label"
        role="button"
        title={`Carregar ${loopPreset.label} no AB manual`}
        onPointerDown={stopLoopOverlayEvent}
        onClick={(event) => {
          stopLoopOverlayEvent(event);
          handleLoadLoopPresetOnTrack(loopPreset.id);
        }}
      >
        <span className="studio-loop-preset-overlay-label-text">{loopPreset.label}</span>
        <span className="studio-loop-preset-overlay-label-count">
          x{clampRepeatCount(loopPreset.repeatCount)}
        </span>
      </span>
    );
  }

  function renderLoadedLoopPresetRegions(
    surfaceId: "mix" | "transport",
    viewportStartSeconds: number,
    viewportEndSeconds: number,
    viewportDuration: number,
  ) {
    return loadedLoopPresets.map((loopPreset) => {
      const loopPresetRegionStyle = buildViewportRegionStyle(
        loopPreset.startSeconds,
        loopPreset.endSeconds,
        viewportStartSeconds,
        viewportEndSeconds,
        viewportDuration,
      );
      if (!loopPresetRegionStyle) {
        return null;
      }

      return (
        <div
          key={`${surfaceId}-loaded-loop-${loopPreset.id}`}
          className={`studio-loaded-loop-preset-region ${surfaceId === "mix" ? "studio-mix-stem-loaded-loop-preset-region" : "studio-transport-loaded-loop-preset-region"} ${loopPreset.id === activeScheduledLoopId ? "studio-loaded-loop-preset-region-active" : ""}`.trim()}
          style={loopPresetRegionStyle}
        >
          {renderLoadedLoopPresetOverlayLabel(loopPreset)}
        </div>
      );
    });
  }

  const currentSessionDisplay = getSessionDisplay(selectedCatalogSession);
  const activePlaylistDisplay = getSessionDisplay(activePlaylistSession);
  const transportSession = activePlaylistSession ?? selectedCatalogSession;
  const transportSessionDisplay = getSessionDisplay(transportSession);
  const playlistSessions = playlistItems
    .map(
      (playlistItem) =>
        catalogSessions.find((session) => session.slug === playlistItem.sessionSlug) ?? null,
    )
    .filter((session): session is CatalogSession => session !== null);
  const playlistContextSessions = selectedSavedPlaylist
    ? openedPlaylistSessions
    : selectedCatalogSession
      ? [selectedCatalogSession]
      : playlistSessions;
  const playlistTotalDurationSeconds = playlistContextSessions.reduce(
    (totalDuration, session) => totalDuration + (session.durationSeconds ?? 0),
    0,
  );
  const drawerSearchNeedle = normalizeMusicLookupText(drawerSearchQuery);
  const drawerPlaylistEntries = savedPlaylists
    .map((savedPlaylist) => {
      const savedPlaylistSessions = savedPlaylist.items
        .map(
          (playlistItem) =>
            catalogSessions.find((session) => session.slug === playlistItem.sessionSlug) ?? null,
        )
        .filter((session): session is CatalogSession => Boolean(session));
      const artworkItems = savedPlaylistSessions.slice(0, 4).map((session) => {
        const display = getSessionDisplay(session);
        return {
          id: session.slug,
          title: display.title,
          subtitle: display.subtitle,
          artworkUrl: display.artworkUrl,
        } satisfies ArtworkTileData;
      });
      const searchText = [
        savedPlaylist.name,
        ...savedPlaylistSessions.flatMap((session) => {
          const display = getSessionDisplay(session);
          return [display.title, display.artist, display.album ?? ""];
        }),
      ].join(" ");
      return {
        id: savedPlaylist.id,
        title: savedPlaylist.name,
        subtitle: PUBLIC_STUDIO_DEMO
          ? `Playlist • ${savedPlaylist.items.length} track(s)`
          : `Playlist • ${savedPlaylist.items.length} faixa(s)`,
        artworkItems,
        active: savedPlaylist.id === selectedSavedPlaylistId,
        badge: `${savedPlaylist.items.length}`,
        lastTouchedAt: Date.parse(savedPlaylist.updatedAt) || 0,
        searchableText: searchText,
        onSelect: () => {
          void handleLoadSavedPlaylist(savedPlaylist.id);
          setScreen("playlist");
          setMenuOpen(false);
        },
        onDelete: () => handleDeleteSavedPlaylist(savedPlaylist.id),
      };
    })
    .filter((entry) =>
      drawerSearchNeedle
        ? normalizeMusicLookupText(entry.searchableText).includes(drawerSearchNeedle)
        : true,
    )
    .sort((left, right) =>
      drawerSortMode === "name"
        ? left.title.localeCompare(right.title, "pt-BR")
        : right.lastTouchedAt - left.lastTouchedAt || left.title.localeCompare(right.title, "pt-BR"),
    );
  const drawerAlbumEntries = Array.from(
    catalogSessions.reduce(
      (groups, session) => {
        const display = getSessionDisplay(session);
        const album = display.album ?? "Singles";
        const artist = display.artist;
        const groupId = slugify(`${artist}-${album}`) || session.slug;
        const currentGroup = groups.get(groupId) ?? {
          id: groupId,
          title: album,
          subtitle: `${artist} • 0 faixa(s)`,
          artworkItems: [] as ArtworkTileData[],
          active: false,
          badge: "",
          lastTouchedAt: 0,
          searchableText: "",
          sessions: [] as CatalogSession[],
        };
        currentGroup.sessions.push(session);
        currentGroup.active ||= session.slug === selectedSessionSlug;
        currentGroup.lastTouchedAt = Math.max(
          currentGroup.lastTouchedAt,
          Date.parse(session.watchedAt) || 0,
        );
        currentGroup.searchableText = `${currentGroup.searchableText} ${display.title} ${display.artist} ${display.album ?? ""}`.trim();
        if (currentGroup.artworkItems.length < 4) {
          currentGroup.artworkItems.push({
            id: session.slug,
            title: display.title,
            subtitle: display.subtitle,
            artworkUrl: display.artworkUrl,
          });
        }
        currentGroup.subtitle = `${artist} • ${currentGroup.sessions.length} faixa(s)`;
        currentGroup.badge = `${currentGroup.sessions.length}`;
        groups.set(groupId, currentGroup);
        return groups;
      },
      new Map<
        string,
        {
          id: string;
          title: string;
          subtitle: string;
          artworkItems: ArtworkTileData[];
          active: boolean;
          badge: string;
          lastTouchedAt: number;
          searchableText: string;
          sessions: CatalogSession[];
        }
      >(),
    ).values(),
  )
    .filter((entry) =>
      drawerSearchNeedle
        ? normalizeMusicLookupText(
            `${entry.title} ${entry.subtitle} ${entry.searchableText}`,
          ).includes(drawerSearchNeedle)
        : true,
    )
    .sort((left, right) =>
      drawerSortMode === "name"
        ? left.title.localeCompare(right.title, "pt-BR")
        : right.lastTouchedAt - left.lastTouchedAt || left.title.localeCompare(right.title, "pt-BR"),
    )
    .map((entry) => ({
      ...entry,
      onSelect: () => {
        setScreen("library");
        setMenuOpen(false);
        void handleCatalogSessionLoad(entry.sessions[0] ?? null);
      },
    }));
  const drawerArtistEntries = Array.from(
    catalogSessions.reduce(
      (groups, session) => {
        const display = getSessionDisplay(session);
        const artist = display.artist;
        const groupId = slugify(artist) || session.slug;
        const currentGroup = groups.get(groupId) ?? {
          id: groupId,
          title: artist,
          subtitle: "0 album(ns) • 0 faixa(s)",
          artworkItems: [] as ArtworkTileData[],
          active: false,
          badge: "",
          lastTouchedAt: 0,
          searchableText: "",
          albumNames: new Set<string>(),
          sessions: [] as CatalogSession[],
        };
        currentGroup.sessions.push(session);
        currentGroup.active ||= session.slug === selectedSessionSlug;
        currentGroup.lastTouchedAt = Math.max(
          currentGroup.lastTouchedAt,
          Date.parse(session.watchedAt) || 0,
        );
        currentGroup.searchableText = `${currentGroup.searchableText} ${display.title} ${display.artist} ${display.album ?? ""}`.trim();
        if (display.album) {
          currentGroup.albumNames.add(display.album);
        }
        if (currentGroup.artworkItems.length < 4) {
          currentGroup.artworkItems.push({
            id: session.slug,
            title: display.title,
            subtitle: display.subtitle,
            artworkUrl: display.artworkUrl,
          });
        }
        currentGroup.subtitle = `${currentGroup.albumNames.size || 1} album(ns) • ${currentGroup.sessions.length} faixa(s)`;
        currentGroup.badge = `${currentGroup.sessions.length}`;
        groups.set(groupId, currentGroup);
        return groups;
      },
      new Map<
        string,
        {
          id: string;
          title: string;
          subtitle: string;
          artworkItems: ArtworkTileData[];
          active: boolean;
          badge: string;
          lastTouchedAt: number;
          searchableText: string;
          albumNames: Set<string>;
          sessions: CatalogSession[];
        }
      >(),
    ).values(),
  )
    .filter((entry) =>
      drawerSearchNeedle
        ? normalizeMusicLookupText(
            `${entry.title} ${entry.subtitle} ${entry.searchableText}`,
          ).includes(drawerSearchNeedle)
        : true,
    )
    .sort((left, right) =>
      drawerSortMode === "name"
        ? left.title.localeCompare(right.title, "pt-BR")
        : right.lastTouchedAt - left.lastTouchedAt || left.title.localeCompare(right.title, "pt-BR"),
    )
    .map((entry) => ({
      ...entry,
      onSelect: () => {
        setScreen("library");
        setMenuOpen(false);
        void handleCatalogSessionLoad(entry.sessions[0] ?? null);
      },
    }));
  const librarySearchNeedle = normalizeMusicLookupText(librarySearchQuery);
  const librarySongEntries = catalogSessions
    .map((session) => {
      const display = getSessionDisplay(session);
      const roleLabels = getSelectableStemRolesForSession(session).map(
        (descriptor) => descriptor.shortLabel,
      );
      return {
        session,
        display,
        artworkItems: [buildArtworkTileForSession(session)],
        searchableText: `${display.title} ${display.artist} ${display.album ?? ""} ${session.watchTitle} ${session.trackTitle}`,
        durationLabel: formatDuration(session.durationSeconds ?? 0),
        roleLabels,
        lastTouchedAt: Date.parse(session.watchedAt) || 0,
        active: session.slug === selectedSessionSlug,
      } satisfies LibrarySongEntry;
    })
    .filter((entry) =>
      librarySearchNeedle
        ? normalizeMusicLookupText(entry.searchableText).includes(librarySearchNeedle)
        : true,
    )
    .sort((left, right) => {
      if (librarySortMode === "recent") {
        return (
          right.lastTouchedAt - left.lastTouchedAt ||
          left.display.title.localeCompare(right.display.title, "pt-BR")
        );
      }

      const artistComparison = left.display.artist.localeCompare(right.display.artist, "pt-BR");
      if (artistComparison !== 0) {
        return artistComparison;
      }

      const albumComparison = (left.display.album ?? "").localeCompare(
        right.display.album ?? "",
        "pt-BR",
      );
      if (albumComparison !== 0) {
        return albumComparison;
      }

      return left.display.title.localeCompare(right.display.title, "pt-BR");
    });
  const libraryAlbumEntries = Array.from(
    catalogSessions.reduce((groups, session) => {
      const display = getSessionDisplay(session);
      const album = display.album ?? "Singles e avulsas";
      const artist = display.artist;
      const groupId = slugify(`${artist}-${album}`) || session.slug;
      const currentGroup = groups.get(groupId) ?? {
        id: groupId,
        title: album,
        subtitle: `${artist} • 0 faixa(s)`,
        artworkItems: [] as ArtworkTileData[],
        searchableText: "",
        sessions: [] as CatalogSession[],
        lastTouchedAt: 0,
        active: false,
        badge: "",
      };
      currentGroup.sessions.push(session);
      currentGroup.active ||= session.slug === selectedSessionSlug;
      currentGroup.lastTouchedAt = Math.max(
        currentGroup.lastTouchedAt,
        Date.parse(session.watchedAt) || 0,
      );
      currentGroup.searchableText = `${currentGroup.searchableText} ${display.title} ${display.artist} ${display.album ?? ""}`.trim();
      if (currentGroup.artworkItems.length < 4) {
        currentGroup.artworkItems.push(buildArtworkTileForSession(session));
      }
      currentGroup.subtitle = `${artist} • ${currentGroup.sessions.length} faixa(s)`;
      currentGroup.badge = `${currentGroup.sessions.length}`;
      groups.set(groupId, currentGroup);
      return groups;
    }, new Map<string, LibraryCollectionEntry>()).values(),
  )
    .filter((entry) =>
      librarySearchNeedle
        ? normalizeMusicLookupText(
            `${entry.title} ${entry.subtitle} ${entry.searchableText}`,
          ).includes(librarySearchNeedle)
        : true,
    )
    .map((entry) => ({
      ...entry,
      sessions: [...entry.sessions].sort((left, right) => {
        const leftDisplay = getSessionDisplay(left);
        const rightDisplay = getSessionDisplay(right);
        return leftDisplay.title.localeCompare(rightDisplay.title, "pt-BR");
      }),
    }))
    .sort((left, right) =>
      librarySortMode === "recent"
        ? right.lastTouchedAt - left.lastTouchedAt || left.title.localeCompare(right.title, "pt-BR")
        : left.title.localeCompare(right.title, "pt-BR"),
    );
  const libraryArtistEntries = Array.from(
    catalogSessions.reduce(
      (groups, session) => {
        const display = getSessionDisplay(session);
        const artist = display.artist;
        const groupId = slugify(artist) || session.slug;
        const currentGroup = groups.get(groupId) ?? {
          id: groupId,
          title: artist,
          subtitle: "0 album(ns) • 0 faixa(s)",
          artworkItems: [] as ArtworkTileData[],
          searchableText: "",
          sessions: [] as CatalogSession[],
          lastTouchedAt: 0,
          active: false,
          badge: "",
          albumNames: new Set<string>(),
        };
        currentGroup.sessions.push(session);
        currentGroup.active ||= session.slug === selectedSessionSlug;
        currentGroup.lastTouchedAt = Math.max(
          currentGroup.lastTouchedAt,
          Date.parse(session.watchedAt) || 0,
        );
        currentGroup.searchableText = `${currentGroup.searchableText} ${display.title} ${display.artist} ${display.album ?? ""}`.trim();
        if (display.album) {
          currentGroup.albumNames.add(display.album);
        }
        if (currentGroup.artworkItems.length < 4) {
          currentGroup.artworkItems.push(buildArtworkTileForSession(session));
        }
        currentGroup.subtitle = `${currentGroup.albumNames.size || 1} album(ns) • ${currentGroup.sessions.length} faixa(s)`;
        currentGroup.badge = `${currentGroup.sessions.length}`;
        groups.set(groupId, currentGroup);
        return groups;
      },
      new Map<
        string,
        LibraryCollectionEntry & {
          albumNames: Set<string>;
        }
      >(),
    ).values(),
  )
    .filter((entry) =>
      librarySearchNeedle
        ? normalizeMusicLookupText(
            `${entry.title} ${entry.subtitle} ${entry.searchableText}`,
          ).includes(librarySearchNeedle)
        : true,
    )
    .map((entry) => ({
      ...entry,
      sessions: [...entry.sessions].sort((left, right) => {
        const leftDisplay = getSessionDisplay(left);
        const rightDisplay = getSessionDisplay(right);
        const leftAlbum = leftDisplay.album ?? "";
        const rightAlbum = rightDisplay.album ?? "";
        const albumComparison = leftAlbum.localeCompare(rightAlbum, "pt-BR");
        if (albumComparison !== 0) {
          return albumComparison;
        }
        return leftDisplay.title.localeCompare(rightDisplay.title, "pt-BR");
      }),
    }))
    .sort((left, right) =>
      librarySortMode === "recent"
        ? right.lastTouchedAt - left.lastTouchedAt || left.title.localeCompare(right.title, "pt-BR")
        : left.title.localeCompare(right.title, "pt-BR"),
    );
  const libraryPlaylistEntries = savedPlaylists
    .map((savedPlaylist) => {
      const savedPlaylistSessions = savedPlaylist.items
        .map(
          (playlistItem) =>
            catalogSessions.find((session) => session.slug === playlistItem.sessionSlug) ?? null,
        )
        .filter((session): session is CatalogSession => Boolean(session));
      return {
        id: savedPlaylist.id,
        title: savedPlaylist.name,
        subtitle: `Playlist • ${savedPlaylist.items.length} faixa(s)`,
        artworkItems: savedPlaylistSessions.slice(0, 4).map((session) => buildArtworkTileForSession(session)),
        searchableText: [
          savedPlaylist.name,
          ...savedPlaylistSessions.flatMap((session) => {
            const display = getSessionDisplay(session);
            return [display.title, display.artist, display.album ?? ""];
          }),
        ].join(" "),
        sessions: savedPlaylistSessions,
        lastTouchedAt: Date.parse(savedPlaylist.updatedAt) || 0,
        active: savedPlaylist.id === selectedSavedPlaylistId,
        badge: `${savedPlaylist.items.length}`,
      } satisfies LibraryCollectionEntry;
    })
    .filter((entry) =>
      librarySearchNeedle
        ? normalizeMusicLookupText(entry.searchableText).includes(librarySearchNeedle)
        : true,
    )
    .sort((left, right) =>
      librarySortMode === "recent"
        ? right.lastTouchedAt - left.lastTouchedAt || left.title.localeCompare(right.title, "pt-BR")
        : left.title.localeCompare(right.title, "pt-BR"),
    );
  const libraryArtistCount = Array.from(
    new Set(catalogSessions.map((session) => getSessionDisplay(session).artist)),
  ).length;
  const libraryAlbumCount = Array.from(
    new Set(
      catalogSessions.map((session) => {
        const display = getSessionDisplay(session);
        return `${display.artist}::${display.album ?? "Singles e avulsas"}`;
      }),
    ),
  ).length;
  const libraryVisibleResultCount =
    libraryViewMode === "songs"
      ? librarySongEntries.length
      : libraryViewMode === "albums"
        ? libraryAlbumEntries.length
        : libraryViewMode === "artists"
          ? libraryArtistEntries.length
          : libraryPlaylistEntries.length;
  const libraryCurrentViewLabel =
    libraryViewMode === "songs"
      ? PUBLIC_STUDIO_DEMO
        ? "published tracks"
        : "faixas publicadas"
      : libraryViewMode === "albums"
        ? PUBLIC_STUDIO_DEMO
          ? "albums found"
          : "albuns encontrados"
        : libraryViewMode === "artists"
          ? PUBLIC_STUDIO_DEMO
            ? "artists found"
            : "artistas encontrados"
          : PUBLIC_STUDIO_DEMO
            ? "personal playlists"
            : "playlists pessoais";
  const libraryCurrentViewTitle =
    libraryViewMode === "songs"
      ? PUBLIC_STUDIO_DEMO
        ? "Songs"
        : "Músicas"
      : libraryViewMode === "albums"
        ? PUBLIC_STUDIO_DEMO
          ? "Albums"
          : "Álbuns"
        : libraryViewMode === "artists"
          ? PUBLIC_STUDIO_DEMO
            ? "Artists"
            : "Artistas"
          : "Playlists";
  const drawerLibraryEntries =
    drawerLibraryTab === "playlists"
      ? drawerPlaylistEntries
      : drawerLibraryTab === "albums"
        ? drawerAlbumEntries
        : drawerArtistEntries;
  const drawerLibrarySummaryLabel =
    drawerLibraryTab === "playlists"
      ? "listas pessoais salvas"
      : drawerLibraryTab === "albums"
        ? "albuns da biblioteca publicada"
        : "artistas da biblioteca publicada";
  const drawerSortLabel = drawerSortMode === "recent" ? "Recentes" : "Nome";
  const drawerEmptyLabel = drawerSearchNeedle
    ? `Nenhum resultado para "${drawerSearchQuery.trim()}".`
    : drawerLibraryTab === "playlists"
      ? "Nenhuma lista pessoal salva ainda."
      : drawerLibraryTab === "albums"
        ? "Nenhum album publicado foi detectado."
        : "Nenhum artista publicado foi detectado.";
  const heroArtworkSourceSessions =
    screen === "playlist"
      ? (playlistContextSessions.length ? playlistContextSessions : catalogSessions)
      : screen === "library"
        ? catalogSessions
        : screen === "markers"
          ? (transportSession ? [transportSession] : [])
          : selectedCatalogSession
            ? [
                selectedCatalogSession,
                ...catalogSessions.filter(
                  (session) => session.slug !== selectedCatalogSession.slug,
                ),
              ]
            : catalogSessions;
  const heroArtworkTiles = heroArtworkSourceSessions.length
    ? heroArtworkSourceSessions.slice(0, 4).map((session) => {
        const display = getSessionDisplay(session);

        return {
          id: session.slug,
          title: display.title,
          subtitle: display.subtitle,
          artworkUrl: display.artworkUrl,
        } satisfies ArtworkTileData;
      })
    : [
        {
          id: "hero-fallback",
          title: "Estudio",
          subtitle: "Servidor",
        } satisfies ArtworkTileData,
      ];
  const heroBadgeLabels =
    screen === "playlist"
      ? (playlistContextSessions.length ? playlistContextSessions : catalogSessions)
          .slice(0, 3)
          .map((session) => getSessionDisplay(session).artist)
      : screen === "library"
        ? catalogSessions.slice(0, 3).map((session) => getSessionDisplay(session).artist)
        : screen === "markers"
          ? ["Metro", "AB", "Cue"]
          : (visibleStems.length ? visibleStems : stems).slice(0, 3).map((stem) => stem.roleLabel);
  const selectedStemSummaryLabel = allVisibleStemsSelected
    ? "todos os instrumentos"
    : noVisibleStemsSelected
      ? "nenhum instrumento"
      : `${activeStemCount} instrumentos ativos`;
  const repeatMode = resolveRepeatMode(trackRepeatEnabled, playlistRepeatEnabled);
  const repeatModeLabel = formatRepeatModeLabel(repeatMode);
  const repeatModeControlTitle = formatRepeatModeControlTitle(repeatMode);
  const repeatModeControlDisabled = !stems.length && !playlistItems.length;
  const playbackMixTagIds = getPlaybackMixTagIds(defaultStemRoles);
  const toggleTransportAuxPanel = (panel: "speed" | "volume") => {
    setTransportAuxPanel((current) => (current === panel ? null : panel));
  };
  const renderTransportAuxPanel = () => {
    if (transportAuxPanel === "speed") {
      return (
        <label className="studio-transport-aux-panel">
          <div className="studio-transport-aux-panel-head">
            <span>Velocidade</span>
            <strong>{formatPlaybackRate(playbackRate)}</strong>
          </div>
          <input
            className="studio-slider"
            type="range"
            min={MIN_PLAYBACK_RATE}
            max={MAX_PLAYBACK_RATE}
            step={0.01}
            value={playbackRate}
            onChange={(event) =>
              handlePlaybackRateChange(Number.parseFloat(event.target.value) || 1)
            }
            aria-label="Velocidade de reprodução"
          />
        </label>
      );
    }

    if (transportAuxPanel === "volume") {
      return (
        <label className="studio-transport-aux-panel studio-transport-aux-panel-volume">
          <div className="studio-transport-aux-panel-head">
            <span>Volume</span>
            <strong>{globalVolumePercentLabel}</strong>
          </div>
          <div className="studio-transport-aux-panel-volume-row">
            <VolumeIcon />
            <input
              className="studio-slider studio-global-volume-slider"
              type="range"
              min={0}
              max={MAX_GLOBAL_VOLUME}
              step={0.01}
              value={globalVolume}
              onChange={(event) =>
                handleGlobalVolumeChange(Number.parseFloat(event.target.value) || 0)
              }
              aria-label="Volume global"
            />
          </div>
        </label>
      );
    }

    return null;
  };
  const renderTransportPlaybackControls = () => {
    return (
      <>
        <button
          className="studio-control studio-transport-control"
          type="button"
          onClick={resetTransport}
          disabled={!stems.length}
          aria-label="Voltar ao início"
          title="Voltar ao início"
        >
          <TransportIcon name="start" />
        </button>
        <button
          className="studio-control studio-transport-control"
          type="button"
          onClick={() => handleJumpToNavigationPoint(-1)}
          disabled={!stems.length}
          aria-label="Ir para o ponto anterior"
          title="Ir para o ponto anterior"
        >
          <TransportIcon name="rewind" />
        </button>
        <button
          className="studio-control studio-transport-control studio-transport-control-primary"
          type="button"
          onClick={handleTogglePlayback}
          disabled={!stems.length}
          aria-label={playing ? "Pausar" : "Tocar"}
          title={playing ? "Pausar" : "Tocar"}
        >
          <TransportIcon name={playing ? "pause" : "play"} />
        </button>
        <button
          className="studio-control studio-transport-control"
          type="button"
          onClick={stopTransport}
          disabled={!stems.length}
          aria-label="Parar"
          title="Parar"
        >
          <TransportIcon name="stop" />
        </button>
        <button
          className="studio-control studio-transport-control"
          type="button"
          onClick={() => handleJumpToNavigationPoint(1)}
          disabled={!stems.length}
          aria-label="Ir para o próximo ponto"
          title="Ir para o próximo ponto"
        >
          <TransportIcon name="forward" />
        </button>
        <button
          className="studio-control studio-transport-control"
          type="button"
          onClick={handleJumpToEnd}
          disabled={!stems.length}
          aria-label="Ir para o fim"
          title="Ir para o fim"
        >
          <TransportIcon name="end" />
        </button>
        <button
          className={`studio-control studio-transport-control ${repeatMode !== "off" ? "studio-control-marker-active" : ""}`.trim()}
          type="button"
          onClick={handleCycleRepeatMode}
          disabled={repeatModeControlDisabled}
          aria-label={repeatModeLabel}
          title={repeatModeControlTitle}
        >
          <RepeatModeIcon mode={repeatMode} />
        </button>
      </>
    );
  };
  const studioAuthenticated = Boolean(
    studioAuthState?.authenticated && studioAuthState.user && authOwnerEmail,
  );
  const studioUser = studioAuthState?.user ?? null;
  const studioAuthFeedback = studioLoginError || studioAuthState?.error || null;
  const studioUserSummary = studioUser
    ? studioUser.role === "guest"
      ? "Biblioteca demo livre de copyright"
      : "Biblioteca privada do Estudio"
    : "Faça login para abrir sua biblioteca";
  const handleStudioLoginSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (PUBLIC_STUDIO_DEMO) {
      commitStudioAuthState(PUBLIC_STUDIO_DEMO_STATE);
      return;
    }
    if (studioLoginSubmitting) {
      return;
    }

    setStudioLoginSubmitting(true);
    setStudioLoginError(null);

    try {
      const response = await fetch(resolveStudioApiUrl("auth/login"), {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "content-type": "application/json",
        },
        body: JSON.stringify({
          email: studioLoginEmail.trim(),
          password: studioLoginPassword,
        }),
      });
      const payload = (await response.json().catch(() => null)) as
        | StudioAuthState
        | { error?: unknown }
        | null;

      if (!response.ok) {
        throw new Error(
          typeof payload === "object" && payload && typeof payload.error === "string"
            ? payload.error
            : `Não consegui entrar no Estudio (${response.status}).`,
        );
      }

      catalogAutoLoadRef.current = false;
      setStudioLoginPassword("");
      commitStudioAuthState(payload as StudioAuthState);
    } catch (error) {
      setStudioLoginError(decodeErrorMessage(error));
    } finally {
      setStudioLoginSubmitting(false);
    }
  };
  const handleStudioDemoLogin = async () => {
    if (PUBLIC_STUDIO_DEMO) {
      commitStudioAuthState(PUBLIC_STUDIO_DEMO_STATE);
      return;
    }
    if (studioLoginSubmitting) {
      return;
    }

    setStudioLoginSubmitting(true);
    setStudioLoginError(null);

    try {
      const response = await fetch(resolveStudioApiUrl("auth/login/demo"), {
        method: "POST",
        credentials: "same-origin",
      });
      const payload = (await response.json().catch(() => null)) as
        | StudioAuthState
        | { error?: unknown }
        | null;

      if (!response.ok) {
        throw new Error(
          typeof payload === "object" && payload && typeof payload.error === "string"
            ? payload.error
            : `Não consegui abrir o acesso demo (${response.status}).`,
        );
      }

      catalogAutoLoadRef.current = false;
      setStudioLoginPassword("");
      commitStudioAuthState(payload as StudioAuthState);
    } catch (error) {
      setStudioLoginError(decodeErrorMessage(error));
    } finally {
      setStudioLoginSubmitting(false);
    }
  };
  const handleStudioLogout = async () => {
    if (PUBLIC_STUDIO_DEMO) {
      window.location.reload();
      return;
    }
    if (studioLoginSubmitting) {
      return;
    }

    setStudioLoginSubmitting(true);
    try {
      await fetch(resolveStudioApiUrl("auth/logout"), {
        method: "POST",
        credentials: "same-origin",
      });
    } finally {
      window.location.reload();
    }
  };
  const heroEyebrow =
    screen === "playlist"
      ? PUBLIC_STUDIO_DEMO
        ? "Your library / playlists"
        : "Sua biblioteca / listas"
      : screen === "library"
        ? PUBLIC_STUDIO_DEMO
          ? "Published library"
          : "Biblioteca publicada"
        : screen === "markers"
          ? PUBLIC_STUDIO_DEMO
            ? "Extended playback"
            : "Playback estendido"
          : selectedCatalogLocation
            ? `/${selectedCatalogLocation.root}`
            : "/estudio";
  const heroTitle =
    screen === "playlist"
      ? selectedSavedPlaylist?.name ??
        (selectedCatalogSession ? getSessionDisplay(selectedCatalogSession).title : "Fila atual")
      : screen === "library"
        ? PUBLIC_STUDIO_DEMO
          ? "Published library"
          : "Biblioteca publicada"
        : screen === "markers"
          ? "Marcas e automações"
          : currentSessionDisplay.title;
  const heroByline =
    screen === "playlist"
      ? activePlaylistItem
        ? PUBLIC_STUDIO_DEMO
          ? `Playing ${activePlaylistDisplay.title}`
          : `Tocando ${activePlaylistDisplay.title}`
        : selectedSavedPlaylist
          ? PUBLIC_STUDIO_DEMO
            ? `${selectedSavedPlaylist.items.length} track(s) in this playlist`
            : `${selectedSavedPlaylist.items.length} música(s) nesta lista`
          : selectedCatalogSession
            ? getSessionDisplay(selectedCatalogSession).subtitle
            : PUBLIC_STUDIO_DEMO
              ? "Build a temporary queue or open a saved playlist"
              : "Organize a fila temporária ou abra uma lista salva"
      : screen === "library"
        ? PUBLIC_STUDIO_DEMO
          ? `${catalogSessionCount} track(s) available in the public catalog`
          : `${catalogSessionCount} música(s) publicadas no servidor`
        : screen === "markers"
          ? "Metrônomo, ABs, marcadores e regiões da sessão atual"
          : selectedCatalogSession
            ? currentSessionDisplay.subtitle
            : PUBLIC_STUDIO_DEMO
              ? "Open a published session to start exploring the player"
              : "Abra uma sessão publicada para iniciar o ensaio";
  const heroMetaBits =
    screen === "playlist"
      ? [
          selectedSavedPlaylist
            ? `${selectedSavedPlaylist.items.length} faixa(s)`
            : `${playlistItems.length} faixa(s) na fila`,
          formatDuration(playlistTotalDurationSeconds),
          repeatModeLabel,
        ]
      : screen === "library"
        ? [
            PUBLIC_STUDIO_DEMO ? `${catalogSessionCount} track(s)` : `${catalogSessionCount} faixa(s)`,
            PUBLIC_STUDIO_DEMO
              ? `updated ${catalogUpdatedLabel}`
              : `atualizado ${catalogUpdatedLabel}`,
          ]
        : screen === "markers"
          ? [
              `${loopPresets.length} AB(s)`,
              `${playbackCues.length} marcação(ões)`,
              transportViewportLabel,
            ]
        : [
          selectedCatalogLocation?.relativePath ?? "catalogo publicado",
          `${displayStemCount} stem(s)`,
          formatDuration(transportDuration || (selectedCatalogSession?.durationSeconds ?? 0)),
          currentSessionBpm ? `${currentSessionBpm} bpm` : "sem bpm",
        ].filter(Boolean);
  const transportArtworkTiles = [
    {
      id: transportSession?.slug ?? "transport-fallback",
      title: transportSessionDisplay.title,
      subtitle: transportSessionDisplay.subtitle,
      artworkUrl: transportSessionDisplay.artworkUrl,
    } satisfies ArtworkTileData,
  ];
  if (!studioAuthState || authOwnerEmail === undefined) {
    return (
      <div className="studio-auth-page">
        <div className="studio-auth-card">
          <span className="studio-auth-kicker">/estudio</span>
          <h1>Preparando o Estudio</h1>
          <p className="studio-auth-copy">
            Carregando a sessão local do app e verificando a biblioteca publicada.
          </p>
        </div>
      </div>
    );
  }

  if (!studioAuthenticated) {
    return (
      <div className="studio-auth-page">
        <div className="studio-auth-card">
          <div className="studio-auth-hero">
            <span className="studio-auth-kicker">Rauhanara / Estudio</span>
            <h1>Login próprio do app</h1>
            <p className="studio-auth-copy">
              Entre com a conta privada do Estudio ou abra o acesso demo com músicas livres de copyright.
            </p>
          </div>

          <div className="studio-auth-demo-panel">
            <div>
              <strong>Acesso demo guest</strong>
              <p>{studioUserSummary}</p>
            </div>
            <button
              className="studio-auth-demo-button"
              type="button"
              onClick={handleStudioDemoLogin}
              disabled={studioLoginSubmitting}
            >
              {studioLoginSubmitting ? "Abrindo..." : "Entrar no demo"}
            </button>
          </div>

          <form className="studio-auth-form" onSubmit={handleStudioLoginSubmit}>
            <label className="studio-auth-field">
              <span>E-mail</span>
              <input
                className="studio-playback-cue-input"
                type="email"
                value={studioLoginEmail}
                onChange={(event) => setStudioLoginEmail(event.target.value)}
                placeholder={studioAuthState.loginHintEmail ?? "usuario@dominio.com"}
                autoComplete="username"
                spellCheck={false}
              />
            </label>

            <label className="studio-auth-field">
              <span>Senha</span>
              <input
                className="studio-playback-cue-input"
                type="password"
                value={studioLoginPassword}
                onChange={(event) => setStudioLoginPassword(event.target.value)}
                placeholder="Sua senha privada"
                autoComplete="current-password"
              />
            </label>

            <div className="studio-auth-actions">
              <button
                className="studio-auth-submit"
                type="submit"
                disabled={!studioLoginPassword.trim() || studioLoginSubmitting}
              >
                {studioLoginSubmitting ? "Entrando..." : "Entrar"}
              </button>
            </div>
          </form>

          {studioAuthFeedback ? (
            <div className="studio-auth-feedback" role="alert">
              {studioAuthFeedback}
            </div>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <div
      className={`studio-page ${transportCollapsed ? "studio-page-transport-collapsed" : ""}`.trim()}
    >
      <div className="studio-shell">
        <header className="studio-header">
          <button
            className="studio-menu-button"
            type="button"
            onClick={handleMenuToggle}
            aria-label={menuOpen ? "Fechar menu lateral" : "Abrir menu lateral"}
            aria-expanded={menuOpen}
            title={menuOpen ? "Fechar menu lateral" : "Abrir menu lateral"}
          >
            <span className="studio-menu-button-glyph" aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
          </button>

          <div className="studio-title-block">
            <span className="studio-header-kicker">
              {studioUser?.role === "guest"
                ? PUBLIC_STUDIO_DEMO
                  ? "Public demo / estudio"
                  : "Acesso demo /estudio"
                : PUBLIC_STUDIO_DEMO
                  ? "Private session / estudio"
                  : "Sessão privada /estudio"}
            </span>
            <div className="studio-title-frame">
              <h1>{currentSessionTitle}</h1>
            </div>
            <p className="studio-muted">{currentSessionPath}</p>
          </div>

          <button
            className="studio-header-library-button"
            type="button"
            onClick={() => setMenuOpen(true)}
          >
            {studioUser?.displayName ?? `${savedPlaylists.length} lista(s)`}
          </button>
        </header>

        {menuOpen ? (
          <>
            <button
              className="studio-drawer-backdrop"
              type="button"
              aria-label="Fechar menu"
              onClick={() => setMenuOpen(false)}
            />

            <aside className="studio-drawer studio-drawer-open">
              <div className="studio-drawer-head studio-drawer-library-head">
                <div className="studio-drawer-library-identity">
                  <ArtworkAvatar label="Nara" seed="nara-library-profile" />
                  <div className="studio-drawer-library-copy">
                    <div className="studio-drawer-title">Sua biblioteca</div>
                    <div className="studio-drawer-subtitle">
                      {(studioUser?.displayName ?? "Estudio") + " • " + drawerLibrarySummaryLabel}
                    </div>
                  </div>
                </div>

                <div className="studio-drawer-toolbar">
                  <button
                    className={`studio-drawer-icon-button ${drawerSearchOpen ? "studio-drawer-icon-button-active" : ""}`.trim()}
                    type="button"
                    onClick={() => {
                      setDrawerSearchOpen((currentValue) => !currentValue);
                      if (drawerSearchOpen) {
                        setDrawerSearchQuery("");
                      }
                    }}
                    aria-label={drawerSearchOpen ? "Fechar busca" : "Buscar na biblioteca"}
                    title={drawerSearchOpen ? "Fechar busca" : "Buscar na biblioteca"}
                  >
                    <SearchIcon />
                  </button>
                  <button
                    className="studio-drawer-icon-button"
                    type="button"
                    onClick={() => {
                      handleCreateNewPlaylistQueue();
                      setScreen("playlist");
                      setMenuOpen(false);
                    }}
                    aria-label="Criar nova lista"
                    title="Criar nova lista"
                  >
                    <PlusIcon />
                  </button>
                  <button
                    className="studio-drawer-exit-button"
                    type="button"
                    onClick={handleStudioLogout}
                    aria-label="Sair do Estudio"
                    title="Sair do Estudio"
                  >
                    Sair
                  </button>
                  <button
                    className="studio-drawer-close"
                    type="button"
                    onClick={() => setMenuOpen(false)}
                    aria-label="Fechar menu lateral"
                  >
                    ×
                  </button>
                </div>
              </div>

              <div className="studio-drawer-chip-row" role="tablist" aria-label="Categorias da biblioteca">
                <button
                  className={`studio-drawer-chip ${drawerLibraryTab === "playlists" ? "studio-drawer-chip-active" : ""}`.trim()}
                  type="button"
                  role="tab"
                  aria-selected={drawerLibraryTab === "playlists"}
                  onClick={() => setDrawerLibraryTab("playlists")}
                >
                  Playlists
                </button>
                <button
                  className={`studio-drawer-chip ${drawerLibraryTab === "albums" ? "studio-drawer-chip-active" : ""}`.trim()}
                  type="button"
                  role="tab"
                  aria-selected={drawerLibraryTab === "albums"}
                  onClick={() => setDrawerLibraryTab("albums")}
                >
                  Álbuns
                </button>
                <button
                  className={`studio-drawer-chip ${drawerLibraryTab === "artists" ? "studio-drawer-chip-active" : ""}`.trim()}
                  type="button"
                  role="tab"
                  aria-selected={drawerLibraryTab === "artists"}
                  onClick={() => setDrawerLibraryTab("artists")}
                >
                  Artistas
                </button>
              </div>

              {drawerSearchOpen ? (
                <label className="studio-drawer-search-field">
                  <span>Buscar</span>
                  <input
                    className="studio-playback-cue-input"
                    type="text"
                    value={drawerSearchQuery}
                    onChange={(event) => setDrawerSearchQuery(event.target.value)}
                    placeholder={`Buscar em ${drawerLibraryTab === "playlists" ? "playlists" : drawerLibraryTab === "albums" ? "álbuns" : "artistas"}`}
                    maxLength={80}
                  />
                </label>
              ) : null}

              <div className="studio-drawer-sort-row">
                <button
                  className="studio-drawer-sort-button"
                  type="button"
                  onClick={() =>
                    setDrawerSortMode((currentValue) =>
                      currentValue === "recent" ? "name" : "recent",
                    )
                  }
                >
                  <SortIcon />
                  <span>{drawerSortLabel}</span>
                </button>
                <button
                  className={`studio-drawer-view-button ${drawerCompactView ? "studio-drawer-icon-button-active" : ""}`.trim()}
                  type="button"
                  onClick={() => setDrawerCompactView((currentValue) => !currentValue)}
                  aria-label={drawerCompactView ? "Mostrar lista confortável" : "Mostrar lista compacta"}
                  title={drawerCompactView ? "Mostrar lista confortável" : "Mostrar lista compacta"}
                >
                  <GridIcon />
                </button>
              </div>

              <div
                className={`studio-drawer-section studio-drawer-library ${drawerCompactView ? "studio-drawer-library-compact" : ""}`.trim()}
              >
                <div className="studio-drawer-label">{drawerLibrarySummaryLabel}</div>

                {drawerLibraryTab !== "playlists" && catalogLoading ? (
                  <div className="studio-drawer-empty">Carregando biblioteca publicada</div>
                ) : drawerLibraryEntries.length ? (
                  <div className="studio-drawer-playlists">
                    {drawerLibraryEntries.map((entry) => (
                      <article
                        key={entry.id}
                        className={`studio-drawer-playlist-item ${entry.active ? "studio-drawer-playlist-item-active" : ""}`.trim()}
                      >
                        <button
                          className="studio-drawer-playlist-main"
                          type="button"
                          onClick={(event) => {
                            event.preventDefault();
                            event.stopPropagation();
                            entry.onSelect();
                          }}
                        >
                          <ArtworkCard size="playlist" items={entry.artworkItems} />
                          <div className="studio-drawer-playlist-copy">
                            <strong>{entry.title}</strong>
                            <span>{entry.subtitle}</span>
                          </div>
                        </button>

                        <div className="studio-drawer-row-actions">
                          <span className="studio-drawer-row-badge">{entry.badge}</span>
                          {"onDelete" in entry ? (
                            <button
                              className="studio-drawer-row-action"
                              type="button"
                              onClick={entry.onDelete}
                              aria-label={`Apagar ${entry.title}`}
                              title={`Apagar ${entry.title}`}
                            >
                              ×
                            </button>
                          ) : null}
                        </div>
                      </article>
                    ))}
                  </div>
                ) : (
                  <div className="studio-drawer-empty">{drawerEmptyLabel}</div>
                )}
              </div>

              <div className="studio-drawer-foot">
                <div>{drawerLibraryEntries.length} item(ns) nesta visão</div>
                <div>{catalogLoading ? "Lendo catálogo..." : `Atualizado em ${catalogUpdatedLabel}`}</div>
                <div className="studio-drawer-foot-note">
                  O rodapé alterna entre biblioteca, mix, fila e marcas.
                </div>
              </div>
            </aside>
          </>
        ) : null}

        <main
          className={`studio-arrangement ${transportCollapsed ? "studio-arrangement-transport-collapsed" : ""}`.trim()}
        >
          {loadError ? <div className="studio-inline-error">{loadError}</div> : null}
          {catalogError ? <div className="studio-inline-error">{catalogError}</div> : null}

          <section className="studio-hero">
            <div className="studio-hero-artwork-shell">
              <ArtworkCard size="hero" items={heroArtworkTiles} />
            </div>

            <div className="studio-hero-copy">
              <span className="studio-hero-eyebrow">{heroEyebrow}</span>
              <h2>{heroTitle}</h2>

              <div className="studio-hero-people">
                <div className="studio-hero-avatar-group">
                  {heroBadgeLabels.map((label, index) => (
                    <ArtworkAvatar
                      key={`${label}-${index}`}
                      label={label}
                      seed={`${heroTitle}-${label}-${index}`}
                    />
                  ))}
                </div>
                <strong>{heroByline}</strong>
              </div>

              <div className="studio-hero-meta">
                {heroMetaBits.map((item) => (
                  <span key={item}>{item}</span>
                ))}
              </div>
            </div>

            <div className="studio-hero-actions">
              {screen === "playlist" ? (
                <>
                  <div className="studio-hero-mix-tags" role="group" aria-label="Mix global da reprodução">
                    {PLAYBACK_MIX_TAGS.map((descriptor) => {
                      const selected = playbackMixTagIds.includes(descriptor.id);

                      return (
                        <button
                          key={`playback-mix-${descriptor.id}`}
                          className={`studio-playlist-stem-chip studio-hero-mix-chip ${selected ? "studio-playlist-stem-chip-active" : ""}`.trim()}
                          type="button"
                          aria-pressed={selected}
                          onClick={() => handleTogglePlaybackMixTag(descriptor.id)}
                          title={`Abrir as músicas com ${descriptor.label} ${selected ? "ativo" : "desligado"}`}
                        >
                          {descriptor.label}
                        </button>
                      );
                    })}
                  </div>
                  <button
                    className="studio-hero-play-button"
                    type="button"
                    onClick={() => {
                      if (selectedSavedPlaylist?.items.length) {
                        void handlePlaySelectedSavedPlaylistFromIndex(0);
                        return;
                      }

                      handlePlayPlaylistFromStart();
                    }}
                    disabled={(!playlistItems.length && !selectedSavedPlaylist?.items.length) || catalogLoading}
                    aria-label={selectedSavedPlaylist ? "Tocar lista aberta" : "Tocar fila"}
                    title={selectedSavedPlaylist ? "Tocar lista aberta" : "Tocar fila"}
                  >
                    <TransportIcon name="play" />
                  </button>
                </>
              ) : screen === "library" ? (
                <>
                  <button
                    className="studio-hero-play-button"
                    type="button"
                    onClick={() => {
                      if (selectedCatalogSession) {
                        void handlePlayCatalogSessionNow(selectedCatalogSession);
                      }
                    }}
                    disabled={!selectedCatalogSession}
                    aria-label="Tocar música aberta"
                    title="Tocar música aberta"
                  >
                    <TransportIcon name="play" />
                  </button>
                </>
              ) : screen === "markers" ? null : (
                <div className="studio-hero-actions-stack">
                  <div className="studio-hero-actions-row">
                    <button
                      className="studio-control"
                      type="button"
                      onClick={() => {
                        if (selectedCatalogSession) {
                          handleAddSessionToPlaylist(selectedCatalogSession.slug);
                        }
                      }}
                      disabled={!selectedCatalogSession}
                    >
                      Adicionar
                    </button>
                    <button
                      className={`studio-control ${savedLoopAutomationEnabled ? "studio-control-marker-active" : ""}`.trim()}
                      type="button"
                      onClick={handleToggleSavedLoopAutomationMode}
                      disabled={!loopPresets.length}
                    >
                      {savedLoopAutomationLabel}
                    </button>
                    <button
                      className="studio-hero-play-button"
                      type="button"
                      onClick={handleTogglePlayback}
                      disabled={!stems.length}
                      aria-label={playing ? "Pausar faixa" : "Tocar faixa"}
                      title={playing ? "Pausar faixa" : "Tocar faixa"}
                    >
                      <TransportIcon name={playing ? "pause" : "play"} />
                    </button>
                  </div>

                  <div className="studio-hero-mix-tags" role="group" aria-label="Instrumentos padrão do mix">
                    {PLAYBACK_MIX_TAGS.map((descriptor) => {
                      const selected = playbackMixTagIds.includes(descriptor.id);

                      return (
                        <button
                          key={`mix-default-${descriptor.id}`}
                          className={`studio-playlist-stem-chip studio-hero-mix-chip ${selected ? "studio-playlist-stem-chip-active" : ""}`.trim()}
                          type="button"
                          aria-pressed={selected}
                          onClick={() => handleTogglePlaybackMixTag(descriptor.id)}
                          title={`Abrir as próximas músicas com ${descriptor.label} ${selected ? "ativo" : "desligado"}`}
                        >
                          {descriptor.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

          </section>

          {screen === "playlist"
            ? renderPlaylistScreen()
            : screen === "library"
              ? renderLibraryScreen()
              : screen === "markers"
                ? renderMarkersScreen()
                : renderStudioScreen()}
        </main>

        <footer
          className={`studio-transport ${transportCollapsed ? "studio-transport-collapsed" : ""}`.trim()}
        >
          <button
            className="studio-transport-collapse-toggle"
            type="button"
            aria-expanded={!transportCollapsed}
            aria-label={transportCollapsed ? "Expandir playback" : "Recolher playback"}
            title={transportCollapsed ? "Expandir playback" : "Recolher playback"}
            onClick={() => {
              setTransportCollapsed((current) => !current);
              setTransportAuxPanel(null);
            }}
          >
            <ChevronIcon direction={transportCollapsed ? "up" : "down"} />
          </button>

          <div
            className={`studio-transport-body ${transportCollapsed ? "studio-transport-body-collapsed" : ""}`.trim()}
          >
            <div className="studio-transport-now-playing">
              <ArtworkCard size="mini" items={transportArtworkTiles} />
              <div className="studio-transport-now-playing-copy">
                <strong>{transportSessionDisplay.title}</strong>
                <span>
                  {transportSessionDisplay.artist} · {loopTransportStatusLabel}
                </span>
              </div>
            </div>

            <button
              ref={transportWaveformButtonRef}
              className="studio-waveform-button studio-transport-waveform-button"
              type="button"
              onClick={handleSeekFromWaveform}
              onPointerDown={handleTransportSelectionPointerDown}
              disabled={!stems.length}
              aria-label="Mover cursor de reprodução"
              title="Clique para mudar a posição da música"
            >
              <div className="studio-transport-waveform-stack">
                <div className="studio-waveform-frame studio-transport-waveform-frame">
                  <div className="studio-timeline-ruler studio-transport-ruler" aria-hidden="true">
                    {transportVisibleMarkers.map((marker) => (
                      <div
                        key={`transport-ruler-${marker.id}`}
                        className={`studio-timeline-tick studio-timeline-tick-${marker.kind}`.trim()}
                        style={{ left: `${marker.leftPercent}%` }}
                      >
                        {marker.label ? <span>{marker.label}</span> : null}
                      </div>
                    ))}
                  </div>
                  <div className="studio-waveform-grid">
                    {transportVisibleMarkers.map((marker) => (
                      <div
                        key={`transport-${marker.id}`}
                        className={`studio-waveform-grid-line studio-waveform-grid-line-${marker.kind}`.trim()}
                        style={{ left: `${marker.leftPercent}%` }}
                      />
                    ))}
                  </div>

                  {transportWaveform?.envelopePath ? (
                    <svg
                      className="studio-waveform-svg studio-transport-waveform-svg"
                      viewBox={`${transportWaveformViewBoxX} 0 ${transportWaveformViewBoxWidth} ${WAVEFORM_HEIGHT}`}
                      preserveAspectRatio="none"
                      aria-label="Forma de onda do mix atual"
                    >
                      <path className="studio-waveform-fill studio-waveform-fill-active" d={transportWaveform.envelopePath} />
                      {transportWaveform.tracePath ? (
                        <path className="studio-waveform-trace studio-waveform-trace-active" d={transportWaveform.tracePath} />
                      ) : null}
                      <line
                        className="studio-waveform-line"
                        x1="0"
                        y1={String(WAVEFORM_HEIGHT / 2)}
                        x2={String(WAVEFORM_WIDTH)}
                        y2={String(WAVEFORM_HEIGHT / 2)}
                      />
                    </svg>
                  ) : (
                    <div className="studio-waveform-placeholder" />
                  )}

                  {selectedTransportRangeStyle ? (
                    <div
                      className="studio-transport-selection-region"
                      style={selectedTransportRangeStyle}
                    />
                  ) : null}

                  {renderLoadedLoopPresetRegions(
                    "transport",
                    transportViewportStartSeconds,
                    transportViewportEndSeconds,
                    transportViewportDuration,
                  )}

                  {playbackCues.map((playbackCue) => {
                    if (playbackCue.kind === "region" && playbackCue.endSeconds !== null) {
                      const playbackCueRegionStyle = buildViewportRegionStyle(
                        playbackCue.startSeconds,
                        playbackCue.endSeconds,
                        transportViewportStartSeconds,
                        transportViewportEndSeconds,
                        transportViewportDuration,
                      );
                      if (!playbackCueRegionStyle) {
                        return null;
                      }
                      return (
                        <div
                          key={playbackCue.id}
                          className={`studio-playback-cue-region studio-transport-cue-region ${playbackCue.id === selectedPlaybackCueId ? "studio-playback-cue-region-selected" : ""}`.trim()}
                          style={playbackCueRegionStyle}
                          onClick={stopLoopOverlayEvent}
                        >
                          {renderPlaybackCueOverlayLabel(playbackCue)}
                          <div
                            className="studio-playback-cue-handle studio-playback-cue-handle-start"
                            onPointerDown={(event) => handlePlaybackCueDragPointerDown(playbackCue.id, "start", event)}
                          />
                          <div
                            className="studio-playback-cue-handle studio-playback-cue-handle-end"
                            onPointerDown={(event) => handlePlaybackCueDragPointerDown(playbackCue.id, "end", event)}
                          />
                        </div>
                      );
                    }

                    if (
                      playbackCue.startSeconds < transportViewportStartSeconds - NAVIGATION_POINT_EPSILON_SECONDS ||
                      playbackCue.startSeconds > transportViewportEndSeconds + NAVIGATION_POINT_EPSILON_SECONDS
                    ) {
                      return null;
                    }

                    return (
                      <div
                        key={playbackCue.id}
                        className={`studio-playback-cue-marker studio-transport-cue-marker ${playbackCue.id === selectedPlaybackCueId ? "studio-playback-cue-marker-selected" : ""}`.trim()}
                        style={{
                          left: `${percentageFromViewportTime(
                            playbackCue.startSeconds,
                            transportViewportStartSeconds,
                            transportViewportDuration,
                          )}%`,
                        }}
                        onPointerDown={(event) => handlePlaybackCueDragPointerDown(playbackCue.id, "marker", event)}
                        onClick={stopLoopOverlayEvent}
                      >
                        {renderPlaybackCueOverlayLabel(playbackCue)}
                      </div>
                    );
                  })}

                  {loopIsActive &&
                  loopStartSeconds !== null &&
                  loopEndSeconds !== null &&
                  buildViewportRegionStyle(
                    loopStartSeconds,
                    loopEndSeconds,
                    transportViewportStartSeconds,
                    transportViewportEndSeconds,
                    transportViewportDuration,
                  ) ? (
                    <div
                      className="studio-timeline-loop-region studio-transport-loop-region studio-transport-loop-region-interactive"
                      style={buildViewportRegionStyle(
                        loopStartSeconds,
                        loopEndSeconds,
                        transportViewportStartSeconds,
                        transportViewportEndSeconds,
                        transportViewportDuration,
                      ) ?? undefined}
                      onPointerDown={(event) => handleLoopDragPointerDown("range", event)}
                      onClick={stopLoopOverlayEvent}
                    />
                  ) : null}
                  {loopStartSeconds !== null &&
                  loopStartSeconds >= transportViewportStartSeconds - NAVIGATION_POINT_EPSILON_SECONDS &&
                  loopStartSeconds <= transportViewportEndSeconds + NAVIGATION_POINT_EPSILON_SECONDS ? (
                    <div
                      className="studio-timeline-marker studio-timeline-marker-a studio-transport-marker studio-transport-marker-interactive"
                      style={{
                        left: `${percentageFromViewportTime(
                          loopStartSeconds,
                          transportViewportStartSeconds,
                          transportViewportDuration,
                        )}%`,
                      }}
                      onPointerDown={(event) => handleLoopDragPointerDown("start", event)}
                      onClick={stopLoopOverlayEvent}
                    >
                      <span>A</span>
                    </div>
                  ) : null}
                  {loopEndSeconds !== null &&
                  loopEndSeconds >= transportViewportStartSeconds - NAVIGATION_POINT_EPSILON_SECONDS &&
                  loopEndSeconds <= transportViewportEndSeconds + NAVIGATION_POINT_EPSILON_SECONDS ? (
                    <div
                      className="studio-timeline-marker studio-timeline-marker-b studio-transport-marker studio-transport-marker-interactive"
                      style={{
                        left: `${percentageFromViewportTime(
                          loopEndSeconds,
                          transportViewportStartSeconds,
                          transportViewportDuration,
                        )}%`,
                      }}
                      onPointerDown={(event) => handleLoopDragPointerDown("end", event)}
                      onClick={stopLoopOverlayEvent}
                    >
                      <span>B</span>
                    </div>
                  ) : null}
                  <div className="studio-playhead studio-transport-playhead" style={{ left: `${transportProgress}%` }} />

                  <div className="studio-transport-waveform-overlay">
                    <span>{currentPrimaryStemLabel}</span>
                    <strong>
                      {formatDuration(currentTime)} / {formatDuration(transportDuration)}
                    </strong>
                  </div>
                </div>

                <div className="studio-transport-metronome-ruler" aria-hidden="true">
                  {transportVisibleMetronomeMarkers.map((marker) => (
                    <div
                      key={`transport-magnet-${marker.id}`}
                      className={`studio-transport-metronome-tick studio-transport-metronome-tick-${marker.kind}`.trim()}
                      style={{ left: `${marker.leftPercent}%` }}
                    />
                  ))}
                </div>
              </div>
            </button>

            <div className="studio-transport-zoom-panel studio-transport-zoom-panel-minimal">
              <button
                className="studio-control studio-transport-zoom-button"
                type="button"
                onClick={() => handleTransportViewportZoom("out")}
                disabled={!canZoomOut}
                aria-label="Zoom out da forma de onda"
                title="Mostrar um trecho maior"
              >
                -
              </button>
              <strong>{transportViewportLabel}</strong>
              <button
                className="studio-control studio-transport-zoom-button"
                type="button"
                onClick={() => handleTransportViewportZoom("in")}
                disabled={!canZoomIn}
                aria-label="Zoom in da forma de onda"
                title="Mostrar um trecho menor"
              >
                +
              </button>
            </div>

            <div className="studio-transport-controls-row" aria-label="Controles de playback">
              {renderTransportPlaybackControls()}
              <button
                className={`studio-control studio-transport-aux-button ${transportAuxPanel === "speed" ? "studio-control-marker-active" : ""}`.trim()}
                type="button"
                onClick={() => toggleTransportAuxPanel("speed")}
                aria-label={`Velocidade ${formatPlaybackRate(playbackRate)}`}
                aria-pressed={transportAuxPanel === "speed"}
                title={`Velocidade ${formatPlaybackRate(playbackRate)}`}
              >
                <SpeedIcon />
              </button>
              <button
                className={`studio-control studio-transport-aux-button ${transportAuxPanel === "volume" ? "studio-control-marker-active" : ""}`.trim()}
                type="button"
                onClick={() => toggleTransportAuxPanel("volume")}
                aria-label={`Volume ${globalVolumePercentLabel}`}
                aria-pressed={transportAuxPanel === "volume"}
                title={`Volume ${globalVolumePercentLabel}`}
              >
                <VolumeIcon />
              </button>
              {hasMetronomeStem ? (
                <button
                  className={`studio-control studio-transport-aux-button studio-transport-aux-button-emphasis ${metronomeEnabled ? "studio-metronome-toggle-active" : ""}`.trim()}
                  type="button"
                  onClick={handleToggleMetronome}
                  aria-label={metronomeEnabled ? "Desligar metrônomo" : "Ligar metrônomo"}
                  aria-pressed={metronomeEnabled}
                  title={metronomeEnabled ? "Desligar metrônomo" : "Ligar metrônomo"}
                >
                  <MetronomeIcon />
                </button>
              ) : null}
              {hasMetronomeStem ? (
                <button
                  className={`studio-control studio-transport-aux-button studio-count-in-toggle ${countInEnabled ? "studio-control-marker-active" : ""}`.trim()}
                  type="button"
                  onClick={handleToggleCountIn}
                  disabled={!countInAvailable}
                  aria-label={countInEnabled ? "Desligar contagem de 4" : "Ligar contagem de 4"}
                  aria-pressed={countInEnabled}
                  title={countInControlTitle}
                >
                  <span className="studio-count-in-label">4</span>
                </button>
              ) : null}
              <button
                className={`studio-control studio-transport-aux-button studio-transport-aux-button-emphasis ${magnetEnabled ? "studio-control-marker-active" : ""}`.trim()}
                type="button"
                onClick={handleToggleMagnet}
                aria-label={magnetEnabled ? "Desligar magnet do metrônomo" : "Ligar magnet do metrônomo"}
                aria-pressed={magnetEnabled}
                title={magnetControlTitle}
              >
                <MagnetIcon />
              </button>
              {renderTransportAuxPanel()}
            </div>
          </div>
        </footer>

        <nav className="studio-bottom-nav" aria-label="Navegação principal">
          <button
            className={`studio-bottom-nav-item ${screen === "library" ? "studio-bottom-nav-item-active" : ""}`.trim()}
            type="button"
            onClick={() => setScreen("library")}
          >
            <LibraryIcon />
            <span>Biblioteca</span>
          </button>
          <button
            className={`studio-bottom-nav-item ${screen === "studio" ? "studio-bottom-nav-item-active" : ""}`.trim()}
            type="button"
            onClick={() => setScreen("studio")}
          >
            <MixIcon />
            <span>Mix</span>
          </button>
          <button
            className={`studio-bottom-nav-item ${screen === "playlist" ? "studio-bottom-nav-item-active" : ""}`.trim()}
            type="button"
            onClick={() => setScreen("playlist")}
          >
            <QueueIcon />
            <span>Fila</span>
          </button>
          <button
            className={`studio-bottom-nav-item ${screen === "markers" ? "studio-bottom-nav-item-active" : ""}`.trim()}
            type="button"
            onClick={() => setScreen("markers")}
          >
            <MarkersIcon />
            <span>Marcas</span>
          </button>
        </nav>
      </div>
    </div>
  );
}

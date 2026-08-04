import fsp from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, "..");
const libraryRoot = path.join(projectRoot, "public", "library");
const catalogOutputPath = path.join(libraryRoot, "catalog.json");

function log(message) {
  console.log(`[library-catalog] ${message}`);
}

async function walkForManifestFiles(rootDirectory) {
  const entries = await fsp.readdir(rootDirectory, { withFileTypes: true });
  const manifestPaths = [];

  for (const entry of entries) {
    const entryPath = path.join(rootDirectory, entry.name);
    if (entry.isDirectory()) {
      manifestPaths.push(...(await walkForManifestFiles(entryPath)));
      continue;
    }

    if (
      entry.isFile() &&
      entry.name === "manifest.json" &&
      path.resolve(entryPath) !== path.resolve(catalogOutputPath)
    ) {
      manifestPaths.push(entryPath);
    }
  }

  return manifestPaths;
}

function buildSessionKey(session, manifestRelativePath) {
  const sourcePath =
    session.files?.original ??
    Object.values(session.files?.stems ?? {}).find((value) => Boolean(value)) ??
    session.trackId ??
    session.slug ??
    manifestRelativePath;
  return `${sourcePath}::${session.slug ?? ""}`;
}

function compareSessions(left, right) {
  const leftWatchedAt = typeof left.watchedAt === "string" ? left.watchedAt : "";
  const rightWatchedAt = typeof right.watchedAt === "string" ? right.watchedAt : "";

  if (leftWatchedAt !== rightWatchedAt) {
    return rightWatchedAt.localeCompare(leftWatchedAt, "pt-BR");
  }

  const leftTitle = String(left.watchTitle ?? left.trackTitle ?? left.slug ?? "");
  const rightTitle = String(right.watchTitle ?? right.trackTitle ?? right.slug ?? "");
  return leftTitle.localeCompare(rightTitle, "pt-BR");
}

async function main() {
  const manifestPaths = await walkForManifestFiles(libraryRoot).catch((error) => {
    if (error?.code === "ENOENT") {
      return [];
    }
    throw error;
  });

  if (!manifestPaths.length) {
    log("Nenhum manifesto encontrado em public/library.");
    return;
  }

  const sessionMap = new Map();
  const sources = [];
  let maxWindowHours = 0;

  for (const manifestPath of manifestPaths.sort((left, right) => left.localeCompare(right, "pt-BR"))) {
    const manifestRelativePath = path.relative(projectRoot, manifestPath).replaceAll(path.sep, "/");
    const raw = await fsp.readFile(manifestPath, "utf8");
    const manifest = JSON.parse(raw);
    const sessions = Array.isArray(manifest.sessions) ? manifest.sessions : [];
    const libraryRelativePath = path.relative(libraryRoot, manifestPath).replaceAll(path.sep, "/");
    const rootName = libraryRelativePath.split("/").filter(Boolean)[0] ?? "library";

    sources.push({
      root: rootName,
      manifestPath: manifestRelativePath,
      sessionCount: sessions.length,
    });

    if (Number.isFinite(manifest.windowHours)) {
      maxWindowHours = Math.max(maxWindowHours, Number(manifest.windowHours));
    }

    for (const session of sessions) {
      if (!session || typeof session !== "object" || !session.files) {
        continue;
      }

      const sessionKey = buildSessionKey(session, manifestRelativePath);
      if (!sessionMap.has(sessionKey)) {
        sessionMap.set(sessionKey, session);
      }
    }
  }

  const catalog = {
    generatedAt: new Date().toISOString(),
    windowHours: maxWindowHours,
    sources,
    sessions: [...sessionMap.values()].sort(compareSessions),
  };

  await fsp.mkdir(libraryRoot, { recursive: true });
  await fsp.writeFile(catalogOutputPath, `${JSON.stringify(catalog, null, 2)}\n`, "utf8");
  log(`Catalogo consolidado salvo em ${path.relative(projectRoot, catalogOutputPath)}.`);
}

await main();

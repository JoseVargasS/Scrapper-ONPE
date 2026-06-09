import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const app = express();
const PORT = process.env.PORT || 3000;

const ONPE_ORIGIN = "https://resultadosegundavuelta.onpe.gob.pe";
const API_BASE = `${ONPE_ORIGIN}/presentacion-backend`;
const ELECTION_ID = 10;
const CACHE_TTL_MS = Number(process.env.CACHE_TTL_MS || 15000);
const extraCorsOrigins = (process.env.CORS_ORIGINS || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const browserHeaders = {
  Accept: "application/json, text/plain, */*",
  "Accept-Language": "es-419,es;q=0.9",
  Referer: `${ONPE_ORIGIN}/main/resumen`,
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/149.0.7827.54 Safari/537.36",
  "sec-ch-ua": '"Google Chrome";v="149", "Chromium";v="149", "Not)A;Brand";v="24"',
  "sec-ch-ua-mobile": "?0",
  "sec-ch-ua-platform": '"Windows"',
  "sec-fetch-dest": "empty",
  "sec-fetch-mode": "cors",
  "sec-fetch-site": "same-origin"
};

const parties = {
  "8": {
    key: "keiko",
    shortName: "Keiko",
    party: "Fuerza Popular",
    color: "#f97316"
  },
  "10": {
    key: "jp",
    shortName: "JP",
    party: "Juntos por el Peru",
    color: "#22c55e"
  }
};

const regionPositions = {
  "010000": [4, 2],
  "020000": [3, 4],
  "030000": [4, 7],
  "040000": [3, 8],
  "050000": [4, 6],
  "060000": [3, 3],
  "070000": [5, 7],
  "080000": [4, 5],
  "090000": [5, 4],
  "100000": [3, 6],
  "110000": [4, 4],
  "120000": [3, 2],
  "130000": [2, 3],
  "140000": [2, 5],
  "150000": [6, 3],
  "160000": [6, 7],
  "170000": [4, 8],
  "180000": [5, 5],
  "190000": [2, 2],
  "200000": [5, 8],
  "210000": [4, 3],
  "220000": [4, 9],
  "230000": [2, 1],
  "240000": [2, 6],
  "250000": [6, 5]
};

let cache = {
  timestamp: 0,
  data: null
};

app.use((req, res, next) => {
  const origin = req.headers.origin;
  const isAllowedDevOrigin = origin && isAllowedOrigin(origin);

  if (isAllowedDevOrigin) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
  } else if (!origin) {
    res.setHeader("Access-Control-Allow-Origin", "*");
  }
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") {
    res.sendStatus(204);
    return;
  }
  next();
});

function isAllowedOrigin(origin) {
  if (extraCorsOrigins.includes(origin)) return true;

  try {
    const url = new URL(origin);
    const host = url.hostname;
    const isHttp = url.protocol === "http:" || url.protocol === "https:";

    if (!isHttp) return false;

    return (
      host === "localhost" ||
      host === "127.0.0.1" ||
      host.endsWith(".devtunnels.ms") ||
      host.endsWith(".ngrok-free.app") ||
      host.endsWith(".ngrok.app") ||
      host.endsWith(".trycloudflare.com")
    );
  } catch {
    return false;
  }
}

function buildUrl(endpoint, params = {}) {
  const url = new URL(`${API_BASE}/${endpoint}`);
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      url.searchParams.set(key, String(value));
    }
  });
  return url;
}

async function onpeGet(endpoint, params = {}) {
  const url = buildUrl(endpoint, params);
  const response = await fetch(url, { headers: browserHeaders });

  if (response.status === 204) {
    return null;
  }

  const contentType = response.headers.get("content-type") || "";
  const body = await response.text();

  if (!response.ok) {
    throw new Error(`ONPE ${response.status} for ${endpoint}`);
  }

  if (!contentType.includes("application/json")) {
    throw new Error(`ONPE returned ${contentType || "unknown"} for ${endpoint}`);
  }

  return JSON.parse(body);
}

function baseParams(extra = {}) {
  return {
    idEleccion: ELECTION_ID,
    tipoFiltro: "eleccion",
    ...extra
  };
}

function locationParams(extra = {}) {
  return {
    idEleccion: ELECTION_ID,
    tipoFiltro: "eleccion",
    ubigeoNivel1: "",
    ubigeoNivel2: "",
    ubigeoNivel3: "",
    ...extra
  };
}

function normalizeCandidate(row) {
  const code = String(row.codigoAgrupacionPolitica ?? "");
  const partyMeta = parties[code] || {
    key: code,
    shortName: row.nombreAgrupacionPolitica,
    party: row.nombreAgrupacionPolitica,
    color: "#64748b"
  };

  return {
    id: code,
    key: partyMeta.key,
    candidateName: decodeText(row.nombreCandidato || ""),
    partyName: decodeText(row.nombreAgrupacionPolitica || partyMeta.party),
    shortName: partyMeta.shortName,
    votes: Number(row.totalVotosValidos || 0),
    validPct: Number(row.porcentajeVotosValidos || 0),
    emittedPct: Number(row.porcentajeVotosEmitidos || 0),
    color: partyMeta.color,
    imageUrl: row.dniCandidato
      ? `${ONPE_ORIGIN}/assets/img-reales/candidatos/${row.dniCandidato}.png`
      : "",
    partyImageUrl: `${ONPE_ORIGIN}/assets/img-reales/partidos/${code.padStart(8, "0")}.png`
  };
}

function decodeText(value) {
  return value
    .replace(/PERÃ/g, "PERU")
    .replace(/Ã/g, "A")
    .replace(/Ã/g, "E")
    .replace(/Ã/g, "I")
    .replace(/Ã/g, "O")
    .replace(/Ã/g, "U")
    .replace(/Ã/g, "N");
}

function normalizeSpecialVotes(rows = []) {
  return rows
    .filter((row) => ["80", "81"].includes(String(row.codigoAgrupacionPolitica)))
    .map((row) => ({
      id: String(row.codigoAgrupacionPolitica),
      name: decodeText(row.nombreAgrupacionPolitica),
      votes: Number(row.totalVotosValidos || 0),
      emittedPct: Number(row.porcentajeVotosEmitidos || 0)
    }));
}

function buildContest(rows = []) {
  const candidates = rows
    .filter((row) => !["80", "81"].includes(String(row.codigoAgrupacionPolitica)))
    .map(normalizeCandidate)
    .sort((a, b) => b.votes - a.votes);

  const leader = candidates[0] || null;
  const second = candidates[1] || null;

  return {
    candidates,
    leader,
    marginVotes: leader && second ? leader.votes - second.votes : 0,
    marginPct: leader && second ? leader.validPct - second.validPct : 0,
    specialVotes: normalizeSpecialVotes(rows)
  };
}

function normalizeTotals(raw) {
  if (!raw) return null;
  return {
    countedPct: Number(raw.actasContabilizadas || 0),
    countedActs: Number(raw.contabilizadas || 0),
    totalActs: Number(raw.totalActas || 0),
    sentJeePct: Number(raw.actasEnviadasJee || 0),
    sentJeeActs: Number(raw.enviadasJee || 0),
    pendingPct: Number(raw.actasPendientesJee || 0),
    pendingActs: Number(raw.pendientesJee || 0),
    participationPct: Number(raw.participacionCiudadana || 0),
    emittedVotes: Number(raw.totalVotosEmitidos || 0),
    validVotes: Number(raw.totalVotosValidos || 0),
    updatedAt: raw.fechaActualizacion ? new Date(Number(raw.fechaActualizacion)).toISOString() : null
  };
}

async function fetchRegion(department) {
  const response = await onpeGet("eleccion-presidencial/participantes-ubicacion-geografica-nombre", {
    ...locationParams({
      tipoFiltro: "ubigeo_nivel_01",
      idAmbitoGeografico: 1,
      ubigeoNivel1: department.ubigeo
    })
  });

  const contest = buildContest(response?.data || []);
  const [col, row] = regionPositions[department.ubigeo] || [1, 1];

  return {
    ubigeo: department.ubigeo,
    name: decodeText(department.nombre),
    col,
    row,
    ...contest
  };
}

async function fetchResults() {
  const [
    totalsResponse,
    participantResponse,
    fullContestResponse,
    departmentsResponse,
    mapResponse,
    nationalTotalsResponse,
    foreignTotalsResponse,
    foreignContestResponse
  ] = await Promise.all([
    onpeGet("resumen-general/totales", baseParams()),
    onpeGet("resumen-general/participantes", baseParams()),
    onpeGet("eleccion-presidencial/participantes-ubicacion-geografica-nombre", locationParams()),
    onpeGet("ubigeos/departamentos", { idEleccion: ELECTION_ID, idAmbitoGeografico: 1 }),
    onpeGet("resumen-general/mapa-calor", baseParams()),
    onpeGet("resumen-general/totales", {
      idEleccion: ELECTION_ID,
      tipoFiltro: "ambito_geografico",
      idAmbitoGeografico: 1
    }),
    onpeGet("resumen-general/totales", {
      idEleccion: ELECTION_ID,
      tipoFiltro: "ambito_geografico",
      idAmbitoGeografico: 2
    }),
    onpeGet("eleccion-presidencial/participantes-ubicacion-geografica-nombre", {
      ...locationParams({
        tipoFiltro: "ambito_geografico",
        idAmbitoGeografico: 2
      })
    })
  ]);

  const departments = departmentsResponse?.data || [];
  const regionSettled = await Promise.allSettled(departments.map(fetchRegion));
  const regions = regionSettled
    .filter((item) => item.status === "fulfilled")
    .map((item) => item.value);

  const contest = buildContest(fullContestResponse?.data || participantResponse?.data || []);

  return {
    fetchedAt: new Date().toISOString(),
    sourceUrl: `${ONPE_ORIGIN}/main/resumen`,
    summary: normalizeTotals(totalsResponse?.data),
    national: normalizeTotals(nationalTotalsResponse?.data),
    foreign: {
      totals: normalizeTotals(foreignTotalsResponse?.data),
      ...buildContest(foreignContestResponse?.data || [])
    },
    candidates: contest.candidates,
    specialVotes: contest.specialVotes,
    marginVotes: contest.marginVotes,
    marginPct: contest.marginPct,
    leader: contest.leader,
    regions,
    actasByScope: (mapResponse?.data || []).map((item) => ({
      scope: item.ambitoGeografico === 1 ? "Nacional" : "Extranjero",
      countedPct: Number(item.porcentajeActasContabilizadas || 0),
      countedActs: Number(item.actasContabilizadas || 0)
    }))
  };
}

app.get("/api/results", async (_req, res) => {
  try {
    const now = Date.now();
    if (cache.data && now - cache.timestamp < CACHE_TTL_MS) {
      res.json({ ...cache.data, cached: true });
      return;
    }

    const data = await fetchResults();
    cache = { timestamp: now, data };
    res.json({ ...data, cached: false });
  } catch (error) {
    res.status(502).json({
      error: "No se pudo consultar ONPE",
      detail: error.message,
      sourceUrl: `${ONPE_ORIGIN}/main/resumen`
    });
  }
});

const distPath = path.join(__dirname, "..", "dist");
app.use(express.static(distPath));
app.use((_req, res) => {
  res.sendFile(path.join(distPath, "index.html"));
});

app.listen(PORT, () => {
  console.log(`ONPE monitor listening on ${PORT}`);
});

import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowDownRight,
  ArrowUpRight,
  ExternalLink,
  Moon,
  RefreshCw,
  Sun,
  Vote
} from "lucide-react";
import "./styles.css";

const formatter = new Intl.NumberFormat("es-PE");
const resultsUrl = import.meta.env.DEV
  ? `${import.meta.env.VITE_API_URL || "http://127.0.0.1:3001"}/api/results`
  : "/api/results";
const pct = (value, digits = 3) => `${Number(value || 0).toFixed(digits)} %`;
const votes = (value) => formatter.format(Number(value || 0));
const dateTime = (iso) =>
  iso
    ? new Intl.DateTimeFormat("es-PE", {
        dateStyle: "short",
        timeStyle: "medium"
      }).format(new Date(iso))
    : "-";

function App() {
  const [data, setData] = useState(null);
  const [geoJson, setGeoJson] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [theme, setTheme] = useState(() => localStorage.getItem("theme") || "dark");

  async function loadResults({ quiet = false } = {}) {
    if (!quiet) setLoading(true);
    setError("");
    try {
      const response = await fetch(`${resultsUrl}?t=${Date.now()}`);
      const contentType = response.headers.get("content-type") || "";
      if (!contentType.includes("application/json")) {
        throw new Error("La API devolvio HTML. Verifica que el backend este levantado junto con Vite.");
      }
      const json = await response.json();
      if (!response.ok) throw new Error(json.detail || json.error || "Error ONPE");
      setData(json);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadResults();
    fetch("/data/peruLow.json")
      .then((response) => response.json())
      .then(setGeoJson)
      .catch(() => setGeoJson(null));
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("theme", theme);
  }, [theme]);

  const closeRegions = useMemo(() => {
    return [...(data?.regions || [])]
      .sort((a, b) => Math.abs(a.marginPct) - Math.abs(b.marginPct))
      .slice(0, 8);
  }, [data]);

  return (
    <main>
      <button
        className="refresh-fab"
        onClick={() => loadResults()}
        disabled={loading}
        title="Actualizar datos"
        aria-label="Actualizar datos"
      >
        <RefreshCw size={20} />
      </button>

      <header className="topbar">
        <div>
          <p className="eyebrow">Segunda vuelta presidencial 2026</p>
          <h1>Monitor ONPE</h1>
          <p className="source-line">
            Fuente oficial{" "}
            <a href={data?.sourceUrl || "https://resultadosegundavuelta.onpe.gob.pe/main/resumen"} target="_blank">
              ONPE <ExternalLink size={14} />
            </a>
          </p>
        </div>
        <button
          className="icon-button"
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          title="Cambiar tema"
          aria-label="Cambiar tema"
        >
          {theme === "dark" ? <Sun size={20} /> : <Moon size={20} />}
        </button>
      </header>

      {error && <div className="alert">No se pudo actualizar: {error}</div>}
      {!data && loading && <DashboardSkeleton />}

      {data && (
        <>
          {loading && <RefreshSkeleton />}
          <section className="overview-grid">
            <StatusPanel data={data} />
            <MarginPanel data={data} />
          </section>

          <section className="candidate-grid">
            {data.candidates.map((candidate, index) => (
              <CandidateCard key={candidate.id} candidate={candidate} rank={index + 1} />
            ))}
          </section>

          <section className="map-stage">
            <PeruMap regions={data.regions} geoJson={geoJson} />
            <ForeignPanel data={data} />
          </section>

          <section className="split-grid">
            <RegionTable regions={closeRegions} />
            <VoteBreakdown data={data} />
          </section>
        </>
      )}
    </main>
  );
}

function DashboardSkeleton() {
  return (
    <div className="skeleton-dashboard" aria-label="Cargando datos">
      <div className="skeleton-panel wide">
        <span />
        <strong />
        <i />
        <em />
      </div>
      <div className="skeleton-panel">
        <span />
        <strong />
        <i />
        <em />
      </div>
      <div className="skeleton-panel candidate" />
      <div className="skeleton-panel candidate" />
    </div>
  );
}

function RefreshSkeleton() {
  return (
    <div className="refresh-skeleton" aria-label="Actualizando datos">
      <span />
      <span />
      <span />
    </div>
  );
}

function StatusPanel({ data }) {
  const s = data.summary;
  const items = [
    ["Contabilizadas", s.countedActs, s.countedPct],
    ["Para envío al JEE", s.sentJeeActs, s.sentJeePct],
    ["Pendientes", s.pendingActs, s.pendingPct]
  ];

  return (
    <section className="panel status-panel">
      <div className="section-head compact">
        <div className="panel-title">
          <Vote size={18} />
          <span>Estado de actas</span>
        </div>
        <strong className="soft-badge">{pct(s.countedPct)}</strong>
      </div>
      <div className="progress">
        <span style={{ width: `${Math.min(100, s.countedPct)}%` }} />
      </div>
      <div className="status-meta">
        <span>Total de actas: {votes(s.totalActs)}</span>
        <span>Actualizado: {dateTime(s.updatedAt)}</span>
      </div>
      <div className="acta-pills">
        {items.map(([label, count, percent]) => (
          <div key={label}>
            <strong>{votes(count)}</strong>
            <span>{label}</span>
            <small>{pct(percent)}</small>
          </div>
        ))}
      </div>
    </section>
  );
}

function MarginPanel({ data }) {
  const leader = data.leader;
  return (
    <section className="panel margin-panel">
      <p className="eyebrow">Diferencia actual</p>
      <h2>{votes(data.marginVotes)} votos</h2>
      <div className="leader-line" style={{ "--party": leader?.color }}>
        <span>{leader?.candidateName}</span>
        <strong>+{pct(data.marginPct)}</strong>
      </div>
      <div className="metric-strip">
        <div>
          <span>Votos validos</span>
          <strong>{votes(data.summary.validVotes)}</strong>
        </div>
        <div>
          <span>Participacion</span>
          <strong>{pct(data.summary.participationPct)}</strong>
        </div>
        <div>
          <span>Emitidos</span>
          <strong>{votes(data.summary.emittedVotes)}</strong>
        </div>
      </div>
    </section>
  );
}

function CandidateCard({ candidate, rank }) {
  const direction = rank === 1 ? <ArrowUpRight size={18} /> : <ArrowDownRight size={18} />;
  return (
    <article className="candidate-card" style={{ "--party": candidate.color }}>
      <div className="candidate-photo-wrap">
        <img src={candidate.imageUrl} alt={candidate.candidateName} className="candidate-photo" />
        <img src={candidate.partyImageUrl} alt={candidate.partyName} className="party-logo" />
      </div>
      <div className="candidate-info">
        <span className="rank">{direction} {rank === 1 ? "Lidera" : "Segundo"}</span>
        <h2>{pct(candidate.validPct)}</h2>
        <h3>{candidate.candidateName}</h3>
        <p>{candidate.partyName}</p>
        <strong>{votes(candidate.votes)} votos</strong>
      </div>
    </article>
  );
}

function PeruMap({ regions, geoJson }) {
  const regionMap = useMemo(() => {
    return new Map((regions || []).map((region) => [region.ubigeo, region]));
  }, [regions]);

  const mapPaths = useMemo(() => {
    if (!geoJson?.features?.length) return [];
    const features = geoJson.features.filter((feature) => feature.id !== "PE-LKT");
    const coords = [];

    for (const feature of features) {
      collectCoordinates(feature.geometry?.coordinates, coords);
    }

    const xs = coords.map((point) => point[0]);
    const ys = coords.map((point) => point[1]);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    const width = 520;
    const height = 700;
    const pad = 22;

    const project = ([lon, lat]) => {
      const x = pad + ((lon - minX) / (maxX - minX)) * (width - pad * 2);
      const y = pad + ((maxY - lat) / (maxY - minY)) * (height - pad * 2);
      return [x, y];
    };

    return features.map((feature) => ({
      id: feature.id,
      name: feature.properties?.name || feature.id,
      path: geometryToPath(feature.geometry, project)
    }));
  }, [geoJson]);

  return (
    <section className="panel map-panel">
      <div className="section-head">
        <div>
          <p className="eyebrow">Mapa del Perú</p>
          <h2>Ganador por region</h2>
        </div>
        <div className="legend">
          <span className="dot jp" /> JP
          <span className="dot keiko" /> Keiko
        </div>
      </div>
      <div className="peru-map-real" aria-label="Mapa de resultados por region">
        <svg viewBox="0 0 520 700" role="img">
          {mapPaths.map((item) => {
            const region = regionMap.get(item.id);
            return (
              <path
                key={item.id}
                d={item.path}
                className={`map-region ${region?.leader?.key || "empty"}`}
              >
                <title>
                  {region
                    ? `${region.name}: gana ${region.leader?.shortName} por ${votes(region.marginVotes)} votos`
                    : item.name}
                </title>
              </path>
            );
          })}
        </svg>
        <div className="map-sidebar">
          {[...(regions || [])]
            .sort((a, b) => b.marginVotes - a.marginVotes)
            .slice(0, 6)
            .map((region) => (
              <div key={region.ubigeo}>
                <span>{region.name}</span>
                <strong style={{ color: region.leader?.color }}>{region.leader?.shortName}</strong>
                <small>{votes(region.marginVotes)} votos</small>
              </div>
            ))}
        </div>
      </div>
    </section>
  );
}

function ForeignPanel({ data }) {
  const f = data.foreign;
  const counted = f.totals?.countedActs || 0;
  const total = f.totals?.totalActs || 0;
  return (
    <section className="panel">
      <div className="section-head">
        <div>
          <p className="eyebrow">Voto exterior</p>
          <h2>Actas y votos fuera del Perú</h2>
        </div>
        <strong className="badge">{pct(f.totals?.countedPct || 0)}</strong>
      </div>
      <div className="foreign-winner" style={{ "--party": f.leader?.color }}>
        <span>En el exterior gana {f.leader?.shortName}</span>
          <strong>{votes(f.marginVotes)} votos</strong>
        <small>
          {votes(counted)} de {votes(total)} actas contabilizadas
        </small>
        <div className="mini-progress">
          <span style={{ width: `${Math.min(100, f.totals?.countedPct || 0)}%` }} />
        </div>
      </div>
      <div className="foreign-bars">
        {f.candidates.map((candidate) => (
          <div key={candidate.id} style={{ "--party": candidate.color }}>
            <div>
              <span>{candidate.shortName}</span>
              <strong>{pct(candidate.validPct)}</strong>
            </div>
            <i>
              <b style={{ width: `${candidate.validPct}%` }} />
            </i>
            <small>{votes(candidate.votes)} votos</small>
          </div>
        ))}
      </div>
      <div className="acta-pills slim">
        <div>
          <strong>{votes(f.totals?.countedActs)}</strong>
          <span>Contabilizadas</span>
        </div>
        <div>
          <strong>{votes(f.totals?.sentJeeActs)}</strong>
          <span>Envío JEE</span>
        </div>
        <div>
          <strong>{votes(f.totals?.pendingActs)}</strong>
          <span>Pendientes</span>
        </div>
      </div>
    </section>
  );
}

function collectCoordinates(input, output) {
  if (!Array.isArray(input)) return;
  if (typeof input[0] === "number" && typeof input[1] === "number") {
    output.push(input);
    return;
  }
  input.forEach((item) => collectCoordinates(item, output));
}

function geometryToPath(geometry, project) {
  if (!geometry) return "";
  const polygons = geometry.type === "MultiPolygon" ? geometry.coordinates : [geometry.coordinates];

  return polygons
    .flatMap((polygon) =>
      polygon.map((ring) =>
        ring
          .map((point, index) => {
            const [x, y] = project(point);
            return `${index === 0 ? "M" : "L"}${x.toFixed(2)} ${y.toFixed(2)}`;
          })
          .join(" ") + " Z"
      )
    )
    .join(" ");
}

function RegionTable({ regions }) {
  return (
    <section className="panel">
      <div className="section-head">
        <div>
          <p className="eyebrow">Alertas de competencia</p>
          <h2>Regiones mas ajustadas</h2>
        </div>
      </div>
      <div className="region-list">
        {regions.map((region) => (
          <div key={region.ubigeo} className="region-row">
            <span>{region.name}</span>
            <strong style={{ color: region.leader?.color }}>{region.leader?.shortName}</strong>
            <small>{votes(region.marginVotes)} votos</small>
          </div>
        ))}
      </div>
    </section>
  );
}

function VoteBreakdown({ data }) {
  return (
    <section className="panel">
      <div className="section-head">
        <div>
          <p className="eyebrow">Vision completa</p>
          <h2>Votos especiales y ambitos</h2>
        </div>
      </div>
      <div className="special-grid">
        {data.specialVotes.map((item) => (
          <div key={item.id}>
            <span>{item.name}</span>
            <strong>{votes(item.votes)}</strong>
            <small>{pct(item.emittedPct)}</small>
          </div>
        ))}
      </div>
      <div className="scope-list">
        {data.actasByScope.map((item) => (
          <div key={item.scope}>
            <span>{item.scope}</span>
            <strong>{votes(item.countedActs)}</strong>
            <small>{pct(item.countedPct)}</small>
          </div>
        ))}
      </div>
    </section>
  );
}

createRoot(document.getElementById("root")).render(<App />);

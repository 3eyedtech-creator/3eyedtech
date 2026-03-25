"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { GpuSpec } from "@/lib/gpuData";

interface Props {
  gpu: GpuSpec;
}

const CPU_CODE = `// CPU: Sequential loop
for (int i = 0; i < N; i++) {
    C[i] = A[i] + B[i];
}`;

const GPU_CODE = `// GPU: Parallel kernel
__global__ void add(float *A, float *B, float *C, int N) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    if (i < N) C[i] = A[i] + B[i];
}`;

const GPU_WIN_ITEMS = [
  { icon: "🔁", label: "Data-parallel loops" },
  { icon: "🧮", label: "Matrix / tensor operations" },
  { icon: "🖼️", label: "Image / video processing" },
  { icon: "⚛️", label: "Physics simulations" },
  { icon: "🔐", label: "Cryptography" },
];

const CPU_WIN_ITEMS = [
  { icon: "🌿", label: "Complex branching" },
  { icon: "🔗", label: "Data dependencies" },
  { icon: "⚡", label: "Low-latency single requests" },
  { icon: "🔄", label: "Recursion / pointer-chasing" },
  { icon: "📋", label: "Serial preprocessing" },
];

const PROBLEM_SIZES = [
  { label: "1M elements", value: 1_000_000 },
  { label: "10M elements", value: 10_000_000 },
  { label: "100M elements", value: 100_000_000 },
];

const AMDAHL_SERIAL_FRACS = [0.01, 0.05, 0.1, 0.25];
const AMDAHL_COLORS = ["#00d4ff", "#76ff03", "#fbbf24", "#ff6b35"];
const AMDAHL_LABELS = ["1%", "5%", "10%", "25%"];

export default function CpuVsGpuTab({ gpu }: Props) {
  const [raceTimer, setRaceTimer] = useState<ReturnType<typeof setInterval> | null>(null);
  const [cpuPct, setCpuPct] = useState(0);
  const [gpuPct, setGpuPct] = useState(0);
  const [raceFinished, setRaceFinished] = useState(false);
  const [showSpeedup, setShowSpeedup] = useState(false);
  const [problemSize, setProblemSize] = useState(10_000_000);

  const cpuCoresRef = useRef<(HTMLDivElement | null)[]>([]);
  const gpuDotsRef = useRef<(HTMLDivElement | null)[]>([]);
  const amdahlCanvasRef = useRef<HTMLCanvasElement>(null);

  const speedupFactor = problemSize === 1_000_000 ? 8 : problemSize === 10_000_000 ? 32 : 120;
  const cpuTimeLabel = problemSize === 1_000_000 ? "~80 ms" : problemSize === 10_000_000 ? "~800 ms" : "~8000 ms";
  const gpuTimeLabel = problemSize === 1_000_000 ? "~10 ms" : problemSize === 10_000_000 ? "~25 ms" : "~67 ms";

  const resetRace = useCallback(() => {
    if (raceTimer) clearInterval(raceTimer);
    setRaceTimer(null);
    setCpuPct(0);
    setGpuPct(0);
    setRaceFinished(false);
    setShowSpeedup(false);
    cpuCoresRef.current.forEach((el) => {
      if (el) el.style.background = "rgba(251,191,36,0.10)";
    });
    gpuDotsRef.current.forEach((el) => {
      if (el) {
        el.style.background = "rgba(0,212,255,0.08)";
        el.style.boxShadow = "none";
      }
    });
  }, [raceTimer]);

  const startRace = useCallback(() => {
    resetRace();

    let cpu = 0;
    let gpuVal = 0;
    let gpuDone = false;
    let cpuCoreIdx = 0;

    const cpuSpeed = 0.5;
    const gpuSpeed = cpuSpeed * (speedupFactor / 2);

    const timer = setInterval(() => {
      cpu = Math.min(100, cpu + cpuSpeed);
      if (!gpuDone) gpuVal = Math.min(100, gpuVal + gpuSpeed);

      setCpuPct(cpu);
      setGpuPct(gpuVal);

      const nextCore = Math.floor((cpu / 100) * 16);
      if (nextCore > cpuCoreIdx) {
        for (let i = cpuCoreIdx; i < nextCore && i < 16; i++) {
          const el = cpuCoresRef.current[i];
          if (el) {
            el.style.background = "rgba(251,191,36,0.65)";
            el.style.boxShadow = "0 0 6px rgba(251,191,36,0.5)";
          }
        }
        cpuCoreIdx = nextCore;
      }

      gpuDotsRef.current.forEach((el) => {
        if (el && Math.random() < 0.6) {
          el.style.background = "rgba(0,212,255,0.55)";
          el.style.boxShadow = "0 0 4px rgba(0,212,255,0.4)";
        }
      });

      if (gpuVal >= 100 && !gpuDone) gpuDone = true;

      if (cpu >= 100) {
        clearInterval(timer);
        setRaceTimer(null);
        setRaceFinished(true);
        setTimeout(() => setShowSpeedup(true), 300);
      }
    }, 30);

    setRaceTimer(timer);
  }, [resetRace, speedupFactor]);

  useEffect(() => {
    return () => {
      if (raceTimer) clearInterval(raceTimer);
    };
  }, [raceTimer]);

  const drawAmdahl = useCallback((canvas: HTMLCanvasElement) => {
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const W = canvas.width;
    const H = canvas.height;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "#0d1117";
    ctx.fillRect(0, 0, W, H);

    const pad = { l: 50, r: 15, t: 15, b: 40 };
    const pw = W - pad.l - pad.r;
    const ph = H - pad.t - pad.b;

    const logMin = 0;
    const logMax = 4;
    const xScale = (n: number) => pad.l + ((Math.log10(n) - logMin) / (logMax - logMin)) * pw;
    const yScale = (v: number) => pad.t + ph - (v / 100) * ph;

    ctx.strokeStyle = "#1a2235";
    ctx.lineWidth = 1;
    for (let exp = 0; exp <= 4; exp++) {
      const x = xScale(Math.pow(10, exp));
      ctx.beginPath();
      ctx.moveTo(x, pad.t);
      ctx.lineTo(x, pad.t + ph);
      ctx.stroke();
      ctx.fillStyle = "#64748b";
      ctx.font = "9px sans-serif";
      ctx.textAlign = "center";
      const labels = ["1", "10", "100", "1K", "10K"];
      ctx.fillText(labels[exp], x, pad.t + ph + 14);
    }
    for (let pct = 0; pct <= 100; pct += 20) {
      const y = yScale(pct);
      ctx.beginPath();
      ctx.moveTo(pad.l, y);
      ctx.lineTo(pad.l + pw, y);
      ctx.stroke();
      ctx.fillStyle = "#64748b";
      ctx.font = "9px sans-serif";
      ctx.textAlign = "right";
      ctx.fillText(`${pct}%`, pad.l - 6, y + 3);
    }

    AMDAHL_SERIAL_FRACS.forEach((S, idx) => {
      ctx.beginPath();
      ctx.strokeStyle = AMDAHL_COLORS[idx];
      ctx.lineWidth = 1.8;
      let first = true;
      for (let logN = 0; logN <= 4; logN += 0.05) {
        const N = Math.pow(10, logN);
        const speedup = 1 / (S + (1 - S) / N);
        const maxSpeedup = 1 / S;
        const pct = (speedup / maxSpeedup) * 100;
        const x = xScale(N);
        const y = yScale(Math.min(pct, 100));
        if (first) {
          ctx.moveTo(x, y);
          first = false;
        } else {
          ctx.lineTo(x, y);
        }
      }
      ctx.stroke();

      const labelN = Math.pow(10, 3.6);
      const labelSpeedup = 1 / (S + (1 - S) / labelN);
      const labelMax = 1 / S;
      const labelPct = (labelSpeedup / labelMax) * 100;
      ctx.fillStyle = AMDAHL_COLORS[idx];
      ctx.font = "bold 9px sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(
        `S=${AMDAHL_LABELS[idx]}`,
        xScale(labelN) + 4,
        yScale(Math.min(labelPct, 100)) - 4
      );
    });

    ctx.fillStyle = "#94a3b8";
    ctx.font = "10px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Parallel Speedup N", pad.l + pw / 2, H - 6);
    ctx.save();
    ctx.translate(12, pad.t + ph / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText("Overall Speedup %", 0, 0);
    ctx.restore();
  }, []);

  useEffect(() => {
    if (amdahlCanvasRef.current) {
      setTimeout(() => {
        if (amdahlCanvasRef.current) drawAmdahl(amdahlCanvasRef.current);
      }, 50);
    }
  }, [drawAmdahl]);

  return (
    <>
      {/* ─── Architecture Philosophy ─── */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-title">Architecture Philosophy</div>
        <div
          className="cpugpu-split"
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 16,
            marginTop: 12,
          }}
        >
          {/* CPU Panel */}
          <div
            className="cpugpu-panel cpugpu-cpu"
            style={{
              background: "rgba(251,191,36,0.06)",
              border: "1px solid rgba(251,191,36,0.25)",
              borderRadius: 10,
              padding: 20,
            }}
          >
            <div className="cpugpu-header" style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
              <div
                className="cpugpu-icon cpu-icon"
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 8,
                  background: "rgba(251,191,36,0.2)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 18,
                }}
              >
                🧠
              </div>
              <div
                className="cpugpu-title cpu-title"
                style={{ fontWeight: 700, fontSize: "1rem", color: "#fbbf24" }}
              >
                CPU — Latency Optimized
              </div>
            </div>
            <div style={{ fontSize: "0.82rem", color: "var(--text2)", lineHeight: 1.7, marginBottom: 14 }}>
              Designed for fast single-threaded execution. Typically <strong style={{ color: "#fbbf24" }}>4–16 cores</strong> with deep execution pipelines, large caches, and sophisticated branch prediction. Optimized to finish <em>one task</em> as fast as possible.
            </div>
            <div
              className="cpu-cores-viz"
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(4, 44px)",
                gap: 6,
                marginBottom: 14,
              }}
            >
              {Array.from({ length: 16 }).map((_, i) => (
                <div
                  key={i}
                  ref={(el) => { cpuCoresRef.current[i] = el; }}
                  className="cpu-core"
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 6,
                    background: "rgba(251,191,36,0.10)",
                    border: "1px solid rgba(251,191,36,0.3)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "0.6rem",
                    color: "#fbbf24",
                    fontWeight: 600,
                    transition: "background 0.2s, box-shadow 0.2s",
                  }}
                >
                  C{i}
                </div>
              ))}
            </div>
            <div style={{ fontSize: "0.72rem", color: "var(--text3)" }}>
              Chip area: <strong>~80% cache &amp; control, ~20% ALUs</strong>
            </div>
          </div>

          {/* GPU Panel */}
          <div
            className="cpugpu-panel cpugpu-gpu"
            style={{
              background: "rgba(0,212,255,0.06)",
              border: "1px solid rgba(0,212,255,0.25)",
              borderRadius: 10,
              padding: 20,
            }}
          >
            <div className="cpugpu-header" style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
              <div
                className="cpugpu-icon gpu-icon"
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 8,
                  background: "rgba(0,212,255,0.2)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 18,
                }}
              >
                ⚡
              </div>
              <div
                className="cpugpu-title gpu-title"
                style={{ fontWeight: 700, fontSize: "1rem", color: "#00d4ff" }}
              >
                GPU — Throughput Optimized
              </div>
            </div>
            <div style={{ fontSize: "0.82rem", color: "var(--text2)", lineHeight: 1.7, marginBottom: 14 }}>
              Designed for massive parallelism. Thousands of <strong style={{ color: "#00d4ff" }}>CUDA cores</strong> ({gpu.cudaCores.toLocaleString()} on {gpu.name}) execute the same operation on different data simultaneously. Optimized to finish <em>many tasks</em> together.
            </div>
            <div
              className="gpu-cores-grid"
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(16, 10px)",
                gap: 2,
                marginBottom: 14,
              }}
            >
              {Array.from({ length: 256 }).map((_, i) => (
                <div
                  key={i}
                  ref={(el) => { gpuDotsRef.current[i] = el; }}
                  className="gpu-core-dot"
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: 2,
                    background: "rgba(0,212,255,0.08)",
                    border: "1px solid rgba(0,212,255,0.2)",
                    transition: "background 0.15s, box-shadow 0.15s",
                  }}
                />
              ))}
            </div>
            <div style={{ fontSize: "0.72rem", color: "var(--text3)" }}>
              Chip area: <strong>~60% ALUs, ~30% memory controllers, ~10% control</strong>
            </div>
          </div>
        </div>
      </div>

      {/* ─── Live Execution Race ─── */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-title">Live Execution Race</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginTop: 12 }}>
          <div>
            <div style={{ fontSize: "0.72rem", color: "#fbbf24", fontWeight: 600, marginBottom: 6 }}>CPU — Sequential</div>
            <pre style={{ fontSize: "0.72rem", margin: 0, padding: 10, background: "var(--bg2)", borderRadius: 6 }}>{CPU_CODE}</pre>
          </div>
          <div>
            <div style={{ fontSize: "0.72rem", color: "#00d4ff", fontWeight: 600, marginBottom: 6 }}>GPU — Parallel Kernel</div>
            <pre style={{ fontSize: "0.72rem", margin: 0, padding: 10, background: "var(--bg2)", borderRadius: 6 }}>{GPU_CODE}</pre>
          </div>
        </div>

        <div style={{ marginTop: 20 }}>
          {/* CPU Progress */}
          <div className="race-bar-wrap" style={{ marginBottom: 10 }}>
            <div className="race-label" style={{ display: "flex", justifyContent: "space-between", fontSize: "0.78rem", marginBottom: 4 }}>
              <span style={{ color: "#fbbf24", fontWeight: 600 }}>🧠 CPU</span>
              <span className="race-time" style={{ color: "var(--text3)" }}>{cpuTimeLabel}</span>
            </div>
            <div
              className="race-track"
              style={{
                height: 20,
                background: "var(--bg2)",
                borderRadius: 6,
                overflow: "hidden",
                border: "1px solid var(--border)",
              }}
            >
              <div
                className="race-fill race-fill-cpu"
                style={{
                  height: "100%",
                  width: `${cpuPct}%`,
                  background: "linear-gradient(90deg, rgba(251,191,36,0.5), rgba(251,191,36,0.8))",
                  borderRadius: 6,
                  transition: "width 0.03s linear",
                }}
              />
            </div>
          </div>

          {/* GPU Progress */}
          <div className="race-bar-wrap" style={{ marginBottom: 14 }}>
            <div className="race-label" style={{ display: "flex", justifyContent: "space-between", fontSize: "0.78rem", marginBottom: 4 }}>
              <span style={{ color: "#00d4ff", fontWeight: 600 }}>⚡ GPU</span>
              <span className="race-time" style={{ color: "var(--text3)" }}>{gpuTimeLabel}</span>
            </div>
            <div
              className="race-track"
              style={{
                height: 20,
                background: "var(--bg2)",
                borderRadius: 6,
                overflow: "hidden",
                border: "1px solid var(--border)",
              }}
            >
              <div
                className="race-fill race-fill-gpu"
                style={{
                  height: "100%",
                  width: `${gpuPct}%`,
                  background: "linear-gradient(90deg, rgba(0,212,255,0.5), rgba(0,212,255,0.8))",
                  borderRadius: 6,
                  transition: "width 0.03s linear",
                }}
              />
            </div>
          </div>

          {/* Controls */}
          <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            <button
              className="run-btn"
              type="button"
              onClick={startRace}
              disabled={raceTimer !== null && !raceFinished}
              style={{
                padding: "8px 20px",
                borderRadius: 6,
                border: "none",
                background: "var(--accent)",
                color: "#000",
                fontWeight: 700,
                fontSize: "0.82rem",
                cursor: "pointer",
              }}
            >
              ▶ Start Race
            </button>
            <button
              type="button"
              onClick={resetRace}
              style={{
                padding: "8px 16px",
                borderRadius: 6,
                border: "1px solid var(--border)",
                background: "transparent",
                color: "var(--text2)",
                fontWeight: 600,
                fontSize: "0.82rem",
                cursor: "pointer",
              }}
            >
              ↻ Reset
            </button>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <label style={{ fontSize: "0.75rem", color: "var(--text3)" }}>Problem Size:</label>
              <select
                value={problemSize}
                onChange={(e) => {
                  setProblemSize(Number(e.target.value));
                  resetRace();
                }}
                style={{
                  padding: "4px 8px",
                  borderRadius: 4,
                  border: "1px solid var(--border)",
                  background: "var(--bg2)",
                  color: "var(--text)",
                  fontSize: "0.78rem",
                }}
              >
                {PROBLEM_SIZES.map((ps) => (
                  <option key={ps.value} value={ps.value}>
                    {ps.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Speedup Badge */}
          {showSpeedup && (
            <div
              className="speedup-badge"
              style={{
                marginTop: 16,
                display: "inline-flex",
                alignItems: "center",
                gap: 10,
                padding: "10px 20px",
                background: "rgba(0,212,255,0.1)",
                border: "1px solid rgba(0,212,255,0.3)",
                borderRadius: 8,
              }}
            >
              <span
                className="speedup-num"
                style={{ fontSize: "1.3rem", fontWeight: 800, color: "#00d4ff" }}
              >
                {speedupFactor}× Speedup
              </span>
              <span style={{ fontSize: "0.78rem", color: "var(--text2)" }}>
                GPU finished ~{speedupFactor}× faster than CPU for {problemSize.toLocaleString()} elements.
                More data = more parallelism = bigger GPU advantage.
              </span>
            </div>
          )}
        </div>
      </div>

      {/* ─── When GPUs/CPUs WIN ─── */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 20 }}>
        <div
          className="card"
          style={{ borderLeftWidth: 3, borderLeftColor: "rgba(118,255,3,0.5)" }}
        >
          <div className="card-title" style={{ color: "#76ff03" }}>
            When GPUs WIN
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 10 }}>
            {GPU_WIN_ITEMS.map((item) => (
              <div
                key={item.label}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  padding: "8px 12px",
                  background: "rgba(118,255,3,0.06)",
                  borderRadius: 6,
                  fontSize: "0.85rem",
                  color: "var(--text2)",
                }}
              >
                <span style={{ fontSize: 16 }}>{item.icon}</span>
                {item.label}
              </div>
            ))}
          </div>
        </div>

        <div
          className="card"
          style={{ borderLeftWidth: 3, borderLeftColor: "rgba(251,191,36,0.5)" }}
        >
          <div className="card-title" style={{ color: "#fbbf24" }}>
            When CPUs WIN
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 10 }}>
            {CPU_WIN_ITEMS.map((item) => (
              <div
                key={item.label}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  padding: "8px 12px",
                  background: "rgba(251,191,36,0.06)",
                  borderRadius: 6,
                  fontSize: "0.85rem",
                  color: "var(--text2)",
                }}
              >
                <span style={{ fontSize: 16 }}>{item.icon}</span>
                {item.label}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ─── Amdahl's Law ─── */}
      <div className="card">
        <div className="card-title">Amdahl&apos;s Law</div>
        <div style={{ fontSize: "0.82rem", color: "var(--text2)", lineHeight: 1.7, marginBottom: 12 }}>
          Amdahl&apos;s Law defines the maximum speedup from parallelization when a fraction{" "}
          <strong style={{ color: "#00d4ff" }}>S</strong> of the work is inherently serial.
        </div>
        <div
          className="formula"
          style={{
            padding: "10px 16px",
            background: "var(--bg2)",
            borderRadius: 6,
            fontSize: "0.9rem",
            color: "var(--text)",
            fontFamily: "monospace",
            marginBottom: 16,
          }}
        >
          Speedup = 1 / (S + (1−S)/N)
          <span style={{ marginLeft: 12, fontSize: "0.75rem", color: "var(--text3)" }}>
            S = serial fraction, N = parallel speedup
          </span>
        </div>
        <div style={{ display: "flex", gap: 20, flexWrap: "wrap", alignItems: "flex-start" }}>
          <canvas
            ref={amdahlCanvasRef}
            width={320}
            height={200}
            style={{ borderRadius: 6, border: "1px solid var(--border)" }}
          />
          <div style={{ flex: 1, minWidth: 200 }}>
            <div style={{ fontSize: "0.75rem", color: "var(--text3)", marginBottom: 8 }}>
              Curves show overall speedup (%) as parallel resources N increase, for different serial fractions:
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {AMDAHL_SERIAL_FRACS.map((S, i) => (
                <div key={S} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.78rem" }}>
                  <div style={{ width: 14, height: 3, borderRadius: 2, background: AMDAHL_COLORS[i] }} />
                  <span style={{ color: AMDAHL_COLORS[i], fontWeight: 600 }}>S = {AMDAHL_LABELS[i]}</span>
                  <span style={{ color: "var(--text3)" }}>→ max {(1 / S).toFixed(0)}× speedup</span>
                </div>
              ))}
            </div>
            <div
              className="note"
              style={{
                marginTop: 12,
                fontSize: "0.75rem",
                padding: "8px 12px",
                background: "rgba(251,191,36,0.06)",
                border: "1px solid rgba(251,191,36,0.2)",
                borderRadius: 6,
                color: "var(--text2)",
              }}
            >
              <strong>Key insight:</strong> Even with infinite GPU cores, the serial portion S limits total speedup.
              Minimize CPU–GPU data transfers and sequential bottlenecks.
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

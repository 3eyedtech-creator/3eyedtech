"use client";

import { useState } from "react";
import { TOUR_LESSONS } from "@/lib/tourData";
import type { TourLesson } from "@/lib/tourData";

function LessonVisual({ lesson }: { lesson: TourLesson }) {
  switch (lesson.num) {
    case 1:
      return (
        <div style={{ textAlign: "center", width: "100%" }}>
          <div style={{ fontSize: "2.5rem", marginBottom: 8 }}>🚀</div>
          <div style={{ fontSize: "0.8rem", color: "#94a3b8", marginBottom: 12 }}>
            CPU vs GPU throughput comparison
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 6, width: "100%" }}>
            {[
              { label: "CPU (single thread)", pct: 5, color: "#fbbf24" },
              { label: "CPU (all cores)", pct: 15, color: "#ff6b35" },
              { label: "GPU (H100)", pct: 100, color: "#00d4ff" },
            ].map((item) => (
              <div
                key={item.label}
                style={{ display: "flex", alignItems: "center", gap: 6, fontSize: "0.72rem" }}
              >
                <span style={{ width: 140, color: "#94a3b8", flexShrink: 0 }}>{item.label}</span>
                <div
                  style={{
                    flex: 1,
                    height: 14,
                    background: "#0d1117",
                    borderRadius: 3,
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      height: "100%",
                      width: `${item.pct}%`,
                      background: item.color,
                      borderRadius: 3,
                      transition: "width 0.6s ease",
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      );

    case 2:
      return (
        <pre
          style={{
            fontSize: "0.72rem",
            width: "100%",
            margin: 0,
            whiteSpace: "pre-wrap",
            lineHeight: 1.7,
            color: "#c9d1d9",
          }}
        >
          <span style={{ color: "#6a737d" }}>{"// Host code (CPU)"}</span>
          {"\n"}
          <span style={{ color: "#ff7b72" }}>float</span> *d_A, *d_B, *d_C;
          {"\n"}
          <span style={{ color: "#d2a8ff" }}>cudaMalloc</span>(&d_A, N*
          <span style={{ color: "#ff7b72" }}>sizeof</span>(
          <span style={{ color: "#ff7b72" }}>float</span>));
          {"\n"}
          <span style={{ color: "#d2a8ff" }}>cudaMemcpy</span>(d_A, h_A, N*4, H2D);
          {"\n\n"}
          <span style={{ color: "#6a737d" }}>{"// Launch kernel"}</span>
          {"\n"}
          <span style={{ color: "#d2a8ff" }}>myKernel</span>&lt;&lt;&lt;N/
          <span style={{ color: "#79c0ff" }}>256</span>,{" "}
          <span style={{ color: "#79c0ff" }}>256</span>&gt;&gt;&gt;(d_A,d_B,d_C,N);
          {"\n"}
          <span style={{ color: "#d2a8ff" }}>cudaMemcpy</span>(h_C, d_C, N*4, D2H);
          {"\n\n"}
          <span style={{ color: "#6a737d" }}>{"// Device code (GPU) — runs N times"}</span>
          {"\n"}
          <span style={{ color: "#ff7b72" }}>__global__</span>{" "}
          <span style={{ color: "#ff7b72" }}>void</span>{" "}
          <span style={{ color: "#d2a8ff" }}>myKernel</span>(
          <span style={{ color: "#ff7b72" }}>float</span>* A ...) {"{"}
          {"\n"}
          {"  "}
          <span style={{ color: "#ff7b72" }}>int</span> i = blockIdx.x*blockDim.x+threadIdx.x;
          {"\n"}
          {"  "}C[i] = A[i] + B[i]; <span style={{ color: "#6a737d" }}>// each thread: 1 add</span>
          {"\n"}
          {"}"}
        </pre>
      );

    case 3:
      return (
        <div style={{ width: "100%" }}>
          <div
            style={{
              textAlign: "center",
              marginBottom: 8,
              fontSize: "0.72rem",
              color: "#00d4ff",
            }}
          >
            GRID (16 blocks shown)
          </div>
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: 4,
              justifyContent: "center",
            }}
          >
            {Array.from({ length: 16 }, (_, i) => (
              <div
                key={i}
                style={{
                  background: "rgba(0,212,255,0.08)",
                  border: "1px solid rgba(0,212,255,0.25)",
                  borderRadius: 4,
                  padding: 4,
                  width: 52,
                }}
              >
                <div style={{ fontSize: "0.55rem", color: "#00d4ff", marginBottom: 3 }}>
                  Block {i}
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
                  {Array.from({ length: 16 }, (_, j) => (
                    <div
                      key={j}
                      style={{
                        width: 5,
                        height: 5,
                        borderRadius: 1,
                        background: "rgba(255,107,53,0.5)",
                      }}
                    />
                  ))}
                </div>
                <div style={{ fontSize: "0.5rem", color: "#64748b", marginTop: 2 }}>
                  16/32 thds
                </div>
              </div>
            ))}
          </div>
          <div
            style={{
              textAlign: "center",
              marginTop: 8,
              fontSize: "0.7rem",
              color: "#94a3b8",
            }}
          >
            Each small square = 1 thread; 32 threads = 1 warp
          </div>
        </div>
      );

    case 4:
      return (
        <div
          style={{
            width: "100%",
            background: "#161b22",
            borderRadius: 8,
            padding: 12,
          }}
        >
          <div style={{ fontSize: "0.7rem", color: "#00d4ff", marginBottom: 8 }}>
            One SM — H100 (128 CUDA cores)
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
            <div
              style={{
                background: "rgba(0,212,255,0.07)",
                border: "1px solid rgba(0,212,255,0.2)",
                borderRadius: 6,
                padding: 8,
              }}
            >
              <div style={{ fontSize: "0.65rem", color: "#00d4ff", marginBottom: 4 }}>
                Warp Schedulers (×4)
              </div>
              {Array.from({ length: 4 }, (_, i) => (
                <div
                  key={i}
                  style={{
                    background: "rgba(0,212,255,0.15)",
                    height: 12,
                    borderRadius: 3,
                    marginBottom: 3,
                    fontSize: "0.55rem",
                    color: "#00d4ff",
                    paddingLeft: 4,
                    lineHeight: "12px",
                  }}
                >
                  Sched {i}
                </div>
              ))}
            </div>
            <div
              style={{
                background: "rgba(118,255,3,0.07)",
                border: "1px solid rgba(118,255,3,0.2)",
                borderRadius: 6,
                padding: 8,
              }}
            >
              <div style={{ fontSize: "0.65rem", color: "#76ff03", marginBottom: 4 }}>
                CUDA Cores (128)
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(8, 1fr)", gap: 1 }}>
                {Array.from({ length: 32 }, (_, i) => (
                  <div
                    key={i}
                    style={{
                      height: 8,
                      background: "rgba(118,255,3,0.35)",
                      borderRadius: 1,
                    }}
                  />
                ))}
              </div>
            </div>
            <div
              style={{
                background: "rgba(255,107,53,0.07)",
                border: "1px solid rgba(255,107,53,0.2)",
                borderRadius: 6,
                padding: 8,
              }}
            >
              <div style={{ fontSize: "0.65rem", color: "#ff6b35", marginBottom: 4 }}>
                Register File (256KB)
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(8, 1fr)", gap: 1 }}>
                {Array.from({ length: 24 }, (_, i) => (
                  <div
                    key={i}
                    style={{
                      height: 8,
                      background: `rgba(255,107,53,${i < 18 ? 0.5 : 0.15})`,
                      borderRadius: 1,
                    }}
                  />
                ))}
              </div>
            </div>
            <div
              style={{
                background: "rgba(192,132,252,0.07)",
                border: "1px solid rgba(192,132,252,0.2)",
                borderRadius: 6,
                padding: 8,
              }}
            >
              <div style={{ fontSize: "0.65rem", color: "#c084fc", marginBottom: 4 }}>
                Shared Memory (228KB)
              </div>
              <div
                style={{
                  height: 28,
                  background: "rgba(192,132,252,0.2)",
                  borderRadius: 4,
                  display: "flex",
                  alignItems: "center",
                  padding: "0 6px",
                  fontSize: "0.6rem",
                  color: "#c084fc",
                }}
              >
                Tile cache / scratchpad
              </div>
            </div>
          </div>
        </div>
      );

    case 5:
      return (
        <div style={{ width: "100%" }}>
          <div style={{ fontSize: "0.7rem", color: "#4ade80", marginBottom: 6 }}>
            ✓ Coalesced — 1 memory transaction
          </div>
          <div style={{ display: "flex", gap: 2, marginBottom: 10 }}>
            {Array.from({ length: 16 }, (_, i) => (
              <div
                key={i}
                style={{
                  flex: 1,
                  height: 24,
                  background: "rgba(74,222,128,0.4)",
                  border: "1px solid #4ade80",
                  borderRadius: 2,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "0.55rem",
                  color: "#4ade80",
                }}
              >
                {i}
              </div>
            ))}
          </div>
          <div style={{ fontSize: "0.7rem", color: "#f87171", marginBottom: 6 }}>
            ✗ Strided by 2 — 16 transactions
          </div>
          <div style={{ display: "flex", gap: 2, marginBottom: 10 }}>
            {Array.from({ length: 16 }, (_, i) => (
              <div
                key={i}
                style={{
                  flex: 1,
                  height: 24,
                  background: i % 2 === 0 ? "rgba(248,113,113,0.4)" : "rgba(100,116,139,0.15)",
                  border: `1px solid ${i % 2 === 0 ? "#f87171" : "#1e293b"}`,
                  borderRadius: 2,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "0.55rem",
                  color: i % 2 === 0 ? "#f87171" : "#64748b",
                }}
              >
                {i % 2 === 0 ? i / 2 : "—"}
              </div>
            ))}
          </div>
          <div style={{ fontSize: "0.68rem", color: "#64748b" }}>
            Green cells = elements read by warp. Each gap = wasted bandwidth.
          </div>
        </div>
      );

    case 6:
      return (
        <div style={{ width: "100%" }}>
          <div
            style={{
              display: "flex",
              gap: 8,
              alignItems: "flex-start",
              justifyContent: "center",
              flexWrap: "wrap",
            }}
          >
            <div>
              <div style={{ fontSize: "0.65rem", color: "#64748b", marginBottom: 4 }}>
                Matrix A
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: 2 }}>
                {Array.from({ length: 36 }, (_, i) => (
                  <div
                    key={i}
                    style={{
                      width: 16,
                      height: 16,
                      borderRadius: 2,
                      background:
                        Math.floor(i / 6) < 2 && i % 6 < 2
                          ? "rgba(0,212,255,0.5)"
                          : "rgba(0,212,255,0.1)",
                      border: "1px solid rgba(0,212,255,0.2)",
                    }}
                  />
                ))}
              </div>
            </div>
            <div style={{ fontSize: "1.2rem", color: "#64748b", marginTop: 20 }}>×</div>
            <div>
              <div style={{ fontSize: "0.65rem", color: "#64748b", marginBottom: 4 }}>
                Matrix B
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: 2 }}>
                {Array.from({ length: 36 }, (_, i) => (
                  <div
                    key={i}
                    style={{
                      width: 16,
                      height: 16,
                      borderRadius: 2,
                      background:
                        Math.floor(i / 6) < 2 && i % 6 < 2
                          ? "rgba(118,255,3,0.5)"
                          : "rgba(118,255,3,0.1)",
                      border: "1px solid rgba(118,255,3,0.2)",
                    }}
                  />
                ))}
              </div>
            </div>
            <div style={{ fontSize: "1.2rem", color: "#64748b", marginTop: 20 }}>→</div>
            <div>
              <div style={{ fontSize: "0.65rem", color: "#64748b", marginBottom: 4 }}>
                Tile in SMEM
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 2 }}>
                {Array.from({ length: 4 }, (_, i) => (
                  <div
                    key={i}
                    style={{
                      width: 24,
                      height: 24,
                      borderRadius: 3,
                      background: "rgba(192,132,252,0.4)",
                      border: "2px solid #c084fc",
                    }}
                  />
                ))}
              </div>
              <div
                style={{
                  fontSize: "0.6rem",
                  color: "#c084fc",
                  marginTop: 4,
                  textAlign: "center",
                }}
              >
                2×2 tile
                <br />
                in SMEM
              </div>
            </div>
          </div>
          <div style={{ marginTop: 10, fontSize: "0.7rem", color: "#94a3b8" }}>
            Each highlighted 2×2 block is one tile iteration. 9 iterations cover the full 6×6 matrix,
            reusing each tile element 2× before evicting from SMEM.
          </div>
        </div>
      );

    case 7:
      return (
        <div style={{ width: "100%" }}>
          <div style={{ fontSize: "0.72rem", color: "#94a3b8", marginBottom: 8 }}>
            Warp of 32 threads hits: <code>if (threadIdx.x % 2 == 0)</code>
          </div>
          <div style={{ marginBottom: 8 }}>
            <div style={{ fontSize: "0.65rem", color: "#fbbf24", marginBottom: 4 }}>
              Pass 1: Even threads execute pathA (odd masked)
            </div>
            <div style={{ display: "flex", gap: 2 }}>
              {Array.from({ length: 16 }, (_, i) => (
                <div
                  key={i}
                  style={{
                    flex: 1,
                    height: 18,
                    borderRadius: 2,
                    background:
                      i % 2 === 0 ? "rgba(251,191,36,0.5)" : "rgba(100,116,139,0.2)",
                    border: `1px solid ${i % 2 === 0 ? "#fbbf24" : "transparent"}`,
                  }}
                />
              ))}
            </div>
          </div>
          <div style={{ marginBottom: 8 }}>
            <div style={{ fontSize: "0.65rem", color: "#f87171", marginBottom: 4 }}>
              Pass 2: Odd threads execute pathB (even masked)
            </div>
            <div style={{ display: "flex", gap: 2 }}>
              {Array.from({ length: 16 }, (_, i) => (
                <div
                  key={i}
                  style={{
                    flex: 1,
                    height: 18,
                    borderRadius: 2,
                    background:
                      i % 2 === 1 ? "rgba(248,113,113,0.5)" : "rgba(100,116,139,0.2)",
                    border: `1px solid ${i % 2 === 1 ? "#f87171" : "transparent"}`,
                  }}
                />
              ))}
            </div>
          </div>
          <div style={{ fontSize: "0.7rem", color: "#f87171", marginTop: 8 }}>
            Result: 2 clock cycles used, only 1 cycle of useful work per thread → 50% efficiency
          </div>
          <div style={{ fontSize: "0.7rem", color: "#4ade80", marginTop: 4 }}>
            Fix: if (threadIdx.x / 32 == 0) → no divergence (entire warp takes same path)
          </div>
        </div>
      );

    case 8:
      return (
        <div style={{ width: "100%", display: "flex", flexDirection: "column", gap: 6 }}>
          {[
            { label: "1. Maximize Memory BW", pct: 92, color: "#00d4ff", tip: "Coalesce, tile, reuse" },
            { label: "2. Maximize Occupancy", pct: 75, color: "#76ff03", tip: "Balance resources" },
            { label: "3. Minimize Divergence", pct: 88, color: "#ff6b35", tip: "Warp-uniform branches" },
            { label: "4. Use Tensor Cores", pct: 95, color: "#c084fc", tip: "cuBLAS / WMMA API" },
            { label: "5. Overlap Compute+Mem", pct: 60, color: "#fbbf24", tip: "Async streams" },
          ].map((row) => (
            <div key={row.label}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  fontSize: "0.68rem",
                  marginBottom: 2,
                }}
              >
                <span style={{ color: row.color }}>{row.label}</span>
                <span style={{ color: "#64748b" }}>{row.tip}</span>
              </div>
              <div
                style={{
                  height: 12,
                  background: "#0d1117",
                  borderRadius: 3,
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    height: "100%",
                    width: `${row.pct}%`,
                    background: row.color,
                    borderRadius: 3,
                    transition: "width 0.6s ease",
                  }}
                />
              </div>
            </div>
          ))}
          <div style={{ marginTop: 10, fontSize: "0.72rem", color: "#94a3b8" }}>
            Bar = typical impact on real-world kernel speedup
          </div>
        </div>
      );

    default:
      return null;
  }
}

export default function GuidedTourTab() {
  const [currentLesson, setCurrentLesson] = useState(0);
  const [completedLessons, setCompletedLessons] = useState<Set<number>>(new Set());

  const totalLessons = TOUR_LESSONS.length;
  const lesson = TOUR_LESSONS[currentLesson];
  const progressPct = ((currentLesson + 1) / totalLessons) * 100;

  function markCompleted(idx: number) {
    setCompletedLessons((prev) => {
      const next = new Set(prev);
      next.add(idx);
      return next;
    });
  }

  function nextLesson() {
    markCompleted(currentLesson);
    if (currentLesson < totalLessons - 1) {
      setCurrentLesson(currentLesson + 1);
    }
  }

  function prevLesson() {
    if (currentLesson > 0) {
      setCurrentLesson(currentLesson - 1);
    }
  }

  function gotoLesson(i: number) {
    markCompleted(currentLesson);
    setCurrentLesson(i);
  }

  return (
    <div>
      {/* Progress bar */}
      <div
        className="tour-progress"
        style={{
          display: "flex",
          alignItems: "center",
          gap: 10,
          marginBottom: 24,
        }}
      >
        <span style={{ fontSize: "0.75rem", color: "#94a3b8", flexShrink: 0 }}>Progress</span>
        <div
          className="tour-progress-bar"
          style={{
            flex: 1,
            height: 6,
            background: "#1e293b",
            borderRadius: 3,
            overflow: "hidden",
          }}
        >
          <div
            className="tour-progress-fill"
            style={{
              height: "100%",
              background: "linear-gradient(90deg, #00d4ff, #76ff03)",
              borderRadius: 3,
              transition: "width 0.4s ease",
              width: `${progressPct}%`,
            }}
          />
        </div>
        <span style={{ fontSize: "0.75rem", color: "#94a3b8", flexShrink: 0 }}>
          Lesson {currentLesson + 1} of {totalLessons}
        </span>
      </div>

      {/* Step dots */}
      <div
        className="tour-steps"
        style={{
          display: "flex",
          gap: 6,
          flexWrap: "wrap",
          marginBottom: 24,
        }}
      >
        {TOUR_LESSONS.map((l, i) => {
          const isCurrent = i === currentLesson;
          const isDone = completedLessons.has(i);
          return (
            <div
              key={i}
              className={`tour-step-dot${isCurrent ? " current" : isDone ? " done" : ""}`}
              onClick={() => gotoLesson(i)}
              title={l.title}
              style={{
                width: 28,
                height: 28,
                borderRadius: "50%",
                border: `2px solid ${isCurrent ? "#00d4ff" : isDone ? "#76ff03" : "#2d3748"}`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "0.65rem",
                fontWeight: 700,
                cursor: "pointer",
                transition: "all 0.2s",
                color: isCurrent ? "#00d4ff" : isDone ? "#76ff03" : "#64748b",
                background: isCurrent
                  ? "rgba(0,212,255,0.15)"
                  : isDone
                    ? "rgba(118,255,3,0.15)"
                    : "transparent",
                boxShadow: isCurrent ? "0 0 10px rgba(0,212,255,0.3)" : "none",
              }}
            >
              {i + 1}
            </div>
          );
        })}
      </div>

      {/* Lesson card */}
      <div
        className="tour-card"
        style={{
          background: "#161b22",
          border: "1px solid #2d3748",
          borderRadius: 14,
          padding: 28,
        }}
      >
        <div
          className="tour-lesson-num"
          style={{
            fontSize: "0.7rem",
            textTransform: "uppercase",
            letterSpacing: "0.15em",
            color: "#64748b",
            marginBottom: 6,
          }}
        >
          Lesson {lesson.num} of {totalLessons}
        </div>

        <div
          className="tour-lesson-title"
          style={{
            fontSize: "1.4rem",
            fontWeight: 700,
            color: "#e2e8f0",
            marginBottom: 4,
          }}
        >
          {lesson.title}
        </div>

        <span
          className={`badge ${lesson.tagClass} tour-lesson-tag`}
          style={{ display: "inline-block", marginBottom: 16 }}
        >
          {lesson.tag}
        </span>

        <div
          className="tour-body"
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 24,
          }}
        >
          <div
            className="tour-text"
            style={{
              fontSize: "0.88rem",
              color: "#94a3b8",
              lineHeight: 1.8,
            }}
            dangerouslySetInnerHTML={{ __html: lesson.text }}
          />

          <div
            className="tour-visual"
            style={{
              background: "#1e293b",
              border: "1px solid #2d3748",
              borderRadius: 10,
              padding: 16,
              minHeight: 200,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <LessonVisual lesson={lesson} />
          </div>
        </div>

        {/* Insight box */}
        <div
          className="tour-insight"
          style={{
            background: "linear-gradient(135deg, rgba(0,212,255,0.08), rgba(118,255,3,0.06))",
            border: "1px solid rgba(0,212,255,0.25)",
            borderRadius: 8,
            padding: "14px 18px",
            marginTop: 20,
          }}
        >
          <div
            className="tour-insight-label"
            style={{
              fontSize: "0.65rem",
              textTransform: "uppercase",
              letterSpacing: "0.1em",
              color: "#00d4ff",
              marginBottom: 4,
              fontWeight: 700,
            }}
          >
            💡 Key Insight
          </div>
          <div
            className="tour-insight-text"
            style={{
              fontSize: "0.85rem",
              color: "#e2e8f0",
              lineHeight: 1.6,
            }}
          >
            {lesson.insight}
          </div>
        </div>

        {/* Navigation */}
        <div
          className="tour-nav"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginTop: 24,
          }}
        >
          <button
            className="tour-btn"
            type="button"
            disabled={currentLesson === 0}
            onClick={prevLesson}
            style={{
              background: "#1e293b",
              border: "1px solid #2d3748",
              color: currentLesson === 0 ? "#475569" : "#e2e8f0",
              padding: "10px 24px",
              borderRadius: 8,
              fontSize: "0.85rem",
              fontWeight: 600,
              cursor: currentLesson === 0 ? "default" : "pointer",
              opacity: currentLesson === 0 ? 0.3 : 1,
              transition: "all 0.2s",
            }}
          >
            ← Previous
          </button>

          <div style={{ display: "flex", gap: 8 }}>
            {currentLesson < totalLessons - 1 ? (
              <button
                className="tour-btn primary"
                type="button"
                onClick={nextLesson}
                style={{
                  background: "linear-gradient(135deg, #00d4ff, #0099cc)",
                  border: "none",
                  color: "#000",
                  padding: "10px 24px",
                  borderRadius: 8,
                  fontSize: "0.85rem",
                  fontWeight: 600,
                  cursor: "pointer",
                  transition: "all 0.2s",
                }}
              >
                Next Lesson →
              </button>
            ) : (
              <button
                className="tour-btn primary"
                type="button"
                onClick={() => {
                  markCompleted(currentLesson);
                }}
                style={{
                  background: "linear-gradient(135deg, #00d4ff, #0099cc)",
                  border: "none",
                  color: "#000",
                  padding: "10px 24px",
                  borderRadius: 8,
                  fontSize: "0.85rem",
                  fontWeight: 600,
                  cursor: "pointer",
                  transition: "all 0.2s",
                }}
              >
                🧠 Take the Quiz!
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

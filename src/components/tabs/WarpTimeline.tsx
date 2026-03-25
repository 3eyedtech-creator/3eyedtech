"use client";

import { useState, useRef, useCallback, useEffect } from "react";

const TL_CYCLES = 60;
const TL_WARPS = 12;

const STATE_COLORS = ["#1e2d45", "#00d4ff", "#fbbf24", "#4ade80", "#f87171"];

const WARP_PATTERNS: number[][] = [
  [1,1,1,2,2,2,2,2,3,1,1,1,1,2,2,2,2,3,1,1,1,1,1,2,2,2,3,1,1,1,1,1,1,2,2,2,3,1,1,1,1,1,2,2,2,3,1,1,1,1,1,1,2,2,2,3,1,1,1,1],
  [3,3,1,1,1,2,2,2,2,3,1,1,1,1,2,2,2,3,1,1,1,2,2,2,2,3,1,1,1,1,1,2,2,2,3,1,1,1,2,2,2,3,1,1,1,1,1,2,2,2,3,1,1,1,2,2,2,3,1,1],
  [2,2,3,1,1,1,1,2,2,2,2,3,1,1,1,1,1,2,2,2,3,1,1,1,2,2,2,2,3,1,1,1,1,2,2,2,3,1,1,1,2,2,2,2,3,1,1,1,1,2,2,2,3,1,1,1,2,2,2,2],
  [1,1,4,4,1,1,2,2,2,3,1,1,1,1,2,2,2,2,3,1,1,4,4,2,2,2,3,1,1,1,1,1,2,2,2,3,1,1,1,2,2,2,3,1,1,1,1,2,2,2,2,3,1,1,1,1,2,2,2,2],
  [0,3,1,1,1,1,2,2,2,2,3,1,1,1,2,2,2,3,1,1,1,1,1,2,2,2,2,3,1,1,1,1,2,2,2,3,1,1,1,1,2,2,2,3,1,1,1,2,2,2,2,3,1,1,1,1,2,2,2,3],
  [0,0,3,3,1,1,1,2,2,2,2,3,1,1,1,1,2,2,2,3,1,1,1,2,2,2,2,3,1,1,1,1,2,2,2,3,1,1,1,1,1,2,2,2,3,1,1,1,2,2,2,2,3,1,1,1,2,2,2,3],
  [0,0,0,3,1,1,1,1,1,2,2,2,3,1,1,1,1,2,2,2,2,3,1,1,1,1,2,2,2,3,1,1,1,1,2,2,2,2,3,1,1,1,2,2,2,3,1,1,1,1,2,2,2,2,3,1,1,1,1,2],
  [0,0,0,0,3,1,1,1,1,1,2,2,2,3,1,1,1,2,2,2,2,3,1,1,1,1,2,2,2,3,1,1,1,1,1,2,2,2,3,1,1,1,2,2,2,2,3,1,1,1,2,2,2,2,3,1,1,1,1,2],
  [1,2,2,2,2,3,1,1,1,1,1,2,2,2,3,1,1,1,2,2,2,2,3,1,1,1,2,2,2,3,1,1,1,1,2,2,2,2,3,1,1,1,1,2,2,2,3,1,1,1,2,2,2,2,3,1,1,1,1,2],
  [2,2,2,3,1,1,1,1,1,2,2,2,2,3,1,1,1,2,2,2,3,1,1,1,1,1,2,2,2,2,3,1,1,1,2,2,2,3,1,1,1,1,2,2,2,3,1,1,1,1,2,2,2,2,3,1,1,1,2,2],
  [3,1,1,1,2,2,2,2,3,1,1,1,1,1,2,2,2,3,1,1,1,2,2,2,2,3,1,1,1,1,2,2,2,3,1,1,1,2,2,2,2,3,1,1,1,1,1,2,2,2,3,1,1,1,1,2,2,2,2,3],
  [1,1,1,1,1,2,2,2,3,1,1,1,1,2,2,2,2,3,1,1,1,2,2,2,3,1,1,1,1,1,2,2,2,2,3,1,1,1,2,2,2,3,1,1,1,1,2,2,2,2,3,1,1,1,1,1,2,2,2,3],
];

const LEGEND_ITEMS = [
  { label: "Executing", color: "#00d4ff" },
  { label: "Mem Stall", color: "#fbbf24" },
  { label: "Ready", color: "#4ade80" },
  { label: "Idle", color: "#1e2d45" },
  { label: "Diverged", color: "#f87171" },
];

const W = 820;
const H = 320;
const LEFT_PAD = 60;
const TOP_PAD = 24;

export default function WarpTimeline() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [cycle, setCycle] = useState(0);
  const [playing, setPlaying] = useState(false);

  const drawTimeline = useCallback((upTo: number) => {
    const cvs = canvasRef.current;
    if (!cvs) return;
    const ctx = cvs.getContext("2d");
    if (!ctx) return;

    const cellW = (W - LEFT_PAD) / TL_CYCLES;
    const cellH = (H - TOP_PAD) / TL_WARPS;

    ctx.fillStyle = "#0d1117";
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = "#8b949e";
    ctx.font = "10px monospace";
    ctx.textAlign = "right";
    for (let w = 0; w < TL_WARPS; w++) {
      ctx.fillText(`Warp ${w}`, LEFT_PAD - 4, TOP_PAD + w * cellH + cellH / 2 + 3);
    }

    ctx.textAlign = "center";
    for (let c = 0; c < TL_CYCLES; c += 5) {
      ctx.fillText(`T+${c}`, LEFT_PAD + c * cellW + cellW / 2, TOP_PAD - 6);
    }

    for (let w = 0; w < TL_WARPS; w++) {
      for (let c = 0; c < upTo; c++) {
        const state = WARP_PATTERNS[w][c];
        ctx.fillStyle = STATE_COLORS[state];
        ctx.fillRect(LEFT_PAD + c * cellW, TOP_PAD + w * cellH, cellW - 1, cellH - 1);

        if (c === upTo - 1) {
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 1.5;
          ctx.strokeRect(LEFT_PAD + c * cellW, TOP_PAD + w * cellH, cellW - 1, cellH - 1);
        }
      }
    }

    if (upTo > 0) {
      const lineX = LEFT_PAD + (upTo - 1) * cellW + cellW / 2;
      ctx.setLineDash([4, 3]);
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(lineX, TOP_PAD);
      ctx.lineTo(lineX, TOP_PAD + TL_WARPS * cellH);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    const barY = H - 18;
    const barH = 14;
    if (upTo > 0) {
      const col = upTo - 1;
      let execCount = 0;
      for (let w = 0; w < TL_WARPS; w++) {
        if (WARP_PATTERNS[w][col] === 1) execCount++;
      }
      const pct = execCount / TL_WARPS;
      const barColor = pct > 0.6 ? "#4ade80" : pct > 0.3 ? "#fbbf24" : "#f87171";
      const barW = (W - LEFT_PAD) * pct;

      ctx.fillStyle = "#161b22";
      ctx.fillRect(LEFT_PAD, barY, W - LEFT_PAD, barH);
      ctx.fillStyle = barColor;
      ctx.fillRect(LEFT_PAD, barY, barW, barH);

      ctx.fillStyle = "#ffffff";
      ctx.font = "10px monospace";
      ctx.textAlign = "left";
      ctx.fillText(`Utilization: ${Math.round(pct * 100)}%`, LEFT_PAD + 4, barY + 11);
    }
  }, []);

  useEffect(() => {
    drawTimeline(cycle);
  }, [cycle, drawTimeline]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const handlePlayPause = () => {
    if (playing) {
      if (timerRef.current) clearInterval(timerRef.current);
      timerRef.current = null;
      setPlaying(false);
    } else {
      setPlaying(true);
      timerRef.current = setInterval(() => {
        setCycle((prev) => {
          if (prev >= TL_CYCLES) {
            if (timerRef.current) clearInterval(timerRef.current);
            timerRef.current = null;
            setPlaying(false);
            return prev;
          }
          return prev + 1;
        });
      }, 120);
    }
  };

  const handleReset = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = null;
    setPlaying(false);
    setCycle(0);
  };

  return (
    <div className="bg-gray-800/60 rounded-xl p-6 border border-gray-700/50">
      <h3 className="text-lg font-semibold text-cyan-400 mb-2">
        Warp Execution Timeline — Latency Hiding Visualizer
      </h3>
      <p className="text-gray-400 text-sm mb-4">
        Each row is a warp. Watch how the scheduler hides memory latency by
        switching between warps — when one stalls, another executes.
      </p>

      <div className="flex items-center gap-3 mb-4">
        <button
          onClick={handlePlayPause}
          className="run-btn px-4 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-sm font-medium transition-colors"
        >
          {playing ? "⏸ Pause" : "▶ Play"}
        </button>
        <button
          onClick={handleReset}
          className="px-4 py-1.5 rounded-lg bg-gray-700 hover:bg-gray-600 text-gray-200 text-sm font-medium transition-colors"
        >
          ↺ Reset
        </button>
      </div>

      <div className="flex flex-wrap gap-4 mb-4">
        {LEGEND_ITEMS.map((item) => (
          <div key={item.label} className="flex items-center gap-1.5 text-xs text-gray-300">
            <span
              className="inline-block w-3 h-3 rounded-sm"
              style={{ backgroundColor: item.color }}
            />
            {item.label}
          </div>
        ))}
      </div>

      <div className="overflow-x-auto rounded-lg">
        <canvas ref={canvasRef} width={W} height={H} />
      </div>

      <p className="text-gray-500 text-xs mt-3">
        Latency hiding: the GPU keeps the pipeline busy by rapidly switching
        warps so compute units are never idle waiting on memory.
      </p>
    </div>
  );
}

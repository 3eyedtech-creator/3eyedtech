"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { GPUS, KERNELS, MEMORY_TYPES, hexToRgb } from "@/lib/gpuData";
import type { GpuSpec, KernelSpec } from "@/lib/gpuData";
import CpuVsGpuTab from "@/components/tabs/CpuVsGpuTab";
import GuidedTourTab from "@/components/tabs/GuidedTourTab";
import QuizTab from "@/components/tabs/QuizTab";
import ReferenceTab from "@/components/tabs/ReferenceTab";
import WarpTimeline from "@/components/tabs/WarpTimeline";

type TabId = "overview" | "threads" | "sm" | "memory" | "perf" | "cpugpu" | "tour" | "quiz" | "ref";

const fmt = (n: number) => n.toLocaleString("en-US");

export default function GpgpuPage() {
  const [gpuId, setGpuId] = useState("h100");
  const [kernelId, setKernelId] = useState("vecadd");
  const [tab, setTab] = useState<TabId>("overview");

  const [gridX, setGridX] = useState(4);
  const [gridY, setGridY] = useState(2);
  const [blkX, setBlkX] = useState(128);
  const [blkY, setBlkY] = useState(1);
  const [selectedBlock, setSelectedBlock] = useState(0);
  const [selectedMem, setSelectedMem] = useState(0);
  const [animatingWarps, setAnimatingWarps] = useState(false);
  const [activeWarp, setActiveWarp] = useState(0);
  const animRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const g = GPUS[gpuId];
  const k = KERNELS[kernelId];

  const totalBlocks = gridX * gridY;
  const threadsPerBlock = blkX * blkY;
  const warpsPerBlock = Math.ceil(threadsPerBlock / 32);
  const totalThreads = totalBlocks * threadsPerBlock;
  const activeSMs = Math.min(totalBlocks, g.sm);

  const canvasRef = useRef<HTMLCanvasElement>(null);

  const animateWarps = useCallback(() => {
    if (animRef.current) {
      clearInterval(animRef.current);
      animRef.current = null;
      setAnimatingWarps(false);
      return;
    }
    setAnimatingWarps(true);
    let w = 0;
    const maxW = Math.min(warpsPerBlock, 8);
    animRef.current = setInterval(() => {
      w = (w + 1) % maxW;
      setActiveWarp(w);
    }, 400);
  }, [warpsPerBlock]);

  useEffect(() => {
    return () => { if (animRef.current) clearInterval(animRef.current); };
  }, []);

  useEffect(() => {
    if (animRef.current) {
      clearInterval(animRef.current);
      animRef.current = null;
      setAnimatingWarps(false);
    }
  }, [gridX, gridY, blkX, blkY]);

  const drawRoofline = useCallback((canvas: HTMLCanvasElement, gpu: GpuSpec, kern: KernelSpec) => {
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "#0d1117";
    ctx.fillRect(0, 0, W, H);

    const pad = { l: 60, r: 20, t: 20, b: 50 };
    const pw = W - pad.l - pad.r, ph = H - pad.t - pad.b;
    const logX = (v: number) => pad.l + (Math.log10(v) - (-2)) / (3 - (-2)) * pw;
    const logY = (v: number) => pad.t + ph - (Math.log10(v) - 0) / (5 - 0) * ph;

    ctx.strokeStyle = "#1a2235"; ctx.lineWidth = 1;
    for (let lx = -2; lx <= 3; lx++) {
      const x = logX(Math.pow(10, lx));
      ctx.beginPath(); ctx.moveTo(x, pad.t); ctx.lineTo(x, pad.t + ph); ctx.stroke();
      ctx.fillStyle = "#64748b"; ctx.font = "10px sans-serif"; ctx.textAlign = "center";
      ctx.fillText(lx >= 0 ? String(Math.pow(10, lx)) : `1/${Math.pow(10, -lx)}`, x, pad.t + ph + 16);
    }
    for (let ly = 0; ly <= 5; ly++) {
      const y = logY(Math.pow(10, ly));
      ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(pad.l + pw, y); ctx.stroke();
      ctx.fillStyle = "#64748b"; ctx.font = "10px sans-serif"; ctx.textAlign = "right";
      ctx.fillText(["1","10","100","1K","10K","100K"][ly], pad.l - 6, y + 3);
    }

    const peakFP32 = parseFloat(gpu.fp32) * 1000;
    const memBWNum = parseFloat(gpu.memBW.replace(",", "")) * (gpu.memBW.includes("TB") ? 1000 : 1);
    const ridgePoint = peakFP32 / memBWNum;

    ctx.beginPath(); ctx.strokeStyle = "#00d4ff"; ctx.lineWidth = 2;
    ctx.moveTo(logX(0.01), logY(0.01 * memBWNum));
    ctx.lineTo(logX(ridgePoint), logY(peakFP32)); ctx.stroke();

    ctx.beginPath(); ctx.strokeStyle = "#76ff03"; ctx.lineWidth = 2;
    ctx.moveTo(logX(ridgePoint), logY(peakFP32));
    ctx.lineTo(logX(1000), logY(peakFP32)); ctx.stroke();

    const peakFP16 = parseFloat(gpu.fp16) * 1000;
    ctx.beginPath(); ctx.strokeStyle = "#c084fc"; ctx.lineWidth = 1.5; ctx.setLineDash([4,4]);
    ctx.moveTo(logX(ridgePoint/2), logY(peakFP16));
    ctx.lineTo(logX(1000), logY(peakFP16)); ctx.stroke(); ctx.setLineDash([]);

    ctx.fillStyle = "#00d4ff"; ctx.font = "bold 11px sans-serif"; ctx.textAlign = "left";
    ctx.fillText(`Mem BW: ${gpu.memBW}`, logX(0.012), logY(0.02 * memBWNum));
    ctx.fillStyle = "#76ff03"; ctx.textAlign = "right";
    ctx.fillText(`FP32: ${gpu.fp32}`, logX(900), logY(peakFP32) - 6);
    ctx.fillStyle = "#c084fc";
    ctx.fillText(`FP16: ${gpu.fp16}`, logX(900), logY(peakFP16) - 6);

    const kernelFLOPS = kern.perf.compUtil * peakFP32;
    const kx = logX(kern.ai);
    const ky = logY(Math.max(1, kernelFLOPS));
    ctx.beginPath(); ctx.arc(kx, ky, 7, 0, Math.PI * 2);
    ctx.fillStyle = "#ff6b35"; ctx.fill();
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = "#ff6b35"; ctx.font = "bold 11px sans-serif"; ctx.textAlign = "left";
    ctx.fillText(kern.name, kx + 10, ky + 4);

    ctx.beginPath(); ctx.setLineDash([3,3]); ctx.strokeStyle = "#fbbf24"; ctx.lineWidth = 1;
    ctx.moveTo(logX(ridgePoint), pad.t); ctx.lineTo(logX(ridgePoint), pad.t + ph);
    ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = "#fbbf24"; ctx.font = "10px sans-serif"; ctx.textAlign = "center";
    ctx.fillText(`Ridge: ${ridgePoint.toFixed(1)} F/B`, logX(ridgePoint), pad.t + 14);

    ctx.fillStyle = "#94a3b8"; ctx.font = "11px sans-serif"; ctx.textAlign = "center";
    ctx.fillText("Arithmetic Intensity (FLOPs / Byte)", pad.l + pw/2, H - 8);
    ctx.save(); ctx.translate(14, pad.t + ph/2); ctx.rotate(-Math.PI/2);
    ctx.fillText("Performance (GFLOPS)", 0, 0); ctx.restore();
  }, []);

  useEffect(() => {
    if (tab === "perf" && canvasRef.current) {
      setTimeout(() => {
        if (canvasRef.current) drawRoofline(canvasRef.current, g, k);
      }, 50);
    }
  }, [tab, gpuId, kernelId, drawRoofline, g, k]);

  const blockSize = 256;
  const regsPerThread = 32;
  const sharedPerBlock = 4096;
  const maxByWarps = Math.floor(g.maxWarpsPerSM / Math.ceil(blockSize / 32));
  const maxByRegs = Math.floor(65536 / (regsPerThread * blockSize));
  const maxByShared = Math.floor(parseInt(g.sharedMemPerSM) * 1024 / sharedPerBlock);
  const maxByBlocks = g.maxBlocksPerSM;
  const actualBlocks = Math.min(maxByWarps, maxByRegs, maxByShared, maxByBlocks);
  const occupancy = (actualBlocks * Math.ceil(blockSize / 32)) / g.maxWarpsPerSM;

  const warpStates = ["exec","ready","stall","stall","ready","idle","exec","ready","stall","ready","idle","exec","ready","stall","ready","idle"] as const;
  const stateLabel: Record<string, string> = { exec: "Executing", ready: "Ready", stall: "Mem Stall", idle: "Idle" };
  const stateCls: Record<string, string> = { exec: "ws-exec", ready: "ws-ready", stall: "ws-stall", idle: "ws-idle" };
  const stateBarW: Record<string, number> = { exec: 60, ready: 0, stall: 80, idle: 0 };
  const stateBarColor: Record<string, string> = { exec: "var(--accent)", ready: "var(--green)", stall: "var(--warn)", idle: "var(--green)" };

  const pipeStages = [
    { name: "Instruction Fetch (IF)", cls: "pipe-fetch", desc: "Fetch next instruction from warp's PC" },
    { name: "Instruction Decode (ID)", cls: "pipe-decode", desc: "Decode opcode, read register operands" },
    { name: "Issue / Dispatch", cls: "pipe-issue", desc: "Issue to execution unit (FP32, INT, LSU, SFU, Tensor)" },
    { name: "Execute", cls: "pipe-exec", desc: "Perform ALU op, memory address generation, or MMA" },
    { name: "Write-back (WB)", cls: "pipe-wb", desc: "Write result to register file or cache" },
  ];

  const archHier = [
    { label: "CPU (Host)", color: "#374151", text: "CUDA API calls, memory mgmt, kernel launch", val: "1" },
    { label: "PCIe/NVLink", color: "#1e3a5f", text: "Data transfer: cudaMemcpy, unified memory", val: "↕" },
    { label: "Giga Thread Engine", color: "#1a3050", text: "Distributes blocks to SMs, tracks resources", val: "1/GPU" },
    { label: "Grid", color: "#0e3060", text: `${g.sm} blocks max in flight across SMs`, val: "N blocks" },
    { label: `SM (×${g.sm})`, color: "#0a2a5e", text: `${g.coresPerSM} CUDA cores, ${g.warpSchedulers} warp schedulers`, val: `×${g.sm}` },
    { label: "Block", color: "#082050", text: "Up to 1024 threads, shared SMEM, sync barrier", val: "≤32/SM" },
    { label: "Warp (×32 threads)", color: "#061840", text: "SIMT unit — 32 threads execute same instr", val: "32 thds" },
    { label: "Thread (CUDA Core)", color: "#040f28", text: "FP32/INT32 unit + registers", val: "scalar" },
  ];

  const memWidths = [58, 66, 74, 82, 90, 97];

  const coalScenarios = [
    { label: "✓ Coalesced (stride-1)", good: true, cells: Array.from({length: 16}, () => true), tx: "1 transaction" },
    { label: "✗ Strided (stride-2)", good: false, cells: Array.from({length: 16}, (_, i) => i % 2 === 0), tx: "8–16 transactions" },
    { label: "✗ Random access", good: false, cells: Array.from({length: 16}, (_, i) => i < 3), tx: "8–16 transactions" },
  ];

  const cheatRows = [
    ["Registers","On-chip","Thread","R/W","Kernel","1 cy","256KB/SM","Automatic (compiler)"],
    ["Shared Mem","On-chip","Block","R/W","Kernel","4 cy","48–228KB","__shared__"],
    ["L1 Cache","On-chip","SM","R-auto","Kernel","4-8 cy","16-128KB","Automatic"],
    ["L2 Cache","On-chip","GPU","R-auto","Session","40 cy","6-72MB","Automatic"],
    ["Global Mem","HBM/GDDR","All","R/W","App","400-800 cy","24-80GB","cudaMalloc"],
    ["Constant","DRAM+cache","All","R-only","App","1 cy (hit)","64KB","__constant__"],
    ["Texture","DRAM+cache","All","R-only","App","~100 cy (miss)","Global","tex2D<>()"],
    ["Local Mem","DRAM (spill)","Thread","R/W","Kernel","400-800 cy","512KB/thd","Automatic (spill)"],
  ];

  const perfMetrics = [
    { title: "Occupancy", val: `${(k.perf.occupancy*100).toFixed(0)}%`, num: k.perf.occupancy, color: "var(--accent2)", desc: "Active warps / max warps" },
    { title: "Memory Utilization", val: `${(k.perf.memUtil*100).toFixed(0)}%`, num: k.perf.memUtil, color: "var(--accent)", desc: "Memory BW used vs peak" },
    { title: "Compute Utilization", val: `${(k.perf.compUtil*100).toFixed(0)}%`, num: k.perf.compUtil, color: "var(--accent3)", desc: "SM compute units busy %" },
    { title: "L2 Hit Rate", val: `${(k.perf.l2Hit*100).toFixed(0)}%`, num: k.perf.l2Hit, color: "var(--accent4)", desc: "L2 cache hit ratio" },
    { title: "Arith. Intensity", val: `${k.ai.toFixed(3)} F/B`, num: Math.min(k.ai / 20, 1), color: "var(--warn)", desc: "FLOPs per byte (higher=better)" },
    { title: "Bound By", val: k.ai < 1 ? "Memory" : "Compute", num: 0.9, color: k.ai < 1 ? "var(--red)" : "var(--green)", desc: "Primary performance limiter" },
  ];

  const doTips = [
    "Use 128–512 threads per block for most kernels",
    "Coalesce global memory accesses (stride-1)",
    "Use shared memory to cache reused data",
    "Use __restrict__ for non-aliased pointers",
    "Profile with Nsight Compute before optimizing",
    "Use async memory copies (cudaMemcpyAsync)",
    "Prefetch data with __builtin_prefetch or L2 hints",
  ];
  const avoidTips = [
    "Warp divergence (if/else based on threadIdx)",
    "Uncoalesced/strided global memory access",
    "Excessive shared memory bank conflicts",
    "Too many registers per thread (spilling)",
    "CPU-GPU synchronization inside loops",
    "Kernel launches with very small grids",
    "Atomic operations on heavily contended addresses",
  ];

  const occRows = [
    { label: "Max blocks (warp limit)", val: maxByWarps, color: "var(--accent)" },
    { label: "Max blocks (register limit)", val: maxByRegs, color: "var(--warn)" },
    { label: "Max blocks (shared mem limit)", val: maxByShared, color: "var(--accent2)" },
    { label: "Max blocks (block count limit)", val: maxByBlocks, color: "var(--accent3)" },
    { label: "→ Active blocks/SM (min)", val: actualBlocks, color: "var(--text)", bold: true },
    { label: "→ Occupancy", val: `${(occupancy*100).toFixed(0)}%`, color: occupancy > 0.6 ? "var(--green)" : "var(--warn)", bold: true },
  ];

  const m = MEMORY_TYPES[selectedMem];

  return (
    <>
      {/* HEADER */}
      <div className="header">
        <div className="logo">
          <Link href="/" className="back-home-link" title="Back to 3eyedtech Home">
            <span className="back-arrow">←</span>
          </Link>
          <div className="logo-icon">⚡</div>
          <div>
            <h1>GPGPU Architecture Explorer</h1>
            <p>Interactive CUDA &amp; GPU Architecture Learning Tool</p>
          </div>
        </div>
        <div className="selectors">
          <div className="sel-group">
            <label>Select GPU</label>
            <select value={gpuId} onChange={e => setGpuId(e.target.value)}>
              {Object.values(GPUS).map(gpu => (
                <option key={gpu.id} value={gpu.id}>{gpu.name} ({gpu.memory})</option>
              ))}
            </select>
          </div>
          <div className="sel-group">
            <label>Kernel / Computation</label>
            <select value={kernelId} onChange={e => setKernelId(e.target.value)}>
              {Object.values(KERNELS).map(kern => (
                <option key={kern.id} value={kern.id}>{kern.name}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* TABS */}
      <div className="nav-tabs">
        {([
          ["overview","🖥","GPU Overview"],
          ["threads","⚙️","Thread Hierarchy"],
          ["sm","🔬","SM Architecture"],
          ["memory","💾","Memory Hierarchy"],
          ["perf","📊","Performance"],
          ["cpugpu","⚡","CPU vs GPU"],
          ["tour","🎓","Guided Tour"],
          ["quiz","🧠","Quiz"],
          ["ref","📖","Reference"],
        ] as [TabId, string, string][]).map(([id, icon, label]) => (
          <button key={id} className={`nav-tab ${tab === id ? "active" : ""}`} onClick={() => setTab(id)} type="button"><span className="tab-icon">{icon}</span> {label}</button>
        ))}
      </div>

      <div className="main-content">
        {/* ===== OVERVIEW ===== */}
        {tab === "overview" && (
          <>
            <div className="gpu-hero">
              <div className="gpu-chip">
                <div className="gpu-chip-label">CUDA</div>
                <div className="gpu-chip-cores">{fmt(g.cudaCores)}</div>
              </div>
              <div className="gpu-info">
                <div className="gpu-name">{g.name}</div>
                <div className="gpu-arch">{g.arch}</div>
                <div className="gpu-desc">{g.desc}</div>
              </div>
              <div>
                <div className="stat-grid">
                  {[{v:g.sm,l:"SMs"},{v:g.coresPerSM,l:"Cores/SM"},{v:g.memory,l:"Memory"},{v:g.memBW,l:"Mem BW"},{v:g.fp32,l:"FP32"},{v:g.fp16,l:"FP16"},{v:g.l2,l:"L2 Cache"},{v:g.tdp,l:"TDP"}].map(s => (
                    <div key={s.l} className="stat"><div className="stat-val">{s.v}</div><div className="stat-label">{s.l}</div></div>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid-2">
              <div className="card">
                <div className="card-title">GPU Architecture Hierarchy</div>
                <div className="arch-diagram">
                  {archHier.map((h, i) => (
                    <div key={h.label}>
                      <div className="arch-level">
                        <div className="arch-label">{h.label}</div>
                        <div className="arch-bar-wrap">
                          <div className="arch-bar" style={{background: h.color}} title={h.text}>
                            <span className="arch-bar-text">{h.text}</span>
                            <span className="arch-bar-val badge badge-cyan">{h.val}</span>
                          </div>
                        </div>
                      </div>
                      {i < archHier.length - 1 && <div className="arch-arrow">▼</div>}
                    </div>
                  ))}
                </div>
                <div className="note"><strong>How it works:</strong> The <em>Giga Thread Engine</em> distributes blocks across all SMs. Each SM runs multiple blocks concurrently, limited by register &amp; shared memory.</div>
              </div>
              <div className="card">
                <div className="card-title">CUDA Core &amp; SM Breakdown</div>
                <div className="stat-grid" style={{marginBottom: 12}}>
                  {[{v:g.sm,l:"Streaming Multiprocessors",c:"var(--accent)"},{v:g.coresPerSM,l:"CUDA Cores / SM",c:"var(--accent2)"},{v:g.warpSchedulers,l:"Warp Schedulers / SM",c:"var(--accent3)"},{v:Math.round(g.tensorCores/g.sm),l:"Tensor Cores / SM",c:"var(--accent4)"},{v:g.maxWarpsPerSM,l:"Max Warps / SM",c:"var(--warn)"},{v:g.sharedMemPerSM,l:"Shared Mem / SM",c:"var(--green)"}].map(s => (
                    <div key={s.l} className="stat"><div className="stat-val" style={{color:s.c}}>{s.v}</div><div className="stat-label">{s.l}</div></div>
                  ))}
                </div>
                <div className="formula">SM Throughput = {g.coresPerSM} cores × frequency × IPC <span>Total FP32 = {g.fp32} across all {g.sm} SMs</span></div>
                <div className="note note-green"><strong>Key insight:</strong> An SM (Streaming Multiprocessor) is the fundamental compute unit. Each has CUDA cores, warp schedulers, tensor cores, and shared memory.</div>
              </div>
            </div>

            <div className="card">
              <div className="card-title">Selected Kernel: CUDA Code Preview</div>
              <pre>{k.code}</pre>
              <div className="note note-warn"><strong>{k.note}</strong></div>
            </div>
          </>
        )}

        {/* ===== THREAD HIERARCHY ===== */}
        {tab === "threads" && (
          <>
            <div className="section-title">Thread Hierarchy Visualizer</div>
            <div className="section-sub">Configure your launch parameters and see exactly how the Giga Thread Engine maps your computation onto the GPU&apos;s physical resources.</div>

            <div className="card">
              <div className="card-title">Launch Configuration</div>
              <div className="hier-controls">
                <div className="ctrl-group">
                  <label>Grid Dim X <span className="ctrl-val">{gridX}</span></label>
                  <input type="range" min={1} max={16} value={gridX} onChange={e => setGridX(+e.target.value)} />
                </div>
                <div className="ctrl-group">
                  <label>Grid Dim Y <span className="ctrl-val">{gridY}</span></label>
                  <input type="range" min={1} max={8} value={gridY} onChange={e => setGridY(+e.target.value)} />
                </div>
                <div className="ctrl-group">
                  <label>Block Dim X <span className="ctrl-val">{blkX}</span></label>
                  <input type="range" min={32} max={1024} step={32} value={blkX} onChange={e => setBlkX(+e.target.value)} />
                </div>
                <div className="ctrl-group">
                  <label>Block Dim Y <span className="ctrl-val">{blkY}</span></label>
                  <input type="range" min={1} max={32} value={blkY} onChange={e => setBlkY(+e.target.value)} />
                </div>
                <button className="run-btn" type="button" onClick={animateWarps}>{animatingWarps ? "⏸ Stop" : "▶ Animate Execution"}</button>
              </div>
              <div className="formula" style={{marginTop: 12}}>
                Total Threads = gridDim.x × gridDim.y × blockDim.x × blockDim.y = <span style={{color: "var(--accent2)", fontWeight: 700, marginLeft: 4}}>{fmt(totalThreads)}</span>
                &nbsp;&nbsp;|&nbsp;&nbsp; Warps per Block = ceil(blockDim / 32) = <span style={{color: "var(--accent)", fontWeight: 700, marginLeft: 4}}>{warpsPerBlock}</span>
              </div>
            </div>

            <div className="card thread-viz">
              <div className="giga-engine">
                <div className="giga-box">🌀 Giga Thread Engine</div>
                <div style={{fontSize: "0.72rem", color: "var(--text3)", marginTop: 4}}>Dispatches blocks to available SMs — tracks resource availability (registers, shared mem, warp slots)</div>
              </div>
              <div className="giga-arrow">▼</div>
              <div className="grid-viz">
                <div className="grid-header">📐 Grid — {gridX} × {gridY} blocks <span className="badge badge-cyan">{totalBlocks} blocks</span></div>
                <div className="blocks-container">
                  {Array.from({length: Math.min(totalBlocks, 24)}).map((_, b) => {
                    const brow = Math.floor(b / gridX), bcol = b % gridX;
                    return (
                      <div key={b} className={`block-viz ${b === selectedBlock ? "selected" : ""}`} onClick={() => setSelectedBlock(b)}>
                        <div className="block-header">Block ({bcol},{brow})</div>
                        <div className="warps-container">
                          {Array.from({length: Math.min(warpsPerBlock, 8)}).map((_, w) => (
                            <div key={w} className="warp-row">
                              <div className="warp-label">Warp {w}</div>
                              <div className="thread-dots">
                                {Array.from({length: 32}).map((_, t) => (
                                  <div key={t} className={`thread-dot ${animatingWarps && w === activeWarp ? "active" : ""}`} />
                                ))}
                              </div>
                            </div>
                          ))}
                          {warpsPerBlock > 8 && <div style={{fontSize: "0.6rem", color: "var(--text3)", marginTop: 3}}>+{warpsPerBlock - 8} more warps</div>}
                        </div>
                      </div>
                    );
                  })}
                  {totalBlocks > 24 && <div style={{fontSize: "0.75rem", color: "var(--text3)", alignSelf: "center", padding: 10}}>+{totalBlocks - 24} more blocks...</div>}
                </div>
              </div>
            </div>

            <div className="grid-2">
              <div className="card">
                <div className="card-title">SM Allocation</div>
                <div style={{fontSize: "0.78rem", color: "var(--text2)"}}>Active SMs highlighted — blocks distributed round-robin across available SMs</div>
                <div className="sm-alloc-grid">
                  {Array.from({length: Math.min(g.sm, 80)}).map((_, i) => {
                    const isActive = i < activeSMs;
                    const blkCount = isActive ? Math.ceil(totalBlocks / activeSMs) : 0;
                    return (
                      <div key={i} className={`sm-box ${isActive ? "busy" : ""}`} title={`SM ${i}${isActive ? `: ${blkCount} block(s)` : ": idle"}`}>
                        <div style={{fontWeight: 700, fontSize: "0.65rem"}}>SM{i}</div>
                        <div style={{fontSize: "0.55rem"}}>{isActive ? `${blkCount}blk` : "idle"}</div>
                      </div>
                    );
                  })}
                  {g.sm > 80 && <div className="sm-box" style={{color: "var(--text3)", fontSize: "0.6rem", width: "auto", padding: "0 8px"}}>+{g.sm - 80} more</div>}
                </div>
                <div style={{marginTop: 6, fontSize: "0.72rem", color: "var(--text2)"}}>{activeSMs}/{g.sm} SMs active for {totalBlocks} blocks</div>
                <div className="note"><strong>Block-to-SM mapping:</strong> The Giga Thread Engine assigns blocks to SMs based on available resources. Multiple blocks can run on a single SM simultaneously (occupancy).</div>
              </div>
              <div className="card">
                <div className="card-title">Warp Mechanics</div>
                <div className="note note-green" style={{marginTop: 0}}><strong>What is a Warp?</strong> A warp is a group of exactly 32 threads that execute the same instruction simultaneously (SIMT — Single Instruction Multiple Threads). The warp is the fundamental scheduling unit of the GPU.</div>
                <div style={{marginTop: 12, fontSize: "0.82rem", color: "var(--text2)"}}>Warp divergence example:</div>
                <pre style={{marginTop: 8, fontSize: "0.72rem"}}>{`// Threads in same warp take different paths → DIVERGENCE
if (threadIdx.x % 2 == 0) {
  doWorkA(); // 16 threads run, 16 masked off
} else {
  doWorkB(); // 16 threads run, 16 masked off
}
// Result: 2x serialization, ~50% efficiency`}</pre>
                <div className="note note-warn"><strong>Avoid divergence!</strong> When threads in a warp execute different branches, the GPU serializes them. Design kernels so all 32 threads in a warp take the same path.</div>
              </div>
            </div>
          </>
        )}

        {/* ===== SM ARCHITECTURE ===== */}
        {tab === "sm" && (
          <>
            <div className="section-title">Streaming Multiprocessor (SM) Deep Dive</div>
            <div className="section-sub">Each SM is a self-contained compute engine. Understanding what&apos;s inside an SM explains occupancy, latency hiding, and how to write efficient kernels.</div>

            <div className="card">
              <div className="card-title">SM Specifications — {g.name}</div>
              <div className="stat-grid">
                {[{v:g.coresPerSM,l:"CUDA Cores",c:"var(--accent)"},{v:Math.round(g.tensorCores/g.sm),l:"Tensor Cores",c:"var(--accent4)"},{v:g.warpSchedulers,l:"Warp Schedulers",c:"var(--accent2)"},{v:"65,536",l:"Registers (32-bit)",c:"var(--warn)"},{v:g.sharedMemPerSM,l:"Shared Mem / L1",c:"var(--green)"},{v:g.maxWarpsPerSM,l:"Max Concurrent Warps",c:"var(--accent3)"},{v:g.maxBlocksPerSM,l:"Max Blocks/SM",c:"var(--accent)"},{v:g.maxWarpsPerSM*32,l:"Max Threads/SM",c:"var(--text)"}].map(s => (
                  <div key={s.l} className="stat"><div className="stat-val" style={{color: s.c}}>{s.v}</div><div className="stat-label">{s.l}</div></div>
                ))}
              </div>
            </div>

            <div className="grid-2" style={{marginTop: 20}}>
              <div className="card">
                <div className="card-title">Warp Schedulers &amp; Instruction Pipeline</div>
                <div style={{fontSize: "0.78rem", color: "var(--text2)", marginBottom: 10}}>Each SM has {g.warpSchedulers} warp schedulers, each capable of issuing 1 instruction/clock. This allows hiding memory latency by switching between warps.</div>
                <div className="warp-scheduler">
                  {warpStates.map((st, i) => (
                    <div key={i} className="warp-sched-row">
                      <span style={{color: "var(--text3)", width: 60, fontSize: "0.7rem"}}>Warp {i}</span>
                      <div className={`warp-state ${stateCls[st]}`}>{stateLabel[st]}</div>
                      <div style={{flex: 1, height: 4, borderRadius: 2, background: "var(--bg)", overflow: "hidden", marginLeft: 8}}>
                        <div style={{height: "100%", width: `${stateBarW[st]}%`, background: stateBarColor[st], borderRadius: 2, transition: "width 0.3s"}} />
                      </div>
                      {st === "stall" && <span style={{fontSize: "0.62rem", color: "var(--warn)", marginLeft: 6}}>↓ mem wait</span>}
                      {st === "exec" && <span style={{fontSize: "0.62rem", color: "var(--accent)", marginLeft: 6}}>↑ scheduled</span>}
                    </div>
                  ))}
                </div>
                <div className="note"><strong>Latency hiding:</strong> While a warp waits for memory (hundreds of cycles), the scheduler switches to another ready warp. This is called <em>occupancy</em>.</div>
              </div>
              <div className="card">
                <div className="card-title">Execution Pipeline Stages</div>
                <div style={{fontSize: "0.78rem", color: "var(--text2)", marginBottom: 10}}>Each instruction flows through these pipeline stages inside the SM:</div>
                <div style={{display: "flex", flexDirection: "column", gap: 8}}>
                  {pipeStages.map((s, i) => (
                    <div key={s.name}>
                      <div style={{display: "flex", alignItems: "center", gap: 8}}>
                        <div className={`pipeline-stage ${s.cls}`}>{s.name}</div>
                        <div style={{fontSize: "0.72rem", color: "var(--text2)"}}>{s.desc}</div>
                      </div>
                      {i < pipeStages.length - 1 && <div style={{color: "var(--text3)", fontSize: 11, marginLeft: 20}}>▼</div>}
                    </div>
                  ))}
                </div>
                <div className="note"><strong>SIMT Width:</strong> Each pipeline stage operates on 32 threads (1 warp) simultaneously. Tensor cores operate on 16×16 matrix tiles per cycle.</div>
              </div>
            </div>

            <div className="grid-2">
              <div className="card">
                <div className="card-title">Register File</div>
                <div style={{fontSize: "0.78rem", color: "var(--text2)"}}>Each SM has 65,536 32-bit registers shared among all resident threads. More registers per thread = fewer concurrent warps (lower occupancy).</div>
                <div className="register-file" style={{marginTop: 12}}>
                  {Array.from({length: 64}).map((_, i) => (
                    <div key={i} className={`reg-cell ${i < 32 ? "used" : ""}`} />
                  ))}
                </div>
                <div style={{marginTop: 8, fontSize: "0.72rem", color: "var(--text3)"}}>Each cell = 256 registers. Highlighted = in use by current block.</div>
                <div className="formula">Max threads = 65536 registers ÷ registers_per_thread <span>(e.g., 32 regs/thread → 2048 max threads)</span></div>
                <div className="note note-warn"><strong>Register spilling:</strong> If a kernel uses too many registers, the compiler spills them to local memory (slow global memory). Use <code>__launch_bounds__</code> to control this.</div>
              </div>
              <div className="card">
                <div className="card-title">Shared Memory (SMEM) &amp; L1 Cache</div>
                <div style={{fontSize: "0.78rem", color: "var(--text2)"}}>Shared memory is an explicit programmer-managed cache, physically on the SM chip. All threads in a block can read/write it. ~100× faster than global memory.</div>
                <div style={{marginTop: 12, marginBottom: 8, fontSize: "0.72rem", color: "var(--text2)"}}>SM shared memory: <strong style={{color: "var(--accent2)"}}>{g.sharedMemPerSM}</strong> (configurable L1/SMEM split)</div>
                <div style={{height: 32, background: "var(--bg)", borderRadius: 6, overflow: "hidden", display: "flex", border: "1px solid var(--border)"}}>
                  <div style={{width: "60%", background: "rgba(118,255,3,0.3)", borderRight: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.65rem", fontWeight: 600, color: "var(--accent2)"}}>Shared Memory (60%)</div>
                  <div style={{width: "40%", background: "rgba(0,212,255,0.2)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.65rem", fontWeight: 600, color: "var(--accent)"}}>L1 Cache (40%)</div>
                </div>
                <pre style={{marginTop: 10, fontSize: "0.72rem"}}>{`__shared__ float tile[32][32]; // 4KB tile in SMEM
tile[threadIdx.y][threadIdx.x] = d_A[row * N + col];
__syncthreads(); // barrier — all threads must reach here
// Now read tile[...] — fast SMEM access`}</pre>
                <div className="note note-green"><strong>Bank conflicts:</strong> Shared memory has 32 banks. If multiple threads access the same bank simultaneously (except broadcast), access is serialized.</div>
              </div>
            </div>

            <WarpTimeline />

            <div className="card">
              <div className="card-title">Tensor Cores (Matrix Multiply-Accumulate Units)</div>
              <div className="grid-2" style={{marginTop: 8}}>
                <div>
                  <div style={{fontSize: "0.82rem", color: "var(--text2)", marginBottom: 10}}>Tensor Cores perform D = A×B + C in a single clock cycle on 4×4 matrix tiles (4th gen: 16×16 tiles with FP8). They deliver 10-30× more throughput than CUDA cores for matrix operations.</div>
                  <div style={{display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 10}}>
                    <span className="badge badge-purple">FP8/FP16/BF16/TF32/INT8</span>
                    <span className="badge badge-cyan">{Math.round(g.tensorCores / g.sm)} Tensor Cores/SM</span>
                    <span className="badge badge-green">D = A×B + C per clock</span>
                  </div>
                  <div style={{display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 4, maxWidth: 200}}>
                    {Array.from({length: 16}).map((_, i) => (
                      <div key={i} style={{height: 28, background: `rgba(192,132,252,${0.1 + i * 0.04})`, border: "1px solid rgba(192,132,252,0.3)", borderRadius: 3, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.55rem", color: "var(--accent4)"}}>TC{i}</div>
                    ))}
                  </div>
                  <div className="note"><strong>WMMA API:</strong> Use <code>nvcuda::wmma</code> or cuBLAS/cuDNN to leverage Tensor Cores. Matrix dimensions must be multiples of 16.</div>
                </div>
                <div>
                  <pre style={{fontSize: "0.72rem"}}>{`#include <mma.h>
using namespace nvcuda::wmma;

fragment<matrix_a, 16,16,16, half, row_major> a_frag;
fragment<matrix_b, 16,16,16, half, col_major> b_frag;
fragment<accumulator, 16,16,16, float> c_frag;

fill_fragment(c_frag, 0.0f);
load_matrix_sync(a_frag, a_ptr, 16);
load_matrix_sync(b_frag, b_ptr, 16);
mma_sync(c_frag, a_frag, b_frag, c_frag);
store_matrix_sync(c_ptr, c_frag, 16, mem_row_major);`}</pre>
                  <div className="note note-warn"><strong>Tensor Core generations:</strong> 1st (V100, FP16), 2nd (A100, BF16/TF32), 3rd (H100, FP8), 4th (Blackwell, FP4). Each gen doubles or quadruples throughput.</div>
                </div>
              </div>
            </div>
          </>
        )}

        {/* ===== MEMORY ===== */}
        {tab === "memory" && (
          <>
            <div className="section-title">GPU Memory Hierarchy</div>
            <div className="section-sub">Memory is often the bottleneck in GPU kernels. Understanding each memory type — its size, latency, bandwidth, and scope — is critical for writing fast CUDA code.</div>

            <div className="card">
              <div className="card-title">Memory Hierarchy Pyramid (click to explore)</div>
              <div className="mem-pyramid">
                {MEMORY_TYPES.map((mt, i) => (
                  <div key={mt.name}>
                    <div className={`mem-tier ${i === selectedMem ? "selected-tier" : ""}`} style={{width: `${memWidths[i]}%`, background: `rgba(${hexToRgb(mt.color)},0.15)`, border: `1.5px solid rgba(${hexToRgb(mt.color)},0.4)`, color: mt.color}} onClick={() => setSelectedMem(i)}>
                      <div className="mem-tier-label">{mt.name}</div>
                      <div className="mem-tier-stats">
                        <div className="mem-tier-stat"><div className="mem-tier-stat-val">{mt.latency}</div><div className="mem-tier-stat-label">Latency</div></div>
                        <div className="mem-tier-stat"><div className="mem-tier-stat-val">{mt.size}</div><div className="mem-tier-stat-label">Size</div></div>
                        <div className="mem-tier-stat"><div className="mem-tier-stat-val">{mt.scope}</div><div className="mem-tier-stat-label">Scope</div></div>
                      </div>
                    </div>
                    {i < MEMORY_TYPES.length - 1 && <div style={{color: "var(--text3)", fontSize: 11, textAlign: "center"}}>▼ Slower, Larger</div>}
                  </div>
                ))}
              </div>
            </div>

            <div className="card">
              <div className="card-title">Memory Type Details</div>
              <div className="grid-2">
                <div>
                  <div style={{fontSize: "1rem", fontWeight: 700, color: m.color, marginBottom: 8}}>{m.name}</div>
                  <div className="stat-grid" style={{marginBottom: 12}}>
                    <div className="stat"><div className="stat-val" style={{color: m.color}}>{m.latency}</div><div className="stat-label">Latency</div></div>
                    <div className="stat"><div className="stat-val" style={{fontSize: "0.9rem"}}>{m.bw}</div><div className="stat-label">Bandwidth</div></div>
                    <div className="stat"><div className="stat-val" style={{fontSize: "0.85rem"}}>{m.size}</div><div className="stat-label">Size</div></div>
                    <div className="stat"><div className="stat-val" style={{fontSize: "0.7rem"}}>{m.scope}</div><div className="stat-label">Scope</div></div>
                  </div>
                  <div style={{fontSize: "0.82rem", color: "var(--text2)", lineHeight: 1.7}}>{m.desc}</div>
                  <div className="note" style={{marginTop: 12}}><strong>Tips:</strong> {m.tips}</div>
                </div>
                <div>
                  <div style={{fontSize: "0.75rem", color: "var(--text3)", textTransform: "uppercase", marginBottom: 8}}>Code Example</div>
                  <pre style={{fontSize: "0.75rem"}}>{m.example}</pre>
                  <div style={{marginTop: 12}}>
                    <div style={{fontSize: "0.75rem", color: "var(--text3)", marginBottom: 6}}>Relative Speed</div>
                    <div style={{height: 10, background: "var(--bg)", borderRadius: 5, overflow: "hidden"}}>
                      <div style={{height: "100%", width: `${m.pct}%`, background: m.color, borderRadius: 5, transition: "width 0.5s"}} />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid-2">
              <div className="card">
                <div className="card-title">Memory Access Coalescing</div>
                <div style={{fontSize: "0.78rem", color: "var(--text2)", marginBottom: 8}}>When all 32 threads in a warp access consecutive memory addresses, the GPU coalesces them into 1–2 wide transactions.</div>
                <div className="coal-viz">
                  {coalScenarios.map(s => (
                    <div key={s.label} className="coal-row">
                      <div className="coal-label" style={{color: s.good ? "var(--green)" : "var(--red)"}}>{s.label}</div>
                      <div className="coal-cells">
                        {s.cells.map((hit, i) => (
                          <div key={i} className={`coal-cell ${hit ? "hit" : "miss"}`}>{hit ? "✓" : "✗"}</div>
                        ))}
                        <span style={{fontSize: "0.65rem", color: "var(--text3)", marginLeft: 6}}>{s.tx}</span>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="note"><strong>Golden rule:</strong> Thread N should access element N. Use <code>threadIdx.x + blockIdx.x * blockDim.x</code> as your base index for coalesced global memory access.</div>
              </div>
              <div className="card">
                <div className="card-title">Shared Memory Tiling (Matrix Multiply)</div>
                <div style={{fontSize: "0.78rem", color: "var(--text2)", marginBottom: 8}}>Without tiling: each element of A and B loaded N times from global memory. With tiling: loaded once into SMEM, reused TILE_SIZE times.</div>
                <div style={{display: "flex", gap: 16, alignItems: "flex-start", flexWrap: "wrap"}}>
                  {[{label: "Matrix A (tiles)", color: "rgba(0,212,255,0.3)"}, {label: "×", color: ""}, {label: "Matrix B (tiles)", color: "rgba(118,255,3,0.3)"}, {label: "=", color: ""}, {label: "C tile (computed)", color: "rgba(255,107,53,0.4)"}].map((mat) => {
                    if (mat.label === "×" || mat.label === "=") return <div key={mat.label} style={{fontSize: "1.5rem", color: "var(--text3)", marginTop: 30}}>{mat.label}</div>;
                    return (
                      <div key={mat.label}>
                        <div style={{fontSize: "0.7rem", color: "var(--text3)", marginBottom: 6}}>{mat.label}</div>
                        <div style={{display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: 2}}>
                          {Array.from({length: 36}).map((_, i) => {
                            const r = Math.floor(i / 6), c = i % 6;
                            const isTile = r < 2 && c < 2;
                            return <div key={i} style={{width: 20, height: 20, borderRadius: 2, border: "1px solid var(--border)", background: isTile ? mat.color : "var(--bg3)"}} />;
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div style={{marginTop: 8, fontSize: "0.72rem", color: "var(--text2)"}}>Highlighted 2×2 = one tile loaded into shared memory. 6×6 matrix needs 9 tile iterations.</div>
                <div className="formula">Bandwidth reduction = TILE_SIZE × (global loads without tiling / global loads with tiling) <span>e.g., 32×32 tile → 32× fewer global memory reads</span></div>
                <div className="note note-green"><strong>Rule of thumb:</strong> If a data element is used more than once in a kernel, it should live in shared memory.</div>
              </div>
            </div>

            <div className="card">
              <div className="card-title">Memory Type Cheat Sheet</div>
              <div style={{overflowX: "auto"}}>
                <table style={{width: "100%", borderCollapse: "collapse", fontSize: "0.78rem"}}>
                  <thead>
                    <tr style={{borderBottom: "1px solid var(--border)"}}>
                      {["Memory","Location","Scope","R/W","Lifetime","Latency","Size","How to Use"].map(h => (
                        <th key={h} style={{padding: "8px 12px", color: "var(--text3)", textAlign: "left", fontWeight: 600}}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {cheatRows.map((row, i) => (
                      <tr key={i} style={{borderBottom: "1px solid var(--border)", background: i % 2 ? "var(--bg2)" : "transparent"}}>
                        {row.map((cell, j) => (
                          <td key={j} style={{padding: "8px 12px", color: j === 0 ? "var(--accent)" : "var(--text2)"}}>{cell}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {/* ===== PERFORMANCE ===== */}
        {tab === "perf" && (
          <>
            <div className="section-title">Performance Analysis</div>
            <div className="section-sub">Use these metrics to understand and optimize your kernel. Most bottlenecks fall into: compute-bound, memory-bound, or latency-bound categories.</div>

            <div className="perf-metrics">
              {perfMetrics.map(pm => (
                <div key={pm.title} className="perf-card">
                  <div className="perf-card-title">{pm.title}</div>
                  <div className="perf-val" style={{color: pm.color}}>{pm.val}</div>
                  <div style={{fontSize: "0.68rem", color: "var(--text3)", marginTop: 2}}>{pm.desc}</div>
                  <div className="perf-bar-wrap"><div className="perf-bar" style={{width: `${pm.num * 100}%`, background: pm.color}} /></div>
                </div>
              ))}
            </div>

            <div className="grid-2">
              <div className="card">
                <div className="card-title">Roofline Model</div>
                <div style={{fontSize: "0.78rem", color: "var(--text2)", marginBottom: 10}}>Plots peak compute vs memory bandwidth ceiling. Your kernel&apos;s arithmetic intensity determines which limits it.</div>
                <canvas ref={canvasRef} width={500} height={300} style={{width: "100%", maxWidth: 500}} />
                <div className="note"><strong>Arithmetic Intensity (AI) = FLOPs / Bytes.</strong> If your kernel is left of the ridge point, it&apos;s memory-bound. Right of it = compute-bound. Target: maximize AI via tiling &amp; reuse.</div>
              </div>
              <div className="card">
                <div className="card-title">Occupancy Calculator</div>
                <div style={{fontSize: "0.78rem", color: "var(--text2)", marginBottom: 12}}>Occupancy = Active warps / Max warps per SM. Higher occupancy helps hide latency, but isn&apos;t always the bottleneck.</div>
                <div style={{fontSize: "0.78rem", color: "var(--text2)", marginBottom: 10}}>For blockSize=256, ~32 regs/thread, ~4KB shared mem/block on {g.name}:</div>
                <div style={{display: "flex", flexDirection: "column", gap: 6}}>
                  {occRows.map(r => (
                    <div key={r.label} style={{display: "flex", alignItems: "center", justifyContent: "space-between", padding: "5px 10px", background: "var(--bg2)", borderRadius: 4, fontSize: "0.75rem"}}>
                      <span style={{color: "var(--text2)"}}>{r.label}</span>
                      <span style={{color: r.color, fontWeight: r.bold ? 700 : 400}}>{r.val}</span>
                    </div>
                  ))}
                </div>
                <div className="formula" style={{marginTop: 10}}>Occupancy = Active Warps / Max Warps = {actualBlocks * Math.ceil(blockSize / 32)} / {g.maxWarpsPerSM} = {(occupancy * 100).toFixed(0)}%</div>
                <div className="note note-warn"><strong>Occupancy ≠ Performance.</strong> A kernel with 50% occupancy can outperform one at 100% if it has fewer memory stalls.</div>
              </div>
            </div>

            <div className="card">
              <div className="card-title">Optimization Checklist for {k.name}</div>
              <div style={{display: "flex", flexDirection: "column", gap: 6, marginTop: 8}}>
                {k.optTips.map(t => (
                  <div key={t} style={{display: "flex", alignItems: "flex-start", gap: 8, padding: "8px 12px", background: "var(--bg2)", borderRadius: 6, fontSize: "0.82rem", color: "var(--text2)"}}>
                    <span style={{color: "var(--accent2)", fontSize: 14, marginTop: 1}}>○</span>{t}
                  </div>
                ))}
              </div>
            </div>

            <div className="card">
              <div className="card-title">Key CUDA Performance Guidelines</div>
              <div className="grid-2" style={{marginTop: 8}}>
                <div>
                  <div style={{fontSize: "0.85rem", fontWeight: 600, color: "var(--accent)", marginBottom: 8}}>✅ DO</div>
                  {doTips.map(t => (
                    <div key={t} style={{display: "flex", alignItems: "flex-start", gap: 6, padding: "2px 0", fontSize: "0.82rem", color: "var(--text2)"}}><span style={{color: "var(--green)"}}>✓</span>{t}</div>
                  ))}
                </div>
                <div>
                  <div style={{fontSize: "0.85rem", fontWeight: 600, color: "var(--red)", marginBottom: 8}}>❌ AVOID</div>
                  {avoidTips.map(t => (
                    <div key={t} style={{display: "flex", alignItems: "flex-start", gap: 6, padding: "2px 0", fontSize: "0.82rem", color: "var(--text2)"}}><span style={{color: "var(--red)"}}>✗</span>{t}</div>
                  ))}
                </div>
              </div>
            </div>
          </>
        )}
        {/* ===== CPU vs GPU ===== */}
        {tab === "cpugpu" && <CpuVsGpuTab gpu={g} />}

        {/* ===== GUIDED TOUR ===== */}
        {tab === "tour" && <GuidedTourTab />}

        {/* ===== QUIZ ===== */}
        {tab === "quiz" && <QuizTab />}

        {/* ===== REFERENCE ===== */}
        {tab === "ref" && <ReferenceTab />}
      </div>
    </>
  );
}

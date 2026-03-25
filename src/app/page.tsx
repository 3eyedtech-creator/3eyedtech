"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";

const PROJECTS = [
  {
    id: "gpgpu",
    title: "GPGPU Architecture Explorer",
    subtitle: "CUDA & GPU Programming",
    description:
      "Interactive deep-dive into GPU architecture — H100, A100, RTX series. Visualize thread hierarchies, SM allocation, memory hierarchy, warp execution, and performance analysis.",
    href: "/gpgpu",
    icon: "⚡",
    tags: ["CUDA", "NVIDIA", "GPU Architecture", "Parallel Computing"],
    accent: "#00d4ff",
    status: "live" as const,
  },
  {
    id: "os-internals",
    title: "OS Internals Visualizer",
    subtitle: "Operating System Concepts",
    description:
      "Explore process scheduling, virtual memory, page tables, file systems, and concurrency primitives through interactive visualizations.",
    href: "#",
    icon: "🖥",
    tags: ["Scheduling", "Memory", "Concurrency", "File Systems"],
    accent: "#76ff03",
    status: "coming" as const,
  },
  {
    id: "networking",
    title: "Network Protocol Explorer",
    subtitle: "TCP/IP & Networking",
    description:
      "Visualize the OSI model, packet flow, TCP handshakes, DNS resolution, routing algorithms, and load balancing in real-time.",
    href: "#",
    icon: "🌐",
    tags: ["TCP/IP", "DNS", "Routing", "HTTP"],
    accent: "#ff6b35",
    status: "coming" as const,
  },
  {
    id: "distributed",
    title: "Distributed Systems Lab",
    subtitle: "Consensus & Replication",
    description:
      "Understand Raft, Paxos, consistent hashing, vector clocks, and CAP theorem through animated simulations of distributed nodes.",
    href: "#",
    icon: "🔗",
    tags: ["Raft", "Consensus", "CAP Theorem", "Replication"],
    accent: "#c084fc",
    status: "coming" as const,
  },
];

function ParticleCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId: number;
    const particles: {
      x: number;
      y: number;
      vx: number;
      vy: number;
      r: number;
      o: number;
    }[] = [];

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    for (let i = 0; i < 60; i++) {
      particles.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        vx: (Math.random() - 0.5) * 0.4,
        vy: (Math.random() - 0.5) * 0.4,
        r: Math.random() * 1.5 + 0.5,
        o: Math.random() * 0.4 + 0.1,
      });
    }

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0) p.x = canvas.width;
        if (p.x > canvas.width) p.x = 0;
        if (p.y < 0) p.y = canvas.height;
        if (p.y > canvas.height) p.y = 0;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(0,212,255,${p.o})`;
        ctx.fill();
      }

      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const dx = particles[i].x - particles[j].x;
          const dy = particles[i].y - particles[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 120) {
            ctx.beginPath();
            ctx.moveTo(particles[i].x, particles[i].y);
            ctx.lineTo(particles[j].x, particles[j].y);
            ctx.strokeStyle = `rgba(0,212,255,${0.06 * (1 - dist / 120)})`;
            ctx.lineWidth = 0.5;
            ctx.stroke();
          }
        }
      }
      animId = requestAnimationFrame(draw);
    };
    draw();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="landing-particles"
      aria-hidden="true"
    />
  );
}

export default function LandingPage() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <div className="landing-root">
      <ParticleCanvas />

      {/* Hero */}
      <header className="landing-hero">
        <div className="landing-brand">
          <div className="landing-logo">
            <div className="landing-eye" />
            <div className="landing-eye" />
            <div className="landing-eye landing-eye--third" />
          </div>
          <h1 className="landing-title">
            3eyed<span className="landing-title-accent">tech</span>
          </h1>
        </div>
        <p className="landing-tagline">
          See technology from every angle.
          <br />
          <span className="landing-tagline-sub">
            Interactive visualizations that make complex systems intuitive.
          </span>
        </p>
        <div className="landing-hero-bar" />
      </header>

      {/* Projects grid */}
      <main className="landing-main">
        <div className="landing-section-header">
          <h2 className="landing-section-title">Explorations</h2>
          <p className="landing-section-sub">
            Click a card to dive into an interactive learning experience
          </p>
        </div>
        <div
          className={`landing-grid ${mounted ? "landing-grid--visible" : ""}`}
        >
          {PROJECTS.map((p, i) => (
            <Link
              href={p.href}
              key={p.id}
              className={`landing-card ${p.status === "coming" ? "landing-card--coming" : ""}`}
              style={
                {
                  "--card-accent": p.accent,
                  "--card-delay": `${i * 100}ms`,
                } as React.CSSProperties
              }
            >
              <div className="landing-card-glow" />
              <div className="landing-card-inner">
                <div className="landing-card-head">
                  <span className="landing-card-icon">{p.icon}</span>
                  {p.status === "live" ? (
                    <span className="landing-card-badge landing-card-badge--live">
                      LIVE
                    </span>
                  ) : (
                    <span className="landing-card-badge landing-card-badge--coming">
                      COMING SOON
                    </span>
                  )}
                </div>
                <h3 className="landing-card-title">{p.title}</h3>
                <p className="landing-card-subtitle">{p.subtitle}</p>
                <p className="landing-card-desc">{p.description}</p>
                <div className="landing-card-tags">
                  {p.tags.map((t) => (
                    <span key={t} className="landing-card-tag">
                      {t}
                    </span>
                  ))}
                </div>
                {p.status === "live" && (
                  <div className="landing-card-cta">
                    Explore Now <span className="landing-card-arrow">→</span>
                  </div>
                )}
              </div>
            </Link>
          ))}
        </div>
      </main>

      {/* Footer */}
      <footer className="landing-footer">
        <div className="landing-footer-inner">
          <span className="landing-footer-brand">3eyedtech</span>
          <span className="landing-footer-sep">·</span>
          <span className="landing-footer-copy">
            Learning technology through visualization
          </span>
        </div>
      </footer>
    </div>
  );
}

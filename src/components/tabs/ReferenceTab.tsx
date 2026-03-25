"use client";

import { useMemo, useState } from "react";
import { REF_DATA, REF_CATS, type RefEntry } from "@/lib/refData";

const TYPE_BADGE_STYLES: Record<string, React.CSSProperties> = {
  var: {
    background: "rgba(0,212,255,0.12)",
    color: "var(--accent)",
    border: "1px solid rgba(0,212,255,0.25)",
  },
  qual: {
    background: "rgba(192,132,252,0.12)",
    color: "var(--accent4)",
    border: "1px solid rgba(192,132,252,0.25)",
  },
  func: {
    background: "rgba(118,255,3,0.1)",
    color: "var(--accent2)",
    border: "1px solid rgba(118,255,3,0.2)",
  },
  mem: {
    background: "rgba(251,191,36,0.1)",
    color: "var(--warn)",
    border: "1px solid rgba(251,191,36,0.2)",
  },
  sync: {
    background: "rgba(248,113,113,0.1)",
    color: "var(--red)",
    border: "1px solid rgba(248,113,113,0.2)",
  },
  pat: {
    background: "rgba(255,107,53,0.12)",
    color: "var(--accent3)",
    border: "1px solid rgba(255,107,53,0.25)",
  },
  term: {
    background: "rgba(100,116,139,0.15)",
    color: "var(--text2)",
    border: "1px solid rgba(100,116,139,0.25)",
  },
};

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function highlightText(text: string, query: string): string {
  if (!query) return text;
  const re = new RegExp(`(${escapeRegex(query)})`, "gi");
  return text.replace(
    re,
    '<mark style="background:rgba(0,212,255,0.25);color:var(--accent);border-radius:2px;padding:0 2px">$1</mark>'
  );
}

export default function ReferenceTab() {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCat, setActiveCat] = useState("All");

  const filtered = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return REF_DATA.filter((r) => {
      if (activeCat !== "All" && r.cat !== activeCat) return false;
      if (!q) return true;
      return (
        r.name.toLowerCase().includes(q) ||
        r.desc.toLowerCase().includes(q) ||
        r.cat.toLowerCase().includes(q) ||
        r.tip.toLowerCase().includes(q) ||
        r.code.toLowerCase().includes(q)
      );
    });
  }, [searchQuery, activeCat]);

  const q = searchQuery.trim();

  return (
    <>
      <div style={{ fontSize: "1.1rem", fontWeight: 700, marginBottom: 4 }}>
        CUDA &amp; GPGPU Quick Reference
      </div>
      <div
        style={{
          fontSize: "0.82rem",
          color: "var(--text2)",
          marginBottom: 20,
          lineHeight: 1.6,
        }}
      >
        Searchable glossary of every term, built-in variable, qualifier,
        function, and pattern you&apos;ll encounter in CUDA programming. Click
        any category to filter.
      </div>

      {/* Search bar */}
      <div
        style={{
          display: "flex",
          gap: 10,
          alignItems: "center",
          marginBottom: 20,
        }}
      >
        <div style={{ position: "relative", flex: 1 }}>
          <span
            style={{
              position: "absolute",
              left: 12,
              top: "50%",
              transform: "translateY(-50%)",
              color: "var(--text3)",
              fontSize: 14,
              pointerEvents: "none",
            }}
          >
            🔍
          </span>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search terms, functions, variables..."
            style={{
              width: "100%",
              background: "var(--bg3)",
              border: "1px solid var(--border)",
              color: "var(--text)",
              padding: "10px 16px 10px 38px",
              borderRadius: 8,
              fontSize: "0.88rem",
              outline: "none",
            }}
          />
        </div>
        <span
          style={{
            fontSize: "0.75rem",
            color: "var(--text3)",
            whiteSpace: "nowrap",
          }}
        >
          {filtered.length} item{filtered.length !== 1 ? "s" : ""}
        </span>
      </div>

      {/* Category filter tabs */}
      <div
        style={{
          display: "flex",
          gap: 6,
          flexWrap: "wrap",
          marginBottom: 20,
        }}
      >
        {REF_CATS.map((c) => {
          const isActive = c === activeCat;
          const count =
            c === "All"
              ? REF_DATA.length
              : REF_DATA.filter((r) => r.cat === c).length;
          return (
            <button
              key={c}
              type="button"
              onClick={() => setActiveCat(c)}
              style={{
                padding: "6px 14px",
                borderRadius: 20,
                fontSize: "0.78rem",
                fontWeight: 600,
                cursor: "pointer",
                border: isActive
                  ? "1px solid var(--accent)"
                  : "1px solid var(--border)",
                background: isActive
                  ? "rgba(0,212,255,0.12)"
                  : "var(--bg3)",
                color: isActive ? "var(--accent)" : "var(--text2)",
                transition: "all 0.2s",
              }}
            >
              {c}
              <span
                style={{
                  opacity: 0.6,
                  fontWeight: 400,
                  marginLeft: 4,
                }}
              >
                ({count})
              </span>
            </button>
          );
        })}
      </div>

      {/* Cards grid */}
      {filtered.length === 0 ? (
        <div
          style={{
            textAlign: "center",
            padding: "60px 20px",
            color: "var(--text3)",
            fontSize: "0.9rem",
          }}
        >
          No results for &ldquo;
          <strong>{q}</strong>
          &rdquo;.
          <br />
          Try a different search term or select All categories.
        </div>
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(340px, 1fr))",
            gap: 12,
          }}
        >
          {filtered.map((r) => (
            <RefCard key={r.name} entry={r} query={q} />
          ))}
        </div>
      )}
    </>
  );
}

function RefCard({ entry, query }: { entry: RefEntry; query: string }) {
  const [hovered, setHovered] = useState(false);
  const badgeStyle = TYPE_BADGE_STYLES[entry.type] ?? TYPE_BADGE_STYLES.term;

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        background: "var(--bg2)",
        border: hovered
          ? "1px solid var(--accent)"
          : "1px solid var(--border)",
        borderRadius: 10,
        padding: 16,
        transition: "border-color 0.2s",
      }}
    >
      {/* Header */}
      <div
        style={{
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "space-between",
          gap: 8,
          marginBottom: 8,
        }}
      >
        <div
          style={{
            fontFamily: "'Courier New', monospace",
            fontSize: "0.95rem",
            fontWeight: 700,
            color: "var(--accent)",
            lineHeight: 1.3,
          }}
          dangerouslySetInnerHTML={{
            __html: query ? highlightText(entry.name, query) : entry.name,
          }}
        />
        <span
          style={{
            fontSize: "0.62rem",
            fontWeight: 700,
            padding: "2px 7px",
            borderRadius: 10,
            whiteSpace: "nowrap",
            flexShrink: 0,
            marginTop: 2,
            ...badgeStyle,
          }}
        >
          {entry.cat}
        </span>
      </div>

      {/* Description */}
      <div
        style={{
          fontSize: "0.79rem",
          color: "var(--text2)",
          lineHeight: 1.6,
          marginBottom: 8,
        }}
        dangerouslySetInnerHTML={{
          __html: query ? highlightText(entry.desc, query) : entry.desc,
        }}
      />

      {/* Code block */}
      {entry.code && (
        <pre
          style={{
            background: "#0d1117",
            border: "1px solid var(--border)",
            borderRadius: 5,
            padding: "7px 10px",
            fontFamily: "'Courier New', monospace",
            fontSize: "0.72rem",
            color: "#c9d1d9",
            lineHeight: 1.6,
            whiteSpace: "pre",
            overflowX: "auto",
            margin: 0,
          }}
        >
          {entry.code}
        </pre>
      )}

      {/* Tip */}
      {entry.tip && (
        <div
          style={{
            fontSize: "0.72rem",
            color: "var(--text3)",
            marginTop: 7,
            borderTop: "1px solid var(--border)",
            paddingTop: 7,
            lineHeight: 1.5,
          }}
          dangerouslySetInnerHTML={{
            __html: `💡 ${entry.tip}`,
          }}
        />
      )}
    </div>
  );
}

"use client";

import { useState, useEffect, useCallback } from "react";
import { QUIZ_QUESTIONS, QuizQuestion } from "@/lib/quizData";

function shuffleArray<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const LETTERS = ["A", "B", "C", "D"];

const styles = {
  header: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 20,
  } as React.CSSProperties,
  score: {
    fontSize: "1.2rem",
    fontWeight: 700,
    color: "#00d4ff",
  } as React.CSSProperties,
  progressWrap: {
    flex: 1,
    margin: "0 20px",
    height: 6,
    background: "#1e2a3a",
    borderRadius: 3,
    overflow: "hidden" as const,
  } as React.CSSProperties,
  progressFill: {
    height: "100%",
    background: "linear-gradient(90deg, #00d4ff, #7cff00)",
    borderRadius: 3,
    transition: "width 0.3s",
  } as React.CSSProperties,
  qNum: {
    fontSize: "0.72rem",
    color: "#6b7a8d",
  } as React.CSSProperties,
  questionCard: {
    background: "#0f1923",
    border: "1px solid #1e2a3a",
    borderRadius: 12,
    padding: 24,
    marginBottom: 16,
  } as React.CSSProperties,
  qTag: {
    display: "inline-block",
    marginBottom: 12,
    padding: "3px 10px",
    fontSize: "0.7rem",
    fontWeight: 600,
    borderRadius: 999,
    background: "rgba(0,212,255,0.12)",
    color: "#00d4ff",
    border: "1px solid rgba(0,212,255,0.25)",
  } as React.CSSProperties,
  qText: {
    fontSize: "1rem",
    fontWeight: 600,
    color: "#e0e6ed",
    lineHeight: 1.6,
    marginBottom: 20,
  } as React.CSSProperties,
  options: {
    display: "flex",
    flexDirection: "column" as const,
    gap: 10,
  } as React.CSSProperties,
  opt: {
    background: "#1e2a3a",
    borderWidth: "1.5px",
    borderStyle: "solid",
    borderColor: "#2a3a4e",
    borderRadius: 8,
    padding: "12px 16px",
    cursor: "pointer",
    fontSize: "0.85rem",
    color: "#8899aa",
    transition: "all 0.2s",
    display: "flex",
    alignItems: "center",
    gap: 10,
    userSelect: "none" as const,
  } as React.CSSProperties,
  optLetter: {
    width: 24,
    height: 24,
    borderRadius: "50%",
    border: "1.5px solid currentColor",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "0.7rem",
    fontWeight: 700,
    flexShrink: 0,
  } as React.CSSProperties,
  explanation: {
    background: "rgba(0,212,255,0.06)",
    borderWidth: "1px 1px 1px 3px",
    borderStyle: "solid",
    borderColor: "rgba(0,212,255,0.2) rgba(0,212,255,0.2) rgba(0,212,255,0.2) #00d4ff",
    borderRadius: 6,
    padding: "14px 16px",
    fontSize: "0.82rem",
    color: "#8899aa",
    lineHeight: 1.7,
    marginTop: 12,
  } as React.CSSProperties,
  nextBtn: {
    background: "linear-gradient(135deg, #00d4ff, #0099cc)",
    border: "none",
    color: "#000",
    padding: "10px 28px",
    borderRadius: 8,
    fontSize: "0.9rem",
    fontWeight: 700,
    cursor: "pointer",
    marginTop: 14,
    transition: "all 0.2s",
  } as React.CSSProperties,
  results: {
    textAlign: "center" as const,
    padding: 40,
  } as React.CSSProperties,
  finalScore: {
    fontSize: "3rem",
    fontWeight: 900,
    margin: "16px 0",
  } as React.CSSProperties,
  grade: {
    fontSize: "1rem",
    color: "#8899aa",
    marginBottom: 24,
  } as React.CSSProperties,
  retryBtn: {
    background: "linear-gradient(135deg, #7cff00, #5cb800)",
    border: "none",
    color: "#000",
    padding: "12px 32px",
    borderRadius: 8,
    fontSize: "0.95rem",
    fontWeight: 700,
    cursor: "pointer",
    transition: "all 0.2s",
  } as React.CSSProperties,
};

function getOptStyle(
  idx: number,
  answered: boolean,
  selectedOption: number | null,
  correctAns: number,
  hovered: boolean
): React.CSSProperties {
  const base = { ...styles.opt };

  if (answered) {
    base.cursor = "default";
    if (idx === correctAns) {
      return {
        ...base,
        borderColor: "#4ade80",
        background: "rgba(74,222,128,0.12)",
        color: "#4ade80",
      };
    }
    if (idx === selectedOption && idx !== correctAns) {
      return {
        ...base,
        borderColor: "#f87171",
        background: "rgba(248,113,113,0.1)",
        color: "#f87171",
      };
    }
    return base;
  }

  if (idx === selectedOption) {
    return {
      ...base,
      borderColor: "#00d4ff",
      background: "rgba(0,212,255,0.1)",
      color: "#e0e6ed",
    };
  }

  if (hovered) {
    return {
      ...base,
      borderColor: "#00d4ff",
      color: "#e0e6ed",
      background: "rgba(0,212,255,0.06)",
    };
  }

  return base;
}

export default function QuizTab() {
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [currentQ, setCurrentQ] = useState(0);
  const [score, setScore] = useState(0);
  const [answered, setAnswered] = useState(false);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [showResults, setShowResults] = useState(false);
  const [hoveredOpt, setHoveredOpt] = useState<number | null>(null);

  const initQuiz = useCallback(() => {
    setQuestions(shuffleArray(QUIZ_QUESTIONS));
    setCurrentQ(0);
    setScore(0);
    setAnswered(false);
    setSelectedOption(null);
    setShowResults(false);
  }, []);

  useEffect(() => {
    initQuiz();
  }, [initQuiz]);

  const answerQuiz = (idx: number) => {
    if (answered) return;
    setAnswered(true);
    setSelectedOption(idx);
    if (idx === questions[currentQ].ans) {
      setScore((s) => s + 1);
    }
  };

  const nextQuestion = () => {
    if (currentQ >= questions.length - 1) {
      setShowResults(true);
      return;
    }
    setCurrentQ((c) => c + 1);
    setAnswered(false);
    setSelectedOption(null);
    setHoveredOpt(null);
  };

  if (questions.length === 0) return null;

  const total = questions.length;
  const q = questions[currentQ];
  const progressPct = showResults ? 100 : (currentQ / total) * 100;

  if (showResults) {
    const pct = score / total;
    const grade =
      pct >= 0.9
        ? "🏆 Expert"
        : pct >= 0.75
          ? "⭐ Advanced"
          : pct >= 0.6
            ? "📈 Intermediate"
            : "📚 Keep Learning";
    const msg =
      pct >= 0.9
        ? "Outstanding! You really know your GPU architecture."
        : pct >= 0.75
          ? "Great job! A few more practice rounds and you'll be an expert."
          : pct >= 0.6
            ? "Good start! Review the Guided Tour lessons you got wrong."
            : "Keep studying — revisit the Guided Tour and try again!";
    const scoreColor =
      pct >= 0.75 ? "#4ade80" : pct >= 0.5 ? "#facc15" : "#f87171";

    return (
      <div>
        <div style={styles.header}>
          <div style={styles.score}>
            Score: {score}/{total}
          </div>
          <div style={styles.progressWrap}>
            <div style={{ ...styles.progressFill, width: "100%" }} />
          </div>
          <div style={styles.qNum}>Complete!</div>
        </div>

        <div style={styles.results}>
          <div style={{ fontSize: "3rem" }}>🏆</div>
          <div style={{ ...styles.finalScore, color: scoreColor }}>
            {score} / {total}
          </div>
          <div style={styles.grade}>
            <div style={{ fontSize: "1.4rem", marginBottom: 8 }}>{grade}</div>
            {msg}
          </div>
          <button
            style={styles.retryBtn}
            onClick={initQuiz}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLButtonElement).style.transform =
                "translateY(-1px)";
              (e.currentTarget as HTMLButtonElement).style.boxShadow =
                "0 4px 16px rgba(124,255,0,0.3)";
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLButtonElement).style.transform = "none";
              (e.currentTarget as HTMLButtonElement).style.boxShadow = "none";
            }}
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div style={styles.header}>
        <div style={styles.score}>
          Score: {score}/{total}
        </div>
        <div style={styles.progressWrap}>
          <div style={{ ...styles.progressFill, width: `${progressPct}%` }} />
        </div>
        <div style={styles.qNum}>
          Question {currentQ + 1} of {total}
        </div>
      </div>

      <div style={styles.questionCard}>
        <span style={styles.qTag}>{q.tag}</span>
        <div style={styles.qText}>{q.q}</div>

        <div style={styles.options}>
          {q.opts.map((opt, i) => (
            <div
              key={i}
              style={getOptStyle(i, answered, selectedOption, q.ans, hoveredOpt === i)}
              onClick={() => answerQuiz(i)}
              onMouseEnter={() => !answered && setHoveredOpt(i)}
              onMouseLeave={() => setHoveredOpt(null)}
            >
              <div style={styles.optLetter}>{LETTERS[i]}</div>
              {opt}
            </div>
          ))}
        </div>

        {answered && (
          <div style={styles.explanation}>
            <span
              dangerouslySetInnerHTML={{
                __html:
                  (selectedOption === q.ans
                    ? "✅ Correct! "
                    : "❌ Not quite. ") + q.exp,
              }}
            />
          </div>
        )}

        {answered && (
          <button
            style={styles.nextBtn}
            onClick={nextQuestion}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLButtonElement).style.transform =
                "translateY(-1px)";
              (e.currentTarget as HTMLButtonElement).style.boxShadow =
                "0 4px 16px rgba(0,212,255,0.3)";
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLButtonElement).style.transform = "none";
              (e.currentTarget as HTMLButtonElement).style.boxShadow = "none";
            }}
          >
            {currentQ < total - 1 ? "Next Question →" : "See Results 🏁"}
          </button>
        )}
      </div>
    </div>
  );
}

import { useEffect, useRef, useState } from "react";
import { animate, stagger } from "animejs";
import { LEVELS, Level } from "../game/levels";
import { drawCertificate } from "../game/certificate";

export interface Result {
  first: number | null;
  firstBest: boolean;
  improved: boolean;
}

/** Slide/fade-in helper for panels and groups of items. */
export function useEnter(deps: unknown[] = [], sel?: string, delay = 80) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const ref = useRef<any>(null);
  useEffect(() => {
    if (!ref.current) return;
    const t = sel ? ref.current.querySelectorAll(sel) : ref.current;
    animate(t, { opacity: [0, 1], translateY: [28, 0], scale: [0.97, 1], delay: stagger(delay), duration: 650, ease: "outExpo" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return ref;
}

const ACCENT = ["linear-gradient(180deg,#9fd8ff,#5bb4f2)", "linear-gradient(180deg,#ffd29a,#ff9a3c)", "linear-gradient(180deg,#d9c2ff,#a98af0)"];

// ------------------------------------------------------------------ menu
export function Menu({ onPlay }: { onPlay: () => void }) {
  const ref = useEnter([], ".in", 110);
  return (
    <div ref={ref} className="absolute inset-0 z-20 flex flex-col items-center justify-between px-5 py-8 sm:py-12 text-center pointer-events-none">
      <div className="in flex flex-col items-center gap-2 sm:gap-3">
        <div className="chip rounded-full px-5 py-1.5 text-xs sm:text-sm font-extrabold tracking-[0.25em]">❄ WINTER SURVIVAL LESSONS ❄</div>
        <h1 className="display title-glow text-[clamp(40px,10.5vw,140px)] leading-none font-black">SNOWBOUND</h1>
        <p className="chip rounded-2xl px-5 py-2 text-sm sm:text-lg font-bold max-w-xl">15 short winter emergencies in the town of Pinevale. Watch, decide, and learn what to do.</p>
      </div>
      <div className="in pointer-events-auto flex flex-col items-center gap-5">
        <button className="btn btn-primary pulse text-xl sm:text-3xl px-10 sm:px-16 py-4 sm:py-5" onClick={onPlay}>
          ▶ START
        </button>
        <div className="flex flex-wrap justify-center gap-2 text-xs sm:text-sm font-extrabold">
          {["👀 Watch", "🤔 Decide", "🎬 See the result", "📘 Learn"].map((s) => (
            <span key={s} className="chip rounded-full px-4 py-1.5">
              {s}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ HUD
const STEPS = ["👀 Watch", "🤔 Decide", "🎬 Result", "📘 Learn"];
export function Hud({ lv, phase, onSkip, muted, onMute }: { lv: number; phase: "intro" | "decide" | "outcome" | "lesson"; onSkip: () => void; muted: boolean; onMute: () => void }) {
  const step = phase === "intro" ? 0 : phase === "decide" ? 1 : phase === "outcome" ? 2 : 3;
  const L = LEVELS[lv];
  return (
    <>
      <div className="absolute left-0 right-0 top-0 z-20 flex items-start justify-between gap-2 p-3 sm:p-5 pointer-events-none">
        <div className="chip rounded-3xl px-4 py-2 max-w-[70vw]">
          <div className="flex items-center gap-2 whitespace-nowrap text-[11px] sm:text-xs font-black tracking-[0.18em] text-sky-200">
            LEVEL {String(L.id).padStart(2, "0")} / 15
            <span className="hidden sm:flex gap-0.5">
              {LEVELS.map((l) => (
                <i key={l.id} className={`block h-1.5 w-2.5 sm:w-3 rounded-full ${l.id < L.id ? "bg-orange-400" : l.id === L.id ? "bg-white" : "bg-white/25"}`} />
              ))}
            </span>
          </div>
          <div className="display text-base sm:text-2xl font-black leading-tight">{L.title}</div>
          <div className="text-[11px] sm:text-xs font-bold opacity-80">{L.place}</div>
        </div>
        <div className="flex gap-2 pointer-events-auto">
          {(phase === "intro" || phase === "outcome") && (
            <button className="chip rounded-full px-4 py-2 text-sm font-extrabold hover:brightness-125" onClick={onSkip}>
              Skip ⏭
            </button>
          )}
          <button className="chip rounded-full w-10 h-10 grid place-items-center text-lg hover:brightness-125" onClick={onMute} aria-label="Toggle sound">
            {muted ? "🔇" : "🔊"}
          </button>
        </div>
      </div>
      <div className="absolute left-1/2 -translate-x-1/2 top-5 z-10 pointer-events-none hidden xl:flex gap-1.5">
        {STEPS.map((s, i) => (
          <span key={s} className={`rounded-full px-3.5 py-1.5 text-xs font-extrabold transition-all ${i === step ? "bg-white text-sky-900 shadow-lg scale-110" : "chip opacity-70"}`}>
            {s}
          </span>
        ))}
      </div>
    </>
  );
}

export function Brief({ level, hideOnMobile }: { level: Level; hideOnMobile?: boolean }) {
  const ref = useEnter([level.id]);
  return (
    <div ref={ref} className={`absolute left-1/2 -translate-x-1/2 top-[84px] sm:top-[100px] z-10 w-[92vw] max-w-2xl pointer-events-none ${hideOnMobile ? "max-sm:hidden" : ""}`}>
      <div className="glass rounded-2xl px-4 py-2.5 text-center text-sm sm:text-base font-bold text-slate-800">📣 {level.brief}</div>
    </div>
  );
}

export function Subtitle({ s }: { s: { who: string; text: string; color: string } | null }) {
  if (!s) return null;
  return (
    <div className="absolute inset-x-0 bottom-5 sm:bottom-8 z-20 flex justify-center px-3 pointer-events-none">
      <div className="subtitle rounded-2xl px-5 py-3 max-w-3xl text-white text-base sm:text-xl font-bold leading-snug text-center">
        <span className="font-black mr-2" style={{ color: s.color }}>
          {s.who}:
        </span>
        “{s.text}”
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ decision
export function Decision({ level, onPick }: { level: Level; onPick: (i: number) => void }) {
  const ref = useEnter([level.id], ".opt", 110);
  return (
    <div ref={ref} className="absolute inset-x-0 bottom-0 z-20 px-3 pb-3 sm:px-6 sm:pb-6 pointer-events-none">
      <div className="mx-auto max-w-5xl pointer-events-auto">
        <div className="opt flex justify-center mb-3">
          <div className="display rounded-full bg-white px-6 py-2 text-lg sm:text-2xl font-black text-sky-900 shadow-xl">🤔 What would you do?</div>
        </div>
        <div className="grid gap-2.5 sm:gap-4 sm:grid-cols-3">
          {level.choices.map((c, i) => (
            <button key={c.title} className="opt card flex sm:flex-col items-center sm:items-stretch gap-3 sm:gap-2 p-3 sm:p-4" onClick={() => onPick(i)}>
              <div className="flex items-center gap-3">
                <div className="icon-tile" style={{ background: ACCENT[i] }}>
                  {c.icon}
                </div>
                <div className="hidden sm:block display text-xl font-black leading-tight text-sky-950">{c.title}</div>
              </div>
              <div className="min-w-0">
                <div className="sm:hidden display text-lg font-black leading-tight text-sky-950">{c.title}</div>
                <div className="text-sm sm:text-base font-semibold text-slate-600 leading-snug">{c.desc}</div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ lesson
export function Lesson({ level, choice, onRetry, onNext, last }: { level: Level; choice: number; onRetry: () => void; onNext: () => void; last: boolean }) {
  const c = level.choices[choice];
  const ref = useEnter([level.id, choice], ".sec,.hd,.btns", 90);
  return (
    <div className="absolute inset-0 z-20 flex items-end sm:items-center justify-center sm:justify-end p-2 sm:p-6 pointer-events-none">
      <div ref={ref} className="glass pointer-events-auto scroll-soft w-full sm:w-[min(560px,46vw)] max-h-[90vh] overflow-y-auto rounded-[28px] p-4 sm:p-6">
        <div className="hd flex items-center gap-3 mb-3">
          <div className={`grid place-items-center h-14 w-14 rounded-2xl text-3xl ${c.best ? "bg-emerald-100" : "bg-amber-100"}`}>{c.best ? "🏆" : "💡"}</div>
          <div>
            <div className={`text-xs font-black tracking-[0.18em] ${c.best ? "text-emerald-600" : "text-amber-600"}`}>{c.best ? "BEST CHOICE!" : "ROOM TO LEARN"}</div>
            <div className="display text-xl sm:text-2xl font-black text-sky-950 leading-tight">{level.title}</div>
          </div>
        </div>
        <div className="grid gap-2.5">
          <div className="sec">
            <h4>YOUR DECISION</h4>
            <p>
              <span className="mr-1">{c.icon}</span>
              <b>{c.title}</b> — {c.desc}
            </p>
          </div>
          <div className="sec">
            <h4>WHAT HAPPENED</h4>
            <p>{c.happened}</p>
          </div>
          <div className="sec good">
            <h4>WHAT YOU DID RIGHT</h4>
            <p>{c.right}</p>
          </div>
          <div className="sec bad">
            <h4>WHAT WENT WRONG</h4>
            <p>{c.wrong}</p>
          </div>
          <div className="sec better">
            <h4>{c.best ? "WHY THIS WAS THE BEST ACTION" : "THE BETTER ACTION"}</h4>
            <p>{level.better}</p>
          </div>
          <div className="sec" style={{ background: "linear-gradient(90deg,#fff3c4,#ffe29a)", borderColor: "#f0a30a" }}>
            <h4 style={{ color: "#a86a00" }}>⭐ REMEMBER THIS</h4>
            <p className="display text-lg font-black">{level.remember}</p>
          </div>
        </div>
        <div className="btns mt-4 flex gap-3">
          <button className="btn btn-ghost flex-1 py-3 text-base sm:text-lg" onClick={onRetry}>
            ↻ Try Again
          </button>
          <button className="btn btn-primary flex-[1.3] py-3 text-base sm:text-lg" onClick={onNext}>
            {last ? "Finish ▶" : "Continue ▶"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ final report
export function Report({ results, onNext }: { results: Result[]; onNext: () => void }) {
  const ref = useEnter([], ".in", 100);
  const best = results.filter((r) => r.firstBest).length;
  const improve = 15 - best;
  const score = results.reduce((a, r) => a + (r.firstBest ? 100 : r.improved ? 70 : 40), 0);
  const weak = LEVELS.filter((_, i) => !results[i]?.firstBest).map((l) => l.id);
  const defaults = [1, 3, 8, 10, 11, 13, 14];
  const picks: number[] = [...weak.slice(0, 5)];
  for (const d of defaults) if (picks.length < 5 && !picks.includes(d)) picks.push(d);
  for (let i = 1; picks.length < 5; i++) if (!picks.includes(i)) picks.push(i);
  picks.sort((a, b) => a - b);
  const summary =
    best >= 13
      ? "You made safe, thoughtful choices almost every time. You prepare early, trust official information, and look out for your neighbors."
      : best >= 8
        ? "You have strong instincts. In a few situations a different choice would have been safer, and now you know exactly why."
        : "Many winter emergencies are tricky, and these lessons are here so you can practice safely. Now you know what to do next time.";
  return (
    <div className="absolute inset-0 z-30 overflow-y-auto scroll-soft bg-[radial-gradient(circle_at_50%_0%,rgba(40,100,170,.55),rgba(8,20,48,.9))]">
      <div ref={ref} className="mx-auto max-w-4xl p-4 sm:p-8">
        <div className="in text-center mb-5">
          <div className="chip inline-block rounded-full px-4 py-1 text-xs font-black tracking-[0.25em]">FINAL LEARNING REPORT</div>
          <h2 className="display title-glow text-4xl sm:text-6xl font-black mt-2">Storm Survived!</h2>
        </div>
        <div className="in grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
          {[
            ["🏔️", "15", "levels completed"],
            ["🏆", String(best), "best decisions"],
            ["💡", String(improve), "to improve"],
            ["⭐", `${score}`, "knowledge score / 1500"],
          ].map(([i, v, l]) => (
            <div key={l} className="glass rounded-3xl p-3 sm:p-4 text-center">
              <div className="text-2xl">{i}</div>
              <div className="display text-3xl sm:text-4xl font-black text-sky-900">{v}</div>
              <div className="text-xs sm:text-sm font-bold text-slate-500">{l}</div>
            </div>
          ))}
        </div>
        <div className="in glass rounded-3xl p-4 sm:p-6 mb-4">
          <h3 className="display text-xl sm:text-2xl font-black text-sky-900 mb-2">5 lessons to keep</h3>
          <ol className="grid gap-2">
            {picks.map((id, n) => (
              <li key={id} className="sec flex gap-3 items-start">
                <span className="display grid place-items-center h-7 w-7 rounded-full bg-sky-500 text-white font-black text-sm flex-none">{n + 1}</span>
                <p>
                  <span className="text-xs font-black text-sky-600 tracking-wider">LEVEL {id} · {LEVELS[id - 1].title.toUpperCase()}</span>
                  <br />
                  {LEVELS[id - 1].remember}
                </p>
              </li>
            ))}
          </ol>
        </div>
        <div className="in glass rounded-3xl p-4 sm:p-6 mb-5">
          <h3 className="display text-xl sm:text-2xl font-black text-sky-900 mb-1">Your learning summary</h3>
          <p className="text-base font-semibold text-slate-700 leading-relaxed">{summary}</p>
          <p className="text-base font-semibold text-slate-700 leading-relaxed mt-2">
            🌱 <b>Mistakes are opportunities to learn.</b> Every choice you made here helped you practice. This game is for learning and is not an emergency-services qualification. Follow your local authorities' advice in real emergencies.
          </p>
        </div>
        <div className="in flex justify-center pb-6">
          <button className="btn btn-primary text-xl sm:text-2xl px-12 py-4" onClick={onNext}>
            Continue ▶
          </button>
        </div>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ name + certificate
export function NameForm({ onSubmit }: { onSubmit: (n: string) => void }) {
  const ref = useEnter([], ".in", 110);
  const [name, setName] = useState("");
  const ok = name.trim().length > 0;
  return (
    <div className="absolute inset-0 z-30 grid place-items-center p-4 bg-[radial-gradient(circle_at_50%_30%,rgba(60,130,200,.6),rgba(8,20,48,.94))]">
      <form
        ref={ref}
        className="glass w-full max-w-xl rounded-[34px] p-6 sm:p-10 text-center"
        onSubmit={(e) => {
          e.preventDefault();
          if (ok) onSubmit(name.trim());
        }}
      >
        <div className="in text-6xl floaty">🎓</div>
        <h2 className="in display text-3xl sm:text-5xl font-black text-sky-950 mt-2">What is your name?</h2>
        <p className="in text-base font-semibold text-slate-600 mt-2 mb-5">Your name will be printed on your Winter Survival Lessons certificate.</p>
        <input className="in input" autoFocus maxLength={60} placeholder="Type your name" value={name} onChange={(e) => setName(e.target.value)} aria-label="Your name" />
        <button type="submit" disabled={!ok} className={`in btn btn-primary mt-6 text-lg sm:text-2xl px-8 sm:px-12 py-4 ${ok ? "" : "opacity-50 pointer-events-none"}`}>
          GENERATE MY CERTIFICATE
        </button>
      </form>
    </div>
  );
}

export function CertificateView({ name, onAgain }: { name: string; onAgain: () => void }) {
  const cv = useRef<HTMLCanvasElement>(null);
  const wrap = useEnter([], ".in", 140);
  useEffect(() => {
    if (cv.current) drawCertificate(cv.current, name);
  }, [name]);
  const save = () => {
    if (!cv.current) return;
    const a = document.createElement("a");
    a.download = "Snowbound-Certificate.png";
    a.href = cv.current.toDataURL("image/png");
    a.click();
  };
  return (
    <div className="absolute inset-0 z-30 overflow-y-auto scroll-soft bg-[radial-gradient(circle_at_50%_0%,#9fd8ff,#2a6db5_70%,#12294d)]">
      <div ref={wrap} className="mx-auto flex min-h-full max-w-[1180px] flex-col items-center justify-center gap-4 p-3 sm:p-6">
        <canvas ref={cv} role="img" aria-label={`Certificate of completion for ${name}`} className="in rounded-2xl shadow-[0_30px_70px_rgba(5,20,55,0.55)]" style={{ aspectRatio: "1600 / 1130", background: "#fff", width: "min(100%, calc((100vh - 120px) * 1.416))" }} />
        <div className="in flex flex-wrap justify-center gap-3 pb-2">
          <button className="btn btn-ice px-7 py-3 text-lg" onClick={save}>
            ⬇ Save Certificate
          </button>
          <button className="btn btn-primary px-7 py-3 text-lg" onClick={onAgain}>
            ↻ Play Again
          </button>
        </div>
      </div>
    </div>
  );
}

import { useCallback, useEffect, useRef, useState } from "react";
import { animate } from "animejs";
import { Engine } from "./game/engine";
import { buildStage, buildMenu, Stage } from "./game/stages";
import { LEVELS } from "./game/levels";
import { sfx } from "./game/audio";
import { resetIcons } from "./game/stageKit";
import { Menu, Hud, Brief, Subtitle, Decision, Lesson, Report, NameForm, CertificateView, Result } from "./ui/screens";

type Screen = "menu" | "level" | "report" | "name" | "cert";
type Phase = "intro" | "decide" | "outcome" | "lesson";
type Sub = { who: string; text: string; color: string } | null;

const fresh = (): Result[] => LEVELS.map(() => ({ first: null, firstBest: false, improved: false }));
const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export default function App() {
  const host = useRef<HTMLDivElement>(null);
  const fade = useRef<HTMLDivElement>(null);
  const eng = useRef<Engine | null>(null);
  const stageRef = useRef<Stage | null>(null);
  const token = useRef(0);
  const [screen, setScreen] = useState<Screen>("menu");
  const [lv, setLv] = useState(0);
  const [phase, setPhase] = useState<Phase>("intro");
  const [choice, setChoice] = useState<number | null>(null);
  const [sub, setSub] = useState<Sub>(null);
  const [results, setResults] = useState<Result[]>(fresh);
  const [name, setName] = useState("");
  const [muted, setMuted] = useState(false);
  const resultsRef = useRef(results);
  resultsRef.current = results;

  // ---------------------------------------------------------------- engine lifecycle
  useEffect(() => {
    const E = new Engine(host.current!);
    eng.current = E;
    E.onSay = (s) => setSub(s);
    E.sfx = (n) => sfx.play(n);
    E.wx.snow = 0;
    buildMenu(E);
    E.start();
    if (location.search.includes("debug")) (window as unknown as { __g: unknown }).__g = { E, run: (i: number, retry = false) => runLevel(i, retry), pick: (c: number) => pick(c), setScreen, choiceFor: (mode: string) => { const l = LEVELS[lvIdx.current]; const bi = l.choices.findIndex((c) => c.best); if (mode === "best") return bi; const bad = l.choices.map((_, i) => i).filter((i) => i !== bi); return bad[mode === "b0" ? 0 : 1]; } };
    return () => {
      token.current++;
      E.dispose();
      eng.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const flash = useCallback(async (inOut: "in" | "out") => {
    if (!fade.current) return;
    animate(fade.current, { opacity: inOut === "in" ? [0, 1] : [1, 0], duration: 320, ease: "inOutQuad" });
    await sleep(330);
  }, []);

  const guard = async (p: Promise<void>, max: number) => {
    try {
      await Promise.race([p, sleep(max)]);
    } catch (e) {
      console.error("Scene script error", e);
    }
  };

  const portrait = () => window.innerWidth / window.innerHeight < 1.1;

  // ---------------------------------------------------------------- level flow
  const runLevel = useCallback(
    async (i: number, retry = false) => {
      const E = eng.current;
      if (!E) return;
      const my = ++token.current;
      sfx.unlock();
      await flash("in");
      if (my !== token.current) return;
      if (i === 0 && !retry) E.wx.snow = 0;
      setScreen("level");
      setLv(i);
      setChoice(null);
      setSub(null);
      setPhase("intro");
      resetIcons();
      let stage: Stage;
      try {
        stage = buildStage(E, i);
      } catch (e) {
        console.error("Stage build failed", e);
        return;
      }
      stageRef.current = stage;
      E.vshift = 0;
      if (retry) E.simScale = 7;
      void flash("out");
      await guard(stage.intro(), 60000);
      if (my !== token.current) return;
      E.simScale = 1;
      setSub(null);
      setPhase("decide");
      E.vshift = portrait() ? 0.3 : 0.17;
    },
    [flash]
  );

  const pick = useCallback(
    async (c: number) => {
      const E = eng.current;
      const stage = stageRef.current;
      if (!E || !stage) return;
      const my = ++token.current;
      sfx.unlock();
      sfx.play("select");
      const lvl = LEVELS[lvIdx.current];
      const ch = lvl.choices[c];
      setChoice(c);
      setPhase("outcome");
      setSub(null);
      E.vshift = 0;
      setResults((r) => {
        const n = r.map((x) => ({ ...x }));
        const cur = n[lvIdx.current];
        if (cur.first === null) {
          cur.first = c;
          cur.firstBest = !!ch.best;
        } else if (ch.best) cur.improved = true;
        return n;
      });
      const k = lvl.choices.slice(0, c).filter((x) => !x.best).length;
      const fn = ch.best ? stage.best : stage.bad[k];
      await guard(fn(), 90000);
      if (my !== token.current) return;
      E.simScale = 1;
      setSub(null);
      setPhase("lesson");
      sfx.play(ch.best ? "good" : "bad");
    },
    []
  );
  const lvIdx = useRef(0);
  lvIdx.current = lv;

  const skip = () => {
    sfx.play("whoosh");
    if (eng.current) eng.current.simScale = 8;
  };
  const next = () => {
    sfx.play("click");
    if (lv < LEVELS.length - 1) void runLevel(lv + 1);
    else {
      token.current++;
      setScreen("report");
    }
  };
  const retry = () => {
    sfx.play("click");
    void runLevel(lv, true);
  };
  const play = () => {
    sfx.unlock();
    sfx.play("click");
    setResults(fresh());
    void runLevel(0);
  };
  const again = async () => {
    const E = eng.current;
    if (!E) return;
    setName("");
    setResults(fresh());
    E.wx.snow = 0;
    buildMenu(E);
    if (!E.running) E.start();
    setScreen("menu");
  };
  const toggleMute = () => {
    sfx.setMuted(!muted);
    setMuted(!muted);
  };
  const toName = () => {
    sfx.play("click");
    setScreen("name");
  };
  const makeCert = (n: string) => {
    setName(n);
    sfx.play("fanfare");
    setScreen("cert");
    eng.current?.stop();
  };

  // stop rendering when the certificate is shown (saves battery)
  useEffect(() => {
    if (screen !== "cert" && eng.current && !eng.current.running) eng.current.start();
  }, [screen]);

  const level = LEVELS[lv];
  return (
    <div className="fixed inset-0 overflow-hidden bg-[#0e1c36] select-none">
      <div ref={host} className="absolute inset-0" />
      {screen === "menu" && <Menu onPlay={play} />}
      {screen === "level" && (
        <>
          <Hud lv={lv} phase={phase} onSkip={skip} muted={muted} onMute={toggleMute} />
          {(phase === "intro" || phase === "decide") && <Brief level={level} hideOnMobile={phase === "decide"} />}
          {phase !== "decide" && phase !== "lesson" && <Subtitle s={sub} />}
          {phase === "decide" && <Decision level={level} onPick={pick} />}
          {phase === "lesson" && choice !== null && <Lesson level={level} choice={choice} onRetry={retry} onNext={next} last={lv === LEVELS.length - 1} />}
        </>
      )}
      {screen === "report" && <Report results={results} onNext={toName} />}
      {screen === "name" && <NameForm onSubmit={makeCert} />}
      {screen === "cert" && <CertificateView name={name} onAgain={again} />}
      <div ref={fade} className="pointer-events-none absolute inset-0 z-50 bg-[#0e1c36] opacity-0" />
    </div>
  );
}

import { useEffect, useRef, useState } from "react";
import { createScene, type SceneAPI } from "./scene";

function Toggle({ label, on, onClick }: { label: string; on: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={
        "group flex items-center gap-2 rounded-full border px-4 py-1.5 text-[13px] tracking-widest backdrop-blur-md transition-all " +
        (on
          ? "border-amber-200/50 bg-amber-100/15 text-amber-50 shadow-[0_0_18px_rgba(255,190,120,0.25)]"
          : "border-white/15 bg-black/30 text-white/55 hover:text-white/80")
      }
    >
      <span className={"h-1.5 w-1.5 rounded-full " + (on ? "bg-amber-300 shadow-[0_0_8px_#fcd34d]" : "bg-white/30")} />
      {label}
    </button>
  );
}

export default function App() {
  const hostRef = useRef<HTMLDivElement>(null);
  const apiRef = useRef<SceneAPI | null>(null);
  const [ready, setReady] = useState(false);
  const [auto, setAuto] = useState(true);
  const [bloom, setBloom] = useState(true);
  const [petals, setPetals] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    try {
      apiRef.current = createScene(host, () => setReady(true));
    } catch (e) {
      console.error(e);
      setError("当前浏览器无法创建 WebGL 场景");
    }
    return () => {
      apiRef.current?.dispose();
      apiRef.current = null;
    };
  }, []);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#1a0d18] text-white select-none">
      <div ref={hostRef} className="absolute inset-0" />

      {/* top-left title */}
      <div className="pointer-events-none absolute left-6 top-5 max-w-[70vw]">
        <div
          className="text-[clamp(15px,1.7vw,24px)] tracking-[0.12em] text-rose-50/95"
          style={{ textShadow: "0 0 14px rgba(255,150,170,0.55), 0 1px 2px rgba(0,0,0,0.6)", fontFamily: "'Noto Serif SC','Songti SC','STSong',serif" }}
        >
          【兰音 Reine】琵琶行 —— 兰之韵 · 新年演唱会【3D LIVE】
        </div>
        <div className="mt-1.5 flex items-center gap-3 text-[11px] uppercase tracking-[0.35em] text-rose-100/55">
          <span>New Year Concert</span>
          <span className="h-px w-10 bg-rose-100/30" />
          <span>Three.js Scene</span>
        </div>
      </div>

      {/* live badge */}
      <div className="pointer-events-none absolute right-6 top-5 flex items-center gap-2 rounded-full border border-rose-300/30 bg-black/30 px-3 py-1 text-[11px] tracking-[0.3em] text-rose-100/90 backdrop-blur-md">
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-400/80" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-rose-400" />
        </span>
        LIVE
      </div>

      {/* controls */}
      <div className="absolute inset-x-0 bottom-5 flex flex-col items-center gap-3">
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          <Toggle
            label="自动运镜"
            on={auto}
            onClick={() => {
              setAuto(!auto);
              apiRef.current?.setAuto(!auto);
            }}
          />
          <Toggle
            label="辉光"
            on={bloom}
            onClick={() => {
              setBloom(!bloom);
              apiRef.current?.setBloom(!bloom);
            }}
          />
          <Toggle
            label="落花"
            on={petals}
            onClick={() => {
              setPetals(!petals);
              apiRef.current?.setPetals(!petals);
            }}
          />
          <button
            onClick={() => apiRef.current?.resetCamera()}
            className="rounded-full border border-white/15 bg-black/30 px-4 py-1.5 text-[13px] tracking-widest text-white/70 backdrop-blur-md transition hover:text-white"
          >
            复位视角
          </button>
        </div>
        <div className="text-[11px] tracking-[0.3em] text-white/35">拖动旋转 · 滚轮缩放</div>
      </div>

      {/* loading veil */}
      <div
        className={
          "pointer-events-none absolute inset-0 flex flex-col items-center justify-center bg-[#1a0d18] transition-opacity duration-1000 " +
          (ready ? "opacity-0" : "opacity-100")
        }
      >
        <div className="text-3xl tracking-[0.5em] text-rose-100/90" style={{ fontFamily: "'Noto Serif SC','Songti SC',serif" }}>
          兰之韵
        </div>
        <div className="mt-4 h-px w-40 overflow-hidden bg-white/10">
          <div className="h-full w-1/2 animate-pulse bg-gradient-to-r from-transparent via-amber-200 to-transparent" />
        </div>
        <div className="mt-3 text-[11px] tracking-[0.4em] text-white/40">{error ?? "正在点亮灯笼…"}</div>
      </div>
    </div>
  );
}

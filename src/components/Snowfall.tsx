"use client";

import { useState } from "react";
import { Pause, Play, Snowflake } from "lucide-react";

const SNOW_PARTICLES = [
  { left: "4%", size: 4, duration: "13s", delay: "-2s", opacity: 0.55 },
  { left: "10%", size: 6, duration: "16s", delay: "-8s", opacity: 0.7 },
  { left: "17%", size: 3, duration: "19s", delay: "-5s", opacity: 0.45 },
  { left: "24%", size: 5, duration: "14s", delay: "-11s", opacity: 0.65 },
  { left: "31%", size: 4, duration: "17s", delay: "-3s", opacity: 0.55 },
  { left: "39%", size: 6, duration: "15s", delay: "-9s", opacity: 0.72 },
  { left: "47%", size: 3, duration: "20s", delay: "-14s", opacity: 0.4 },
  { left: "54%", size: 5, duration: "13.5s", delay: "-4s", opacity: 0.68 },
  { left: "61%", size: 4, duration: "18s", delay: "-10s", opacity: 0.55 },
  { left: "69%", size: 6, duration: "15.5s", delay: "-6s", opacity: 0.72 },
  { left: "76%", size: 3, duration: "21s", delay: "-12s", opacity: 0.45 },
  { left: "83%", size: 5, duration: "14.5s", delay: "-1s", opacity: 0.65 },
  { left: "90%", size: 4, duration: "17.5s", delay: "-7s", opacity: 0.55 },
  { left: "96%", size: 5, duration: "15s", delay: "-13s", opacity: 0.62 },
];

const CRYSTAL_FLAKES = [
  { left: "8%", size: 14, duration: "18s", delay: "-3s" },
  { left: "26%", size: 16, duration: "22s", delay: "-11s" },
  { left: "49%", size: 13, duration: "19s", delay: "-6s" },
  { left: "72%", size: 15, duration: "21s", delay: "-14s" },
  { left: "88%", size: 14, duration: "17s", delay: "-8s" },
];

const WIND_STREAKS = [
  { top: "18%", duration: "11s", delay: "-1s" },
  { top: "48%", duration: "14s", delay: "-6s" },
  { top: "76%", duration: "12.5s", delay: "-9s" },
];

export function Snowfall() {
  const [paused, setPaused] = useState(false);

  return (
    <>
      {!paused && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
        >
          {WIND_STREAKS.map((gust, idx) => (
            <span
              key={`wind-${idx}`}
              className="wind-gust wind-gust-animate"
              style={{
                top: gust.top,
                animationDuration: gust.duration,
                animationDelay: gust.delay,
              }}
            />
          ))}

          {SNOW_PARTICLES.map((flake, idx) => (
            <span
              key={`dot-${idx}`}
              className="snowflake snowflake-animate"
              style={{
                left: flake.left,
                width: `${flake.size}px`,
                height: `${flake.size}px`,
                opacity: flake.opacity,
                animationDuration: flake.duration,
                animationDelay: flake.delay,
              }}
            />
          ))}

          {CRYSTAL_FLAKES.map((crystal, idx) => (
            <Snowflake
              key={`crystal-${idx}`}
              className="snowflake-crystal snowflake-crystal-animate text-amber-50/55"
              style={{
                left: crystal.left,
                width: `${crystal.size}px`,
                height: `${crystal.size}px`,
                animationDuration: crystal.duration,
                animationDelay: crystal.delay,
              }}
            />
          ))}
        </div>
      )}

      <div className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-[max(1rem,env(safe-area-inset-left))] z-30">
        <button
          type="button"
          onClick={() => setPaused((prev) => !prev)}
          className="inline-flex min-h-11 items-center gap-2 rounded-full border border-amber-300/35 bg-[#0d261c]/90 px-3.5 py-2 text-xs font-medium text-amber-100 shadow-lg backdrop-blur transition-colors hover:bg-[#153a2b]"
        >
          <Snowflake className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
          {paused ? (
            <>
              <Play className="h-3 w-3" aria-hidden="true" />
              <span>Play snow</span>
            </>
          ) : (
            <>
              <Pause className="h-3 w-3" aria-hidden="true" />
              <span>Pause snow</span>
            </>
          )}
        </button>
      </div>
    </>
  );
}

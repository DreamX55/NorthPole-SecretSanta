"use client";

import { useState } from "react";
import { Pause, Play, Snowflake } from "lucide-react";

const FLAKES = [
  { left: "6%", size: 5, duration: "13s", delay: "-2s" },
  { left: "14%", size: 4, duration: "17s", delay: "-9s" },
  { left: "23%", size: 6, duration: "15s", delay: "-5s" },
  { left: "34%", size: 4, duration: "19s", delay: "-11s" },
  { left: "45%", size: 5, duration: "14s", delay: "-3s" },
  { left: "56%", size: 6, duration: "16s", delay: "-7s" },
  { left: "67%", size: 4, duration: "18s", delay: "-12s" },
  { left: "77%", size: 5, duration: "13s", delay: "-4s" },
  { left: "86%", size: 6, duration: "16s", delay: "-8s" },
  { left: "94%", size: 4, duration: "15s", delay: "-1s" },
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
          {FLAKES.map((flake, idx) => (
            <span
              key={idx}
              className="snowflake snowflake-animate"
              style={{
                left: flake.left,
                width: `${flake.size}px`,
                height: `${flake.size}px`,
                animationDuration: flake.duration,
                animationDelay: flake.delay,
              }}
            />
          ))}
        </div>
      )}

      <div className="fixed right-[max(1rem,env(safe-area-inset-right))] bottom-[max(1rem,env(safe-area-inset-bottom))] z-30">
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

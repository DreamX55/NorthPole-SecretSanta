"use client";

const BULBS = [
  { color: "#ef4444", glow: "rgba(239, 68, 68, 0.9)", delay: "0s", duration: "1.9s" },
  { color: "#fbbf24", glow: "rgba(251, 191, 36, 0.95)", delay: "-0.7s", duration: "2.3s" },
  { color: "#34d399", glow: "rgba(52, 211, 153, 0.9)", delay: "-1.4s", duration: "2.1s" },
  { color: "#60a5fa", glow: "rgba(96, 165, 250, 0.9)", delay: "-0.3s", duration: "2.6s" },
  { color: "#fde68a", glow: "rgba(253, 230, 138, 0.95)", delay: "-1.8s", duration: "2.0s" },
  { color: "#ef4444", glow: "rgba(239, 68, 68, 0.9)", delay: "-1.1s", duration: "2.4s" },
  { color: "#fbbf24", glow: "rgba(251, 191, 36, 0.95)", delay: "-0.5s", duration: "1.8s" },
  { color: "#34d399", glow: "rgba(52, 211, 153, 0.9)", delay: "-2.1s", duration: "2.5s" },
  { color: "#60a5fa", glow: "rgba(96, 165, 250, 0.9)", delay: "-0.9s", duration: "2.2s" },
  { color: "#fde68a", glow: "rgba(253, 230, 138, 0.95)", delay: "-1.6s", duration: "1.95s" },
  { color: "#ef4444", glow: "rgba(239, 68, 68, 0.9)", delay: "-0.2s", duration: "2.45s" },
  { color: "#fbbf24", glow: "rgba(251, 191, 36, 0.95)", delay: "-1.3s", duration: "2.15s" },
  { color: "#34d399", glow: "rgba(52, 211, 153, 0.9)", delay: "-2.0s", duration: "2.35s" },
  { color: "#60a5fa", glow: "rgba(96, 165, 250, 0.9)", delay: "-0.6s", duration: "1.85s" },
  { color: "#fde68a", glow: "rgba(253, 230, 138, 0.95)", delay: "-1.5s", duration: "2.55s" },
  { color: "#ef4444", glow: "rgba(239, 68, 68, 0.9)", delay: "-1.0s", duration: "2.05s" },
];

export function ChristmasLights() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none relative z-20 h-7 w-full overflow-x-clip overflow-y-visible select-none sm:h-8"
    >
      <svg
        viewBox="0 0 1200 24"
        preserveAspectRatio="none"
        className="absolute inset-x-0 top-0 h-5 w-full text-emerald-950/90"
      >
        <path
          d="M0,3 Q75,20 150,3 T300,3 T450,3 T600,3 T750,3 T900,3 T1050,3 T1200,3"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
        />
      </svg>

      <div className="mx-auto flex h-full w-full max-w-[1600px] items-start justify-between px-3 sm:px-6">
        {BULBS.map((bulb, index) => (
          <div
            key={index}
            className={`flex flex-col items-center ${
              index % 2 === 1 ? "hidden sm:flex" : "flex"
            } ${index > 11 ? "hidden lg:flex" : ""}`}
          >
            <span className="h-2 w-2 rounded-t-sm bg-emerald-950 ring-1 ring-amber-200/20" />
            <span
              className="christmas-bulb h-3.5 w-2.5 rounded-b-full sm:h-4 sm:w-3"
              style={{
                backgroundColor: bulb.color,
                boxShadow: `0 0 10px 2px ${bulb.glow}`,
                animationDelay: bulb.delay,
                animationDuration: bulb.duration,
              }}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

export function ChristmasTreeBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed right-0 bottom-0 z-0 overflow-hidden select-none opacity-40 sm:opacity-50 lg:opacity-60"
    >
      <svg
        viewBox="0 0 320 400"
        className="h-auto w-40 max-h-[42vh] sm:w-56 sm:max-h-[48vh] md:w-64 lg:w-80 lg:max-h-[56vh] xl:w-96"
        fill="none"
      >
        <defs>
          <radialGradient id="star-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#fde68a" stopOpacity="0.9" />
            <stop offset="55%" stopColor="#f59e0b" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="tree-layer-1" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1f5c3f" />
            <stop offset="100%" stopColor="#0f3322" />
          </linearGradient>
          <linearGradient id="tree-layer-2" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#194d34" />
            <stop offset="100%" stopColor="#0c291b" />
          </linearGradient>
        </defs>

        <circle cx="170" cy="44" r="38" fill="url(#star-glow)" />

        <path
          d="M170 22 L175 37 L191 37 L178 46 L183 61 L170 52 L157 61 L162 46 L149 37 L165 37 Z"
          fill="#fcd34d"
        />

        <rect x="155" y="330" width="30" height="58" rx="4" fill="#5c3a21" />

        <path d="M170 185 L44 338 L296 338 Z" fill="url(#tree-layer-2)" />
        <path d="M170 130 L64 268 L276 268 Z" fill="url(#tree-layer-1)" />
        <path d="M170 80 L90 198 L250 198 Z" fill="url(#tree-layer-2)" />
        <path d="M170 46 L116 135 L224 135 Z" fill="url(#tree-layer-1)" />

        <path
          d="M128 164 Q170 186 212 164"
          stroke="#fcd34d"
          strokeWidth="2.5"
          strokeDasharray="5 6"
          strokeOpacity="0.7"
        />
        <path
          d="M96 234 Q170 264 244 234"
          stroke="#fcd34d"
          strokeWidth="2.5"
          strokeDasharray="5 6"
          strokeOpacity="0.65"
        />
        <path
          d="M68 308 Q170 342 272 308"
          stroke="#fcd34d"
          strokeWidth="2.5"
          strokeDasharray="5 6"
          strokeOpacity="0.6"
        />

        <circle cx="152" cy="112" r="5" fill="#ef4444" />
        <circle cx="188" cy="122" r="4.5" fill="#fbbf24" />
        <circle cx="136" cy="176" r="5.5" fill="#60a5fa" />
        <circle cx="176" cy="168" r="5" fill="#ef4444" />
        <circle cx="206" cy="182" r="5" fill="#fde68a" />
        <circle cx="114" cy="244" r="6" fill="#fbbf24" />
        <circle cx="156" cy="236" r="5.5" fill="#ef4444" />
        <circle cx="196" cy="248" r="5.5" fill="#34d399" />
        <circle cx="232" cy="242" r="5.5" fill="#60a5fa" />
        <circle cx="94" cy="316" r="6.5" fill="#ef4444" />
        <circle cx="140" cy="306" r="6" fill="#fde68a" />
        <circle cx="184" cy="318" r="6" fill="#60a5fa" />
        <circle cx="226" cy="308" r="6.5" fill="#fbbf24" />
        <circle cx="260" cy="322" r="5.5" fill="#ef4444" />

        <rect x="88" y="352" width="44" height="36" rx="5" fill="#b91c1c" />
        <rect x="107" y="352" width="6" height="36" fill="#fcd34d" />
        <rect x="88" y="367" width="44" height="6" fill="#fcd34d" />

        <rect x="206" y="358" width="42" height="30" rx="5" fill="#d97706" />
        <rect x="224" y="358" width="6" height="30" fill="#fef3c7" />
        <rect x="206" y="370" width="42" height="5" fill="#fef3c7" />
      </svg>
    </div>
  );
}

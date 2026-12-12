interface SnowBand {
  id: number;
  path: string;
  highlightCx: number;
  highlightCy: number;
  highlightRx: number;
}

function buildRoofSnowBands(): SnowBand[] {
  const bands: SnowBand[] = [];
  const total = 10;

  // Left 35-degree roof corners:
  // Top-left (70, 22) -> Bottom-left (12, 82)
  // Top-right (142, 26) -> Bottom-right (88, 97)
  const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

  for (let i = 0; i < total; i++) {
    const t0 = i / total;
    const t1 = Math.min(1.03, (i + 1.38) / total);
    const tMid = (t0 + t1) / 2;

    const lx0 = lerp(70, 12, t0);
    const ly0 = lerp(21, 82, t0);
    const rx0 = lerp(142, 88, t0);
    const ry0 = lerp(25, 97, t0);

    const lx1 = lerp(70, 12, t1);
    const ly1 = lerp(21, 82, t1);
    const rx1 = lerp(142, 88, t1);
    const ry1 = lerp(25, 97, t1);

    const mxTop = (lx0 + rx0) / 2;
    const myTop = (ly0 + ry0) / 2 - 2.2;
    const mxBot = (lx1 + rx1) / 2;
    const myBot = (ly1 + ry1) / 2 + 2.6;

    const path = [
      `M ${lx0.toFixed(1)} ${ly0.toFixed(1)}`,
      `Q ${mxTop.toFixed(1)} ${myTop.toFixed(1)} ${rx0.toFixed(1)} ${ry0.toFixed(1)}`,
      `Q ${((rx0 + rx1) / 2 + 1.8).toFixed(1)} ${((ry0 + ry1) / 2).toFixed(1)} ${rx1.toFixed(1)} ${ry1.toFixed(1)}`,
      `Q ${mxBot.toFixed(1)} ${myBot.toFixed(1)} ${lx1.toFixed(1)} ${ly1.toFixed(1)}`,
      `Q ${((lx0 + lx1) / 2 - 1.8).toFixed(1)} ${((ly0 + ly1) / 2).toFixed(1)} ${lx0.toFixed(1)} ${ly0.toFixed(1)}`,
      "Z",
    ].join(" ");

    bands.push({
      id: i + 1,
      path,
      highlightCx: Number(((lerp(70, 12, tMid) + lerp(142, 88, tMid)) / 2).toFixed(1)),
      highlightCy: Number(((lerp(21, 82, tMid) + lerp(25, 97, tMid)) / 2).toFixed(1)),
      highlightRx: 18 + (i % 3) * 4,
    });
  }

  return bands;
}

const ROOF_SNOW_BANDS = buildRoofSnowBands();

export function GingerbreadMeadowBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-0 overflow-hidden select-none opacity-45 sm:opacity-55 lg:opacity-65"
    >
      <svg
        viewBox="0 0 1440 340"
        preserveAspectRatio="xMidYMax slice"
        className="block h-44 w-full sm:h-56 md:h-64 lg:h-72 xl:h-80"
        fill="none"
      >
        <defs>
          <linearGradient id="meadow-back" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#174934" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#091e16" stopOpacity="0.95" />
          </linearGradient>
          <linearGradient id="meadow-mid" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1b543c" stopOpacity="0.92" />
            <stop offset="100%" stopColor="#0a2319" stopOpacity="0.98" />
          </linearGradient>
          <linearGradient id="meadow-front" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#143e2d" />
            <stop offset="100%" stopColor="#071811" />
          </linearGradient>
          <linearGradient id="snow-crest" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fcf9f2" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#fcf9f2" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="ginger-front" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#a66136" />
            <stop offset="100%" stopColor="#774020" />
          </linearGradient>
          <linearGradient id="ginger-side" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#7c4423" />
            <stop offset="100%" stopColor="#522a13" />
          </linearGradient>
          <linearGradient id="ginger-roof-side" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#6c361a" />
            <stop offset="100%" stopColor="#46200d" />
          </linearGradient>
          <linearGradient id="ginger-roof-front" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#854524" />
            <stop offset="100%" stopColor="#5c2c14" />
          </linearGradient>
          <linearGradient id="snow-pillowy" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.94" />
            <stop offset="72%" stopColor="#f4efe6" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#dbe6df" stopOpacity="0.86" />
          </linearGradient>
          <radialGradient id="snow-powder-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.78" />
            <stop offset="60%" stopColor="#fcf9f2" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#fcf9f2" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="window-warm-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#fef08a" stopOpacity="0.95" />
            <stop offset="55%" stopColor="#f59e0b" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Back rolling winter hill */}
        <path
          d="M0 245 Q240 165 520 220 T1060 215 T1440 230 L1440 340 L0 340 Z"
          fill="url(#meadow-back)"
        />
        <path
          d="M0 245 Q240 165 520 220 T1060 215 T1440 230 L1440 244 Q1240 226 1060 228 T520 234 Q240 179 0 258 Z"
          fill="url(#snow-crest)"
        />

        {/* Subtle distant meadow pines */}
        <g opacity="0.55" fill="#0d2f21">
          <path d="M510 218 L494 252 L526 252 Z" />
          <path d="M542 208 L522 252 L562 252 Z" />
          <path d="M845 212 L828 248 L862 248 Z" />
          <path d="M880 202 L858 248 L902 248 Z" />
          <path d="M912 216 L897 248 L927 248 Z" />
        </g>

        {/* Mid-ground meadow hill supporting the gingerbread house */}
        <path
          d="M0 250 Q190 198 395 232 T870 258 T1440 242 L1440 340 L0 340 Z"
          fill="url(#meadow-mid)"
        />
        <path
          d="M0 250 Q190 198 395 232 T870 258 T1440 242 L1440 254 Q1150 264 870 270 T395 244 Q190 210 0 262 Z"
          fill="url(#snow-crest)"
        />

        {/* 35-degree 3/4 Perspective Gingerbread House */}
        <g transform="translate(132, 102)">
          {/* Chimney on the back-left roof slope */}
          <polygon points="56,30 74,25 74,56 56,62" fill="#5e2d16" />
          <polygon points="74,25 84,29 84,58 74,56" fill="#7d3d1f" />
          <polygon points="53,28 74,22 87,27 66,33" fill="#fcf9f2" opacity="0.92" />

          {/* Gentle rising chimney smoke */}
          <circle
            cx="70"
            cy="16"
            r="6"
            fill="#fcf9f2"
            opacity="0.32"
            className="chimney-smoke-1"
          />
          <circle
            cx="76"
            cy="5"
            r="8"
            fill="#fcf9f2"
            opacity="0.22"
            className="chimney-smoke-2"
          />

          {/* Left side wall (receding at ~35 degrees) */}
          <polygon
            points="24,82 96,94 96,162 24,146"
            fill="url(#ginger-side)"
          />

          {/* Front facade wall */}
          <polygon
            points="96,94 188,82 188,150 96,162"
            fill="url(#ginger-front)"
          />

          {/* Front gable triangle */}
          <polygon
            points="96,94 142,32 188,82"
            fill="url(#ginger-front)"
          />

          {/* Icing vertical corner trims */}
          <line
            x1="28"
            y1="86"
            x2="28"
            y2="145"
            stroke="#fcf9f2"
            strokeWidth="3"
            strokeDasharray="5 5"
            strokeOpacity="0.65"
          />
          <line
            x1="96"
            y1="95"
            x2="96"
            y2="160"
            stroke="#fcf9f2"
            strokeWidth="3.5"
            strokeDasharray="6 5"
            strokeOpacity="0.82"
          />
          <line
            x1="184"
            y1="85"
            x2="184"
            y2="148"
            stroke="#fcf9f2"
            strokeWidth="3"
            strokeDasharray="5 5"
            strokeOpacity="0.72"
          />

          {/* Glowing side window */}
          <circle cx="58" cy="118" r="22" fill="url(#window-warm-glow)" opacity="0.8" />
          <polygon
            points="44,104 72,109 72,131 44,125"
            fill="#fde68a"
            stroke="#fcf9f2"
            strokeWidth="2.2"
          />
          <line x1="58" y1="106.5" x2="58" y2="128" stroke="#6c361a" strokeWidth="1.8" />
          <line x1="44" y1="114.5" x2="72" y2="120" stroke="#6c361a" strokeWidth="1.8" />

          {/* Glowing front window */}
          <circle cx="163" cy="114" r="21" fill="url(#window-warm-glow)" />
          <polygon
            points="152,102 174,99 174,122 152,125"
            fill="#fde68a"
            stroke="#fcf9f2"
            strokeWidth="2.2"
          />
          <line x1="163" y1="100.5" x2="163" y2="123.5" stroke="#774020" strokeWidth="1.8" />
          <line x1="152" y1="113.5" x2="174" y2="110.5" stroke="#774020" strokeWidth="1.8" />

          {/* Arched front gingerbread door */}
          <path
            d="M112 159 L112 121 C112 110 136 107 136 118 L136 156 Z"
            fill="#4d2511"
            stroke="#fcf9f2"
            strokeWidth="2.4"
          />
          <circle cx="130" cy="136" r="2.2" fill="#fcd34d" />
          <ellipse
            cx="124"
            cy="124"
            rx="4.8"
            ry="5.2"
            stroke="#22c55e"
            strokeWidth="2.2"
            fill="none"
          />
          <circle cx="124" cy="119" r="1.6" fill="#ef4444" />

          {/* Attic round window */}
          <circle cx="142" cy="64" r="12" fill="url(#window-warm-glow)" />
          <ellipse
            cx="142"
            cy="64"
            rx="7.5"
            ry="8.5"
            fill="#fde68a"
            stroke="#fcf9f2"
            strokeWidth="2"
          />

          {/* Broad visible left-side roof plane */}
          <polygon
            points="12,82 70,22 142,26 88,97"
            fill="url(#ginger-roof-side)"
          />

          {/* Front-right pitched roof overhang & bargeboard */}
          <polygon
            points="142,26 198,82 190,87 142,35 95,99 88,97"
            fill="url(#ginger-roof-front)"
          />

          {/* Scalloped icing along side eave and front gable eaves */}
          <path
            d="M14 83 Q25 91 36 86 T58 90 T80 95 Q85 99 90 97"
            stroke="#fcf9f2"
            strokeWidth="3.2"
            strokeLinecap="round"
            fill="none"
            opacity="0.86"
          />
          <path
            d="M92 96 L142 32 L194 84"
            stroke="#fcf9f2"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
            opacity="0.9"
          />

          {/* Gumdrop accents */}
          <circle cx="116" cy="65" r="2.8" fill="#ef4444" />
          <circle cx="129" cy="49" r="2.8" fill="#34d399" />
          <circle cx="156" cy="47" r="2.8" fill="#fbbf24" />
          <circle cx="171" cy="62" r="2.8" fill="#ef4444" />

          {/* 10 progressive subtle snow layers (25s buildup + ~6.5s weighted cascade) */}
          {ROOF_SNOW_BANDS.map((band) => (
            <g key={band.id} className={`snow-band snow-band-${band.id}`}>
              <path d={band.path} fill="url(#snow-pillowy)" />
              <ellipse
                cx={band.highlightCx}
                cy={band.highlightCy}
                rx={band.highlightRx}
                ry="3.2"
                fill="#ffffff"
                opacity="0.72"
              />
            </g>
          ))}

          {/* Right-front overhang snow crest */}
          <g className="snow-right-crest">
            <path
              d="M142 24 Q158 36 174 52 Q188 66 200 81 Q194 87 185 81 Q168 62 142 35 Z"
              fill="url(#snow-pillowy)"
            />
          </g>

          {/* Tumbling snow chunks breaking loose during the 6s discharge */}
          <g className="snow-avalanche-chunk-1" fill="#fcf9f2">
            <ellipse cx="26" cy="86" rx="10" ry="6.5" />
            <circle cx="17" cy="91" r="4.5" opacity="0.9" />
          </g>
          <g className="snow-avalanche-chunk-2" fill="#fcf9f2">
            <ellipse cx="56" cy="94" rx="12" ry="7" />
            <circle cx="44" cy="99" r="5" opacity="0.88" />
            <circle cx="67" cy="98" r="4" opacity="0.82" />
          </g>
          <g className="snow-avalanche-chunk-3" fill="#fcf9f2">
            <ellipse cx="82" cy="96" rx="11" ry="6.5" />
            <circle cx="72" cy="102" r="4.5" opacity="0.85" />
          </g>

          {/* Soft snow-powder plume billowing as snow lands on the hill */}
          <g className="snow-landing-plume">
            <circle cx="14" cy="138" r="24" fill="url(#snow-powder-glow)" />
            <circle cx="42" cy="146" r="28" fill="url(#snow-powder-glow)" />
            <circle cx="68" cy="150" r="22" fill="url(#snow-powder-glow)" />
          </g>
        </g>

        {/* Foreground meadow swell & subtle snow mounds */}
        <path
          d="M0 286 Q310 248 640 284 T1220 278 T1440 290 L1440 340 L0 340 Z"
          fill="url(#meadow-front)"
        />
        <path
          d="M0 286 Q310 248 640 284 T1220 278 T1440 290 L1440 300 Q1220 288 940 296 T310 258 Q155 270 0 296 Z"
          fill="url(#snow-crest)"
        />

        {/* Subtle meadow snow tufts */}
        <ellipse cx="242" cy="274" rx="58" ry="8" fill="#fcf9f2" opacity="0.16" />
        <ellipse cx="690" cy="296" rx="74" ry="7" fill="#fcf9f2" opacity="0.12" />
        <ellipse cx="1110" cy="288" rx="64" ry="7" fill="#fcf9f2" opacity="0.13" />
      </svg>
    </div>
  );
}

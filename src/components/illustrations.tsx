// Illustrations techniques vectorielles (pas de fausses photos).

export function LaserHeroArt() {
  return (
    <svg viewBox="0 0 560 460" className="h-auto w-full" role="img" aria-label="Tête laser découpant une pièce dans une plaque">
      <defs>
        <linearGradient id="plate" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#6d7563" />
          <stop offset="1" stopColor="#3b4233" />
        </linearGradient>
        <linearGradient id="beam" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#F47C32" stopOpacity="0" />
          <stop offset="1" stopColor="#FFB27A" />
        </linearGradient>
        <radialGradient id="spark">
          <stop offset="0" stopColor="#fff" />
          <stop offset=".35" stopColor="#FFD2A8" />
          <stop offset="1" stopColor="#F47C32" stopOpacity="0" />
        </radialGradient>
        <pattern id="brush" width="4" height="4" patternUnits="userSpaceOnUse">
          <path d="M0 2h4" stroke="#ffffff" strokeOpacity=".05" />
        </pattern>
      </defs>
      {/* plaque en perspective */}
      <g transform="translate(40 250) skewX(-28) scale(1 .55)">
        <rect width="520" height="320" rx="6" fill="url(#plate)" />
        <rect width="520" height="320" rx="6" fill="url(#brush)" />
        {/* pièces déjà découpées */}
        <g fill="none" stroke="#FAF9F5" strokeOpacity=".55" strokeWidth="2.2">
          <rect x="40" y="40" width="140" height="100" rx="14" />
          <circle cx="75" cy="75" r="9" /><circle cx="145" cy="105" r="9" />
          <rect x="40" y="170" width="140" height="100" rx="14" />
          <circle cx="75" cy="205" r="9" /><circle cx="145" cy="235" r="9" />
        </g>
        {/* pièce en cours : tracé animé */}
        <g className="beam" fill="none" stroke="#F47C32" strokeWidth="3">
          <path d="M240 60 h180 a20 20 0 0 1 20 20 v160 a20 20 0 0 1 -20 20 h-180 a20 20 0 0 1 -20 -20 v-160 a20 20 0 0 1 20 -20z" />
        </g>
        <path d="M240 60 h180 a20 20 0 0 1 20 20 v160 a20 20 0 0 1 -20 20 h-180 a20 20 0 0 1 -20 -20 v-160 a20 20 0 0 1 20 -20z" fill="none" stroke="#FAF9F5" strokeOpacity=".18" strokeDasharray="6 6" strokeWidth="2" />
        <circle cx="330" cy="160" r="38" fill="none" stroke="#FAF9F5" strokeOpacity=".3" strokeDasharray="4 6" strokeWidth="2" />
      </g>
      {/* tête laser */}
      <g transform="translate(300 30)">
        <rect x="-60" y="-30" width="120" height="44" rx="8" fill="#30392A" />
        <rect x="-60" y="-30" width="120" height="8" rx="4" fill="#49533B" />
        <path d="M-34 14h68l-14 70h-40z" fill="#242424" />
        <path d="M-12 84h24l-6 26h-12z" fill="#49533B" />
        <rect x="-44" y="-18" width="22" height="6" rx="3" fill="#F47C32" />
        <rect x="-60" y="-80" width="120" height="50" fill="none" stroke="#FAF9F5" strokeOpacity=".15" strokeDasharray="3 5" />
      </g>
      <rect x="297" y="140" width="6" height="186" fill="url(#beam)" />
      <circle cx="300" cy="328" r="22" fill="url(#spark)" />
      {/* cotes techniques */}
      <g stroke="#FAF9F5" strokeOpacity=".45" fill="#FAF9F5" fillOpacity=".7" fontFamily="Space Grotesk Variable" fontSize="12">
        <path d="M40 440 h300" />
        <path d="M40 434 v12 M340 434 v12" />
        <text x="160" y="432" stroke="none">300,0 mm</text>
        <text x="420" y="214" stroke="none">±0,1</text>
      </g>
    </svg>
  );
}

export function MaterialSwatch({ kind }: { kind: "bois" | "metal" | "plastique" | "autres" }) {
  if (kind === "bois") return <div className="tex-wood h-full w-full" />;
  if (kind === "metal") return <div className="tex-steel h-full w-full" />;
  if (kind === "plastique")
    return (
      <div className="relative h-full w-full bg-[#dfe9ea]">
        <div className="tex-acrylic absolute inset-0" />
        <div className="absolute inset-6 rounded-lg border-2 border-white/80 bg-orange/25 backdrop-blur-sm" />
      </div>
    );
  return (
    <div className="h-full w-full bg-[#b9a684]" style={{ backgroundImage: "radial-gradient(rgba(60,40,20,.25) 1px, transparent 1.5px)", backgroundSize: "7px 7px" }} />
  );
}

export function StepIcon({ n }: { n: number }) {
  const paths = [
    "M12 4v12m0-12l-5 5m5-5l5 5M5 20h14", // import
    "M4 6h16M4 12h10M4 18h6", // config
    "M6 12l4 4 8-9", // valider
    "M3 7h11v9H3zM14 10h4l3 3v3h-7zM7 19a2 2 0 100-4 2 2 0 000 4zm10 0a2 2 0 100-4 2 2 0 000 4z", // livraison
  ];
  return (
    <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d={paths[n]} />
    </svg>
  );
}

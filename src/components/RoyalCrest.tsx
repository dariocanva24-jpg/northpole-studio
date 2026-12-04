export function NorthStarCrest({ className = 'h-8 w-8' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id="royalGold" x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFF0B8" />
          <stop offset="50%" stopColor="#D4AF37" />
          <stop offset="100%" stopColor="#9A7213" />
        </linearGradient>
      </defs>
      <circle cx="32" cy="32" r="28" stroke="url(#royalGold)" strokeWidth="1.5" strokeDasharray="3 3" opacity="0.7" />
      <path
        d="M32 6L36.8 25.2L56 32L36.8 38.8L32 58L27.2 38.8L8 32L27.2 25.2L32 6Z"
        fill="url(#royalGold)"
      />
      <path
        d="M32 18L34.5 29.5L46 32L34.5 34.5L32 46L29.5 34.5L18 32L29.5 29.5L32 18Z"
        fill="#0B132B"
        opacity="0.35"
      />
    </svg>
  );
}

export function WaxSealIcon({ className = 'h-16 w-16', label = '2026' }: { className?: string; label?: string }) {
  return (
    <svg viewBox="0 0 96 96" fill="none" aria-hidden="true" className={className}>
      <defs>
        <radialGradient id="waxGrad" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#DF424C" />
          <stop offset="55%" stopColor="#9E1B24" />
          <stop offset="100%" stopColor="#5B090F" />
        </radialGradient>
      </defs>
      <path d="M35 66L26 92L39 84L48 93L48 66Z" fill="#781118" />
      <path d="M48 66L50 93L61 84L72 92L61 66Z" fill="#9E1B24" />
      <circle cx="48" cy="44" r="34" fill="url(#waxGrad)" stroke="#680B12" strokeWidth="2.5" />
      <circle cx="48" cy="44" r="25" stroke="#F5DFAD" strokeOpacity="0.45" strokeWidth="1.75" strokeDasharray="2 2" />
      <text
        x="48"
        y="48"
        textAnchor="middle"
        fill="#F8E7BF"
        fontFamily="Cinzel, Georgia, serif"
        fontWeight="700"
        fontSize="14"
      >
        {label}
      </text>
    </svg>
  );
}

export function RoyalHeraldicCrest({ className = 'h-20 w-24' }: { className?: string }) {
  return (
    <svg viewBox="0 0 140 110" fill="none" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id="crestGold" x1="15" y1="8" x2="125" y2="102" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FCF6BA" />
          <stop offset="42%" stopColor="#D4AF37" />
          <stop offset="78%" stopColor="#BF953F" />
          <stop offset="100%" stopColor="#8A6114" />
        </linearGradient>
      </defs>
      {/* Royal Crown */}
      <path
        d="M52 26 L56 14 L64 21 L70 11 L76 21 L84 14 L88 26 Z"
        fill="url(#crestGold)"
        stroke="#FCF6BA"
        strokeWidth="0.9"
      />
      <rect x="51" y="26" width="38" height="4" rx="2" fill="url(#crestGold)" />
      {/* Left & Right Heraldic Supporters / Ornamental Scrolls */}
      <path
        d="M46 42 C32 34, 22 44, 25 58 C27 68, 36 74, 46 76 M28 46 C20 50, 18 62, 26 70"
        stroke="url(#crestGold)"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M94 42 C108 34, 118 44, 115 58 C113 68, 104 74, 94 76 M112 46 C120 50, 122 62, 114 70"
        stroke="url(#crestGold)"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      {/* Laurel Wreath Arcs */}
      <path
        d="M44 79 C32 72, 30 50, 42 36 M96 79 C108 72, 110 50, 98 36"
        stroke="#FCF6BA"
        strokeWidth="1.4"
        strokeDasharray="3 3"
        opacity="0.75"
      />
      {/* Central Quartered Shield */}
      <path
        d="M48 35 H92 V61 C92 75, 70 86, 70 86 C70 86, 48 75, 48 61 Z"
        fill="#081229"
        stroke="url(#crestGold)"
        strokeWidth="2.4"
      />
      <line x1="70" y1="36" x2="70" y2="83" stroke="url(#crestGold)" strokeWidth="1.3" opacity="0.75" />
      <line x1="50" y1="57" x2="90" y2="57" stroke="url(#crestGold)" strokeWidth="1.3" opacity="0.75" />
      {/* Inner North Star */}
      <path
        d="M70 41 L72.5 53 L84 57 L72.5 61 L70 73 L67.5 61 L56 57 L67.5 53 Z"
        fill="url(#crestGold)"
      />
      {/* Bottom Scroll Ribbon */}
      <path
        d="M36 86 Q70 98 104 86 L98 94 Q70 104 42 94 Z"
        fill="url(#crestGold)"
      />
      <circle cx="70" cy="8" r="2.2" fill="#FCF6BA" />
      <circle cx="56" cy="12" r="1.6" fill="#FCF6BA" />
      <circle cx="84" cy="12" r="1.6" fill="#FCF6BA" />
    </svg>
  );
}

export function BaroqueFlourish({
  flip = false,
  className = 'h-5 w-56',
}: {
  flip?: boolean;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 260 28"
      fill="none"
      aria-hidden="true"
      className={`${className} ${flip ? 'rotate-180' : ''}`}
    >
      <defs>
        <linearGradient id="flourishGold" x1="0" y1="0" x2="260" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#AA771C" stopOpacity="0.2" />
          <stop offset="30%" stopColor="#D4AF37" />
          <stop offset="50%" stopColor="#FCF6BA" />
          <stop offset="70%" stopColor="#D4AF37" />
          <stop offset="100%" stopColor="#AA771C" stopOpacity="0.2" />
        </linearGradient>
      </defs>
      <path
        d="M12 20 C42 20, 56 8, 78 14 C94 18, 108 22, 130 8 C152 22, 166 18, 182 14 C204 8, 218 20, 248 20"
        stroke="url(#flourishGold)"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <path
        d="M68 20 C76 24, 86 22, 90 16 M192 20 C184 24, 174 22, 170 16"
        stroke="url(#flourishGold)"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <circle cx="130" cy="6" r="2.4" fill="#FCF6BA" />
      <circle cx="116" cy="14" r="1.5" fill="#D4AF37" />
      <circle cx="144" cy="14" r="1.5" fill="#D4AF37" />
    </svg>
  );
}

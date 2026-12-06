/**
 * Dos Mañanas — marca definitiva.
 * Concepto 3: sello de lacre con dos amaneceres (25 de diciembre y 6 de enero).
 * Materiales: oro cálido (#FFF8DC -> #F5D061 -> #A8791A) y lacre (#B3242D -> #57080F),
 * los mismos del certificado y del sobre lacrado del producto.
 */
export function DosMananasMark({
  className = 'h-7 w-7',
  title = 'Dos Mañanas',
}: {
  className?: string;
  title?: string;
}) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      role="img"
      aria-label={title}
      className={className}
    >
      <defs>
        <radialGradient id="dmSealWax" cx="34%" cy="26%" r="78%">
          <stop offset="0%" stopColor="#F08A8F" />
          <stop offset="40%" stopColor="#B3242D" />
          <stop offset="100%" stopColor="#57080F" />
        </radialGradient>
        <linearGradient id="dmSealGold" x1="18" y1="14" x2="46" y2="46" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFF8DC" />
          <stop offset="45%" stopColor="#F5D061" />
          <stop offset="100%" stopColor="#A8791A" />
        </linearGradient>
        <linearGradient id="dmSunA" x1="14" y1="26" x2="36" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFDF2" />
          <stop offset="55%" stopColor="#FFE9AE" />
          <stop offset="100%" stopColor="#EFC25C" />
        </linearGradient>
        <linearGradient id="dmSunB" x1="34" y1="24" x2="54" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFF3D0" />
          <stop offset="60%" stopColor="#F0C867" />
          <stop offset="100%" stopColor="#B5872A" />
        </linearGradient>
      </defs>

      <circle cx="32" cy="32" r="30" fill="url(#dmSealWax)" />
      <circle cx="32" cy="32" r="30" stroke="#4E070D" strokeOpacity="0.55" strokeWidth="1.1" />
      <circle
        cx="32"
        cy="32"
        r="26.2"
        stroke="url(#dmSealGold)"
        strokeOpacity="0.55"
        strokeWidth="1"
        strokeDasharray="1.7 2.3"
      />

      {/* segunda mañana: sol pequeño y alto */}
      <path d="M52.2 33.4 A6.4 6.4 0 0 0 39.4 33.4 Z" fill="url(#dmSunB)" />
      <path
        d="M52.2 33.4 A6.4 6.4 0 0 0 39.4 33.4 Z"
        stroke="#8A6415"
        strokeOpacity="0.45"
        strokeWidth="0.8"
      />
      <g stroke="url(#dmSealGold)" strokeWidth="1.1" strokeLinecap="round" opacity="0.9">
        <path d="M45.8 22.6 V19.2" />
        <path d="M38.6 25.4 L36.4 22.9" />
        <path d="M53.2 25.4 L55.4 22.9" />
      </g>

      {/* primera mañana: sol grande */}
      <path d="M36.6 41.6 A12 12 0 0 0 12.6 41.6 Z" fill="url(#dmSunA)" />
      <path
        d="M36.6 41.6 A12 12 0 0 0 12.6 41.6"
        stroke="#8A6415"
        strokeOpacity="0.35"
        strokeWidth="0.9"
      />
      <g stroke="url(#dmSealGold)" strokeWidth="1.3" strokeLinecap="round">
        <path d="M24.6 23.6 V18.4" />
        <path d="M16.4 27 L12.4 23.1" />
        <path d="M32.8 27 L36.8 23.1" />
        <path d="M11.6 33 H6.8" />
        <path d="M37.6 33 H42.4" />
      </g>

      {/* horizonte */}
      <path d="M9.4 41.6 H54.6" stroke="url(#dmSealGold)" strokeWidth="1.6" strokeLinecap="round" />
      <path
        d="M12.4 47 C18.6 50 45.4 50 51.6 47"
        stroke="url(#dmSealGold)"
        strokeOpacity="0.5"
        strokeWidth="1.15"
        strokeLinecap="round"
      />
    </svg>
  );
}

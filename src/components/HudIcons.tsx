export function FantoriaCrest({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 460 132"
      className={className}
      role="img"
      aria-label="FANTORIA – World of Adventure"
    >
      <defs>
        <linearGradient id="fantoriaGold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFF2B2" />
          <stop offset="48%" stopColor="#FFD36B" />
          <stop offset="100%" stopColor="#D99B2E" />
        </linearGradient>
        <linearGradient id="fantoriaCrystal" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#9BE8FF" />
          <stop offset="55%" stopColor="#65CFFF" />
          <stop offset="100%" stopColor="#985CEB" />
        </linearGradient>
      </defs>

      {/* Ornamental top diamond crystal emblem */}
      <g transform="translate(230, 22)">
        <line x1="-155" y1="0" x2="-28" y2="0" stroke="#FFD36B" strokeWidth="2" strokeOpacity="0.8" />
        <line x1="28" y1="0" x2="155" y2="0" stroke="#FFD36B" strokeWidth="2" strokeOpacity="0.8" />
        <polygon points="0,-18 14,0 0,18 -14,0" fill="#172A45" stroke="#FFD36B" strokeWidth="2.4" />
        <polygon points="0,-13 9,0 0,13 -9,0" fill="url(#fantoriaCrystal)" />
        <polygon points="0,-13 9,0 0,-2" fill="#F4FBFF" opacity="0.65" />
      </g>

      {/* Main stylized engraved FANTORIA title */}
      <text
        x="230"
        y="86"
        textAnchor="middle"
        fontFamily="Cinzel, Georgia, serif"
        fontWeight="800"
        fontSize="60"
        letterSpacing="6"
        fill="#172A45"
        stroke="#172A45"
        strokeWidth="12"
        strokeLinejoin="round"
        style={{ paintOrder: 'stroke fill' }}
      >
        FANTORIA
      </text>
      <text
        x="230"
        y="86"
        textAnchor="middle"
        fontFamily="Cinzel, Georgia, serif"
        fontWeight="800"
        fontSize="60"
        letterSpacing="6"
        fill="url(#fantoriaGold)"
      >
        FANTORIA
      </text>

      {/* Clean subtitle */}
      <text
        x="230"
        y="116"
        textAnchor="middle"
        fontFamily="Nunito, system-ui, sans-serif"
        fontWeight="800"
        fontSize="14.5"
        letterSpacing="5.5"
        fill="#F4FBFF"
        stroke="#172A45"
        strokeWidth="4.5"
        strokeLinejoin="round"
        style={{ paintOrder: 'stroke fill' }}
      >
        WORLD OF ADVENTURE
      </text>
    </svg>
  );
}

export function CrystalIcon({ size = 20, color = '#65CFFF' }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <polygon
        points="12,2 20,9 12,22 4,9"
        fill={color}
        stroke="#172A45"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <polygon points="12,3.5 18.5,9 12,11 5.5,9" fill="#FFFFFF" fillOpacity="0.45" />
    </svg>
  );
}

export function HeartIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M12 20.5s-7.5-4.7-9.2-9.2C1.6 7.8 3.8 4.5 7.3 4.5c2 0 3.7 1.1 4.7 2.8 1-1.7 2.7-2.8 4.7-2.8 3.5 0 5.7 3.3 4.5 6.8-1.7 4.5-9.2 9.2-9.2 9.2z"
        fill="#F05D6C"
        stroke="#172A45"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M6.2 8.2c.4-1.2 1.5-1.9 2.7-1.9" stroke="#FFD6DC" strokeWidth="1.6" strokeLinecap="round" fill="none" />
    </svg>
  );
}

export function EnergyIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <polygon
        points="13,2 4,13 11,13 9,22 20,10 13,10"
        fill="#FFD36B"
        stroke="#172A45"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <polygon points="12.5,4.2 6.8,11.6 11.4,11.6" fill="#FFF7D1" fillOpacity="0.6" />
    </svg>
  );
}

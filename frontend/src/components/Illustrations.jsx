export function BrandCapIcon({ className = "brand-cap-svg" }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M18 6L3 13.5L18 21L33 13.5L18 6Z"
        fill="currentColor"
      />
      <path
        d="M8.5 17.5V24.5C8.5 27.2 12.8 29.5 18 29.5C23.2 29.5 27.5 27.2 27.5 24.5V17.5L18 22.3L8.5 17.5Z"
        fill="currentColor"
        opacity="0.88"
      />
      <path
        d="M31 15V23.5"
        stroke="#FACC15"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <circle cx="31" cy="24.5" r="2" fill="#FACC15" />
    </svg>
  );
}

export function LandingIllustration() {
  return (
    <svg
      viewBox="0 0 340 260"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="landing-svg-art"
      aria-hidden="true"
    >
      <circle cx="170" cy="135" r="105" fill="url(#softHalo)" />
      {/* Livres empilés */}
      <rect x="64" y="196" width="136" height="22" rx="8" fill="#5B21B6" />
      <rect x="74" y="176" width="122" height="20" rx="7" fill="#7C3AED" />
      {/* Feuille / Quiz */}
      <rect
        x="96"
        y="58"
        width="130"
        height="132"
        rx="18"
        fill="#FFFFFF"
        stroke="#DDD6FE"
        strokeWidth="2"
      />
      <rect x="116" y="84" width="22" height="22" rx="6" fill="#EDE9FE" />
      <path
        d="M121 95L125 99L133 91"
        stroke="#6D28D9"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect x="148" y="90" width="60" height="10" rx="5" fill="#DDD6FE" />

      <rect x="116" y="118" width="22" height="22" rx="6" fill="#FCE7F3" />
      <path
        d="M121 129L125 133L133 125"
        stroke="#EC4899"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect x="148" y="124" width="52" height="10" rx="5" fill="#FBCFE8" />

      <rect x="116" y="152" width="22" height="22" rx="6" fill="#EDE9FE" />
      <path
        d="M121 163L125 167L133 159"
        stroke="#6D28D9"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect x="148" y="158" width="58" height="10" rx="5" fill="#DDD6FE" />

      {/* Chapeau de diplômé */}
      <path d="M161 20L106 44L161 68L216 44L161 20Z" fill="#4C1D95" />
      <path
        d="M128 54V70C128 76 143 81 161 81C179 81 194 76 194 70V54L161 68L128 54Z"
        fill="#6D28D9"
      />
      <path
        d="M210 47V67"
        stroke="#FACC15"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <circle cx="210" cy="69" r="3.5" fill="#FACC15" />

      {/* Trophée doré */}
      <path
        d="M226 122H280V148C280 163 268 175 253 175C238 175 226 163 226 148V122Z"
        fill="#FACC15"
        stroke="#D97706"
        strokeWidth="2"
      />
      <path
        d="M226 130H214C214 142 219 150 226 152"
        stroke="#D97706"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M280 130H292C292 142 287 150 280 152"
        stroke="#D97706"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <rect x="247" y="175" width="12" height="20" fill="#D97706" />
      <rect x="232" y="194" width="42" height="12" rx="6" fill="#5B21B6" />

      {/* Étoiles */}
      <circle cx="62" cy="86" r="6" fill="#FACC15" />
      <circle cx="288" cy="74" r="7" fill="#EC4899" opacity="0.85" />
      <circle cx="296" cy="198" r="5" fill="#8B5CF6" opacity="0.7" />
      <defs>
        <linearGradient id="softHalo" x1="65" y1="30" x2="275" y2="240">
          <stop offset="0%" stopColor="#EDE9FE" />
          <stop offset="100%" stopColor="#FCE7F3" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function TrophyIllustration() {
  return (
    <svg
      viewBox="0 0 110 110"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="trophy-svg-art"
      aria-hidden="true"
    >
      <circle cx="55" cy="55" r="50" fill="url(#trophyBg)" />
      <path
        d="M34 30H76V50C76 61.598 66.598 71 55 71C43.402 71 34 61.598 34 50V30Z"
        fill="#FACC15"
        stroke="#CA8A04"
        strokeWidth="2.5"
      />
      <path
        d="M34 36H24C24 46 28 53 34 55"
        stroke="#CA8A04"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path
        d="M76 36H86C86 46 82 53 76 55"
        stroke="#CA8A04"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <rect x="50" y="71" width="10" height="12" fill="#CA8A04" />
      <rect x="38" y="82" width="34" height="9" rx="4.5" fill="#7C3AED" />
      <circle cx="24" cy="24" r="4" fill="#EC4899" />
      <circle cx="88" cy="26" r="3.5" fill="#FACC15" />
      <defs>
        <linearGradient id="trophyBg" x1="10" y1="10" x2="100" y2="100">
          <stop offset="0%" stopColor="#FAF5FF" />
          <stop offset="100%" stopColor="#FCE7F3" />
        </linearGradient>
      </defs>
    </svg>
  );
}

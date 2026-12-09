// 고해상도 커스텀 벡터 SVG 아이콘 (Data URI로 변환해 Canvas & HTML에서 공용 사용)

export const SVG_STRINGS = {
  hand: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <defs>
      <linearGradient id="hg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#99f6e4"/>
        <stop offset="100%" stop-color="#14b8a6"/>
      </linearGradient>
    </defs>
    <path d="M22 33V16a3.5 3.5 0 0 1 7 0v14m0-17a3.5 3.5 0 0 1 7 0v17m0-14a3.5 3.5 0 0 1 7 0v16m0-10a3.5 3.5 0 0 1 7 0v16c0 10-7.5 18-17.5 18h-2c-7.5 0-13.5-4.5-16.5-11.5l-4.2-9.2a3.5 3.5 0 0 1 6.2-3.1L22 36z"
      fill="url(#hg)" stroke="#ffffff" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`,

  foot: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <defs>
      <linearGradient id="fg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#fed7aa"/>
        <stop offset="100%" stop-color="#f97316"/>
      </linearGradient>
    </defs>
    <path d="M25 22c5.5-2 12 2.5 13 9.5 1 6.5-2 10.5-1.5 14.5.5 4 3 7.5-1.5 10.5-4.5 2.8-11 1-13-4.5-1.8-5-4-11-3.5-17.5C19 28 20.5 23.8 25 22z"
      fill="url(#fg)" stroke="#ffffff" stroke-width="2.6" stroke-linejoin="round"/>
    <circle cx="19" cy="14" r="3.4" fill="url(#fg)" stroke="#ffffff" stroke-width="2.2"/>
    <circle cx="27" cy="11" r="3.8" fill="url(#fg)" stroke="#ffffff" stroke-width="2.2"/>
    <circle cx="35.5" cy="12.5" r="3.3" fill="url(#fg)" stroke="#ffffff" stroke-width="2.2"/>
    <circle cx="42.5" cy="16.5" r="2.8" fill="url(#fg)" stroke="#ffffff" stroke-width="2.2"/>
    <circle cx="47" cy="22.5" r="2.3" fill="url(#fg)" stroke="#ffffff" stroke-width="2.2"/>
  </svg>`,

  gold: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <defs>
      <linearGradient id="gg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#fef08a"/>
        <stop offset="55%" stop-color="#facc15"/>
        <stop offset="100%" stop-color="#eab308"/>
      </linearGradient>
    </defs>
    <path d="M32 6l7.6 15.4 17 2.5-12.3 12 2.9 16.9L32 44.8 16.8 52.8l2.9-16.9L7.4 23.9l17-2.5z"
      fill="url(#gg)" stroke="#ffffff" stroke-width="2.8" stroke-linejoin="round"/>
    <circle cx="26" cy="24" r="3" fill="#ffffff" opacity="0.7"/>
  </svg>`,

  bomb: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <defs>
      <radialGradient id="bg" cx="35%" cy="35%" r="65%">
        <stop offset="0%" stop-color="#475569"/>
        <stop offset="60%" stop-color="#1e293b"/>
        <stop offset="100%" stop-color="#090d16"/>
      </radialGradient>
    </defs>
    <path d="M38 18c2-6 7-9 12-7" fill="none" stroke="#cbd5e1" stroke-width="3" stroke-linecap="round"/>
    <path d="M51 7l2 4 4 1-3 3 1 4-4-2-4 2 1-4-3-3 4-1z" fill="#facc15" stroke="#f97316" stroke-width="1.2"/>
    <rect x="27" y="15" width="10" height="7" rx="2" fill="#64748b" stroke="#ffffff" stroke-width="2"/>
    <circle cx="32" cy="39" r="18" fill="url(#bg)" stroke="#fb7185" stroke-width="2.8"/>
    <ellipse cx="25" cy="32" rx="4.5" ry="2.5" transform="rotate(-35 25 32)" fill="#ffffff" opacity="0.55"/>
  </svg>`,

  // 권투 글러브 (손) & 스니커즈 (발)
  hand_boxing: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <defs>
      <linearGradient id="hbg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#5eead4"/>
        <stop offset="100%" stop-color="#0f766e"/>
      </linearGradient>
    </defs>
    <path d="M18 24c0-9 7-14 16-14s16 5 16 14v8c0 7-4 12-10 13H24c-4-1-6-5-6-10v-2c-4 0-6-3-6-6s2-5 6-5z"
      fill="url(#hbg)" stroke="#ffffff" stroke-width="2.8" stroke-linejoin="round"/>
    <rect x="22" y="45" width="22" height="9" rx="3" fill="#0d9488" stroke="#ffffff" stroke-width="2.4"/>
    <ellipse cx="38" cy="20" rx="6" ry="3" transform="rotate(-20 38 20)" fill="#ffffff" opacity="0.45"/>
  </svg>`,

  foot_boxing: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <defs>
      <linearGradient id="fbg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#fdba74"/>
        <stop offset="100%" stop-color="#ea580c"/>
      </linearGradient>
    </defs>
    <path d="M14 38V20l12 4 6-6 8 10c6 2 14 4 14 11v5H14z"
      fill="url(#fbg)" stroke="#ffffff" stroke-width="2.6" stroke-linejoin="round"/>
    <rect x="12" y="44" width="44" height="7" rx="3.5" fill="#ffffff"/>
    <path d="M29 28l6-2M32 33l6-2" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round"/>
  </svg>`,

  // 고양이 앞발 젤리 (손) & 곰돌이 발바닥 (발)
  hand_cute: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <ellipse cx="32" cy="41" rx="14" ry="12" fill="#99f6e4" stroke="#ffffff" stroke-width="2.6"/>
    <circle cx="15" cy="26" r="5" fill="#99f6e4" stroke="#ffffff" stroke-width="2.4"/>
    <circle cx="26" cy="18" r="5.5" fill="#99f6e4" stroke="#ffffff" stroke-width="2.4"/>
    <circle cx="38" cy="18" r="5.5" fill="#99f6e4" stroke="#ffffff" stroke-width="2.4"/>
    <circle cx="49" cy="26" r="5" fill="#99f6e4" stroke="#ffffff" stroke-width="2.4"/>
    <ellipse cx="32" cy="42" rx="7" ry="5.5" fill="#f472b6"/>
  </svg>`,

  foot_cute: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <path d="M22 36c0-7 4-11 10-11s10 4 10 11c0 6-2 15-10 15s-10-9-10-15z" fill="#fed7aa" stroke="#ffffff" stroke-width="2.6"/>
    <circle cx="18" cy="19" r="4" fill="#fed7aa" stroke="#ffffff" stroke-width="2.2"/>
    <circle cx="27" cy="14" r="4.5" fill="#fed7aa" stroke="#ffffff" stroke-width="2.2"/>
    <circle cx="37" cy="14" r="4.5" fill="#fed7aa" stroke="#ffffff" stroke-width="2.2"/>
    <circle cx="46" cy="19" r="4" fill="#fed7aa" stroke="#ffffff" stroke-width="2.2"/>
    <ellipse cx="32" cy="37" rx="5.5" ry="6.5" fill="#fb7185"/>
  </svg>`,
};

export function toDataUri(svg) {
  return "data:image/svg+xml;utf8," + encodeURIComponent(svg);
}

export function loadIconImages() {
  const images = {};
  for (const [key, svg] of Object.entries(SVG_STRINGS)) {
    const img = new Image();
    img.src = toDataUri(svg);
    images[key] = img;
  }
  return images;
}

// Stitch "Obsidian & Bronze" Dark-Fantasy Visual System & High-Res SVG Illustrations
// Zero external runtime dependencies — pure procedural SVG strings with rich metallic,
// leather, wood-grain, and gem gradients for offscreen bitmap caching.

export const THEME = {
  // Deep Obsidian Base
  bgTop: '#0A0E17',
  bgMid: '#0D121D',
  bgBot: '#0F131C',

  // Layered Material Surfaces
  slotLocked: '#0D111A',
  slotLockedInner: '#131823',
  woodTray: '#161B26',
  woodTrayDark: '#10141D',
  leatherCell: '#1B212E',
  leatherCellDeep: '#141924',
  leatherStitch: 'rgba(158, 123, 79, 0.25)',
  ironPanel: '#242B3A',
  ironPanelDark: '#1A202C',
  ironBevel: '#07090E',

  // Metal & Semantic Accents
  gold: '#F4C860',
  goldBright: '#FFE7B8',
  goldTopRim: 'rgba(244, 200, 96, 0.35)',
  bronze: '#9E7B4F',
  bronzeDark: '#5C4529',
  bronzeLight: '#C9A472',
  emerald: '#10B981',
  emeraldBright: '#4EDEA3',
  emeraldBevel: '#065F46',
  crimson: '#EF4444',
  crimsonDark: '#991B1B',
  iceCyan: '#06B6D4',
  iceCyanBright: '#67E8F9',
};

export const ITEM_ART_IDS = [
  'short_sword',
  'greatsword',
  'poison_dagger',
  'wooden_shield',
  'tower_shield',
  'thornmail',
  'whetstone',
  'hourglass',
  'money_pouch',
];

export const ENEMY_ART_KINDS = [
  'slime',
  'goblin',
  'beast',
  'skeleton',
  'elite',
  'assassin',
  'ogre',
  'boss',
];

export const RELIC_ART_IDS = [
  'keen_edge',
  'chronos_gear',
  'iron_bastion',
  'venom_flask',
  'spiked_carapace',
  'blood_chalice',
  'golden_compass',
  'berserk_crit',
];

const ITEM_ID_ALIASES = {
  wood_shield: 'wooden_shield',
  thorns_armor: 'thornmail',
  coin_pouch: 'money_pouch',
};

export function normalizeItemArtId(itemId) {
  return ITEM_ID_ALIASES[itemId] || itemId;
}

export function svgToDataUri(svgString) {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgString.trim())}`;
}

function wrapSvg(viewBox, body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" width="160" height="160">${body}</svg>`;
}

const ITEM_SVGS = {
  // 1. Short Sword: forged steel blade, double-bevel ridge highlight, bronze guard, leather grip, gilded pommel
  short_sword: wrapSvg(
    '0 0 128 128',
    `<defs>
      <linearGradient id="ssBladeL" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#F8FAFC"/>
        <stop offset="45%" stop-color="#CBD5E1"/>
        <stop offset="100%" stop-color="#64748B"/>
      </linearGradient>
      <linearGradient id="ssBladeR" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#94A3B8"/>
        <stop offset="60%" stop-color="#475569"/>
        <stop offset="100%" stop-color="#1E293B"/>
      </linearGradient>
      <linearGradient id="ssBronze" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#FFE7B8"/>
        <stop offset="40%" stop-color="#C9A472"/>
        <stop offset="80%" stop-color="#9E7B4F"/>
        <stop offset="100%" stop-color="#5C4529"/>
      </linearGradient>
      <linearGradient id="ssLeather" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#78350F"/>
        <stop offset="55%" stop-color="#451A03"/>
        <stop offset="100%" stop-color="#1C0A00"/>
      </linearGradient>
      <radialGradient id="ssGem" cx="35%" cy="35%" r="65%">
        <stop offset="0%" stop-color="#FEF9C3"/>
        <stop offset="50%" stop-color="#F4C860"/>
        <stop offset="100%" stop-color="#92400E"/>
      </radialGradient>
    </defs>
    <g transform="translate(64 64) rotate(42)">
      <ellipse cx="3" cy="8" rx="18" ry="48" fill="rgba(0,0,0,0.34)"/>
      <!-- Left blade bevel -->
      <polygon points="0,-54 -13,-24 -10,18 0,18" fill="url(#ssBladeL)" stroke="#E2E8F0" stroke-width="1"/>
      <!-- Right blade bevel -->
      <polygon points="0,-54 13,-24 10,18 0,18" fill="url(#ssBladeR)" stroke="#334155" stroke-width="1"/>
      <!-- Central ridge highlight & fuller -->
      <line x1="0" y1="-50" x2="0" y2="16" stroke="#FFFFFF" stroke-width="1.8" opacity="0.85"/>
      <line x1="-1.5" y1="-36" x2="-1.5" y2="10" stroke="#60A5FA" stroke-width="1.5" opacity="0.65"/>
      <!-- Bronze crossguard -->
      <path d="M-24,16 Q-28,22 -20,25 L20,25 Q28,22 24,16 L13,14 L-13,14 Z" fill="url(#ssBronze)" stroke="#422006" stroke-width="1.5"/>
      <circle cx="-18" cy="20" r="2.2" fill="#FFE7B8"/>
      <circle cx="18" cy="20" r="2.2" fill="#FFE7B8"/>
      <!-- Leather-wrapped grip -->
      <rect x="-5.5" y="24" width="11" height="23" rx="3" fill="url(#ssLeather)" stroke="#1C1917" stroke-width="1.2"/>
      <path d="M-5,28 L5,31 M-5,33 L5,36 M-5,38 L5,41 M-5,43 L5,45" stroke="#92400E" stroke-width="1.6" opacity="0.85"/>
      <!-- Gilded pommel -->
      <circle cx="0" cy="50" r="8" fill="url(#ssBronze)" stroke="#422006" stroke-width="1.5"/>
      <circle cx="0" cy="50" r="4" fill="url(#ssGem)"/>
    </g>`
  ),

  // 2. Greatsword: broad forged claymore, fuller & diagonal sheen, ornate bronze crossguard, 2H leather grip
  greatsword: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 112 224" width="112" height="224">
    <defs>
      <linearGradient id="gsBladeL" x1="0" y1="0" x2="1" y2="0.4">
        <stop offset="0%" stop-color="#FFF7ED"/>
        <stop offset="45%" stop-color="#E2E8F0"/>
        <stop offset="100%" stop-color="#94A3B8"/>
      </linearGradient>
      <linearGradient id="gsBladeR" x1="0" y1="0" x2="1" y2="0.4">
        <stop offset="0%" stop-color="#94A3B8"/>
        <stop offset="55%" stop-color="#475569"/>
        <stop offset="100%" stop-color="#1E293B"/>
      </linearGradient>
      <linearGradient id="gsBronze" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#FFE7B8"/>
        <stop offset="35%" stop-color="#D4A359"/>
        <stop offset="75%" stop-color="#8C6239"/>
        <stop offset="100%" stop-color="#4A3219"/>
      </linearGradient>
      <linearGradient id="gsEmber" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#FB923C"/>
        <stop offset="100%" stop-color="#C2410C"/>
      </linearGradient>
    </defs>
    <!-- Drop shadow -->
    <ellipse cx="59" cy="116" rx="22" ry="96" fill="rgba(0,0,0,0.34)"/>
    <!-- Broad blade left & right bevels -->
    <polygon points="56,10 34,42 38,154 56,154" fill="url(#gsBladeL)" stroke="#F8FAFC" stroke-width="1.2"/>
    <polygon points="56,10 78,42 74,154 56,154" fill="url(#gsBladeR)" stroke="#334155" stroke-width="1.2"/>
    <!-- Diagonal polished sheen -->
    <polygon points="40,56 72,42 71,54 39,68" fill="#FFFFFF" opacity="0.32"/>
    <polygon points="41,98 70,84 69,92 40,106" fill="#FFFFFF" opacity="0.22"/>
    <!-- Blood fuller & warm ember rune -->
    <rect x="52.5" y="42" width="7" height="102" rx="3.5" fill="#1E293B" stroke="#94A3B8" stroke-width="1"/>
    <line x1="56" y1="48" x2="56" y2="138" stroke="url(#gsEmber)" stroke-width="2.2" opacity="0.9"/>
    <!-- Ornate antique bronze crossguard -->
    <path d="M16,152 Q26,144 40,150 L72,150 Q86,144 96,152 Q92,165 76,164 L36,164 Q20,165 16,152 Z" fill="url(#gsBronze)" stroke="#3B2314" stroke-width="1.8"/>
    <polygon points="56,146 65,157 56,168 47,157" fill="#F97316" stroke="#FFE7B8" stroke-width="1.4"/>
    <circle cx="24" cy="156" r="3" fill="#FFE7B8"/>
    <circle cx="88" cy="156" r="3" fill="#FFE7B8"/>
    <!-- Two-handed leather grip -->
    <rect x="49" y="164" width="14" height="38" rx="3" fill="#451A03" stroke="#1C0A00" stroke-width="1.5"/>
    <path d="M49,170 L63,174 M49,178 L63,182 M49,186 L63,190 M49,194 L63,198" stroke="#9E7B4F" stroke-width="2"/>
    <!-- Heavy pommel -->
    <polygon points="56,216 44,205 56,198 68,205" fill="url(#gsBronze)" stroke="#3B2314" stroke-width="1.5"/>
    <circle cx="56" cy="206" r="3.5" fill="#F4C860"/>
  </svg>`,

  // 3. Poison Dagger: curved venomous blade, glowing emerald poison & droplets, obsidian/bone hilt
  poison_dagger: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 112 184" width="112" height="184">
    <defs>
      <linearGradient id="pdBlade" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#D1FAE5"/>
        <stop offset="38%" stop-color="#34D399"/>
        <stop offset="75%" stop-color="#047857"/>
        <stop offset="100%" stop-color="#064E3B"/>
      </linearGradient>
      <linearGradient id="pdSteel" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="#94A3B8"/>
        <stop offset="100%" stop-color="#1E293B"/>
      </linearGradient>
      <radialGradient id="pdGlow" cx="50%" cy="40%" r="55%">
        <stop offset="0%" stop-color="#4EDEA3" stop-opacity="0.55"/>
        <stop offset="100%" stop-color="#10B981" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <ellipse cx="56" cy="72" rx="42" ry="56" fill="url(#pdGlow)"/>
    <!-- Curved serrated dagger blade -->
    <path d="M58,14 C82,42 82,88 68,122 L46,122 C42,92 48,54 58,14 Z" fill="url(#pdSteel)" stroke="#0F172A" stroke-width="1.5"/>
    <!-- Glowing emerald venom coating along cutting edge -->
    <path d="M58,14 C82,42 82,88 68,122 L59,122 C67,88 67,50 58,14 Z" fill="url(#pdBlade)" opacity="0.95"/>
    <path d="M59,24 C74,48 74,84 64,114" fill="none" stroke="#A7F3D0" stroke-width="2" opacity="0.9"/>
    <!-- Dripping fluorescent venom drops -->
    <path d="M84,52 Q90,62 84,68 Q78,62 84,52 Z" fill="#4EDEA3" stroke="#ECFDF5" stroke-width="1"/>
    <path d="M30,78 Q35,86 30,91 Q25,86 30,78 Z" fill="#10B981" stroke="#A7F3D0" stroke-width="1"/>
    <circle cx="88" cy="84" r="4" fill="#34D399" opacity="0.85"/>
    <!-- Obsidian & bronze guard -->
    <path d="M32,120 Q56,112 80,120 L74,131 Q56,126 38,131 Z" fill="#242B3A" stroke="#9E7B4F" stroke-width="1.8"/>
    <circle cx="56" cy="123" r="4.5" fill="#10B981" stroke="#FFE7B8" stroke-width="1.2"/>
    <!-- Bone/obsidian wrapped hilt -->
    <rect x="49" y="129" width="14" height="32" rx="4" fill="#1E293B" stroke="#64748B" stroke-width="1.2"/>
    <path d="M49,136 L63,139 M49,144 L63,147 M49,152 L63,155" stroke="#CBD5E1" stroke-width="1.8" opacity="0.75"/>
    <circle cx="56" cy="166" r="7" fill="#5C4529" stroke="#F4C860" stroke-width="1.4"/>
  </svg>`,

  // 4. Wooden Shield: oak planks, riveted wrought-iron rim & metallic center boss (2x1 aspect)
  wooden_shield: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 184 116" width="184" height="116">
    <defs>
      <linearGradient id="wsOak" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#B45309"/>
        <stop offset="50%" stop-color="#78350F"/>
        <stop offset="100%" stop-color="#451A03"/>
      </linearGradient>
      <linearGradient id="wsIron" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#94A3B8"/>
        <stop offset="50%" stop-color="#475569"/>
        <stop offset="100%" stop-color="#1E293B"/>
      </linearGradient>
      <radialGradient id="wsBoss" cx="38%" cy="35%" r="65%">
        <stop offset="0%" stop-color="#F8FAFC"/>
        <stop offset="45%" stop-color="#94A3B8"/>
        <stop offset="100%" stop-color="#334155"/>
      </radialGradient>
    </defs>
    <ellipse cx="94" cy="62" rx="80" ry="46" fill="rgba(0,0,0,0.36)"/>
    <!-- Wrought iron outer rim -->
    <ellipse cx="92" cy="58" rx="80" ry="46" fill="url(#wsIron)" stroke="#CBD5E1" stroke-width="2"/>
    <!-- Oak plank body -->
    <ellipse cx="92" cy="58" rx="71" ry="38" fill="url(#wsOak)" stroke="#291202" stroke-width="1.5"/>
    <!-- Plank seams & subtle woodgrain -->
    <line x1="56" y1="24" x2="56" y2="92" stroke="#2E1202" stroke-width="2.2"/>
    <line x1="92" y1="20" x2="92" y2="96" stroke="#2E1202" stroke-width="2.2"/>
    <line x1="128" y1="24" x2="128" y2="92" stroke="#2E1202" stroke-width="2.2"/>
    <path d="M36,42 Q64,38 92,43 Q120,47 148,41" fill="none" stroke="#D97706" stroke-width="1.2" opacity="0.45"/>
    <path d="M34,74 Q70,79 102,73 Q130,69 150,75" fill="none" stroke="#D97706" stroke-width="1.2" opacity="0.4"/>
    <!-- Iron rim rivets -->
    <circle cx="92" cy="16" r="3" fill="#FFE7B8" stroke="#1E293B" stroke-width="1"/>
    <circle cx="92" cy="100" r="3" fill="#FFE7B8" stroke="#1E293B" stroke-width="1"/>
    <circle cx="18" cy="58" r="3" fill="#FFE7B8" stroke="#1E293B" stroke-width="1"/>
    <circle cx="166" cy="58" r="3" fill="#FFE7B8" stroke="#1E293B" stroke-width="1"/>
    <circle cx="42" cy="27" r="2.6" fill="#CBD5E1"/>
    <circle cx="142" cy="27" r="2.6" fill="#CBD5E1"/>
    <circle cx="42" cy="89" r="2.6" fill="#CBD5E1"/>
    <circle cx="142" cy="89" r="2.6" fill="#CBD5E1"/>
    <!-- Center iron boss -->
    <circle cx="92" cy="58" r="19" fill="#5C4529" stroke="#F4C860" stroke-width="1.8"/>
    <circle cx="92" cy="58" r="13.5" fill="url(#wsBoss)" stroke="#1E293B" stroke-width="1.4"/>
  </svg>`,

  // 5. Tower Shield: heavy forged iron, antique bronze cross relief, 4 corner rivets, ice-cyan rune glow
  tower_shield: wrapSvg(
    '0 0 160 160',
    `<defs>
      <linearGradient id="tsSteel" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#475569"/>
        <stop offset="45%" stop-color="#1E293B"/>
        <stop offset="100%" stop-color="#0F172A"/>
      </linearGradient>
      <linearGradient id="tsBronze" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#FFE7B8"/>
        <stop offset="45%" stop-color="#C9A472"/>
        <stop offset="85%" stop-color="#9E7B4F"/>
        <stop offset="100%" stop-color="#5C4529"/>
      </linearGradient>
      <radialGradient id="tsRune" cx="50%" cy="45%" r="50%">
        <stop offset="0%" stop-color="#E0F2FE"/>
        <stop offset="40%" stop-color="#38BDF8"/>
        <stop offset="100%" stop-color="#06B6D4" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <!-- Shield shadow -->
    <path d="M28,22 L136,22 L136,96 L82,148 L28,96 Z" fill="rgba(0,0,0,0.4)"/>
    <!-- Outer antique bronze frame -->
    <path d="M24,18 L136,18 L136,92 L80,146 L24,92 Z" fill="url(#tsBronze)" stroke="#3B2314" stroke-width="2.5"/>
    <!-- Inner forged iron plate -->
    <path d="M33,27 L127,27 L127,88 L80,134 L33,88 Z" fill="url(#tsSteel)" stroke="#0F172A" stroke-width="1.5"/>
    <!-- Subtle armor diagonal reflection -->
    <polygon points="34,28 84,28 34,82" fill="#94A3B8" opacity="0.14"/>
    <!-- Ice-cyan shield rune aura -->
    <circle cx="80" cy="70" r="34" fill="url(#tsRune)" opacity="0.5"/>
    <!-- Bronze cross relief -->
    <rect x="73" y="29" width="14" height="98" rx="3" fill="url(#tsBronze)" stroke="#422006" stroke-width="1.3"/>
    <rect x="35" y="62" width="90" height="14" rx="3" fill="url(#tsBronze)" stroke="#422006" stroke-width="1.3"/>
    <!-- Glowing ice-cyan central shield gem -->
    <polygon points="80,53 93,69 80,85 67,69" fill="#06B6D4" stroke="#E0F2FE" stroke-width="2"/>
    <polygon points="80,59 87,69 80,79 73,69" fill="#BAE6FD"/>
    <!-- 4 corner rivets -->
    <circle cx="40" cy="34" r="3.5" fill="#FFE7B8" stroke="#422006" stroke-width="1"/>
    <circle cx="120" cy="34" r="3.5" fill="#FFE7B8" stroke="#422006" stroke-width="1"/>
    <circle cx="40" cy="86" r="3.5" fill="#FFE7B8" stroke="#422006" stroke-width="1"/>
    <circle cx="120" cy="86" r="3.5" fill="#FFE7B8" stroke="#422006" stroke-width="1"/>`
  ),

  // 6. Thornmail: dark-iron cuirass, spiked pauldrons, bronze straps & emerald/crimson thorny vines
  thornmail: wrapSvg(
    '0 0 160 160',
    `<defs>
      <linearGradient id="tmIron" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#4C1D95"/>
        <stop offset="45%" stop-color="#2E1065"/>
        <stop offset="100%" stop-color="#140A26"/>
      </linearGradient>
      <linearGradient id="tmSteel" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#E9D5FF"/>
        <stop offset="50%" stop-color="#A855F7"/>
        <stop offset="100%" stop-color="#581C87"/>
      </linearGradient>
      <linearGradient id="tmBronze" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="#FFE7B8"/>
        <stop offset="55%" stop-color="#9E7B4F"/>
        <stop offset="100%" stop-color="#5C4529"/>
      </linearGradient>
    </defs>
    <!-- Shoulder spikes -->
    <polygon points="18,44 36,34 38,56" fill="url(#tmSteel)" stroke="#1E1B4B" stroke-width="1.5"/>
    <polygon points="142,44 124,34 122,56" fill="url(#tmSteel)" stroke="#1E1B4B" stroke-width="1.5"/>
    <polygon points="24,22 46,28 36,44" fill="#F3E8FF" stroke="#3B0764" stroke-width="1.4"/>
    <polygon points="136,22 114,28 124,44" fill="#F3E8FF" stroke="#3B0764" stroke-width="1.4"/>
    <!-- Dark iron breastplate -->
    <path d="M34,36 L58,24 L80,40 L102,24 L126,36 L118,128 L80,144 L42,128 Z" fill="url(#tmIron)" stroke="#C084FC" stroke-width="2.2"/>
    <!-- Chest plate highlight ridge -->
    <path d="M80,42 L80,136" stroke="#D8B4FE" stroke-width="2" opacity="0.55"/>
    <!-- Bronze waist belt & buckle -->
    <rect x="44" y="102" width="72" height="12" rx="3" fill="url(#tmBronze)" stroke="#3B2314" stroke-width="1.4"/>
    <rect x="72" y="99" width="16" height="18" rx="3" fill="#F4C860" stroke="#422006" stroke-width="1.5"/>
    <!-- Thorny vines & glowing spines -->
    <path d="M44,58 Q68,72 80,62 Q94,52 116,66" fill="none" stroke="#10B981" stroke-width="2.8"/>
    <path d="M46,84 Q74,76 88,90 Q104,96 114,82" fill="none" stroke="#F43F5E" stroke-width="2.5"/>
    <!-- Metallic thorns -->
    <polygon points="62,64 68,52 72,66" fill="#F0ABFC" stroke="#3B0764" stroke-width="1"/>
    <polygon points="94,58 102,46 102,62" fill="#F0ABFC" stroke="#3B0764" stroke-width="1"/>
    <polygon points="78,76 86,68 84,84" fill="#4EDEA3" stroke="#064E3B" stroke-width="1"/>
    <polygon points="52,82 42,76 54,90" fill="#FDA4AF" stroke="#881337" stroke-width="1"/>
    <polygon points="108,82 118,76 106,90" fill="#FDA4AF" stroke="#881337" stroke-width="1"/>`
  ),

  // 7. Whetstone: beveled dark-gray sharpening stone, golden sparks & antique bronze cradle
  whetstone: wrapSvg(
    '0 0 128 128',
    `<defs>
      <linearGradient id="whStoneTop" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#94A3B8"/>
        <stop offset="50%" stop-color="#475569"/>
        <stop offset="100%" stop-color="#1E293B"/>
      </linearGradient>
      <linearGradient id="whStoneSide" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#334155"/>
        <stop offset="100%" stop-color="#0F172A"/>
      </linearGradient>
      <linearGradient id="whBronze" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#FFE7B8"/>
        <stop offset="50%" stop-color="#C9A472"/>
        <stop offset="100%" stop-color="#5C4529"/>
      </linearGradient>
      <radialGradient id="whSparkGlow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#FEF9C3" stop-opacity="0.9"/>
        <stop offset="45%" stop-color="#F4C860" stop-opacity="0.45"/>
        <stop offset="100%" stop-color="#F59E0B" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <circle cx="52" cy="48" r="38" fill="url(#whSparkGlow)"/>
    <!-- Antique bronze base cradle -->
    <path d="M18,74 L98,48 L112,68 L32,96 Z" fill="url(#whBronze)" stroke="#422006" stroke-width="2"/>
    <!-- Beveled stone side -->
    <polygon points="22,68 32,86 108,60 98,44" fill="url(#whStoneSide)" stroke="#0F172A" stroke-width="1.5"/>
    <!-- Beveled stone top face -->
    <polygon points="18,58 92,34 108,52 34,76" fill="url(#whStoneTop)" stroke="#CBD5E1" stroke-width="1.5"/>
    <!-- Honing wear groove -->
    <line x1="34" y1="60" x2="90" y2="42" stroke="#F4C860" stroke-width="2.5" opacity="0.75"/>
    <!-- Blazing golden star spark -->
    <polygon points="50,18 55,36 73,41 55,46 50,64 45,46 27,41 45,36" fill="#FEF9C3" stroke="#F59E0B" stroke-width="1.5"/>
    <polygon points="84,20 86,28 94,30 86,32 84,40 82,32 74,30 82,28" fill="#F4C860"/>
    <circle cx="32" cy="30" r="2.8" fill="#FFE7B8"/>
    <circle cx="96" cy="42" r="2.2" fill="#F4C860"/>`
  ),

  // 8. Hourglass: ornate bronze frame, translucent glass highlight, glowing golden/ice-cyan flowing sand
  hourglass: wrapSvg(
    '0 0 128 128',
    `<defs>
      <linearGradient id="hgBronze" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="#5C4529"/>
        <stop offset="30%" stop-color="#FFE7B8"/>
        <stop offset="65%" stop-color="#9E7B4F"/>
        <stop offset="100%" stop-color="#422006"/>
      </linearGradient>
      <linearGradient id="hgGlass" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#67E8F9" stop-opacity="0.45"/>
        <stop offset="50%" stop-color="#06B6D4" stop-opacity="0.18"/>
        <stop offset="100%" stop-color="#BAE6FD" stop-opacity="0.38"/>
      </linearGradient>
      <linearGradient id="hgSand" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#FEF08A"/>
        <stop offset="100%" stop-color="#F59E0B"/>
      </linearGradient>
    </defs>
    <!-- Ornate side pillars -->
    <rect x="30" y="22" width="6" height="84" rx="3" fill="url(#hgBronze)" stroke="#3B2314" stroke-width="1.2"/>
    <rect x="92" y="22" width="6" height="84" rx="3" fill="url(#hgBronze)" stroke="#3B2314" stroke-width="1.2"/>
    <!-- Glass bulbs -->
    <path d="M40,26 L88,26 C88,48 70,56 66,64 C70,72 88,80 88,102 L40,102 C40,80 58,72 62,64 C58,56 40,48 40,26 Z" fill="url(#hgGlass)" stroke="#67E8F9" stroke-width="2"/>
    <!-- Upper sand & flowing stream -->
    <path d="M47,38 L81,38 C78,49 69,55 64,60 C59,55 50,49 47,38 Z" fill="url(#hgSand)" opacity="0.92"/>
    <line x1="64" y1="60" x2="64" y2="86" stroke="#FEF08A" stroke-width="2.4"/>
    <!-- Lower glowing sand mound -->
    <path d="M44,100 L84,100 C80,88 71,82 64,79 C57,82 48,88 44,100 Z" fill="url(#hgSand)"/>
    <!-- Glass specular highlights -->
    <path d="M46,32 C46,44 54,50 58,56" fill="none" stroke="#FFFFFF" stroke-width="2.2" opacity="0.65" stroke-linecap="round"/>
    <path d="M46,96 C46,84 54,78 58,72" fill="none" stroke="#FFFFFF" stroke-width="2" opacity="0.5" stroke-linecap="round"/>
    <!-- Top & bottom ornate bronze caps -->
    <rect x="24" y="14" width="80" height="12" rx="5" fill="url(#hgBronze)" stroke="#3B2314" stroke-width="1.6"/>
    <rect x="24" y="102" width="80" height="12" rx="5" fill="url(#hgBronze)" stroke="#3B2314" stroke-width="1.6"/>
    <circle cx="64" cy="20" r="3.2" fill="#67E8F9"/>
    <circle cx="64" cy="108" r="3.2" fill="#67E8F9"/>`
  ),

  // 9. Money Pouch: plump stitched dark-brown leather pouch, golden drawstring, overflowing gleaming coins
  money_pouch: wrapSvg(
    '0 0 128 128',
    `<defs>
      <radialGradient id="mpLeather" cx="38%" cy="35%" r="68%">
        <stop offset="0%" stop-color="#92400E"/>
        <stop offset="55%" stop-color="#5C2D0C"/>
        <stop offset="100%" stop-color="#291202"/>
      </radialGradient>
      <linearGradient id="mpGold" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#FEF9C3"/>
        <stop offset="45%" stop-color="#F4C860"/>
        <stop offset="100%" stop-color="#B45309"/>
      </linearGradient>
    </defs>
    <!-- Overflowing gleaming gold coins behind pouch neck -->
    <circle cx="52" cy="30" r="10" fill="url(#mpGold)" stroke="#78350F" stroke-width="1.5"/>
    <circle cx="76" cy="32" r="10" fill="url(#mpGold)" stroke="#78350F" stroke-width="1.5"/>
    <circle cx="64" cy="24" r="11" fill="url(#mpGold)" stroke="#78350F" stroke-width="1.5"/>
    <!-- Pouch neck ruffle -->
    <path d="M44,32 L84,32 L76,50 L52,50 Z" fill="#78350F" stroke="#291202" stroke-width="1.8"/>
    <!-- Plump stitched leather body -->
    <path d="M50,48 C24,58 22,98 44,110 C56,116 72,116 84,110 C106,98 104,58 78,48 Z" fill="url(#mpLeather)" stroke="#9E7B4F" stroke-width="2"/>
    <!-- Leather stitching arc -->
    <path d="M36,78 C36,96 48,106 64,106 C80,106 92,96 92,78" fill="none" stroke="#C9A472" stroke-width="1.5" stroke-dasharray="4 4" opacity="0.65"/>
    <!-- Golden drawstring & knot -->
    <rect x="46" y="45" width="36" height="8" rx="4" fill="url(#mpGold)" stroke="#422006" stroke-width="1.4"/>
    <circle cx="64" cy="49" r="5" fill="#FFE7B8" stroke="#78350F" stroke-width="1.3"/>
    <!-- Front embossed gold coin emblem -->
    <circle cx="64" cy="80" r="16" fill="url(#mpGold)" stroke="#78350F" stroke-width="1.8"/>
    <circle cx="64" cy="80" r="11.5" fill="none" stroke="#FEF9C3" stroke-width="1.2" opacity="0.8"/>
    <text x="64" y="86" text-anchor="middle" font-family="sans-serif" font-weight="900" font-size="18" fill="#78350F">¥</text>
    <!-- Sparkle glints -->
    <polygon points="88,20 90,26 96,28 90,30 88,36 86,30 80,28 86,26" fill="#FEF9C3"/>`
  ),
};

// Ironclad Knight Hero Portrait (dark-fantasy knight with visor helm, cape, sword & bronze shield, warm/cool rim light)
const HERO_SVG = wrapSvg(
  '0 0 160 160',
  `<defs>
    <radialGradient id="heroBg" cx="50%" cy="45%" r="52%">
      <stop offset="0%" stop-color="#1E3A5F"/>
      <stop offset="70%" stop-color="#0F172A"/>
      <stop offset="100%" stop-color="#070B12"/>
    </radialGradient>
    <linearGradient id="heroSteel" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#E2E8F0"/>
      <stop offset="45%" stop-color="#64748B"/>
      <stop offset="100%" stop-color="#1E293B"/>
    </linearGradient>
    <linearGradient id="heroBronze" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#FFE7B8"/>
      <stop offset="50%" stop-color="#9E7B4F"/>
      <stop offset="100%" stop-color="#4A3219"/>
    </linearGradient>
    <linearGradient id="heroCape" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#B91C1C"/>
      <stop offset="100%" stop-color="#450A0A"/>
    </linearGradient>
  </defs>
  <!-- Medallion backdrop with cool & warm rim light -->
  <circle cx="80" cy="80" r="74" fill="url(#heroBg)" stroke="url(#heroBronze)" stroke-width="5"/>
  <path d="M16,80 A64,64 0 0,1 80,16" fill="none" stroke="#67E8F9" stroke-width="2.5" opacity="0.55"/>
  <path d="M80,16 A64,64 0 0,1 144,80" fill="none" stroke="#F4C860" stroke-width="2.5" opacity="0.5"/>
  <!-- Flowing crimson cloak -->
  <path d="M36,92 L124,92 L138,144 Q80,158 22,144 Z" fill="url(#heroCape)" stroke="#7F1D1D" stroke-width="2"/>
  <!-- Raised sword behind right shoulder -->
  <polygon points="122,22 132,36 122,94 114,94 114,36" fill="#E2E8F0" stroke="#475569" stroke-width="1.5"/>
  <rect x="106" y="88" width="26" height="7" rx="3" fill="url(#heroBronze)"/>
  <!-- Heavy steel pauldrons -->
  <ellipse cx="42" cy="100" rx="22" ry="16" fill="url(#heroSteel)" stroke="#9E7B4F" stroke-width="2"/>
  <ellipse cx="118" cy="100" rx="22" ry="16" fill="url(#heroSteel)" stroke="#9E7B4F" stroke-width="2"/>
  <!-- Cuirass torso -->
  <path d="M48,94 L112,94 L106,144 L54,144 Z" fill="url(#heroSteel)" stroke="#334155" stroke-width="2"/>
  <path d="M80,96 L80,142" stroke="#F4C860" stroke-width="2.5" opacity="0.8"/>
  <!-- Knight visored helm & crest -->
  <path d="M56,42 Q80,22 104,42 L106,82 L80,96 L54,82 Z" fill="url(#heroSteel)" stroke="#CBD5E1" stroke-width="2"/>
  <path d="M77,22 L83,22 L85,48 L75,48 Z" fill="url(#heroBronze)"/>
  <!-- Dark visor slit with glowing ice-blue eyes -->
  <path d="M60,62 L100,62 L96,74 L64,74 Z" fill="#0A0E17" stroke="#9E7B4F" stroke-width="1.5"/>
  <ellipse cx="71" cy="68" rx="4.5" ry="2.4" fill="#67E8F9"/>
  <ellipse cx="89" cy="68" rx="4.5" ry="2.4" fill="#67E8F9"/>
  <!-- Raised bronze-trimmed heater shield on left -->
  <path d="M22,94 L62,94 L62,126 L42,146 L22,126 Z" fill="#1E293B" stroke="url(#heroBronze)" stroke-width="3"/>
  <path d="M42,102 L42,136 M28,116 L56,116" stroke="#67E8F9" stroke-width="2.5" opacity="0.85"/>`
);

// Differentiated Dark-Fantasy Enemy / Elite / Boss SVG Portraits
const ENEMY_SVGS = {
  slime: wrapSvg(
    '0 0 160 160',
    `<defs>
      <radialGradient id="slBody" cx="40%" cy="35%" r="65%">
        <stop offset="0%" stop-color="#86EFAC"/>
        <stop offset="50%" stop-color="#16A34A"/>
        <stop offset="100%" stop-color="#064E3B"/>
      </radialGradient>
    </defs>
    <circle cx="80" cy="80" r="72" fill="#0A1712" stroke="#15803D" stroke-width="4"/>
    <path d="M30,114 C24,78 44,36 80,34 C116,36 136,78 130,114 C124,132 36,132 30,114 Z" fill="url(#slBody)" stroke="#4ADE80" stroke-width="2.5"/>
    <!-- Translucent gelatin highlights & bubbles -->
    <ellipse cx="58" cy="58" rx="14" ry="8" transform="rotate(-24 58 58)" fill="#DCFCE7" opacity="0.55"/>
    <circle cx="106" cy="100" r="7" fill="#4ADE80" opacity="0.5"/>
    <circle cx="48" cy="96" r="5" fill="#86EFAC" opacity="0.45"/>
    <!-- Glowing eyes -->
    <ellipse cx="62" cy="82" rx="7" ry="8" fill="#052E16"/>
    <ellipse cx="98" cy="82" rx="7" ry="8" fill="#052E16"/>
    <circle cx="60" cy="80" r="3" fill="#FEF08A"/>
    <circle cx="96" cy="80" r="3" fill="#FEF08A"/>
    <path d="M64,104 Q80,96 96,104" fill="none" stroke="#052E16" stroke-width="3.5" stroke-linecap="round"/>`
  ),

  goblin: wrapSvg(
    '0 0 160 160',
    `<defs>
      <radialGradient id="gbSkin" cx="45%" cy="35%" r="65%">
        <stop offset="0%" stop-color="#A3E635"/>
        <stop offset="55%" stop-color="#4D7C0F"/>
        <stop offset="100%" stop-color="#1A2E05"/>
      </radialGradient>
    </defs>
    <circle cx="80" cy="80" r="72" fill="#12180C" stroke="#65A30D" stroke-width="4"/>
    <!-- Pointed goblin ears -->
    <polygon points="14,68 48,66 44,92" fill="url(#gbSkin)" stroke="#1A2E05" stroke-width="2"/>
    <polygon points="146,68 112,66 116,92" fill="url(#gbSkin)" stroke="#1A2E05" stroke-width="2"/>
    <!-- Head & tattered leather hood -->
    <path d="M40,66 Q80,22 120,66 L114,116 Q80,136 46,116 Z" fill="url(#gbSkin)" stroke="#365314" stroke-width="2"/>
    <path d="M36,68 Q80,24 124,68 Q102,48 80,50 Q58,48 36,68 Z" fill="#451A03" stroke="#9E7B4F" stroke-width="2"/>
    <!-- Fierce amber eyes -->
    <polygon points="52,78 72,84 56,90" fill="#FACC15" stroke="#1A2E05" stroke-width="1.5"/>
    <polygon points="108,78 88,84 104,90" fill="#FACC15" stroke="#1A2E05" stroke-width="1.5"/>
    <!-- Jagged grin -->
    <path d="M58,108 L68,102 L76,110 L84,102 L92,110 L102,106" fill="none" stroke="#FEF9C3" stroke-width="2.5"/>`
  ),

  beast: wrapSvg(
    '0 0 160 160',
    `<defs>
      <radialGradient id="bsFur" cx="45%" cy="35%" r="65%">
        <stop offset="0%" stop-color="#C2410C"/>
        <stop offset="60%" stop-color="#7C2D12"/>
        <stop offset="100%" stop-color="#290D04"/>
      </radialGradient>
    </defs>
    <circle cx="80" cy="80" r="72" fill="#1A0E0A" stroke="#C2410C" stroke-width="4"/>
    <!-- Iron-tusked boar silhouette -->
    <ellipse cx="80" cy="86" rx="48" ry="44" fill="url(#bsFur)" stroke="#431407" stroke-width="2.5"/>
    <!-- Bronze brow armor -->
    <path d="M44,58 Q80,38 116,58 L108,74 Q80,62 52,74 Z" fill="#9E7B4F" stroke="#422006" stroke-width="2"/>
    <!-- Snout -->
    <ellipse cx="80" cy="102" rx="22" ry="15" fill="#9A3412" stroke="#431407" stroke-width="2"/>
    <circle cx="72" cy="102" r="4" fill="#1C0A00"/>
    <circle cx="88" cy="102" r="4" fill="#1C0A00"/>
    <!-- Curved iron tusks -->
    <path d="M56,108 Q36,96 34,74 Q48,88 60,98 Z" fill="#F8FAFC" stroke="#475569" stroke-width="2"/>
    <path d="M104,108 Q124,96 126,74 Q112,88 100,98 Z" fill="#F8FAFC" stroke="#475569" stroke-width="2"/>
    <!-- Burning red eyes -->
    <circle cx="60" cy="78" r="6" fill="#EF4444" stroke="#FEF2F2" stroke-width="1.5"/>
    <circle cx="100" cy="78" r="6" fill="#EF4444" stroke="#FEF2F2" stroke-width="1.5"/>`
  ),

  skeleton: wrapSvg(
    '0 0 160 160',
    `<defs>
      <radialGradient id="skBone" cx="45%" cy="35%" r="65%">
        <stop offset="0%" stop-color="#F8FAFC"/>
        <stop offset="60%" stop-color="#CBD5E1"/>
        <stop offset="100%" stop-color="#475569"/>
      </radialGradient>
    </defs>
    <circle cx="80" cy="80" r="72" fill="#0F141F" stroke="#64748B" stroke-width="4"/>
    <!-- Tattered dark cloak -->
    <path d="M24,136 Q80,108 136,136 L124,62 Q80,18 36,62 Z" fill="#1E293B" stroke="#475569" stroke-width="2"/>
    <!-- Skull -->
    <path d="M46,66 C46,38 114,38 114,66 C114,88 102,98 98,108 L98,122 L62,122 L62,108 C58,98 46,88 46,66 Z" fill="url(#skBone)" stroke="#1E293B" stroke-width="2.5"/>
    <!-- Glowing spectral eye sockets -->
    <ellipse cx="64" cy="76" rx="10" ry="11" fill="#0A0E17"/>
    <ellipse cx="96" cy="76" rx="10" ry="11" fill="#0A0E17"/>
    <circle cx="64" cy="76" r="4.5" fill="#EF4444"/>
    <circle cx="96" cy="76" r="4.5" fill="#EF4444"/>
    <!-- Nose & teeth -->
    <polygon points="80,88 74,98 86,98" fill="#0A0E17"/>
    <line x1="70" y1="108" x2="70" y2="122" stroke="#1E293B" stroke-width="2.5"/>
    <line x1="80" y1="108" x2="80" y2="122" stroke="#1E293B" stroke-width="2.5"/>
    <line x1="90" y1="108" x2="90" y2="122" stroke="#1E293B" stroke-width="2.5"/>`
  ),

  elite: wrapSvg(
    '0 0 160 160',
    `<defs>
      <linearGradient id="elArmor" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#93C5FD"/>
        <stop offset="45%" stop-color="#1D4ED8"/>
        <stop offset="100%" stop-color="#0F172A"/>
      </linearGradient>
      <linearGradient id="elBronze" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#FFE7B8"/>
        <stop offset="50%" stop-color="#9E7B4F"/>
        <stop offset="100%" stop-color="#422006"/>
      </linearGradient>
    </defs>
    <circle cx="80" cy="80" r="72" fill="#0B132B" stroke="url(#elBronze)" stroke-width="5"/>
    <!-- Horned helm -->
    <path d="M46,56 Q22,34 28,16 Q44,34 58,44 Z" fill="#E2E8F0" stroke="#334155" stroke-width="2"/>
    <path d="M114,56 Q138,34 132,16 Q116,34 102,44 Z" fill="#E2E8F0" stroke="#334155" stroke-width="2"/>
    <!-- Heavy pauldrons -->
    <path d="M22,126 Q34,92 62,98 L62,138 Z" fill="url(#elArmor)" stroke="url(#elBronze)" stroke-width="2.5"/>
    <path d="M138,126 Q126,92 98,98 L98,138 Z" fill="url(#elArmor)" stroke="url(#elBronze)" stroke-width="2.5"/>
    <!-- Visored dread-knight helm -->
    <path d="M48,50 Q80,28 112,50 L114,104 L80,124 L46,104 Z" fill="url(#elArmor)" stroke="url(#elBronze)" stroke-width="2.5"/>
    <path d="M56,74 L104,74 L98,88 L62,88 Z" fill="#070B12"/>
    <polygon points="62,78 76,82 64,85" fill="#67E8F9"/>
    <polygon points="98,78 84,82 96,85" fill="#67E8F9"/>`
  ),

  assassin: wrapSvg(
    '0 0 160 160',
    `<defs>
      <linearGradient id="asHood" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#7E22CE"/>
        <stop offset="55%" stop-color="#3B0764"/>
        <stop offset="100%" stop-color="#0F051A"/>
      </linearGradient>
    </defs>
    <circle cx="80" cy="80" r="72" fill="#12071F" stroke="#A855F7" stroke-width="4"/>
    <!-- Crossed shadow daggers behind -->
    <line x1="28" y1="128" x2="132" y2="32" stroke="#CBD5E1" stroke-width="5" stroke-linecap="round"/>
    <line x1="132" y1="128" x2="28" y2="32" stroke="#CBD5E1" stroke-width="5" stroke-linecap="round"/>
    <!-- Pointed assassin cowl -->
    <path d="M80,20 L124,78 L116,134 L44,134 L36,78 Z" fill="url(#asHood)" stroke="#D8B4FE" stroke-width="2"/>
    <!-- Deep shadow face -->
    <ellipse cx="80" cy="84" rx="28" ry="30" fill="#090312"/>
    <!-- Glowing violet eyes -->
    <polygon points="60,78 74,83 62,87" fill="#E879F9"/>
    <polygon points="100,78 86,83 98,87" fill="#E879F9"/>
    <!-- Scarf mask -->
    <path d="M52,98 Q80,90 108,98 L104,118 Q80,126 56,118 Z" fill="#4C1D95" stroke="#C084FC" stroke-width="1.5"/>`
  ),

  ogre: wrapSvg(
    '0 0 160 160',
    `<defs>
      <radialGradient id="ogSkin" cx="45%" cy="35%" r="65%">
        <stop offset="0%" stop-color="#EF4444"/>
        <stop offset="60%" stop-color="#991B1B"/>
        <stop offset="100%" stop-color="#450A0A"/>
      </radialGradient>
    </defs>
    <circle cx="80" cy="80" r="72" fill="#1A0808" stroke="#DC2626" stroke-width="4"/>
    <!-- War horns -->
    <path d="M40,60 Q20,38 28,22 Q44,36 56,48 Z" fill="#E2E8F0" stroke="#450A0A" stroke-width="2"/>
    <path d="M120,60 Q140,38 132,22 Q116,36 104,48 Z" fill="#E2E8F0" stroke="#450A0A" stroke-width="2"/>
    <!-- Massive brute head -->
    <path d="M36,68 Q80,28 124,68 L120,122 Q80,144 40,122 Z" fill="url(#ogSkin)" stroke="#FCA5A5" stroke-width="2"/>
    <!-- Fierce furrowed brow & blazing eyes -->
    <path d="M48,72 L74,80 M112,72 L86,80" stroke="#290505" stroke-width="5" stroke-linecap="round"/>
    <circle cx="62" cy="84" r="6" fill="#FDE047"/>
    <circle cx="98" cy="84" r="6" fill="#FDE047"/>
    <!-- Lower tusks -->
    <polygon points="56,116 64,98 70,116" fill="#FEF9C3" stroke="#450A0A" stroke-width="1.5"/>
    <polygon points="104,116 96,98 90,116" fill="#FEF9C3" stroke="#450A0A" stroke-width="1.5"/>`
  ),

  // Abyssal Crimson Dragon Lord Boss (猩红魔龙)
  boss: wrapSvg(
    '0 0 160 160',
    `<defs>
      <radialGradient id="bsAura" cx="50%" cy="50%" r="52%">
        <stop offset="0%" stop-color="#DC2626" stop-opacity="0.72"/>
        <stop offset="60%" stop-color="#7F1D1D" stop-opacity="0.4"/>
        <stop offset="100%" stop-color="#1A0508"/>
      </radialGradient>
      <linearGradient id="bsScale" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#DC2626"/>
        <stop offset="48%" stop-color="#7F1D1D"/>
        <stop offset="100%" stop-color="#28070B"/>
      </linearGradient>
      <linearGradient id="bsHorn" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#FEF08A"/>
        <stop offset="50%" stop-color="#D97706"/>
        <stop offset="100%" stop-color="#78350F"/>
      </linearGradient>
    </defs>
    <!-- Dark crimson boss aura medallion -->
    <circle cx="80" cy="80" r="74" fill="url(#bsAura)" stroke="url(#bsHorn)" stroke-width="5"/>
    <!-- Dragon wing silhouettes -->
    <path d="M12,92 L38,44 L52,78 L26,114 Z" fill="#450A0A" stroke="#F4C860" stroke-width="1.5"/>
    <path d="M148,92 L122,44 L108,78 L134,114 Z" fill="#450A0A" stroke="#F4C860" stroke-width="1.5"/>
    <!-- Sweeping gilded dragon crown horns -->
    <path d="M52,52 Q26,28 24,8 Q48,22 66,40 Z" fill="url(#bsHorn)" stroke="#422006" stroke-width="2"/>
    <path d="M108,52 Q134,28 136,8 Q112,22 94,40 Z" fill="url(#bsHorn)" stroke="#422006" stroke-width="2"/>
    <polygon points="80,14 88,42 72,42" fill="url(#bsHorn)" stroke="#422006" stroke-width="1.5"/>
    <!-- Armored dragon-lord head -->
    <path d="M44,54 L80,34 L116,54 L112,102 L80,136 L48,102 Z" fill="url(#bsScale)" stroke="#F4C860" stroke-width="2.2"/>
    <!-- Brow crest -->
    <path d="M50,64 L80,76 L110,64" fill="none" stroke="#F4C860" stroke-width="3" stroke-linecap="round"/>
    <!-- Blazing molten-gold dragon eyes -->
    <polygon points="54,74 74,82 58,88" fill="#FEF08A" stroke="#F97316" stroke-width="1.5"/>
    <polygon points="106,74 86,82 102,88" fill="#FEF08A" stroke="#F97316" stroke-width="1.5"/>
    <!-- Glowing magma core & fangs -->
    <polygon points="80,92 86,104 80,114 74,104" fill="#FB923C" stroke="#FEF08A" stroke-width="1.4"/>
    <polygon points="62,110 68,124 72,112" fill="#FEF9C3"/>
    <polygon points="98,110 92,124 88,112" fill="#FEF9C3"/>`
  ),
};

// 8 Bespoke Magical Relic Medallion / Crest SVG Illustrations
const RELIC_SVGS = {
  keen_edge: wrapSvg(
    '0 0 128 128',
    `<defs>
      <linearGradient id="rkGold" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#FEF9C3"/>
        <stop offset="50%" stop-color="#F4C860"/>
        <stop offset="100%" stop-color="#B45309"/>
      </linearGradient>
    </defs>
    <circle cx="64" cy="64" r="56" fill="#1A140B" stroke="url(#rkGold)" stroke-width="4"/>
    <!-- Crossed golden blades -->
    <g transform="translate(64 64) rotate(-42)">
      <polygon points="0,-42 7,-14 5,26 -5,26 -7,-14" fill="url(#rkGold)" stroke="#422006" stroke-width="1.4"/>
      <rect x="-14" y="24" width="28" height="6" rx="2" fill="#9E7B4F"/>
    </g>
    <g transform="translate(64 64) rotate(42)">
      <polygon points="0,-42 7,-14 5,26 -5,26 -7,-14" fill="#E2E8F0" stroke="#334155" stroke-width="1.4"/>
      <rect x="-14" y="24" width="28" height="6" rx="2" fill="#9E7B4F"/>
    </g>
    <polygon points="64,34 69,54 88,59 69,64 64,84 59,64 40,59 59,54" fill="#FEF9C3" opacity="0.9"/>`
  ),

  chronos_gear: wrapSvg(
    '0 0 128 128',
    `<defs>
      <linearGradient id="rcCyan" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#BAE6FD"/>
        <stop offset="50%" stop-color="#22D3EE"/>
        <stop offset="100%" stop-color="#0E7490"/>
      </linearGradient>
    </defs>
    <circle cx="64" cy="64" r="56" fill="#0B1924" stroke="url(#rcCyan)" stroke-width="4"/>
    <!-- Arcane cogwheel -->
    <circle cx="64" cy="64" r="34" fill="none" stroke="#C9A472" stroke-width="10" stroke-dasharray="10 8"/>
    <circle cx="64" cy="64" r="28" fill="#162230" stroke="#67E8F9" stroke-width="2.5"/>
    <!-- Mini hourglass core -->
    <polygon points="52,46 76,46 64,64 76,82 52,82 64,64" fill="url(#rcCyan)" stroke="#E0F2FE" stroke-width="1.5"/>`
  ),

  iron_bastion: wrapSvg(
    '0 0 128 128',
    `<circle cx="64" cy="64" r="56" fill="#0C192A" stroke="#38BDF8" stroke-width="4"/>
    <path d="M34,30 L94,30 L94,70 L64,102 L34,70 Z" fill="#1E293B" stroke="#C9A472" stroke-width="4"/>
    <path d="M44,40 L84,40 L84,68 L64,90 L44,68 Z" fill="#0284C7" opacity="0.65"/>
    <path d="M64,42 L64,86 M46,60 L82,60" stroke="#E0F2FE" stroke-width="4" stroke-linecap="round"/>`
  ),

  venom_flask: wrapSvg(
    '0 0 128 128',
    `<circle cx="64" cy="64" r="56" fill="#081C15" stroke="#22C55E" stroke-width="4"/>
    <rect x="54" y="24" width="20" height="12" rx="3" fill="#9E7B4F" stroke="#422006" stroke-width="1.5"/>
    <path d="M56,36 L72,36 L72,50 L94,84 C98,92 92,102 82,102 L46,102 C36,102 30,92 34,84 L56,50 Z" fill="#064E3B" stroke="#A7F3D0" stroke-width="2.5"/>
    <path d="M42,76 L86,76 L92,86 C94,92 90,98 82,98 L46,98 C38,98 34,92 36,86 Z" fill="#4EDEA3"/>
    <circle cx="56" cy="86" r="5" fill="#DCFCE7"/>
    <circle cx="72" cy="70" r="3.5" fill="#4EDEA3"/>`
  ),

  spiked_carapace: wrapSvg(
    '0 0 128 128',
    `<circle cx="64" cy="64" r="56" fill="#170B24" stroke="#A855F7" stroke-width="4"/>
    <polygon points="64,18 76,42 104,34 88,58 110,74 84,82 88,108 64,92 40,108 44,82 18,74 40,58 24,34 52,42" fill="#581C87" stroke="#E9D5FF" stroke-width="2.2"/>
    <circle cx="64" cy="66" r="18" fill="#A855F7" stroke="#F3E8FF" stroke-width="2"/>
    <circle cx="64" cy="66" r="7" fill="#FEF08A"/>`
  ),

  blood_chalice: wrapSvg(
    '0 0 128 128',
    `<circle cx="64" cy="64" r="56" fill="#220A12" stroke="#F43F5E" stroke-width="4"/>
    <!-- Gilded ruby goblet -->
    <path d="M36,34 L92,34 C90,64 78,76 64,78 C50,76 38,64 36,34 Z" fill="#F4C860" stroke="#78350F" stroke-width="2"/>
    <ellipse cx="64" cy="36" rx="26" ry="7" fill="#E11D48" stroke="#FDA4AF" stroke-width="1.5"/>
    <rect x="58" y="76" width="12" height="20" fill="#C9A472" stroke="#5C4529" stroke-width="1.5"/>
    <ellipse cx="64" cy="98" rx="22" ry="7" fill="#F4C860" stroke="#78350F" stroke-width="2"/>
    <circle cx="64" cy="54" r="8" fill="#FB7185" stroke="#FFF1F2" stroke-width="1.5"/>`
  ),

  golden_compass: wrapSvg(
    '0 0 128 128',
    `<circle cx="64" cy="64" r="56" fill="#1C1408" stroke="#F59E0B" stroke-width="4"/>
    <circle cx="64" cy="64" r="38" fill="#291B0A" stroke="#F4C860" stroke-width="3"/>
    <circle cx="64" cy="64" r="30" fill="none" stroke="#9E7B4F" stroke-width="1.5" stroke-dasharray="4 4"/>
    <!-- Astrolabe 4-point compass rose -->
    <polygon points="64,26 72,56 102,64 72,72 64,102 56,72 26,64 56,56" fill="#F4C860" stroke="#78350F" stroke-width="1.5"/>
    <polygon points="64,26 72,56 64,64 56,56" fill="#FEF9C3"/>
    <circle cx="64" cy="64" r="6" fill="#EF4444" stroke="#FEF9C3" stroke-width="1.5"/>`
  ),

  berserk_crit: wrapSvg(
    '0 0 128 128',
    `<circle cx="64" cy="64" r="56" fill="#240D06" stroke="#FB923C" stroke-width="4"/>
    <!-- Blazing rage flame sigil -->
    <path d="M64,20 C82,42 98,52 94,78 C91,96 78,106 64,106 C50,106 37,96 34,78 C30,54 48,44 52,32 C54,46 60,44 64,20 Z" fill="#EA580C" stroke="#FEF08A" stroke-width="2.2"/>
    <path d="M64,46 C74,60 80,68 78,82 C76,92 70,98 64,98 C58,98 52,92 50,82 C48,68 54,60 64,46 Z" fill="#FACC15"/>
    <polygon points="64,62 72,82 64,92 56,82" fill="#FFFBEB"/>`
  ),
};

export function getItemSvg(itemId) {
  const canonical = normalizeItemArtId(itemId);
  return ITEM_SVGS[canonical] || null;
}

export function getHeroSvg() {
  return HERO_SVG;
}

export function getEnemySvg(kind) {
  return ENEMY_SVGS[kind] || ENEMY_SVGS.skeleton;
}

export function getRelicSvg(relicId) {
  return RELIC_SVGS[relicId] || null;
}

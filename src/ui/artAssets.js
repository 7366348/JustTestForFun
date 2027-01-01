// Stitch "Obsidian & Antique Bronze" Dark-Fantasy Visual System & Painterly SVG Art (Round 4)
// Zero external runtime dependencies — pure procedural SVG strings with bold dark-ink rims,
// two-tone painterly shading, metallic specular ridges, and transparent standing characters.

export const THEME = {
  // Deep Obsidian Base
  bgTop: '#0A0E17',
  bgMid: '#0D121D',
  bgBot: '#0F131C',

  // Layered Material Surfaces (Round 4 Restrained Hierarchy)
  obsidianPanel: 'rgba(18, 22, 33, 0.88)',
  obsidianPanelDeep: 'rgba(12, 16, 25, 0.94)',
  obsidianBorder: 'rgba(255, 255, 255, 0.06)',
  obsidianTopHighlight: 'rgba(255, 240, 210, 0.08)',
  tileObsidianTop: '#171C28',
  tileObsidianBot: '#11151F',

  slotLocked: '#0B0F17',
  slotLockedInner: '#101520',
  woodTray: '#141924',
  woodTrayDark: '#0D111A',
  leatherCell: '#1A202D',
  leatherCellDeep: '#121722',
  leatherStitch: 'rgba(148, 126, 94, 0.22)',
  ironPanel: '#1D2330',
  ironPanelDark: '#141923',
  ironBevel: '#07090E',

  // Restrained Antique Bronze & Forged Metals
  bronzeFrame: '#5B4A34',
  bronzeFrameDark: '#382D20',
  bronzeEtch: 'rgba(197, 155, 73, 0.2)',
  goldMuted: '#C59B49',
  goldTier: '#E5B85B',

  // Forged CTA Palettes
  emeraldForgeTop: '#0F4C3A',
  emeraldForgeBot: '#0A3327',
  emeraldForgeBevel: '#051B14',
  moltenTop: '#B45309',
  moltenBot: '#7C2D12',
  moltenBevel: '#451407',

  // Legacy / Semantic Tokens (preserved for contract compatibility)
  gold: '#F4C860',
  goldBright: '#FFE7B8',
  goldTopRim: 'rgba(244, 200, 96, 0.3)',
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
  // 1. Short Sword: bold dark-ink rim, two-tone forged steel bevel, sharp specular edge, antique bronze guard
  short_sword: wrapSvg(
    '0 0 128 128',
    `<defs>
      <linearGradient id="ssBladeL" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#FFFFFF"/>
        <stop offset="35%" stop-color="#E2E8F0"/>
        <stop offset="100%" stop-color="#94A3B8"/>
      </linearGradient>
      <linearGradient id="ssBladeR" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#94A3B8"/>
        <stop offset="55%" stop-color="#475569"/>
        <stop offset="100%" stop-color="#1E293B"/>
      </linearGradient>
      <linearGradient id="ssBronze" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#FDE68A"/>
        <stop offset="40%" stop-color="#C59B49"/>
        <stop offset="80%" stop-color="#785A32"/>
        <stop offset="100%" stop-color="#3F2E18"/>
      </linearGradient>
      <linearGradient id="ssLeather" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="#7C2D12"/>
        <stop offset="55%" stop-color="#431407"/>
        <stop offset="100%" stop-color="#1C0903"/>
      </linearGradient>
      <radialGradient id="ssGem" cx="35%" cy="32%" r="65%">
        <stop offset="0%" stop-color="#FEF9C3"/>
        <stop offset="50%" stop-color="#E5B85B"/>
        <stop offset="100%" stop-color="#78350F"/>
      </radialGradient>
    </defs>
    <g transform="translate(64 64) rotate(42)">
      <!-- Bold dark-ink silhouette underlayer -->
      <path d="M0,-57 L16,-24 L13,15 L26,17 Q30,23 22,28 L8,28 L8,43 A10,10 0 1,1 -8,43 L-8,28 L-22,28 Q-30,23 -26,17 L-13,15 L-16,-24 Z" fill="#090D16" stroke="#090D16" stroke-width="4" stroke-linejoin="round"/>
      <!-- Left sunlit blade bevel -->
      <polygon points="0,-54 -14,-23 -11,18 0,18" fill="url(#ssBladeL)"/>
      <!-- Right shaded blade bevel -->
      <polygon points="0,-54 14,-23 11,18 0,18" fill="url(#ssBladeR)"/>
      <!-- Razor specular edge & cool sky bounce -->
      <polyline points="0,-53 -13,-23 -10,16" fill="none" stroke="#FFFFFF" stroke-width="1.6" opacity="0.9"/>
      <line x1="0" y1="-52" x2="0" y2="16" stroke="#FFFFFF" stroke-width="2" opacity="0.88"/>
      <line x1="4" y1="-34" x2="3.5" y2="11" stroke="#38BDF8" stroke-width="1.6" opacity="0.45"/>
      <!-- Forged bronze crossguard -->
      <path d="M-25,16 Q-29,23 -20,26 L20,26 Q29,23 25,16 L13,13 L-13,13 Z" fill="url(#ssBronze)" stroke="#1C1006" stroke-width="1.8"/>
      <path d="M-21,17 L21,17" stroke="#FEF3C7" stroke-width="1.3" opacity="0.7"/>
      <circle cx="-18" cy="20.5" r="2.3" fill="#FEF3C7"/>
      <circle cx="18" cy="20.5" r="2.3" fill="#FEF3C7"/>
      <!-- Wrapped leather grip -->
      <rect x="-6" y="25" width="12" height="22" rx="3" fill="url(#ssLeather)" stroke="#090D16" stroke-width="1.6"/>
      <path d="M-5.5,29 L5.5,32 M-5.5,34 L5.5,37 M-5.5,39 L5.5,42 M-5.5,44 L5.5,46" stroke="#B45309" stroke-width="1.8" opacity="0.9"/>
      <!-- Heavy gilded pommel -->
      <circle cx="0" cy="50" r="8.5" fill="url(#ssBronze)" stroke="#1C1006" stroke-width="1.8"/>
      <circle cx="0" cy="50" r="4.2" fill="url(#ssGem)"/>
    </g>`
  ),

  // 2. Greatsword: commanding dark-ink claymore, dramatic two-tone steel, glowing ember fuller, heavy guard
  greatsword: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 112 224" width="112" height="224">
    <defs>
      <linearGradient id="gsBladeL" x1="0" y1="0" x2="1" y2="0.3">
        <stop offset="0%" stop-color="#FFFFFF"/>
        <stop offset="42%" stop-color="#E2E8F0"/>
        <stop offset="100%" stop-color="#94A3B8"/>
      </linearGradient>
      <linearGradient id="gsBladeR" x1="0" y1="0" x2="1" y2="0.3">
        <stop offset="0%" stop-color="#64748B"/>
        <stop offset="55%" stop-color="#334155"/>
        <stop offset="100%" stop-color="#0F172A"/>
      </linearGradient>
      <linearGradient id="gsBronze" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#FDE68A"/>
        <stop offset="38%" stop-color="#C59B49"/>
        <stop offset="78%" stop-color="#785A32"/>
        <stop offset="100%" stop-color="#382510"/>
      </linearGradient>
      <linearGradient id="gsEmber" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#FDE047"/>
        <stop offset="45%" stop-color="#FB923C"/>
        <stop offset="100%" stop-color="#EA580C"/>
      </linearGradient>
    </defs>
    <!-- Dark ink outer rim silhouette -->
    <path d="M56,6 L81,41 L77,148 L99,151 Q95,168 76,167 L66,167 L66,200 L71,206 L56,220 L41,206 L46,200 L46,167 L36,167 Q17,168 13,151 L35,148 L31,41 Z" fill="#090D16"/>
    <!-- Left sunlit & right shaded bevels -->
    <polygon points="56,10 34,42 38,154 56,154" fill="url(#gsBladeL)"/>
    <polygon points="56,10 78,42 74,154 56,154" fill="url(#gsBladeR)"/>
    <!-- Sharp specular highlights -->
    <polyline points="56,11 35,42 39,150" fill="none" stroke="#FFFFFF" stroke-width="2" opacity="0.9"/>
    <polygon points="39,58 73,42 72,56 38,72" fill="#FFFFFF" opacity="0.34"/>
    <polygon points="40,104 71,88 70,98 39,114" fill="#FFFFFF" opacity="0.22"/>
    <!-- Forged fuller & ember rune -->
    <rect x="52" y="40" width="8" height="106" rx="4" fill="#0F172A" stroke="#64748B" stroke-width="1.2"/>
    <line x1="56" y1="46" x2="56" y2="140" stroke="url(#gsEmber)" stroke-width="2.6"/>
    <!-- Heavy antique bronze crossguard -->
    <path d="M15,152 Q26,143 40,149 L72,149 Q86,143 97,152 Q93,166 76,165 L36,165 Q19,166 15,152 Z" fill="url(#gsBronze)" stroke="#1C1006" stroke-width="2"/>
    <path d="M22,151 Q56,146 90,151" fill="none" stroke="#FEF3C7" stroke-width="1.5" opacity="0.72"/>
    <polygon points="56,145 66,157 56,169 46,157" fill="#EA580C" stroke="#FDE68A" stroke-width="1.8"/>
    <polygon points="56,150 61,157 56,164 51,157" fill="#FEF08A"/>
    <!-- Two-handed wrapped leather grip -->
    <rect x="48.5" y="165" width="15" height="36" rx="3" fill="#431407" stroke="#090D16" stroke-width="1.8"/>
    <path d="M49,171 L63,175 M49,179 L63,183 M49,187 L63,191 M49,195 L63,199" stroke="#C59B49" stroke-width="2.2"/>
    <!-- Faceted pommel -->
    <polygon points="56,217 43,205 56,197 69,205" fill="url(#gsBronze)" stroke="#1C1006" stroke-width="1.8"/>
    <circle cx="56" cy="206" r="3.6" fill="#FEF08A"/>
  </svg>`,

  // 3. Poison Dagger: bold curved dark-ink blade, saturated emerald venom edge, glowing droplets
  poison_dagger: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 112 184" width="112" height="184">
    <defs>
      <linearGradient id="pdBlade" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#ECFDF5"/>
        <stop offset="30%" stop-color="#34D399"/>
        <stop offset="72%" stop-color="#059669"/>
        <stop offset="100%" stop-color="#064E3B"/>
      </linearGradient>
      <linearGradient id="pdSteel" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="#94A3B8"/>
        <stop offset="50%" stop-color="#334155"/>
        <stop offset="100%" stop-color="#0F172A"/>
      </linearGradient>
      <radialGradient id="pdGlow" cx="52%" cy="42%" r="52%">
        <stop offset="0%" stop-color="#34D399" stop-opacity="0.48"/>
        <stop offset="100%" stop-color="#10B981" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <ellipse cx="56" cy="74" rx="44" ry="58" fill="url(#pdGlow)"/>
    <!-- Dark ink outer rim -->
    <path d="M58,10 C87,40 87,88 72,118 L84,120 L76,134 L66,133 L66,166 A10,10 0 1,1 46,166 L46,133 L36,134 L28,120 L42,118 C39,88 45,50 58,10 Z" fill="#090D16"/>
    <!-- Curved dark steel body -->
    <path d="M58,14 C82,42 82,88 68,122 L46,122 C42,92 48,54 58,14 Z" fill="url(#pdSteel)"/>
    <!-- Venom-coated razor edge -->
    <path d="M58,14 C82,42 82,88 68,122 L57,122 C66,88 67,50 58,14 Z" fill="url(#pdBlade)"/>
    <path d="M59,22 C75,48 75,84 64,114" fill="none" stroke="#ECFDF5" stroke-width="2.2" opacity="0.92"/>
    <!-- Venom droplets with dark outline -->
    <path d="M85,49 Q92,61 85,68 Q78,61 85,49 Z" fill="#34D399" stroke="#090D16" stroke-width="2"/>
    <path d="M29,76 Q35,85 29,91 Q23,85 29,76 Z" fill="#10B981" stroke="#090D16" stroke-width="2"/>
    <circle cx="89" cy="84" r="4.5" fill="#4EDEA3" stroke="#090D16" stroke-width="1.6"/>
    <!-- Forged dark bronze guard -->
    <path d="M31,120 Q56,111 81,120 L74,132 Q56,127 38,132 Z" fill="#242B3A" stroke="#C59B49" stroke-width="2"/>
    <circle cx="56" cy="123" r="5" fill="#10B981" stroke="#FEF3C7" stroke-width="1.5"/>
    <!-- Wrapped hilt -->
    <rect x="48.5" y="130" width="15" height="32" rx="4" fill="#1E293B" stroke="#090D16" stroke-width="1.8"/>
    <path d="M49,137 L63,140 M49,145 L63,148 M49,153 L63,156" stroke="#CBD5E1" stroke-width="2"/>
    <circle cx="56" cy="166" r="7.5" fill="#5B4A34" stroke="#E5B85B" stroke-width="1.6"/>
  </svg>`,

  // 4. Wooden Shield: thick dark-ink rim, sculpted oak planks, heavy iron band & gleaming steel boss
  wooden_shield: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 184 116" width="184" height="116">
    <defs>
      <linearGradient id="wsOak" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#D97706"/>
        <stop offset="48%" stop-color="#92400E"/>
        <stop offset="100%" stop-color="#451A03"/>
      </linearGradient>
      <linearGradient id="wsIron" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#CBD5E1"/>
        <stop offset="48%" stop-color="#475569"/>
        <stop offset="100%" stop-color="#1E293B"/>
      </linearGradient>
      <radialGradient id="wsBoss" cx="35%" cy="32%" r="65%">
        <stop offset="0%" stop-color="#FFFFFF"/>
        <stop offset="42%" stop-color="#CBD5E1"/>
        <stop offset="100%" stop-color="#334155"/>
      </radialGradient>
    </defs>
    <!-- Bold dark-ink outer outline -->
    <ellipse cx="92" cy="58" rx="84" ry="50" fill="#090D16"/>
    <!-- Wrought iron outer rim -->
    <ellipse cx="92" cy="58" rx="80" ry="46" fill="url(#wsIron)" stroke="#E2E8F0" stroke-width="1.6"/>
    <!-- Sculpted oak plank face -->
    <ellipse cx="92" cy="58" rx="70" ry="37" fill="url(#wsOak)" stroke="#1C0903" stroke-width="2.2"/>
    <!-- Top warm bounce & bottom shadow -->
    <path d="M32,42 Q92,16 152,42" fill="none" stroke="#FDE68A" stroke-width="2" opacity="0.35"/>
    <!-- Plank seams -->
    <line x1="56" y1="24" x2="56" y2="92" stroke="#290F02" stroke-width="2.6"/>
    <line x1="92" y1="21" x2="92" y2="95" stroke="#290F02" stroke-width="2.6"/>
    <line x1="128" y1="24" x2="128" y2="92" stroke="#290F02" stroke-width="2.6"/>
    <path d="M36,42 Q64,38 92,43 Q120,47 148,41" fill="none" stroke="#F59E0B" stroke-width="1.4" opacity="0.4"/>
    <path d="M34,74 Q70,79 102,73 Q130,69 150,75" fill="none" stroke="#F59E0B" stroke-width="1.4" opacity="0.35"/>
    <!-- Iron rim rivets -->
    <circle cx="92" cy="16" r="3.4" fill="#FDE68A" stroke="#090D16" stroke-width="1.4"/>
    <circle cx="92" cy="100" r="3.4" fill="#FDE68A" stroke="#090D16" stroke-width="1.4"/>
    <circle cx="17" cy="58" r="3.4" fill="#FDE68A" stroke="#090D16" stroke-width="1.4"/>
    <circle cx="167" cy="58" r="3.4" fill="#FDE68A" stroke="#090D16" stroke-width="1.4"/>
    <!-- Heavy bronze & steel center boss -->
    <circle cx="92" cy="58" r="21" fill="#5B4A34" stroke="#090D16" stroke-width="2.4"/>
    <circle cx="92" cy="58" r="15" fill="url(#wsBoss)" stroke="#1E293B" stroke-width="1.6"/>
  </svg>`,

  // 5. Tower Shield: imposing dark-ink bastion, forged iron plate, bronze cross, bright ice-cyan core
  tower_shield: wrapSvg(
    '0 0 160 160',
    `<defs>
      <linearGradient id="tsSteel" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#64748B"/>
        <stop offset="45%" stop-color="#1E293B"/>
        <stop offset="100%" stop-color="#0B111E"/>
      </linearGradient>
      <linearGradient id="tsBronze" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#FDE68A"/>
        <stop offset="42%" stop-color="#C59B49"/>
        <stop offset="82%" stop-color="#785A32"/>
        <stop offset="100%" stop-color="#382510"/>
      </linearGradient>
      <radialGradient id="tsRune" cx="50%" cy="45%" r="50%">
        <stop offset="0%" stop-color="#E0F2FE"/>
        <stop offset="40%" stop-color="#38BDF8"/>
        <stop offset="100%" stop-color="#06B6D4" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <!-- Thick dark-ink silhouette -->
    <path d="M20,14 L140,14 L140,94 L80,151 L20,94 Z" fill="#090D16"/>
    <!-- Outer antique bronze armor frame -->
    <path d="M24,18 L136,18 L136,92 L80,146 L24,92 Z" fill="url(#tsBronze)" stroke="#1C1006" stroke-width="2.2"/>
    <!-- Inner forged dark steel plate -->
    <path d="M34,28 L126,28 L126,88 L80,133 L34,88 Z" fill="url(#tsSteel)" stroke="#090D16" stroke-width="2"/>
    <!-- Diagonal metallic specular split -->
    <polygon points="35,29 90,29 35,86" fill="#CBD5E1" opacity="0.16"/>
    <!-- Arcane shield rune aura -->
    <circle cx="80" cy="70" r="36" fill="url(#tsRune)" opacity="0.58"/>
    <!-- Forged bronze cross relief -->
    <rect x="72" y="29" width="16" height="98" rx="3" fill="url(#tsBronze)" stroke="#1C1006" stroke-width="1.8"/>
    <rect x="35" y="61" width="90" height="16" rx="3" fill="url(#tsBronze)" stroke="#1C1006" stroke-width="1.8"/>
    <!-- Glowing ice-cyan faceted diamond -->
    <polygon points="80,51 95,69 80,87 65,69" fill="#0284C7" stroke="#E0F2FE" stroke-width="2.2"/>
    <polygon points="80,57 89,69 80,81 71,69" fill="#BAE6FD"/>
    <polygon points="80,57 85,66 80,69 75,66" fill="#FFFFFF"/>
    <!-- Corner bronze studs -->
    <circle cx="42" cy="36" r="3.6" fill="#FEF3C7" stroke="#1C1006" stroke-width="1.3"/>
    <circle cx="118" cy="36" r="3.6" fill="#FEF3C7" stroke="#1C1006" stroke-width="1.3"/>
    <circle cx="42" cy="85" r="3.6" fill="#FEF3C7" stroke="#1C1006" stroke-width="1.3"/>
    <circle cx="118" cy="85" r="3.6" fill="#FEF3C7" stroke="#1C1006" stroke-width="1.3"/>`
  ),

  // 6. Thornmail: dark-ink cuirass, sharp amethyst spikes, antique bronze belt & bioluminescent thorns
  thornmail: wrapSvg(
    '0 0 160 160',
    `<defs>
      <linearGradient id="tmIron" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#6D28D9"/>
        <stop offset="48%" stop-color="#3B0764"/>
        <stop offset="100%" stop-color="#140826"/>
      </linearGradient>
      <linearGradient id="tmSteel" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#F3E8FF"/>
        <stop offset="50%" stop-color="#A855F7"/>
        <stop offset="100%" stop-color="#4C1D95"/>
      </linearGradient>
      <linearGradient id="tmBronze" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="#FDE68A"/>
        <stop offset="50%" stop-color="#C59B49"/>
        <stop offset="100%" stop-color="#5B4A34"/>
      </linearGradient>
    </defs>
    <!-- Dark ink outer silhouette -->
    <path d="M13,44 L22,18 L58,21 L80,36 L102,21 L138,18 L147,44 L130,56 L122,131 L80,148 L38,131 L30,56 Z" fill="#090D16"/>
    <!-- Shoulder spikes -->
    <polygon points="16,44 36,34 38,56" fill="url(#tmSteel)" stroke="#090D16" stroke-width="2"/>
    <polygon points="144,44 124,34 122,56" fill="url(#tmSteel)" stroke="#090D16" stroke-width="2"/>
    <polygon points="23,21 46,27 36,44" fill="#F3E8FF" stroke="#1E1B4B" stroke-width="1.8"/>
    <polygon points="137,21 114,27 124,44" fill="#F3E8FF" stroke="#1E1B4B" stroke-width="1.8"/>
    <!-- Sculpted cuirass -->
    <path d="M34,36 L58,24 L80,40 L102,24 L126,36 L118,128 L80,144 L42,128 Z" fill="url(#tmIron)" stroke="#D8B4FE" stroke-width="2.2"/>
    <!-- Two-tone chest specular split -->
    <path d="M35,37 L58,25 L80,41 L80,142 L43,127 Z" fill="#A855F7" opacity="0.22"/>
    <path d="M80,42 L80,136" stroke="#F3E8FF" stroke-width="2.2" opacity="0.72"/>
    <!-- Bronze waist belt & buckle -->
    <rect x="44" y="102" width="72" height="13" rx="3" fill="url(#tmBronze)" stroke="#1C1006" stroke-width="1.8"/>
    <rect x="71" y="98" width="18" height="20" rx="3" fill="#E5B85B" stroke="#1C1006" stroke-width="1.8"/>
    <!-- Thorny vines & glowing spines -->
    <path d="M44,58 Q68,72 80,62 Q94,52 116,66" fill="none" stroke="#10B981" stroke-width="3.2"/>
    <path d="M46,84 Q74,76 88,90 Q104,96 114,82" fill="none" stroke="#F43F5E" stroke-width="2.8"/>
    <polygon points="61,65 68,50 73,67" fill="#F5D0FE" stroke="#1E1B4B" stroke-width="1.4"/>
    <polygon points="93,59 102,44 103,63" fill="#F5D0FE" stroke="#1E1B4B" stroke-width="1.4"/>
    <polygon points="77,77 87,67 85,86" fill="#4EDEA3" stroke="#064E3B" stroke-width="1.4"/>`
  ),

  // 7. Whetstone: chunky dark-ink beveled sharpening stone, blazing gold star spark, bronze cradle
  whetstone: wrapSvg(
    '0 0 128 128',
    `<defs>
      <linearGradient id="whStoneTop" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#CBD5E1"/>
        <stop offset="50%" stop-color="#64748B"/>
        <stop offset="100%" stop-color="#1E293B"/>
      </linearGradient>
      <linearGradient id="whStoneSide" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#334155"/>
        <stop offset="100%" stop-color="#0B111E"/>
      </linearGradient>
      <linearGradient id="whBronze" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#FDE68A"/>
        <stop offset="48%" stop-color="#C59B49"/>
        <stop offset="100%" stop-color="#5B4A34"/>
      </linearGradient>
      <radialGradient id="whSparkGlow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#FEF9C3" stop-opacity="0.95"/>
        <stop offset="45%" stop-color="#F4C860" stop-opacity="0.45"/>
        <stop offset="100%" stop-color="#F59E0B" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <circle cx="52" cy="46" r="42" fill="url(#whSparkGlow)"/>
    <!-- Dark ink silhouette -->
    <polygon points="14,58 93,30 116,68 31,100 14,76" fill="#090D16"/>
    <!-- Antique bronze cradle -->
    <path d="M18,74 L98,48 L112,68 L32,96 Z" fill="url(#whBronze)" stroke="#1C1006" stroke-width="2.2"/>
    <!-- Beveled stone side & top -->
    <polygon points="21,67 32,87 108,60 98,44" fill="url(#whStoneSide)" stroke="#090D16" stroke-width="1.8"/>
    <polygon points="18,58 92,34 108,52 34,76" fill="url(#whStoneTop)" stroke="#E2E8F0" stroke-width="1.8"/>
    <!-- Golden honing streak -->
    <line x1="33" y1="60" x2="91" y2="41" stroke="#FDE047" stroke-width="3" stroke-linecap="round"/>
    <!-- Blazing 4-point spark -->
    <polygon points="50,15 56,35 76,41 56,47 50,67 44,47 24,41 44,35" fill="#FFFBEB" stroke="#D97706" stroke-width="2"/>
    <polygon points="85,18 88,27 97,30 88,33 85,42 82,33 73,30 82,27" fill="#FDE047" stroke="#92400E" stroke-width="1"/>`
  ),

  // 8. Hourglass: crisp dark-ink antique bronze frame, luminous cyan glass, golden sand stream
  hourglass: wrapSvg(
    '0 0 128 128',
    `<defs>
      <linearGradient id="hgBronze" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="#4A3721"/>
        <stop offset="30%" stop-color="#FDE68A"/>
        <stop offset="68%" stop-color="#B08946"/>
        <stop offset="100%" stop-color="#382510"/>
      </linearGradient>
      <linearGradient id="hgGlass" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#BAE6FD" stop-opacity="0.52"/>
        <stop offset="50%" stop-color="#0EA5E9" stop-opacity="0.22"/>
        <stop offset="100%" stop-color="#67E8F9" stop-opacity="0.45"/>
      </linearGradient>
      <linearGradient id="hgSand" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#FEF9C3"/>
        <stop offset="55%" stop-color="#FACC15"/>
        <stop offset="100%" stop-color="#D97706"/>
      </linearGradient>
    </defs>
    <!-- Dark ink outer silhouette -->
    <rect x="21" y="11" width="86" height="106" rx="10" fill="none" stroke="#090D16" stroke-width="4" opacity="0.65"/>
    <!-- Ornate bronze side pillars -->
    <rect x="29" y="22" width="7" height="84" rx="3" fill="url(#hgBronze)" stroke="#090D16" stroke-width="2"/>
    <rect x="92" y="22" width="7" height="84" rx="3" fill="url(#hgBronze)" stroke="#090D16" stroke-width="2"/>
    <!-- Glass bulbs -->
    <path d="M40,26 L88,26 C88,48 70,56 66,64 C70,72 88,80 88,102 L40,102 C40,80 58,72 62,64 C58,56 40,48 40,26 Z" fill="url(#hgGlass)" stroke="#67E8F9" stroke-width="2.4"/>
    <!-- Upper & lower glowing sand -->
    <path d="M47,38 L81,38 C78,49 69,55 64,60 C59,55 50,49 47,38 Z" fill="url(#hgSand)"/>
    <line x1="64" y1="60" x2="64" y2="86" stroke="#FEF9C3" stroke-width="2.6"/>
    <path d="M44,100 L84,100 C80,87 71,81 64,78 C57,81 48,87 44,100 Z" fill="url(#hgSand)"/>
    <!-- Glass specular arcs -->
    <path d="M46,32 C46,44 54,50 58,56" fill="none" stroke="#FFFFFF" stroke-width="2.5" opacity="0.78" stroke-linecap="round"/>
    <path d="M46,96 C46,84 54,78 58,72" fill="none" stroke="#FFFFFF" stroke-width="2.2" opacity="0.62" stroke-linecap="round"/>
    <!-- Ornate top & bottom bronze caps -->
    <rect x="23" y="13" width="82" height="13" rx="5" fill="url(#hgBronze)" stroke="#090D16" stroke-width="2.2"/>
    <rect x="23" y="102" width="82" height="13" rx="5" fill="url(#hgBronze)" stroke="#090D16" stroke-width="2.2"/>
    <circle cx="64" cy="19.5" r="3.6" fill="#67E8F9" stroke="#090D16" stroke-width="1"/>
    <circle cx="64" cy="108.5" r="3.6" fill="#67E8F9" stroke="#090D16" stroke-width="1"/>`
  ),

  // 9. Money Pouch: plump dark-ink leather pouch, gleaming gold coins, embossed star-coin crest (NO ¥!)
  money_pouch: wrapSvg(
    '0 0 128 128',
    `<defs>
      <radialGradient id="mpLeather" cx="38%" cy="34%" r="68%">
        <stop offset="0%" stop-color="#B45309"/>
        <stop offset="52%" stop-color="#6B2F0A"/>
        <stop offset="100%" stop-color="#291003"/>
      </radialGradient>
      <linearGradient id="mpGold" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#FEF9C3"/>
        <stop offset="45%" stop-color="#F4C860"/>
        <stop offset="100%" stop-color="#B45309"/>
      </linearGradient>
    </defs>
    <!-- Overflowing gleaming gold coins behind neck -->
    <circle cx="51" cy="30" r="11" fill="url(#mpGold)" stroke="#090D16" stroke-width="2.2"/>
    <circle cx="77" cy="32" r="11" fill="url(#mpGold)" stroke="#090D16" stroke-width="2.2"/>
    <circle cx="64" cy="23" r="12" fill="url(#mpGold)" stroke="#090D16" stroke-width="2.2"/>
    <circle cx="64" cy="23" r="7" fill="none" stroke="#FEF9C3" stroke-width="1.2" opacity="0.8"/>
    <!-- Pouch neck ruffle -->
    <path d="M42,32 L86,32 L77,50 L51,50 Z" fill="#78350F" stroke="#090D16" stroke-width="2.4"/>
    <!-- Plump stitched leather body with bold dark-ink rim -->
    <path d="M49,47 C21,57 19,100 43,113 C56,119 72,119 85,113 C109,100 107,57 79,47 Z" fill="url(#mpLeather)" stroke="#090D16" stroke-width="3"/>
    <path d="M49,49 C26,58 24,96 45,109 C56,115 72,115 83,109 C104,96 102,58 79,49 Z" fill="none" stroke="#C59B49" stroke-width="1.4" opacity="0.55"/>
    <!-- Leather stitching arc -->
    <path d="M36,78 C36,96 48,106 64,106 C80,106 92,96 92,78" fill="none" stroke="#E5B85B" stroke-width="1.6" stroke-dasharray="4 4" opacity="0.72"/>
    <!-- Golden drawstring & knot -->
    <rect x="45" y="44" width="38" height="9" rx="4.5" fill="url(#mpGold)" stroke="#090D16" stroke-width="2"/>
    <circle cx="64" cy="48.5" r="5.5" fill="#FEF3C7" stroke="#78350F" stroke-width="1.5"/>
    <!-- Embossed gold coin crest (pure vector star-diamond) -->
    <circle cx="64" cy="80" r="17" fill="url(#mpGold)" stroke="#090D16" stroke-width="2.2"/>
    <circle cx="64" cy="80" r="12.5" fill="none" stroke="#FEF9C3" stroke-width="1.4" opacity="0.88"/>
    <polygon points="64,69 68,77 76,80 68,83 64,91 60,83 52,80 60,77" fill="#78350F"/>
    <!-- Sparkle glint -->
    <polygon points="91,18 93,24 99,26 93,28 91,34 89,28 83,26 89,24" fill="#FEF9C3"/>`
  ),
};

// Standing Ironclad Knight Hero Illustration (transparent background, NO circular frame, full heroic silhouette)
const HERO_SVG = wrapSvg(
  '0 0 160 160',
  `<defs>
    <linearGradient id="heroSteel" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#F8FAFC"/>
      <stop offset="42%" stop-color="#94A3B8"/>
      <stop offset="82%" stop-color="#334155"/>
      <stop offset="100%" stop-color="#0F172A"/>
    </linearGradient>
    <linearGradient id="heroBronze" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#FEF3C7"/>
      <stop offset="45%" stop-color="#C59B49"/>
      <stop offset="100%" stop-color="#4A3219"/>
    </linearGradient>
    <linearGradient id="heroCape" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#DC2626"/>
      <stop offset="60%" stop-color="#7F1D1D"/>
      <stop offset="100%" stop-color="#350808"/>
    </linearGradient>
  </defs>
  <!-- Flowing crimson cloak behind torso -->
  <path d="M40,68 L116,68 L138,146 Q80,154 22,146 Z" fill="url(#heroCape)" stroke="#090D16" stroke-width="3.5" stroke-linejoin="round"/>
  <!-- Raised greatsword behind right shoulder -->
  <polygon points="128,12 140,30 128,96 118,96 118,30" fill="#F1F5F9" stroke="#090D16" stroke-width="3" stroke-linejoin="round"/>
  <line x1="124" y1="18" x2="124" y2="92" stroke="#FFFFFF" stroke-width="2" opacity="0.8"/>
  <rect x="108" y="90" width="30" height="8" rx="3" fill="url(#heroBronze)" stroke="#090D16" stroke-width="2.2"/>
  <!-- Armored greaves / boots -->
  <rect x="54" y="122" width="18" height="30" rx="5" fill="#1E293B" stroke="#090D16" stroke-width="3"/>
  <rect x="86" y="122" width="18" height="30" rx="5" fill="#1E293B" stroke="#090D16" stroke-width="3"/>
  <!-- Heavy steel cuirass -->
  <path d="M48,70 L112,70 L106,128 L54,128 Z" fill="url(#heroSteel)" stroke="#090D16" stroke-width="3.2" stroke-linejoin="round"/>
  <path d="M80,72 L80,124" stroke="#E5B85B" stroke-width="3"/>
  <rect x="52" y="112" width="56" height="9" rx="2" fill="url(#heroBronze)" stroke="#090D16" stroke-width="2"/>
  <!-- Sculpted steel pauldrons with warm/cool rim light -->
  <ellipse cx="42" cy="78" rx="22" ry="15" fill="url(#heroSteel)" stroke="#090D16" stroke-width="3"/>
  <path d="M24,74 Q42,64 58,72" fill="none" stroke="#67E8F9" stroke-width="2" opacity="0.75"/>
  <ellipse cx="118" cy="78" rx="22" ry="15" fill="url(#heroSteel)" stroke="#090D16" stroke-width="3"/>
  <path d="M102,72 Q118,64 136,74" fill="none" stroke="#FDE68A" stroke-width="2" opacity="0.7"/>
  <!-- Knight visored helm & bronze crest -->
  <path d="M54,30 Q80,10 106,30 L108,68 L80,82 L52,68 Z" fill="url(#heroSteel)" stroke="#090D16" stroke-width="3.2" stroke-linejoin="round"/>
  <path d="M76,12 L84,12 L86,38 L74,38 Z" fill="url(#heroBronze)" stroke="#090D16" stroke-width="2"/>
  <!-- Glowing visor slit -->
  <path d="M58,48 L102,48 L98,61 L62,61 Z" fill="#070B12" stroke="#C59B49" stroke-width="1.8"/>
  <ellipse cx="70" cy="54.5" rx="5" ry="2.6" fill="#67E8F9"/>
  <ellipse cx="90" cy="54.5" rx="5" ry="2.6" fill="#67E8F9"/>
  <!-- Heater shield held forward on left -->
  <path d="M18,74 L66,74 L66,112 L42,138 L18,112 Z" fill="#1E293B" stroke="#090D16" stroke-width="3.4" stroke-linejoin="round"/>
  <path d="M23,79 L61,79 L61,110 L42,131 L23,110 Z" fill="#0F172A" stroke="url(#heroBronze)" stroke-width="3"/>
  <path d="M42,86 L42,122 M28,101 L56,101" stroke="#67E8F9" stroke-width="3" stroke-linecap="round"/>`
);

// Standing Dark-Fantasy Enemy / Elite / Boss Illustrations (transparent background, NO circular frames!)
const ENEMY_SVGS = {
  slime: wrapSvg(
    '0 0 160 160',
    `<defs>
      <radialGradient id="slBody" cx="38%" cy="32%" r="68%">
        <stop offset="0%" stop-color="#BBF7D0"/>
        <stop offset="42%" stop-color="#22C55E"/>
        <stop offset="85%" stop-color="#15803D"/>
        <stop offset="100%" stop-color="#052E16"/>
      </radialGradient>
    </defs>
    <!-- Gelatinous standing slime body with bold dark-ink rim -->
    <path d="M22,126 C16,86 38,34 80,30 C122,34 144,86 138,126 C132,144 28,144 22,126 Z" fill="url(#slBody)" stroke="#090D16" stroke-width="4"/>
    <path d="M32,120 C28,88 46,44 80,40 C114,44 132,88 128,120" fill="none" stroke="#86EFAC" stroke-width="2" opacity="0.5"/>
    <!-- Translucent specular highlight & inner core bubbles -->
    <ellipse cx="56" cy="58" rx="16" ry="9" transform="rotate(-24 56 58)" fill="#ECFDF5" opacity="0.68"/>
    <circle cx="110" cy="110" r="8" fill="#4ADE80" opacity="0.55"/>
    <circle cx="44" cy="108" r="6" fill="#86EFAC" opacity="0.5"/>
    <!-- Glowing eyes & smirk -->
    <ellipse cx="60" cy="88" rx="8" ry="10" fill="#052E16" stroke="#090D16" stroke-width="1.5"/>
    <ellipse cx="100" cy="88" rx="8" ry="10" fill="#052E16" stroke="#090D16" stroke-width="1.5"/>
    <circle cx="58" cy="85" r="3.5" fill="#FEF08A"/>
    <circle cx="98" cy="85" r="3.5" fill="#FEF08A"/>
    <path d="M64,112 Q80,103 96,112" fill="none" stroke="#052E16" stroke-width="4" stroke-linecap="round"/>`
  ),

  goblin: wrapSvg(
    '0 0 160 160',
    `<defs>
      <radialGradient id="gbSkin" cx="42%" cy="34%" r="65%">
        <stop offset="0%" stop-color="#BEF264"/>
        <stop offset="52%" stop-color="#4D7C0F"/>
        <stop offset="100%" stop-color="#1A2E05"/>
      </radialGradient>
    </defs>
    <!-- Tattered tunic body -->
    <path d="M44,104 L116,104 L126,148 L34,148 Z" fill="#451A03" stroke="#090D16" stroke-width="3.5" stroke-linejoin="round"/>
    <!-- Jagged dagger in hand -->
    <polygon points="122,74 146,44 134,94" fill="#CBD5E1" stroke="#090D16" stroke-width="3"/>
    <!-- Pointed goblin ears -->
    <polygon points="10,56 48,54 44,82" fill="url(#gbSkin)" stroke="#090D16" stroke-width="3.2" stroke-linejoin="round"/>
    <polygon points="150,56 112,54 116,82" fill="url(#gbSkin)" stroke="#090D16" stroke-width="3.2" stroke-linejoin="round"/>
    <!-- Head & hood -->
    <path d="M38,56 Q80,14 122,56 L114,108 Q80,126 46,108 Z" fill="url(#gbSkin)" stroke="#090D16" stroke-width="3.5"/>
    <path d="M34,58 Q80,14 126,58 Q102,40 80,42 Q58,40 34,58 Z" fill="#5C2D0C" stroke="#090D16" stroke-width="3"/>
    <!-- Fierce amber eyes -->
    <polygon points="50,68 72,76 54,82" fill="#FDE047" stroke="#090D16" stroke-width="2"/>
    <polygon points="110,68 88,76 106,82" fill="#FDE047" stroke="#090D16" stroke-width="2"/>
    <!-- Jagged grin -->
    <path d="M56,98 L67,92 L76,101 L84,92 L93,101 L104,96" fill="none" stroke="#FEF9C3" stroke-width="3" stroke-linecap="round"/>`
  ),

  beast: wrapSvg(
    '0 0 160 160',
    `<defs>
      <radialGradient id="bsFur" cx="42%" cy="32%" r="68%">
        <stop offset="0%" stop-color="#EA580C"/>
        <stop offset="55%" stop-color="#7C2D12"/>
        <stop offset="100%" stop-color="#290D04"/>
      </radialGradient>
    </defs>
    <!-- Hulking boar shoulders & legs -->
    <path d="M26,106 Q80,68 134,106 L130,148 L30,148 Z" fill="#431407" stroke="#090D16" stroke-width="3.5"/>
    <ellipse cx="80" cy="82" rx="52" ry="46" fill="url(#bsFur)" stroke="#090D16" stroke-width="3.8"/>
    <!-- Iron brow plate -->
    <path d="M40,52 Q80,30 120,52 L110,70 Q80,58 50,70 Z" fill="#785A32" stroke="#090D16" stroke-width="3"/>
    <path d="M48,52 Q80,38 112,52" fill="none" stroke="#FDE68A" stroke-width="1.8" opacity="0.65"/>
    <!-- Snout -->
    <ellipse cx="80" cy="100" rx="24" ry="16" fill="#9A3412" stroke="#090D16" stroke-width="3"/>
    <circle cx="71" cy="100" r="4.5" fill="#090D16"/>
    <circle cx="89" cy="100" r="4.5" fill="#090D16"/>
    <!-- Curved steel tusks -->
    <path d="M54,108 Q30,94 28,68 Q46,84 60,96 Z" fill="#F8FAFC" stroke="#090D16" stroke-width="2.8"/>
    <path d="M106,108 Q130,94 132,68 Q114,84 100,96 Z" fill="#F8FAFC" stroke="#090D16" stroke-width="2.8"/>
    <!-- Burning red eyes -->
    <circle cx="58" cy="74" r="6.5" fill="#EF4444" stroke="#FEF2F2" stroke-width="1.8"/>
    <circle cx="102" cy="74" r="6.5" fill="#EF4444" stroke="#FEF2F2" stroke-width="1.8"/>`
  ),

  skeleton: wrapSvg(
    '0 0 160 160',
    `<defs>
      <radialGradient id="skBone" cx="44%" cy="32%" r="68%">
        <stop offset="0%" stop-color="#FFFFFF"/>
        <stop offset="58%" stop-color="#CBD5E1"/>
        <stop offset="100%" stop-color="#475569"/>
      </radialGradient>
    </defs>
    <!-- Tattered dark cloak & ribcage shoulders -->
    <path d="M22,146 L38,60 Q80,14 122,60 L138,146 Q80,154 22,146 Z" fill="#1E293B" stroke="#090D16" stroke-width="3.6"/>
    <!-- Rusted blade -->
    <polygon points="130,30 142,46 134,116 122,116 122,46" fill="#94A3B8" stroke="#090D16" stroke-width="3"/>
    <!-- Detailed skull -->
    <path d="M44,62 C44,30 116,30 116,62 C116,86 104,96 100,108 L100,124 L60,124 L60,108 C56,96 44,86 44,62 Z" fill="url(#skBone)" stroke="#090D16" stroke-width="3.5"/>
    <!-- Eye sockets & crimson soul embers -->
    <ellipse cx="63" cy="74" rx="11" ry="12" fill="#090D16"/>
    <ellipse cx="97" cy="74" rx="11" ry="12" fill="#090D16"/>
    <circle cx="63" cy="74" r="5" fill="#EF4444"/>
    <circle cx="97" cy="74" r="5" fill="#EF4444"/>
    <polygon points="80,87 73,98 87,98" fill="#090D16"/>
    <line x1="69" y1="109" x2="69" y2="124" stroke="#090D16" stroke-width="3"/>
    <line x1="80" y1="109" x2="80" y2="124" stroke="#090D16" stroke-width="3"/>
    <line x1="91" y1="109" x2="91" y2="124" stroke="#090D16" stroke-width="3"/>`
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
        <stop offset="0%" stop-color="#FDE68A"/>
        <stop offset="50%" stop-color="#C59B49"/>
        <stop offset="100%" stop-color="#4A3219"/>
      </linearGradient>
    </defs>
    <!-- Standing Dread Knight armor torso -->
    <path d="M36,92 L124,92 L116,150 L44,150 Z" fill="url(#elArmor)" stroke="#090D16" stroke-width="3.6"/>
    <!-- Heavy horned pauldrons -->
    <path d="M14,122 Q28,80 62,88 L62,134 Z" fill="url(#elArmor)" stroke="#090D16" stroke-width="3.4"/>
    <path d="M146,122 Q132,80 98,88 L98,134 Z" fill="url(#elArmor)" stroke="#090D16" stroke-width="3.4"/>
    <path d="M18,118 Q30,86 58,92" fill="none" stroke="#67E8F9" stroke-width="2" opacity="0.7"/>
    <!-- Sweeping steel horns -->
    <path d="M46,52 Q18,28 24,10 Q42,28 58,40 Z" fill="#F1F5F9" stroke="#090D16" stroke-width="3"/>
    <path d="M114,52 Q142,28 136,10 Q118,28 102,40 Z" fill="#F1F5F9" stroke="#090D16" stroke-width="3"/>
    <!-- Dread knight helm -->
    <path d="M46,44 Q80,22 114,44 L116,98 L80,118 L44,98 Z" fill="url(#elArmor)" stroke="#090D16" stroke-width="3.5"/>
    <path d="M49,47 Q80,27 111,47" fill="none" stroke="url(#elBronze)" stroke-width="3"/>
    <!-- Glowing frost visor -->
    <path d="M55,68 L105,68 L99,83 L61,83 Z" fill="#070B12"/>
    <polygon points="61,72 76,77 63,80" fill="#67E8F9"/>
    <polygon points="99,72 84,77 97,80" fill="#67E8F9"/>`
  ),

  assassin: wrapSvg(
    '0 0 160 160',
    `<defs>
      <linearGradient id="asHood" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#9333EA"/>
        <stop offset="52%" stop-color="#3B0764"/>
        <stop offset="100%" stop-color="#0F051A"/>
      </linearGradient>
    </defs>
    <!-- Crossed shadow daggers -->
    <line x1="20" y1="138" x2="140" y2="24" stroke="#090D16" stroke-width="10" stroke-linecap="round"/>
    <line x1="20" y1="138" x2="140" y2="24" stroke="#CBD5E1" stroke-width="5" stroke-linecap="round"/>
    <line x1="140" y1="138" x2="20" y2="24" stroke="#090D16" stroke-width="10" stroke-linecap="round"/>
    <line x1="140" y1="138" x2="20" y2="24" stroke="#CBD5E1" stroke-width="5" stroke-linecap="round"/>
    <!-- Pointed assassin cowl & cloak -->
    <path d="M80,14 L128,76 L122,148 L38,148 L32,76 Z" fill="url(#asHood)" stroke="#090D16" stroke-width="3.6" stroke-linejoin="round"/>
    <path d="M80,18 L122,76" fill="none" stroke="#E879F9" stroke-width="2" opacity="0.6"/>
    <!-- Deep shadow face -->
    <ellipse cx="80" cy="80" rx="28" ry="30" fill="#07030E"/>
    <!-- Glowing violet eyes -->
    <polygon points="58,74 74,80 61,84" fill="#F0ABFC"/>
    <polygon points="102,74 86,80 99,84" fill="#F0ABFC"/>
    <!-- Scarf mask -->
    <path d="M50,96 Q80,88 110,96 L106,120 Q80,128 54,120 Z" fill="#4C1D95" stroke="#090D16" stroke-width="2.5"/>`
  ),

  ogre: wrapSvg(
    '0 0 160 160',
    `<defs>
      <radialGradient id="ogSkin" cx="42%" cy="32%" r="68%">
        <stop offset="0%" stop-color="#F87171"/>
        <stop offset="52%" stop-color="#991B1B"/>
        <stop offset="100%" stop-color="#3B0707"/>
      </radialGradient>
    </defs>
    <!-- Massive brute shoulders -->
    <path d="M18,148 L32,90 L128,90 L142,148 Z" fill="#5C1313" stroke="#090D16" stroke-width="3.8"/>
    <!-- War horns -->
    <path d="M38,56 Q16,32 26,16 Q42,30 56,44 Z" fill="#F1F5F9" stroke="#090D16" stroke-width="3"/>
    <path d="M122,56 Q144,32 134,16 Q118,30 104,44 Z" fill="#F1F5F9" stroke="#090D16" stroke-width="3"/>
    <!-- Brute head -->
    <path d="M34,62 Q80,22 126,62 L122,120 Q80,142 38,120 Z" fill="url(#ogSkin)" stroke="#090D16" stroke-width="3.8"/>
    <!-- Furrowed brow & blazing eyes -->
    <path d="M46,68 L74,78 M114,68 L86,78" stroke="#1C0505" stroke-width="6" stroke-linecap="round"/>
    <circle cx="61" cy="82" r="6.5" fill="#FDE047" stroke="#090D16" stroke-width="1.5"/>
    <circle cx="99" cy="82" r="6.5" fill="#FDE047" stroke="#090D16" stroke-width="1.5"/>
    <!-- Lower tusks -->
    <polygon points="54,116 64,96 71,116" fill="#FEF9C3" stroke="#090D16" stroke-width="2.2"/>
    <polygon points="106,116 96,96 89,116" fill="#FEF9C3" stroke="#090D16" stroke-width="2.2"/>`
  ),

  // Abyssal Crimson Dragon Lord Boss (猩红魔龙 - Round 5 high-detail 220x180 winged dark-fantasy Boss)
  boss: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 180" width="220" height="180">
    <defs>
      <linearGradient id="drWingMemL" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#991B1B"/>
        <stop offset="42%" stop-color="#450A0A"/>
        <stop offset="82%" stop-color="#1C060B"/>
        <stop offset="100%" stop-color="#0B0409"/>
      </linearGradient>
      <linearGradient id="drWingMemR" x1="1" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#B91C1C"/>
        <stop offset="45%" stop-color="#450A0A"/>
        <stop offset="85%" stop-color="#1C060B"/>
        <stop offset="100%" stop-color="#0B0409"/>
      </linearGradient>
      <linearGradient id="drWingBone" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#7F1D1D"/>
        <stop offset="50%" stop-color="#3B0B10"/>
        <stop offset="100%" stop-color="#140508"/>
      </linearGradient>
      <linearGradient id="drScaleMain" x1="0.2" y1="0" x2="0.8" y2="1">
        <stop offset="0%" stop-color="#EF4444"/>
        <stop offset="36%" stop-color="#991B1B"/>
        <stop offset="76%" stop-color="#450A0A"/>
        <stop offset="100%" stop-color="#1B0612"/>
      </linearGradient>
      <linearGradient id="drBellyGold" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#FDE68A"/>
        <stop offset="32%" stop-color="#C59B49"/>
        <stop offset="72%" stop-color="#78350F"/>
        <stop offset="100%" stop-color="#2E1308"/>
      </linearGradient>
      <linearGradient id="drHorn" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#FFFBEB"/>
        <stop offset="35%" stop-color="#E5B85B"/>
        <stop offset="72%" stop-color="#78350F"/>
        <stop offset="100%" stop-color="#1C0A05"/>
      </linearGradient>
      <radialGradient id="drMoltenCore" cx="50%" cy="46%" r="54%">
        <stop offset="0%" stop-color="#FFFBEB"/>
        <stop offset="28%" stop-color="#FDE047"/>
        <stop offset="62%" stop-color="#F97316"/>
        <stop offset="92%" stop-color="#DC2626"/>
        <stop offset="100%" stop-color="#7F1D1D" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="drMawFire" cx="50%" cy="55%" r="55%">
        <stop offset="0%" stop-color="#FEF9C3"/>
        <stop offset="45%" stop-color="#FB923C"/>
        <stop offset="85%" stop-color="#DC2626"/>
        <stop offset="100%" stop-color="#450A0A"/>
      </radialGradient>
      <radialGradient id="drBackAura" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#EF4444" stop-opacity="0.34"/>
        <stop offset="55%" stop-color="#991B1B" stop-opacity="0.12"/>
        <stop offset="100%" stop-color="#090D16" stop-opacity="0"/>
      </radialGradient>
    </defs>

    <!-- Atmospheric crimson furnace backlight -->
    <ellipse cx="110" cy="96" rx="94" ry="70" fill="url(#drBackAura)"/>

    <!-- Sweeping Spiked Dragon Tail curling behind right flank -->
    <path d="M128,136 C164,142 194,126 202,98 C206,84 196,76 188,82 C192,94 182,118 156,124 C144,127 134,126 126,124 Z" fill="url(#drScaleMain)" stroke="#090D16" stroke-width="3.2" stroke-linejoin="round"/>
    <!-- Tail bone ridges & barbed spear tip -->
    <polygon points="164,132 174,119 175,134" fill="url(#drHorn)" stroke="#090D16" stroke-width="1.8"/>
    <polygon points="182,124 194,111 190,126" fill="url(#drHorn)" stroke="#090D16" stroke-width="1.8"/>
    <polygon points="196,86 212,68 205,94 193,92" fill="url(#drHorn)" stroke="#090D16" stroke-width="2.2" stroke-linejoin="round"/>

    <!-- LEFT MASSIVE BAT-DRAGON WING (asymmetric sweeping spread) -->
    <g>
      <!-- Wing membrane -->
      <path d="M84,82 L54,28 L12,18 C16,44 10,64 6,84 C22,82 32,94 34,110 C48,100 60,104 68,118 C74,106 82,98 88,96 Z" fill="url(#drWingMemL)" stroke="#090D16" stroke-width="3.2" stroke-linejoin="round"/>
      <!-- Warm fiery wing edge backlight -->
      <path d="M12,18 L54,28 L84,82" fill="none" stroke="#FDBA74" stroke-width="2.2" opacity="0.72"/>
      <path d="M8,84 C22,82 32,94 34,110 C48,100 60,104 68,118" fill="none" stroke="#EF4444" stroke-width="1.6" opacity="0.58"/>
      <!-- Wing finger struts & membrane veins -->
      <path d="M54,28 L10,54 M54,28 L24,84 M54,28 L48,103 M54,28 L70,111" stroke="#090D16" stroke-width="3.6" stroke-linecap="round"/>
      <path d="M54,28 L10,54 M54,28 L24,84 M54,28 L48,103 M54,28 L70,111" stroke="#7F1D1D" stroke-width="1.6" stroke-linecap="round"/>
      <path d="M22,40 Q34,48 40,62 M34,62 Q46,70 54,84" fill="none" stroke="#DC2626" stroke-width="1" opacity="0.45"/>
      <!-- Muscular wing arm bone & knuckle claw spike -->
      <path d="M88,82 L55,24 L10,16 L51,33 L82,92 Z" fill="url(#drWingBone)" stroke="#090D16" stroke-width="2.6" stroke-linejoin="round"/>
      <polygon points="54,25 46,8 61,21" fill="url(#drHorn)" stroke="#090D16" stroke-width="2"/>
    </g>

    <!-- RIGHT MASSIVE BAT-DRAGON WING (higher dramatic flare) -->
    <g>
      <path d="M136,82 L168,24 L212,12 C206,40 212,62 215,82 C198,80 188,92 186,108 C172,98 160,102 152,116 C146,104 138,98 132,96 Z" fill="url(#drWingMemR)" stroke="#090D16" stroke-width="3.2" stroke-linejoin="round"/>
      <path d="M212,12 L168,24 L136,82" fill="none" stroke="#FDE68A" stroke-width="2.4" opacity="0.8"/>
      <path d="M213,82 C198,80 188,92 186,108 C172,98 160,102 152,116" fill="none" stroke="#F97316" stroke-width="1.6" opacity="0.62"/>
      <!-- Wing finger struts -->
      <path d="M168,24 L212,50 M168,24 L196,82 M168,24 L172,101 M168,24 L150,109" stroke="#090D16" stroke-width="3.6" stroke-linecap="round"/>
      <path d="M168,24 L212,50 M168,24 L196,82 M168,24 L172,101 M168,24 L150,109" stroke="#991B1B" stroke-width="1.6" stroke-linecap="round"/>
      <path d="M198,38 Q186,46 180,60 M186,60 Q174,68 166,82" fill="none" stroke="#EF4444" stroke-width="1" opacity="0.45"/>
      <!-- Wing arm bone & knuckle claw -->
      <path d="M132,82 L167,20 L214,10 L171,29 L138,92 Z" fill="url(#drWingBone)" stroke="#090D16" stroke-width="2.6" stroke-linejoin="round"/>
      <polygon points="168,21 176,4 161,17" fill="url(#drHorn)" stroke="#090D16" stroke-width="2"/>
    </g>

    <!-- ARMORED SCALED DRAGON TORSO & NECK -->
    <path d="M74,80 C66,102 68,136 80,156 L140,156 C152,136 154,102 146,80 C134,70 86,70 74,80 Z" fill="url(#drScaleMain)" stroke="#090D16" stroke-width="3.4" stroke-linejoin="round"/>
    <!-- Cool deep-violet under-bounce shadow on lower flank -->
    <path d="M74,126 C80,146 92,154 110,155 C128,154 140,146 146,126 C134,136 86,136 74,126 Z" fill="#3B0764" opacity="0.42"/>
    <!-- Segmented Dark-Gold Abdominal Armor Plates -->
    <path d="M88,128 Q110,136 132,128 L128,140 Q110,147 92,140 Z" fill="url(#drBellyGold)" stroke="#090D16" stroke-width="2"/>
    <path d="M92,141 Q110,148 128,141 L124,152 Q110,158 96,152 Z" fill="url(#drBellyGold)" stroke="#090D16" stroke-width="2"/>
    <path d="M95,153 Q110,158 125,153 L121,162 Q110,166 99,162 Z" fill="#78350F" stroke="#090D16" stroke-width="1.8"/>

    <!-- GLOWING MOLTEN CHEST CORE (cracked magma heart) -->
    <circle cx="110" cy="112" r="24" fill="url(#drMoltenCore)"/>
    <polygon points="110,95 124,108 118,126 102,126 96,108" fill="#F97316" stroke="#090D16" stroke-width="2.4" stroke-linejoin="round"/>
    <polygon points="110,99 120,109 115,122 105,122 100,109" fill="#FEF08A"/>
    <polygon points="110,103 115,110 110,118 105,110" fill="#FFFFFF"/>
    <!-- Obsidian armor fissure cracks over core -->
    <path d="M98,107 L107,111 L104,122 M122,107 L113,111 L116,122 M110,96 L110,104" fill="none" stroke="#1C060B" stroke-width="1.8" stroke-linecap="round"/>

    <!-- POWERFUL CLAWED FORELIMBS -->
    <!-- Left foreleg & talons -->
    <path d="M78,104 C58,112 52,130 58,148 L76,148 C74,134 78,124 88,118 Z" fill="url(#drScaleMain)" stroke="#090D16" stroke-width="3" stroke-linejoin="round"/>
    <polygon points="56,146 46,162 60,152" fill="#FEF9C3" stroke="#090D16" stroke-width="2"/>
    <polygon points="64,148 58,166 70,153" fill="#FEF9C3" stroke="#090D16" stroke-width="2"/>
    <polygon points="73,147 72,164 80,151" fill="#FEF9C3" stroke="#090D16" stroke-width="2"/>
    <!-- Right foreleg & talons -->
    <path d="M142,104 C162,112 168,130 162,148 L144,148 C146,134 142,124 132,118 Z" fill="url(#drScaleMain)" stroke="#090D16" stroke-width="3" stroke-linejoin="round"/>
    <polygon points="164,146 174,162 160,152" fill="#FEF9C3" stroke="#090D16" stroke-width="2"/>
    <polygon points="156,148 162,166 150,153" fill="#FEF9C3" stroke="#090D16" stroke-width="2"/>
    <polygon points="147,147 148,164 140,151" fill="#FEF9C3" stroke="#090D16" stroke-width="2"/>

    <!-- REGAL DRAGON HEAD, SERRATED CURVED HORNS & ROARING MAW -->
    <!-- Back serrated curved horns (ivory to charred bronze) -->
    <path d="M88,42 C70,28 56,18 52,4 C68,10 84,22 98,34 Z" fill="url(#drHorn)" stroke="#090D16" stroke-width="2.8" stroke-linejoin="round"/>
    <path d="M132,42 C150,28 164,18 168,4 C152,10 136,22 122,34 Z" fill="url(#drHorn)" stroke="#090D16" stroke-width="2.8" stroke-linejoin="round"/>
    <!-- Horn serration rings -->
    <path d="M64,15 L72,22 M74,23 L82,30 M156,15 L148,22 M146,23 L138,30" stroke="#451A03" stroke-width="1.8" stroke-linecap="round"/>

    <!-- Multi-layered dark-gold / crimson-iron crown spikes -->
    <polygon points="110,12 117,36 103,36" fill="url(#drHorn)" stroke="#090D16" stroke-width="2.4"/>
    <polygon points="94,20 104,40 88,40" fill="#B45309" stroke="#090D16" stroke-width="2"/>
    <polygon points="126,20 116,40 132,40" fill="#B45309" stroke="#090D16" stroke-width="2"/>
    <!-- Cheekbone frill spikes -->
    <polygon points="78,56 58,50 74,68" fill="#7F1D1D" stroke="#090D16" stroke-width="2.4"/>
    <polygon points="142,56 162,50 146,68" fill="#7F1D1D" stroke="#090D16" stroke-width="2.4"/>

    <!-- Armored Dragon Skull & Snout -->
    <path d="M78,44 L110,28 L142,44 L146,72 L134,92 L110,104 L86,92 L74,72 Z" fill="url(#drScaleMain)" stroke="#090D16" stroke-width="3.4" stroke-linejoin="round"/>
    <!-- Warm top rim highlight on skull plates -->
    <path d="M82,45 L110,32 L138,45" fill="none" stroke="#FDE68A" stroke-width="2.2" opacity="0.82"/>
    <path d="M110,32 L110,64" stroke="#FDBA74" stroke-width="1.8" opacity="0.62"/>

    <!-- Deep shadowed brow ridge -->
    <path d="M80,53 L110,64 L140,53 L136,62 L110,70 L84,62 Z" fill="#1C060B" stroke="#C59B49" stroke-width="1.4"/>

    <!-- Blazing Amber / Molten-Gold Glowing Eyes -->
    <polygon points="84,59 103,66 88,71" fill="#F97316" stroke="#090D16" stroke-width="1.4"/>
    <polygon points="87,61 100,66 89,69" fill="#FEF08A"/>
    <circle cx="93" cy="65" r="2.2" fill="#FFFFFF"/>

    <polygon points="136,59 117,66 132,71" fill="#F97316" stroke="#090D16" stroke-width="1.4"/>
    <polygon points="133,61 120,66 131,69" fill="#FEF08A"/>
    <circle cx="127" cy="65" r="2.2" fill="#FFFFFF"/>

    <!-- Snout nostrils -->
    <ellipse cx="102" cy="74" rx="2.4" ry="1.4" transform="rotate(-18 102 74)" fill="#090D16"/>
    <ellipse cx="118" cy="74" rx="2.4" ry="1.4" transform="rotate(18 118 74)" fill="#090D16"/>

    <!-- Roaring Open Dragon Maw with Molten Throat Fire & Razor Fangs -->
    <path d="M86,80 Q110,74 134,80 L128,100 Q110,110 92,100 Z" fill="url(#drMawFire)" stroke="#090D16" stroke-width="2.6" stroke-linejoin="round"/>
    <!-- Inner throat white-hot flame -->
    <ellipse cx="110" cy="91" rx="11" ry="6.5" fill="#FEF08A" opacity="0.88"/>
    <ellipse cx="110" cy="92" rx="6" ry="3.5" fill="#FFFFFF" opacity="0.92"/>
    <!-- Upper sharp white fangs -->
    <polygon points="90,80 95,93 99,81" fill="#FFFFFF" stroke="#090D16" stroke-width="1.4"/>
    <polygon points="101,79 104,88 107,79" fill="#FEF9C3" stroke="#090D16" stroke-width="1.2"/>
    <polygon points="113,79 116,88 119,79" fill="#FEF9C3" stroke="#090D16" stroke-width="1.2"/>
    <polygon points="121,81 125,93 130,80" fill="#FFFFFF" stroke="#090D16" stroke-width="1.4"/>
    <!-- Lower fangs & armored chin spike -->
    <polygon points="96,99 100,90 103,100" fill="#FEF9C3" stroke="#090D16" stroke-width="1.2"/>
    <polygon points="117,100 120,90 124,99" fill="#FEF9C3" stroke="#090D16" stroke-width="1.2"/>
    <polygon points="104,102 110,113 116,102" fill="url(#drHorn)" stroke="#090D16" stroke-width="1.8"/>
  </svg>`,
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
    <circle cx="64" cy="64" r="56" fill="#16120B" stroke="url(#rkGold)" stroke-width="4"/>
    <g transform="translate(64 64) rotate(-42)">
      <polygon points="0,-42 7,-14 5,26 -5,26 -7,-14" fill="url(#rkGold)" stroke="#090D16" stroke-width="2"/>
      <rect x="-14" y="24" width="28" height="6" rx="2" fill="#9E7B4F" stroke="#090D16" stroke-width="1.4"/>
    </g>
    <g transform="translate(64 64) rotate(42)">
      <polygon points="0,-42 7,-14 5,26 -5,26 -7,-14" fill="#E2E8F0" stroke="#090D16" stroke-width="2"/>
      <rect x="-14" y="24" width="28" height="6" rx="2" fill="#9E7B4F" stroke="#090D16" stroke-width="1.4"/>
    </g>
    <polygon points="64,34 69,54 88,59 69,64 64,84 59,64 40,59 59,54" fill="#FEF9C3" opacity="0.92"/>`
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
    <circle cx="64" cy="64" r="34" fill="none" stroke="#C59B49" stroke-width="10" stroke-dasharray="10 8"/>
    <circle cx="64" cy="64" r="28" fill="#141E2C" stroke="#67E8F9" stroke-width="2.5"/>
    <polygon points="52,46 76,46 64,64 76,82 52,82 64,64" fill="url(#rcCyan)" stroke="#E0F2FE" stroke-width="1.5"/>`
  ),

  iron_bastion: wrapSvg(
    '0 0 128 128',
    `<circle cx="64" cy="64" r="56" fill="#0C192A" stroke="#38BDF8" stroke-width="4"/>
    <path d="M34,30 L94,30 L94,70 L64,102 L34,70 Z" fill="#1E293B" stroke="#C59B49" stroke-width="4"/>
    <path d="M44,40 L84,40 L84,68 L64,90 L44,68 Z" fill="#0284C7" opacity="0.65"/>
    <path d="M64,42 L64,86 M46,60 L82,60" stroke="#E0F2FE" stroke-width="4" stroke-linecap="round"/>`
  ),

  venom_flask: wrapSvg(
    '0 0 128 128',
    `<circle cx="64" cy="64" r="56" fill="#081C15" stroke="#22C55E" stroke-width="4"/>
    <rect x="54" y="24" width="20" height="12" rx="3" fill="#9E7B4F" stroke="#090D16" stroke-width="1.8"/>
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
    <path d="M36,34 L92,34 C90,64 78,76 64,78 C50,76 38,64 36,34 Z" fill="#E5B85B" stroke="#090D16" stroke-width="2"/>
    <ellipse cx="64" cy="36" rx="26" ry="7" fill="#E11D48" stroke="#FDA4AF" stroke-width="1.5"/>
    <rect x="58" y="76" width="12" height="20" fill="#C59B49" stroke="#090D16" stroke-width="1.6"/>
    <ellipse cx="64" cy="98" rx="22" ry="7" fill="#E5B85B" stroke="#090D16" stroke-width="2"/>
    <circle cx="64" cy="54" r="8" fill="#FB7185" stroke="#FFF1F2" stroke-width="1.5"/>`
  ),

  golden_compass: wrapSvg(
    '0 0 128 128',
    `<circle cx="64" cy="64" r="56" fill="#1C1408" stroke="#F59E0B" stroke-width="4"/>
    <circle cx="64" cy="64" r="38" fill="#291B0A" stroke="#E5B85B" stroke-width="3"/>
    <circle cx="64" cy="64" r="30" fill="none" stroke="#9E7B4F" stroke-width="1.5" stroke-dasharray="4 4"/>
    <polygon points="64,26 72,56 102,64 72,72 64,102 56,72 26,64 56,56" fill="#F4C860" stroke="#78350F" stroke-width="1.5"/>
    <polygon points="64,26 72,56 64,64 56,56" fill="#FEF9C3"/>
    <circle cx="64" cy="64" r="6" fill="#EF4444" stroke="#FEF9C3" stroke-width="1.5"/>`
  ),

  berserk_crit: wrapSvg(
    '0 0 128 128',
    `<circle cx="64" cy="64" r="56" fill="#240D06" stroke="#FB923C" stroke-width="4"/>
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

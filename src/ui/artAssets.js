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

// Standing Dark-Fantasy Ironclad Knight Hero (3/4 heroic stance, cool-moonlight + warm-torch dual rim lighting, no thick cartoon outlines)
const HERO_SVG = wrapSvg(
  '0 0 160 160',
  `<defs>
    <radialGradient id="hkAura" cx="50%" cy="55%" r="52%">
      <stop offset="0%" stop-color="#38BDF8" stop-opacity="0.22"/>
      <stop offset="62%" stop-color="#1E3A8A" stop-opacity="0.08"/>
      <stop offset="100%" stop-color="#090D16" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="hkSteelLit" x1="0.1" y1="0" x2="0.9" y2="1">
      <stop offset="0%" stop-color="#E2E8F0"/>
      <stop offset="32%" stop-color="#94A3B8"/>
      <stop offset="68%" stop-color="#334155"/>
      <stop offset="100%" stop-color="#0F172A"/>
    </linearGradient>
    <linearGradient id="hkSteelDark" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#475569"/>
      <stop offset="52%" stop-color="#1E293B"/>
      <stop offset="100%" stop-color="#090D16"/>
    </linearGradient>
    <linearGradient id="hkBronze" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#FEF3C7"/>
      <stop offset="38%" stop-color="#D4A34A"/>
      <stop offset="78%" stop-color="#785224"/>
      <stop offset="100%" stop-color="#2E1D0A"/>
    </linearGradient>
    <linearGradient id="hkCape" x1="0.15" y1="0" x2="0.85" y2="1">
      <stop offset="0%" stop-color="#B91C1C"/>
      <stop offset="46%" stop-color="#6B1115"/>
      <stop offset="84%" stop-color="#2A070A"/>
      <stop offset="100%" stop-color="#120305"/>
    </linearGradient>
    <linearGradient id="hkBlade" x1="0" y1="0" x2="1" y2="0.2">
      <stop offset="0%" stop-color="#F8FAFC"/>
      <stop offset="45%" stop-color="#CBD5E1"/>
      <stop offset="55%" stop-color="#64748B"/>
      <stop offset="100%" stop-color="#1E293B"/>
    </linearGradient>
  </defs>
  <ellipse cx="80" cy="92" rx="64" ry="58" fill="url(#hkAura)"/>
  <!-- Flowing tattered crimson mantle behind shoulders -->
  <path d="M46,60 L114,62 L138,144 C118,150 96,146 78,152 C56,146 36,150 22,142 Z" fill="url(#hkCape)"/>
  <path d="M52,66 L76,148 L42,145 Z" fill="#180406" opacity="0.55"/>
  <path d="M110,66 L134,142 L114,146 Z" fill="#DC2626" opacity="0.28"/>
  <path d="M114,62 L137,143" fill="none" stroke="#F97316" stroke-width="1.2" opacity="0.55"/>

  <!-- Forged greatsword angled behind right shoulder -->
  <polygon points="134,10 144,27 132,96 122,94 124,26" fill="url(#hkBlade)"/>
  <polygon points="134,10 132,96 122,94 124,26" fill="#F8FAFC" opacity="0.35"/>
  <line x1="133" y1="15" x2="127" y2="92" stroke="#FFFFFF" stroke-width="1.2" opacity="0.82"/>
  <path d="M110,88 L142,93 L140,100 L108,95 Z" fill="url(#hkBronze)"/>

  <!-- Articulated armored greaves & sabatons -->
  <path d="M55,122 L73,122 L71,152 L51,152 Z" fill="url(#hkSteelDark)"/>
  <path d="M87,122 L105,122 L109,152 L89,152 Z" fill="url(#hkSteelLit)"/>
  <polygon points="56,126 66,126 64,148 53,148" fill="#64748B" opacity="0.35"/>
  <polygon points="94,126 104,126 107,148 96,148" fill="#E2E8F0" opacity="0.28"/>
  <path d="M53,134 L71,134 M88,134 L106,134" stroke="url(#hkBronze)" stroke-width="2"/>

  <!-- Faceted plate cuirass & mail tassets -->
  <path d="M48,66 L112,66 L104,125 L80,133 L56,125 Z" fill="url(#hkSteelLit)"/>
  <path d="M80,66 L112,66 L104,125 L80,133 Z" fill="url(#hkSteelDark)" opacity="0.72"/>
  <path d="M53,74 L80,82 L107,74" fill="none" stroke="#CBD5E1" stroke-width="1.2" opacity="0.65"/>
  <path d="M80,68 L80,130" stroke="url(#hkBronze)" stroke-width="2.4"/>
  <path d="M55,108 L105,108 L103,117 L57,117 Z" fill="url(#hkBronze)"/>
  <polygon points="80,104 88,112 80,120 72,112" fill="#0F172A" stroke="#FDE68A" stroke-width="1.2"/>
  <polygon points="80,107 84,112 80,117 76,112" fill="#38BDF8"/>

  <!-- Layered fluted shoulder pauldrons with cool/warm dual rim light -->
  <path d="M22,78 C24,61 44,56 60,64 L56,88 C42,92 26,88 22,78 Z" fill="url(#hkSteelLit)"/>
  <path d="M25,77 C28,64 44,60 58,66" fill="none" stroke="#67E8F9" stroke-width="1.7" opacity="0.85"/>
  <path d="M30,83 C40,86 50,84 56,81" fill="none" stroke="#0F172A" stroke-width="1.6"/>
  <path d="M138,78 C136,61 116,56 100,64 L104,88 C118,92 134,88 138,78 Z" fill="url(#hkSteelDark)"/>
  <path d="M135,77 C132,64 116,60 102,66" fill="none" stroke="#FDBA74" stroke-width="1.7" opacity="0.82"/>
  <path d="M104,81 C112,84 122,86 130,83" fill="none" stroke="#090D16" stroke-width="1.6"/>

  <!-- Pointed dark-fantasy sallet/visored greathelm & crimson plume -->
  <path d="M77,11 C92,8 106,14 116,25 C104,22 92,23 82,29 Z" fill="url(#hkCape)"/>
  <path d="M55,34 C58,18 72,14 80,14 C88,14 102,18 105,34 L107,65 L80,79 L53,65 Z" fill="url(#hkSteelLit)"/>
  <path d="M80,14 C88,14 102,18 105,34 L107,65 L80,79 Z" fill="url(#hkSteelDark)" opacity="0.65"/>
  <path d="M57,33 C60,20 71,16 80,16" fill="none" stroke="#67E8F9" stroke-width="1.5" opacity="0.8"/>
  <path d="M80,16 C89,16 100,20 103,33" fill="none" stroke="#FDE68A" stroke-width="1.3" opacity="0.72"/>
  <!-- Bronze helm crest & pointed visor -->
  <path d="M77,13 L83,13 L84,42 L80,46 L76,42 Z" fill="url(#hkBronze)"/>
  <path d="M56,47 L80,52 L104,47 L100,61 L80,67 L60,61 Z" fill="#070B12"/>
  <path d="M57,47 L80,52 L103,47" fill="none" stroke="#D4A34A" stroke-width="1.4"/>
  <!-- Fierce ice-cyan eye slits -->
  <polygon points="62,53 76,56 74,59 64,57" fill="#38BDF8"/>
  <polygon points="64,54.2 73,56.2 72,57.6 65,56" fill="#E0F2FE"/>
  <polygon points="98,53 84,56 86,59 96,57" fill="#38BDF8"/>
  <polygon points="96,54.2 87,56.2 88,57.6 95,56" fill="#E0F2FE"/>

  <!-- Forged kite shield held forward on left -->
  <path d="M16,74 L64,74 L62,113 L40,141 L18,113 Z" fill="url(#hkBronze)"/>
  <path d="M21,79 L59,79 L57,111 L40,134 L23,111 Z" fill="url(#hkSteelDark)"/>
  <polygon points="22,80 44,80 23,108" fill="#94A3B8" opacity="0.18"/>
  <path d="M40,84 L40,126 M26,101 L54,101" stroke="url(#hkBronze)" stroke-width="3.2"/>
  <polygon points="40,92 48,101 40,110 32,101" fill="#0284C7" stroke="#BAE6FD" stroke-width="1.2"/>
  <polygon points="40,96 44,101 40,106 36,101" fill="#FFFFFF" opacity="0.9"/>
  <path d="M17,75 L19,113 L40,140" fill="none" stroke="#67E8F9" stroke-width="1.2" opacity="0.72"/>`
);

// Standing Dark-Fantasy Enemy / Elite / Boss Illustrations (transparent background, NO circular frames, unified painterly style)
const ENEMY_SVGS = {
  // 1. Abyssal Venom Slime: translucent emerald-obsidian ooze, suspended rib-bones & glowing toxic core
  slime: wrapSvg(
    '0 0 160 160',
    `<defs>
      <radialGradient id="slOuter" cx="40%" cy="32%" r="70%">
        <stop offset="0%" stop-color="#6EE7B7" stop-opacity="0.92"/>
        <stop offset="36%" stop-color="#10B981" stop-opacity="0.92"/>
        <stop offset="72%" stop-color="#065F46" stop-opacity="0.95"/>
        <stop offset="100%" stop-color="#022C22" stop-opacity="0.98"/>
      </radialGradient>
      <radialGradient id="slCore" cx="50%" cy="48%" r="50%">
        <stop offset="0%" stop-color="#FEF08A"/>
        <stop offset="40%" stop-color="#4ADE80" stop-opacity="0.85"/>
        <stop offset="100%" stop-color="#059669" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <!-- Ground acid pool shadow -->
    <ellipse cx="80" cy="138" rx="62" ry="13" fill="#022C22" opacity="0.72"/>
    <ellipse cx="80" cy="137" rx="46" ry="7" fill="#10B981" opacity="0.24"/>
    <!-- Asymmetric creeping ooze silhouette with dripping pseudopods -->
    <path d="M18,128 C12,102 26,64 46,44 C58,31 74,24 88,28 C108,33 128,56 138,88 C144,108 144,126 134,134 C118,144 40,145 18,128 Z" fill="url(#slOuter)"/>
    <!-- Dark deep interior shadow & suspended bone fragments -->
    <path d="M36,126 C32,98 48,66 80,62 C112,66 126,96 122,126 C106,136 52,136 36,126 Z" fill="#022C22" opacity="0.58"/>
    <ellipse cx="80" cy="96" rx="34" ry="26" fill="url(#slCore)" opacity="0.72"/>
    <path d="M56,114 C64,108 72,110 76,116 M88,118 C96,112 104,112 108,118" fill="none" stroke="#CBD5E1" stroke-width="2.6" stroke-linecap="round" opacity="0.38"/>
    <!-- Translucent wet gel specular arcs & rim light -->
    <path d="M34,68 C44,44 64,31 86,31" fill="none" stroke="#A7F3D0" stroke-width="2.4" stroke-linecap="round" opacity="0.82"/>
    <path d="M114,48 C126,64 134,84 136,106" fill="none" stroke="#FDE047" stroke-width="1.3" stroke-linecap="round" opacity="0.5"/>
    <ellipse cx="56" cy="54" rx="14" ry="6" transform="rotate(-32 56 54)" fill="#ECFDF5" opacity="0.52"/>
    <circle cx="108" cy="112" r="6" fill="#6EE7B7" opacity="0.45"/>
    <circle cx="44" cy="108" r="4.5" fill="#A7F3D0" opacity="0.42"/>
    <!-- Sinister narrow glowing predator eyes inside the ooze -->
    <polygon points="52,82 72,90 56,93" fill="#022C22"/>
    <polygon points="108,82 88,90 104,93" fill="#022C22"/>
    <polygon points="55,84.5 69,89.5 58,91.5" fill="#FEF08A"/>
    <polygon points="105,84.5 91,89.5 102,91.5" fill="#FEF08A"/>
    <circle cx="62" cy="88" r="1.6" fill="#FFFFFF"/>
    <circle cx="98" cy="88" r="1.6" fill="#FFFFFF"/>`
  ),

  // 2. Shadow-Hooded Goblin Raider: hunched lean silhouette, tattered mantle, serrated notched blade, fierce amber slits
  goblin: wrapSvg(
    '0 0 160 160',
    `<defs>
      <linearGradient id="gbSkin" x1="0.15" y1="0" x2="0.85" y2="1">
        <stop offset="0%" stop-color="#84CC16"/>
        <stop offset="42%" stop-color="#3F6212"/>
        <stop offset="85%" stop-color="#1A2E05"/>
        <stop offset="100%" stop-color="#0B1402"/>
      </linearGradient>
      <linearGradient id="gbHood" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#572A12"/>
        <stop offset="55%" stop-color="#291207"/>
        <stop offset="100%" stop-color="#120703"/>
      </linearGradient>
      <linearGradient id="gbBlade" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#F1F5F9"/>
        <stop offset="55%" stop-color="#64748B"/>
        <stop offset="100%" stop-color="#1E293B"/>
      </linearGradient>
    </defs>
    <!-- Tattered shadow cloak & leather harness -->
    <path d="M40,94 L118,94 L132,148 L96,142 L80,150 L62,142 L28,148 Z" fill="url(#gbHood)"/>
    <path d="M52,98 L108,98 L112,136 L48,136 Z" fill="#1C0A04" opacity="0.72"/>
    <path d="M48,104 L110,126 M110,104 L48,126" stroke="#78350F" stroke-width="4" opacity="0.85"/>
    <!-- Serrated rusty raider dagger raised on right -->
    <path d="M116,96 L146,38 L142,64 L136,68 L138,78 L124,104 Z" fill="url(#gbBlade)"/>
    <path d="M146,38 L124,100" stroke="#F8FAFC" stroke-width="1.2" opacity="0.8"/>
    <rect x="112" y="96" width="16" height="6" rx="2" transform="rotate(24 120 99)" fill="#9E7B4F"/>
    <!-- Long scarred pointed goblin ears -->
    <path d="M6,46 L46,52 L44,74 L20,66 Z" fill="url(#gbSkin)"/>
    <path d="M10,48 L44,54" stroke="#BEF264" stroke-width="1.2" opacity="0.65"/>
    <path d="M154,46 L114,52 L116,74 L140,66 Z" fill="url(#gbSkin)"/>
    <path d="M150,48 L116,54" stroke="#F97316" stroke-width="1.2" opacity="0.6"/>
    <!-- Lean angular head under deep hood -->
    <path d="M40,54 Q80,16 120,54 L112,102 L80,118 L48,102 Z" fill="url(#gbSkin)"/>
    <path d="M80,22 Q108,34 120,54 L112,102 L80,118 Z" fill="#0B1402" opacity="0.45"/>
    <!-- Deep pointed leather hood casting brow shadow -->
    <path d="M32,58 C42,26 64,14 80,14 C96,14 118,26 128,58 C108,42 94,40 80,44 C66,40 52,42 32,58 Z" fill="url(#gbHood)"/>
    <path d="M35,54 C46,28 65,17 80,17" fill="none" stroke="#67E8F9" stroke-width="1.2" opacity="0.5"/>
    <path d="M80,17 C95,17 114,28 125,54" fill="none" stroke="#F97316" stroke-width="1.3" opacity="0.68"/>
    <!-- Shadowed brow & razor amber eyes -->
    <path d="M46,62 L76,72 L114,62 L106,80 L80,82 L54,80 Z" fill="#0B1402" opacity="0.78"/>
    <polygon points="50,67 73,74 56,77" fill="#F59E0B"/>
    <polygon points="54,69 70,74 58,75.5" fill="#FEF08A"/>
    <polygon points="110,67 87,74 104,77" fill="#F59E0B"/>
    <polygon points="106,69 90,74 102,75.5" fill="#FEF08A"/>
    <!-- Hooked nose & jagged fangs -->
    <polygon points="80,72 75,88 85,88" fill="#1A2E05"/>
    <path d="M58,95 Q80,104 102,95 L96,104 Q80,110 64,104 Z" fill="#120703"/>
    <polygon points="62,97 66,104 70,98" fill="#FEF9C3"/>
    <polygon points="98,97 94,104 90,98" fill="#FEF9C3"/>
    <polygon points="75,100 80,106 85,100" fill="#E2E8F0"/>`
  ),

  // 3. Iron-Clad Dire Boar Beast: hulking ember-scarred beast, iron brow-plate, wicked ivory tusks, crimson eyes
  beast: wrapSvg(
    '0 0 160 160',
    `<defs>
      <radialGradient id="bsFur" cx="40%" cy="30%" r="70%">
        <stop offset="0%" stop-color="#C2410C"/>
        <stop offset="48%" stop-color="#5C1D0A"/>
        <stop offset="86%" stop-color="#240A04"/>
        <stop offset="100%" stop-color="#0D0302"/>
      </radialGradient>
      <linearGradient id="bsPlate" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#94A3B8"/>
        <stop offset="48%" stop-color="#334155"/>
        <stop offset="100%" stop-color="#0F172A"/>
      </linearGradient>
      <linearGradient id="bsTusk" x1="0" y1="1" x2="0.5" y2="0">
        <stop offset="0%" stop-color="#78716C"/>
        <stop offset="55%" stop-color="#E7E5E4"/>
        <stop offset="100%" stop-color="#FFFBEB"/>
      </linearGradient>
    </defs>
    <!-- Massive hunched mane & muscular shoulders -->
    <path d="M18,148 L26,92 C36,64 56,42 80,38 C104,42 124,64 134,92 L142,148 Z" fill="url(#bsFur)"/>
    <path d="M80,38 C104,42 124,64 134,92 L142,148 L80,148 Z" fill="#0D0302" opacity="0.45"/>
    <!-- Bristled spine ridge -->
    <polygon points="62,42 70,22 76,38 82,18 90,38 98,24 102,44" fill="#290D04"/>
    <path d="M70,22 L76,38 M82,18 L90,38" stroke="#F97316" stroke-width="1.2" opacity="0.7"/>
    <!-- Forged iron brow-armor bolted to skull -->
    <path d="M36,56 Q80,32 124,56 L112,76 Q80,64 48,76 Z" fill="url(#bsPlate)"/>
    <path d="M40,56 Q80,36 120,56" fill="none" stroke="#FDE68A" stroke-width="1.5" opacity="0.72"/>
    <polygon points="80,42 86,58 80,66 74,58" fill="#B45309"/>
    <!-- Heavy snout & flared nostrils -->
    <path d="M56,94 C56,82 104,82 104,94 L100,114 C90,120 70,120 60,114 Z" fill="#6B2108"/>
    <ellipse cx="71" cy="102" rx="4.5" ry="6" fill="#0D0302"/>
    <ellipse cx="89" cy="102" rx="4.5" ry="6" fill="#0D0302"/>
    <!-- Sweeping battle-scarred tusks -->
    <path d="M56,112 C34,104 20,84 22,56 C34,76 46,90 62,100 Z" fill="url(#bsTusk)"/>
    <path d="M104,112 C126,104 140,84 138,56 C126,76 114,90 98,100 Z" fill="url(#bsTusk)"/>
    <path d="M23,58 C34,76 44,88 58,98" fill="none" stroke="#FFFFFF" stroke-width="1.2" opacity="0.75"/>
    <!-- Blazing crimson eyes under iron brow -->
    <polygon points="48,74 68,78 54,84" fill="#0D0302"/>
    <polygon points="112,74 92,78 106,84" fill="#0D0302"/>
    <polygon points="51,76 65,78.5 55,82" fill="#EF4444"/>
    <polygon points="109,76 95,78.5 105,82" fill="#EF4444"/>
    <circle cx="58" cy="78.5" r="1.8" fill="#FEF08A"/>
    <circle cx="102" cy="78.5" r="1.8" fill="#FEF08A"/>`
  ),

  // 4. Necrotic Skeleton Warrior: shadowed hooded shroud, sculpted ivory cranium, crimson soul-fire, rusted broadblade
  skeleton: wrapSvg(
    '0 0 160 160',
    `<defs>
      <radialGradient id="skBone" cx="42%" cy="30%" r="68%">
        <stop offset="0%" stop-color="#F8FAFC"/>
        <stop offset="48%" stop-color="#CBD5E1"/>
        <stop offset="84%" stop-color="#64748B"/>
        <stop offset="100%" stop-color="#1E293B"/>
      </radialGradient>
      <linearGradient id="skCloak" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#334155"/>
        <stop offset="55%" stop-color="#111827"/>
        <stop offset="100%" stop-color="#05080F"/>
      </linearGradient>
    </defs>
    <!-- Tattered grave-shroud & ribcage mantle -->
    <path d="M22,148 L36,56 C52,20 108,20 124,56 L138,148 C116,152 100,144 80,152 C60,144 44,152 22,148 Z" fill="url(#skCloak)"/>
    <path d="M38,56 C52,22 76,20 80,20" fill="none" stroke="#67E8F9" stroke-width="1.3" opacity="0.55"/>
    <!-- Notched ancient tomb-blade -->
    <path d="M132,20 L144,38 L138,118 L126,118 L124,38 Z" fill="#64748B"/>
    <polygon points="132,20 134,116 126,118 124,38" fill="#CBD5E1" opacity="0.55"/>
    <rect x="118" y="114" width="26" height="6" rx="2" fill="#5B4A34"/>
    <!-- Exposed ribcage in cloak opening -->
    <path d="M56,120 Q80,114 104,120 M58,131 Q80,126 102,131 M62,141 Q80,137 98,141" fill="none" stroke="#94A3B8" stroke-width="3.2" stroke-linecap="round" opacity="0.65"/>
    <line x1="80" y1="112" x2="80" y2="146" stroke="#CBD5E1" stroke-width="3.5" opacity="0.72"/>
    <!-- Sculpted anatomical cranium & cheekbones -->
    <path d="M46,64 C46,32 114,32 114,64 C114,82 104,90 100,98 L98,118 L80,123 L62,118 L60,98 C56,90 46,82 46,64 Z" fill="url(#skBone)"/>
    <path d="M80,36 C104,36 114,50 114,64 C114,82 104,90 100,98 L98,118 L80,123 Z" fill="#0F172A" opacity="0.35"/>
    <!-- Brow crack & weathered bone detail -->
    <path d="M74,40 L79,52 L75,58" fill="none" stroke="#334155" stroke-width="1.3"/>
    <!-- Deep orbital sockets + blazing crimson necromantic soul embers -->
    <polygon points="53,66 74,71 71,84 56,82" fill="#05080F"/>
    <polygon points="107,66 86,71 89,84 104,82" fill="#05080F"/>
    <ellipse cx="64" cy="75" rx="6" ry="3.5" fill="#EF4444" opacity="0.45"/>
    <ellipse cx="96" cy="75" rx="6" ry="3.5" fill="#EF4444" opacity="0.45"/>
    <circle cx="64" cy="75" r="3" fill="#FCA5A5"/>
    <circle cx="96" cy="75" r="3" fill="#FCA5A5"/>
    <circle cx="64" cy="75" r="1.4" fill="#FFFFFF"/>
    <circle cx="96" cy="75" r="1.4" fill="#FFFFFF"/>
    <!-- Nasal cavity & clenched teeth -->
    <polygon points="80,83 75,95 85,95" fill="#05080F"/>
    <path d="M64,104 L96,104 L94,116 L66,116 Z" fill="#0F172A" opacity="0.8"/>
    <path d="M68,104 L68,116 M74,104 L74,116 M80,104 L80,116 M86,104 L86,116 M92,104 L92,116" stroke="#E2E8F0" stroke-width="2.2"/>`
  ),

  // 5. Ironclad Dread Knight (Wave 5 Elite): massive spiked midnight-cobalt plate, gilded filigree, frost-fire visor
  elite: wrapSvg(
    '0 0 160 160',
    `<defs>
      <linearGradient id="elArmor" x1="0.1" y1="0" x2="0.9" y2="1">
        <stop offset="0%" stop-color="#60A5FA"/>
        <stop offset="32%" stop-color="#1E3A8A"/>
        <stop offset="72%" stop-color="#0F172A"/>
        <stop offset="100%" stop-color="#050814"/>
      </linearGradient>
      <linearGradient id="elBronze" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#FEF3C7"/>
        <stop offset="45%" stop-color="#C59B49"/>
        <stop offset="100%" stop-color="#4A3219"/>
      </linearGradient>
      <linearGradient id="elHorn" x1="0" y1="1" x2="0.8" y2="0">
        <stop offset="0%" stop-color="#1E293B"/>
        <stop offset="65%" stop-color="#94A3B8"/>
        <stop offset="100%" stop-color="#F8FAFC"/>
      </linearGradient>
    </defs>
    <!-- Heavy fortress cuirass -->
    <path d="M36,88 L124,88 L116,152 L80,156 L44,152 Z" fill="url(#elArmor)"/>
    <path d="M80,88 L124,88 L116,152 L80,156 Z" fill="#050814" opacity="0.52"/>
    <path d="M80,94 L80,150" stroke="url(#elBronze)" stroke-width="2.6"/>
    <!-- Massive spiked horned pauldrons -->
    <path d="M10,124 C16,86 38,76 62,86 L58,132 Z" fill="url(#elArmor)"/>
    <path d="M150,124 C144,86 122,76 98,86 L102,132 Z" fill="url(#elArmor)"/>
    <path d="M14,120 C20,88 38,80 58,88" fill="none" stroke="#67E8F9" stroke-width="1.8" opacity="0.85"/>
    <path d="M146,120 C140,88 122,80 102,88" fill="none" stroke="#FDE68A" stroke-width="1.5" opacity="0.72"/>
    <!-- Sweeping serrated dread-horns -->
    <path d="M48,54 C24,42 14,22 22,8 C32,24 44,34 60,42 Z" fill="url(#elHorn)"/>
    <path d="M112,54 C136,42 146,22 138,8 C128,24 116,34 100,42 Z" fill="url(#elHorn)"/>
    <path d="M22,9 C30,22 42,32 56,40" fill="none" stroke="#E0F2FE" stroke-width="1.2" opacity="0.78"/>
    <!-- Angular dread-knight greathelm & gilded crown ridge -->
    <path d="M48,42 L80,22 L112,42 L114,96 L80,118 L46,96 Z" fill="url(#elArmor)"/>
    <path d="M80,22 L112,42 L114,96 L80,118 Z" fill="#050814" opacity="0.48"/>
    <path d="M50,43 L80,25 L110,43" fill="none" stroke="url(#elBronze)" stroke-width="2.4"/>
    <polygon points="80,26 85,54 80,62 75,54" fill="url(#elBronze)"/>
    <!-- Deep recessed frost-fire visor -->
    <path d="M54,66 L80,72 L106,66 L100,84 L80,90 L60,84 Z" fill="#04070F"/>
    <polygon points="59,70 76,75 74,79 62,76" fill="#38BDF8"/>
    <polygon points="61,71.5 73,75.5 72,77 63,74.5" fill="#FFFFFF"/>
    <polygon points="101,70 84,75 86,79 98,76" fill="#38BDF8"/>
    <polygon points="99,71.5 87,75.5 88,77 97,74.5" fill="#FFFFFF"/>`
  ),

  // 6. Shadow Twinblade Assassin: abyssal violet hood, twin curved spectral daggers, glowing amethyst eye slits
  assassin: wrapSvg(
    '0 0 160 160',
    `<defs>
      <linearGradient id="asHood" x1="0.1" y1="0" x2="0.9" y2="1">
        <stop offset="0%" stop-color="#7E22CE"/>
        <stop offset="45%" stop-color="#3B0764"/>
        <stop offset="88%" stop-color="#140424"/>
        <stop offset="100%" stop-color="#07020D"/>
      </linearGradient>
      <linearGradient id="asSteel" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#F8FAFC"/>
        <stop offset="50%" stop-color="#94A3B8"/>
        <stop offset="100%" stop-color="#1E293B"/>
      </linearGradient>
    </defs>
    <!-- Twin crossed curved shadow blades -->
    <path d="M16,136 C48,96 92,58 144,20 C112,62 72,102 26,142 Z" fill="url(#asSteel)"/>
    <path d="M144,136 C112,96 68,58 16,20 C48,62 88,102 134,142 Z" fill="url(#asSteel)"/>
    <path d="M22,134 C54,96 94,58 142,22" fill="none" stroke="#E879F9" stroke-width="1.3" opacity="0.72"/>
    <path d="M138,134 C106,96 66,58 18,22" fill="none" stroke="#67E8F9" stroke-width="1.2" opacity="0.65"/>
    <!-- Sharp assassin cowl & flowing cloak -->
    <path d="M80,14 L126,74 L120,148 L80,142 L40,148 L34,74 Z" fill="url(#asHood)"/>
    <path d="M80,14 L126,74 L120,148 L80,142 Z" fill="#07020D" opacity="0.5"/>
    <path d="M80,16 L36,74" fill="none" stroke="#C084FC" stroke-width="1.5" opacity="0.75"/>
    <path d="M80,16 L124,74" fill="none" stroke="#F472B6" stroke-width="1.2" opacity="0.55"/>
    <!-- Abyssal face void & twin glowing amethyst slits -->
    <path d="M54,64 C56,46 104,46 106,64 L102,104 L80,114 L58,104 Z" fill="#05020A"/>
    <polygon points="58,72 75,78 62,81" fill="#E879F9"/>
    <polygon points="60,73.5 72,77.5 63,79.5" fill="#FFFFFF"/>
    <polygon points="102,72 85,78 98,81" fill="#E879F9"/>
    <polygon points="100,73.5 88,77.5 97,79.5" fill="#FFFFFF"/>
    <!-- Wrapped shadow mask & bronze clasp -->
    <path d="M50,94 Q80,86 110,94 L106,122 Q80,130 54,122 Z" fill="#2E1065"/>
    <path d="M52,98 Q80,92 108,98" fill="none" stroke="#A855F7" stroke-width="1.3" opacity="0.65"/>
    <polygon points="80,114 86,121 80,128 74,121" fill="#C59B49"/>`
  ),

  // 7. Crimson War-Ogre / Berserker Brute: scarred molten-crimson hide, obsidian war-horns, jaw fangs, iron shoulder guard
  ogre: wrapSvg(
    '0 0 160 160',
    `<defs>
      <radialGradient id="ogSkin" cx="40%" cy="30%" r="70%">
        <stop offset="0%" stop-color="#DC2626"/>
        <stop offset="46%" stop-color="#7F1D1D"/>
        <stop offset="84%" stop-color="#350808"/>
        <stop offset="100%" stop-color="#140303"/>
      </radialGradient>
      <linearGradient id="ogHorn" x1="0" y1="1" x2="0.8" y2="0">
        <stop offset="0%" stop-color="#1C1917"/>
        <stop offset="58%" stop-color="#78716C"/>
        <stop offset="100%" stop-color="#FEF3C7"/>
      </linearGradient>
    </defs>
    <!-- Hulking scarred shoulders & iron pauldron strap -->
    <path d="M16,150 L28,88 C46,76 114,76 132,88 L144,150 Z" fill="#450A0A"/>
    <path d="M80,80 L132,88 L144,150 L80,150 Z" fill="#140303" opacity="0.52"/>
    <path d="M26,96 L130,136 L124,148 L22,108 Z" fill="#1E293B"/>
    <path d="M30,98 L128,136" stroke="#C59B49" stroke-width="1.8" opacity="0.72"/>
    <!-- Curved jagged war-horns -->
    <path d="M40,58 C18,44 12,24 24,10 C34,26 44,36 58,44 Z" fill="url(#ogHorn)"/>
    <path d="M120,58 C142,44 148,24 136,10 C126,26 116,36 102,44 Z" fill="url(#ogHorn)"/>
    <path d="M25,12 C34,26 44,34 55,42" fill="none" stroke="#FDE68A" stroke-width="1.3" opacity="0.75"/>
    <!-- Heavy angular brute cranium -->
    <path d="M36,60 C44,32 64,24 80,24 C96,24 116,32 124,60 L120,118 L80,138 L40,118 Z" fill="url(#ogSkin)"/>
    <path d="M80,24 C96,24 116,32 124,60 L120,118 L80,138 Z" fill="#140303" opacity="0.44"/>
    <path d="M42,56 C48,34 65,26 80,26" fill="none" stroke="#F97316" stroke-width="1.5" opacity="0.72"/>
    <!-- Deep furrowed brow ridge & molten gold eyes -->
    <path d="M44,64 L80,76 L116,64 L110,82 L80,86 L50,82 Z" fill="#140303" opacity="0.82"/>
    <polygon points="50,74 72,79 56,84" fill="#F97316"/>
    <polygon points="54,76 69,79.5 58,82" fill="#FEF08A"/>
    <polygon points="110,74 88,79 104,84" fill="#F97316"/>
    <polygon points="106,76 91,79.5 102,82" fill="#FEF08A"/>
    <!-- Underbite jaw & heavy curved tusks -->
    <path d="M52,108 Q80,118 108,108 L104,122 Q80,130 56,122 Z" fill="#140303"/>
    <path d="M52,118 L60,92 L69,118 Z" fill="url(#ogHorn)"/>
    <path d="M108,118 L100,92 L91,118 Z" fill="url(#ogHorn)"/>
    <polygon points="73,115 77,104 80,116 83,104 87,115" fill="#E7E5E4"/>`
  ),

  // Abyssal Crimson Dragon Lord Boss (猩红魔龙 - 320x190 3/4 Predatory Dark-Fantasy Ancient Dragon)
  boss: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 190" width="320" height="190">
    <defs>
      <!-- Atmospheric deep furnace haze -->
      <radialGradient id="drBackAura" cx="52%" cy="54%" r="52%">
        <stop offset="0%" stop-color="#991B1B" stop-opacity="0.34"/>
        <stop offset="52%" stop-color="#450A0A" stop-opacity="0.16"/>
        <stop offset="100%" stop-color="#0B0306" stop-opacity="0"/>
      </radialGradient>
      <!-- Wing membranes: semi-translucent charred obsidian to dark arterial crimson -->
      <linearGradient id="drWingMemL" x1="0.1" y1="0.1" x2="0.9" y2="0.95">
        <stop offset="0%" stop-color="#7F1D1D" stop-opacity="0.95"/>
        <stop offset="32%" stop-color="#4A0A12" stop-opacity="0.94"/>
        <stop offset="68%" stop-color="#1E060B" stop-opacity="0.96"/>
        <stop offset="100%" stop-color="#0B0306" stop-opacity="0.98"/>
      </linearGradient>
      <linearGradient id="drWingMemR" x1="0.95" y1="0.08" x2="0.15" y2="0.92">
        <stop offset="0%" stop-color="#6B141A" stop-opacity="0.92"/>
        <stop offset="38%" stop-color="#35070E" stop-opacity="0.94"/>
        <stop offset="76%" stop-color="#160408" stop-opacity="0.96"/>
        <stop offset="100%" stop-color="#090205" stop-opacity="0.98"/>
      </linearGradient>
      <!-- Wing membrane translucent backlit inner glow -->
      <radialGradient id="drWingGlowL" cx="34%" cy="46%" r="54%">
        <stop offset="0%" stop-color="#B91C1C" stop-opacity="0.45"/>
        <stop offset="55%" stop-color="#7F1D1D" stop-opacity="0.18"/>
        <stop offset="100%" stop-color="#1E060B" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="drWingGlowR" cx="68%" cy="42%" r="52%">
        <stop offset="0%" stop-color="#991B1B" stop-opacity="0.38"/>
        <stop offset="58%" stop-color="#4A0A12" stop-opacity="0.14"/>
        <stop offset="100%" stop-color="#0B0306" stop-opacity="0"/>
      </radialGradient>
      <!-- Armored obsidian-crimson dragon hide & scales -->
      <linearGradient id="drScaleLit" x1="0.15" y1="0" x2="0.85" y2="1">
        <stop offset="0%" stop-color="#7F1D1D"/>
        <stop offset="34%" stop-color="#4A0A12"/>
        <stop offset="72%" stop-color="#1E060B"/>
        <stop offset="100%" stop-color="#0B0306"/>
      </linearGradient>
      <linearGradient id="drScaleDark" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#3A080E"/>
        <stop offset="50%" stop-color="#180408"/>
        <stop offset="100%" stop-color="#080204"/>
      </linearGradient>
      <linearGradient id="drSkullPlate" x1="0" y1="0" x2="0.9" y2="1">
        <stop offset="0%" stop-color="#8C1D24"/>
        <stop offset="36%" stop-color="#4A0A12"/>
        <stop offset="74%" stop-color="#1E060B"/>
        <stop offset="100%" stop-color="#0B0306"/>
      </linearGradient>
      <!-- Wing bone & dark obsidian chitin -->
      <linearGradient id="drWingBone" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#5A141A"/>
        <stop offset="45%" stop-color="#26070C"/>
        <stop offset="100%" stop-color="#0B0306"/>
      </linearGradient>
      <!-- Ancient serrated obsidian-ash great horns -->
      <linearGradient id="drHorn" x1="0.1" y1="0.9" x2="0.95" y2="0.05">
        <stop offset="0%" stop-color="#1B161C"/>
        <stop offset="38%" stop-color="#3F3944"/>
        <stop offset="72%" stop-color="#787182"/>
        <stop offset="92%" stop-color="#CBD5E1"/>
        <stop offset="100%" stop-color="#FDE68A"/>
      </linearGradient>
      <linearGradient id="drHornFar" x1="0.1" y1="0.9" x2="0.9" y2="0.1">
        <stop offset="0%" stop-color="#120E14"/>
        <stop offset="50%" stop-color="#2D2833"/>
        <stop offset="88%" stop-color="#64748B"/>
        <stop offset="100%" stop-color="#94A3B8"/>
      </linearGradient>
      <!-- Ventral throat/chest furnace glow -->
      <linearGradient id="drVentral" x1="0" y1="0" x2="1" y2="0.8">
        <stop offset="0%" stop-color="#9A3412"/>
        <stop offset="42%" stop-color="#4A0A12"/>
        <stop offset="100%" stop-color="#140407"/>
      </linearGradient>
      <!-- Molten chest magma core & throat fire -->
      <radialGradient id="drMoltenCore" cx="50%" cy="50%" r="54%">
        <stop offset="0%" stop-color="#FFFBEB"/>
        <stop offset="26%" stop-color="#FDE047"/>
        <stop offset="56%" stop-color="#F97316"/>
        <stop offset="84%" stop-color="#B91C1C"/>
        <stop offset="100%" stop-color="#4A0A12" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="drMawFire" cx="62%" cy="50%" r="60%">
        <stop offset="0%" stop-color="#FFFBEB"/>
        <stop offset="26%" stop-color="#FDE047"/>
        <stop offset="58%" stop-color="#F97316"/>
        <stop offset="85%" stop-color="#991B1B"/>
        <stop offset="100%" stop-color="#1E060B"/>
      </radialGradient>
      <linearGradient id="drFlameBreath" x1="1" y1="0.3" x2="0" y2="0.8">
        <stop offset="0%" stop-color="#FEF08A" stop-opacity="0.92"/>
        <stop offset="35%" stop-color="#F97316" stop-opacity="0.72"/>
        <stop offset="75%" stop-color="#B91C1C" stop-opacity="0.34"/>
        <stop offset="100%" stop-color="#4A0A12" stop-opacity="0"/>
      </linearGradient>
      <linearGradient id="drRimFire" x1="0" y1="0" x2="1" y2="0.6">
        <stop offset="0%" stop-color="#FDE68A"/>
        <stop offset="50%" stop-color="#F97316"/>
        <stop offset="100%" stop-color="#DC2626" stop-opacity="0.25"/>
      </linearGradient>
      <linearGradient id="drTalon" x1="0" y1="0" x2="0.4" y2="1">
        <stop offset="0%" stop-color="#272026"/>
        <stop offset="58%" stop-color="#78716C"/>
        <stop offset="100%" stop-color="#E7E5E4"/>
      </linearGradient>
    </defs>

    <!-- Atmospheric furnace haze -->
    <ellipse cx="164" cy="108" rx="134" ry="74" fill="url(#drBackAura)"/>

    <!-- ================================================================ -->
    <!-- 1. REAR / RIGHT MASSIVE TORN BAT WING (sweeping high upper-right) -->
    <!-- ================================================================ -->
    <g>
      <!-- Outer membrane with deep jagged bat-wing scallops & battle tear -->
      <path d="M188,100 L220,52 L252,18 L316,6 C306,32 304,52 309,70 C294,64 286,74 284,92 L275,78 L268,102 C256,96 248,104 244,120 C230,110 218,116 208,128 C198,116 190,110 182,112 Z" fill="url(#drWingMemR)"/>
      <!-- Translucent crimson backlight through stretched membrane -->
      <path d="M196,98 L250,24 L308,12 C300,36 298,52 302,65 C288,62 282,70 280,84 L273,74 L265,94 C252,90 246,98 241,111 C229,105 218,109 209,119 Z" fill="url(#drWingGlowR)"/>
      <!-- Curved tapering wing phalanges -->
      <path d="M252,22 Q284,30 304,44 M252,22 Q278,50 288,80 M252,22 Q268,62 266,98 M252,22 Q252,68 238,114" fill="none" stroke="#090205" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M252,22 Q284,30 304,44 M252,22 Q278,50 288,80 M252,22 Q268,62 266,98 M252,22 Q252,68 238,114" fill="none" stroke="#6B141A" stroke-width="0.95" stroke-linecap="round"/>
      <path d="M268,46 Q280,54 286,66 M258,66 Q268,76 271,89" fill="none" stroke="#991B1B" stroke-width="0.8" opacity="0.42"/>
      <!-- Angular muscular wing arm & elbow bone spur -->
      <path d="M184,104 L218,48 L250,15 L317,5 L254,24 L224,60 L194,112 Z" fill="url(#drWingBone)"/>
      <path d="M249,18 L244,3 L257,13 Z" fill="url(#drHornFar)"/>
      <path d="M218,48 L250,15 L316,6" fill="none" stroke="url(#drRimFire)" stroke-width="1.6" stroke-linecap="round" opacity="0.84"/>
    </g>

    <!-- ================================================================ -->
    <!-- 2. BARBED SWEEPING DRAGON TAIL (coiling right flank -> spear tip) -->
    <!-- ================================================================ -->
    <g>
      <path d="M214,152 C250,162 288,150 302,120 C306,111 299,105 292,110 C293,124 278,140 252,143 C236,145 222,142 210,138 Z" fill="url(#drScaleDark)"/>
      <path d="M218,144 C250,150 284,138 296,116" fill="none" stroke="#7F1D1D" stroke-width="2.2" stroke-linecap="round" opacity="0.72"/>
      <polygon points="246,146 256,135 258,146" fill="#26070C"/>
      <polygon points="266,142 277,130 276,141" fill="#3A080E"/>
      <polygon points="283,132 293,120 290,131" fill="#4A0A12"/>
      <path d="M293,112 L314,94 L303,120 L291,119 Z" fill="url(#drHornFar)"/>
      <path d="M295,111 L313,95" fill="none" stroke="#F97316" stroke-width="1.2" opacity="0.75"/>
    </g>

    <!-- ================================================================ -->
    <!-- 3. FOREGROUND / LEFT MASSIVE TORN BAT WING (sweeping wide left)   -->
    <!-- ================================================================ -->
    <g>
      <!-- Sweeping battle-torn left wing membrane with deep bat scallops -->
      <path d="M164,100 L124,50 L74,18 L4,32 C12,54 11,74 8,96 C25,88 36,98 42,118 L51,104 L61,130 C77,118 92,124 100,144 C114,128 128,126 142,136 C148,120 156,112 168,110 Z" fill="url(#drWingMemL)"/>
      <path d="M156,100 L76,24 L11,37 C17,56 17,74 15,90 C29,85 39,94 45,110 L53,99 L63,122 C77,112 89,117 98,134 C111,120 124,119 136,127 Z" fill="url(#drWingGlowL)"/>
      <!-- Shadow creases between phalanges -->
      <path d="M74,21 L22,68 L13,92 C28,87 37,96 42,114 Z" fill="#0B0306" opacity="0.34"/>
      <path d="M74,21 L61,126 C76,116 89,122 98,140 L74,21 Z" fill="#0B0306" opacity="0.28"/>
      <!-- Curved tapering bone phalanges -->
      <path d="M74,21 Q40,42 10,68 M74,21 Q52,62 36,104 M74,21 Q66,72 62,126 M74,21 Q86,78 99,138 M74,21 Q106,74 136,124" fill="none" stroke="#0B0306" stroke-width="3.2" stroke-linecap="round"/>
      <path d="M74,21 Q40,42 10,68 M74,21 Q52,62 36,104 M74,21 Q66,72 62,126 M74,21 Q86,78 99,138" fill="none" stroke="#6B141A" stroke-width="1.2" stroke-linecap="round"/>
      <!-- Fine membrane veins & glowing ember cracks -->
      <path d="M44,52 Q52,68 48,84 M66,64 Q76,80 74,98 M96,74 Q108,88 112,108" fill="none" stroke="#991B1B" stroke-width="0.9" opacity="0.46"/>
      <path d="M10,94 C25,88 36,98 42,116 M62,128 C77,118 92,124 100,142" fill="none" stroke="#F97316" stroke-width="0.95" opacity="0.48"/>
      <!-- Thick armored wing forearm & jagged elbow knuckle claw -->
      <path d="M168,100 L126,45 L73,15 L3,30 L71,27 L118,58 L156,112 Z" fill="url(#drWingBone)"/>
      <path d="M74,18 L66,2 L84,13 Z" fill="url(#drHorn)"/>
      <path d="M126,45 L73,15 L5,30" fill="none" stroke="url(#drRimFire)" stroke-width="2" stroke-linecap="round" opacity="0.92"/>
      <path d="M67,3 L74,16" fill="none" stroke="#FDE68A" stroke-width="1.2" opacity="0.82"/>
    </g>

    <!-- ================================================================ -->
    <!-- 4. LEAN VAULTED ARMORED TORSO, RIBCAGE & BRANCHING MAGMA FISSURES -->
    <!-- ================================================================ -->
    <g>
      <!-- Shadowed rear haunch & muscular hip tapering into tail -->
      <path d="M190,104 C218,106 238,124 236,152 C232,164 218,170 198,166 L176,154 Z" fill="url(#drScaleDark)"/>
      <!-- Lean, vaulted predatory chest keel & angular armored ribcage (NO round belly!) -->
      <path d="M138,116 L154,96 L192,94 L224,114 L220,148 L194,166 L158,164 L136,144 Z" fill="url(#drScaleLit)"/>
      <!-- Sculpted angular pectoral & ribcage shadow facets -->
      <path d="M142,142 L162,158 L194,160 L218,144 L222,152 L196,170 L156,168 L136,146 Z" fill="#0B0306" opacity="0.84"/>
      <path d="M178,124 L218,132 L212,148 L174,144 Z" fill="#140407" opacity="0.72"/>
      <!-- Overlapping obsidian shoulder pauldrons & jagged dorsal armor plates -->
      <path d="M164,92 L194,88 L224,106 L206,114 L172,106 Z" fill="#26050B"/>
      <path d="M170,93 L194,90 L220,104" fill="none" stroke="#F97316" stroke-width="1.35" opacity="0.78"/>
      <path d="M176,106 L208,106 L232,122 L212,128 L182,118 Z" fill="#1A0409"/>
      <path d="M182,108 L208,108 L228,120" fill="none" stroke="#991B1B" stroke-width="1.1" opacity="0.72"/>
      <!-- Armored chest keel plates -->
      <path d="M140,122 L164,114 L182,124 L170,142 L144,138 Z" fill="#2A060C"/>
      <path d="M144,138 L172,142 L188,154 L162,162 L142,148 Z" fill="#180408"/>

      <!-- Deathwing-style organic branching molten magma fissures across chest plates -->
      <ellipse cx="166" cy="136" rx="26" ry="18" fill="url(#drMoltenCore)" opacity="0.46"/>
      <!-- Primary jagged lava cracks (outer ember orange -> inner white-gold) -->
      <path d="M150,126 L163,134 L175,122 M163,134 L168,146 L158,156 M163,134 L184,139 L194,148 M168,146 L180,152" fill="none" stroke="#EA580C" stroke-width="5.2" stroke-linecap="round" stroke-linejoin="round" opacity="0.88"/>
      <path d="M150,126 L163,134 L175,122 M163,134 L168,146 L158,156 M163,134 L184,139 L194,148 M168,146 L180,152" fill="none" stroke="#FDE047" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M156,130 L163,134 L171,127 M163,134 L167,144 M163,134 L177,138" fill="none" stroke="#FFFBEB" stroke-width="1.2" stroke-linecap="round"/>

      <!-- Articulated Muscular Foreground Foreleg (shoulder -> elbow spur -> armored forearm -> gripping talons) -->
      <path d="M150,126 L132,140 L122,158 L114,172 L128,174 L138,158 L152,146 L160,136 Z" fill="url(#drScaleLit)"/>
      <!-- Forearm dark shadow & elbow bone spur -->
      <path d="M138,158 L128,174 L122,172 L131,155 L146,142 L152,146 Z" fill="#0B0306" opacity="0.72"/>
      <polygon points="131,140 120,134 128,148" fill="#2A060C"/>
      <path d="M148,128 L132,140 L122,158" fill="none" stroke="#F97316" stroke-width="1.2" opacity="0.72"/>
      <!-- Long curved obsidian-ivory predatory talons gripping the ground -->
      <path d="M115,170 L98,183 L120,175 Z" fill="url(#drTalon)"/>
      <path d="M121,172 L109,187 L127,176 Z" fill="url(#drTalon)"/>
      <path d="M128,172 L123,186 L134,175 Z" fill="url(#drTalon)"/>
      <!-- Rear shadowed hindleg & talons -->
      <path d="M208,152 L222,162 L228,176 L216,176 L212,164 L200,158 Z" fill="#140407"/>
      <path d="M226,174 L239,183 L222,178 Z" fill="url(#drTalon)"/>
      <path d="M219,175 L229,185 L215,178 Z" fill="url(#drTalon)"/>
    </g>

    <!-- ================================================================ -->
    <!-- 5. SINUOUS S-CURVED ARMORED DRAGON NECK & DORSAL SPINES          -->
    <!-- ================================================================ -->
    <g>
      <!-- Thick muscular S-curved neck rising from right-center torso -> sweeping forward-left -->
      <path d="M188,112 C206,92 204,66 182,54 C162,44 138,50 118,60 L114,80 C134,74 154,72 166,82 C176,90 170,108 156,120 Z" fill="url(#drScaleLit)"/>
      <path d="M116,78 C138,70 158,70 170,82 C178,92 172,108 158,120 L148,114 C162,104 166,92 158,84 C148,76 132,78 116,82 Z" fill="#0B0306" opacity="0.68"/>
      <!-- Segmented ventral throat armor plates -->
      <path d="M118,77 Q136,73 152,77 L148,84 Q134,80 118,82 Z" fill="url(#drVentral)"/>
      <path d="M148,80 Q162,84 168,94 L160,99 Q154,90 144,86 Z" fill="url(#drVentral)"/>
      <path d="M158,95 Q166,104 162,115 L153,114 Q156,106 152,98 Z" fill="url(#drVentral)"/>
      <!-- Overlapping armored dorsal neck scutes -->
      <path d="M132,54 C146,50 160,50 172,56 C160,62 146,62 134,62 Z" fill="#2B060C"/>
      <path d="M156,52 C174,52 188,60 196,72 C184,74 172,70 160,62 Z" fill="#26050B"/>
      <path d="M174,68 C192,74 200,88 196,104 C186,102 178,94 172,80 Z" fill="#1E050A"/>
      <!-- Swept-back curved obsidian dorsal neck spines -->
      <polygon points="134,52 146,38 144,52" fill="#180408"/>
      <polygon points="150,49 166,33 160,50" fill="#1E050A"/>
      <polygon points="168,50 186,37 178,54" fill="#24060B"/>
      <polygon points="184,58 204,50 192,66" fill="#1E050A"/>
      <polygon points="195,73 214,70 200,84" fill="#180408"/>
      <polygon points="198,90 216,92 198,102" fill="#140407"/>
      <path d="M134,52 L146,38 M150,49 L166,33 M168,50 L186,37 M184,58 L204,50 M195,73 L214,70" stroke="#F97316" stroke-width="1.35" stroke-linecap="round" opacity="0.88"/>
      <path d="M144,40 L146,38 M162,36 L166,33 M181,40 L186,37" stroke="#FDE68A" stroke-width="1.4" stroke-linecap="round"/>
    </g>

    <!-- ================================================================ -->
    <!-- 6. NARROW CROCODILIAN/ANCIENT DRAGON SKULL, GREAT HORNS & MAW    -->
    <!-- ================================================================ -->
    <g>
      <!-- Far sweeping twisted obsidian horn -->
      <path d="M112,48 C128,30 146,14 170,4 C158,18 142,34 124,52 Z" fill="url(#drHornFar)"/>
      <path d="M126,36 L131,40 M138,25 L143,29 M151,15 L155,18" stroke="#0B0306" stroke-width="1.2" opacity="0.8"/>

      <!-- Swirling roaring flame & ember smoke pouring out of open jaws -->
      <path d="M84,80 C66,83 50,91 32,104 C50,101 66,94 86,90 Z" fill="url(#drFlameBreath)"/>
      <path d="M78,84 C64,90 52,100 42,113 C58,106 70,98 84,92 Z" fill="url(#drFlameBreath)" opacity="0.7"/>
      <circle cx="48" cy="94" r="1.6" fill="#FEF08A" opacity="0.9"/>
      <circle cx="38" cy="102" r="1.2" fill="#F97316" opacity="0.85"/>
      <circle cx="60" cy="105" r="1.4" fill="#FDE047" opacity="0.8"/>

      <!-- Open Roaring Throat Inferno Cavity -->
      <path d="M60,74 L112,70 L116,88 L70,96 L82,84 Z" fill="url(#drMawFire)"/>
      <ellipse cx="96" cy="81" rx="11" ry="5" transform="rotate(-8 96 81)" fill="#FDE047" opacity="0.82"/>
      <ellipse cx="98" cy="81" rx="5.5" ry="2.4" transform="rotate(-8 98 81)" fill="#FFFBEB" opacity="0.9"/>

      <!-- Lower Hinged Armored Mandible -->
      <path d="M122,80 L100,96 L67,99 L62,92 L94,88 L114,76 Z" fill="url(#drSkullPlate)"/>
      <path d="M100,96 L67,99 L76,103 L106,99 L122,86 Z" fill="#140407"/>
      <polygon points="88,99 94,107 98,98" fill="#2A060C"/>
      <polygon points="102,97 112,105 112,93" fill="#1E060B"/>
      <!-- Slim, needle-sharp slightly curved lower fangs -->
      <path d="M68,93 Q67,88 65,84 L70,92 Z" fill="#F8FAFC"/>
      <path d="M76,92 Q76,88 75,85 L79,91 Z" fill="#CBD5E1"/>
      <path d="M84,90 Q85,85 86,82 L88,89 Z" fill="#FFFBEB"/>
      <path d="M93,88 Q94,85 95,83 L96,87 Z" fill="#CBD5E1"/>

      <!-- Elongated Narrow Crocodilian Upper Skull & Snout -->
      <path d="M132,54 L112,44 L86,50 L54,64 L52,73 L76,75 L106,73 L126,74 L136,66 Z" fill="url(#drSkullPlate)"/>
      <path d="M112,44 L86,50 L72,60 L102,58 L124,54 Z" fill="#6B141A" opacity="0.65"/>
      <path d="M54,64 L76,66 L108,64 L124,72 L106,73 L76,75 L52,73 Z" fill="#140407" opacity="0.74"/>
      <path d="M56,64 L63,57 L68,62 Z" fill="#2B060C"/>
      <path d="M63,58 L88,50 L114,45" fill="none" stroke="url(#drRimFire)" stroke-width="1.5" stroke-linecap="round" opacity="0.88"/>
      <path d="M63,66 L69,64 L67,68 Z" fill="#0B0306"/>
      <path d="M64,66 L68,65" stroke="#F97316" stroke-width="0.9" opacity="0.75"/>

      <!-- Slim, needle-sharp interlocking upper fangs (varied predatory lengths) -->
      <path d="M56,73 Q55,79 54,83 L60,74 Z" fill="#FFFBEB"/>
      <path d="M64,74 Q65,81 66,85 L69,74 Z" fill="#FFFFFF"/>
      <path d="M73,74 Q74,78 75,80 L77,74 Z" fill="#E2E8F0"/>
      <path d="M81,74 Q83,80 85,84 L87,73 Z" fill="#FFFBEB"/>
      <path d="M91,73 Q92,77 94,79 L95,73 Z" fill="#CBD5E1"/>
      <path d="M99,72 Q101,76 102,78 L104,72 Z" fill="#E2E8F0"/>

      <!-- Heavy Overhanging Obsidian Brow Ridge & Ultra-Narrow Fierce Eye Slit -->
      <path d="M84,54 L108,50 L118,56 L104,61 L86,59 Z" fill="#0B0306"/>
      <path d="M86,54 L108,50 L117,55" fill="none" stroke="#F97316" stroke-width="1.15" opacity="0.82"/>
      <ellipse cx="97" cy="58.5" rx="7" ry="2.8" transform="rotate(-11 97 58.5)" fill="#F97316" opacity="0.45"/>
      <polygon points="90,59.5 98,56.8 104.5,57.6 97,60.1" fill="#FDE047"/>
      <polygon points="93,59 98,57.5 102,57.9 97,59.3" fill="#FFFFFF"/>

      <!-- Swept-back cheekbone & jawbone armor frill spikes -->
      <polygon points="116,64 138,58 124,72" fill="#2A060C"/>
      <polygon points="114,72 134,72 118,80" fill="#180408"/>
      <polygon points="118,64 137,58 128,65" fill="#4A0A12"/>
      <path d="M118,64 L137,58" stroke="#F97316" stroke-width="1" opacity="0.72"/>

      <!-- Near Majestic Twisted Serrated Obsidian Great-Horn -->
      <path d="M116,52 C136,36 164,18 202,7 C184,22 162,38 132,58 Z" fill="url(#drHorn)"/>
      <path d="M122,55 C146,40 172,24 198,9 C178,26 156,42 132,58 Z" fill="#0B0306" opacity="0.58"/>
      <path d="M132,43 L138,49 M145,34 L151,40 M159,26 L164,31 M173,18 L177,22" stroke="#0B0306" stroke-width="1.4" stroke-linecap="round"/>
      <path d="M120,49 C142,33 168,17 200,8" fill="none" stroke="#FDE68A" stroke-width="1.35" stroke-linecap="round" opacity="0.88"/>
      <path d="M108,50 C118,38 130,28 144,22 C134,32 124,42 114,52 Z" fill="url(#drHorn)"/>
    </g>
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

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
  'reaper',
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
  // 1. Short Sword: dark-fantasy razor double-edged cold-steel blade, central fuller, sculpted antique-gold crossguard
  short_sword: wrapSvg(
    '0 0 128 128',
    `<defs>
      <linearGradient id="ssBladeL" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#F8FAFC"/>
        <stop offset="32%" stop-color="#CBD5E1"/>
        <stop offset="72%" stop-color="#64748B"/>
        <stop offset="100%" stop-color="#334155"/>
      </linearGradient>
      <linearGradient id="ssBladeR" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#64748B"/>
        <stop offset="50%" stop-color="#334155"/>
        <stop offset="100%" stop-color="#0F172A"/>
      </linearGradient>
      <linearGradient id="ssGold" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#FEF3C7"/>
        <stop offset="36%" stop-color="#C59B49"/>
        <stop offset="78%" stop-color="#6B4F24"/>
        <stop offset="100%" stop-color="#291A09"/>
      </linearGradient>
      <linearGradient id="ssLeather" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="#5C2612"/>
        <stop offset="55%" stop-color="#2E1107"/>
        <stop offset="100%" stop-color="#120603"/>
      </linearGradient>
      <radialGradient id="ssGem" cx="38%" cy="32%" r="65%">
        <stop offset="0%" stop-color="#E0F2FE"/>
        <stop offset="48%" stop-color="#38BDF8"/>
        <stop offset="100%" stop-color="#0C4A6E"/>
      </radialGradient>
    </defs>
    <g transform="translate(64 64) rotate(42)">
      <!-- Subtle soft drop shadow -->
      <path d="M2,-56 L14,-23 L11,17 L24,19 Q27,23 20,27 L7,27 L7,44 L0,57 L-7,44 L-7,27 L-20,27 Q-27,23 -24,19 L-11,17 L-14,-23 Z" fill="#050811" opacity="0.58"/>
      <!-- Left cold-steel lit bevel -->
      <polygon points="0,-57 -12,-24 -9.5,17 0,17" fill="url(#ssBladeL)"/>
      <!-- Right cold-steel shaded bevel -->
      <polygon points="0,-57 12,-24 9.5,17 0,17" fill="url(#ssBladeR)"/>
      <!-- Recessed center fuller & razor specular edge -->
      <polygon points="0,-44 -2.8,-22 -2.2,14 0,16 2.2,14 2.8,-22" fill="#0F172A" opacity="0.52"/>
      <polyline points="0,-56 -11.5,-24 -9,16" fill="none" stroke="#F8FAFC" stroke-width="1.3" opacity="0.9"/>
      <line x1="0" y1="-55" x2="0" y2="16" stroke="#E2E8F0" stroke-width="1.1" opacity="0.82"/>
      <polyline points="0,-56 11.5,-24 9,16" fill="none" stroke="#38BDF8" stroke-width="1" opacity="0.45"/>
      <!-- Sculpted antique-gold crossguard -->
      <path d="M-24,17 Q-27,22 -18,25 L-8,26 L0,29 L8,26 L18,25 Q27,22 24,17 L11,14 L-11,14 Z" fill="url(#ssGold)" stroke="#1C1106" stroke-width="1.1"/>
      <path d="M-20,17.5 L20,17.5" stroke="#FEF9C3" stroke-width="1.1" opacity="0.72"/>
      <polygon points="0,16 4.5,21 0,26 -4.5,21" fill="url(#ssGem)" stroke="#1C1106" stroke-width="0.9"/>
      <!-- Wrapped dark-leather grip -->
      <rect x="-5.2" y="26" width="10.4" height="20" rx="2.5" fill="url(#ssLeather)" stroke="#1C0C06" stroke-width="1"/>
      <path d="M-4.8,30 L4.8,32.5 M-4.8,35 L4.8,37.5 M-4.8,40 L4.8,42.5" stroke="#9A6B32" stroke-width="1.3" opacity="0.75"/>
      <!-- Faceted antique-gold pommel -->
      <polygon points="0,45 7.5,51 4.5,58 -4.5,58 -7.5,51" fill="url(#ssGold)" stroke="#1C1106" stroke-width="1.1"/>
      <polygon points="0,47.5 3.6,51.5 0,55.5 -3.6,51.5" fill="#FEF3C7" opacity="0.72"/>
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

  // 4. Wooden Shield: heavy medieval dark-oak & forged-iron war shield with dark-ink silhouette, riveted steel rim, cross-braces & sculpted umbo boss
  wooden_shield: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 120" width="180" height="120">
    <defs>
      <linearGradient id="wsOak" x1="0.1" y1="0" x2="0.9" y2="1">
        <stop offset="0%" stop-color="#9A5B2A"/>
        <stop offset="38%" stop-color="#683715"/>
        <stop offset="76%" stop-color="#3A1B09"/>
        <stop offset="100%" stop-color="#1D0C04"/>
      </linearGradient>
      <linearGradient id="wsIron" x1="0.08" y1="0" x2="0.92" y2="1">
        <stop offset="0%" stop-color="#CBD5E1"/>
        <stop offset="34%" stop-color="#64748B"/>
        <stop offset="72%" stop-color="#1E293B"/>
        <stop offset="100%" stop-color="#0B111E"/>
      </linearGradient>
      <linearGradient id="wsBronze" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#FEF3C7"/>
        <stop offset="40%" stop-color="#C59B49"/>
        <stop offset="80%" stop-color="#785A32"/>
        <stop offset="100%" stop-color="#382510"/>
      </linearGradient>
      <radialGradient id="wsBoss" cx="34%" cy="30%" r="68%">
        <stop offset="0%" stop-color="#F8FAFC"/>
        <stop offset="36%" stop-color="#94A3B8"/>
        <stop offset="74%" stop-color="#334155"/>
        <stop offset="100%" stop-color="#0F172A"/>
      </radialGradient>
    </defs>
    <!-- Thick dark-ink outer rim silhouette (chamfered medieval war shield) -->
    <path d="M24,16 Q90,8 156,16 L170,32 Q174,60 170,88 L156,104 Q90,112 24,104 L10,88 Q6,60 10,32 Z" fill="#090D16"/>
    <!-- Heavy forged cold-steel outer armor frame -->
    <path d="M27,20 Q90,13 153,20 L165,34 Q168,60 165,86 L153,100 Q90,107 27,100 L15,86 Q12,60 15,34 Z" fill="url(#wsIron)" stroke="#090D16" stroke-width="1.6"/>
    <!-- Top-left metallic frame bevel highlight -->
    <path d="M28,21 Q90,14.5 152,21" fill="none" stroke="#E2E8F0" stroke-width="1.4" opacity="0.62"/>
    <path d="M16,35 Q13.5,60 16,85" fill="none" stroke="#CBD5E1" stroke-width="1.2" opacity="0.45"/>
    <!-- Weathered dark-oak plank body -->
    <path d="M34,27 Q90,21 146,27 L156,39 Q158,60 156,81 L146,93 Q90,99 34,93 L24,81 Q22,60 24,39 Z" fill="url(#wsOak)" stroke="#090D16" stroke-width="2"/>
    <!-- Lower-right depth shade on planks -->
    <path d="M90,24 Q120,24 146,27 L156,39 Q158,60 156,81 L146,93 Q90,99 34,93 L46,84 Q96,86 138,76 Q146,54 140,34 Z" fill="#120602" opacity="0.28"/>
    <!-- Oak vertical plank seams & warm edge highlights -->
    <path d="M48,26 L48,94 M70,24 L70,96 M110,24 L110,96 M132,26 L132,94" stroke="#160802" stroke-width="2"/>
    <path d="M49.6,27 L49.6,93 M71.6,25 L71.6,95 M111.6,25 L111.6,95 M133.6,27 L133.6,93" stroke="#B47238" stroke-width="0.9" opacity="0.48"/>
    <!-- Subtle oak wood grain & battle-scar nicks -->
    <path d="M30,42 Q56,38 78,42 M104,40 Q128,44 150,39 M30,78 Q58,82 82,77 M102,79 Q126,75 150,80" fill="none" stroke="#C28146" stroke-width="1" opacity="0.34"/>
    <path d="M39,35 L54,47 M41,34 L55,45" stroke="#140702" stroke-width="1.4" stroke-linecap="round"/>
    <path d="M40,36 L53,46" stroke="#C28146" stroke-width="0.7" opacity="0.5"/>
    <path d="M124,74 L140,83" stroke="#140702" stroke-width="1.5" stroke-linecap="round"/>
    <path d="M125,75.4 L139,83.8" stroke="#C28146" stroke-width="0.7" opacity="0.45"/>
    <!-- Crossed forged-iron reinforcement straps -->
    <rect x="84" y="23" width="12" height="74" rx="2" fill="url(#wsIron)" stroke="#090D16" stroke-width="1.6"/>
    <line x1="85.8" y1="25" x2="85.8" y2="95" stroke="#E2E8F0" stroke-width="0.9" opacity="0.48"/>
    <rect x="23" y="54" width="134" height="12" rx="2" fill="url(#wsIron)" stroke="#090D16" stroke-width="1.6"/>
    <line x1="25" y1="55.8" x2="155" y2="55.8" stroke="#E2E8F0" stroke-width="1" opacity="0.52"/>
    <!-- Antique-bronze perimeter & strap rivets -->
    <circle cx="31" cy="24" r="2.7" fill="url(#wsBronze)" stroke="#090D16" stroke-width="1.1"/>
    <circle cx="149" cy="24" r="2.7" fill="url(#wsBronze)" stroke="#090D16" stroke-width="1.1"/>
    <circle cx="31" cy="96" r="2.7" fill="url(#wsBronze)" stroke="#090D16" stroke-width="1.1"/>
    <circle cx="149" cy="96" r="2.7" fill="url(#wsBronze)" stroke="#090D16" stroke-width="1.1"/>
    <circle cx="90" cy="18" r="2.8" fill="url(#wsBronze)" stroke="#090D16" stroke-width="1.1"/>
    <circle cx="90" cy="102" r="2.8" fill="url(#wsBronze)" stroke="#090D16" stroke-width="1.1"/>
    <circle cx="18" cy="60" r="2.8" fill="url(#wsBronze)" stroke="#090D16" stroke-width="1.1"/>
    <circle cx="162" cy="60" r="2.8" fill="url(#wsBronze)" stroke="#090D16" stroke-width="1.1"/>
    <circle cx="48" cy="60" r="2.2" fill="#CBD5E1" stroke="#090D16" stroke-width="1"/>
    <circle cx="132" cy="60" r="2.2" fill="#CBD5E1" stroke="#090D16" stroke-width="1"/>
    <!-- Sculpted 3D forged-iron & antique-bronze center umbo boss -->
    <circle cx="90" cy="60" r="22" fill="#090D16"/>
    <circle cx="90" cy="60" r="19.5" fill="url(#wsBronze)" stroke="#1C1006" stroke-width="1.4"/>
    <circle cx="90" cy="60" r="13.8" fill="url(#wsBoss)" stroke="#090D16" stroke-width="1.5"/>
    <path d="M81,55 A10.5,10.5 0 0,1 96,49.5" fill="none" stroke="#FFFFFF" stroke-width="1.6" stroke-linecap="round" opacity="0.72"/>
    <circle cx="85.5" cy="55.5" r="2.8" fill="#FFFFFF" opacity="0.58"/>
    <circle cx="90" cy="43.5" r="1.5" fill="#FEF3C7" stroke="#090D16" stroke-width="0.7"/>
    <circle cx="90" cy="76.5" r="1.5" fill="#FEF3C7" stroke="#090D16" stroke-width="0.7"/>
    <circle cx="73.5" cy="60" r="1.5" fill="#FEF3C7" stroke="#090D16" stroke-width="0.7"/>
    <circle cx="106.5" cy="60" r="1.5" fill="#FEF3C7" stroke="#090D16" stroke-width="0.7"/>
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

  // 6. Thornmail: segmented obsidian-iron cuirass, cold-steel spikes & faceted abyssal emerald crystal core (clean forged metalwork)
  thornmail: wrapSvg(
    '0 0 160 160',
    `<defs>
      <linearGradient id="tmPlateLit" x1="0.1" y1="0" x2="0.9" y2="1">
        <stop offset="0%" stop-color="#475569"/>
        <stop offset="35%" stop-color="#1E293B"/>
        <stop offset="76%" stop-color="#0F172A"/>
        <stop offset="100%" stop-color="#070B14"/>
      </linearGradient>
      <linearGradient id="tmPlateDark" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#1E293B"/>
        <stop offset="55%" stop-color="#0B111E"/>
        <stop offset="100%" stop-color="#050811"/>
      </linearGradient>
      <linearGradient id="tmSpike" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#F1F5F9"/>
        <stop offset="42%" stop-color="#64748B"/>
        <stop offset="100%" stop-color="#1E293B"/>
      </linearGradient>
      <linearGradient id="tmBronze" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#FDE68A"/>
        <stop offset="42%" stop-color="#B08946"/>
        <stop offset="82%" stop-color="#6B4F28"/>
        <stop offset="100%" stop-color="#2E1F0D"/>
      </linearGradient>
      <radialGradient id="tmCrystalGlow" cx="50%" cy="48%" r="50%">
        <stop offset="0%" stop-color="#34D399" stop-opacity="0.38"/>
        <stop offset="55%" stop-color="#047857" stop-opacity="0.14"/>
        <stop offset="100%" stop-color="#022C22" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <!-- Soft obsidian shadow backing -->
    <path d="M12,46 L24,18 L56,22 L80,36 L104,22 L136,18 L148,46 L132,60 L122,132 L80,149 L38,132 L28,60 Z" fill="#060912" opacity="0.88"/>
    <!-- Wicked cold-steel barbed shoulder spikes -->
    <polygon points="10,45 36,34 38,57" fill="url(#tmSpike)"/>
    <polygon points="150,45 124,34 122,57" fill="url(#tmSpike)"/>
    <polygon points="22,18 48,27 36,45" fill="url(#tmSpike)"/>
    <polygon points="138,18 112,27 124,45" fill="url(#tmSpike)"/>
    <polygon points="18,74 37,68 39,84" fill="url(#tmSpike)"/>
    <polygon points="142,74 123,68 121,84" fill="url(#tmSpike)"/>
    <path d="M12,45 L35,35 M23,19 L45,27 M148,45 L125,35 M137,19 L115,27" stroke="#F8FAFC" stroke-width="1.1" opacity="0.72"/>
    <!-- Sculpted segmented dark-iron cuirass -->
    <path d="M32,36 L58,24 L80,39 L102,24 L128,36 L119,129 L80,145 L41,129 Z" fill="url(#tmPlateLit)" stroke="#475569" stroke-width="1.3"/>
    <path d="M80,39 L102,24 L128,36 L119,129 L80,145 Z" fill="url(#tmPlateDark)" opacity="0.76"/>
    <!-- Layered segmented pectoral & abdominal fauld plates -->
    <path d="M36,56 L80,70 L124,56" fill="none" stroke="#060912" stroke-width="2.2"/>
    <path d="M38,57.5 L80,71.5 L122,57.5" fill="none" stroke="#94A3B8" stroke-width="1" opacity="0.52"/>
    <path d="M40,86 L80,96 L120,86" fill="none" stroke="#060912" stroke-width="2"/>
    <path d="M42,87.5 L80,97.5 L118,87.5" fill="none" stroke="#64748B" stroke-width="0.9" opacity="0.48"/>
    <path d="M80,41 L80,140" stroke="url(#tmBronze)" stroke-width="2"/>
    <!-- Faceted abyssal emerald crystal core -->
    <circle cx="80" cy="70" r="28" fill="url(#tmCrystalGlow)"/>
    <polygon points="80,53 93,70 80,87 67,70" fill="#064E3B" stroke="url(#tmBronze)" stroke-width="1.8"/>
    <polygon points="80,57 88,70 80,83 72,70" fill="#10B981"/>
    <polygon points="80,57 84,67 80,70 76,67" fill="#A7F3D0"/>
    <!-- Forged cold-steel chest spikes flanking core -->
    <polygon points="52,65 62,51 64,69" fill="url(#tmSpike)"/>
    <polygon points="108,65 98,51 96,69" fill="url(#tmSpike)"/>
    <!-- Antique bronze collar trim & waist belt -->
    <path d="M58,25 L80,40 L102,25" fill="none" stroke="url(#tmBronze)" stroke-width="2.4"/>
    <rect x="43" y="106" width="74" height="11" rx="3" fill="url(#tmBronze)" stroke="#1C1006" stroke-width="1.4"/>
    <polygon points="80,101 89,111.5 80,122 71,111.5" fill="#0F172A" stroke="#E5B85B" stroke-width="1.6"/>
    <polygon points="80,106 84.5,111.5 80,117 75.5,111.5" fill="#34D399"/>
    <!-- Specular armor rim highlights -->
    <path d="M33,37 L42,127" fill="none" stroke="#94A3B8" stroke-width="1.1" opacity="0.58"/>
    <path d="M127,37 L118,127" fill="none" stroke="#C59B49" stroke-width="1" opacity="0.48"/>`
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

  // 9. Money Pouch: weathered dark-leather adventurer pouch, gilded rune clasp & minted gold coins (NO ¥!)
  money_pouch: wrapSvg(
    '0 0 128 128',
    `<defs>
      <radialGradient id="mpLeather" cx="36%" cy="32%" r="72%">
        <stop offset="0%" stop-color="#8A4B1E"/>
        <stop offset="46%" stop-color="#4A210B"/>
        <stop offset="84%" stop-color="#220D04"/>
        <stop offset="100%" stop-color="#110602"/>
      </radialGradient>
      <linearGradient id="mpGold" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#FEF9C3"/>
        <stop offset="38%" stop-color="#E5B85B"/>
        <stop offset="80%" stop-color="#9A6B24"/>
        <stop offset="100%" stop-color="#452809"/>
      </linearGradient>
    </defs>
    <!-- Soft shadow base -->
    <ellipse cx="64" cy="115" rx="34" ry="7" fill="#050811" opacity="0.62"/>
    <!-- Overflowing minted gold coins peeking from pouch neck -->
    <circle cx="51" cy="30" r="10.5" fill="url(#mpGold)" stroke="#3B2108" stroke-width="1.2"/>
    <circle cx="77" cy="32" r="10.5" fill="url(#mpGold)" stroke="#3B2108" stroke-width="1.2"/>
    <circle cx="64" cy="23" r="11.5" fill="url(#mpGold)" stroke="#3B2108" stroke-width="1.2"/>
    <circle cx="64" cy="23" r="7" fill="none" stroke="#FEF9C3" stroke-width="1" opacity="0.72"/>
    <!-- Pleated dark-leather neck ruffle -->
    <path d="M42,32 L86,32 L76,49 L52,49 Z" fill="#3B1908" stroke="#1A0A03" stroke-width="1.2"/>
    <path d="M56,33 L58,47 M72,33 L70,47" stroke="#783F1A" stroke-width="1.1" opacity="0.65"/>
    <!-- Weathered dark-leather pouch body with volumetric folds -->
    <path d="M50,47 C22,57 20,99 44,112 C56,118 72,118 84,112 C108,99 106,57 78,47 Z" fill="url(#mpLeather)" stroke="#5C3216" stroke-width="1.2"/>
    <path d="M64,48 C82,58 88,96 76,114 C96,105 104,64 78,47 Z" fill="#0E0502" opacity="0.45"/>
    <path d="M36,64 C32,80 38,98 50,106" fill="none" stroke="#A66532" stroke-width="1.4" opacity="0.42"/>
    <!-- Fine antique-bronze leather stitching -->
    <path d="M37,79 C37,96 48,106 64,106 C80,106 91,96 91,79" fill="none" stroke="#C59B49" stroke-width="1.2" stroke-dasharray="3.5 3.5" opacity="0.58"/>
    <!-- Gilded rune clasp drawstring -->
    <rect x="45" y="44" width="38" height="8.5" rx="4" fill="url(#mpGold)" stroke="#2E1906" stroke-width="1.1"/>
    <polygon points="64,42 70,48.5 64,55 58,48.5" fill="#FEF3C7" stroke="#6B4316" stroke-width="1.1"/>
    <!-- Embossed gilded rune medallion crest -->
    <circle cx="64" cy="80" r="16" fill="url(#mpGold)" stroke="#2E1906" stroke-width="1.4"/>
    <circle cx="64" cy="80" r="12" fill="none" stroke="#FEF9C3" stroke-width="1" opacity="0.72"/>
    <polygon points="64,69 67.5,77 75,80 67.5,83 64,91 60.5,83 53,80 60.5,77" fill="#452308"/>
    <!-- Specular glint -->
    <polygon points="90,19 92,24 97,26 92,28 90,33 88,28 83,26 88,24" fill="#FEF9C3" opacity="0.88"/>`
  ),
};

// Standing Dark-Fantasy Ironclad Knight Hero (3/4 heroic stance, Gothic armet helm, layered cold-steel plate, billowing tattered crimson cloak)
const HERO_SVG = wrapSvg(
  '0 0 180 180',
  `<defs>
    <radialGradient id="hkAura" cx="50%" cy="52%" r="50%">
      <stop offset="0%" stop-color="#38BDF8" stop-opacity="0.20"/>
      <stop offset="58%" stop-color="#1E3A8A" stop-opacity="0.08"/>
      <stop offset="100%" stop-color="#090D16" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="hkSteelLit" x1="0.08" y1="0" x2="0.92" y2="1">
      <stop offset="0%" stop-color="#F1F5F9"/>
      <stop offset="28%" stop-color="#94A3B8"/>
      <stop offset="68%" stop-color="#334155"/>
      <stop offset="100%" stop-color="#0B111E"/>
    </linearGradient>
    <linearGradient id="hkSteelDark" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#475569"/>
      <stop offset="48%" stop-color="#1E293B"/>
      <stop offset="100%" stop-color="#070B12"/>
    </linearGradient>
    <linearGradient id="hkBronze" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#FEF3C7"/>
      <stop offset="35%" stop-color="#D4A34A"/>
      <stop offset="76%" stop-color="#785224"/>
      <stop offset="100%" stop-color="#2B1A08"/>
    </linearGradient>
    <linearGradient id="hkCape" x1="0.1" y1="0" x2="0.9" y2="1">
      <stop offset="0%" stop-color="#991B1B"/>
      <stop offset="42%" stop-color="#580E14"/>
      <stop offset="82%" stop-color="#220509"/>
      <stop offset="100%" stop-color="#0D0204"/>
    </linearGradient>
    <linearGradient id="hkBlade" x1="0" y1="0" x2="1" y2="0.2">
      <stop offset="0%" stop-color="#FFFFFF"/>
      <stop offset="42%" stop-color="#CBD5E1"/>
      <stop offset="56%" stop-color="#475569"/>
      <stop offset="100%" stop-color="#0F172A"/>
    </linearGradient>
  </defs>
  <ellipse cx="90" cy="100" rx="72" ry="62" fill="url(#hkAura)"/>

  <!-- 1. Billowing tattered dark-crimson war cloak sweeping left & back -->
  <path d="M58,56 L116,58 L148,154 C128,162 110,152 94,164 C72,154 46,164 20,154 C28,122 40,86 58,56 Z" fill="url(#hkCape)"/>
  <path d="M58,64 L82,158 L44,158 C46,124 50,92 58,64 Z" fill="#140306" opacity="0.62"/>
  <path d="M112,64 L144,152 L124,156 L104,74 Z" fill="#B91C1C" opacity="0.32"/>
  <path d="M22,152 C30,122 42,88 58,58" fill="none" stroke="#67E8F9" stroke-width="1.2" opacity="0.45"/>
  <path d="M116,58 L147,153" fill="none" stroke="#F97316" stroke-width="1.3" opacity="0.58"/>

  <!-- 2. Great claymore rested heroically over far shoulder -->
  <path d="M148,10 L160,28 L138,106 L126,102 L136,26 Z" fill="url(#hkBlade)"/>
  <polygon points="148,10 138,106 126,102 136,26" fill="#F8FAFC" opacity="0.32"/>
  <line x1="147" y1="15" x2="132" y2="100" stroke="#FFFFFF" stroke-width="1.3" opacity="0.85"/>
  <path d="M115,96 L150,104 L147,111 L112,103 Z" fill="url(#hkBronze)"/>

  <!-- 3. Articulated 3/4 armored legs, cuisses & knee poleyns -->
  <path d="M68,128 L86,128 L80,168 L58,168 Z" fill="url(#hkSteelDark)"/>
  <path d="M96,126 L116,126 L124,168 L102,168 Z" fill="url(#hkSteelLit)"/>
  <polygon points="68,136 84,136 81,148 64,148" fill="#475569" opacity="0.45"/>
  <polygon points="99,136 117,136 120,148 101,148" fill="#E2E8F0" opacity="0.3"/>
  <path d="M63,144 L83,144 M99,144 L119,144" stroke="url(#hkBronze)" stroke-width="2"/>
  <polygon points="58,168 82,168 76,174 52,174" fill="#1E293B"/>
  <polygon points="102,168 128,168 134,174 104,174" fill="#334155"/>

  <!-- 4. Sculpted Gothic fluted cuirass & layered tassets -->
  <path d="M60,64 L120,62 L114,126 L90,138 L66,126 Z" fill="url(#hkSteelLit)"/>
  <path d="M92,63 L120,62 L114,126 L90,138 Z" fill="url(#hkSteelDark)" opacity="0.74"/>
  <!-- Pectoral fluting & central spine -->
  <path d="M66,76 L91,86 L115,74" fill="none" stroke="#CBD5E1" stroke-width="1.3" opacity="0.62"/>
  <path d="M68,92 L91,100 L113,90" fill="none" stroke="#0B111E" stroke-width="1.4" opacity="0.72"/>
  <path d="M91,64 L90,134" stroke="url(#hkBronze)" stroke-width="2.4"/>
  <!-- Forged waist belt & runed clasp -->
  <path d="M65,112 L115,110 L113,120 L67,122 Z" fill="url(#hkBronze)"/>
  <polygon points="90,107 99,116 90,125 81,116" fill="#0B111E" stroke="#FDE68A" stroke-width="1.3"/>
  <polygon points="90,111 94,116 90,121 86,116" fill="#38BDF8"/>

  <!-- 5. Asymmetric layered shoulder pauldrons with dual rim light -->
  <path d="M36,78 C38,58 58,52 74,62 L70,88 C56,92 40,88 36,78 Z" fill="url(#hkSteelLit)"/>
  <path d="M40,77 C42,62 58,56 72,64" fill="none" stroke="#67E8F9" stroke-width="1.7" opacity="0.88"/>
  <path d="M44,82 C54,86 64,84 70,80" fill="none" stroke="#0B111E" stroke-width="1.6"/>
  <path d="M144,78 C142,58 122,52 106,62 L110,88 C124,92 140,88 144,78 Z" fill="url(#hkSteelDark)"/>
  <path d="M140,77 C138,62 122,56 108,64" fill="none" stroke="#FDBA74" stroke-width="1.7" opacity="0.82"/>
  <path d="M110,80 C118,84 128,86 136,82" fill="none" stroke="#070B12" stroke-width="1.6"/>

  <!-- 6. Tapered Gothic Armet / Sallet Knight Helm (3/4 heroic profile, NOT a square block!) -->
  <!-- Flowing crimson-gold helm crest plume -->
  <path d="M84,12 C106,8 126,18 136,36 C120,28 106,28 94,34 Z" fill="url(#hkCape)"/>
  <path d="M88,14 C108,12 122,20 132,33" fill="none" stroke="#F97316" stroke-width="1.2" opacity="0.72"/>
  <!-- Sculpted tapered helm dome & pointed bevor chin -->
  <path d="M68,36 C72,18 84,14 94,16 C106,18 114,28 114,44 L108,68 L90,78 L70,66 Z" fill="url(#hkSteelLit)"/>
  <path d="M94,16 C106,18 114,28 114,44 L108,68 L90,78 Z" fill="url(#hkSteelDark)" opacity="0.68"/>
  <path d="M70,35 C74,21 84,16 94,17" fill="none" stroke="#67E8F9" stroke-width="1.6" opacity="0.85"/>
  <path d="M94,17 C104,19 112,28 112,42" fill="none" stroke="#FDE68A" stroke-width="1.3" opacity="0.72"/>
  <!-- Gilded helm ridge & angular pointed visor -->
  <path d="M90,14 L96,15 L94,46 L90,50 L87,45 Z" fill="url(#hkBronze)"/>
  <path d="M70,44 L91,50 L111,44 L106,58 L90,65 L74,58 Z" fill="#060A10"/>
  <path d="M71,44 L91,50 L110,44" fill="none" stroke="#D4A34A" stroke-width="1.5"/>
  <!-- Razor ice-cyan visor eye-slit -->
  <polygon points="75,50 88,54 86,57 77,54" fill="#38BDF8"/>
  <polygon points="77,51.2 86,54 85,55.5 78,53" fill="#E0F2FE"/>
  <polygon points="106,50 94,54 96,57 104,54" fill="#38BDF8"/>
  <polygon points="104,51.2 96,54 97,55.5 103,53" fill="#E0F2FE"/>

  <!-- 7. Heavy forged kite shield held forward in 3/4 stance -->
  <path d="M22,74 L76,72 L72,118 L48,152 L24,118 Z" fill="url(#hkBronze)"/>
  <path d="M27,79 L71,77 L67,116 L48,144 L29,116 Z" fill="url(#hkSteelDark)"/>
  <polygon points="28,80 54,79 29,114" fill="#94A3B8" opacity="0.2"/>
  <path d="M48,84 L48,136 M32,104 L64,103" stroke="url(#hkBronze)" stroke-width="3.2"/>
  <polygon points="48,94 57,104 48,114 39,104" fill="#0284C7" stroke="#BAE6FD" stroke-width="1.3"/>
  <polygon points="48,98 52,104 48,110 44,104" fill="#FFFFFF" opacity="0.92"/>
  <path d="M23,75 L25,118 L48,151" fill="none" stroke="#67E8F9" stroke-width="1.3" opacity="0.75"/>`
);

// Standing Dark-Fantasy Enemy / Elite / Boss Illustrations (transparent background, NO circular frames, unified painterly style)
const ENEMY_SVGS = {
  // 1. Abyssal Jade Crystal-Core Slime (林地史莱姆): translucent emerald/jade gel body, glowing inner core & floating bubbles, dark mossy/crystalline base spikes, specular caustic highlight, fierce narrowed eyes
  slime: wrapSvg(
    '0 0 180 180',
    `<defs>
      <radialGradient id="slAura" cx="50%" cy="56%" r="52%">
        <stop offset="0%" stop-color="#10B981" stop-opacity="0.32"/>
        <stop offset="56%" stop-color="#064E3B" stop-opacity="0.14"/>
        <stop offset="100%" stop-color="#02140F" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="slBody" cx="36%" cy="28%" r="74%">
        <stop offset="0%" stop-color="#6EE7B7" stop-opacity="0.82"/>
        <stop offset="28%" stop-color="#10B981" stop-opacity="0.86"/>
        <stop offset="64%" stop-color="#064E3B" stop-opacity="0.94"/>
        <stop offset="100%" stop-color="#02140F" stop-opacity="0.98"/>
      </radialGradient>
      <radialGradient id="slCoreGlow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#FEF08A" stop-opacity="0.92"/>
        <stop offset="42%" stop-color="#34D399" stop-opacity="0.64"/>
        <stop offset="100%" stop-color="#064E3B" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="slCrystal" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#ECFDF5"/>
        <stop offset="32%" stop-color="#34D399"/>
        <stop offset="72%" stop-color="#059669"/>
        <stop offset="100%" stop-color="#022C22"/>
      </linearGradient>
      <linearGradient id="slSpike" x1="0" y1="0" x2="0.4" y2="1">
        <stop offset="0%" stop-color="#6EE7B7"/>
        <stop offset="42%" stop-color="#065F46"/>
        <stop offset="100%" stop-color="#02140F"/>
      </linearGradient>
    </defs>
    <!-- Toxic jade miasma halo & caustic floor pool -->
    <circle cx="90" cy="98" r="78" fill="url(#slAura)"/>
    <ellipse cx="90" cy="156" rx="70" ry="12" fill="#021712" opacity="0.88"/>
    <ellipse cx="90" cy="155" rx="54" ry="6" fill="#34D399" opacity="0.26"/>
    <!-- Dark mossy / crystalline base spikes framing silhouette -->
    <polygon points="18,148 30,104 42,148" fill="url(#slSpike)"/>
    <polygon points="162,148 150,100 136,148" fill="url(#slSpike)"/>
    <polygon points="34,154 44,122 54,154" fill="#064E3B"/>
    <polygon points="146,154 136,120 124,154" fill="#064E3B"/>
    <!-- Jagged translucent emerald-jade ooze body with rising predatory crests -->
    <path d="M22,144 C14,116 24,80 42,56 L36,38 L56,48 C68,32 82,24 94,26 C110,28 124,42 134,54 L152,44 L144,68 C158,94 164,128 150,146 C130,160 46,160 22,144 Z" fill="url(#slBody)"/>
    <!-- Deep recessed shadow interior & inner bioluminescent core glow -->
    <path d="M40,140 C36,106 56,70 90,66 C124,70 142,106 136,140 C116,152 60,152 40,140 Z" fill="#021611" opacity="0.64"/>
    <circle cx="90" cy="98" r="38" fill="url(#slCoreGlow)"/>
    <!-- Faceted glowing emerald crystal core suspended inside -->
    <polygon points="90,52 114,84 105,128 75,128 66,84" fill="url(#slCrystal)" opacity="0.94"/>
    <polygon points="90,52 114,84 90,102" fill="#047857" opacity="0.72"/>
    <polygon points="90,52 66,84 90,102" fill="#A7F3D0" opacity="0.64"/>
    <polygon points="90,72 101,92 90,114 79,92" fill="#FEF08A" opacity="0.82"/>
    <polygon points="90,80 95,92 90,104 85,92" fill="#FFFFFF" opacity="0.85"/>
    <!-- Suspended translucent caustic bubbles inside gel -->
    <circle cx="52" cy="112" r="5.2" fill="#6EE7B7" opacity="0.34" stroke="#A7F3D0" stroke-width="0.9"/>
    <circle cx="50.5" cy="110.2" r="1.4" fill="#ECFDF5" opacity="0.8"/>
    <circle cx="130" cy="116" r="4.4" fill="#34D399" opacity="0.36" stroke="#A7F3D0" stroke-width="0.9"/>
    <circle cx="128.8" cy="114.6" r="1.2" fill="#ECFDF5" opacity="0.78"/>
    <circle cx="62" cy="70" r="3.4" fill="#A7F3D0" opacity="0.45"/>
    <circle cx="122" cy="78" r="2.8" fill="#6EE7B7" opacity="0.42"/>
    <!-- Crisp rim-lighting & wet caustic specular highlights -->
    <path d="M36,76 C46,50 68,32 94,29" fill="none" stroke="#A7F3D0" stroke-width="2.4" stroke-linecap="round" opacity="0.88"/>
    <path d="M126,52 C142,72 152,98 154,126" fill="none" stroke="#6EE7B7" stroke-width="1.8" stroke-linecap="round" opacity="0.68"/>
    <path d="M22,140 L30,106 M158,140 L150,102" fill="none" stroke="#A7F3D0" stroke-width="1.3" opacity="0.72"/>
    <ellipse cx="60" cy="54" rx="13" ry="4.4" transform="rotate(-34 60 54)" fill="#ECFDF5" opacity="0.54"/>
    <!-- Sharper fierce predatory eye slits & jagged crystal brow -->
    <polygon points="58,86 84,96 64,102" fill="#02140F"/>
    <polygon points="122,86 96,96 116,102" fill="#02140F"/>
    <polygon points="61,89 81,96 66,99.5" fill="#FACC15"/>
    <polygon points="119,89 99,96 114,99.5" fill="#FACC15"/>
    <polygon points="65,91 77,95.5 68,97.5" fill="#FEF9C3"/>
    <polygon points="115,91 103,95.5 112,97.5" fill="#FEF9C3"/>
    <circle cx="72" cy="94.5" r="1.5" fill="#FFFFFF"/>
    <circle cx="108" cy="94.5" r="1.5" fill="#FFFFFF"/>`
  ),

  // 2. Shadow-Cloaked Goblin Scout (哥布林斥候): crisp cool rim-lighting on hooded cowl & pointed ears, metallic specular gleam on dual curved daggers, leather straps/buckle, sharper glowing amber eyes
  goblin: wrapSvg(
    '0 0 180 180',
    `<defs>
      <radialGradient id="gbAura" cx="50%" cy="52%" r="50%">
        <stop offset="0%" stop-color="#38BDF8" stop-opacity="0.16"/>
        <stop offset="52%" stop-color="#65A30D" stop-opacity="0.12"/>
        <stop offset="100%" stop-color="#090D16" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="gbSkin" x1="0.1" y1="0" x2="0.9" y2="1">
        <stop offset="0%" stop-color="#84CC16"/>
        <stop offset="42%" stop-color="#3F6212"/>
        <stop offset="84%" stop-color="#1A2E05"/>
        <stop offset="100%" stop-color="#090F03"/>
      </linearGradient>
      <linearGradient id="gbCloak" x1="0.1" y1="0" x2="0.9" y2="1">
        <stop offset="0%" stop-color="#475569"/>
        <stop offset="38%" stop-color="#1E293B"/>
        <stop offset="78%" stop-color="#0F172A"/>
        <stop offset="100%" stop-color="#050811"/>
      </linearGradient>
      <linearGradient id="gbSteel" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#FFFFFF"/>
        <stop offset="32%" stop-color="#CBD5E1"/>
        <stop offset="68%" stop-color="#475569"/>
        <stop offset="100%" stop-color="#0F172A"/>
      </linearGradient>
      <linearGradient id="gbLeather" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#92400E"/>
        <stop offset="55%" stop-color="#451A03"/>
        <stop offset="100%" stop-color="#1C0B02"/>
      </linearGradient>
    </defs>
    <circle cx="90" cy="94" r="76" fill="url(#gbAura)"/>
    <ellipse cx="90" cy="160" rx="56" ry="10" fill="#04070E" opacity="0.86"/>
    <!-- Billowing tattered dark-shadow scout cloak with cool moonlight rim -->
    <path d="M38,84 L138,82 L156,154 L126,146 L106,162 L84,150 L56,162 L24,150 Z" fill="url(#gbCloak)"/>
    <path d="M90,84 L138,82 L156,154 L90,152 Z" fill="#050811" opacity="0.5"/>
    <path d="M38,86 L25,148 M138,84 L154,150" fill="none" stroke="#93C5FD" stroke-width="1.6" opacity="0.62"/>
    <!-- Leather chest armor, crossed straps & antique bronze buckle -->
    <path d="M54,96 L124,96 L126,144 L50,144 Z" fill="#1C1917"/>
    <path d="M52,100 L124,134" stroke="url(#gbLeather)" stroke-width="6" stroke-linecap="round"/>
    <path d="M124,100 L52,134" stroke="url(#gbLeather)" stroke-width="6" stroke-linecap="round"/>
    <path d="M54,100 L122,132" stroke="#D97706" stroke-width="1.1" opacity="0.55"/>
    <rect x="81" y="109" width="18" height="16" rx="3" fill="#451A03" stroke="#EAB308" stroke-width="1.8"/>
    <rect x="86" y="114" width="8" height="6" rx="1" fill="#FEF08A" opacity="0.82"/>
    <!-- Riveted steel pauldron with sharp cool rim highlight -->
    <path d="M32,86 L64,78 L62,106 L32,106 Z" fill="url(#gbSteel)" stroke="#0F172A" stroke-width="1.2"/>
    <path d="M34,86 L62,79" stroke="#F8FAFC" stroke-width="1.6" opacity="0.85"/>
    <circle cx="48" cy="94" r="2.6" fill="#EAB308"/>
    <!-- Dual curved wicked scout daggers with crisp metallic specular gleam -->
    <path d="M126,104 C146,84 162,62 166,38 C154,54 142,68 124,90 Z" fill="url(#gbSteel)"/>
    <path d="M165,40 C158,62 146,82 128,101" fill="none" stroke="#FFFFFF" stroke-width="1.6" opacity="0.92"/>
    <path d="M160,48 C152,64 142,78 130,92" fill="none" stroke="#84CC16" stroke-width="1.1" opacity="0.72"/>
    <path d="M52,114 C32,96 18,76 14,54 C26,70 38,84 54,102 Z" fill="url(#gbSteel)"/>
    <path d="M15,56 C22,76 34,94 50,111" fill="none" stroke="#FFFFFF" stroke-width="1.5" opacity="0.9"/>
    <path d="M20,64 C28,78 38,90 48,102" fill="none" stroke="#84CC16" stroke-width="1.1" opacity="0.68"/>
    <!-- Pointed ears emerging from cowl with crisp cool rim-lighting -->
    <path d="M12,50 L54,58 L52,74 L24,68 Z" fill="url(#gbSkin)"/>
    <path d="M168,50 L126,58 L128,74 L156,68 Z" fill="url(#gbSkin)"/>
    <path d="M14,51 L52,58 M166,51 L128,58" stroke="#BAE6FD" stroke-width="1.6" stroke-linecap="round" opacity="0.82"/>
    <!-- Shadowed goblin face & deep peaked hooded cowl with strong cool rim-light -->
    <path d="M52,58 L128,58 L120,104 L90,118 L60,104 Z" fill="url(#gbSkin)"/>
    <path d="M90,58 L128,58 L120,104 L90,118 Z" fill="#080F02" opacity="0.52"/>
    <path d="M34,68 C44,26 70,12 90,12 C110,12 136,26 146,68 C122,48 106,44 90,50 C74,44 58,48 34,68 Z" fill="url(#gbCloak)"/>
    <path d="M37,64 C47,28 70,15 90,15 C110,15 133,28 143,64" fill="none" stroke="#BAE6FD" stroke-width="2" stroke-linecap="round" opacity="0.84"/>
    <path d="M48,56 C62,45 76,43 90,48 C104,43 118,45 132,56" fill="none" stroke="#64748B" stroke-width="1.2" opacity="0.65"/>
    <!-- Volumetric hood shadow & sharper glowing amber predator eyes -->
    <path d="M54,64 L90,74 L126,64 L120,86 L90,88 L60,86 Z" fill="#050811" opacity="0.9"/>
    <polygon points="60,71 83,78 65,83" fill="#F59E0B"/>
    <polygon points="64,73.5 80,78 67,80.5" fill="#FEF08A"/>
    <circle cx="71" cy="77" r="1.4" fill="#FFFFFF"/>
    <polygon points="120,71 97,78 115,83" fill="#F59E0B"/>
    <polygon points="116,73.5 100,78 113,80.5" fill="#FEF08A"/>
    <circle cx="109" cy="77" r="1.4" fill="#FFFFFF"/>
    <!-- Lower leather mask & sharp fangs -->
    <path d="M62,92 L90,100 L118,92 L112,110 L90,118 L68,110 Z" fill="#1E293B" stroke="#64748B" stroke-width="1.1"/>
    <polygon points="74,95 78,104 82,96" fill="#FEF9C3"/>
    <polygon points="106,95 102,104 98,96" fill="#FEF9C3"/>`
  ),

  // 3. Frenzied Dire War-Boar (狂躁野猪): bristled obsidian-brown mane, scarred bronze brow-plate with rivets, curved ivory tusks with dark blood-tinted tips, fiery nostrils, clear rim-light separation
  beast: wrapSvg(
    '0 0 180 180',
    `<defs>
      <radialGradient id="bsAura" cx="50%" cy="54%" r="50%">
        <stop offset="0%" stop-color="#EA580C" stop-opacity="0.22"/>
        <stop offset="60%" stop-color="#451A03" stop-opacity="0.08"/>
        <stop offset="100%" stop-color="#090302" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="bsFur" cx="38%" cy="32%" r="74%">
        <stop offset="0%" stop-color="#7C2D12"/>
        <stop offset="44%" stop-color="#3B1308"/>
        <stop offset="80%" stop-color="#190704"/>
        <stop offset="100%" stop-color="#090201"/>
      </radialGradient>
      <linearGradient id="bsBronze" x1="0.1" y1="0" x2="0.9" y2="1">
        <stop offset="0%" stop-color="#FDE68A"/>
        <stop offset="28%" stop-color="#B45309"/>
        <stop offset="68%" stop-color="#78350F"/>
        <stop offset="100%" stop-color="#271005"/>
      </linearGradient>
      <linearGradient id="bsIron" x1="0.1" y1="0" x2="0.9" y2="1">
        <stop offset="0%" stop-color="#E2E8F0"/>
        <stop offset="38%" stop-color="#475569"/>
        <stop offset="80%" stop-color="#1E293B"/>
        <stop offset="100%" stop-color="#090D16"/>
      </linearGradient>
      <linearGradient id="bsTusk" x1="0.2" y1="1" x2="0.5" y2="0">
        <stop offset="0%" stop-color="#57534E"/>
        <stop offset="46%" stop-color="#F5F5F4"/>
        <stop offset="78%" stop-color="#FFFBEB"/>
        <stop offset="92%" stop-color="#B91C1C"/>
        <stop offset="100%" stop-color="#7F1D1D"/>
      </linearGradient>
    </defs>
    <circle cx="90" cy="96" r="76" fill="url(#bsAura)"/>
    <ellipse cx="90" cy="158" rx="68" ry="11" fill="#05070D" opacity="0.86"/>
    <!-- Massive hunched obsidian-brown shoulders & furred silhouette -->
    <path d="M18,154 L26,96 C38,58 62,34 90,30 C118,34 142,58 154,96 L162,154 Z" fill="url(#bsFur)"/>
    <path d="M90,30 C118,34 142,58 154,96 L162,154 L90,154 Z" fill="#090201" opacity="0.48"/>
    <!-- Bristled obsidian-brown dorsal mane with warm ember rim-light -->
    <polygon points="48,46 56,22 66,38 76,12 86,34 94,8 104,34 114,14 122,38 132,24 134,48" fill="#1A0804"/>
    <path d="M56,24 L66,38 M76,14 L86,34 M94,10 L104,34 M114,16 L122,38" stroke="#FB923C" stroke-width="1.6" stroke-linecap="round" opacity="0.8"/>
    <!-- Clear rim-light separation along hunched flanks -->
    <path d="M22,144 L28,96 C38,62 56,42 78,34" fill="none" stroke="#FDBA74" stroke-width="1.7" opacity="0.68"/>
    <path d="M158,144 L152,96 C142,62 124,42 102,34" fill="none" stroke="#94A3B8" stroke-width="1.4" opacity="0.52"/>
    <!-- Heavy riveted dark-iron shoulder plates -->
    <path d="M20,106 L58,82 L56,138 L22,144 Z" fill="url(#bsIron)" stroke="#0F172A" stroke-width="1.3"/>
    <path d="M160,106 L122,82 L124,138 L158,144 Z" fill="url(#bsIron)" stroke="#0F172A" stroke-width="1.3"/>
    <path d="M22,106 L56,84 M158,106 L124,84" stroke="#E2E8F0" stroke-width="1.4" opacity="0.72"/>
    <circle cx="34" cy="108" r="2.6" fill="#F59E0B"/>
    <circle cx="146" cy="108" r="2.6" fill="#F59E0B"/>
    <!-- Scarred antique bronze brow-plate with rivets & slash gouges -->
    <path d="M34,64 Q90,32 146,64 L132,88 Q90,74 48,88 Z" fill="url(#bsBronze)" stroke="#1C0A03" stroke-width="1.4"/>
    <path d="M38,63 Q90,36 142,63" fill="none" stroke="#FEF08A" stroke-width="1.8" opacity="0.82"/>
    <!-- Battle scars across bronze plate -->
    <path d="M60,54 L76,72 M66,52 L80,68 M114,54 L104,70" stroke="#271005" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M61,55 L76,71 M113,55 L104,69" stroke="#FDE68A" stroke-width="0.7" opacity="0.65"/>
    <!-- Rivets along brow plate -->
    <circle cx="48" cy="68" r="2.3" fill="#FEF08A" stroke="#451A03" stroke-width="0.9"/>
    <circle cx="132" cy="68" r="2.3" fill="#FEF08A" stroke="#451A03" stroke-width="0.9"/>
    <circle cx="70" cy="50" r="2" fill="#FEF08A" stroke="#451A03" stroke-width="0.9"/>
    <circle cx="110" cy="50" r="2" fill="#FEF08A" stroke="#451A03" stroke-width="0.9"/>
    <polygon points="90,42 98,66 90,82 82,66" fill="#92400E" stroke="#1C0A03" stroke-width="1.2"/>
    <!-- Battle-scarred boar snout & fiery snorting nostrils -->
    <path d="M62,102 C62,88 118,88 118,102 L114,126 C102,134 78,134 66,126 Z" fill="#431407" stroke="#1A0704" stroke-width="1.4"/>
    <ellipse cx="78" cy="112" rx="5.5" ry="7.2" fill="#090201"/>
    <ellipse cx="102" cy="112" rx="5.5" ry="7.2" fill="#090201"/>
    <ellipse cx="78" cy="113" rx="3.2" ry="4.5" fill="#F97316" opacity="0.88"/>
    <ellipse cx="102" cy="113" rx="3.2" ry="4.5" fill="#F97316" opacity="0.88"/>
    <circle cx="78" cy="112.5" r="1.4" fill="#FEF08A"/>
    <circle cx="102" cy="112.5" r="1.4" fill="#FEF08A"/>
    <!-- Fiery snort embers rising from nostrils -->
    <path d="M74,120 Q68,128 62,130 M106,120 Q112,128 118,130" fill="none" stroke="#FB923C" stroke-width="1.5" stroke-linecap="round" opacity="0.72"/>
    <!-- Curved ivory battle-tusks with dark blood-tinted tips -->
    <path d="M64,124 C32,116 14,88 16,50 C30,76 48,96 70,108 Z" fill="url(#bsTusk)"/>
    <path d="M116,124 C148,116 166,88 164,50 C150,76 132,96 110,108 Z" fill="url(#bsTusk)"/>
    <path d="M18,54 C30,76 46,94 64,106" fill="none" stroke="#FFFFFF" stroke-width="1.5" opacity="0.82"/>
    <path d="M162,54 C150,76 134,94 116,106" fill="none" stroke="#FCA5A5" stroke-width="1.2" opacity="0.65"/>
    <path d="M38,94 L46,84 M142,94 L134,84" stroke="#B45309" stroke-width="3.6"/>
    <!-- Blazing crimson-gold eyes beneath scarred bronze brow -->
    <polygon points="48,82 74,88 55,94" fill="#090201"/>
    <polygon points="132,82 106,88 125,94" fill="#090201"/>
    <polygon points="52,84.5 70,88.5 57,92" fill="#EF4444"/>
    <polygon points="128,84.5 110,88.5 123,92" fill="#EF4444"/>
    <circle cx="61" cy="88" r="1.9" fill="#FEF08A"/>
    <circle cx="119" cy="88" r="1.9" fill="#FEF08A"/>`
  ),

  // 4. Necrotic Skeleton Swordsman: 3/4 dark-fantasy skeletal warrior, ragged grave-cloak, weathered bone pauldrons, soul-fire sockets, notched tomb-claymore
  skeleton: wrapSvg(
    '0 0 180 180',
    `<defs>
      <radialGradient id="skBone" cx="38%" cy="28%" r="70%">
        <stop offset="0%" stop-color="#F1F5F9"/>
        <stop offset="42%" stop-color="#CBD5E1"/>
        <stop offset="78%" stop-color="#64748B"/>
        <stop offset="100%" stop-color="#1E293B"/>
      </radialGradient>
      <linearGradient id="skCloak" x1="0.1" y1="0" x2="0.9" y2="1">
        <stop offset="0%" stop-color="#334155"/>
        <stop offset="46%" stop-color="#111827"/>
        <stop offset="100%" stop-color="#05080F"/>
      </linearGradient>
      <linearGradient id="skBlade" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#E2E8F0"/>
        <stop offset="48%" stop-color="#64748B"/>
        <stop offset="100%" stop-color="#0F172A"/>
      </linearGradient>
      <radialGradient id="skSoulGlow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#EF4444" stop-opacity="0.48"/>
        <stop offset="60%" stop-color="#991B1B" stop-opacity="0.16"/>
        <stop offset="100%" stop-color="#450A0A" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <!-- Tattered asymmetric grave-shroud & billowing hem -->
    <path d="M26,166 L44,62 C58,24 114,22 132,58 L152,164 C132,170 116,156 96,168 C78,156 54,170 26,166 Z" fill="url(#skCloak)"/>
    <path d="M90,28 C114,28 128,44 134,66 L150,162 L92,164 Z" fill="#04060C" opacity="0.58"/>
    <path d="M44,62 C58,26 84,22 92,24" fill="none" stroke="#67E8F9" stroke-width="1.3" opacity="0.55"/>
    <!-- Angled notched ancient tomb-claymore -->
    <path d="M150,14 L164,34 L144,126 L132,122 L138,34 L143,48 L139,58 L145,62 Z" fill="url(#skBlade)"/>
    <line x1="150" y1="18" x2="137" y2="120" stroke="#F8FAFC" stroke-width="1.2" opacity="0.72"/>
    <path d="M120,116 L154,124 L152,130 L118,122 Z" fill="#5B4A34"/>
    <!-- Weathered iron & bone pauldrons -->
    <path d="M36,96 C40,76 60,72 74,82 L68,106 C54,108 42,104 36,96 Z" fill="#334155"/>
    <path d="M38,94 C42,78 58,74 72,82" fill="none" stroke="#CBD5E1" stroke-width="1.2" opacity="0.65"/>
    <path d="M142,96 C138,76 118,72 104,82 L110,106 C124,108 136,104 142,96 Z" fill="#1E293B"/>
    <!-- Deep chest cavity with sculpted curved ribcage & spine -->
    <path d="M62,108 L116,108 L110,158 L68,158 Z" fill="#05080F" opacity="0.88"/>
    <line x1="89" y1="106" x2="89" y2="156" stroke="#94A3B8" stroke-width="4" opacity="0.72"/>
    <path d="M66,118 Q89,110 112,118 M67,130 Q89,122 111,130 M70,142 Q89,135 108,142 M74,152 Q89,147 104,152" fill="none" stroke="#CBD5E1" stroke-width="3.2" stroke-linecap="round" opacity="0.78"/>
    <!-- Sculpted 3/4 anatomical cranium & sharp cheekbones -->
    <path d="M56,66 C56,34 120,34 120,66 C120,84 110,92 106,102 L103,122 L88,128 L72,122 L68,102 C64,92 56,84 56,66 Z" fill="url(#skBone)"/>
    <path d="M88,36 C110,36 120,50 120,66 C120,84 110,92 106,102 L103,122 L88,128 Z" fill="#0F172A" opacity="0.4"/>
    <!-- Battle fracture across brow & temple -->
    <path d="M78,40 L84,54 L79,61 L83,66" fill="none" stroke="#1E293B" stroke-width="1.4"/>
    <!-- Sunken orbital sockets + blazing crimson necromantic soul-fire -->
    <ellipse cx="74" cy="77" rx="14" ry="9" fill="url(#skSoulGlow)"/>
    <ellipse cx="104" cy="77" rx="14" ry="9" fill="url(#skSoulGlow)"/>
    <polygon points="62,68 83,74 79,86 65,83" fill="#05080F"/>
    <polygon points="114,68 94,74 98,86 111,83" fill="#05080F"/>
    <polygon points="68,75 79,77 75,80 69,78" fill="#EF4444"/>
    <polygon points="109,75 98,77 102,80 108,78" fill="#EF4444"/>
    <circle cx="74" cy="77" r="2.1" fill="#FEF08A"/>
    <circle cx="103" cy="77" r="2.1" fill="#FEF08A"/>
    <!-- Nasal cavity & clenched serrated jaw -->
    <polygon points="89,85 84,98 94,98" fill="#05080F"/>
    <path d="M72,107 L104,107 L102,120 L74,120 Z" fill="#090D16"/>
    <path d="M76,107 L76,120 M82,107 L82,120 M88,107 L88,120 M94,107 L94,120 M100,107 L100,120" stroke="#E2E8F0" stroke-width="2.1"/>`
  ),

  // 5. Ironclad Dread Knight (Wave 5 Elite): towering 3/4 dark-fantasy obsidian-cobalt juggernaut, serrated war-horns, frost-fire T-visor, gilded fortress plate
  elite: wrapSvg(
    '0 0 180 180',
    `<defs>
      <linearGradient id="elArmorLit" x1="0.1" y1="0" x2="0.9" y2="1">
        <stop offset="0%" stop-color="#64748B"/>
        <stop offset="30%" stop-color="#1E3A5F"/>
        <stop offset="68%" stop-color="#0F172A"/>
        <stop offset="100%" stop-color="#050812"/>
      </linearGradient>
      <linearGradient id="elArmorDark" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#1E293B"/>
        <stop offset="55%" stop-color="#0B111E"/>
        <stop offset="100%" stop-color="#04060B"/>
      </linearGradient>
      <linearGradient id="elBronze" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#FEF3C7"/>
        <stop offset="40%" stop-color="#C59B49"/>
        <stop offset="82%" stop-color="#6B4F28"/>
        <stop offset="100%" stop-color="#2B1A08"/>
      </linearGradient>
      <linearGradient id="elHorn" x1="0.1" y1="0.9" x2="0.9" y2="0.05">
        <stop offset="0%" stop-color="#18181B"/>
        <stop offset="46%" stop-color="#52525B"/>
        <stop offset="82%" stop-color="#CBD5E1"/>
        <stop offset="100%" stop-color="#FDE68A"/>
      </linearGradient>
    </defs>
    <!-- Tattered dark-navy war cape -->
    <path d="M40,86 L140,86 L160,168 L90,162 L20,168 Z" fill="#0B1324"/>
    <!-- Massive fortress plate cuirass -->
    <path d="M44,92 L136,92 L126,166 L90,174 L54,166 Z" fill="url(#elArmorLit)"/>
    <path d="M90,92 L136,92 L126,166 L90,174 Z" fill="url(#elArmorDark)" opacity="0.65"/>
    <path d="M52,114 L90,124 L128,114" fill="none" stroke="#050812" stroke-width="2.4"/>
    <path d="M54,115 L90,125 L126,115" fill="none" stroke="#38BDF8" stroke-width="1" opacity="0.55"/>
    <path d="M90,96 L90,168" stroke="url(#elBronze)" stroke-width="3"/>
    <!-- Glowing frost-rune core on chest -->
    <polygon points="90,118 100,130 90,142 80,130" fill="#0284C7" stroke="#BAE6FD" stroke-width="1.4"/>
    <polygon points="90,123 95,130 90,137 85,130" fill="#E0F2FE"/>
    <!-- Towering spiked layered dread pauldrons -->
    <path d="M12,134 C16,90 42,76 70,88 L64,140 C44,142 24,140 12,134 Z" fill="url(#elArmorLit)"/>
    <path d="M168,134 C164,90 138,76 110,88 L116,140 C136,142 156,140 168,134 Z" fill="url(#elArmorDark)"/>
    <path d="M16,130 C22,94 42,82 66,90" fill="none" stroke="#67E8F9" stroke-width="1.8" opacity="0.85"/>
    <path d="M164,130 C158,94 138,82 114,90" fill="none" stroke="#FDE68A" stroke-width="1.5" opacity="0.72"/>
    <polygon points="16,96 4,76 34,86" fill="url(#elHorn)"/>
    <polygon points="164,96 176,76 146,86" fill="url(#elHorn)"/>
    <!-- Sweeping serrated obsidian war-horns -->
    <path d="M56,58 C26,44 16,22 26,6 C36,24 50,36 68,44 Z" fill="url(#elHorn)"/>
    <path d="M124,58 C154,44 164,22 154,6 C144,24 130,36 112,44 Z" fill="url(#elHorn)"/>
    <path d="M26,8 C36,24 48,34 64,42" fill="none" stroke="#E0F2FE" stroke-width="1.3" opacity="0.82"/>
    <path d="M154,8 C144,24 132,34 116,42" fill="none" stroke="#FDE68A" stroke-width="1.2" opacity="0.72"/>
    <!-- Angular Gothic dread-knight horned greathelm -->
    <path d="M56,44 L90,22 L124,44 L122,102 L90,122 L58,102 Z" fill="url(#elArmorLit)"/>
    <path d="M90,22 L124,44 L122,102 L90,122 Z" fill="url(#elArmorDark)" opacity="0.58"/>
    <path d="M58,45 L90,25 L122,45" fill="none" stroke="url(#elBronze)" stroke-width="2.6"/>
    <polygon points="90,26 95,58 90,66 85,58" fill="url(#elBronze)"/>
    <!-- Deep recessed T-visor & blazing frost-cyan eyes -->
    <path d="M62,68 L90,74 L118,68 L112,86 L94,90 L94,110 L86,110 L86,90 L68,86 Z" fill="#03050B"/>
    <polygon points="67,73 85,78 83,82 70,79" fill="#38BDF8"/>
    <polygon points="69,74.5 82,78 81,79.8 71,77.2" fill="#FFFFFF"/>
    <polygon points="113,73 95,78 97,82 110,79" fill="#38BDF8"/>
    <polygon points="111,74.5 98,78 99,79.8 109,77.2" fill="#FFFFFF"/>`
  ),

  // 6. Shadow Twinblade Assassin: 3/4 crouched dark-fantasy phantom, layered obsidian-indigo cowl, face-guard, twin curved spectral fang-blades
  assassin: wrapSvg(
    '0 0 180 180',
    `<defs>
      <linearGradient id="asCloak" x1="0.1" y1="0" x2="0.9" y2="1">
        <stop offset="0%" stop-color="#3B1D5E"/>
        <stop offset="44%" stop-color="#1A0B2E"/>
        <stop offset="84%" stop-color="#0C0518"/>
        <stop offset="100%" stop-color="#05020A"/>
      </linearGradient>
      <linearGradient id="asBlade" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#F8FAFC"/>
        <stop offset="44%" stop-color="#94A3B8"/>
        <stop offset="82%" stop-color="#334155"/>
        <stop offset="100%" stop-color="#0F172A"/>
      </linearGradient>
      <linearGradient id="asLeather" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#334155"/>
        <stop offset="55%" stop-color="#1E1B2E"/>
        <stop offset="100%" stop-color="#090712"/>
      </linearGradient>
      <radialGradient id="asGlow" cx="50%" cy="46%" r="52%">
        <stop offset="0%" stop-color="#A855F7" stop-opacity="0.24"/>
        <stop offset="65%" stop-color="#581C87" stop-opacity="0.08"/>
        <stop offset="100%" stop-color="#05020A" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <ellipse cx="90" cy="96" rx="70" ry="60" fill="url(#asGlow)"/>
    <!-- Twin curved wicked fang-blades held in dynamic battle sweep -->
    <path d="M12,146 C44,102 92,62 158,20 C124,66 80,108 26,154 Z" fill="url(#asBlade)"/>
    <path d="M168,146 C136,102 88,62 22,20 C56,66 100,108 154,154 Z" fill="url(#asBlade)"/>
    <path d="M18,144 C50,102 96,62 155,22" fill="none" stroke="#E879F9" stroke-width="1.5" opacity="0.82"/>
    <path d="M162,144 C130,102 84,62 25,22" fill="none" stroke="#67E8F9" stroke-width="1.4" opacity="0.72"/>
    <!-- Billowing tattered shadow mantle & layered cowl -->
    <path d="M90,14 L138,76 L146,164 C124,170 108,156 90,166 C72,156 56,170 34,164 L42,76 Z" fill="url(#asCloak)"/>
    <path d="M90,14 L138,76 L146,164 L90,166 Z" fill="#05020A" opacity="0.54"/>
    <path d="M90,16 L44,76 L36,160" fill="none" stroke="#C084FC" stroke-width="1.5" opacity="0.72"/>
    <path d="M90,16 L136,76 L144,160" fill="none" stroke="#F472B6" stroke-width="1.2" opacity="0.48"/>
    <!-- Layered brigandine leather chest straps & bronze clasp -->
    <path d="M56,106 L124,106 L118,156 L62,156 Z" fill="url(#asLeather)"/>
    <path d="M58,112 L120,146 M122,112 L60,146" stroke="#475569" stroke-width="4.5" opacity="0.82"/>
    <polygon points="90,121 98,129 90,137 82,129" fill="#C59B49" stroke="#090712" stroke-width="1.3"/>
    <!-- Deep abyssal hood cavity & glowing razor amethyst predator slits -->
    <path d="M60,68 C62,44 118,44 120,68 L114,110 L90,120 L66,110 Z" fill="#040208"/>
    <polygon points="65,76 84,83 70,86" fill="#E879F9"/>
    <polygon points="68,77.8 81,82.4 71,84.2" fill="#FFFFFF"/>
    <polygon points="115,76 96,83 110,86" fill="#E879F9"/>
    <polygon points="112,77.8 99,82.4 109,84.2" fill="#FFFFFF"/>
    <!-- Armored shadow face-mask & draped scarf collar -->
    <path d="M54,96 Q90,86 126,96 L120,124 Q90,134 60,124 Z" fill="#1E0B36"/>
    <path d="M56,100 Q90,92 124,100" fill="none" stroke="#A855F7" stroke-width="1.4" opacity="0.72"/>
    <path d="M64,112 L90,118 L116,112" fill="none" stroke="#090712" stroke-width="2"/>`
  ),

  // 7. Berserk Molten War-Cleaver Ogre (狂暴食人魔): stronger rim-light on horned iron pauldrons & massive jaw, glowing molten runes on heavy war-cleaver
  ogre: wrapSvg(
    '0 0 180 180',
    `<defs>
      <radialGradient id="ogAura" cx="50%" cy="54%" r="52%">
        <stop offset="0%" stop-color="#EA580C" stop-opacity="0.28"/>
        <stop offset="56%" stop-color="#7F1D1D" stop-opacity="0.12"/>
        <stop offset="100%" stop-color="#090303" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="ogBasalt" cx="38%" cy="32%" r="72%">
        <stop offset="0%" stop-color="#6B2B1E"/>
        <stop offset="46%" stop-color="#2D130F"/>
        <stop offset="82%" stop-color="#140908"/>
        <stop offset="100%" stop-color="#080404"/>
      </radialGradient>
      <linearGradient id="ogIron" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#E2E8F0"/>
        <stop offset="36%" stop-color="#475569"/>
        <stop offset="76%" stop-color="#1E293B"/>
        <stop offset="100%" stop-color="#090D16"/>
      </linearGradient>
      <linearGradient id="ogCleaver" x1="0" y1="0" x2="1" y2="0.8">
        <stop offset="0%" stop-color="#F8FAFC"/>
        <stop offset="28%" stop-color="#94A3B8"/>
        <stop offset="66%" stop-color="#334155"/>
        <stop offset="100%" stop-color="#0F172A"/>
      </linearGradient>
      <linearGradient id="ogHorn" x1="0" y1="1" x2="0.8" y2="0">
        <stop offset="0%" stop-color="#1C1917"/>
        <stop offset="52%" stop-color="#A8A29E"/>
        <stop offset="100%" stop-color="#FEF3C7"/>
      </linearGradient>
    </defs>
    <circle cx="90" cy="96" r="78" fill="url(#ogAura)"/>
    <ellipse cx="90" cy="162" rx="64" ry="10" fill="#060303" opacity="0.88"/>
    <!-- Heavy rune-etched war-cleaver raised behind right shoulder with bright molten runes & steel rim -->
    <line x1="124" y1="154" x2="148" y2="54" stroke="#451A03" stroke-width="7.5" stroke-linecap="round"/>
    <path d="M132,12 L176,22 L172,64 L144,82 L126,64 Z" fill="url(#ogCleaver)" stroke="#090D16" stroke-width="1.3"/>
    <path d="M132,12 L175,22 L171,63" fill="none" stroke="#F8FAFC" stroke-width="1.8" opacity="0.9"/>
    <!-- Glowing molten runes etched into cleaver blade -->
    <path d="M140,26 L160,31 L148,43 L162,48 M142,54 L158,58" fill="none" stroke="#F97316" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M140,26 L160,31 L148,43 L162,48 M142,54 L158,58" fill="none" stroke="#FEF08A" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/>
    <!-- Hulking charred-basalt shoulders & cracked molten torso -->
    <path d="M18,160 L30,88 C50,74 126,74 146,88 L158,160 Z" fill="url(#ogBasalt)"/>
    <path d="M90,78 L146,88 L158,160 L90,160 Z" fill="#080303" opacity="0.46"/>
    <!-- Glowing magma fissures across chest & arms -->
    <path d="M52,110 L68,122 L62,146 M116,104 L102,124 L112,148 M74,104 L90,118 L104,108" fill="none" stroke="#EA580C" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M52,110 L68,122 L62,146 M116,104 L102,124 L112,148 M74,104 L90,118 L104,108" fill="none" stroke="#FEF08A" stroke-width="1.2" stroke-linecap="round"/>
    <!-- Horned iron pauldrons with strong cool/amber rim-lighting -->
    <path d="M18,86 L62,74 L58,116 L18,116 Z" fill="url(#ogIron)" stroke="#0F172A" stroke-width="1.4"/>
    <path d="M20,86 L60,75" fill="none" stroke="#F8FAFC" stroke-width="2" opacity="0.88"/>
    <polygon points="14,82 34,58 42,86" fill="url(#ogHorn)"/>
    <path d="M15,80 L33,60" fill="none" stroke="#FEF3C7" stroke-width="1.4" opacity="0.85"/>
    <path d="M118,76 L156,86 L156,114 L122,114 Z" fill="url(#ogIron)" stroke="#0F172A" stroke-width="1.3"/>
    <path d="M120,77 L154,86" fill="none" stroke="#FB923C" stroke-width="1.7" opacity="0.82"/>
    <path d="M36,104 L142,142 L136,154 L30,116 Z" fill="#1E293B" stroke="#090D16" stroke-width="1.2"/>
    <path d="M36,107 L138,144" stroke="#EAB308" stroke-width="1.8" opacity="0.82"/>
    <!-- Curved jagged war-horns with crisp rim-light -->
    <path d="M48,58 C24,44 18,24 30,10 C40,26 50,36 64,44 Z" fill="url(#ogHorn)"/>
    <path d="M132,58 C156,44 162,24 150,10 C140,26 130,36 116,44 Z" fill="url(#ogHorn)"/>
    <path d="M29,12 C22,26 28,42 46,54 M151,12 C158,26 152,42 134,54" fill="none" stroke="#FEF3C7" stroke-width="1.4" opacity="0.78"/>
    <!-- Heavy angular basalt cranium with magma brow-crack -->
    <path d="M48,60 C56,34 74,26 90,26 C106,26 124,34 132,60 L126,114 L90,132 L54,114 Z" fill="url(#ogBasalt)" stroke="#431407" stroke-width="1.2"/>
    <path d="M52,58 C59,36 75,28 90,28 C105,28 121,36 128,58" fill="none" stroke="#FDBA74" stroke-width="1.5" opacity="0.72"/>
    <path d="M74,34 L82,54 L90,48 L98,58" fill="none" stroke="#F97316" stroke-width="2.2"/>
    <path d="M74,34 L82,54 L90,48 L98,58" fill="none" stroke="#FEF08A" stroke-width="1"/>
    <!-- Deep furrowed brow & furnace-gold eyes -->
    <path d="M54,64 L90,76 L126,64 L120,84 L90,88 L60,84 Z" fill="#090303" opacity="0.9"/>
    <polygon points="60,74 82,80 66,85" fill="#F97316"/>
    <polygon points="64,76 79,80 68,83" fill="#FEF08A"/>
    <polygon points="120,74 98,80 114,85" fill="#F97316"/>
    <polygon points="116,76 101,80 112,83" fill="#FEF08A"/>
    <!-- Massive underbite jaw with strong rim-light & gleaming tusks -->
    <path d="M58,104 Q90,116 122,104 L116,122 Q90,132 64,122 Z" fill="#090303"/>
    <path d="M62,121 Q90,133 118,121" fill="none" stroke="#FDBA74" stroke-width="1.8" opacity="0.82"/>
    <path d="M64,118 L71,92 L79,118 Z" fill="url(#ogHorn)"/>
    <path d="M116,118 L109,92 L101,118 Z" fill="url(#ogHorn)"/>
    <path d="M66,114 L71,94 M114,114 L109,94" fill="none" stroke="#FFFFFF" stroke-width="1.1" opacity="0.75"/>`
  ),

  // 8. Blood-Moon Hooded Scythe Reaper (血月兜帽巨镰死神 - Dedicated Wave 9 Art): crimson eclipse halo, tattered abyssal hood, skeletal iron breastplate, sweeping blood-moon great scythe
  reaper: wrapSvg(
    '0 0 180 180',
    `<defs>
      <radialGradient id="rpMoon" cx="50%" cy="38%" r="44%">
        <stop offset="0%" stop-color="#DC2626" stop-opacity="0.52"/>
        <stop offset="48%" stop-color="#7F1D1D" stop-opacity="0.26"/>
        <stop offset="100%" stop-color="#090205" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="rpShroud" x1="0.1" y1="0" x2="0.9" y2="1">
        <stop offset="0%" stop-color="#3B0A14"/>
        <stop offset="38%" stop-color="#1A060C"/>
        <stop offset="78%" stop-color="#0B0307"/>
        <stop offset="100%" stop-color="#040103"/>
      </linearGradient>
      <linearGradient id="rpScythe" x1="0" y1="0" x2="1" y2="0.7">
        <stop offset="0%" stop-color="#F8FAFC"/>
        <stop offset="32%" stop-color="#94A3B8"/>
        <stop offset="70%" stop-color="#334155"/>
        <stop offset="100%" stop-color="#0F172A"/>
      </linearGradient>
      <linearGradient id="rpBloodEdge" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#FCA5A5"/>
        <stop offset="45%" stop-color="#EF4444"/>
        <stop offset="100%" stop-color="#7F1D1D"/>
      </linearGradient>
    </defs>
    <!-- Blood-Moon crimson eclipse halo behind hood (strictly within 0..180 safe bounds) -->
    <circle cx="90" cy="74" r="62" fill="url(#rpMoon)"/>
    <circle cx="90" cy="58" r="34" fill="#450A0A" opacity="0.48"/>
    <path d="M60,42 A34,34 0 0,1 120,42" fill="none" stroke="#EF4444" stroke-width="1.6" opacity="0.65"/>
    <ellipse cx="90" cy="162" rx="56" ry="9" fill="#050204" opacity="0.82"/>
    <!-- Sweeping Blood-Moon Great Scythe haft & colossal crescent blade -->
    <line x1="36" y1="162" x2="138" y2="30" stroke="#334155" stroke-width="5.2" stroke-linecap="round"/>
    <line x1="37" y1="161" x2="137" y2="31" stroke="#94A3B8" stroke-width="1.2" opacity="0.6"/>
    <!-- Crescent scythe blade sweeping left across the moon -->
    <path d="M138,28 C104,12 54,18 14,52 C52,35 94,35 126,48 Z" fill="url(#rpScythe)"/>
    <path d="M138,28 C104,15 58,22 18,50" fill="none" stroke="url(#rpBloodEdge)" stroke-width="2.4" opacity="0.92"/>
    <path d="M22,48 C56,33 94,33 124,45" fill="none" stroke="#F8FAFC" stroke-width="1.1" opacity="0.72"/>
    <!-- Billowing tattered obsidian-crimson reaper shroud -->
    <path d="M54,74 L126,74 L146,162 L118,150 L98,166 L80,152 L60,166 L34,158 Z" fill="url(#rpShroud)"/>
    <path d="M54,74 L40,154 M126,74 L142,158" stroke="#991B1B" stroke-width="1.3" opacity="0.58"/>
    <!-- Skeletal iron pauldrons & crimson-runed rib breastplate -->
    <path d="M40,78 L72,70 L68,98 L36,96 Z" fill="#1E293B" stroke="#991B1B" stroke-width="1.2"/>
    <path d="M140,78 L108,70 L112,98 L144,96 Z" fill="#1E293B" stroke="#991B1B" stroke-width="1.2"/>
    <path d="M72,88 L108,88 L102,132 L90,142 L78,132 Z" fill="#0F172A" stroke="#475569" stroke-width="1.1"/>
    <path d="M76,98 L104,98 M78,108 L102,108 M80,118 L100,118" stroke="#CBD5E1" stroke-width="2" opacity="0.72"/>
    <polygon points="90,94 96,108 90,122 84,108" fill="#DC2626"/>
    <polygon points="90,99 93,108 90,117 87,108" fill="#FCA5A5"/>
    <!-- Deep pointed Blood-Moon hood casting abyssal void over face -->
    <path d="M50,74 C54,34 72,18 90,16 C108,18 126,34 130,74 C114,56 102,52 90,56 C78,52 66,56 50,74 Z" fill="url(#rpShroud)"/>
    <path d="M52,70 C58,36 74,20 90,18" fill="none" stroke="#EF4444" stroke-width="1.5" opacity="0.75"/>
    <path d="M90,18 C106,20 122,36 128,70" fill="none" stroke="#94A3B8" stroke-width="1.1" opacity="0.45"/>
    <!-- Void face & haunting pale skull jaw + blazing blood-crimson eyes -->
    <ellipse cx="90" cy="64" rx="22" ry="24" fill="#040103"/>
    <path d="M78,76 L90,84 L102,76 L98,86 L90,90 L82,86 Z" fill="#CBD5E1" opacity="0.82"/>
    <polygon points="73,60 86,65 76,68" fill="#EF4444"/>
    <polygon points="107,60 94,65 104,68" fill="#EF4444"/>
    <circle cx="80" cy="64" r="1.8" fill="#FEF08A"/>
    <circle cx="100" cy="64" r="1.8" fill="#FEF08A"/>`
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

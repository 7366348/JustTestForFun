export const MAX_TIER = 3;

export const ITEM_CATEGORIES = {
  WEAPON: 'weapon',
  ARMOR: 'armor',
  SUPPORT: 'support',
};

export const ITEMS = {
  short_sword: {
    id: 'short_sword',
    name: '短剑',
    category: ITEM_CATEGORIES.WEAPON,
    width: 1,
    height: 1,
    cooldown: 1.8,
    cost: 4,
    damage: [7, 14, 26],
    critChance: 0.1,
    color: '#60a5fa',
    accent: '#dbeafe',
    shortDesc: '1×1 轻快斩击',
    desc: 'CD 1.8s，快速攻击敌人，适合搭配磨刀石与沙漏。',
  },
  greatsword: {
    id: 'greatsword',
    name: '巨剑',
    category: ITEM_CATEGORIES.WEAPON,
    width: 1,
    height: 3,
    cooldown: 3.2,
    cost: 7,
    damage: [18, 34, 62],
    critChance: 0.12,
    armorAdjDamageBonus: 0.25,
    color: '#f97316',
    accent: '#ffedd5',
    shortDesc: '邻接护甲+25%伤',
    desc: 'CD 3.2s，相邻每有 1 件护甲，伤害 +25%。',
  },
  poison_dagger: {
    id: 'poison_dagger',
    name: '剧毒匕首',
    category: ITEM_CATEGORIES.WEAPON,
    width: 1,
    height: 2,
    cooldown: 2.0,
    cost: 5,
    damage: [4, 8, 15],
    poisonStacks: [3, 6, 11],
    critChance: 0.1,
    color: '#22c55e',
    accent: '#dcfce7',
    shortDesc: '攻击叠加中毒',
    desc: 'CD 2.0s，命中叠加中毒，每秒造成毒素伤害。',
  },
  wooden_shield: {
    id: 'wooden_shield',
    name: '木盾',
    category: ITEM_CATEGORIES.ARMOR,
    width: 2,
    height: 1,
    cooldown: 2.5,
    cost: 4,
    shield: [7, 14, 26],
    color: '#d97706',
    accent: '#fef3c7',
    shortDesc: '周期获得护盾',
    desc: 'CD 2.5s，获得护盾抵挡敌人攻击。',
  },
  tower_shield: {
    id: 'tower_shield',
    name: '塔盾',
    category: ITEM_CATEGORIES.ARMOR,
    width: 2,
    height: 2,
    cooldown: 2.5,
    cost: 6,
    shield: [11, 20, 34],
    counterDamage: [4, 8, 15],
    counterShieldRatio: 0.2,
    color: '#38bdf8',
    accent: '#e0f2fe',
    shortDesc: '护盾+邻接武器反伤',
    desc: 'CD 2.5s，获得护盾；相邻武器攻击附带格挡反伤。',
  },
  thornmail: {
    id: 'thornmail',
    name: '荆棘甲',
    category: ITEM_CATEGORIES.ARMOR,
    width: 2,
    height: 2,
    cooldown: null,
    cost: 6,
    thorns: [6, 12, 22],
    color: '#a855f7',
    accent: '#f3e8ff',
    shortDesc: '受击反伤(有盾×2)',
    desc: '被动：受击反伤，自身拥有护盾时反伤翻倍。',
  },
  whetstone: {
    id: 'whetstone',
    name: '磨刀石',
    category: ITEM_CATEGORIES.SUPPORT,
    width: 1,
    height: 1,
    cooldown: null,
    cost: 5,
    damageBonus: [0.35, 0.55, 0.85],
    critBonus: [0.15, 0.25, 0.38],
    color: '#eab308',
    accent: '#fef9c3',
    shortDesc: '十字武器+35%伤/15%暴',
    desc: '被动：十字相邻武器伤害 +35% 且暴击率 +15%（升阶增强）。',
  },
  hourglass: {
    id: 'hourglass',
    name: '沙漏',
    category: ITEM_CATEGORIES.SUPPORT,
    width: 1,
    height: 1,
    cooldown: null,
    cost: 5,
    hasteBonus: [0.3, 0.5, 0.75],
    color: '#06b6d4',
    accent: '#cffafe',
    shortDesc: '左右装备冷却+30%',
    desc: '被动：左右相邻装备冷却速度 +30%（升阶增强）。',
  },
  money_pouch: {
    id: 'money_pouch',
    name: '钱袋',
    category: ITEM_CATEGORIES.SUPPORT,
    width: 1,
    height: 1,
    cooldown: null,
    cost: 4,
    waveGold: [3, 6, 10],
    critStealGold: [1, 2, 4],
    color: '#f59e0b',
    accent: '#fef3c7',
    shortDesc: '每波+3G/邻武器暴击偷金',
    desc: '被动：每波 +3 金币；若相邻有武器，改为每次暴击偷取 1 金币。',
  },
};

export const ITEM_LIST = Object.values(ITEMS);

export function getItemDef(itemId) {
  const def = ITEMS[itemId];
  if (!def) {
    throw new Error(`Unknown itemId: ${itemId}`);
  }
  return def;
}

export function getTierValue(arr, tier = 1) {
  const idx = Math.max(0, Math.min(arr.length - 1, tier - 1));
  return arr[idx];
}

export function getItemDimensions(itemId, rotated = false) {
  const def = getItemDef(itemId);
  return rotated
    ? { width: def.height, height: def.width }
    : { width: def.width, height: def.height };
}

export function getItemSellPrice(itemId, tier = 1) {
  const def = getItemDef(itemId);
  const multiplier = tier === 1 ? 1 : tier === 2 ? 2 : 4;
  return Math.max(1, Math.floor((def.cost * multiplier) / 2));
}

export function getItemShortDesc(itemId, tier = 1) {
  const def = getItemDef(itemId);
  switch (def.id) {
    case 'short_sword':
      return `1×1 伤${getTierValue(def.damage, tier)} · 轻快斩击`;
    case 'greatsword':
      return `伤${getTierValue(def.damage, tier)} · 邻甲+25%`;
    case 'poison_dagger':
      return `伤${getTierValue(def.damage, tier)} · 叠毒${getTierValue(def.poisonStacks, tier)}层`;
    case 'wooden_shield':
      return `护盾+${getTierValue(def.shield, tier)} · CD ${def.cooldown}s`;
    case 'tower_shield':
      return `盾+${getTierValue(def.shield, tier)} · 邻武反伤${getTierValue(def.counterDamage, tier)}`;
    case 'thornmail':
      return `反伤${getTierValue(def.thorns, tier)}(有盾×2)`;
    case 'whetstone': {
      const dmgPct = Math.round(getTierValue(def.damageBonus, tier) * 100);
      const critPct = Math.round(getTierValue(def.critBonus, tier) * 100);
      return `十字武器+${dmgPct}%伤/${critPct}%暴`;
    }
    case 'hourglass': {
      const hastePct = Math.round(getTierValue(def.hasteBonus, tier) * 100);
      return `左右装备冷却+${hastePct}%`;
    }
    case 'money_pouch':
      return `每波+${getTierValue(def.waveGold, tier)}G/暴击偷${getTierValue(def.critStealGold, tier)}G`;
    default:
      return def.shortDesc;
  }
}

export function getItemDesc(itemId, tier = 1) {
  const def = getItemDef(itemId);
  switch (def.id) {
    case 'short_sword':
      return `CD ${def.cooldown}s，造成 ${getTierValue(def.damage, tier)} 伤害，适合搭配磨刀石与沙漏。`;
    case 'greatsword':
      return `CD ${def.cooldown}s，造成 ${getTierValue(def.damage, tier)} 伤害；相邻每有 1 件护甲，伤害 +25%。`;
    case 'poison_dagger':
      return `CD ${def.cooldown}s，造成 ${getTierValue(def.damage, tier)} 伤害并叠加 ${getTierValue(def.poisonStacks, tier)} 层中毒。`;
    case 'wooden_shield':
      return `CD ${def.cooldown}s，获得 ${getTierValue(def.shield, tier)} 点护盾抵挡敌人攻击。`;
    case 'tower_shield':
      return `CD ${def.cooldown}s，获得 ${getTierValue(def.shield, tier)} 点护盾；相邻武器攻击附带 ${getTierValue(def.counterDamage, tier)} 格挡反伤。`;
    case 'thornmail':
      return `被动：受击反伤 ${getTierValue(def.thorns, tier)} 点，自身拥有护盾时反伤翻倍。`;
    case 'whetstone': {
      const dmgPct = Math.round(getTierValue(def.damageBonus, tier) * 100);
      const critPct = Math.round(getTierValue(def.critBonus, tier) * 100);
      return `被动：十字相邻武器伤害 +${dmgPct}% 且暴击率 +${critPct}%。`;
    }
    case 'hourglass': {
      const hastePct = Math.round(getTierValue(def.hasteBonus, tier) * 100);
      return `被动：左右相邻装备冷却速度 +${hastePct}%。`;
    }
    case 'money_pouch':
      return `被动：每波 +${getTierValue(def.waveGold, tier)} 金币；若相邻有武器，改为每次暴击偷取 ${getTierValue(def.critStealGold, tier)} 金币。`;
    default:
      return def.desc;
  }
}

export const RELICS = [
  {
    id: 'keen_edge',
    name: '致命锋芒',
    desc: '所有武器伤害 +20%，暴击率 +10%',
    color: '#facc15',
    apply(mods) {
      mods.damageBonus += 0.2;
      mods.critBonus += 0.1;
    },
  },
  {
    id: 'chronos_gear',
    name: '时之齿轮',
    desc: '所有装备冷却速度 +20%',
    color: '#22d3ee',
    apply(mods) {
      mods.hasteBonus += 0.2;
    },
  },
  {
    id: 'iron_bastion',
    name: '钢铁壁垒',
    desc: '所有护盾获取 +30%，开战获得 15 护盾',
    color: '#38bdf8',
    apply(mods) {
      mods.shieldBonus += 0.3;
      mods.startShield += 15;
    },
  },
  {
    id: 'venom_flask',
    name: '剧毒瓶',
    desc: '剧毒匕首附加中毒 +2 层，毒素伤害 +25%',
    color: '#22c55e',
    apply(mods) {
      mods.poisonBonus += 2;
      mods.poisonDamageMult += 0.25;
    },
  },
  {
    id: 'spiked_carapace',
    name: '尖刺甲壳',
    desc: '荆棘反伤 +5，开战获得 10 护盾',
    color: '#a855f7',
    apply(mods) {
      mods.thornsBonus += 5;
      mods.startShield += 10;
    },
  },
  {
    id: 'blood_chalice',
    name: '生命圣杯',
    desc: '最大生命 +20，立即回复 20 生命，每波胜利回 8 血',
    color: '#f43f5e',
    apply(mods, state) {
      mods.waveHeal += 8;
      if (state) {
        state.maxHp += 20;
        state.hp = Math.min(state.maxHp, state.hp + 20);
      }
    },
  },
  {
    id: 'golden_compass',
    name: '黄金罗盘',
    desc: '立即获得 10 金币，每波额外 +4 金币',
    color: '#f59e0b',
    apply(mods, state) {
      mods.waveGoldBonus += 4;
      if (state) {
        state.gold += 10;
      }
    },
  },
  {
    id: 'berserk_crit',
    name: '狂战士印记',
    desc: '暴击伤害倍率由 1.75× 提升至 2.25×，暴击率 +8%',
    color: '#fb923c',
    apply(mods) {
      mods.critMultiplier += 0.5;
      mods.critBonus += 0.08;
    },
  },
];

export function createRelicMods() {
  return {
    damageBonus: 0,
    critBonus: 0,
    critMultiplier: 1.75,
    hasteBonus: 0,
    shieldBonus: 0,
    startShield: 0,
    poisonBonus: 0,
    poisonDamageMult: 1,
    thornsBonus: 0,
    waveHeal: 0,
    waveGoldBonus: 0,
  };
}

export function rollRelicChoices(ownedRelicIds = [], rng = Math.random, count = 3) {
  const pool = RELICS.filter((r) => !ownedRelicIds.includes(r.id));
  const source = pool.length >= count ? [...pool] : [...RELICS];
  const choices = [];
  while (choices.length < count && source.length > 0) {
    const idx = Math.floor(rng() * source.length);
    choices.push(source.splice(idx, 1)[0]);
  }
  return choices;
}

export const TOTAL_WAVES = 10;

export function getWaveGoldReward(wave) {
  return 8 + wave;
}

export function isRelicWave(wave) {
  return wave === 3 || wave === 6 || wave === 9;
}

const WAVE_DEFINITIONS = [
  {
    wave: 1,
    title: '林地史莱姆',
    type: 'normal',
    enemies: [
      { id: 'slime', name: '青苔史莱姆', maxHp: 25, attack: 5, cooldown: 2.6, shield: 0, kind: 'slime' },
    ],
  },
  {
    wave: 2,
    title: '哥布林斥候',
    type: 'normal',
    enemies: [
      { id: 'goblin', name: '哥布林斥候', maxHp: 42, attack: 7, cooldown: 2.3, shield: 0, kind: 'goblin' },
    ],
  },
  {
    wave: 3,
    title: '狂躁野猪',
    type: 'normal',
    enemies: [
      { id: 'boar', name: '铁牙野猪', maxHp: 62, attack: 9, cooldown: 2.4, shield: 0, kind: 'beast' },
    ],
  },
  {
    wave: 4,
    title: '骷髅剑士',
    type: 'normal',
    enemies: [
      { id: 'skeleton', name: '骷髅剑士', maxHp: 80, attack: 11, cooldown: 2.2, shield: 0, kind: 'skeleton' },
    ],
  },
  {
    wave: 5,
    title: '精英 · 铁壁骑士',
    type: 'elite',
    enemies: [
      {
        id: 'elite_knight',
        name: '铁壁骑士',
        maxHp: 160,
        attack: 13,
        cooldown: 2.5,
        shield: 30,
        shieldPerAttack: 10,
        kind: 'elite',
      },
    ],
  },
  {
    wave: 6,
    title: '暗影双刃',
    type: 'dual',
    enemies: [
      { id: 'assassin_a', name: '暗影刺客', maxHp: 95, attack: 10, cooldown: 2.0, shield: 0, kind: 'assassin' },
      { id: 'assassin_b', name: '暗影弓手', maxHp: 85, attack: 9, cooldown: 2.4, shield: 0, kind: 'assassin' },
    ],
  },
  {
    wave: 7,
    title: '狂暴食人魔',
    type: 'heavy',
    enemies: [
      { id: 'ogre', name: '重锤食人魔', maxHp: 210, attack: 19, cooldown: 2.9, shield: 0, kind: 'ogre' },
    ],
  },
  {
    wave: 8,
    title: '双生魔像',
    type: 'dual',
    enemies: [
      { id: 'golem_a', name: '黑曜魔像', maxHp: 135, attack: 13, cooldown: 2.6, shield: 18, kind: 'elite' },
      { id: 'golem_b', name: '熔岩魔像', maxHp: 125, attack: 14, cooldown: 2.4, shield: 0, kind: 'ogre' },
    ],
  },
  {
    wave: 9,
    title: '血月死神',
    type: 'heavy',
    enemies: [
      { id: 'reaper', name: '血月死神', maxHp: 280, attack: 22, cooldown: 2.3, shield: 15, kind: 'skeleton' },
    ],
  },
  {
    wave: 10,
    title: '关底 Boss · 猩红魔龙',
    type: 'boss',
    enemies: [
      {
        id: 'crimson_boss',
        name: '猩红魔龙',
        maxHp: 420,
        attack: 18,
        cooldown: 2.4,
        shield: 25,
        enrageInterval: 7.5,
        enrageAttackGain: 6,
        kind: 'boss',
      },
    ],
  },
];

export function getWaveDefinition(wave) {
  const clamped = Math.max(1, Math.min(TOTAL_WAVES, wave));
  const def = WAVE_DEFINITIONS[clamped - 1];
  return {
    ...def,
    enemies: def.enemies.map((e, idx) => ({
      ...e,
      uid: `${def.wave}_${idx}_${e.id}`,
      hp: e.maxHp,
      poison: 0,
      cdProgress: 0,
      enrageTimer: 0,
      enrageStacks: 0,
    })),
  };
}

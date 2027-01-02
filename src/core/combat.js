import { ITEM_CATEGORIES } from './items.js';
import { computeSynergies } from './synergy.js';
import { getWaveDefinition } from './waves.js';

function applyDamageToEnemy(enemy, rawDamage, { pierceShield = false } = {}) {
  let remaining = Math.max(0, Math.round(rawDamage));
  let shieldAbsorbed = 0;
  if (!pierceShield && enemy.shield > 0) {
    shieldAbsorbed = Math.min(enemy.shield, remaining);
    enemy.shield -= shieldAbsorbed;
    remaining -= shieldAbsorbed;
  }
  const hpLost = Math.min(enemy.hp, remaining);
  enemy.hp = Math.max(0, enemy.hp - hpLost);
  return { hpLost, shieldAbsorbed, totalDealt: hpLost + shieldAbsorbed };
}

export function createCombatState({
  grid,
  wave,
  playerHp,
  playerMaxHp,
  relicMods = {},
  rng = Math.random,
  customWaveDef = null,
}) {
  const waveDef = customWaveDef || getWaveDefinition(wave);
  const { statsById, links } = computeSynergies(grid, relicMods);

  const itemStates = grid.items.map((item) => {
    const stats = statsById.get(item.instanceId);
    return {
      instanceId: item.instanceId,
      itemId: item.itemId,
      tier: item.tier,
      stats,
      cdTimer: 0,
      cdProgress: 0,
      flashTimer: 0,
    };
  });

  let totalThorns = relicMods.thornsBonus || 0;
  let totalCritStealGold = 0;
  let totalWaveGold = 0;

  for (const st of itemStates) {
    if (st.stats.thorns > 0) totalThorns += st.stats.thorns;
    if (st.stats.moneyPouchMode === 'crit_steal') {
      totalCritStealGold += st.stats.critStealGold;
    } else if (st.stats.moneyPouchMode === 'wave_gold') {
      totalWaveGold += st.stats.waveGold;
    }
  }

  return {
    wave,
    waveTitle: waveDef.title,
    waveType: waveDef.type,
    status: 'running', // 'running' | 'victory' | 'defeat'
    elapsed: 0,
    poisonTickTimer: 0,
    rng,
    relicMods,
    links,
    player: {
      hp: playerHp,
      maxHp: playerMaxHp,
      shield: relicMods.startShield || 0,
      totalThorns,
      hitFlash: 0,
    },
    enemies: waveDef.enemies.map((e) => ({
      ...e,
      hitFlash: 0,
    })),
    itemStates,
    totalCritStealGold,
    totalWaveGold,
    goldStolen: 0,
    totalDamageDealt: 0,
    stats: {
      totalDamageDealt: 0,
      critCount: 0,
      hitCount: 0,
      shieldGained: relicMods.startShield || 0,
      poisonDamage: 0,
      thornsDamage: 0,
      counterDamage: 0,
      damageTaken: 0,
      goldStolen: 0,
    },
    events: [],
  };
}

function pickTargetEnemy(enemies) {
  return enemies.find((e) => e.hp > 0) || null;
}

export function stepCombat(combat, rawDt) {
  if (combat.status !== 'running') {
    return [];
  }

  const dt = Math.min(0.1, Math.max(0, rawDt));
  combat.elapsed += dt;
  const stepEvents = [];

  const pushEvent = (evt) => {
    stepEvents.push(evt);
    combat.events.push(evt);
  };

  if (combat.player.hitFlash > 0) {
    combat.player.hitFlash = Math.max(0, combat.player.hitFlash - dt);
  }
  for (const enemy of combat.enemies) {
    if (enemy.hitFlash > 0) {
      enemy.hitFlash = Math.max(0, enemy.hitFlash - dt);
    }
  }

  // 1. Update player items CD & trigger active effects
  for (const itemState of combat.itemStates) {
    if (itemState.flashTimer > 0) {
      itemState.flashTimer = Math.max(0, itemState.flashTimer - dt);
    }

    const { stats } = itemState;
    if (!stats.effectiveCooldown) continue;

    itemState.cdTimer += dt;
    itemState.cdProgress = Math.min(1, itemState.cdTimer / stats.effectiveCooldown);

    if (itemState.cdTimer >= stats.effectiveCooldown) {
      itemState.cdTimer -= stats.effectiveCooldown;
      itemState.cdProgress = Math.min(1, itemState.cdTimer / stats.effectiveCooldown);
      itemState.flashTimer = 0.25;

      // Weapon attack
      if (stats.category === ITEM_CATEGORIES.WEAPON && stats.damage > 0) {
        const target = pickTargetEnemy(combat.enemies);
        if (target) {
          const isCrit = combat.rng() < stats.critChance;
          const critMult = combat.relicMods.critMultiplier || 1.75;
          const finalDamage = isCrit
            ? Math.round(stats.damage * critMult)
            : stats.damage;

          const res = applyDamageToEnemy(target, finalDamage);
          target.hitFlash = 0.2;
          combat.totalDamageDealt += res.totalDealt;
          combat.stats.totalDamageDealt += res.totalDealt;
          combat.stats.hitCount += 1;
          if (isCrit) combat.stats.critCount += 1;

          pushEvent({
            type: isCrit ? 'crit' : 'damage',
            sourceItemId: itemState.instanceId,
            itemId: itemState.itemId,
            targetUid: target.uid,
            amount: finalDamage,
            isCrit,
          });

          // Poison application
          if (stats.poisonStacks > 0 && target.hp > 0) {
            target.poison += stats.poisonStacks;
            pushEvent({
              type: 'poison_apply',
              sourceItemId: itemState.instanceId,
              targetUid: target.uid,
              stacks: stats.poisonStacks,
            });
          }

          // Money Pouch crit gold steal
          if (isCrit && combat.totalCritStealGold > 0) {
            combat.goldStolen += combat.totalCritStealGold;
            combat.stats.goldStolen += combat.totalCritStealGold;
            pushEvent({
              type: 'gold_steal',
              amount: combat.totalCritStealGold,
              targetUid: target.uid,
            });
          }

          // Tower Shield adjacent weapon block-counter damage
          if (stats.blockCounterFlat > 0 && target.hp > 0) {
            const counterDmg = Math.round(
              stats.blockCounterFlat +
                combat.player.shield * stats.blockCounterShieldRatio
            );
            const cRes = applyDamageToEnemy(target, counterDmg);
            combat.totalDamageDealt += cRes.totalDealt;
            combat.stats.totalDamageDealt += cRes.totalDealt;
            combat.stats.counterDamage += cRes.totalDealt;
            pushEvent({
              type: 'counter',
              sourceItemId: itemState.instanceId,
              targetUid: target.uid,
              amount: counterDmg,
            });
          }
        }
      }

      // Armor shield gain
      if (stats.shield > 0) {
        combat.player.shield += stats.shield;
        combat.stats.shieldGained += stats.shield;
        pushEvent({
          type: 'shield',
          sourceItemId: itemState.instanceId,
          amount: stats.shield,
        });
      }
    }
  }

  // 2. Poison periodic tick (every 1.0s)
  combat.poisonTickTimer += dt;
  if (combat.poisonTickTimer >= 1.0) {
    combat.poisonTickTimer -= 1.0;
    const poisonMult = combat.relicMods.poisonDamageMult || 1;
    for (const enemy of combat.enemies) {
      if (enemy.hp <= 0 || enemy.poison <= 0) continue;
      const poisonDmg = Math.max(1, Math.round(enemy.poison * poisonMult));
      const pRes = applyDamageToEnemy(enemy, poisonDmg, { pierceShield: true });
      combat.totalDamageDealt += pRes.totalDealt;
      combat.stats.totalDamageDealt += pRes.totalDealt;
      combat.stats.poisonDamage += pRes.totalDealt;
      enemy.poison = Math.max(0, enemy.poison - 1);
      pushEvent({
        type: 'poison_tick',
        targetUid: enemy.uid,
        amount: poisonDmg,
        remainingStacks: enemy.poison,
      });
    }
  }

  // Check if all enemies defeated before enemy turns
  if (combat.enemies.every((e) => e.hp <= 0)) {
    combat.status = 'victory';
    pushEvent({ type: 'victory' });
    return stepEvents;
  }

  // 3. Enemy actions & Boss periodic enrage
  for (const enemy of combat.enemies) {
    if (enemy.hp <= 0) continue;

    // Boss periodic enrage
    if (enemy.enrageInterval) {
      enemy.enrageTimer += dt;
      if (enemy.enrageTimer + 1e-9 >= enemy.enrageInterval) {
        enemy.enrageTimer = Math.max(0, enemy.enrageTimer - enemy.enrageInterval);
        enemy.enrageStacks += 1;
        enemy.attack += enemy.enrageAttackGain;
        pushEvent({
          type: 'enrage',
          sourceUid: enemy.uid,
          attackGain: enemy.enrageAttackGain,
          stacks: enemy.enrageStacks,
        });
      }
    }

    enemy.cdProgress += dt / enemy.cooldown;
    if (enemy.cdProgress >= 1) {
      enemy.cdProgress -= 1;

      const hadShieldBeforeHit = combat.player.shield > 0;

      // Thornmail reflection on hit (doubled when player has shield)
      if (combat.player.totalThorns > 0) {
        const reflectAmt = hadShieldBeforeHit
          ? combat.player.totalThorns * 2
          : combat.player.totalThorns;
        const tRes = applyDamageToEnemy(enemy, reflectAmt);
        enemy.hitFlash = 0.2;
        combat.totalDamageDealt += tRes.totalDealt;
        combat.stats.totalDamageDealt += tRes.totalDealt;
        combat.stats.thornsDamage += tRes.totalDealt;
        pushEvent({
          type: 'thorns',
          targetUid: enemy.uid,
          amount: reflectAmt,
          doubled: hadShieldBeforeHit,
        });
      }

      // Enemy attack vs player shield/HP
      let incoming = enemy.attack;
      const blocked = Math.min(combat.player.shield, incoming);
      combat.player.shield -= blocked;
      incoming -= blocked;
      combat.player.hp = Math.max(0, combat.player.hp - incoming);
      combat.player.hitFlash = 0.25;
      combat.stats.damageTaken += incoming;

      pushEvent({
        type: 'enemy_attack',
        sourceUid: enemy.uid,
        amount: enemy.attack,
        blocked,
        hpLost: incoming,
      });

      // Elite enemy periodic shield gain
      if (enemy.hp > 0 && enemy.shieldPerAttack) {
        enemy.shield += enemy.shieldPerAttack;
        pushEvent({
          type: 'enemy_shield',
          sourceUid: enemy.uid,
          amount: enemy.shieldPerAttack,
        });
      }

      if (combat.player.hp <= 0) {
        combat.status = 'defeat';
        pushEvent({ type: 'defeat' });
        return stepEvents;
      }
    }
  }

  // Re-check victory in case Thornmail killed the last enemy
  if (combat.enemies.every((e) => e.hp <= 0)) {
    combat.status = 'victory';
    pushEvent({ type: 'victory' });
  }

  return stepEvents;
}

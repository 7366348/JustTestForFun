import { ITEM_LIST, getItemDef } from './items.js';

export const SHOP_SLOTS = 3;
export const REFRESH_COST = 2;
export const MERGE_ASSIST_WEIGHT_BONUS = 0.75;

function getTier2OfferChance(wave) {
  if (wave >= 8) return 0.4;
  if (wave >= 6) return 0.25;
  return 0;
}

function getOfferCost(item, tier) {
  if (tier >= 2) {
    return Math.round(item.cost * 1.7);
  }
  return item.cost;
}

function getWaveItemWeights(wave, ownedItemIds = []) {
  const ownedSet = new Set(Array.isArray(ownedItemIds) ? ownedItemIds : []);
  return ITEM_LIST.map((item) => {
    let weight = 10;
    if (wave <= 2) {
      if (item.id === 'short_sword' || item.id === 'wooden_shield' || item.id === 'whetstone' || item.id === 'money_pouch') {
        weight = 16;
      } else if (item.id === 'greatsword' || item.id === 'thornmail' || item.id === 'tower_shield') {
        weight = 6;
      }
    } else if (wave >= 5) {
      if (item.cost >= 5) weight = 14;
    }
    if (ownedSet.has(item.id)) {
      weight = weight * (1 + MERGE_ASSIST_WEIGHT_BONUS);
    }
    return { item, weight };
  });
}

function pickWeightedItem(weightedPool, rng) {
  const total = weightedPool.reduce((acc, entry) => acc + entry.weight, 0);
  let roll = rng() * total;
  for (const entry of weightedPool) {
    roll -= entry.weight;
    if (roll <= 0) return entry.item;
  }
  return weightedPool[weightedPool.length - 1].item;
}

export function createShop(wave = 1, rng = Math.random, options = {}) {
  const shop = {
    slots: [],
    locked: false,
    nextOfferId: 1,
  };
  rollShopSlots(shop, wave, rng, true, options);
  return shop;
}

export function rollShopSlots(shop, wave = 1, rng = Math.random, force = false, options = {}) {
  if (shop.locked && !force) {
    return shop.slots;
  }
  const ownedItemIds = options?.ownedItemIds || [];
  const weighted = getWaveItemWeights(wave, ownedItemIds);
  const tier2Chance = getTier2OfferChance(wave);
  const pickedIds = new Set();
  const slots = [];

  for (let i = 0; i < SHOP_SLOTS; i += 1) {
    let candidate = pickWeightedItem(weighted, rng);
    let tries = 0;
    while (pickedIds.has(candidate.id) && tries < 6) {
      candidate = pickWeightedItem(weighted, rng);
      tries += 1;
    }
    pickedIds.add(candidate.id);
    const tier = tier2Chance > 0 && rng() < tier2Chance ? 2 : 1;
    slots.push({
      offerId: shop.nextOfferId++,
      itemId: candidate.id,
      tier,
      cost: getOfferCost(candidate, tier),
      sold: false,
    });
  }

  shop.slots = slots;
  return slots;
}

export function getShopOffer(shop, slotIndex) {
  const offer = shop.slots[slotIndex];
  if (!offer || offer.sold) return null;
  return {
    ...offer,
    def: getItemDef(offer.itemId),
  };
}

export function markOfferSold(shop, slotIndex) {
  if (shop.slots[slotIndex]) {
    shop.slots[slotIndex].sold = true;
  }
}

export function toggleShopLock(shop) {
  shop.locked = !shop.locked;
  return shop.locked;
}

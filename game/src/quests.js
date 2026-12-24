// quests.js — the parcel run: five deliveries, one per landmark, in order.
// The route line on the ground and the minimap always points at the next stop.
// Finishing all five ends the run with a results screen.

import { LANDMARKS, ROUTE_STOPS, SHELLS, landmarkById } from './world.js';

export const DELIVERY_RADIUS = 110;

// The five parcels, in delivery order: Harbor, Farm, Shrine, Lighthouse, Market.
export const PARCELS = [
  { id: 1, to: 'harbor',    item: '海鮮便當',   en: 'Seafood bento' },
  { id: 2, to: 'farm',      item: '風車零件',   en: 'Windmill parts' },
  { id: 3, to: 'shrine',    item: '祈福燈籠',   en: 'Prayer lantern' },
  { id: 4, to: 'lighthouse',item: '燈塔燈油',   en: 'Lamp oil' },
  { id: 5, to: 'market',    item: '市集帳本',   en: 'Market ledger' },
];

export function createQuestState() {
  return {
    delivered: 0,          // parcels delivered so far
    shells: 0,             // shells collected
    startTime: null,       // ms timestamp when the run started
    elapsed: 0,            // seconds on the clock
    complete: false,
    completeTime: 0,
    toast: '',             // short banner text
    toastUntil: 0,
    deliveredIds: [],      // landmark ids already served
  };
}

export function nextParcel(quest) {
  return quest.delivered < PARCELS.length ? PARCELS[quest.delivered] : null;
}

export function nextLandmark(quest) {
  const parcel = nextParcel(quest);
  return parcel ? landmarkById(parcel.to) : null;
}

export function showToast(quest, text, seconds) {
  quest.toast = text;
  quest.toastUntil = quest.elapsed + seconds;
}

// Deliver when the courier (on foot or in a car) reaches the next landmark.
// Returns the delivered parcel, or null.
export function tryDeliver(quest, x, y) {
  const parcel = nextParcel(quest);
  if (!parcel) return null;
  const lm = landmarkById(parcel.to);
  if (Math.hypot(x - lm.x, y - lm.y) < DELIVERY_RADIUS) {
    quest.delivered += 1;
    quest.deliveredIds.push(lm.id);
    const done = quest.delivered >= PARCELS.length;
    if (done) {
      quest.complete = true;
      quest.completeTime = quest.elapsed;
      showToast(quest, '全部包裹送達！雲海列島的任務完成了！', 6);
    } else {
      const next = nextParcel(quest);
      const nextLm = landmarkById(next.to);
      showToast(quest, `包裹 ${parcel.id} 已送達 ${lm.name}！下一站：${nextLm.name}`, 4);
    }
    return parcel;
  }
  return null;
}

// Pick up a shell the courier walks or drives over. Returns true on pickup.
export function tryCollectShell(quest, x, y) {
  for (const shell of SHELLS) {
    if (!shell.taken && Math.hypot(x - shell.x, y - shell.y) < 34) {
      shell.taken = true;
      quest.shells += 1;
      return true;
    }
  }
  return false;
}

export function resetShells() {
  for (const shell of SHELLS) shell.taken = false;
}

// Landmarks already served, for the map and HUD checkmarks.
export function isDelivered(quest, landmarkId) {
  return quest.deliveredIds.includes(landmarkId);
}

export { LANDMARKS, ROUTE_STOPS };

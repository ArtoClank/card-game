// deck.js — seeded randomness and deck building. A match deck is two copies
// of every design (48 cards), shuffled with a seed so a game can be replayed
// and screenshots can stage the exact same hands every time.

import { CARD_DESIGNS, makeCard } from "./cards.js";

// Small fast seeded RNG (mulberry32): same seed, same shuffle, everywhere.
export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle(cards, rng) {
  const out = cards.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// One duellist's deck: 48 cards, two of each design.
export function buildDeck(rng) {
  const cards = [];
  for (const design of CARD_DESIGNS) {
    cards.push(makeCard(design));
    cards.push(makeCard(design));
  }
  return shuffle(cards, rng);
}

// Draw up to n cards into a hand (hand cap keeps decisions readable).
export function drawCards(deck, hand, n, handCap = 7) {
  const drawn = [];
  while (drawn.length < n && deck.length > 0 && hand.length < handCap) {
    const card = deck.pop();
    hand.push(card);
    drawn.push(card);
  }
  return drawn;
}

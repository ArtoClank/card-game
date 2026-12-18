// opponent-ai.js — Vesper, the open-hand duellist. She telegraphs her next
// play (card + lane) before you move, and she keeps her word: the whole
// game is reading that intent and deciding whether to counter it, outbid
// it, or concede the lane and sweep elsewhere. Her evaluation weighs lane
// swing, counter bonuses, combo completion, trick value and ember economy,
// with a little seeded noise so she is readable but never a metronome.

import { cardValue, counters } from "./cards.js";
import { laneTotal, canAfford, other } from "./engine.js";

// Score one hypothetical play without mutating the state.
export function evaluatePlay(state, who, card, laneIndex) {
  const lane = state.lanes[laneIndex];
  const mine = laneTotal(state, laneIndex, who);
  const theirs = laneTotal(state, laneIndex, other(who));
  const foeTop = lane[other(who)][lane[other(who)].length - 1];
  let value = card.power;
  if (foeTop && counters(card.suit, foeTop.suit)) value += 3; // counter
  if (lane[who].some((c) => c.suit === card.suit)) value += 2; // resonance pair
  const powers = new Set(lane[who].map((c) => c.power));
  if ((powers.has(card.power - 1) && powers.has(card.power - 2)) ||
      (powers.has(card.power + 1) && powers.has(card.power + 2)) ||
      (powers.has(card.power - 1) && powers.has(card.power + 1))) value += 3; // run
  // Trick worth, in rough power points.
  const trickWorth = {
    surge: mine < theirs ? 3 : 0, anchor: mine >= theirs ? 3 : 0,
    mend: state[who].life < 14 ? 3 : 1, spark: 2, mirror: 2,
    siphon: 2, douse: theirs > 0 ? 3 : 0, kindle: 2, rally: 2,
    thorns: 1, echo: lane[who].length * 2, gambit: 3,
  };
  value += trickWorth[card.trick] ?? 0;
  // Lane context: flipping a lane is worth more than padding a won one,
  // and the last play of the round should never waste a big card.
  const after = mine + value;
  if (mine <= theirs && after > theirs) value += 4;       // takes the lane
  if (mine > theirs) value -= Math.min(3, mine - theirs); // already ahead: save it
  if (theirs - mine > 9) value -= 4;                      // hopeless lane: concede
  value -= card.cost * 0.6;                               // ember is future plays
  return value;
}

// Choose Vesper's telegraphed intent: her best affordable play, or a burn
// of her weakest card when she cannot afford anything worth playing.
export function chooseIntent(state, who = "foe") {
  const side = state[who];
  let best = null;
  for (const card of side.hand) {
    if (!canAfford(state, who, card)) continue;
    for (let lane = 0; lane < 3; lane++) {
      const score = evaluatePlay(state, who, card, lane) + state.rng() * 1.6;
      if (!best || score > best.score) best = { kind: "play", cardId: card.id, lane, score };
    }
  }
  if (!best && side.hand.length) {
    const weakest = side.hand.slice().sort((a, b) => cardValue(a) - cardValue(b))[0];
    best = { kind: "burn", cardId: weakest.id, lane: -1, score: 0 };
  }
  if (!best) best = { kind: "pass", cardId: null, lane: -1, score: 0 };
  return best;
}

// A competent auto-player for balance simulation (same brain, no noise
// advantage): used by tests to measure the duel's fairness.
export function chooseAutoPlay(state, who) {
  const side = state[who];
  let best = null;
  for (const card of side.hand) {
    if (!canAfford(state, who, card)) continue;
    for (let lane = 0; lane < 3; lane++) {
      const score = evaluatePlay(state, who, card, lane) + state.rng() * 1.2;
      if (!best || score > best.score) best = { kind: "play", cardId: card.id, lane, score };
    }
  }
  if (!best && side.hand.length) {
    const weakest = side.hand.slice().sort((a, b) => cardValue(a) - cardValue(b))[0];
    best = { kind: "burn", cardId: weakest.id, lane: -1, score: 0 };
  }
  return best || { kind: "pass", cardId: null, lane: -1, score: 0 };
}

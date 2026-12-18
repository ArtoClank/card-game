// engine.js — the rules of EMBERLINE, with no DOM in sight, so the whole
// duel can be simulated headlessly for balance.
//
// The duel: you and Vesper, the open-hand duellist. Her hand is face-up and
// her next play is telegraphed — read it, counter its suit, or concede that
// lane and sweep the other two. Three lanes, three plays each per round.
// Win a lane and the margin becomes damage (capped at 5). Win all three
// and the sweep burns for +3 more. Cards combine three ways: counter (+3
// beat), resonance (+2 per same-suit pair in a lane) and runs (+3 for three
// consecutive powers). Ember pays costs; burning a card from hand gains 2
// ember, so a dead card is never a dead turn.

import { counters, cardValue } from "./cards.js";
import { buildDeck, drawCards, makeRng } from "./deck.js";

export const LANES = [
  { id: "hearth", name: "Hearth", icon: "▲", mood: "where the fire is kept" },
  { id: "channel", name: "Channel", icon: "●", mood: "where the tide runs" },
  { id: "grove", name: "Grove", icon: "◆", mood: "where the roots hold" },
];

export const START_LIFE = 26;
export const PLAYS_PER_ROUND = 3;
export const MAX_ROUNDS = 8;

function makeSide(name, rng) {
  return {
    name,
    life: START_LIFE,
    ember: 3,
    deck: buildDeck(rng),
    hand: [],
    discard: [],
    lanesWon: 0,
  };
}

export function createMatch(seed = 1) {
  const rng = makeRng(seed);
  const state = {
    seed,
    rng,
    round: 1,
    turn: "player", // whose play it is
    playsLeft: { player: PLAYS_PER_ROUND, foe: PLAYS_PER_ROUND },
    lanes: LANES.map(() => ({ player: [], foe: [], playerPenalty: 0, foePenalty: 0, rally: { player: 0, foe: 0 } })),
    player: makeSide("You", rng),
    foe: makeSide("Vesper", rng),
    intent: null, // { cardId, lane } — Vesper's telegraphed next play
    log: [],
    winner: null, // "player" | "foe" | "draw"
    lastResolution: null,
  };
  drawCards(state.player.deck, state.player.hand, 5);
  drawCards(state.foe.deck, state.foe.hand, 5);
  log(state, "Vesper lays her hand face-up. “Read me, then. If you can.”");
  return state;
}

export function log(state, text) {
  state.log.push(text);
  if (state.log.length > 40) state.log.shift();
}

export function other(who) {
  return who === "player" ? "foe" : "player";
}

// Lane total with every combo spelled out, so the table can show its maths.
export function laneBreakdown(state, laneIndex, who) {
  const lane = state.lanes[laneIndex];
  const cards = lane[who];
  const base = cards.reduce((sum, c) => sum + cardValue(c), 0);
  // Resonance: +2 for each same-suit pair.
  const bySuit = {};
  for (const c of cards) bySuit[c.suit] = (bySuit[c.suit] || 0) + 1;
  let resonance = 0;
  for (const n of Object.values(bySuit)) resonance += Math.floor(n / 2) * 2;
  // Run: three consecutive printed powers, +3.
  const powers = new Set(cards.map((c) => c.power));
  let run = 0;
  for (const p of powers) if (powers.has(p + 1) && powers.has(p + 2)) run = 3;
  const penalty = who === "player" ? lane.playerPenalty : lane.foePenalty;
  const rally = lane.rally[who];
  return { base, resonance, run, rally, penalty, total: Math.max(0, base + resonance + run + rally - penalty) };
}

export function laneTotal(state, laneIndex, who) {
  return laneBreakdown(state, laneIndex, who).total;
}

export function laneLeader(state, laneIndex) {
  const p = laneTotal(state, laneIndex, "player");
  const f = laneTotal(state, laneIndex, "foe");
  if (p === f) return null;
  return p > f ? "player" : "foe";
}

export function canAfford(state, who, card) {
  return state[who].ember >= card.cost;
}

// Play a card from hand into a lane. Returns an events list for animation
// and sound: [{kind:"play"|"counter"|"heal"|"draw"|"damage"|"ember", ...}]
export function playCard(state, who, cardId, laneIndex) {
  const side = state[who];
  const foeSide = state[other(who)];
  const at = side.hand.findIndex((c) => c.id === cardId);
  if (at < 0 || state.winner) return null;
  const card = side.hand[at];
  if (!canAfford(state, who, card)) return null;
  if (state.playsLeft[who] <= 0) return null;

  const events = [];
  side.hand.splice(at, 1);
  side.ember -= card.cost;
  const lane = state.lanes[laneIndex];
  const foeCards = lane[other(who)];

  // Counter: beat the suit of the foe's top card in this lane.
  const foeTop = foeCards[foeCards.length - 1];
  card.countered = Boolean(foeTop && counters(card.suit, foeTop.suit));
  if (card.countered) events.push({ kind: "counter", who, lane: laneIndex, card });

  // Tricks resolve against the lane as it stands before this card lands.
  const myTotal = laneTotal(state, laneIndex, who);
  const foeTotal = laneTotal(state, laneIndex, other(who));
  card.bonus = 0;
  switch (card.trick) {
    case "surge": if (myTotal < foeTotal) card.bonus = 3; break;
    case "anchor": if (myTotal >= foeTotal) card.bonus = 3; break;
    case "echo": card.bonus = lane[who].length * 2; break;
    case "mirror": {
      const best = foeCards.reduce((m, c) => Math.max(m, cardValue(c)), 0);
      if (best > 0) card.bonus = Math.max(0, best - card.power);
      break;
    }
    case "mend":
      side.life = Math.min(START_LIFE + 6, side.life + 3);
      events.push({ kind: "heal", who, amount: 3 });
      break;
    case "spark": {
      const drawn = drawCards(side.deck, side.hand, 1);
      if (drawn.length) events.push({ kind: "draw", who, card: drawn[0] });
      break;
    }
    case "siphon": {
      const stolen = Math.min(2, foeSide.ember);
      foeSide.ember -= stolen; side.ember += stolen;
      events.push({ kind: "ember", who, amount: stolen });
      break;
    }
    case "kindle":
      side.ember = Math.min(8, side.ember + 3);
      events.push({ kind: "ember", who, amount: 3 });
      break;
    case "douse":
      if (who === "player") lane.foePenalty += 3; else lane.playerPenalty += 3;
      events.push({ kind: "douse", who, lane: laneIndex });
      break;
    case "rally":
      state.lanes.forEach((l, i) => { if (i !== laneIndex) l.rally[who] += 1; });
      events.push({ kind: "rally", who });
      break;
    case "gambit":
      card.bonus = 5;
      side.life -= 2;
      events.push({ kind: "damage", who, amount: 2 });
      break;
    case "thorns":
      events.push({ kind: "thorns", who, lane: laneIndex });
      break;
    default: break;
  }

  lane[who].push(card);
  state.playsLeft[who] -= 1;
  events.unshift({ kind: "play", who, lane: laneIndex, card });
  log(state, `${side.name} plays ${card.name} (${cardValue(card)}) to ${LANES[laneIndex].name}${card.countered ? " — COUNTER +3" : ""}.`);
  checkWinner(state);
  return events;
}

// Burn a card from hand for 2 ember. Costs the turn: a real decision.
export function burnCard(state, who, cardId) {
  const side = state[who];
  const at = side.hand.findIndex((c) => c.id === cardId);
  if (at < 0 || state.winner || state.playsLeft[who] <= 0) return null;
  const [card] = side.hand.splice(at, 1);
  side.discard.push(card);
  side.ember = Math.min(8, side.ember + 2);
  state.playsLeft[who] -= 1;
  log(state, `${side.name} burns ${card.name} for 2 ember.`);
  return [{ kind: "burn", who, card }];
}

// Pass a play (only sensible with an empty hand, but always legal).
export function passPlay(state, who) {
  if (state.winner || state.playsLeft[who] <= 0) return null;
  state.playsLeft[who] -= 1;
  log(state, `${state[who].name} holds.`);
  return [{ kind: "pass", who }];
}

export function roundFinished(state) {
  return state.playsLeft.player <= 0 && state.playsLeft.foe <= 0;
}

// Score the three lanes, deal margin damage, sweep bonus, thorns, then
// clear the table and deal the next round (or end the match).
export function resolveRound(state) {
  const results = [];
  let playerLanes = 0;
  let foeLanes = 0;
  state.lanes.forEach((lane, i) => {
    const p = laneTotal(state, i, "player");
    const f = laneTotal(state, i, "foe");
    const winner = p === f ? null : p > f ? "player" : "foe";
    const margin = Math.abs(p - f);
    const damage = winner ? Math.min(5, margin) : 0;
    if (winner === "player") { playerLanes++; state.foe.life -= damage; state.player.lanesWon++; }
    if (winner === "foe") { foeLanes++; state.player.life -= damage; state.foe.lanesWon++; }
    // Thorns: winning a lane against thorns still stings.
    if (winner) {
      const loserCards = lane[other(winner)];
      const thornCount = loserCards.filter((c) => c.trick === "thorns").length;
      if (thornCount) state[winner].life -= thornCount * 2;
    }
    results.push({ lane: i, playerTotal: p, foeTotal: f, winner, damage });
  });
  let sweep = null;
  if (playerLanes === 3) { sweep = "player"; state.foe.life -= 3; }
  if (foeLanes === 3) { sweep = "foe"; state.player.life -= 3; }
  state.lastResolution = { round: state.round, results, sweep };
  log(state, `Round ${state.round}: lanes ${playerLanes}–${foeLanes}${sweep ? `, ${sweep === "player" ? "your" : "Vesper's"} SWEEP +3` : ""}. Life ${state.player.life}–${state.foe.life}.`);

  // Clear the table into discards.
  for (const lane of state.lanes) {
    state.player.discard.push(...lane.player);
    state.foe.discard.push(...lane.foe);
    lane.player = []; lane.foe = [];
    lane.playerPenalty = 0; lane.foePenalty = 0;
    lane.rally = { player: 0, foe: 0 };
  }
  checkWinner(state);
  if (!state.winner && state.round >= MAX_ROUNDS) {
    state.winner = state.player.life === state.foe.life ? "draw"
      : state.player.life > state.foe.life ? "player" : "foe";
    log(state, "The lanterns gutter out. Higher life takes the duel.");
  }
  if (!state.winner) {
    state.round += 1;
    state.playsLeft = { player: PLAYS_PER_ROUND, foe: PLAYS_PER_ROUND };
    state.turn = state.round % 2 === 0 ? "foe" : "player";
    for (const who of ["player", "foe"]) {
      state[who].ember = Math.min(8, state[who].ember + 3);
      drawCards(state[who].deck, state[who].hand, 3);
    }
  }
  return state.lastResolution;
}

export function checkWinner(state) {
  if (state.winner) return state.winner;
  if (state.foe.life <= 0 && state.player.life <= 0) {
    // Both fall in the same resolution: the one less deeply buried wins.
    state.winner = state.player.life === state.foe.life ? "draw"
      : state.player.life > state.foe.life ? "player" : "foe";
  }
  else if (state.foe.life <= 0) state.winner = "player";
  else if (state.player.life <= 0) state.winner = "foe";
  return state.winner;
}

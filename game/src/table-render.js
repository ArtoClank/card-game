// table-render.js — draws the whole table from engine state: Vesper's
// face-up hand with her telegraphed card ringed, the three lanes with
// totals and combo maths, your hand, life bars, ember and the intent
// banner. Card art is inline SVG drawn here — suit shapes at banner size.

import { SUITS, TRICKS, cardValue } from "./cards.js";
import { LANES, laneBreakdown, laneLeader, START_LIFE } from "./engine.js";

// One bold motif per suit, legible at thumbnail size.
export function suitArt(suit, size = 58) {
  const s = SUITS[suit];
  const shapes = {
    ember: `<path d="M30 4 L52 48 Q30 38 8 48 Z" fill="${s.colour}"/><path d="M30 20 L42 44 Q30 37 18 44 Z" fill="#ffd98a"/>`,
    tide: `<path d="M30 4 Q50 30 50 42 A20 17 0 1 1 10 42 Q10 30 30 4Z" fill="${s.colour}"/><circle cx="23" cy="40" r="5" fill="#d8f4ff"/>`,
    thorn: `<path d="M30 4 L52 30 L30 56 L8 30Z" fill="${s.colour}"/><path d="M30 16 L42 30 L30 44 L18 30Z" fill="#d9ffd9"/>`,
    gale: `<path d="M8 18 Q30 6 52 18 Q30 28 8 18Z" fill="${s.colour}"/><path d="M8 34 Q30 22 52 34 Q30 44 8 34Z" fill="#e9dcff"/><path d="M14 48 Q30 40 46 48 Q30 55 14 48Z" fill="${s.colour}"/>`,
  };
  return `<svg width="${size}" height="${size}" viewBox="0 0 60 60" aria-hidden="true">${shapes[suit]}</svg>`;
}

export function cardElement(card, size = "big", opts = {}) {
  const suit = SUITS[card.suit];
  const el = document.createElement("div");
  el.className = `card ${size}`;
  el.dataset.cardId = String(card.id);
  el.title = `${card.name} — ${suit.name} ${suit.shape}, power ${card.power}, cost ${card.cost}. ${TRICKS[card.trick].name}: ${TRICKS[card.trick].text}`;
  const bonus = card.bonus + (card.countered ? 3 : 0);
  el.innerHTML = `
    <div class="head" style="background:linear-gradient(90deg, ${suit.deep}, ${suit.colour})">
      <span class="cost" title="ember cost">${card.cost}</span>
      <span class="cname">${card.name}</span>
    </div>
    <div class="art">${suitArt(card.suit, size === "big" ? 66 : size === "mid" ? 48 : 34)}</div>
    <div class="suitmark" style="color:${suit.colour}">${suit.shape}</div>
    <div class="power" style="color:${suit.deep}">${cardValue(card)}${bonus ? `<small style="font-size:15px;color:#c22e1c"> +${bonus}</small>` : ""}</div>
    <div class="trick"><b>${TRICKS[card.trick].name}</b> ${size === "small" ? "" : TRICKS[card.trick].text}</div>
    ${card.countered ? `<div class="countertag">COUNTER +3</div>` : ""}
    ${opts.keyHint ? `<div class="keyhint">${opts.keyHint}</div>` : ""}`;
  return el;
}

function comboText(breakdown) {
  const bits = [];
  if (breakdown.resonance) bits.push(`resonance +${breakdown.resonance}`);
  if (breakdown.run) bits.push(`run +${breakdown.run}`);
  if (breakdown.rally) bits.push(`rally +${breakdown.rally}`);
  if (breakdown.penalty) bits.push(`doused −${breakdown.penalty}`);
  return bits.join(" · ");
}

// Render everything. `ui` carries selection + callbacks from main.js.
export function renderTable(state, ui) {
  // Life, ember, round.
  document.getElementById("foe-life").textContent = state.foe.life;
  document.getElementById("player-life").textContent = state.player.life;
  document.querySelector("#foe-bar i").style.width = `${Math.max(0, state.foe.life) / (START_LIFE + 6) * 100}%`;
  document.querySelector("#player-bar i").style.width = `${Math.max(0, state.player.life) / (START_LIFE + 6) * 100}%`;
  document.getElementById("foe-ember").textContent = `◆ ${state.foe.ember} ember`;
  document.getElementById("player-ember").textContent = `◆ ${state.player.ember} ember`;
  document.getElementById("round-label").textContent =
    `Round ${state.round} · lanes won ${state.player.lanesWon}–${state.foe.lanesWon} · plays left ${state.playsLeft.player}–${state.playsLeft.foe}`;

  // Intent banner: her next play, in plain words.
  const intentEl = document.getElementById("intent");
  if (state.winner) {
    intentEl.innerHTML = state.winner === "player"
      ? "<b>THE DUEL IS YOURS.</b> Vesper bows over her open hand."
      : "<b>VESPER TAKES THE DUEL.</b> She showed you everything. Almost.";
  } else if (state.intent?.kind === "play") {
    const card = state.foe.hand.find((c) => c.id === state.intent.cardId);
    if (card) {
      const suit = SUITS[card.suit];
      intentEl.innerHTML = `<b>VESPER WILL PLAY</b> ${card.name} <span style="color:${suit.colour}">${suit.shape} ${card.power}</span> → <b>${LANES[state.intent.lane].name}</b>. Counter its suit for +3, outbid it, or concede and sweep.`;
    }
  } else if (state.intent?.kind === "burn") {
    intentEl.innerHTML = "<b>VESPER WILL BURN</b> a card for ember. Take a lane while she feeds the fire.";
  } else {
    intentEl.innerHTML = "<b>VESPER WAITS.</b> Her hand is face-up. Read it.";
  }

  // Log (last lines only).
  document.getElementById("log").innerHTML =
    state.log.slice(-7).map((line) => `<div>${line}</div>`).join("");

  // Vesper's face-up hand; her telegraphed card is ringed.
  const foeHand = document.getElementById("foe-hand");
  foeHand.innerHTML = "";
  for (const card of state.foe.hand) {
    const el = cardElement(card, "mid");
    if (state.intent?.cardId === card.id) el.classList.add("intent-card");
    foeHand.appendChild(el);
  }
  document.getElementById("foe-turn").textContent =
    state.turn === "foe" && !state.winner ? "— her move…" : "— hand face-up, always";

  // Lanes.
  const lanesEl = document.getElementById("lanes");
  lanesEl.innerHTML = "";
  state.lanes.forEach((lane, i) => {
    const leader = laneLeader(state, i);
    const foeB = laneBreakdown(state, i, "foe");
    const playerB = laneBreakdown(state, i, "player");
    const el = document.createElement("div");
    el.className = "lane" + (ui.selectedCardId != null && ui.canPlay ? " targetable" : "")
      + (state.intent?.lane === i ? " intent-lane" : "")
      + (ui.keyLane === i ? " keyfocus" : "");
    el.dataset.lane = String(i);
    el.innerHTML = `
      <div class="lanename">${LANES[i].icon} ${LANES[i].name}</div>
      <div class="lanemood">${LANES[i].mood} · key ${"QWE"[i]}</div>
      <div class="stack foe-stack"></div>
      <div class="vs">
        <div class="total foe-total ${leader === "foe" ? "leading" : ""}">${foeB.total}</div>
        <span>VS</span>
        <div class="total player-total ${leader === "player" ? "leading" : ""}">${playerB.total}</div>
      </div>
      <div class="stack player-stack"></div>
      <div class="combos">${[comboText(foeB) && `her: ${comboText(foeB)}`, comboText(playerB) && `you: ${comboText(playerB)}`].filter(Boolean).join(" &nbsp;|&nbsp; ") || "&nbsp;"}</div>`;
    const foeStack = el.querySelector(".foe-stack");
    const playerStack = el.querySelector(".player-stack");
    if (!lane.foe.length) foeStack.innerHTML = `<div class="empty-slot">${LANES[i].icon}</div>`;
    for (const card of lane.foe) {
      const c = cardElement(card, "small");
      if (ui.justPlayedId === card.id) c.classList.add(card.countered ? "countered" : "snapped");
      foeStack.appendChild(c);
    }
    if (!lane.player.length) playerStack.innerHTML = `<div class="empty-slot">${LANES[i].icon}</div>`;
    for (const card of lane.player) {
      const c = cardElement(card, "small");
      if (ui.justPlayedId === card.id) c.classList.add(card.countered ? "countered" : "snapped");
      playerStack.appendChild(c);
    }
    el.addEventListener("click", () => ui.onLane(i));
    lanesEl.appendChild(el);
  });

  // Your hand.
  const hand = document.getElementById("player-hand");
  hand.innerHTML = "";
  state.player.hand.forEach((card, i) => {
    const el = cardElement(card, "big", { keyHint: String(i + 1) });
    if (card.id === ui.selectedCardId) el.classList.add("selected");
    if (card.cost > state.player.ember) el.classList.add("unaffordable");
    if (ui.dealtIds?.has(card.id)) el.classList.add("dealt");
    el.addEventListener("click", () => ui.onCard(card.id));
    hand.appendChild(el);
  });
  document.getElementById("player-turn").textContent = state.winner ? ""
    : state.turn === "player" ? "— your move: pick a card, then a lane (or burn it)"
    : "— Vesper is playing her telegraphed card…";

  document.getElementById("burn-btn").disabled = !(ui.selectedCardId != null && ui.canPlay);
}

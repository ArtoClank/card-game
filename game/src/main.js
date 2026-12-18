// main.js — EMBERLINE's conductor: match flow, mouse + keyboard input,
// Vesper's telegraphed turns, round resolution beats, title/win/loss
// screens, and deterministic ?shot= staging for screenshots.

import { CARD_DESIGNS, SUITS, makeCard } from "./cards.js";
import {
  createMatch, playCard, burnCard, passPlay, resolveRound,
  roundFinished, other, LANES, log,
} from "./engine.js";
import { chooseIntent } from "./opponent-ai.js";
import { renderTable, suitArt } from "./table-render.js";
import { staggerDeal, floatText, confettiRain, shakeTable } from "./animations.js";
import { sfx, setMuted, isMuted } from "./sound.js";

const params = new URLSearchParams(location.search);
const shot = params.get("shot");
let seed = Number(params.get("seed")) || (Date.now() % 100000000);
let state = null;
let selectedCardId = null;
let keyLane = 1;
let busy = false;
let justPlayedId = null;
let dealtIds = new Set();
let started = false;

const ui = {
  get selectedCardId() { return selectedCardId; },
  get keyLane() { return keyLane; },
  get justPlayedId() { return justPlayedId; },
  get dealtIds() { return dealtIds; },
  get canPlay() { return started && !busy && state && state.turn === "player" && !state.winner; },
  onCard(id) { selectCard(id); },
  onLane(i) { playSelectedTo(i); },
};

function render() { renderTable(state, ui); }

function newMatch() {
  state = createMatch(seed);
  selectedCardId = null;
  justPlayedId = null;
  busy = false;
  dealtIds = new Set(state.player.hand.map((c) => c.id));
  state.intent = chooseIntent(state, "foe");
  render();
  staggerDeal([...document.querySelectorAll("#player-hand .card")]);
  staggerDeal([...document.querySelectorAll("#foe-hand .card")], 60);
  sfx.deal();
}

function selectCard(id) {
  if (!ui.canPlay) return;
  selectedCardId = selectedCardId === id ? null : id;
  sfx.select();
  render();
}

function playSelectedTo(laneIndex) {
  if (!ui.canPlay || selectedCardId == null) return;
  const card = state.player.hand.find((c) => c.id === selectedCardId);
  if (!card) return;
  if (card.cost > state.player.ember) {
    log(state, `${card.name} costs ${card.cost}◆ — burn a card (B) to feed the fire.`);
    render();
    return;
  }
  const events = playCard(state, "player", card.id, laneIndex);
  if (!events) return;
  selectedCardId = null;
  justPlayedId = card.id;
  soundFor(events);
  render();
  afterMove("player");
}

function burnSelected() {
  if (!ui.canPlay || selectedCardId == null) return;
  const events = burnCard(state, "player", selectedCardId);
  if (!events) return;
  selectedCardId = null;
  sfx.burn();
  render();
  afterMove("player");
}

function soundFor(events) {
  if (events.some((e) => e.kind === "counter")) sfx.counter();
  else sfx.play();
  if (events.some((e) => e.kind === "heal")) sfx.heal();
  if (events.some((e) => e.kind === "damage")) sfx.hurt();
}

// After any move: end the match, resolve the round, or hand the turn over.
// Vesper always plays exactly the card she telegraphed.
function afterMove(whoMoved) {
  if (state.winner) return showEnd();
  if (roundFinished(state)) return resolveBeat();
  const next = other(whoMoved);
  state.turn = state.playsLeft[next] > 0 ? next : whoMoved;
  if (state.turn === "foe") {
    busy = true;
    render();
    setTimeout(foeMove, 820);
  } else {
    state.intent = chooseIntent(state, "foe");
    render();
  }
}

function foeMove() {
  busy = false;
  const intent = state.intent || chooseIntent(state, "foe");
  let events = null;
  if (intent.kind === "play") {
    events = playCard(state, "foe", intent.cardId, intent.lane);
    justPlayedId = intent.cardId;
  } else if (intent.kind === "burn") {
    events = burnCard(state, "foe", intent.cardId);
    sfx.burn();
  } else {
    events = passPlay(state, "foe");
  }
  if (!events) events = passPlay(state, "foe");
  if (events) soundFor(events);
  state.intent = null;
  render();
  afterMove("foe");
}

function resolveBeat() {
  busy = true;
  log(state, "The lanes are counted…");
  render();
  setTimeout(() => {
    const before = { player: state.player.life, foe: state.foe.life };
    const res = resolveRound(state);
    busy = false;
    justPlayedId = null;
    dealtIds = new Set(state.player.hand.map((c) => c.id));
    if (res.sweep) shakeTable(document.getElementById("table"));
    if (state.player.life < before.player) { sfx.laneLose(); floatText(document.getElementById("lanes"), `−${before.player - state.player.life} life`, "#ff8a70"); }
    if (state.foe.life < before.foe) { sfx.laneWin(); floatText(document.getElementById("lanes"), `Vesper −${before.foe - state.foe.life}`, "#ffd98a"); }
    state.intent = state.winner ? null : chooseIntent(state, "foe");
    render();
    staggerDeal([...document.querySelectorAll("#player-hand .card")], 55);
    if (state.winner) return showEnd();
    if (state.turn === "foe") {
      busy = true;
      render();
      setTimeout(foeMove, 900);
    }
  }, 1500);
}

function overlay(html) {
  const host = document.getElementById("overlay-host");
  host.innerHTML = `<div class="overlay">${html}</div>`;
  return host.firstElementChild;
}

function suitRow() {
  return `<div class="suitrow">${["ember", "thorn", "gale", "tide"].map((id) => {
    const s = SUITS[id];
    return `<span style="color:${s.colour}"><b>${s.shape}</b> ${s.name}</span>`;
  }).join("<span style='color:#9fc6b6'>beats →</span>")}</div>`;
}

function showTitle() {
  const el = overlay(`
    <div class="panel">
      <h2>EMBERLINE</h2>
      <p class="sub">She plays face-up. Read her hand, counter her lane, flip the tide.</p>
      ${suitRow()}
      <div class="rules">
        <b>Three lanes, three plays each.</b> Win a lane and the margin burns the loser.
        Sweep all three for +3 more.<br>
        <b>Vesper telegraphs her next card</b> — counter its suit for <b>+3</b>, outbid it,
        or concede that lane and take the other two.<br>
        Cards combine: <b>counter</b>, same-suit <b>resonance</b>, three-in-a-row <b>runs</b>,
        and twelve tricks from Surge to Gambit. Burn a card for ember when the fire runs low.
      </div>
      <div class="counts">48 cards · 4 suits · 12 tricks · open-hand duel · first to 0 life falls</div>
      <button class="primary" id="start-btn">Sit down and duel</button>
    </div>`);
  el.querySelector("#start-btn").addEventListener("click", () => {
    document.getElementById("overlay-host").innerHTML = "";
    started = true;
    sfx.deal();
    render();
  });
}

function showEnd() {
  const won = state.winner === "player";
  const draw = state.winner === "draw";
  if (won) sfx.win(); else sfx.lose();
  const el = overlay(`
    <div class="panel">
      <h2>${draw ? "BOTH FALL" : won ? "YOU WIN" : "VESPER WINS"}</h2>
      <p class="sub">${draw
        ? "Two lanterns, one gust. The table keeps your secrets."
        : won
          ? "You read every card she showed you — and the one she meant."
          : "She showed you her whole hand. The trick was never the cards."}</p>
      <div class="counts">Final life ${state.player.life} – ${state.foe.life} · lanes won ${state.player.lanesWon}–${state.foe.lanesWon} · round ${state.round}</div>
      <button class="primary" id="again-btn">Duel again</button>
    </div>`);
  if (won) confettiRain(el);
  el.querySelector("#again-btn").addEventListener("click", () => {
    document.getElementById("overlay-host").innerHTML = "";
    seed = (seed * 31 + 17) % 100000000;
    started = true;
    newMatch();
  });
  render();
}

// ---- deterministic staged states for screenshots (?shot=…) ----
function design(name) {
  return makeCard(CARD_DESIGNS.find((d) => d.name === name));
}

function stageTable() {
  state = createMatch(20261218);
  state.round = 3;
  state.player.life = 19;
  state.foe.life = 22;
  state.player.ember = 4;
  state.foe.ember = 3;
  state.player.lanesWon = 4;
  state.foe.lanesWon = 3;
  state.playsLeft = { player: 2, foe: 2 };
  state.turn = "player";
  // Lanes: a counter already landed, a resonance pair, a close channel.
  const archer = design("Ashfall Archer"); archer.countered = true;
  state.lanes[0].foe = [design("Hedge Knight")];
  state.lanes[0].player = [archer];
  state.lanes[1].foe = [design("Undertow Nun"), design("Brine Thief")];
  state.lanes[1].player = [design("Kite Witch")];
  state.lanes[2].foe = [design("Venom Gardener")];
  state.lanes[2].player = [design("Briar Pup"), design("Sap Doctor")];
  state.foe.hand = ["The Drowned Bell", "Storm Herald", "Magma Hound", "Root Choir", "Puddle Oracle"].map(design);
  state.player.hand = ["The Last Lantern", "Mirror Eel", "Glasswing Duelist", "Forge Matriarch", "Draft Runner"].map(design);
  const intentCard = state.foe.hand[1];
  state.intent = { kind: "play", cardId: intentCard.id, lane: 1 };
  state.log = [
    "Round 3. Vesper lays her hand face-up.",
    "Vesper plays Hedge Knight (5) to Hearth.",
    "You play Ashfall Archer (8) to Hearth — COUNTER +3.",
    "Vesper will play Storm Herald ≋5 → Channel. Counter it?",
  ];
  selectedCardId = state.player.hand[2].id;
  started = true;
  render();
}

function boot() {
  document.getElementById("burn-btn").addEventListener("click", burnSelected);
  document.getElementById("mute-btn").addEventListener("click", () => setMuted(!isMuted()));
  document.getElementById("new-btn").addEventListener("click", () => {
    document.getElementById("overlay-host").innerHTML = "";
    seed = (seed * 31 + 17) % 100000000;
    started = true;
    newMatch();
  });
  document.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();
    if (key >= "1" && key <= "7") {
      const card = state?.player.hand[Number(key) - 1];
      if (card) selectCard(card.id);
    } else if (key === "q" || key === "w" || key === "e") {
      keyLane = "qwe".indexOf(key);
      if (selectedCardId != null) playSelectedTo(keyLane); else render();
    } else if (key === "b") burnSelected();
    else if (key === " ") {
      event.preventDefault();
      if (ui.canPlay) { passPlay(state, "player"); selectedCardId = null; render(); afterMove("player"); }
    } else if (key === "m") setMuted(!isMuted());
    else if (key === "n") document.getElementById("new-btn").click();
  });

  if (shot === "cover" || shot === "table") { stageTable(); return; }
  if (shot === "title") { stageTable(); selectedCardId = null; render(); showTitle(); return; }
  if (shot === "win") {
    stageTable(); state.foe.life = 0; state.player.life = 14; state.winner = "player";
    state.log.push("Channel falls by 6. Vesper's lantern goes out.");
    render(); showEnd(); return;
  }
  if (shot === "loss") {
    stageTable(); state.player.life = 0; state.foe.life = 11; state.winner = "foe";
    state.log.push("Hearth and Grove fall together. Your lantern gutters.");
    render(); showEnd(); return;
  }
  newMatch();
  showTitle();
}

boot();

// cards.js — the four suits, the counter cycle, and the 24 named card designs
// of EMBERLINE. Every suit is told apart by colour AND shape, never text alone:
// Ember is a red triangle, Tide a blue drop, Thorn a green diamond, Gale a
// violet chevron. The cycle Ember > Thorn > Gale > Tide > Ember is the heart
// of the duel: a card played into a lane where the foe's top card is the suit
// it beats gains +3 and is marked COUNTER.

export const SUITS = {
  ember: { id: "ember", name: "Ember", shape: "▲", colour: "#ff5a3c", deep: "#7a1e10", beats: "thorn" },
  tide:  { id: "tide",  name: "Tide",  shape: "●", colour: "#2fb9ff", deep: "#0d3d5c", beats: "ember" },
  thorn: { id: "thorn", name: "Thorn", shape: "◆", colour: "#43d17c", deep: "#14532d", beats: "gale" },
  gale:  { id: "gale",  name: "Gale",  shape: "≋", colour: "#c792ff", deep: "#3d1e63", beats: "tide" },
};

export const SUIT_ORDER = ["ember", "tide", "thorn", "gale"];

// The twelve tricks. Each is one clear verb so a hand always offers a choice:
// spend the card for its power, for its trick, or burn it for ember.
export const TRICKS = {
  surge:  { name: "Surge",  text: "+3 power if this lane is behind" },
  anchor: { name: "Anchor", text: "+3 power if this lane is tied or ahead" },
  mend:   { name: "Mend",   text: "heal 3 life when played" },
  spark:  { name: "Spark",  text: "draw a card when played" },
  mirror: { name: "Mirror", text: "power becomes the foe's best in lane" },
  siphon: { name: "Siphon", text: "steal 2 ember from the foe" },
  douse:  { name: "Douse",  text: "foe's lane total −3 this round" },
  kindle: { name: "Kindle", text: "gain 3 ember when played" },
  rally:  { name: "Rally",  text: "your other lanes gain +1 each" },
  thorns: { name: "Thorns", text: "foe takes 2 if they win this lane" },
  echo:   { name: "Echo",   text: "+2 power for each card already here" },
  gambit: { name: "Gambit", text: "+5 power, then take 2 damage" },
};

// 24 designs: six per suit. Power is what a lane counts; cost is ember paid.
export const CARD_DESIGNS = [
  // Ember — hot, fast, willing to bleed for power
  { name: "Cinder Imp",      suit: "ember", power: 3, cost: 1, trick: "spark",  art: "imp" },
  { name: "Kiln Sprite",     suit: "ember", power: 4, cost: 2, trick: "kindle", art: "sprite" },
  { name: "Ashfall Archer",  suit: "ember", power: 5, cost: 2, trick: "surge",  art: "archer" },
  { name: "Magma Hound",     suit: "ember", power: 6, cost: 3, trick: "gambit", art: "hound" },
  { name: "Forge Matriarch", suit: "ember", power: 7, cost: 3, trick: "rally",  art: "matriarch" },
  { name: "The Last Lantern",suit: "ember", power: 9, cost: 4, trick: "anchor", art: "lantern" },
  // Tide — patient, draining, hard to drown
  { name: "Puddle Oracle",   suit: "tide", power: 3, cost: 1, trick: "spark",  art: "oracle" },
  { name: "Brine Thief",     suit: "tide", power: 4, cost: 2, trick: "siphon", art: "thief" },
  { name: "Undertow Nun",    suit: "tide", power: 5, cost: 2, trick: "douse",  art: "nun" },
  { name: "Mirror Eel",      suit: "tide", power: 4, cost: 2, trick: "mirror", art: "eel" },
  { name: "Harbour Widow",   suit: "tide", power: 7, cost: 3, trick: "mend",   art: "widow" },
  { name: "The Drowned Bell",suit: "tide", power: 9, cost: 4, trick: "anchor", art: "bell" },
  // Thorn — rooted, punishing, grows where it stands
  { name: "Briar Pup",       suit: "thorn", power: 3, cost: 1, trick: "thorns", art: "pup" },
  { name: "Sap Doctor",      suit: "thorn", power: 4, cost: 2, trick: "mend",   art: "doctor" },
  { name: "Hedge Knight",    suit: "thorn", power: 5, cost: 2, trick: "anchor", art: "knight" },
  { name: "Venom Gardener",  suit: "thorn", power: 6, cost: 3, trick: "douse",  art: "gardener" },
  { name: "Root Choir",      suit: "thorn", power: 6, cost: 3, trick: "echo",   art: "choir" },
  { name: "Mother of Thorns",suit: "thorn", power: 9, cost: 4, trick: "thorns", art: "mother" },
  // Gale — slippery, compounding, always moving
  { name: "Draft Runner",    suit: "gale", power: 3, cost: 1, trick: "kindle", art: "runner" },
  { name: "Kite Witch",      suit: "gale", power: 4, cost: 2, trick: "echo",   art: "witch" },
  { name: "Storm Herald",    suit: "gale", power: 5, cost: 2, trick: "surge",  art: "herald" },
  { name: "Glasswing Duelist",suit: "gale", power: 6, cost: 3, trick: "mirror", art: "duelist" },
  { name: "Cyclone Cartographer", suit: "gale", power: 7, cost: 3, trick: "rally", art: "mapmaker" },
  { name: "The Ninth Wind",  suit: "gale", power: 9, cost: 4, trick: "gambit", art: "wind" },
];

// Does suit a counter suit b in the cycle?
export function counters(a, b) {
  return SUITS[a] && SUITS[a].beats === b;
}

// A fresh physical card instance from a design, with a unique id.
let nextCardId = 1;
export function makeCard(design) {
  return {
    id: nextCardId++,
    name: design.name,
    suit: design.suit,
    power: design.power,
    cost: design.cost,
    trick: design.trick,
    art: design.art,
    bonus: 0,        // trick power added when played
    countered: false, // gained the +3 counter bonus
  };
}

export function cardValue(card) {
  return card.power + card.bonus + (card.countered ? 3 : 0);
}

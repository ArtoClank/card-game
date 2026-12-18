# EMBERLINE

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/ArtoClank/card-game/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/ArtoClank/card-game/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

**She plays face-up. Read her hand, counter her lane, flip the tide.**

EMBERLINE is an open-hand card duel against Vesper, a duellist who lays her
whole hand on the table and telegraphs her next play — card and lane —
before you move. Every turn is a read: counter her suit for +3, outbid her,
or concede that lane and sweep the other two. Three lanes, three plays each
per round; win a lane and the margin burns the loser, sweep all three for
+3 more, first to 0 life falls.

Cards combine three ways — the suit counter cycle (▲ Ember beats ◆ Thorn
beats ≋ Gale beats ● Tide beats ▲ Ember), same-suit resonance pairs, and
three-in-a-row power runs — plus twelve tricks (Surge, Anchor, Mirror,
Siphon, Douse, Gambit…) and an ember economy where burning a dead card for
ember is a real decision, never a dead turn. 48 cards, 4 suits told apart by
colour and shape, original names and art throughout, synthesised WebAudio
sound, dealt-hand and snap-into-lane animation, win confetti.

## Play

Serve `game/` with any static file server and open `index.html`
(no network, no build step, no assets — art and sound are generated in
code). Click a card, then a lane. Keys: **1–7** pick card, **Q/W/E** play
to Hearth/Channel/Grove, **B** burn for ember, **Space** hold, **N** new
duel, **M** mute.

## Structure

- `game/src/cards.js` — four suits, counter cycle, twelve tricks, 24 designs
- `game/src/deck.js` — seeded shuffle, 48-card decks, drawing
- `game/src/engine.js` — pure rules: lanes, combos, tricks, resolution (simulated headlessly for balance)
- `game/src/opponent-ai.js` — Vesper's telegraphed intent and play evaluation
- `game/src/table-render.js` — face-up hands, lanes, totals, life and intent banner
- `game/src/animations.js` — staggered deals, snaps, floating damage, confetti
- `game/src/sound.js` — synthesised WebAudio snaps, stings and flourishes
- `game/src/main.js` — match flow, input, title/win/loss screens, `?shot=` staging
- `main.ts` — hand-in program: copies `game/` + `screenshots/`, writes `dossier.json`

Screenshots in `screenshots/` are real renders of the game in a browser
(`?shot=cover|title|win|loss` stages those moments).

## Entry

Built for the make.fun `best-card-game-20261218-0000` bounty
("Make the best card game"). Original names, art and sound throughout.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>

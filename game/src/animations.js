// animations.js — the feel layer: staggered deals with weight, cards that
// snap into lanes, floating damage numbers and the win confetti flourish.
// Pure DOM/CSS; the rules never wait on an animation to be true.

export function staggerDeal(elements, stepMs = 85) {
  elements.forEach((el, i) => {
    el.classList.add("dealt");
    el.style.animationDelay = `${i * stepMs}ms`;
  });
}

export function snapInto(el, countered = false) {
  el.classList.add(countered ? "countered" : "snapped");
}

export function floatText(host, text, colour = "#ffd98a") {
  const el = document.createElement("div");
  el.className = "floattext";
  el.textContent = text;
  el.style.color = colour;
  el.style.left = `${host.offsetLeft + host.offsetWidth / 2 - 24}px`;
  el.style.top = `${host.offsetTop + 26}px`;
  host.offsetParent?.appendChild(el);
  setTimeout(() => el.remove(), 1250);
}

const CONFETTI_COLOURS = ["#ff5a3c", "#2fb9ff", "#43d17c", "#c792ff", "#ffd98a"];

// A suit-coloured confetti rain for the win screen.
export function confettiRain(host, pieces = 90) {
  const wrap = document.createElement("div");
  wrap.className = "confetti";
  for (let i = 0; i < pieces; i++) {
    const bit = document.createElement("i");
    bit.style.left = `${(i * 37) % 100}%`;
    bit.style.background = CONFETTI_COLOURS[i % CONFETTI_COLOURS.length];
    bit.style.animationDuration = `${1.7 + (i % 7) * 0.28}s`;
    bit.style.animationDelay = `${(i % 11) * 0.09}s`;
    wrap.appendChild(bit);
  }
  host.appendChild(wrap);
  return wrap;
}

// Brief table shake when a sweep lands.
export function shakeTable(el) {
  el.animate(
    [{ transform: "translate(0,0)" }, { transform: "translate(-6px,3px)" },
     { transform: "translate(6px,-3px)" }, { transform: "translate(0,0)" }],
    { duration: 320, easing: "ease-out" },
  );
}

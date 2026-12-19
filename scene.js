const c = document.querySelector("canvas").getContext("2d");
let seed = 324;
const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function box(x, y, w, h, color) {
  c.fillStyle = color;
  c.fillRect(Math.floor(x), Math.floor(y), Math.ceil(w), Math.ceil(h));
}
function gradient(y, h, ...colors) {
  let g = c.createLinearGradient(0, y, 0, y + h);
  colors.forEach((s, i) => g.addColorStop(i / (colors.length - 1), s));
  box(0, y, 600, h, g);
}
gradient(0, 159, "#151a51", "#513993", "#a965bf", "#ff998e", "#ffd989");
for (let i = 0; i < 480; i++) {
  let x = r() * 600,
    y = r() * 106;
  box(x, y, 1, 1, "#fff9dcaa");
  if (r() < 0.055) {
    box(x - 2, y, 5, 1, "#ffdbab");
    box(x, y - 2, 1, 5, "#fff6d2");
  }
}
const glow = c.createRadialGradient(437, 62, 22, 437, 62, 81);
glow.addColorStop(0, "#ffbaba91");
glow.addColorStop(1, "#ffac9400");
box(350, 0, 180, 155, glow);
for (let y = -31; y <= 31; y++) {
  let w = Math.round(Math.sqrt(975 - y * y));
  box(437 - w, 62 + y, w * 2, 1, "#fff3c1");
}
for (let i = 0; i < 18; i++) {
  let x = r() * 600,
    y = 54 + r() * 82;
  for (let j = 0; j < 24; j++) {
    let d = r() * 95;
    box(
      x + d,
      y - r() * Math.sin(d / 31) * 12,
      5 + r() * 34,
      2 + r() * 3,
      "#ffbcac44",
    );
  }
}
gradient(158, 72, "#ffa892", "#ae69aa", "#4b448e", "#141932");
for (let i = 0; i < 980; i++) {
  let y = r() * 67,
    x = r() * 600;
  box(
    x,
    158 + y,
    1 + r() * 14,
    1,
    Math.abs(x - 437) < r() * (18 + y) ? "#ffe99ba0" : "#40338050",
  );
}
function pine(x, y, h, color) {
  box(x, y - h, 1, h, color);
  for (let j = 2; j < h * 0.88; j++) {
    let w = j * (0.09 + r() * 0.12);
    box(x - w, y - h + j, 2 * w, 1, color);
  }
}
["#995b99", "#69468a", "#423575", "#282557"].forEach((color, i) => {
  let noise = 0;
  for (let x = 0; x < 600; x++) {
    noise = noise * 0.96 + r() * 2.6 - 1.3;
    let y =
      121 +
      i * 13 +
      13 * Math.sin(x / 29 + i * 3) +
      6 * Math.cos(x / 9 + i) +
      noise -
      0.16 * Math.abs(x - 420);
    box(x, y, 1, 158 + i * 2 - y, color);
    if (i > 1 && r() < 0.42) pine(x, y, 4 + r() * 11, color);
  }
});
for (let x = 370; x < 600; x++) {
  let y = 170 - 41 * Math.exp(-(((x - 505) / 56) ** 2)) + r() * 3;
  box(x, y, 1, 174 + 2 * Math.sin(x * 0.14) + (x % 3) - y, "#211d49");
  box(x, y, 1, r() * 10, "#47316a");
  if (r() < 0.29) pine(x, y, 7 + r() * 25, "#201c4a");
}
function tower(x, y, w) {
  box(x - w, y, w * 2, 137 - y, "#302251");
  box(x - w, y, 4, 137 - y, "#995074");
  for (let j = 0; j < w * 2.5; j++)
    box(x - w - 3 + j * 0.52, y - j, 2 * w + 6 - j * 1.04, 1, "#231b48");
  for (let j = y + 4; j < 131; j += 10) box(x - 2, j, 3, 5, "#ffce71");
  box(x, y - w * 2.5 - 7, 1, 10, "#251e4f");
  box(x + 1, y - w * 2.5 - 7, 8, 4, "#ff817b");
}
tower(490, 105, 7);
tower(507, 84, 10);
tower(524, 110, 6);
for (let i = 0; i < 2; i++) {
  for (let x = 0; x < 600; x++) {
    let y =
      217 +
      i * 14 -
      80 * Math.pow(Math.abs(x - 323) / 320, 3) +
      Math.sin(x / 19) * 5 +
      r() * 3;
    let col = i ? "#0b1025" : "#191941";
    box(x, y, 1, 235 - y, col);
    if (r() < 0.12) pine(x, y, 8 + r() * (235 - y), col);
  }
}
for (let i = 0; i < 120; i++) {
  let x = r() * 600,
    y = 165 + r() * 60;
  if (x < 140 || x > 513) box(x, y, 1, 1, "#ffe08f");
}

<script setup>
import { ref, computed, onMounted, onBeforeUnmount, watch } from "vue";
import { Pause, Play, Clock3 } from "@lucide/vue";
import { view } from "./session";
import { sheet } from "./state";
const mobile = matchMedia("(max-width:680px)"),
  small = ref(mobile.matches);
function resize() {
  small.value = mobile.matches;
}
const sky = ref(),
  reduce = matchMedia("(prefers-reduced-motion: reduce)"),
  reduced = ref(reduce.matches);
const paused = ref(localStorage.astralPause === "1"),
  clock = ref(localStorage.astralClock === "1");
const adventure = computed(() => sheet.value && view.value?.clock?.hour);
const hour = computed(() =>
  clock.value && adventure.value
    ? parseInt(adventure.value)
    : new Date().getHours(),
);
const time = computed(() =>
  hour.value < 5 || hour.value >= 20
    ? "night"
    : hour.value < 8
      ? "dawn"
      : hour.value < 17
        ? "day"
        : "dusk",
);
function changeMotion() {
  reduced.value = reduce.matches;
  reset();
}
let frame = 0,
  visible = false,
  observer,
  layers = [],
  x = 0,
  y = 0,
  dx = 0,
  dy = 0;
function draw() {
  frame = 0;
  x += (dx - x) * 0.13;
  y += (dy - y) * 0.13;
  layers.forEach((g, i) => {
    const n = [6, 12, 22, 36][i];
    g.style.transform =
      "translate3d(" + x * n + "px," + y * n * (i === 0 ? 0.15 : 1) + "px,0)";
  });
  if (Math.abs(x - dx) + Math.abs(y - dy) > 0.001)
    frame = requestAnimationFrame(draw);
}
function update(e) {
  if (!visible || document.hidden || paused.value || reduced.value) {
    cancelAnimationFrame(frame);
    frame = 0;
    return;
  }
  if (e?.pointerType === "mouse") dx = 0.7 * (0.5 - e.clientX / innerWidth);
  dy = Math.min(0.88, (scrollY / sky.value.offsetHeight) * 0.8);
  if (!frame) frame = requestAnimationFrame(draw);
}
function reset() {
  x = y = dx = dy = 0;
  layers.forEach((g) => (g.style.transform = "none"));
  update();
}
watch(paused, (v) => {
  localStorage.astralPause = v ? "1" : "0";
  reset();
});
watch(clock, (v) => (localStorage.astralClock = v ? "1" : "0"));
onMounted(() => {
  mobile.addEventListener("change", resize);
  layers = sky.value.querySelectorAll("[data-plane]");
  observer = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    update();
  });
  observer.observe(sky.value);
  reduce.addEventListener("change", changeMotion);
  window.addEventListener("pointermove", update, { passive: true });
  window.addEventListener("scroll", update, { passive: true });
  document.addEventListener("visibilitychange", update);
});
onBeforeUnmount(() => {
  mobile.removeEventListener("change", resize);
  observer.disconnect();
  cancelAnimationFrame(frame);
  reduce.removeEventListener("change", changeMotion);
  window.removeEventListener("pointermove", update);
  window.removeEventListener("scroll", update);
  document.removeEventListener("visibilitychange", update);
});
const noise = (i) => Math.abs(Math.sin(i * 199.74) * 957.27) % 1;
const homes = Array.from({ length: 94 }, (_, i) => {
  const x = 848 + noise(i + 5) * 480,
    y =
      418 -
      32 * Math.sin(((x - 832) / 490) * Math.PI) -
      noise(i + 2) * 55 -
      31 * Math.sin((x - 825) / 84);
  return {
    x,
    y,
    s: 0.45 + noise(3 * i + 9) * 0.84,
    roof: ["#dc7650", "#315f86", "#e68a47", "#278f9e"][i % 4],
  };
}).sort((a, b) => a.y - b.y);
</script>
<template>
  <section ref="sky" class="panorama" :class="time">
    <svg
      class="land"
      :viewBox="small ? '0 0 1330 650' : '0 0 1440 650'"
      :preserveAspectRatio="small ? 'xMaxYMid slice' : 'xMidYMid slice'"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="firmament" x2="0" y2="1">
          <stop stop-color="var(--zenith)" />
          <stop offset=".33" stop-color="var(--air)" />
          <stop offset=".55" stop-color="var(--gold)" />
        </linearGradient>
        <radialGradient id="halo">
          <stop stop-color="#fff6c7" stop-opacity=".82" />
          <stop offset="1" stop-color="#ffcb78" stop-opacity="0" />
        </radialGradient>
        <linearGradient id="ocean" x2=".1" y2="1">
          <stop stop-color="var(--gold)" />
          <stop offset=".24" stop-color="#57dbd3" />
          <stop offset=".58" stop-color="#0f9ebb" />
          <stop offset="1" stop-color="#094778" />
        </linearGradient>
        <linearGradient id="isle" x2=".4" y2="1">
          <stop stop-color="#55b89c" />
          <stop offset="1" stop-color="#134971" />
        </linearGradient>
        <linearGradient id="slope" x2=".2" y2="1">
          <stop stop-color="#d5db78" />
          <stop offset=".4" stop-color="#56a672" />
          <stop offset="1" stop-color="#074559" />
        </linearGradient>
        <linearGradient id="sand">
          <stop stop-color="#f7d680" />
          <stop offset="1" stop-color="#d38149" />
        </linearGradient>
        <path
          id="cloud"
          d="M0 0q52 -9 83 -10q20 -17 44 -11q15 -24 47 -20q14 -37 54 -34q45 3 55 38q30 -6 45 17q42 0 57 11l85 9 -232 -4z"
        />
        <g id="house">
          <path fill="#e4f3de" d="M0 0v-19l9 -8 10 8v19z" />
          <path fill="#7fb3bb" d="M19 0v-19h16v19z" />
          <path
            fill="currentColor"
            d="M-2 -18l10 -12h17l12 12h-19l-10 -9 -7 9z"
          />
          <path
            fill="var(--window)"
            d="M4 -15h3v5H4zm7 0h3v5h-3zm-4 8h5v7h-5zm16 -8h3v5h-3zm6 0h3v5h-3z"
          />
        </g>
        <g id="pine" fill="currentColor">
          <path
            d="M0 0l4 -85 3 85zM3 -117l-16 45 7 -3 -16 30 10 -4 -18 31 17 -6 -22 16 37 -4 34 6 -17 -21 10 3 -18 -27 10 4 -15 -29 6 2z"
          />
        </g>
        <path
          id="frond"
          d="M0 0Q-12 -51 -46 -61Q-38 -24 0 0M0 0Q-4 -79 18 -89Q29 -39 0 0M0 0Q20 -52 52 -49Q37 -15 0 0"
          fill="currentColor"
        />
        <path id="gleam" d="M0 -9L2 -2 9 0 2 2 0 9 -2 2 -9 0 -2 -2Z" />
      </defs>
      <path fill="url(#firmament)" d="M-100 -80h1640v820H-100z" />
      <circle cx="918" cy="265" r="348" fill="url(#halo)" opacity=".65" />
      <circle cx="918" cy="265" r="49" fill="#fff9d7" />
      <g fill="#fffbe0" :opacity="time === 'night' ? 1 : 0.45">
        <circle
          v-for="i in 80"
          :key="i"
          :cx="noise(i) * 1460"
          :cy="noise(i + 12) * 215"
          :r="noise(i * 12) * 1.6"
        />
        <use
          v-for="i in 10"
          :key="'s' + i"
          href="#gleam"
          :transform="
            'translate(' +
            noise(i) * 1440 +
            ' ' +
            noise(i + 7) * 171 +
            ') scale(.65)'
          "
        />
      </g>
      <g data-plane fill="var(--cloud)">
        <use href="#cloud" transform="translate(1110 145) scale(1.24 .95)" />
        <use href="#cloud" transform="translate(952 184) scale(.76 .48)" />
        <use href="#cloud" transform="translate(384 210) scale(1.23 .9)" />
        <use href="#cloud" transform="translate(705 281) scale(.63 .25)" />
        <path
          opacity=".5"
          d="M820 141l260 -2 -56 4zM1110 170l390 -8 -208 10zM412 229l500 -3 -125 7z"
        />
        <path
          v-for="i in 7"
          :key="i"
          :transform="
            'translate(' +
            (754 + i * 21) +
            ' ' +
            (177 + Math.sin(i * 0.7) * 20) +
            ') scale(' +
            (noise(i) * 0.5 + 0.5) +
            ')'
          "
          d="M-10 0Q-4 -1 0 3Q5 -4 13 -4Q4 0 0 7Z"
          fill="#315079"
        />
      </g>
      <g data-plane>
        <path
          d="M-60 385V230L300 60 680 305 730 274 793 317 859 327 980 294 1014 258 1034 259 1120 177 1161 235 1207 194 1280 284 1480 67V410Z"
          fill="var(--far)"
        />
        <path
          d="M991 286L1014 258 1034 259 1120 177 1161 235 1132 214 1118 229 1115 207 1080 254 1088 224 1055 270 1022 271Z"
          fill="#fff3d9"
          opacity=".76"
        />
        <path
          d="M-40 410V151L365 244 471 201 530 256 615 244 705 305 793 324 864 361 953 359 1046 313 1110 298 1177 243 1214 251 1300 149 1334 169 1365 134 1500 204V419Z"
          fill="var(--ridge)"
        />
        <path
          d="M995 345L1105 297 1177 243 1133 313 1222 266 1300 149 1278 214 1300 201 1246 318Z"
          fill="#bdd88e"
          opacity=".4"
        />
        <path
          fill="url(#isle)"
          d="M1082 364Q1200 297 1252 297L1335 206 1395 244 1520 146V432H1082ZM-50 170Q285 198 527 299L672 315 707 346 795 364 810 401H-50Z"
        />
      </g>
      <g data-plane>
        <path fill="url(#ocean)" d="M-50 366H1500V750H-50Z" />
        <g stroke="#fff8cd" stroke-linecap="round">
          <path
            v-for="i in 160"
            :key="i"
            :d="
              'M' +
              noise(i) * 1450 +
              ' ' +
              (369 + noise(i + 5) * 245) +
              'h' +
              (noise(i + 14) * 53 + 2)
            "
            :opacity="0.15 + noise(i) * 0.42"
            :stroke-width="noise(i * 6) * 2"
          />
          <path
            v-for="i in 34"
            :key="'r' + i"
            :d="
              'M' +
              (869 + noise(i) * 80 - i) +
              ' ' +
              (370 + i * 4) +
              'h' +
              (noise(i + 14) * 65 + 3)
            "
            :opacity="1 - i / 38"
            stroke-width="3"
          />
        </g>
        <path
          d="M790 396Q917 333 983 342L1132 305 1257 337 1490 251V486L1326 458 1210 437 1130 446 1027 413 880 406Z"
          fill="url(#isle)"
          stroke="#b6edcd"
          stroke-width="4"
        />
        <g
          :transform="'translate(' + h.x + ' ' + h.y + ') scale(' + h.s + ')'"
          v-for="(h, i) in homes"
          :key="i"
        >
          <use href="#house" :color="h.roof" />
        </g>
        <g transform="translate(1050 360)">
          <path fill="#fff0c6" d="M-41 7v-69h82V7Z" />
          <path fill="#91c9cc" d="M0 -62h41V7H0Z" />
          <path d="M-44 -62a44 43 0 0 1 88 0Z" fill="#237d99" />
          <path d="M-40 -62Q-35 -98 1 -105Q-19 -100 -15 -62Z" fill="#6ddbd1" />
          <path stroke="#ffdd8a" stroke-width="5" d="M-46 -61h92M0 -105v-22" />
          <circle cy="-127" r="9" fill="#ffdc84" />
          <path
            v-for="i in 5"
            :key="i"
            :transform="'translate(' + (i * 15 - 50) + ' -27)'"
            fill="var(--window)"
            d="M0 0v-15q5 -8 10 0V0z"
          />
        </g>
        <path
          d="M765 403L821 387 869 399 997 406 1079 418 1163 426 1228 417 1382 426 1490 359V485L1325 456 1200 447 1127 453 974 419 803 413Z"
          fill="url(#isle)"
        />
        <g transform="translate(829 393)">
          <path fill="#fff9df" d="M-12 1l5 -63H7L12 1Z" />
          <path
            fill="#d75c43"
            d="M-10 -16l1 -14h18l1 14ZM-8 -41l1 -12H7l1 12Z"
          />
          <path fill="#153f62" d="M-12 -60v-4h24v4zm0 -16L0 -86l12 10Z" />
          <path
            fill="#fff1a0"
            stroke="#325575"
            stroke-width="2"
            d="M-7 -64V-76H7V-64Z"
          />
        </g>
        <g transform="translate(446 423) skewY(-3)">
          <path stroke="#f4ecd8" stroke-width="7" d="M0 0H426" />
          <path
            v-for="i in 10"
            :key="i"
            :transform="'translate(' + (i - 1) * 42 + ' 0)'"
            fill="#92b9b4"
            d="M0 41V0H42V41H39V22A17 17 0 0 0 5 22V41Z"
          />
          <path
            stroke="#376882"
            stroke-width="2"
            d="M0 -8H420M0 -5H420"
            stroke-dasharray="5 1"
          />
        </g>
        <path
          fill="#166882"
          d="M420 470l87 -30 38 4 13 14 82 -9 78 22 44 26 -110 4 -90 16Z"
        />
        <path d="M740 500h55l-10 8h-38z" fill="#d46035" />
        <path d="M768 495v-46l-23 46zm4 0v-33l18 33z" fill="#fff9c9" />
        <path d="M1047 484h30l-6 5h-19zM1062 481v-30l-12 30z" fill="#fff4c4" />
      </g>
      <g data-plane>
        <path
          d="M-50 318Q301 263 544 493L740 566 870 574 1090 522 1306 437 1510 402V750H-50Z"
          fill="url(#slope)"
        />
        <path
          d="M-50 283L323 350 440 452 690 541 835 614 1121 691V760H-50Z"
          fill="#063950"
        />
        <path
          d="M1162 465C1115 483 1310 478 1174 520S940 563 1150 604Q1280 637 1204 725H834Q1072 659 970 615C891 577 991 548 1139 514S1119 490 1162 465"
          fill="url(#sand)"
        />
        <path
          d="M1147 466Q1093 482 1189 494M1148 518Q1065 543 984 560M1003 570l57 -3m-34 16l173 43M1058 651l118 27"
          fill="none"
          stroke="#fff1b5"
          stroke-width="5"
        />
        <g stroke="#794b38" stroke-width="7">
          <path d="M727 519L911 520 1004 498 1106 480" fill="none" />
          <path
            v-for="i in 6"
            :key="i"
            :d="
              'M' +
              (1120 - i * 63) +
              ' ' +
              (458 + i * 8) +
              'l-3 ' +
              (24 + i * 10)
            "
            :stroke-width="3 + i * 2"
          />
        </g>
        <use
          v-for="i in 26"
          :key="i"
          href="#pine"
          :transform="
            'translate(' +
            (1460 - noise(i) * 232) +
            ' ' +
            (493 + noise(i + 2) * 130) +
            ') scale(' +
            (noise(i) * 1.3 + 0.38) +
            ')'
          "
          :color="['#126260', '#24795c', '#083e4b'][i % 3]"
        />
        <use
          v-for="i in 20"
          :key="'t' + i"
          href="#pine"
          :transform="
            'translate(' +
            noise(i) * 780 +
            ' ' +
            (583 + noise(i + 3) * 85) +
            ') scale(' +
            (noise(i) * 2 + 0.5) +
            ')'
          "
          color="#073447"
        />
        <path
          d="M-50 440L296 512 538 616 769 564 935 640 975 730H-50ZM1184 663L1305 554 1399 523 1500 430V750H1172Z"
          fill="#042d40"
        />
        <use
          v-for="i in 75"
          :key="'f' + i"
          href="#frond"
          :transform="
            'translate(' +
            (i % 2 ? 1420 - noise(i) * 207 : 523 + noise(i) * 390) +
            ' ' +
            (650 + noise(i + 4) * 83 - noise(i) * 52) +
            ') rotate(' +
            (noise(i + 5) * 73 - 38) +
            ') scale(' +
            (noise(i) * 1.2 + 0.33) +
            ')'
          "
          :color="
            ['#0d6159', '#082f42', '#2f906b', '#164753', '#125757'][i % 5]
          "
        />
        <circle
          v-for="i in 39"
          :key="'d' + i"
          :cx="i % 2 ? 1260 + noise(i) * 175 : 764 + noise(i) * 151"
          :cy="567 + noise(i + 1) * 90"
          :r="1 + noise(i + 7) * 4"
          fill="#ffd678"
        />
      </g>
    </svg>
    <div class="story"><slot /></div>
    <div class="motion">
      <button v-if="adventure" @click="clock = !clock" :aria-pressed="clock">
        <Clock3 />{{ clock ? "Hora da aventura" : "Hora local" }}
      </button>
      <button
        :disabled="reduced"
        @click="paused = !paused"
        :aria-pressed="paused || reduced"
      >
        <Play v-if="paused" /><Pause v-else />{{
          reduced
            ? "Movimento reduzido"
            : paused
              ? "Ativar movimento"
              : "Pausar movimento"
        }}
      </button>
    </div>
  </section>
</template>
<style scoped>
.panorama {
  --zenith: #143c81;
  --air: #54bce8;
  --gold: #ffdf90;
  --far: #92bec7;
  --ridge: #518eb1;
  --window: #205379;
  --cloud: #fff4d8;
  position: relative;
  isolation: isolate;
  overflow: hidden;
  background: var(--zenith);
  min-height: clamp(520px, 72svh, 820px);
  display: flex;
  align-items: center;
}
.dawn {
  --zenith: #434783;
  --air: #f59892;
  --gold: #ffe4a6;
  --far: #c68d99;
  --ridge: #826b9e;
}
.dusk {
  --zenith: #242f74;
  --air: #e07873;
  --gold: #ffcd68;
  --far: #ba7981;
  --ridge: #67528e;
  --window: #ffe28a;
  --cloud: #ffcd94;
}
.night {
  --zenith: #061537;
  --air: #234da0;
  --gold: #feac77;
  --far: #797ba5;
  --ridge: #374f88;
  --window: #ffe481;
  --cloud: #657bb1;
}
.night [data-plane] {
  filter: brightness(0.78) saturate(0.95);
}
.land,
.panorama:after {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  z-index: -2;
}
.panorama:after {
  content: "";
  z-index: -1;
  background:
    linear-gradient(90deg, #051836eb 0%, #062450b8 30%, transparent 65%),
    linear-gradient(0deg, #03153269, transparent 27%);
}
.story {
  width: min(1200px, 94%);
  margin: auto;
  padding: 64px 16px 82px;
  color: white;
}
.motion {
  position: absolute;
  bottom: 20px;
  right: 4%;
  display: flex;
  gap: 8px;
}
.motion button {
  font-size: 13px;
  background: #041936b8;
  border-color: #ffffff52;
  color: #fff;
  border-radius: 30px;
}
@media (max-width: 900px) {
  .land {
    width: 125%;
    left: -25%;
  }
  .panorama:after {
    background: linear-gradient(90deg, #041936e8, transparent 87%);
  }
}
@media (max-width: 680px) {
  .panorama {
    min-height: 80svh;
    align-items: start;
  }
  .story {
    margin: 0 auto;
    padding: 36px 10px 345px;
  }
  .land {
    width: 100%;
    height: 465px;
    top: auto;
    left: 0;
    object-fit: cover;
  }
  .panorama:after {
    background: linear-gradient(
      0deg,
      #06193688 0,
      transparent 20%,
      transparent 235px,
      var(--zenith) 460px
    );
  }
  .motion {
    bottom: 10px;
    right: 12px;
    left: 12px;
    justify-content: end;
  }
  .motion button {
    font-size: 12px;
    padding: 6px;
  }
}
</style>

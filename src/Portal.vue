<script setup>
import { defineAsyncComponent } from "vue";
import { computed, ref, watch } from "vue";
import {
  Orbit,
  House,
  Map,
  PawPrint,
  ScanLine,
  BookOpen,
  Compass,
  Menu,
  Moon,
  Sun,
  ArrowRight,
  LogOut,
  Route,
  Telescope,
  KeyRound,
  X,
} from "@lucide/vue";
import {
  app,
  active,
  cloud,
  page,
  param,
  path,
  gm,
  sheet,
  select,
  go,
} from "./state";
import { mine, storage, draftKey, revision } from "./requests";
import { waiting } from "./admission";
const ReviewQueue = defineAsyncComponent(() => import("./ReviewQueue.vue"));
const PartnerPicker = defineAsyncComponent(() => import("./PartnerPicker.vue"));
import Lore from "./Lore.vue";
const Dex = defineAsyncComponent(() => import("./Dex.vue"));
import Panorama from "./Panorama.vue";
import Illustration from "./Illustration.vue";
defineProps(["dark"]);
defineEmits(["theme", "logout"]);
const links = [
  ["inicio", "Início", House],
  ["continente", "Continente", Map],
  ["parceiros", "Parceiros", PawPrint],
  ["pokedex", "Pokédex", ScanLine],
  ["lore", "Lore", BookOpen],
  ["guia", "Como jogar", Compass],
];
const shortcuts = [
  ["continente", "Regiões de Astral", "Conheça o continente"],
  ["parceiros", "Parceiros", "Encontre seu companheiro"],
  ["lore", "Arquivos da Liga", "Leia a história de Astral"],
];
const regions = ["Eylinni", "Sindakura", "Kredade"];
const guide = [
  [
    "Crie sua ficha",
    "Comece com o nome do treinador. Acrescente um retrato, conte sua história e guarde seus segredos nos campos privados.",
  ],
  [
    "Escolha um parceiro",
    "Explore as espécies de primeiro estágio. Você também pode deixar o encontro para a aventura. O mestre define o nível, o saldo, os kits e as insígnias.",
  ],
  [
    "Entre na mesa",
    "Abra o endereço privado enviado pelo mestre e use o convite individual. Para levar uma ficha local, exporte uma cópia privada em Campanha e importe na mesa.",
  ],
  [
    "Envie para aprovação",
    "Confira os recursos, envie a ficha e acompanhe os comentários em Minhas jornadas. Quando a ficha for aprovada, abra Equipe para jogar.",
  ],
];
const region = computed(() =>
  Math.max(
    0,
    regions.findIndex((r) => r.toLowerCase() === param.value),
  ),
);
const open = ref(false),
  dialog = ref();
watch(path, () => {
  open.value = false;
  dialog.value?.close();
});
const current = computed(() =>
  ["dex", "move", "item", "especie", "ability"].includes(page.value)
    ? "pokedex"
    : page.value,
);
const draft = computed(() => {
  void path.value;
  return storage()[draftKey()];
});
const hasProfile = computed(
  () => app.user || sheet.value || mine.value.length || draft.value,
);
const action = computed(() => {
  if (revision.value) return ["Revisar ficha", "revisar/" + revision.value.id];
  if (draft.value) return ["Retomar ficha", "criar"];
  if (sheet.value && storage()[draftKey(sheet.value.id)])
    return ["Retomar ficha", "editar"];
  if (mine.value.some((a) => a.status === waiting))
    return ["Ver andamento", "jornadas"];
  if (sheet.value)
    return [
      "Continuar jornada",
      app.sheets.length > 1 && !app.sheets.some((s) => s.id === active.value)
        ? "jornadas"
        : "ficha",
    ];
  if (cloud.value && gm.value) return ["Abrir painel", "mestre/painel"];
  return ["Começar jornada"];
});
</script>
<template>
  <div class="portal">
    <div class="mast" role="banner">
      <div class="mastInner">
        <a class="brand" href="#inicio"
          ><span><Orbit /></span>
          <div>Astral<small>CONTINENT</small></div></a
        >
        <div
          role="navigation"
          aria-label="Navegação pública"
          class="publicNav"
          :class="{ expanded: open }"
        >
          <a
            v-for="[id, label, icon] in links"
            :key="id"
            :href="'#' + id"
            :aria-current="current === id ? 'page' : null"
            ><component :is="icon" />{{ label }}</a
          >
          <button class="compact" @click="$emit('theme')">
            {{ dark ? "Tema claro" : "Tema escuro" }}
          </button>
          <button v-if="app.user" @click="$emit('logout')">
            <LogOut />Sair
          </button>
        </div>
        <div class="account">
          <button
            class="icon desktop"
            @click="$emit('theme')"
            :aria-label="dark ? 'Tema claro' : 'Tema escuro'"
          >
            <Sun v-if="dark" /><Moon v-else />
          </button>
          <a class="btn" :href="hasProfile ? '#jornadas' : '#convite'"
            ><component :is="hasProfile ? Route : KeyRound" />{{
              hasProfile ? "Minhas jornadas" : "Entrar com convite"
            }}</a
          >
          <button
            class="compact icon"
            aria-label="Menu"
            :aria-expanded="open"
            @click="open = !open"
          >
            <X v-if="open" /><Menu v-else />
          </button>
        </div>
      </div>
    </div>
    <main v-if="page === 'inicio'" class="home">
      <Panorama>
        <div class="kicker"><Orbit /> RPG DE MESA <i /></div>
        <h1>Astral <span>Continent</span></h1>
        <p>Três regiões, 14 ginásios e uma jornada para contar.</p>
        <div class="row calls">
          <button @click="action[1] ? go(action[1]) : dialog.showModal()">
            {{ action[0] }}<ArrowRight />
          </button>
          <a class="btn" href="#parceiros"><PawPrint /> Explorar parceiros</a>
        </div>
      </Panorama>
      <div class="shortcuts">
        <a
          v-for="([to, title, caption], i) in shortcuts"
          :key="to"
          :href="'#' + to"
          ><Illustration :kind="i" />
          <div>
            <small>{{ caption }}</small>{{ title }}
          </div>
          <ArrowRight
        /></a>
      </div>
      <dialog
        ref="dialog"
        aria-label="Começar jornada"
        @click.self="dialog.close()"
      >
        <div class="stack">
          <h2>Começar jornada</h2>
          <a class="btn primary" href="#criar">Criar ficha</a
          ><a class="btn" href="#convite">Entrar com convite</a
          ><a v-if="!cloud" href="#mestre/painel">Visão do mestre local</a
          ><button @click="dialog.close()">Continuar explorando</button>
        </div>
      </dialog>
    </main>
    <main v-else :key="path">
      <PartnerPicker v-if="page === 'parceiros'" portal />
      <Lore v-else-if="page === 'lore'" />
      <template v-else-if="page === 'guia'">
        <h1>Como jogar</h1>
        <div class="fields">
          <article v-for="([title, t], i) in guide" :key="i" class="card stack">
            <small class="eyebrow">Passo 0{{ i + 1 }}</small>
            <h2>{{ title }}</h2>
            <p>{{ t }}</p>
          </article>
        </div>
        <div class="row">
          <a href="#criar" class="btn primary">Criar ficha</a
          ><a class="btn" href="#convite">Entrar com convite</a>
        </div></template
      >
      <template v-else-if="page === 'continente'">
        <h1>Continente Astral</h1>
        <div class="fields atlas">
          <div class="islands">
            <svg viewBox="0 0 400 310" aria-hidden="true">
              <g stroke="#83ded6" fill="none">
                <ellipse cx="200" cy="155" rx="184" ry="136" />
                <ellipse cx="200" cy="155" rx="178" ry="130" />
              </g>
              <g stroke="#fff4c4" stroke-width="5" stroke-linejoin="round">
                <path
                  fill="#49b498"
                  d="M60 63L142 26 194 71 238 50 245 114 193 149 140 200 85 187 34 137 65 126Z"
                />
                <path
                  fill="#89ba66"
                  d="M194 152L245 113 259 48 337 87 322 112 376 171 320 192 304 221 255 184Z"
                />
                <path
                  fill="#e69864"
                  d="M194 152L256 184 298 227 255 259 203 251 161 292 116 240 145 204Z"
                />
              </g>
              <path
                stroke="#fff"
                stroke-width="2"
                stroke-dasharray="4"
                fill="none"
                d="M115 115L283 145 200 225Z"
              />
              <g fill="#fff4cc" stroke="#fff4cc">
                <path d="M32 251l25 -17 20 10 15 -19" fill="none" />
                <circle cx="32" cy="251" r="3" />
                <circle cx="57" cy="234" r="4" />
                <circle cx="77" cy="244" r="3" />
                <circle cx="92" cy="225" r="4" />
              </g>
            </svg>
            <a
              v-for="(r, i) in regions"
              :key="r"
              class="btn"
              :class="{ primary: i === region }"
              :href="'#continente/' + r.toLowerCase()"
              >{{ r }}</a
            >
          </div>
          <article class="stack card">
            <Illustration :kind="region" />
            <h2>{{ regions[region] }}</h2>
            <p>
              {{ regions[region] }} é uma das três regiões que se complementam
              em Astral.
              {{
                [
                  "O continente nasceu durante o conflito entre Kyogre e Groudon.",
                  "A diversidade de biomas e energias atraiu cientistas de todo o mundo.",
                  "O continente reúne 14 ginásios e recebe treinadores para a Liga Astral.",
                ][region]
              }}
            </p>
            <a href="#lore">Ler os arquivos da Liga</a>
          </article>
        </div>
        <small>Mapa artístico. Os limites e caminhos são ilustrativos.</small>
      </template>
      <template v-else-if="page === 'jornadas'">
        <div class="heading">
          <h1>Minhas jornadas</h1>
          <a v-if="gm" href="#mestre/painel">Visão do mestre</a>
        </div>
        <p v-if="!cloud">
          Modo local · Fichas e aprovações ficam neste navegador. Na mesa
          privada, entre com seu convite.
        </p>
        <div class="row">
          <a href="#criar" class="btn primary">{{
            draft ? "Retomar ficha" : "Criar ficha"
          }}</a><a href="#campanha/backup" class="btn">Importar ficha</a
          ><a v-if="!app.user" href="#convite">Entrar com convite</a>
        </div>
        <div class="fields">
          <article class="card stack" v-for="s in app.sheets" :key="s.id">
            <h2>{{ s.name }}</h2>
            <button @click="select(s.id)">Continuar jornada</button>
            <a
              v-if="storage()[draftKey(s.id)]"
              @click="select(s.id, 'editar')"
              href="#editar"
              >Retomar edição</a
            >
          </article>
        </div>
        <ReviewQueue />
      </template>
      <template v-else-if="['convite', 'entrar'].includes(page)"
        ><h1>Entrar com convite</h1>
        <div class="card stack">
          <Telescope />
          <p v-if="!cloud">
            Você está na edição local. Abra o link da mesa privada enviado pelo
            mestre. O convite individual funciona no endereço do servidor da
            campanha.
          </p>
          <p v-else>Você já entrou na mesa.</p>
          <a :href="cloud ? '#jornadas' : '#guia'">{{
            cloud ? "Minhas jornadas" : "Como participar"
          }}</a><a href="#inicio">Voltar ao início</a>
        </div></template
      >
      <Dex v-else guest />
    </main>
  </div>
</template>
<style scoped>
.mast {
  position: relative;
  background: var(--paper);
  z-index: 4;
  border-bottom: 1px solid var(--line);
}
.mastInner,
.account,
.publicNav,
.publicNav a,
.kicker {
  display: flex;
  align-items: center;
}
.mastInner {
  max-width: 1280px;
  margin: auto;
  padding: 0 20px;
  height: 80px;
  justify-content: space-between;
  gap: 12px;
}
.brand {
  margin: 0;
  display: flex;
}
.publicNav {
  gap: clamp(10px, 1.55vw, 24px);
  height: 100%;
}
.publicNav a {
  color: var(--text);
  font-size: 15px;
  height: 100%;
  position: relative;
  font-weight: 800;
}
.publicNav a svg,
.account a svg {
  width: 17px;
}
.publicNav a[aria-current],
.publicNav a:hover {
  color: var(--blue);
  text-decoration: none;
}
.publicNav a[aria-current]:after {
  content: "";
  height: 3px;
  position: absolute;
  bottom: 0;
  width: 100%;
  background: var(--blue);
  border-radius: 5px;
}
.account {
  gap: 10px;
}
.account a {
  color: var(--blue);
  background: var(--tint);
  border: none;
  font-size: 14px;
}
.account button {
  border: none;
}
.compact {
  display: none;
}
.home {
  padding: 0;
  max-width: none;
  gap: 0;
}
.kicker {
  letter-spacing: 0.25em;
  font-weight: 850;
  font-size: 13px;
  gap: 13px;
  color: #ffdf90;
}
.kicker svg {
  width: 27px;
  height: 27px;
}
.kicker i {
  width: 72px;
  height: 1px;
  background: linear-gradient(90deg, #ffdf90, transparent);
}
.home h1 {
  font-size: clamp(76px, 7.6vw, 119px);
  letter-spacing: -0.045em;
  line-height: 0.95;
  margin: 24px 0;
  font-weight: 940;
  text-shadow: 0 5px 30px #08153525;
}
.home h1 span {
  display: block;
}
.home p {
  color: white;
  font-weight: 600;
  font-size: clamp(19px, 1.6vw, 25px);
  max-width: 380px;
  line-height: 1.4;
  text-wrap: balance;
}
.calls {
  margin-top: 32px;
  gap: 14px;
}
.calls button,
.calls a {
  min-height: 54px;
  border-radius: 14px;
  font-size: 16px;
  font-weight: 850;
  padding: 12px 20px;
}
.calls button {
  color: #192e4c;
  background: #ffda79;
  border: 1px solid #ffeba4;
}
.calls a {
  color: white;
  background: #07234291;
  border: 1px solid #ffffff80;
}
.calls button:hover {
  background: #ffeaaf;
}
.calls a:hover {
  background: #0b4477;
}
.home :focus-visible {
  outline-color: #e6b448;
}
.shortcuts {
  max-width: 1200px;
  width: 95%;
  margin: 32px auto;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 18px;
  padding: 0 12px;
}
.shortcuts a {
  display: flex;
  align-items: center;
  gap: 16px;
  background: var(--paper);
  border: 1px solid var(--line);
  border-radius: 16px;
  overflow: hidden;
  font-size: 20px;
  font-weight: 900;
  color: var(--ink);
  padding-right: 16px;
}
.shortcuts a:hover {
  border-color: var(--blue);
  text-decoration: none;
}
.shortcuts a svg:first-child {
  width: 31%;
  height: 100%;
  min-height: 114px;
}
.shortcuts a svg:last-child {
  margin-left: auto;
  color: var(--blue);
}
dialog {
  background: var(--paper);
  color: var(--ink);
  border: none;
  padding: 28px;
  border-radius: 16px;
  width: min(360px, 92%);
}
dialog::backdrop {
  background: #031128a6;
}
.islands {
  background: #155884;
  border-radius: 16px;
  position: relative;
}
.islands svg {
  width: 100%;
  height: auto;
}
.islands a {
  position: absolute;
  transform: translate(-50%, -50%);
  left: 29%;
  top: 37%;
}
.islands a:nth-of-type(2) {
  left: 71%;
  top: 46%;
}
.islands a:nth-of-type(3) {
  left: 51%;
  top: 73%;
}
.atlas article svg {
  width: 100%;
  height: 170px;
  border-radius: 10px;
}
@media (max-width: 1100px) {
  .desktop,
  .publicNav {
    display: none;
  }
  .compact {
    display: flex;
  }
  .publicNav.expanded {
    display: grid;
    position: absolute;
    top: 100%;
    left: 0;
    right: 0;
    background: var(--paper);
    height: auto;
    padding: 14px 24px 22px;
    box-shadow: 0 12px 26px #04132b26;
    gap: 4px;
  }
  .publicNav a {
    min-height: 44px;
  }
  .shortcuts a {
    font-size: 17px;
    gap: 8px;
    padding-right: 8px;
  }
  .shortcuts a svg:last-child {
    display: none;
  }
  .shortcuts small {
    font-size: 12px;
  }
}
@media (max-width: 680px) {
  .mastInner {
    height: 66px;
    padding: 0 12px;
    gap: 6px;
  }
  .account {
    gap: 2px;
  }
  .account a {
    font-size: 13px;
    padding: 8px;
  }
  .brand {
    font-size: 20px;
    gap: 7px !important;
  }
  .brand span {
    width: 34px;
    height: 34px;
  }
  .brand svg {
    width: 24px;
  }
  .brand small {
    font-size: 8px;
  }
  .home h1 {
    font-size: clamp(56px, 15vw, 78px);
    line-height: 0.96;
    margin: 14px 0;
  }
  .home p {
    font-size: 18px;
    max-width: 330px;
  }
  .kicker {
    font-size: 11px;
  }
  .calls {
    margin-top: 20px;
    gap: 6px;
  }
  .calls button,
  .calls a {
    font-size: 14px;
    min-height: 48px;
    padding: 10px;
    gap: 5px;
  }
  .shortcuts {
    grid-template-columns: 1fr;
    margin: 18px auto;
    gap: 12px;
    padding: 0 6px;
  }
  .shortcuts a svg:first-child {
    min-height: 88px;
  }
  .shortcuts a svg:last-child {
    display: block;
  }
  .shortcuts a {
    gap: 12px;
    padding-right: 14px;
  }
}
@media (max-width: 385px) {
  .account a svg,
  .calls a svg {
    display: none;
  }
  .calls button,
  .calls a {
    font-size: 13px;
  }
}
</style>

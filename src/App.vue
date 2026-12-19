<script setup>
import {
  Bell,
  Map,
  ScrollText,
  Settings,
  Swords,
  LayoutDashboard,
} from "@lucide/vue";
import { view } from "./session";
import { gm } from "./state";
import Master from "./Master.vue";
const master = computed(() => page.value === "mestre" && gm.value);
const masterNav = [
  ["mestre/painel", "Painel", LayoutDashboard],
  ["mestre/mundo", "Mundo", Map],
  ["mestre/encontros", "Encontros", Swords],
  ["mestre/personagens", "Personagens", Users],
  ["mestre/narrativa", "Narrativa", ScrollText],
  ["mestre/admin", "Administração", Settings],
];
const unread = computed(
  () => view.value?.messages.filter((m) => !m.read).length || 0,
);

import { ref, computed, watch } from "vue";
import {
  BookOpen,
  Backpack,
  Orbit,
  Users,
  Contact,
  ScanLine,
  PawPrint,
  Moon,
  Sun,
  ChevronDown,
  Check,
  LogOut,
  Compass,
  CloudOff,
} from "@lucide/vue";
import {
  app,
  refreshed,
  ready,
  init,
  cloud,
  status,
  busy,
  page,
  path,
  sheet,
  select,
  go,
  save,
  api,
  sync,
  error,
  msg,
  fail,
  download,
} from "./state";
import Trainer from "./Trainer.vue";
import Dex from "./Dex.vue";
import Team from "./Team.vue";
import Bag from "./Bag.vue";
import Campaign from "./Campaign.vue";
import Lore from "./Lore.vue";
const nav = [
  ["ficha", "Ficha", Contact],
  ["equipe", "Equipe", PawPrint],
  ["pokedex", "Pokédex", ScanLine],
  ["mochila", "Mochila", Backpack],
  ["campanha", "Campanha", Users],
  ["lore", "Lore", BookOpen],
];
const tab = computed(
  () =>
    ({
      criar: "ficha",
      editar: "ficha",
      pc: "equipe",
      adicionar: "equipe",
      companheiro: "equipe",
      especie: "pokedex",
      move: "pokedex",
      ability: "pokedex",
      item: "mochila",
    })[page.value] || page.value,
);
const dark = ref(localStorage.astralTheme === "dark"),
  register = ref(false),
  name = ref(""),
  password = ref(""),
  code = ref("");
function toggle() {
  dark.value = !dark.value;
  localStorage.astralTheme = dark.value ? "dark" : "light";
}
watch(dark, (v) => document.documentElement.classList.toggle("dark", v), {
  immediate: true,
});
async function login() {
  try {
    busy.value = true;
    const result = await api(register.value ? "register" : "login", {
      name: name.value,
      password: password.value,
      code: code.value,
    });
    sessionStorage.astralToken = result.token;
    password.value = "";
    code.value = "";
    await sync(true);
  } catch (e) {
    fail(e);
  } finally {
    busy.value = false;
  }
}
async function logout() {
  try {
    await api("logout");
    sessionStorage.removeItem("astralToken");
    location.reload();
  } catch (e) {
    fail(e);
  }
}
function switcher(e) {
  const id = e.target.value;
  e.target.value = sheet.value?.id || "";
  if (id === "new") go("criar");
  else select(id);
}
const reload = () => location.reload();
init();
</script>
<template>
  <div v-if="!ready" class="splash">
    <Orbit />{{ error || "Abrindo o caderno…"
    }}<button v-if="error" @click="reload">Tentar novamente</button>
  </div>
  <form
    class="card login stack"
    v-else-if="cloud && !app.user"
    @submit.prevent="login"
  >
    <Orbit />
    <h1>{{ register ? "Participar da campanha" : "Entrar no Astral" }}</h1>
    <label>Usuário<input required v-model.trim="name" /></label
    ><label
      >Senha<input type="password" v-model="password" minlength="10" required
    /></label>
    <label v-if="register">Convite<input required v-model.trim="code" /></label
    ><button class="primary" :disabled="busy">
      {{ register ? "Criar conta" : "Entrar" }}</button
    ><button type="button" @click="register = !register">
      {{ register ? "Já tenho conta" : "Tenho um convite" }}
    </button>
  </form>
  <div class="shell" v-else>
    <aside class="rail">
      <a class="brand" href="#ficha"
        ><span><Orbit /></span>
        <div>Astral<small>CONTINENT</small></div></a
      >
      <nav :class="{ master }">
        <a
          v-for="[id, title, icon] in master ? masterNav : nav"
          :key="id"
          :href="'#' + id"
          :aria-current="(master ? path : tab) === id ? 'page' : null"
          ><component :is="icon" /><span
            :class="{ long: title === 'Administração' }"
            >{{ title }}</span
          ><span
            v-if="title === 'Administração'"
            class="shortAdmin"
            aria-hidden="true"
            >Admin.</span
          ></a
        >
      </nav>
      <div class="foot">
        <Compass /> {{ app.config.title
        }}<small
          >Projeto independente de fãs<br />Dados e artes via
          <a href="https://pokeapi.co" target="_blank" rel="noopener"
            >PokéAPI</a
          ></small
        >
      </div>
    </aside>
    <div class="workspace">
      <header>
        <div class="row">
          <span class="mini" v-if="sheet?.photo"
            ><img :src="sheet.photo" alt="" /></span
          ><span class="mini" v-else>{{
            sheet?.name.slice(0, 1).toUpperCase() || "+"
          }}</span>
          <div class="picker">
            <small>{{ cloud ? app.user.name : "Personagem" }}</small><strong
              >{{ sheet?.name || "Criar ficha" }} <ChevronDown /></strong
            ><select
              aria-label="Selecionar personagem"
              :value="sheet?.id || ''"
              @change="switcher"
            >
              <option v-if="!sheet" value="" disabled>Sem ficha</option>
              <option v-for="s in app.sheets" :key="s.id" :value="s.id">
                {{ s.name }}
              </option>
              <option value="new">+ Criar ficha</option>
            </select>
          </div>
        </div>
        <div class="row">
          <a class="topLore" v-if="!master" href="#lore">Lore</a>
          <a
            v-if="sheet && !master"
            href="#campanha/mural"
            aria-label="Notificações"
            ><Bell /> {{ unread || "" }}</a
          >
          <span
            class="status"
            v-if="status && !status.startsWith('Falha')"
            role="status"
            ><Check v-if="status === 'Salvo'" />{{ status }}</span
          ><button
            class="icon"
            @click="toggle"
            :aria-label="dark ? 'Tema claro' : 'Tema escuro'"
          >
            <Sun v-if="dark" /><Moon v-else /></button
          ><button class="icon" v-if="cloud" aria-label="Sair" @click="logout">
            <LogOut />
          </button>
        </div>
      </header>
      <div class="worldBar" role="region" aria-label="Contexto da campanha">
        <small
          class="mobileStatus"
          v-if="status && !status.startsWith('Falha')"
          >{{ status }}</small><span v-if="view?.clock">{{
          [
            "Dia " + view.clock.day,
            view.clock.hour,
            view.clock.period,
            view.clock.weather,
            view.clock.region,
            view.clock.place,
          ]
            .filter(Boolean)
            .join(" · ")
        }}</span>
        <a v-if="gm && !master" href="#mestre/painel">Visão do mestre</a
        ><a v-if="master" href="#ficha">Visão do jogador</a>
      </div>
      <div v-if="status.startsWith('Falha')" class="warning">
        {{ status }} <button @click="save()">Tentar novamente</button>
        <button @click="download(app.sheets, 'rascunhos-privados')">
          Exportar rascunhos
        </button>
      </div>
      <main
        :key="(sheet?.id || 'new') + refreshed"
        :inert="busy || (cloud && status.startsWith('Falha'))"
      >
        <Master v-if="master" />
        <Trainer
          v-else-if="
            tab === 'ficha' || (!sheet && ['equipe', 'mochila'].includes(page))
          "
          :key="page"
        />
        <Dex v-else-if="tab === 'pokedex' || page === 'item'" :key="path" />
        <Team v-else-if="tab === 'equipe'" :key="path" />
        <Bag v-else-if="tab === 'mochila'" />
        <Campaign v-else-if="tab === 'campanha'" />
        <Lore v-else-if="tab === 'lore'" />
        <a v-else href="#ficha">Página não encontrada. Voltar à ficha</a>
        <footer>
          <CloudOff v-if="!cloud" />{{
            cloud ? "Campanha privada" : "Dados apenas neste navegador"
          }}
          · <a href="#campanha/backup">Cópia de segurança</a>
        </footer>
      </main>
    </div>
  </div>
  <div role="status" v-if="msg" class="toast" @click="msg = ''">{{ msg }}</div>
</template>

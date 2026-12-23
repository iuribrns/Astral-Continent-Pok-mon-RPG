<script setup>
import { defineAsyncComponent } from "vue";
import {
  Bell,
  Map,
  ScrollText,
  Settings,
  Swords,
  LayoutDashboard,
} from "@lucide/vue";
import { view } from "./session";
import { gm, publicMode, param } from "./state";
import Portal from "./Portal.vue";
import { revision, mine } from "./requests";
import { correct } from "./admission";
const loginNeeded = computed(
  () =>
    cloud.value &&
    !app.user &&
    (!publicMode.value ||
      ["entrar", "convite", "jornadas"].includes(page.value)),
);

const Master = defineAsyncComponent(() => import("./Master.vue"));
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
const Trainer = defineAsyncComponent(() => import("./Trainer.vue"));
const Dex = defineAsyncComponent(() => import("./Dex.vue"));
const Team = defineAsyncComponent(() => import("./Team.vue"));
const Collection = defineAsyncComponent(() => import("./Collection.vue"));
const Campaign = defineAsyncComponent(() => import("./Campaign.vue"));
import Lore from "./Lore.vue";
const nav = [
  ["ficha", "Ficha", Contact],
  ["equipe", "Equipe", PawPrint],
  ["pokedex", "Pokédex", ScanLine],
  ["bolsa", "Bolsa", Backpack],
  ["campanha", "Campanha", Users],
  ["lore", "Lore", BookOpen],
];
const tab = computed(
  () =>
    ({
      criar: "ficha",
      revisar: "ficha",
      editar: "ficha",
      pc: "bolsa",
      mochila: "bolsa",
      formacao: "equipe",
      dex: "pokedex",
      adicionar: "equipe",
      companheiro: "equipe",
      especie: "pokedex",
      move: "pokedex",
      ability: "pokedex",
      item: "pokedex",
    })[page.value] || page.value,
);
const dark = ref(localStorage.astralTheme === "dark"),
  register = ref(false),
  name = ref(""),
  password = ref(""),
  code = ref("");
watch(
  path,
  () => {
    register.value = page.value === "convite";
    code.value = register.value ? param.value || "" : "";
  },
  { immediate: true },
);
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
    const guestPreference = localStorage["astral:preference:private:visitor"];
    sessionStorage.astralToken = result.token;
    password.value = "";
    code.value = "";
    await sync(true);
    if (guestPreference) {
      localStorage["astral:preference:private:" + app.user.id] =
        guestPreference;
      sessionStorage["astral:preference:private:" + app.user.id + ":new"] = "1";
      localStorage.removeItem("astral:preference:private:visitor");
    }
    if (["convite", "entrar"].includes(page.value))
      location.replace("#jornadas");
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
  if (id === "journeys") go("jornadas");
  else if (id === "new") go("criar");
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
    v-else-if="loginNeeded"
    @submit.prevent="login"
  >
    <Orbit />
    <h1>{{ register ? "Participar da campanha" : "Entrar no Astral" }}</h1>
    <p>Entre para acessar esta área da mesa privada.</p>
    <a href="#inicio">Voltar ao início</a
    ><label>Usuário<input required v-model.trim="name" /></label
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
  <Portal
    v-else-if="publicMode"
    :dark="dark"
    @theme="toggle"
    @logout="logout"
  />
  <div class="shell" v-else>
    <aside class="rail">
      <a class="brand" href="#inicio"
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
          <a href="#inicio" class="mobileHome" aria-label="Início"><Orbit /></a
          ><span class="mini" v-if="sheet?.photo"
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
              <option value="journeys">Minhas jornadas</option>
              <option value="new">+ Criar ficha</option>
            </select>
          </div>
        </div>
        <div class="row">
          <a class="topLore" v-if="!master" href="#lore">Lore</a>
          <a
            v-if="sheet && !master"
            href="#campanha/mural"
            :aria-label="
              unread ? 'Notificações · ' + unread + ' por ler' : 'Notificações'
            "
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
        <a v-if="revision" href="#jornadas">Alterações solicitadas</a
        ><a v-if="gm && !master" href="#mestre/painel">Visão do mestre</a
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
        <div
          class="card stack"
          v-else-if="
            page === 'mestre' ||
            (page === 'revisar' &&
              !mine.some((a) => a.id === param && a.status === correct))
          "
        >
          <h1>Acesso restrito</h1>
          <a href="#jornadas">Minhas jornadas</a>
        </div>
        <div
          class="card stack"
          v-else-if="
            !sheet &&
            ((['equipe', 'bolsa', 'ficha'].includes(tab) &&
              !['criar', 'revisar', 'item'].includes(page)) ||
              (tab === 'campanha' && !['backup', 'mestre'].includes(param)))
          "
        >
          <h1>Você precisa de uma ficha ativa</h1>
          <a href="#criar">Criar ficha</a><a href="#jornadas">Minhas jornadas</a
          ><a href="#inicio">Voltar ao início</a>
        </div>
        <Trainer v-else-if="tab === 'ficha'" :key="path" />
        <Dex v-else-if="tab === 'pokedex' || page === 'item'" :key="path" />
        <Collection
          v-else-if="tab === 'bolsa' || page === 'formacao'"
          :key="path"
        />
        <Team v-else-if="tab === 'equipe'" :key="path" />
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

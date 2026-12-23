<script setup>
import { computed, ref } from "vue";
import { Plus, Star, Wallet, Search } from "@lucide/vue";
import {
  db,
  sheet,
  page,
  param,
  sub,
  nameOf,
  maxHP,
  save,
  notify,
  match,
  norm,
  back,
  version,
} from "./state";
import { item } from "./model";
import { itemName, pocket } from "./dex";
const s = sheet.value,
  add = ref(page.value === "mochila" && !!db.value.items[param.value]),
  id = ref(+(page.value === "bolsa" ? sub.value : param.value) || 0),
  query = ref(""),
  filter = ref(""),
  qty = ref(1),
  limit = ref(30),
  target = ref((page.value === "mochila" && sub.value) || s.team[0]?.id),
  fav = ref(false);
const selected = computed(() => db.value.items[id.value]),
  m = computed(() => s.team.find((x) => x.id === target.value));
const entries = computed(() =>
  add.value
    ? Object.values(db.value.items)
    : Object.keys(s.bag)
        .map((k) => db.value.items[k])
        .filter(Boolean),
);
const results = computed(() =>
  entries.value.filter(
    (i) =>
      (!filter.value || filter.value === pocket(i)) &&
      (!fav.value || s.favItems.includes(i.id)) &&
      (match(i, query.value) || norm(itemName(i)).includes(norm(query.value))),
  ),
);
function toggle() {
  add.value = !add.value;
  filter.value = "";
  query.value = "";
  limit.value = 30;
  id.value = 0;
}
function choose(i) {
  id.value = i;
  qty.value = 1;
  window.scrollTo(0, 0);
}
function favorite(i) {
  if (s.favItems.includes(i)) s.favItems.splice(s.favItems.indexOf(i), 1);
  else s.favItems.push(i);
  save();
}
async function change(n, reason) {
  if (
    !Number.isInteger(n) ||
    (add.value && n < 1) ||
    !n ||
    (n < 0 && -n > s.bag[id.value]) ||
    Math.abs(n) > 99999
  )
    return notify("Quantidade inválida");
  if (
    !confirm(
      reason +
        " " +
        Math.abs(n) +
        " × " +
        itemName(selected.value) +
        " · " +
        s.name +
        "?",
    )
  )
    return;
  item(s, id.value, n, reason);
  if (!(await save())) return;
  notify("Mochila atualizada");
  if (add.value) toggle();
  else choose(0);
}
const healing = computed(() => {
  const a = m.value;
  if (!a) return null;
  const hp = a.hp,
    max = maxHP(a),
    key = selected.value?.slug;
  const heal = {
    potion: 20,
    "super-potion": db.value.generations[version.value] >= 7 ? 60 : 50,
    "hyper-potion": db.value.generations[version.value] >= 7 ? 120 : 200,
    "max-potion": max,
    "full-restore": max,
    "oran-berry": 10,
    "sitrus-berry": Math.floor(max / 4),
  }[key];
  if (!hp && ["revive", "max-revive"].includes(key))
    return {
      hp: key === "revive" ? Math.max(1, Math.floor(max / 2)) : max,
      condition: "Normal",
    };
  const cured = {
    "full-restore": true,
    "full-heal": true,
    antidote: a.condition.startsWith("Envenenamento"),
    "burn-heal": a.condition === "Queimadura",
    "ice-heal": a.condition === "Congelamento",
    awakening: a.condition === "Sono",
    "paralyze-heal": a.condition === "Paralisia",
  }[key];
  if (!hp || !((heal && hp < max) || (cured && a.condition !== "Normal")))
    return null;
  return {
    hp: Math.min(max, hp + (heal || 0)),
    condition: cured ? "Normal" : a.condition,
  };
});
async function apply(equip) {
  const i = id.value,
    a = m.value;
  if (!a || !s.bag[i] || (!equip && !healing.value) || (equip && a.item === i))
    return;
  if (
    !confirm(
      (equip ? "Equipar " : "Usar ") +
        itemName(selected.value) +
        " em " +
        nameOf(a) +
        "?",
    )
  )
    return;
  if (equip) {
    if (a.item) item(s, a.item, 1, "Desequipado");
    a.item = i;
  } else Object.assign(a, healing.value);
  item(s, i, -1, (equip ? "Equipado em " : "Usado em ") + nameOf(a));
  choose(0);
  if (await save()) notify("Item aplicado");
}
function money() {
  const n = Number(prompt("Valor recebido (+) ou gasto (−)"));
  if (
    !Number.isInteger(n) ||
    !n ||
    n + s.balance < 0 ||
    n + s.balance > 999999999
  )
    return;
  const reason = prompt("Motivo");
  if (!reason) return;
  s.balance += n;
  s.log.unshift(
    new Date().toLocaleDateString("pt-BR") + " · " + reason + " · ₽ " + n,
  );
  save();
}
</script>
<template>
  <div class="heading">
    <div>
      <small class="eyebrow"
        >{{ s.name }} · ₽ {{ s.balance.toLocaleString("pt-BR") }}</small
      >
      <h1>{{ add ? "Catálogo de itens" : "Itens" }}</h1>
    </div>
    <button class="primary" @click="toggle">
      <Plus v-if="!add" />{{ add ? "Voltar aos itens" : "Adicionar item" }}
    </button>
  </div>
  <div class="row">
    <button v-if="page === 'mochila' && sub" @click="back('equipe')">
      Voltar ao parceiro</button
    ><button @click="money"><Wallet />Ajustar saldo</button
    ><button v-if="!add" @click="toggle">Catálogo de itens</button
    ><a href="#campanha/trocas">Transferir</a>
  </div>
  <div class="card stack" v-if="selected && (add || s.bag[id])">
    <div class="heading">
      <a class="row" :href="'#item/' + id"
        ><Art :f="selected" />{{ itemName(selected) }} ·
        {{ s.bag[id] || 0 }} un.</a
      ><button @click="choose(0)">Fechar</button>
    </div>
    <template v-if="!add"
      ><label
        >Alvo<select v-model="target">
          <option v-for="a in s.team" :key="a.id" :value="a.id">
            {{ nameOf(a) }} · {{ a.hp }} / {{ maxHP(a) }} HP
          </option>
        </select></label
      >
      <p v-if="healing">
        {{ m.hp }} → {{ healing.hp }} HP · {{ healing.condition }}
      </p>
      <p v-else>Sem efeito automático para este alvo ou condição.</p>
      <div class="row">
        <button class="primary" :disabled="!healing" @click="apply(false)">
          Usar</button
        ><button
          v-if="
            selected.flags.includes(5) ||
            [44, 46, 12].includes(selected.category)
          "
          :disabled="!m"
          @click="apply(true)"
        >
          Equipar
        </button>
      </div></template
    >
    <div class="row">
      <label
        >Quantidade<input
          type="number"
          class="short"
          v-model="qty"
          min="1"
          max="99999" /></label
      ><button v-if="add" class="primary" @click="change(qty, 'Receber')">
        Receber</button
      ><button v-else :disabled="!(qty > 0)" @click="change(-qty, 'Descartar')">
        Descartar</button
      ><button
        v-if="
          !add &&
          selected.flags.includes(2) &&
          !['Medicamentos', 'Frutas', 'Itens-chave'].includes(pocket(selected))
        "
        :disabled="!(qty > 0)"
        @click="change(-qty, 'Uso manual')"
      >
        Registrar uso manual
      </button>
    </div>
  </div>
  <div class="card stack">
    <div class="row">
      <label class="search"
        ><Search /><input
          v-model="query"
          placeholder="Buscar item"
          aria-label="Buscar item" /></label
      ><select v-model="filter" aria-label="Bolso">
        <option value="">Todos os bolsos</option>
        <option v-for="p in [...new Set(entries.map(pocket))]" :key="p">
          {{ p }}
        </option></select
      ><button aria-label="Favoritos" :aria-pressed="fav" @click="fav = !fav">
        <Star />
      </button>
    </div>
    <p v-if="!results.length">
      {{ entries.length ? "Nenhum resultado." : "O bolso está vazio." }}
    </p>
    <div v-for="i in results.slice(0, limit)" :key="i.id" class="line">
      <button class="plain grow" @click="choose(i.id)">
        <Art :f="i" /><span
          >{{ itemName(i) }}<small>{{ pocket(i) }}</small></span
        ></button
      ><strong>× {{ s.bag[i.id] || 0 }}</strong
      ><button
        aria-label="Favoritar item"
        @click="favorite(i.id)"
        :aria-pressed="s.favItems.includes(i.id)"
      >
        <Star /></button
      ><a :href="'#item/' + i.id">Detalhes</a>
    </div>
    <button v-if="limit < results.length" @click="limit += 30">Ver mais</button>
  </div>
  <div class="card" v-if="!add">
    <h2>Equipados</h2>
    <div class="line" v-for="a in s.team.filter((x) => x.item)" :key="a.id">
      {{ nameOf(a) }} · {{ db.items[a.item].name
      }}<button
        @click="
          item(s, a.item, 1, 'Devolução');
          a.item = 0;
          save();
        "
      >
        Retirar
      </button>
    </div>
    <details>
      <summary>Movimentações</summary>
      <p v-for="(x, i) in s.log" :key="i">{{ x }}</p>
    </details>
  </div>
</template>

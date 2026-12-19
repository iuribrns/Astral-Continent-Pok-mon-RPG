<script setup>
import { ref, computed } from "vue";
import {
  app,
  cloud,
  sheet,
  db,
  gm,
  members,
  api,
  sync,
  save,
  notify,
  fail,
} from "./state";
import { item } from "./model";
const c = app.config,
  id = ref(sheet.value?.id),
  i = ref(17),
  qty = ref(1),
  reason = ref(""),
  notes = ref(cloud.value ? app.gmNotes : c.masterNotes || ""),
  processing = ref(false);
const stock = computed(() => (cloud.value ? app.vault : c.stock));
const history = computed(() => (cloud.value ? app.movements : c.ledger));
async function move(action, sign) {
  const reward = action === "reward",
    s = reward ? members.value.find((x) => x.id === id.value) : sheet.value;
  const delta = sign * qty.value;
  if (
    !s ||
    !Number.isInteger(delta) ||
    qty.value < 1 ||
    qty.value > 999999 ||
    (!reward && !i.value) ||
    (reward && !reason.value.trim())
  )
    return notify("Confira ficha, quantidade, item e motivo.");
  const message = reward ? reason.value : sign > 0 ? "Retirada" : "Depósito";
  if (
    processing.value ||
    !confirm(
      message +
        " · " +
        s.name +
        " · " +
        (db.value.items[i.value]?.name || "₽") +
        " " +
        delta +
        "?",
    )
  )
    return;
  processing.value = true;
  try {
    if (cloud.value) {
      await api(action, {
        id: s.id,
        rev: s.rev,
        delta,
        item: i.value,
        reason: message,
      });
      await sync();
    } else {
      if (!reward && (stock.value[i.value] || 0) < delta)
        throw Error("Estoque insuficiente");
      if (i.value) item(s, i.value, delta, message);
      else {
        if (s.balance + delta < 0 || s.balance + delta > 999999999)
          throw Error("Saldo inválido");
        s.balance += delta;
        s.log.unshift(message + " · ₽ " + delta);
      }
      if (!reward) stock.value[i.value] = (stock.value[i.value] || 0) - delta;
      c.ledger.unshift({
        at: Date.now(),
        actor: "Mestre",
        trainer: s.name,
        item: i.value,
        delta,
        reason: message,
      });
      await save("config");
    }
  } catch (e) {
    fail(e);
  } finally {
    processing.value = false;
  }
}
async function privateNotes() {
  if (!cloud.value) {
    c.masterNotes = notes.value;
    return save("config");
  }
  try {
    await api("gmNotes", { body: notes.value });
    notify("Notas salvas");
  } catch (e) {
    fail(e);
  }
}
</script>
<template>
  <div class="card stack">
    <template v-if="gm">
      <h2>Administração</h2>
      <label>Notas do mestre<textarea v-model="notes" /></label
      ><button @click="privateNotes">Salvar notas do mestre</button>
      <label class="check"
        ><input
          type="checkbox"
          v-model="c.vault"
          @change="save('config')"
        />Depósito coletivo</label
      >
      <label class="check"
        ><input
          type="checkbox"
          v-model="c.withdraw"
          @change="save('config')"
        />Jogadores podem retirar</label
      ></template
    >
    <template v-if="c.vault"
      ><h2>Depósito coletivo</h2>
      <p v-for="(n, k) in stock" :key="k">
        {{ db.items[k]?.name }} × {{ n }}
      </p></template
    >
    <template v-if="gm || c.vault">
      <div class="fields">
        <label
          >Recurso<select v-model="i">
            <option v-if="gm" :value="0">Saldo ₽</option>
            <option v-for="a in db.items" :key="a.id" :value="a.id">
              {{ a.name }}
            </option>
          </select></label
        ><label>Quantidade<input type="number" v-model="qty" min="1" /></label>
      </div>
      <div v-if="c.vault && sheet" class="row">
        <button @click="move('vault', -1)">Depositar da mochila</button
        ><button v-if="gm || c.withdraw" @click="move('vault', 1)">
          Retirar para a mochila
        </button>
      </div>
      <template v-if="gm"
        ><h3>Recompensas e ajustes</h3>
        <label
          >Ficha<select v-model="id">
            <option v-for="a in members" :key="a.id" :value="a.id">
              {{ a.name }}
            </option>
          </select></label
        ><label>Motivo visível ao grupo<input v-model="reason" /></label>
        <div class="row">
          <button @click="move('reward', 1)">Conceder</button
          ><button @click="move('reward', -1)">Descontar</button>
        </div></template
      >
    </template>
    <details>
      <summary>Registro do grupo</summary>
      <p v-for="(a, n) in history" :key="n">
        {{ new Date(a.at).toLocaleDateString("pt-BR") }} · {{ a.actor }} ·
        {{ a.trainer }} · {{ a.reason }} · {{ db.items[a.item]?.name || "₽" }}
        {{ a.delta }}
      </p>
    </details>
  </div>
</template>

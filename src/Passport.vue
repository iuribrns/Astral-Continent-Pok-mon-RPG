<script setup>
import { app, sheet, save, nameOf } from "./state";
import { view } from "./session";
import { places } from "./world";
import { Award } from "@lucide/vue";
const s = sheet.value;
</script>
<template>
  <section class="card passport stack">
    <div class="heading">
      <div>
        <small class="eyebrow">Liga Astral · {{ s.id.slice(0, 8) }}</small>
        <h2>Passaporte Astral</h2>
      </div>
      <img v-if="s.photo" class="portrait" :src="s.photo" alt="Retrato" />
    </div>
    <h3>{{ s.name }} · {{ s.region || "Origem a definir" }}</h3>
    <p>
      Parceiro ·
      {{
        s.team
          .filter((m) => m.id === s.partner)
          .map(nameOf)
          .join("") || "A escolher"
      }}
    </p>
    <div class="fields">
      <label
        >Início da jornada<input
          type="date"
          v-model="s.start"
          @change="save()" /></label
      ><label
        >Localização<input
          :placeholder="view?.clock?.place"
          v-model="s.location"
          @change="save()"
      /></label>
    </div>
    <b>Regiões visitadas</b>
    <div class="row">
      <label class="check" v-for="r in places" :key="r"
        ><input
          type="checkbox"
          :checked="s.visited?.includes(r)"
          @change="
            s.visited = $event.target.checked
              ? [...(s.visited || []), r]
              : s.visited.filter((x) => x !== r);
            save();
          "
        />{{ r }}</label
      >
    </div>
    <h3>Insígnias · {{ s.honors?.Insígnia?.length || 0 }} / 14</h3>
    <div class="stamps">
      <div
        v-for="i in 14"
        :key="i"
        :class="{ good: s.honors?.Insígnia?.[i - 1] }"
      >
        <Award /><small>{{
          s.honors?.Insígnia?.[i - 1] || app.config.gyms?.[i - 1] || i
        }}</small>
      </div>
    </div>
    <p>
      Liga Star ·
      {{
        s.honors?.Título?.includes("Campeão Star")
          ? "Campeão Star"
          : "Em jornada"
      }}
    </p>
    <p>
      Campeão Continental ·
      {{
        s.honors?.Título?.includes("Campeão Continental")
          ? "Conquistado"
          : "Pendente"
      }}
    </p>
    <p v-if="s.awards">{{ s.awards }}</p>
    <p>Objetivos · {{ s.goals || "A definir" }}</p>
    <p v-for="(list, k) in s.honors" :key="k">
      {{ k }} · {{ list.join(" · ") }}
    </p>
  </section>
</template>

<script setup>
import { ref, nextTick, watch } from "vue";
import { param, scope } from "./state";
import Illustration from "./Illustration.vue";
import { Compass, Bookmark, Orbit } from "@lucide/vue";
const key = "astral:chapter:" + scope(),
  mark = ref(+localStorage[key] || 0);
function bookmark(n) {
  mark.value = n;
  localStorage[key] = n;
}
watch(
  param,
  async (n) => {
    if (n) {
      await nextTick();
      document.getElementById("chapter" + n)?.scrollIntoView();
    }
  },
  { immediate: true },
);
</script>
<template>
  <div class="heading">
    <div>
      <small class="eyebrow">Lore · Arquivos da Liga</small>
      <h1>Astral Continent</h1>
    </div>
  </div>
  <div class="reader">
    <div class="card stack">
      <h2>Índice</h2>
      <a
        v-for="(t, i) in ['O nascimento', 'O berçário', 'A Liga', 'O conflito']"
        :key="i"
        :href="'#lore/' + (i + 1)"
        ><Orbit /> {{ i + 1 }} · {{ t }}<Bookmark v-if="mark === i + 1"
      /></a>
    </div>
    <article class="card lore">
      <div class="row"><Compass /> Eylinni · Sindakura · Kredade</div>
      <div id="chapter1" class="chapter">
        <Illustration :kind="0" />
        <div class="heading">
          <small class="eyebrow"><Orbit /> Capítulo 01</small
          ><button @click="bookmark(1)">
            <Bookmark />{{ mark === 1 ? "Marcado" : "Marcar leitura" }}
          </button>
        </div>
      </div>
      <h2>O nascimento do continente</h2>
      <p>
        Eras atrás, uma grande ilha emergiu durante uma guerra entre Kyogre e
        Groudon. Chuvas e tremores assolavam todo o planeta. A humanidade não
        pôde interferir naquela época, então todos clamaram pela ajuda dos
        lendários de suas regiões.
      </p>
      <p>
        Foi quando Keldeo e os guardiões de Unova surgiram para tentar intervir.
        Conseguiram apaziguar um pouco a situação, diminuindo os desastres em
        todo o planeta. Ainda assim, Groudon e Kyogre não pararam de brigar.
      </p>
      <p>
        Mew e Rayquaza, enviados pelo poderoso Arceus, chegaram para intervir. A
        guerra forçou Groudon e Kyogre a ativarem suas formas primitivas e levou
        Rayquaza a megaevoluir. Por sorte, os dois Pokémon enviados pelo pai de
        todas as criaturas conseguiram separá-los.
      </p>
      <div id="chapter2" class="chapter">
        <Illustration :kind="1" />
        <div class="heading">
          <small class="eyebrow"><Orbit /> Capítulo 02</small
          ><button @click="bookmark(2)">
            <Bookmark />{{ mark === 2 ? "Marcado" : "Marcar leitura" }}
          </button>
        </div>
      </div>
      <h2>O berçário</h2>
      <p>
        Foi assim que o Continente Astral se formou. No início, era um lugar
        triste e sem vida. Pouco tempo depois, algo inesperado começou a
        acontecer. Lendários e míticos visitavam o local e deixavam seus
        legados. Cada um deixava um ovo, nascido da energia de seus poderes.
      </p>
      <p>
        Xerneas encheu o continente de vida e Pokémon de todas as regiões
        começaram a surgir ali. Durante muitos anos, o lugar foi chamado de
        berçário. Hoje é um centro de alta tecnologia onde humanos e Pokémon
        convivem com felicidade.
      </p>
      <div id="chapter3" class="chapter">
        <Illustration :kind="2" />
        <div class="heading">
          <small class="eyebrow"><Orbit /> Capítulo 03</small
          ><button @click="bookmark(3)">
            <Bookmark />{{ mark === 3 ? "Marcado" : "Marcar leitura" }}
          </button>
        </div>
      </div>
      <h2>A Liga Astral</h2>
      <p>
        O continente se divide em três regiões que se complementam. Eylinni,
        Sindakura e Kredade abrigam 14 ginásios e eventos que oferecem recursos
        aos treinadores.
      </p>
      <p>
        Treinadores de todo o mundo visitam a Liga Astral. Na Liga Star, o
        vencedor dos confrontos entre treinadores se torna o Campeão Star. A
        outra disputa é contra a Elite dos Quatro e o campeão continental. Quem
        vence conquista o título de Campeão Continental e os muitos benefícios
        que o acompanham.
      </p>
      <div id="chapter4" class="chapter">
        <Illustration :kind="3" />
        <div class="heading">
          <small class="eyebrow"><Orbit /> Capítulo 04</small
          ><button @click="bookmark(4)">
            <Bookmark />{{ mark === 4 ? "Marcado" : "Marcar leitura" }}
          </button>
        </div>
      </div>
      <h2>O grande conflito</h2>
      <p>
        O Continente Astral se tornou famoso pela diversidade de biomas e
        energias espalhados em uma única ilha. Cientistas vinham ao local para
        pesquisar e buscar recursos. Em pouco tempo, o continente se tornou uma
        potência tecnológica, com uma população abundante.
      </p>
      <p>
        O desejo humano de extrair recursos, porém, às vezes obriga os Pokémon a
        lutar por seu lar. No geral, humanos e Pokémon vivem juntos e se dão
        muito bem. Um completa o outro.
      </p>
      <p>
        Ultimamente, relatos sobre um comportamento estranho dos Pokémon vêm se
        espalhando por todo o continente. Ninguém sabe ao certo o que está por
        trás desses conflitos. O que se sabe é que a criminalidade cresce a cada
        dia.
      </p>
    </article>
  </div>
</template>
<style scoped>
.reader {
  display: grid;
  grid-template-columns: 230px minmax(0, 1fr);
  align-items: start;
  gap: 16px;
}
.reader > .stack {
  position: sticky;
  top: 12px;
}
.chapter {
  scroll-margin: 14px;
  margin: 24px 0 0;
}
.chapter > svg {
  width: 100%;
  height: 130px;
  border-radius: 10px;
  margin-bottom: 14px;
}
@media (max-width: 780px) {
  .reader {
    grid-template-columns: 1fr;
  }
  .reader > .stack {
    position: static;
  }
}
</style>

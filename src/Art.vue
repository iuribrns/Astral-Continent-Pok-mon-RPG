<script setup>
import { computed, ref, watch } from "vue";
import { artBase } from "./state";
const props = defineProps(["f", "shiny", "custom"]);
const src = computed(
  () => props.f?.icon || (props.shiny ? props.f?.shiny : props.f?.art),
);
const failed = ref(false);
watch(src, () => (failed.value = false));
</script>
<template>
  <img v-if="custom" :src="custom" class="art" :alt="f.name" /><img
    v-else-if="src && !failed"
    class="art"
    :src="artBase + src"
    :alt="f.name + (shiny ? ' Shiny' : '')"
    loading="lazy"
    referrerpolicy="no-referrer"
    @error="failed = true"
  /><span v-else class="missing" :title="f?.name + ' · arte indisponível'"
    >—</span
  >
</template>

<script setup>
import { types } from "./state";
defineProps(["list"]);
</script>
<template>
  <span class="tags"
    ><span v-for="t in list" :key="t" :class="'tag t' + t">{{
      types[t]
    }}</span></span
  >
</template>

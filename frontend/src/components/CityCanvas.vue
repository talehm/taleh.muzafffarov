<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import '../scene/city-scene.js';
import type { CitySceneElement } from '../scene/types';
import { useCityStore } from '../stores/city';

const city = useCityStore();
const el = ref<CitySceneElement | null>(null);
let poll: ReturnType<typeof setInterval> | undefined;

function tryAttach() {
  const node = el.value;
  if (!node?.ready) return false;
  city.attachScene(node);
  return true;
}

onMounted(() => {
  if (tryAttach()) return;
  // The scene builds synchronously in connectedCallback, but keep the design's poll as a safety net.
  poll = setInterval(() => { if (tryAttach()) clearInterval(poll); }, 200);
});
onBeforeUnmount(() => { clearInterval(poll); city.dispose(); });
</script>

<template>
  <city-scene ref="el" class="city-canvas" />
</template>

<style scoped>
.city-canvas { position: absolute; inset: 0; }
</style>

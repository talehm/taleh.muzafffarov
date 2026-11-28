<script setup lang="ts">
import { computed } from 'vue';
import { storeToRefs } from 'pinia';
import { useCityStore } from '../stores/city';

const city = useCityStore();
const { tour, activeTour, byId } = storeToRefs(city);
const stopSlug = computed(() => (tour.value && activeTour.value ? activeTour.value.stops[tour.value.i] : null));
const subtitle = computed(() => (stopSlug.value ? byId.value[stopSlug.value]?.subtitle ?? '' : ''));
</script>

<template>
  <div v-if="tour && activeTour" class="tour" role="region" aria-label="Guided tour">
    <div class="row">
      <span class="live" />
      <span class="eyebrow">{{ activeTour.name }} · stop {{ tour.i + 1 }}/{{ activeTour.stops.length }}</span>
      <div class="btns">
        <button type="button" @click="city.advanceTour()">Skip ›</button>
        <button type="button" @click="city.stopTour()">Exit tour</button>
      </div>
    </div>
    <p class="sub" aria-live="polite">{{ subtitle }}</p>
    <div class="dots" aria-hidden="true">
      <span v-for="(_, i) in activeTour.stops" :key="i" :class="{ done: i <= tour.i }" />
    </div>
  </div>
</template>

<style scoped>
.tour { position: absolute; left: 50%; bottom: 136px; transform: translateX(-50%); width: 620px; background: var(--k-panel-solid); border: 1px solid var(--k-line); border-radius: var(--k-radius); padding: 14px 16px; display: flex; flex-direction: column; gap: 10px; box-shadow: 0 20px 50px -20px rgba(15, 25, 40, 0.45); box-sizing: border-box; }
.row { display: flex; align-items: center; gap: 10px; }
.live { width: 8px; height: 8px; border-radius: 999px; background: var(--k-accent); animation: pulse 1.2s ease-in-out infinite; }
.eyebrow { font-family: var(--k-mono); font-size: 11px; letter-spacing: 0.1em; text-transform: uppercase; color: var(--k-sub); }
.btns { margin-left: auto; display: flex; gap: 6px; }
.btns button { border: 1px solid var(--k-line); background: transparent; color: var(--k-ink); border-radius: 999px; padding: 6px 12px; font-family: var(--k-mono); font-size: 11px; cursor: pointer; }
.sub { margin: 0; font-size: 16px; line-height: 1.45; }
.dots { display: flex; gap: 4px; }
.dots span { flex: 1; height: 4px; border-radius: 999px; background: var(--k-line); }
.dots span.done { background: var(--k-accent); }
@media (max-width: 1024px) { .tour { width: min(620px, calc(100% - 40px)); } }
@media (max-width: 860px) {
  .tour { left: calc(12px + var(--safe-l)); right: calc(12px + var(--safe-r)); width: auto; transform: none; bottom: calc(144px + var(--safe-b)); padding: 12px 14px; gap: 8px; }
  .row { flex-wrap: wrap; }
  .eyebrow { font-size: 10px; }
  .sub { font-size: 14px; }
}
</style>

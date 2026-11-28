<script setup lang="ts">
import { storeToRefs } from 'pinia';
import { useCityStore } from '../stores/city';

const city = useCityStore();
const { districts, selected } = storeToRefs(city);
const shortName = (name: string) => name.replace(' District', '').replace(' Zone', '');
</script>

<template>
  <nav class="dock" aria-label="Districts">
    <div class="label">Districts</div>
    <button
      v-for="d in districts"
      :key="d.slug"
      type="button"
      class="row"
      :class="{ on: selected === d.slug }"
      :aria-current="selected === d.slug ? 'true' : undefined"
      @click="city.go(d.slug)"
    >
      <span class="swatch" :style="{ background: d.color }" />{{ shortName(d.name) }}
      <span class="count">{{ d.items.length }}</span>
    </button>
  </nav>
</template>

<style scoped>
.dock { position: absolute; left: 20px; top: 96px; width: 236px; background: var(--k-panel); border: 1px solid var(--k-line); border-radius: var(--k-radius); padding: 10px; box-shadow: 0 10px 30px -12px rgba(15, 25, 40, 0.35); box-sizing: border-box; }
.label { font-family: var(--k-mono); font-size: 11px; letter-spacing: 0.1em; text-transform: uppercase; color: var(--k-sub); padding: 6px 8px 8px; }
.row { width: 100%; border: 0; background: transparent; border-radius: 10px; padding: 8px; display: flex; align-items: center; gap: 10px; cursor: pointer; font-family: var(--k-body); font-size: 14px; font-weight: 500; color: var(--k-ink); text-align: left; }
.row:hover, .row:focus-visible { background: rgba(127, 127, 127, 0.12); }
.row.on { background: rgba(127, 127, 127, 0.16); font-weight: 700; }
.swatch { width: 12px; height: 12px; border-radius: 4px; border: 1px solid rgba(0, 0, 0, 0.15); flex: none; }
.count { margin-left: auto; font-family: var(--k-mono); font-size: 11px; color: var(--k-sub); }
@media (max-width: 1024px) { .dock { width: 200px; } }
@media (max-width: 860px) {
  .dock { left: 0; right: 0; top: auto; bottom: calc(92px + var(--safe-b)); width: auto; display: flex; gap: 6px; padding: 4px calc(12px + var(--safe-r)) 4px calc(12px + var(--safe-l)); background: none; border: 0; box-shadow: none; border-radius: 0; overflow-x: auto; scroll-snap-type: x proximity; scrollbar-width: none; }
  .dock::-webkit-scrollbar { display: none; }
  .label, .count { display: none; }
  .row { width: auto; flex: none; white-space: nowrap; scroll-snap-align: start; padding: 8px 12px; gap: 8px; border-radius: 999px; background: var(--k-panel); border: 1px solid var(--k-line); box-shadow: 0 6px 18px -10px rgba(15, 25, 40, 0.4); font-size: 13px; }
  .row:hover, .row:focus-visible { background: var(--k-panel); }
  .row.on { background: var(--k-accent); color: var(--k-accent-ink); }
}
</style>

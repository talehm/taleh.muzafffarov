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
</style>

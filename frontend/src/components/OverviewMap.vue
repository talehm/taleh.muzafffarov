<script setup lang="ts">
import { storeToRefs } from 'pinia';
import { useCityStore } from '../stores/city';

const city = useCityStore();
const { plan, selected } = storeToRefs(city);
</script>

<template>
  <div class="overview">
    <div class="label">Overview</div>
    <div class="map">
      <div
        class="plan"
        role="img"
        aria-label="City overview map"
        :style="plan ? { backgroundImage: `url(&quot;${plan.src}&quot;)` } : undefined"
      />
      <template v-if="plan">
        <button
          v-for="s in plan.spots"
          :key="s.id"
          type="button"
          class="spot"
          :class="{ on: selected === s.id }"
          :title="s.name"
          :aria-label="`Go to ${s.name}`"
          :style="{ left: `${s.left}%`, top: `${s.top}%`, width: `${s.size}%` }"
          @click="city.go(s.id)"
        />
      </template>
    </div>
  </div>
</template>

<style scoped>
.overview { position: absolute; left: 20px; bottom: 136px; width: 150px; background: var(--k-panel); border: 1px solid var(--k-line); border-radius: var(--k-radius); padding: 10px; box-shadow: 0 10px 30px -12px rgba(15, 25, 40, 0.35); }
.label { font-family: var(--k-mono); font-size: 10px; letter-spacing: 0.1em; text-transform: uppercase; color: var(--k-sub); margin-bottom: 8px; }
.map { position: relative; border-radius: 8px; overflow: hidden; }
.plan { width: 100%; aspect-ratio: 1; background-size: cover; background-position: center; background-color: #93BE72; }
.spot { position: absolute; aspect-ratio: 1; transform: translate(-50%, -50%); border-radius: 999px; cursor: pointer; border: 2px solid transparent; background: transparent; padding: 0; box-sizing: border-box; }
.spot:hover, .spot:focus-visible { border-color: rgba(255, 255, 255, 0.8); }
.spot.on { border-color: #FF7A2F; }
@media (max-width: 1024px), (max-height: 820px) { .overview { display: none; } }
</style>

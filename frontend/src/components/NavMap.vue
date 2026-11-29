<script setup lang="ts">
import { computed } from 'vue';
import { storeToRefs } from 'pinia';
import { useCityStore } from '../stores/city';

const props = withDefaults(defineProps<{
  /** District shown as the destination (pulsing orange). */
  current?: string | null;
  /** Orange rings with a count, keyed by district slug (skill finder, role fit). */
  marks?: Record<string, number>;
  /** Districts without a tap target. */
  exclude?: string[];
  /** false = a picture with marks only. */
  pickable?: boolean;
  dim?: boolean;
}>(), { current: null, marks: () => ({}), exclude: () => [], pickable: true, dim: false });
const emit = defineEmits<{ pick: [slug: string] }>();

const { plan } = storeToRefs(useCityStore());
const spots = computed(() => (plan.value?.spots ?? []).filter(s => !props.exclude.includes(s.id)));
const markList = computed(() => (plan.value?.spots ?? []).filter(s => props.marks[s.id]).map(s => ({ ...s, n: props.marks[s.id] })));
</script>

<template>
  <div class="map" :class="{ dim }" :style="plan ? { backgroundImage: `url(&quot;${plan.src}&quot;)` } : undefined">
    <template v-if="pickable">
      <button
        v-for="s in spots"
        :key="s.id"
        type="button"
        class="spot"
        :class="{ on: s.id === current }"
        :aria-label="s.id === current ? `${s.name} (current)` : `Go to ${s.name}`"
        :aria-current="s.id === current ? 'location' : undefined"
        :title="s.name"
        :style="{ left: `${s.left}%`, top: `${s.top}%`, width: `${s.size}%` }"
        @click="s.id !== current && emit('pick', s.id)"
      />
    </template>
    <span
      v-for="m in markList"
      :key="'m' + m.id"
      class="mark"
      aria-hidden="true"
      :style="{ left: `${m.left}%`, top: `${m.top}%` }"
    >{{ m.n }}</span>
  </div>
</template>

<style scoped>
.map { position: relative; width: 100%; aspect-ratio: 1; border-radius: 14px; overflow: hidden; background-color: #93BE72; background-size: cover; background-position: center; }
.map.dim { filter: saturate(0.6); }
.spot { position: absolute; aspect-ratio: 1; min-width: 32px; transform: translate(-50%, -50%); border-radius: 999px; border: 2px solid transparent; background: transparent; padding: 0; cursor: pointer; box-sizing: border-box; transition: border-color 0.15s, background 0.15s; }
.spot:hover, .spot:focus-visible { border-color: #fff; background: rgba(255, 255, 255, 0.22); }
.spot.on { border-color: #FF7A2F; background: rgba(255, 122, 47, 0.22); animation: ping 1.2s ease-out infinite; cursor: default; }
.mark { position: absolute; width: 15%; aspect-ratio: 1; transform: translate(-50%, -50%); border-radius: 999px; border: 3px solid #FF7A2F; background: rgba(255, 122, 47, 0.22); box-sizing: border-box; display: flex; align-items: center; justify-content: center; font-family: var(--k-mono); font-size: 13px; font-weight: 500; color: #0E1116; animation: ping 1.3s ease-out infinite; pointer-events: none; }
@media (max-width: 860px) { .spot { min-width: 40px; } }
@keyframes ping { 0% { box-shadow: 0 0 0 0 rgba(255, 122, 47, 0.7); } 100% { box-shadow: 0 0 0 14px rgba(255, 122, 47, 0); } }
</style>

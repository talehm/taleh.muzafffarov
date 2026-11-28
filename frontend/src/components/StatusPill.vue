<script setup lang="ts">
import { computed } from 'vue';
import { storeToRefs } from 'pinia';
import { useCityStore } from '../stores/city';

const { selectedDistrict, status } = storeToRefs(useCityStore());
const crumb = computed(() => (selectedDistrict.value ? `City › ${selectedDistrict.value.name}` : 'City overview'));
</script>

<template>
  <div class="pill" role="status" aria-live="polite">
    <span class="dot"><i class="fa-solid fa-person-walking" aria-hidden="true" /></span>
    <span class="crumb">{{ crumb }}</span>
    <span class="sep" />
    <span class="status">{{ status }}</span>
  </div>
</template>

<style scoped>
.pill { position: absolute; top: 96px; left: 50%; transform: translateX(-50%); display: flex; align-items: center; gap: 10px; background: var(--k-panel); border: 1px solid var(--k-line); border-radius: 999px; padding: 8px 16px 8px 10px; font-size: 13px; box-shadow: 0 10px 30px -12px rgba(15, 25, 40, 0.35); white-space: nowrap; }
.dot { width: 22px; height: 22px; border-radius: 999px; background: var(--k-accent); color: var(--k-accent-ink); display: flex; align-items: center; justify-content: center; font-size: 11px; }
.crumb { font-family: var(--k-mono); font-size: 12px; color: var(--k-sub); }
.sep { width: 1px; height: 14px; background: var(--k-line); }
.status { overflow: hidden; text-overflow: ellipsis; }
@media (max-width: 1024px) and (min-width: 861px) {
  /* sit between the 200px dock and the 320px side panel instead of under them */
  .pill { left: 240px; transform: none; max-width: calc(100% - 240px - 360px); box-sizing: border-box; }
  .crumb, .sep { display: none; }
}
@media (max-width: 860px) {
  .pill { top: calc(116px + var(--safe-t)); max-width: calc(100% - 32px); box-sizing: border-box; font-size: 12px; padding: 6px 14px 6px 8px; gap: 8px; }
  .crumb, .sep { display: none; }
  .dot { flex: none; }
}
</style>

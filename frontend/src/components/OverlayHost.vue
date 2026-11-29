<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { storeToRefs } from 'pinia';
import { useCityStore } from '../stores/city';
import NavMap from './NavMap.vue';
import RoleFit from './RoleFit.vue';
import PassportPanel from './PassportPanel.vue';
import ContactCard from './ContactCard.vue';

const city = useCityStore();
const { overlay, walk, selected } = storeToRefs(city);

/** Standalone panels; district signature views live in DistrictWalk instead. */
const open = computed(() => overlay.value === 'map' || overlay.value === 'rolefit' || overlay.value === 'passport' || (overlay.value === 'contact' && walk.value?.district !== 'gate'));
const TITLES: Record<string, string> = { map: 'Where to?', rolefit: 'Does Taleh fit your role?', passport: 'Your passport', contact: 'Contact Taleh' };
const panel = ref<HTMLElement | null>(null);

function close() { city.openOverlay(null); }
function onKey(e: KeyboardEvent) { if (e.key === 'Escape' && open.value) close(); }
watch(open, on => { if (on) nextTick(() => panel.value?.focus()); });
onMounted(() => window.addEventListener('keydown', onKey));
onBeforeUnmount(() => window.removeEventListener('keydown', onKey));
</script>

<template>
  <Transition name="ov">
    <div v-if="open && overlay" class="ov" @click.self="close">
      <section ref="panel" class="box" :class="overlay" role="dialog" aria-modal="true" :aria-label="TITLES[overlay]" tabindex="-1">
        <header>
          <h2>{{ TITLES[overlay] }}</h2>
          <button type="button" class="x" aria-label="Close" @click="close"><i class="fa-solid fa-xmark" aria-hidden="true" /></button>
        </header>
        <div v-if="overlay === 'map'" class="mapbox">
          <p>Tap a district and Taleh drives you there.</p>
          <NavMap :current="walk?.district ?? selected" @pick="city.go($event)" />
        </div>
        <RoleFit v-else-if="overlay === 'rolefit'" />
        <PassportPanel v-else-if="overlay === 'passport'" />
        <ContactCard v-else-if="overlay === 'contact'" />
      </section>
    </div>
  </Transition>
</template>

<style scoped>
.ov { position: absolute; inset: 0; z-index: 9; background: rgba(15, 25, 40, 0.45); display: flex; align-items: center; justify-content: center; padding: 24px; box-sizing: border-box; }
.box { width: min(1120px, 100%); max-height: 100%; overflow: auto; background: var(--k-panel-solid); color: var(--k-ink); border-radius: 22px; box-shadow: 0 40px 80px -24px rgba(0, 0, 0, 0.6); outline: none; }
.box.map { width: min(520px, 100%); }
.box.contact { width: min(500px, 100%); }
.box.passport { width: min(900px, 100%); }
header { display: flex; align-items: center; padding: 18px 20px 0 24px; }
h2 { margin: 0; font-family: var(--k-display); font-weight: 800; font-size: 22px; }
.x { margin-left: auto; width: 44px; height: 44px; border-radius: 999px; border: 1px solid var(--k-line); background: transparent; color: var(--k-ink); font-size: 18px; cursor: pointer; }
.mapbox { padding: 12px 24px 24px; display: flex; flex-direction: column; gap: 12px; }
.mapbox p { margin: 0; color: var(--k-sub); font-size: 14px; }
.box.passport header { padding-bottom: 12px; }
@media (max-width: 860px) {
  .ov { padding: 0; align-items: flex-end; }
  .box { width: 100% !important; max-height: 88dvh; border-radius: 22px 22px 0 0; padding-bottom: var(--safe-b); }
  .mapbox { padding: 10px 16px 18px; }
}
.ov-enter-active, .ov-leave-active { transition: opacity 0.25s; }
.ov-enter-from, .ov-leave-to { opacity: 0; }
</style>

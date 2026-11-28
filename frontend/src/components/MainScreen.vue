<script setup lang="ts">
import { computed, onMounted } from 'vue';
import { storeToRefs } from 'pinia';
import { useCityStore } from '../stores/city';
import { skinVars } from '../theme/skins';
import CityCanvas from './CityCanvas.vue';
import TopBar from './TopBar.vue';
import StatusPill from './StatusPill.vue';
import DistrictDock from './DistrictDock.vue';
import OverviewMap from './OverviewMap.vue';
import SidePanel from './SidePanel.vue';
import TourBar from './TourBar.vue';
import TimelineBar from './TimelineBar.vue';

const city = useCityStore();
const { k } = storeToRefs(city);
const vars = computed(() => skinVars(k.value));

onMounted(() => city.load());
</script>

<template>
  <main class="main-screen" :style="vars">
    <CityCanvas />
    <TopBar />
    <StatusPill />
    <DistrictDock />
    <OverviewMap />
    <SidePanel />
    <TourBar />
    <TimelineBar />
  </main>
</template>

<style scoped>
.main-screen { position: relative; width: 100vw; height: 100vh; min-width: 1280px; min-height: 760px; overflow: hidden; background: #CFE3EC; font-family: var(--k-body); color: var(--k-ink); }
</style>

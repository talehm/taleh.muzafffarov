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
import WelcomeIntro from './WelcomeIntro.vue';
import DriveView from './DriveView.vue';
import DistrictWalk from './DistrictWalk.vue';
import OverlayHost from './OverlayHost.vue';

const city = useCityStore();
const { k, introActive, drive, walk, overlay } = storeToRefs(city);
const hudOff = computed(() => introActive.value || !!drive.value || !!walk.value || !!overlay.value);
const vars = computed(() => skinVars(k.value));

onMounted(() => city.load());
</script>

<template>
  <main class="main-screen" :style="vars">
    <CityCanvas />
    <div class="hud" :class="{ off: hudOff }" :inert="hudOff">
      <TopBar />
      <StatusPill />
      <DistrictDock />
      <OverviewMap />
      <SidePanel />
      <TourBar />
      <TimelineBar />
    </div>
    <DistrictWalk />
    <DriveView />
    <OverlayHost />
    <WelcomeIntro />
  </main>
</template>

<style scoped>
.main-screen { position: relative; width: 100vw; height: 100vh; overflow: hidden; background: #CFE3EC; font-family: var(--k-body); color: var(--k-ink); }
@supports (height: 100dvh) { .main-screen { height: 100dvh; } }
@media (min-width: 1025px) { .main-screen { min-width: 1024px; min-height: 640px; } }
/* display: contents keeps each HUD panel positioned against .main-screen and lets clicks reach the canvas */
.hud { display: contents; }
.hud > :deep(*) { transition: opacity 0.4s, visibility 0.4s; }
.hud.off > :deep(*) { opacity: 0; visibility: hidden; }
</style>

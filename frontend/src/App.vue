<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import MainScreen from './components/MainScreen.vue';
import RecapPage from './components/RecapPage.vue';

// Tiny hash route: #/recap is the shareable one-page summary (no 3D), everything else is the city.
const route = ref(location.hash);
const sync = () => { route.value = location.hash; window.scrollTo(0, 0); };
onMounted(() => window.addEventListener('hashchange', sync));
onBeforeUnmount(() => window.removeEventListener('hashchange', sync));
</script>

<template>
  <RecapPage v-if="route === '#/recap'" />
  <MainScreen v-else />
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { storeToRefs } from 'pinia';
import { useCityStore } from '../stores/city';

const city = useCityStore();
const { query, searchResults, night, instant, skin, profile, passport } = storeToRefs(city);
const input = ref<HTMLInputElement | null>(null);

// "/" focuses search, as the hint in the design suggests.
function onKey(e: KeyboardEvent) {
  const t = e.target as HTMLElement | null;
  if (e.key === '/' && t?.tagName !== 'INPUT' && t?.tagName !== 'TEXTAREA') { e.preventDefault(); input.value?.focus(); }
  if (e.key === 'Escape' && document.activeElement === input.value) { query.value = ''; input.value?.blur(); }
}
onMounted(() => window.addEventListener('keydown', onKey));
onBeforeUnmount(() => window.removeEventListener('keydown', onKey));
</script>

<template>
  <header class="top">
    <div class="brand panel">
      <span class="brand-name">{{ profile?.headline || 'TALEH CITY' }}</span>
      <span class="brand-tag">{{ profile?.tagline || 'a city built from ideas, experience and ambition' }}</span>
    </div>

    <div class="search-wrap">
      <label class="search panel">
        <i class="fa-solid fa-magnifying-glass" aria-hidden="true" />
        <span class="sr-only">Search buildings, skills, years</span>
        <input ref="input" v-model="query" type="search" placeholder="Search buildings, skills, years…">
        <kbd>/</kbd>
      </label>
      <div v-if="searchResults.length" class="results" role="listbox">
        <button
          v-for="r in searchResults"
          :key="r.district.slug + r.label"
          type="button"
          class="result"
          role="option"
          :aria-selected="false"
          @click="city.go(r.district.slug)"
        >
          <span class="swatch" :style="{ background: r.district.color }" />{{ r.label }}
          <span class="result-district">{{ r.district.name }}</span>
        </button>
      </div>
    </div>

    <div class="controls">
      <div class="skins panel" role="group" aria-label="UI skin">
        <button type="button" :class="{ on: skin === 'A' }" :aria-pressed="skin === 'A'" @click="city.setSkin('A')">1a</button>
        <button type="button" :class="{ on: skin === 'B' }" :aria-pressed="skin === 'B'" @click="city.setSkin('B')">1b</button>
      </div>
      <button type="button" class="icon panel" :aria-label="night ? 'Switch to day' : 'Switch to night'" title="Day / night" @click="city.setNight(!night)">
        <i :class="night ? 'fa-solid fa-sun' : 'fa-solid fa-moon'" aria-hidden="true" />
      </button>
      <button type="button" class="travel panel" :class="{ on: instant }" :aria-pressed="instant" :aria-label="`Travel mode: ${instant ? 'Instant' : 'Cinematic'}`" title="Travel mode" @click="city.setInstant(!instant)">
        <i class="fa-solid fa-bolt" aria-hidden="true" /><span class="travel-label">{{ instant ? 'Instant' : 'Cinematic' }}</span>
      </button>
      <button type="button" class="icon panel sound" aria-label="Sound (muted)" title="Sound (muted by default)">
        <i class="fa-solid fa-volume-xmark" aria-hidden="true" />
      </button>
      <button type="button" class="icon panel" aria-label="Does Taleh fit your role?" title="Role fit" @click="city.openOverlay('rolefit')">
        <i class="fa-solid fa-user-check" aria-hidden="true" />
      </button>
      <button type="button" class="pass panel" :aria-label="`Passport: ${passport.length} of 5 districts visited`" title="Passport" @click="city.openOverlay('passport')">
        <i class="fa-solid fa-passport" aria-hidden="true" /><span class="pass-n">{{ passport.length }}/5</span>
      </button>
      <button type="button" class="icon panel" aria-label="Replay Taleh’s welcome" title="Replay welcome" @click="city.replayIntro()">
        <i class="fa-solid fa-comment-dots" aria-hidden="true" />
      </button>
      <button type="button" class="icon panel" aria-label="Return to overview" title="Return to overview" @click="city.resetView()">
        <i class="fa-solid fa-house" aria-hidden="true" />
      </button>
    </div>
  </header>
</template>

<style scoped>
.top { position: absolute; z-index: 3; top: 20px; left: 20px; right: 20px; display: flex; align-items: flex-start; gap: 14px; pointer-events: none; }
.top > * { pointer-events: auto; }
.panel { background: var(--k-panel); border: 1px solid var(--k-line); box-shadow: 0 10px 30px -12px rgba(15, 25, 40, 0.35); color: var(--k-ink); }
.brand { border-radius: var(--k-radius); padding: 12px 18px; display: flex; flex-direction: column; gap: 2px; }
.brand-name { font-family: var(--k-display); font-weight: 800; font-size: 22px; letter-spacing: -0.01em; }
.brand-tag { font-family: var(--k-mono); font-size: 11px; color: var(--k-sub); }

.search-wrap { margin: 0 auto; position: relative; width: 400px; flex: 0 1 400px; min-width: 0; }
.search { border-radius: 999px; display: flex; align-items: center; gap: 10px; padding: 0 18px; height: 48px; }
.search i { color: var(--k-sub); font-size: 14px; }
.search input { flex: 1; border: 0; background: transparent; outline: none; font-family: var(--k-body); font-size: 14px; color: var(--k-ink); }
.search input::placeholder { color: var(--k-sub); }
.search:focus-within { outline: 2px solid var(--k-accent); outline-offset: 2px; }
kbd { font-family: var(--k-mono); font-size: 11px; color: var(--k-sub); border: 1px solid var(--k-line); border-radius: 6px; padding: 2px 6px; }
.results { position: absolute; top: 56px; left: 0; right: 0; background: var(--k-panel-solid); border: 1px solid var(--k-line); border-radius: 14px; padding: 6px; display: flex; flex-direction: column; box-shadow: 0 20px 40px -16px rgba(15, 25, 40, 0.45); }
.result { border: 0; background: transparent; text-align: left; padding: 10px 12px; border-radius: 10px; cursor: pointer; display: flex; gap: 10px; align-items: center; font-family: var(--k-body); font-size: 14px; color: var(--k-ink); }
.result:hover, .result:focus-visible { background: rgba(127, 127, 127, 0.12); }
.swatch { width: 10px; height: 10px; border-radius: 3px; flex: none; }
.result-district { margin-left: auto; font-family: var(--k-mono); font-size: 11px; color: var(--k-sub); white-space: nowrap; }

.controls { display: flex; gap: 8px; }
.icon { width: 48px; height: 48px; border-radius: var(--k-radius); cursor: pointer; font-size: 16px; }
.pass { height: 48px; padding: 0 14px; border-radius: var(--k-radius); cursor: pointer; display: flex; align-items: center; gap: 8px; font-family: var(--k-mono); font-size: 12px; }
.pass-n { padding: 2px 7px; border-radius: 999px; background: var(--k-accent); color: var(--k-accent-ink); }
.travel { height: 48px; padding: 0 14px; border-radius: var(--k-radius); cursor: pointer; font-family: var(--k-mono); font-size: 12px; display: flex; align-items: center; gap: 8px; }
.travel.on { background: var(--k-accent); color: var(--k-accent-ink); }
.skins { display: flex; gap: 2px; border-radius: 999px; padding: 4px; height: 48px; box-sizing: border-box; }
.skins button { border: 0; border-radius: 999px; padding: 0 12px; font-family: var(--k-mono); font-size: 12px; cursor: pointer; background: transparent; color: var(--k-ink); }
.skins button.on { background: var(--k-accent); color: var(--k-accent-ink); }
@media (max-width: 1440px) {
  .skins, .sound { display: none; }
}
@media (max-width: 1024px) {
  .brand-tag { display: none; }
  .brand { justify-content: center; min-height: 48px; box-sizing: border-box; }
  .search-wrap { width: auto; flex: 1; min-width: 0; max-width: 400px; }
}
@media (max-width: 860px) {
  .top { top: calc(12px + var(--safe-t)); left: calc(12px + var(--safe-l)); right: calc(12px + var(--safe-r)); flex-wrap: wrap; gap: 8px; }
  .brand { padding: 0 14px; min-height: 40px; }
  .brand-name { font-size: 16px; }
  .controls { margin-left: auto; gap: 6px; }
  .search-wrap { order: 3; flex: 1 0 100%; max-width: none; margin: 0; }
  .search { height: 44px; padding: 0 16px; }
  .search input { font-size: 16px; min-width: 0; } /* 16px stops iOS zoom-on-focus */
  kbd, .skins, .sound { display: none; }
  .icon { width: 40px; height: 40px; font-size: 15px; }
  .travel { display: none; }
  .pass { height: 40px; padding: 0 8px; gap: 4px; font-size: 11px; }
  .pass-n { padding: 1px 5px; }
  .travel-label { display: none; }
  .results { top: 50px; max-height: 50dvh; overflow: auto; }
}
</style>

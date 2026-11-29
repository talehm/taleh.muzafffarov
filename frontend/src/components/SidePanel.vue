<script setup lang="ts">
import { ref, watch } from 'vue';
import { storeToRefs } from 'pinia';
import { useCityStore } from '../stores/city';
import { isPlaceholder, realItems } from '../content/derive';
import type { DistrictItem } from '../types/city';

const city = useCityStore();
const { selectedDistrict: sel, tours, profile, loading, error, tour } = storeToRefs(city);

// On phones the welcome content is a bottom sheet that starts collapsed behind a handle button.
// Desktop CSS ignores this flag, so the panel there always shows.
const welcomeOpen = ref(false);
watch([sel, tour], () => { welcomeOpen.value = false; });
function startTour(i: number) { welcomeOpen.value = false; city.startTour(i); }
/** Item rows open the street walk at that item. */
function enterAt(it: DistrictItem) {
  if (!sel.value) return;
  city.enterDistrict(sel.value.slug, realItems(sel.value).indexOf(it));
}

const tourMeta = (stops: number) => `${stops} stop${stops > 1 ? 's' : ''} · ~${Math.max(1, Math.round(stops * 0.4))} min`;
</script>

<template>
  <button
    v-if="!sel && !tour && !welcomeOpen"
    type="button"
    class="handle"
    aria-controls="side-panel"
    :aria-expanded="false"
    @click="welcomeOpen = true"
  >
    <i class="fa-solid fa-circle-info" aria-hidden="true" />Welcome · Tours
  </button>
  <aside id="side-panel" class="side" :class="{ collapsed: !sel && !welcomeOpen, touring: !!tour }">
    <div v-if="sel" :key="sel.slug" class="detail">
      <div class="bar" :style="{ background: sel.color }" />
      <div class="head">
        <div class="head-row">
          <span class="eyebrow">{{ sel.role }}</span>
          <span class="badge" :class="sel.isRealData ? 'real' : 'placeholder'">{{ sel.isRealData ? 'CV data' : 'placeholder' }}</span>
        </div>
        <h2>{{ sel.name }}</h2>
        <p class="desc">{{ sel.description }}</p>
      </div>
      <ul class="items">
        <li v-for="it in sel.items" :key="it.label">
          <component :is="isPlaceholder(it) ? 'div' : 'button'" :type="isPlaceholder(it) ? undefined : 'button'" class="it-row" :class="{ ph: isPlaceholder(it) }" @click="!isPlaceholder(it) && enterAt(it)">
            <span class="ico" :style="{ background: sel.color }"><i :class="sel.icon" aria-hidden="true" /></span>
            <span class="txt">
              <span class="it-label">{{ it.label }}</span>
              <span v-if="it.meta" class="it-meta">{{ it.meta }}</span>
            </span>
            <i v-if="!isPlaceholder(it)" class="fa-solid fa-chevron-right chev" aria-hidden="true" />
          </component>
        </li>
      </ul>
      <div class="actions">
        <button type="button" class="primary" @click="city.enterDistrict(sel.slug)">{{ realItems(sel).length ? 'Walk the street' : 'Enter district' }}</button>
        <button type="button" class="ghost" @click="city.closeSelection()">Back to city</button>
      </div>
    </div>

    <div v-else class="welcome">
      <div class="welcome-top">
        <div class="eyebrow">Welcome</div>
        <button type="button" class="close" aria-label="Close welcome panel" @click="welcomeOpen = false">
          <i class="fa-solid fa-xmark" aria-hidden="true" />
        </button>
      </div>
      <h2>{{ profile?.welcomeTitle || 'Welcome to Taleh’s City' }}</h2>
      <p class="desc">{{ profile?.welcomeText || 'Pick a district and Taleh drives you there, or start a guided tour from the entrance.' }}</p>
      <a v-if="profile?.cvUrl" class="cv" :href="profile.cvUrl" target="_blank" rel="noopener" download>
        <i class="fa-solid fa-download" aria-hidden="true" />Download CV (instant access)
      </a>

      <p v-if="loading" class="note">Loading the city from the CMS…</p>
      <p v-else-if="error" class="note err" role="alert">
        Couldn’t reach the CMS: {{ error }}
        <button type="button" class="retry" @click="city.load()">Retry</button>
      </p>

      <template v-if="tours.length">
        <div class="eyebrow tours-label">Guided tours</div>
        <button v-for="(t, i) in tours" :key="t.slug" type="button" class="tour" @click="startTour(i)">
          <span class="play"><i class="fa-solid fa-play" aria-hidden="true" /></span>
          <span class="tour-txt"><span class="tour-name">{{ t.name }}</span><span class="tour-meta">{{ tourMeta(t.stops.length) }}</span></span>
        </button>
      </template>
    </div>
  </aside>
</template>

<style scoped>
.side { position: absolute; right: 20px; top: 96px; bottom: 136px; width: 370px; background: var(--k-panel-solid); border: 1px solid var(--k-line); border-radius: var(--k-radius); box-shadow: 0 20px 50px -20px rgba(15, 25, 40, 0.45); display: flex; flex-direction: column; overflow: hidden; }
.eyebrow { font-family: var(--k-mono); font-size: 11px; letter-spacing: 0.1em; text-transform: uppercase; color: var(--k-sub); }
h2 { margin: 0; font-family: var(--k-display); font-weight: 800; line-height: 1.05; letter-spacing: -0.01em; }
.desc { margin: 0; font-size: 14px; line-height: 1.5; color: var(--k-sub); }

.detail { display: flex; flex-direction: column; height: 100%; animation: slideIn 0.35s ease-out both; }
.bar { height: 8px; flex: none; }
.head { padding: 20px 22px 14px; display: flex; flex-direction: column; gap: 6px; }
.head h2 { font-size: 28px; }
.head-row { display: flex; align-items: center; gap: 8px; }
.badge { margin-left: auto; font-family: var(--k-mono); font-size: 10px; padding: 3px 8px; border-radius: 999px; }
.badge.real { background: #DDF2E6; color: #1E6B47; }
.badge.placeholder { background: #FCEBCB; color: #8A5A12; }
.items { flex: 1; overflow: auto; padding: 0 14px 10px; margin: 0; list-style: none; }
.items li { border-top: 1px solid var(--k-line); }
.it-row { width: 100%; display: flex; align-items: center; gap: 12px; padding: 12px 8px; border: 0; background: transparent; color: inherit; text-align: left; font: inherit; border-radius: 10px; cursor: pointer; }
.it-row:hover, .it-row:focus-visible { background: rgba(127, 127, 127, 0.1); }
.it-row.ph { cursor: default; opacity: 0.7; }
.it-row.ph:hover { background: transparent; }
.ico { width: 30px; height: 30px; border-radius: 8px; display: flex; align-items: center; justify-content: center; font-size: 12px; color: #1B2A3A; flex: none; }
.txt { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.it-label { font-size: 14px; font-weight: 600; line-height: 1.3; }
.it-meta { font-family: var(--k-mono); font-size: 11px; color: var(--k-sub); }
.chev { margin-left: auto; font-size: 11px; color: var(--k-sub); }
.actions { padding: 14px 18px 18px; display: flex; gap: 8px; border-top: 1px solid var(--k-line); }
.primary { flex: 1; height: 44px; border: 0; border-radius: var(--k-radius); background: var(--k-accent); color: var(--k-accent-ink); font-family: var(--k-body); font-weight: 700; font-size: 14px; cursor: pointer; }
.ghost { height: 44px; padding: 0 16px; border: 1px solid var(--k-line); border-radius: var(--k-radius); background: transparent; color: var(--k-ink); font-family: var(--k-body); font-size: 14px; cursor: pointer; }

.welcome { padding: 22px; display: flex; flex-direction: column; gap: 14px; height: 100%; box-sizing: border-box; overflow: auto; }
.welcome h2 { font-size: 26px; line-height: 1.1; white-space: pre-line; }
.cv { display: flex; align-items: center; justify-content: center; gap: 8px; height: 42px; border-radius: var(--k-radius); border: 1px solid var(--k-line); color: var(--k-ink); font-size: 14px; font-weight: 600; text-decoration: none; }
.cv:hover { border-color: var(--k-accent); }
.tours-label { margin-top: 6px; }
.tour { border: 1px solid var(--k-line); background: transparent; border-radius: 12px; padding: 12px 14px; display: flex; align-items: center; gap: 12px; cursor: pointer; text-align: left; color: var(--k-ink); font-family: var(--k-body); }
.tour:hover, .tour:focus-visible { background: rgba(127, 127, 127, 0.1); }
.play { width: 30px; height: 30px; border-radius: 999px; background: var(--k-accent); color: var(--k-accent-ink); display: flex; align-items: center; justify-content: center; font-size: 11px; flex: none; }
.tour-txt { display: flex; flex-direction: column; gap: 2px; }
.tour-name { font-size: 14px; font-weight: 700; }
.tour-meta { font-family: var(--k-mono); font-size: 11px; color: var(--k-sub); }
.note { margin: 0; font-family: var(--k-mono); font-size: 12px; color: var(--k-sub); }
.note.err { color: #B3261E; }
.retry { margin-left: 6px; border: 1px solid currentColor; background: transparent; color: inherit; border-radius: 999px; padding: 2px 10px; font: inherit; cursor: pointer; }
.welcome-top { display: flex; align-items: center; }
.close, .handle { display: none; }

@media (max-width: 1024px) {
  .side { width: 320px; }
  .head h2 { font-size: 24px; }
}
@media (max-width: 860px) {
  .side { z-index: 5; left: 0; right: 0; top: auto; bottom: 0; width: auto; height: min(48dvh, 480px); border-radius: 22px 22px 0 0; border-bottom: 0; padding-bottom: var(--safe-b); box-shadow: 0 -16px 40px -16px rgba(15, 25, 40, 0.45); animation: sheetUp 0.3s ease-out both; }
  .side.collapsed, .side.touring { display: none; } /* the tour bar carries the narration on phones */
  .detail { animation: none; }
  .welcome { height: auto; max-height: 100%; }
  .side:has(.welcome) { height: auto; max-height: min(70dvh, 600px); }
  .head { padding: 16px 18px 10px; }
  .head h2 { font-size: 22px; }
  .welcome h2 { font-size: 22px; }
  .actions { padding: 12px 14px 14px; }
  .close { display: flex; margin-left: auto; width: 36px; height: 36px; align-items: center; justify-content: center; border: 1px solid var(--k-line); border-radius: 999px; background: transparent; color: var(--k-ink); cursor: pointer; }
  .handle { display: flex; position: absolute; z-index: 2; right: calc(12px + var(--safe-r)); bottom: calc(144px + var(--safe-b)); align-items: center; gap: 8px; height: 40px; padding: 0 16px; border-radius: 999px; border: 0; background: var(--k-accent); color: var(--k-accent-ink); font-family: var(--k-body); font-size: 13px; font-weight: 700; cursor: pointer; box-shadow: 0 10px 24px -10px rgba(15, 25, 40, 0.5); }
}
@keyframes sheetUp { 0% { transform: translateY(24px); opacity: 0; } 100% { transform: none; opacity: 1; } }
</style>

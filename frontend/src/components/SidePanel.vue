<script setup lang="ts">
import { storeToRefs } from 'pinia';
import { useCityStore } from '../stores/city';

const city = useCityStore();
const { selectedDistrict: sel, tours, profile, loading, error } = storeToRefs(city);

const tourMeta = (stops: number) => `${stops} stop${stops > 1 ? 's' : ''} · ~${Math.max(1, Math.round(stops * 0.4))} min`;
</script>

<template>
  <aside class="side">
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
          <span class="ico" :style="{ background: sel.color }"><i :class="sel.icon" aria-hidden="true" /></span>
          <span class="txt">
            <span class="it-label">{{ it.label }}</span>
            <span v-if="it.meta" class="it-meta">{{ it.meta }}</span>
          </span>
          <i class="fa-solid fa-chevron-right chev" aria-hidden="true" />
        </li>
      </ul>
      <div class="actions">
        <button type="button" class="primary" @click="city.go(sel.slug)">Enter district</button>
        <button type="button" class="ghost" @click="city.closeSelection()">Back to city</button>
      </div>
    </div>

    <div v-else class="welcome">
      <div class="eyebrow">Welcome</div>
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
        <button v-for="(t, i) in tours" :key="t.slug" type="button" class="tour" @click="city.startTour(i)">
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
.items li { display: flex; align-items: center; gap: 12px; padding: 12px 8px; border-top: 1px solid var(--k-line); }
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
</style>

<script setup lang="ts">
import { computed } from 'vue';
import { storeToRefs } from 'pinia';
import { PASSPORT_STOPS, RECAP_AT, useCityStore } from '../stores/city';

const city = useCityStore();
const { byId, passport, recapReady } = storeToRefs(city);
const INK = ['#8A5A12', '#2D4A6B', '#1E6B5A', '#3A4F8A', '#8A3A2A'];
const slots = computed(() => PASSPORT_STOPS.filter(s => byId.value[s]).map((s, k) => ({
  slug: s, name: byId.value[s].name.replace(' District', ''), on: passport.value.includes(s), ink: INK[k % INK.length], rot: `${[-8, 6, -4, 9, -10][k % 5]}deg`,
})));
const left = computed(() => Math.max(0, RECAP_AT - passport.value.length));
</script>

<template>
  <div class="pp">
    <div class="cover">
      <span class="k">Visitor passport</span>
      <b>Taleh City</b>
      <p>Each district you walk through gets a stamp. Collect {{ RECAP_AT }} to unlock a one-page recap you can forward to your team.</p>
      <div class="prog" aria-hidden="true"><span :style="{ width: `${passport.length / slots.length * 100}%` }" /></div>
      <span class="cnt">{{ passport.length }} of {{ slots.length }} districts</span>
    </div>
    <div class="page">
      <h2>Stamps</h2>
      <div class="grid">
        <button
          v-for="s in slots"
          :key="s.slug"
          type="button"
          class="slot"
          :aria-label="s.on ? `${s.name}: visited` : `Visit ${s.name}`"
          @click="s.on ? city.enterDistrict(s.slug) : city.go(s.slug)"
        >
          <span v-if="s.on" class="stamp" :style="{ borderColor: s.ink, color: s.ink, transform: `rotate(${s.rot})` }">
            <small>Visited</small><b>{{ s.name }}</b>
          </span>
          <span v-else class="empty"><span aria-hidden="true">+</span>{{ s.name }}</span>
        </button>
        <a v-if="recapReady" class="cta" href="#/recap"><small>Unlocked</small><b>Your recap is ready ›</b></a>
        <div v-else class="cta off"><small>Recap</small><b>{{ left }} more to unlock</b></div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.pp { display: grid; grid-template-columns: 280px minmax(0, 1fr); border-radius: 22px; overflow: hidden; }
.cover { background: #1F3550; color: #F3D9A4; padding: 28px 24px; display: flex; flex-direction: column; gap: 12px; }
.k { font-family: var(--k-mono); font-size: 11px; letter-spacing: 0.18em; text-transform: uppercase; opacity: 0.8; }
.cover b { font-family: var(--k-display); font-weight: 800; font-size: 32px; line-height: 1.05; }
.cover p { margin: 0; font-size: 14px; line-height: 1.5; color: #E9DDC3; }
.prog { margin-top: auto; height: 8px; border-radius: 999px; background: rgba(243, 217, 164, 0.2); overflow: hidden; }
.prog span { display: block; height: 100%; background: #F3D9A4; border-radius: 999px; transition: width 0.4s; }
.cnt { font-family: var(--k-mono); font-size: 12px; }
.page { background: #FBF6EA; color: #1B2A3A; padding: 24px; display: flex; flex-direction: column; gap: 14px; }
h2 { margin: 0; font-family: var(--k-display); font-weight: 800; font-size: 22px; }
.grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
.slot { height: 130px; border-radius: 16px; border: 2px dashed #D8CDB4; background: transparent; display: flex; align-items: center; justify-content: center; cursor: pointer; padding: 0; }
.slot:hover { background: rgba(31, 53, 80, 0.06); }
.stamp { width: 104px; height: 104px; border-radius: 999px; border: 4px solid; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; box-sizing: border-box; }
.stamp small { font-family: var(--k-mono); font-size: 9px; letter-spacing: 0.14em; text-transform: uppercase; }
.stamp b { font-family: var(--k-display); font-size: 14px; line-height: 1.05; text-align: center; padding: 0 8px; }
.empty { display: flex; flex-direction: column; align-items: center; gap: 4px; color: #8A7A5A; font-family: var(--k-body); font-weight: 700; font-size: 13px; }
.empty span { font-size: 22px; line-height: 1; }
.cta { height: 130px; border-radius: 16px; background: var(--k-accent); color: var(--k-accent-ink); text-decoration: none; display: flex; flex-direction: column; justify-content: center; gap: 6px; padding: 0 16px; box-sizing: border-box; }
.cta.off { background: #EFE6D2; color: #6E6046; }
.cta small { font-family: var(--k-mono); font-size: 11px; letter-spacing: 0.1em; text-transform: uppercase; opacity: 0.85; }
.cta b { font-size: 16px; line-height: 1.2; }
@media (max-width: 860px) {
  .pp { grid-template-columns: 1fr; }
  .cover { padding: 18px; gap: 8px; }
  .cover b { font-size: 24px; }
  .grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .slot, .cta { height: 116px; }
  .stamp { width: 92px; height: 92px; }
}
</style>

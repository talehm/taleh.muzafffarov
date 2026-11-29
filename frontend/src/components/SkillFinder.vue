<script setup lang="ts">
import { computed, ref } from 'vue';
import { storeToRefs } from 'pinia';
import { useCityStore } from '../stores/city';
import { facilitySkills, parseYears, realItems, skillMatch, skillsOf, yearsLabel } from '../content/derive';
import NavMap from './NavMap.vue';

const city = useCityStore();
const { byId, districts } = storeToRefs(city);

const groups = computed(() => facilitySkills(byId.value.tech));
const skill = ref<string | null>(null);
const current = computed(() => skill.value ?? groups.value[0]?.skills[0] ?? '');

const evidence = computed(() => {
  const s = current.value; if (!s) return [];
  const out: { place: string; district: string; slug: string; color: string; years: string; from: number | null; index: number }[] = [];
  for (const d of districts.value) {
    realItems(d).forEach((it, index) => {
      const inFacility = d.slug === 'tech' && it.meta.split('·').some(x => skillMatch(x, s));
      const used = d.slug !== 'tech' && (skillsOf(it).some(x => skillMatch(x, s)) || it.label.toLowerCase().includes(s.toLowerCase()));
      if (!inFacility && !used) return;
      out.push({ place: it.label.split(':')[0], district: d.name, slug: d.slug, color: d.color, years: inFacility ? 'skill facility' : yearsLabel(it.meta), from: parseYears(it.meta)?.from ?? null, index });
    });
  }
  return out;
});
const since = computed(() => {
  const f = evidence.value.map(e => e.from).filter((x): x is number => x !== null);
  return f.length ? `used in projects since ${Math.min(...f)}` : 'listed in the facility';
});
const marks = computed(() => evidence.value.reduce<Record<string, number>>((m, e) => ({ ...m, [e.slug]: (m[e.slug] ?? 0) + 1 }), {}));
</script>

<template>
  <div class="sf">
    <div class="head">
      <h2>Pick a skill. See where it was used.</h2>
      <p>Evidence instead of skill bars: every place that used it lights up on the map.</p>
    </div>
    <div class="grid">
      <div class="map-col">
        <NavMap :marks="marks" :pickable="false" dim />
        <div class="where">{{ evidence.length }} place{{ evidence.length === 1 ? '' : 's' }} for <b>{{ current }}</b></div>
      </div>
      <div class="right">
        <div v-for="g in groups" :key="g.group" class="group">
          <span class="g">{{ g.group }}</span>
          <button
            v-for="s in g.skills"
            :key="s"
            type="button"
            class="chip"
            :class="{ on: s === current }"
            :aria-pressed="s === current"
            @click="skill = s"
          >{{ s }}</button>
        </div>
        <div class="ev">
          <div class="ev-head"><b>{{ current }}</b><span>{{ since }}</span></div>
          <div v-for="e in evidence" :key="e.slug + e.place" class="row">
            <span class="sw" :style="{ background: e.color }" />
            <span class="place">{{ e.place }}</span>
            <span class="dist">{{ e.district }}</span>
            <span class="yrs">{{ e.years }}</span>
            <button v-if="e.slug !== 'tech'" type="button" class="go" @click="city.enterDistrict(e.slug, e.index)">Go ›</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.sf { padding: 22px; display: flex; flex-direction: column; gap: 14px; }
.head h2 { margin: 0; font-family: var(--k-display); font-weight: 800; font-size: 26px; }
.head p { margin: 4px 0 0; font-size: 14px; color: var(--k-sub); }
.grid { display: grid; grid-template-columns: 260px minmax(0, 1fr); gap: 20px; align-items: start; }
.where { margin-top: 8px; font-size: 14px; color: var(--k-sub); }
.where b { color: var(--k-ink); }
.right { display: flex; flex-direction: column; gap: 10px; min-width: 0; }
.group { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.g { width: 78px; font-family: var(--k-mono); font-size: 11px; letter-spacing: 0.06em; text-transform: uppercase; color: var(--k-sub); }
.chip { height: 34px; padding: 0 12px; border-radius: 999px; border: 2px solid var(--k-line); background: #fff; color: #1B2A3A; font-family: var(--k-body); font-weight: 700; font-size: 13px; cursor: pointer; }
.chip:hover { border-color: var(--k-accent); }
.chip.on { background: var(--k-accent); border-color: var(--k-accent); color: var(--k-accent-ink); }
.ev { border-top: 1px solid var(--k-line); padding-top: 10px; }
.ev-head { display: flex; align-items: baseline; gap: 12px; }
.ev-head b { font-family: var(--k-display); font-size: 22px; }
.ev-head span { font-family: var(--k-mono); font-size: 12px; color: var(--k-sub); }
.row { display: flex; align-items: center; gap: 10px; padding: 9px 0; border-bottom: 1px solid var(--k-line); }
.sw { width: 12px; height: 12px; border-radius: 4px; flex: none; }
.place { font-weight: 700; font-size: 14px; }
.dist { font-size: 12px; color: var(--k-sub); }
.yrs { margin-left: auto; font-family: var(--k-mono); font-size: 11px; color: var(--k-sub); white-space: nowrap; }
.go { height: 32px; padding: 0 12px; border-radius: 999px; border: 1px solid var(--k-line); background: transparent; color: var(--k-ink); font-family: var(--k-body); font-weight: 700; font-size: 12px; cursor: pointer; }
@media (max-width: 860px) {
  .sf { padding: 16px; }
  .grid { grid-template-columns: 1fr; }
  .map-col { width: 200px; }
  .dist { display: none; }
}
</style>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { storeToRefs } from 'pinia';
import { useCityStore } from '../stores/city';
import { ROLES, hasKeyword, itemText, realItems, roleFromText, yearsLabel } from '../content/derive';
import NavMap from './NavMap.vue';

const city = useCityStore();
const { byId } = storeToRefs(city);
const ORDER = ['business', 'innovation', 'tech', 'education'];

const role = ref('Full-stack');
const jd = ref('');
const found = ref<string[] | null>(null);

const matches = computed(() => {
  const keys = ROLES[role.value];
  const out: { place: string; slug: string; district: string; color: string; why: string; index: number }[] = [];
  for (const slug of ORDER) {
    const d = byId.value[slug]; if (!d) continue;
    realItems(d).forEach((it, index) => {
      const hits = keys.filter(k => hasKeyword(itemText(it), k));
      if (!hits.length) return;
      const years = yearsLabel(it.meta);
      out.push({ place: it.label, slug, district: d.name, color: d.color, index, why: [years, it.skills || (slug === 'tech' ? it.meta : '')].filter(Boolean).join(' · ') || hits.join(', ') });
    });
  }
  return out;
});
const marks = computed(() => matches.value.reduce<Record<string, number>>((m, x) => ({ ...m, [x.slug]: (m[x.slug] ?? 0) + 1 }), {}));
const stops = computed(() => ORDER.filter(s => marks.value[s]));

function pick(r: string) { role.value = r; found.value = null; }
function match() {
  const r = roleFromText(jd.value);
  if (r) { role.value = r.role; found.value = r.found; } else found.value = [];
}
function drive() { city.startCustomTour(stops.value, `${role.value} fit`); }
</script>

<template>
  <div class="rf">
    <section class="ask">
      <div class="intro"><span class="face" aria-hidden="true">T</span><p>Tell me what you’re hiring for, and I’ll only show you the places that matter.</p></div>
      <h2 id="rf-title">What role are you hiring for?</h2>
      <div class="roles" role="group" aria-labelledby="rf-title">
        <button v-for="r in Object.keys(ROLES)" :key="r" type="button" :class="{ on: r === role }" :aria-pressed="r === role" @click="pick(r)">{{ r }}</button>
      </div>
      <div class="or"><span />or<span /></div>
      <label class="jd">Paste the job description
        <textarea v-model="jd" rows="4" placeholder="We’re looking for an engineer with Vue, Node.js and Docker…" />
      </label>
      <button type="button" class="find" :disabled="!jd.trim()" @click="match">Find matches</button>
      <p v-if="found && found.length" class="found" role="status">Found in your text: {{ found.join(' · ') }} → matched as {{ role }}</p>
      <p v-else-if="found" class="found none" role="status">No known skills found. Try picking a role above.</p>
    </section>
    <section class="res" aria-live="polite">
      <div class="map-col">
        <NavMap :marks="marks" :pickable="false" dim />
        <div class="num"><b>{{ matches.length }}</b><span>places match <strong>{{ role }}</strong></span></div>
        <button type="button" class="drive" :disabled="!stops.length" @click="drive">
          <b>Drive me through these ›</b><small>{{ stops.length }} district{{ stops.length === 1 ? '' : 's' }} · Taleh narrates each one</small>
        </button>
      </div>
      <ol class="list">
        <li v-for="(m, k) in matches" :key="m.slug + m.place">
          <span class="n">{{ k + 1 }}</span>
          <span class="tx">
            <button type="button" class="place" @click="city.enterDistrict(m.slug, m.index)">{{ m.place }}</button>
            <span class="d"><span class="sw" :style="{ background: m.color }" />{{ m.district }}</span>
            <span class="why">{{ m.why }}</span>
          </span>
        </li>
      </ol>
    </section>
  </div>
</template>

<style scoped>
.rf { display: grid; grid-template-columns: 420px minmax(0, 1fr); gap: 22px; padding: 24px; }
.ask { display: flex; flex-direction: column; gap: 14px; }
.intro { display: flex; gap: 12px; align-items: flex-start; }
.face { flex: none; width: 36px; height: 36px; border-radius: 999px; background: #1C1F24; color: #F6F2E9; display: flex; align-items: center; justify-content: center; font-family: var(--k-display); font-weight: 800; }
.intro p { margin: 0; font-size: 15px; line-height: 1.45; padding-top: 6px; }
h2 { margin: 0; font-family: var(--k-display); font-weight: 800; font-size: 26px; }
.roles { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.roles button { height: 52px; border-radius: 14px; border: 2px solid var(--k-line); background: #fff; color: #1B2A3A; font-family: var(--k-body); font-weight: 800; font-size: 15px; cursor: pointer; }
.roles button:hover { border-color: var(--k-accent); }
.roles .on { background: var(--k-accent); border-color: var(--k-accent); color: var(--k-accent-ink); }
.or { display: flex; align-items: center; gap: 10px; color: var(--k-sub); font-size: 13px; }
.or span { flex: 1; height: 1px; background: var(--k-line); }
.jd { display: flex; flex-direction: column; gap: 6px; font-weight: 700; font-size: 14px; }
textarea { resize: vertical; border-radius: 12px; border: 1px solid var(--k-line); background: #fff; padding: 12px; font-family: var(--k-body); font-size: 15px; color: #1B2A3A; }
.find { height: 46px; border-radius: 14px; border: 1px solid var(--k-ink); background: transparent; color: var(--k-ink); font-family: var(--k-body); font-weight: 800; font-size: 15px; cursor: pointer; }
.find:disabled { opacity: 0.45; cursor: default; }
.found { margin: 0; padding: 10px 12px; border-radius: 12px; background: #E8EFFD; color: #1F4AA8; font-size: 13px; font-weight: 600; }
.found.none { background: #FCEBCB; color: #8A5A12; }
.res { display: grid; grid-template-columns: 260px minmax(0, 1fr); gap: 20px; min-width: 0; }
.map-col { display: flex; flex-direction: column; gap: 12px; }
.num { display: flex; flex-direction: column; }
.num b { font-family: var(--k-display); font-size: 40px; line-height: 1; }
.num span { font-size: 14px; color: var(--k-sub); }
.num strong { color: var(--k-ink); }
.drive { display: flex; flex-direction: column; align-items: flex-start; gap: 2px; padding: 14px 16px; border: 0; border-radius: 16px; background: var(--k-accent); color: var(--k-accent-ink); font-family: var(--k-body); cursor: pointer; text-align: left; }
.drive b { font-size: 15px; }
.drive small { font-family: var(--k-mono); font-size: 11px; opacity: 0.85; }
.drive:disabled { opacity: 0.45; cursor: default; }
.list { list-style: none; margin: 0; padding: 0; overflow: auto; max-height: 560px; }
.list li { display: flex; gap: 12px; padding: 11px 0; border-top: 1px solid var(--k-line); }
.n { flex: none; width: 26px; height: 26px; border-radius: 999px; background: var(--k-ink); color: var(--k-panel-solid); display: flex; align-items: center; justify-content: center; font-family: var(--k-mono); font-size: 12px; }
.tx { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
.place { border: 0; background: none; padding: 0; text-align: left; font-family: var(--k-body); font-weight: 800; font-size: 15px; color: var(--k-ink); cursor: pointer; }
.place:hover { color: var(--k-accent); text-decoration: underline; }
.d { display: flex; align-items: center; gap: 6px; font-size: 13px; color: var(--k-sub); }
.sw { width: 10px; height: 10px; border-radius: 3px; }
.why { font-family: var(--k-mono); font-size: 12px; color: #1F4AA8; }
@media (max-width: 1100px) { .rf { grid-template-columns: 1fr; } }
@media (max-width: 860px) {
  .rf { padding: 16px; }
  .res { grid-template-columns: 1fr; }
  .map-col :deep(.map) { width: 200px; }
  .list { max-height: none; }
}
</style>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { storeToRefs } from 'pinia';
import { useCityStore } from '../stores/city';
import { parseYears, realItems, yearsLabel } from '../content/derive';

const city = useCityStore();
const { byId, milestones, currentYear } = storeToRefs(city);

const jobs = computed(() => realItems(byId.value.business).map(it => {
  const [company, ...role] = it.label.split(':');
  return { company: company.trim(), role: role.join(':').trim(), span: yearsLabel(it.meta), y: parseYears(it.meta) };
}).filter(j => j.y));
const floors = computed(() => {
  if (!jobs.value.length) return [];
  const first = Math.min(...jobs.value.map(j => j.y!.from));
  const out = [];
  for (let y = first; y <= currentYear.value; y++) {
    out.push({ year: y, roles: jobs.value.filter(j => j.y!.from <= y && y <= (j.y!.to ?? currentYear.value)), event: milestones.value[y] && !/\[P\]/.test(milestones.value[y]) ? milestones.value[y] : '' });
  }
  return out;
});
const pick = ref<number | null>(null);
const idx = computed(() => pick.value ?? floors.value.length - 1);
const floor = computed(() => floors.value[idx.value]);
const go = (i: number) => { pick.value = Math.max(0, Math.min(floors.value.length - 1, i)); };
</script>

<template>
  <div class="elev">
    <div class="intro">
      <span class="face" aria-hidden="true">T</span>
      <p>The tower’s height is how long I stayed, not how important it was. Ride up one floor per year.</p>
    </div>
    <div class="grid">
      <nav class="panel" aria-label="Floors, one per year">
        <div class="now"><span>Floor</span><b>{{ floor?.year }}</b></div>
        <div class="floors">
          <button
            v-for="(f, k) in floors.slice().reverse()"
            :key="f.year"
            type="button"
            :class="{ on: floors.length - 1 - k === idx, two: f.roles.length > 1 }"
            :aria-pressed="floors.length - 1 - k === idx"
            @click="go(floors.length - 1 - k)"
          ><span class="dot" />{{ f.year }}<span v-if="f.event" class="star" aria-label="milestone">★</span></button>
        </div>
      </nav>
      <article v-if="floor" :key="floor.year" class="detail">
        <div class="eyebrow">Floor {{ floor.year }} · {{ floor.roles.length === 1 ? 'one job' : floor.roles.length ? `${floor.roles.length} jobs` : 'studying' }}</div>
        <div v-for="r in floor.roles" :key="r.company" class="role">
          <span class="ic"><i class="fa-solid fa-building" aria-hidden="true" /></span>
          <span><b>{{ r.company }}</b><span class="r">{{ r.role }}</span><span class="span">{{ r.span }}</span></span>
        </div>
        <p v-if="!floor.roles.length" class="gap">No office this year.</p>
        <div v-if="floor.event" class="event"><span />{{ floor.event }}</div>
        <div class="btns">
          <button type="button" class="ghost" :disabled="idx === 0" @click="go(idx - 1)">▼ Earlier</button>
          <button type="button" class="primary" :disabled="idx === floors.length - 1" @click="go(idx + 1)">▲ Next year</button>
        </div>
      </article>
    </div>
  </div>
</template>

<style scoped>
.elev { padding: 22px; display: flex; flex-direction: column; gap: 16px; }
.intro { display: flex; gap: 12px; align-items: flex-start; }
.face { flex: none; width: 36px; height: 36px; border-radius: 999px; background: #1C1F24; color: #F6F2E9; display: flex; align-items: center; justify-content: center; font-family: var(--k-display); font-weight: 800; }
.intro p { margin: 0; font-size: 15px; line-height: 1.45; padding-top: 6px; }
.grid { display: grid; grid-template-columns: 180px minmax(0, 1fr); gap: 18px; align-items: start; }
.panel { background: #20262F; border-radius: 18px; padding: 14px 12px; display: flex; flex-direction: column; gap: 8px; }
.now { display: flex; justify-content: space-between; align-items: center; padding: 0 4px; font-family: var(--k-mono); font-size: 11px; letter-spacing: 0.1em; text-transform: uppercase; color: #8EA0B4; }
.now b { font-family: var(--k-display); font-size: 26px; color: #FF7A2F; letter-spacing: 0; }
.floors { display: flex; flex-direction: column; gap: 5px; max-height: 440px; overflow: auto; }
.floors button { height: 40px; border-radius: 10px; border: 2px solid #3A4350; background: #2A313B; color: #EAF0F6; font-family: var(--k-mono); font-size: 14px; display: flex; align-items: center; gap: 10px; padding: 0 12px; cursor: pointer; flex: none; }
.floors button:hover { border-color: #FF7A2F; }
.floors .dot { width: 8px; height: 8px; border-radius: 999px; background: #8EA0B4; }
.floors .two .dot { background: #3DD6B5; }
.floors .on { background: #FF7A2F; border-color: #FF7A2F; color: #0E1116; }
.floors .on .dot { background: #0E1116; }
.star { margin-left: auto; font-size: 11px; }
.detail { display: flex; flex-direction: column; gap: 14px; animation: up 0.3s ease-out both; }
.eyebrow { font-family: var(--k-mono); font-size: 11px; letter-spacing: 0.1em; text-transform: uppercase; color: var(--k-sub); }
.role { display: flex; gap: 12px; align-items: flex-start; }
.ic { width: 40px; height: 40px; border-radius: 10px; background: #AEB7C0; color: #1B2A3A; display: flex; align-items: center; justify-content: center; flex: none; }
.role > span:last-child { display: flex; flex-direction: column; gap: 2px; }
.role b { font-family: var(--k-display); font-size: 22px; line-height: 1.1; }
.r { font-size: 15px; font-weight: 600; }
.span { font-family: var(--k-mono); font-size: 12px; color: var(--k-sub); }
.gap { margin: 0; color: var(--k-sub); }
.event { display: flex; align-items: center; gap: 10px; padding: 10px 12px; border-radius: 12px; background: #FFF2E8; color: #8A4A12; font-size: 14px; font-weight: 600; }
.event span { width: 8px; height: 8px; border-radius: 999px; background: #FF7A2F; flex: none; }
.btns { display: flex; gap: 8px; margin-top: 4px; }
.btns button { flex: 1; height: 46px; border-radius: 14px; font-family: var(--k-body); font-weight: 800; font-size: 15px; cursor: pointer; }
.btns button:disabled { opacity: 0.45; cursor: default; }
.ghost { border: 1px solid var(--k-line); background: transparent; color: var(--k-ink); }
.primary { border: 0; background: var(--k-accent); color: var(--k-accent-ink); }
@media (max-width: 860px) {
  .elev { padding: 16px; }
  .grid { grid-template-columns: 1fr; }
  .floors { flex-direction: row; overflow-x: auto; max-height: none; }
  .floors button { width: auto; }
}
@keyframes up { 0% { opacity: 0; transform: translateY(8px); } 100% { opacity: 1; transform: none; } }
</style>

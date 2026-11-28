<script setup lang="ts">
import { computed } from 'vue';
import { storeToRefs } from 'pinia';
import { useCityStore } from '../stores/city';

const city = useCityStore();
const { year, playing, milestones, milestone, currentYear, timelineStart, timelineEnd } = storeToRefs(city);

const span = computed(() => Math.max(1, timelineEnd.value - timelineStart.value));
const pct = (y: number) => ((y - timelineStart.value) / span.value) * 100;

const years = computed(() => {
  const out = [];
  for (let y = timelineStart.value; y <= timelineEnd.value; y++) {
    const on = y === year.value;
    const m = !!milestones.value[y];
    out.push({
      y,
      on,
      future: y > currentYear.value,
      milestone: m,
      label: y % 5 === 0 || y === timelineStart.value || y === currentYear.value || on ? String(y) : '',
      title: milestones.value[y] || String(y),
      size: on ? 18 : m ? 12 : 6,
      mt: on ? 15 : m ? 18 : 21,
      lt: on ? 4 : m ? 7 : 10,
    });
  }
  return out;
});
</script>

<template>
  <div class="timeline">
    <button type="button" class="play" :aria-label="playing ? 'Pause timeline' : 'Replay the city’s history'" @click="city.togglePlay()">
      <i :class="playing ? 'fa-solid fa-pause' : 'fa-solid fa-clock-rotate-left'" aria-hidden="true" />
    </button>
    <div class="year">
      <span class="eyebrow">City in</span>
      <span class="year-num">{{ year }}</span>
    </div>
    <div class="track">
      <div class="rail" />
      <div class="fill" :style="{ width: `${pct(Math.min(year, currentYear))}%` }" />
      <div class="ahead" :style="{ left: `${pct(currentYear)}%` }" />
      <button
        v-for="t in years"
        :key="t.y"
        type="button"
        class="tick"
        :title="t.title"
        :aria-label="`${t.y}${t.milestone ? ': ' + t.title : ''}`"
        :aria-pressed="t.on"
        :style="{ left: `${pct(t.y)}%` }"
        @click="city.setYear(t.y)"
      >
        <span
          class="dot"
          :class="{ on: t.on, future: t.future && !t.on, milestone: t.milestone && !t.on && !t.future }"
          :style="{ width: `${t.size}px`, height: `${t.size}px`, marginTop: `${t.mt}px` }"
        />
        <span class="lbl" :class="{ on: t.on }" :style="{ marginTop: `${t.lt}px` }">{{ t.label }}</span>
      </button>
    </div>
    <div class="milestone">
      <span class="eyebrow">Milestone</span>
      {{ milestone }}
    </div>
  </div>
</template>

<style scoped>
.timeline { position: absolute; left: 20px; right: 20px; bottom: 20px; height: 100px; background: var(--k-panel); border: 1px solid var(--k-line); border-radius: var(--k-radius); display: flex; align-items: center; gap: 20px; padding: 0 24px; box-shadow: 0 10px 30px -12px rgba(15, 25, 40, 0.35); box-sizing: border-box; }
.play { width: 48px; height: 48px; border-radius: 999px; border: 0; background: var(--k-accent); color: var(--k-accent-ink); cursor: pointer; font-size: 15px; flex: none; }
.year { display: flex; flex-direction: column; flex: none; width: 110px; }
.eyebrow { font-family: var(--k-mono); font-size: 10px; letter-spacing: 0.1em; text-transform: uppercase; color: var(--k-sub); display: block; margin-bottom: 4px; }
.year .eyebrow { margin-bottom: 0; }
.year-num { font-family: var(--k-display); font-weight: 800; font-size: 34px; line-height: 1; }
.track { flex: 1; position: relative; height: 60px; }
.rail, .fill, .ahead { position: absolute; top: 22px; height: 4px; border-radius: 999px; }
.rail { left: 0; right: 0; background: var(--k-line); }
.fill { left: 0; background: var(--k-accent); transition: width 0.3s; }
.ahead { right: 0; border-radius: 0; background: repeating-linear-gradient(90deg, var(--k-alt) 0 6px, transparent 6px 11px); }
.tick { position: absolute; top: 0; transform: translateX(-50%); border: 0; background: transparent; cursor: pointer; display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 0; }
.dot { border-radius: 999px; background: var(--k-sub); border: 2px solid var(--k-panel-solid); box-sizing: content-box; }
.dot.milestone { background: var(--k-ink); }
.dot.future { background: var(--k-alt); }
.dot.on { background: var(--k-accent); }
.lbl { font-family: var(--k-mono); font-size: 10px; color: var(--k-sub); min-height: 12px; }
.lbl.on { color: var(--k-ink); }
.milestone { flex: none; width: 230px; font-size: 13px; line-height: 1.4; }
@media (max-width: 1024px) {
  .milestone { width: 170px; font-size: 12px; }
  .year { width: 84px; }
  .year-num { font-size: 28px; }
}
@media (max-width: 860px) {
  .timeline { left: calc(12px + var(--safe-l)); right: calc(12px + var(--safe-r)); bottom: calc(12px + var(--safe-b)); height: 72px; gap: 12px; padding: 0 14px; }
  .play { width: 40px; height: 40px; font-size: 13px; }
  .year { width: auto; }
  .year-num { font-size: 22px; }
  .milestone { display: none; }
  .track { height: 52px; }
  .lbl:not(.on) { visibility: hidden; }
}
</style>

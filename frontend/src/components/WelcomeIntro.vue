<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { storeToRefs } from 'pinia';
import { useCityStore } from '../stores/city';

const city = useCityStore();
const { introActive, introLines, tours, profile } = storeToRefs(city);

const TYPE_MS = 30;
const LINE_PAUSE_MS = 650;

const li = ref(0);
const ch = ref(0);
const done = ref(false);
const head = ref<{ x: number; y: number; visible: boolean } | null>(null);
const primary = ref<HTMLButtonElement | null>(null);
let typer: ReturnType<typeof setTimeout> | undefined;
let raf = 0;

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

const shown = computed(() => introLines.value.slice(0, li.value + 1).map((full, i) => ({
  text: i < li.value || done.value ? full : full.slice(0, ch.value),
  typing: !done.value && i === li.value,
})));

function finish() {
  clearTimeout(typer);
  li.value = introLines.value.length - 1;
  ch.value = introLines.value[li.value]?.length ?? 0;
  done.value = true;
  city.setTalking(false);
  nextTick(() => primary.value?.focus({ preventScroll: true }));
}
function step() {
  const line = introLines.value[li.value] ?? '';
  if (ch.value < line.length) { ch.value++; typer = setTimeout(step, TYPE_MS); return; }
  if (li.value + 1 < introLines.value.length) {
    typer = setTimeout(() => { li.value++; ch.value = 0; step(); }, LINE_PAUSE_MS);
    return;
  }
  finish();
}
function start() {
  clearTimeout(typer);
  li.value = 0; ch.value = 0; done.value = false;
  if (reduced()) { finish(); return; }
  city.setTalking(true);
  step();
}

function follow() {
  head.value = city.avatarScreen();
  raf = requestAnimationFrame(follow);
}

// The bubble sits beside Taleh's head on wide screens; on phones CSS turns it into a bottom card.
const bubbleStyle = computed(() => {
  const h = head.value;
  if (!h?.visible) return { left: '55%', top: '30%' };
  const w = window.innerWidth, H = window.innerHeight;
  return {
    left: `${Math.min(Math.max(h.x + 80, 16), w - 500)}px`,
    top: `${Math.min(Math.max(h.y - 130, 90), H - 470)}px`,
  };
});
const ringStyle = computed(() => (head.value?.visible ? { left: `${head.value.x}px`, top: `${head.value.y}px` } : { display: 'none' }));

const tourIndex = computed(() => {
  const i = tours.value.findIndex(t => t.slug === 'career');
  return i >= 0 ? i : 0;
});
const tourMinutes = computed(() => {
  const stops = tours.value[tourIndex.value]?.stops.length ?? 3;
  return Math.max(1, Math.round(stops * 0.6));
});

function showAround() { if (tours.value.length) city.startTour(tourIndex.value); else city.go('business'); }
function onKey(e: KeyboardEvent) { if (e.key === 'Escape' && introActive.value) city.endIntro(); }

watch(introActive, on => {
  cancelAnimationFrame(raf);
  if (on) { start(); follow(); } else { clearTimeout(typer); city.setTalking(false); }
}, { immediate: false });
// Lines can arrive from the CMS after the intro already started typing the fallback.
watch(() => introLines.value.join('\n'), (now, before) => { if (now !== before && introActive.value && !done.value) start(); });

onMounted(() => {
  window.addEventListener('keydown', onKey);
  if (introActive.value) { start(); follow(); }
});
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKey);
  clearTimeout(typer); cancelAnimationFrame(raf);
});
</script>

<template>
  <Transition name="intro">
    <div v-if="introActive" class="intro" role="dialog" aria-modal="false" aria-label="Welcome from Taleh">
      <div v-if="!done" class="ring" :style="ringStyle" aria-hidden="true"><span /><span /></div>

      <div class="top">
        <div class="brand">{{ profile?.headline || 'TALEH CITY' }}</div>
        <button type="button" class="skip" @click="city.endIntro()">Skip intro ›</button>
      </div>

      <section class="bubble" :style="bubbleStyle">
        <span class="tail" aria-hidden="true" />
        <div class="who">
          <span>Taleh</span>
          <span v-if="!done" class="bars" aria-hidden="true"><i /><i /><i /></span>
          <span class="mute">sound off</span>
        </div>
        <div class="lines" aria-live="polite">
          <p v-for="(l, i) in shown" :key="i" :class="{ first: i === 0 }">{{ l.text }}<span v-if="l.typing" class="caret" aria-hidden="true">▍</span></p>
        </div>
        <Transition name="pop">
          <div v-if="done" class="choices">
            <button ref="primary" type="button" class="primary" @click="showAround">
              <i class="fa-solid fa-car-side" aria-hidden="true" />Show me around
              <span class="mins">{{ tourMinutes }} min</span>
            </button>
            <div class="pair">
              <button type="button" class="choice" @click="city.enterDistrict('business')">Jump to experience</button>
              <a v-if="profile?.cvUrl" class="choice" :href="profile.cvUrl" target="_blank" rel="noopener" download @click="city.endIntro()">Download CV</a>
              <button v-else type="button" class="choice" @click="city.enterDistrict('gate')">Contact &amp; CV</button>
            </div>
            <button type="button" class="choice fit" @click="city.openOverlay('rolefit')"><i class="fa-solid fa-user-check" aria-hidden="true" />Does he fit my role?</button>
            <button type="button" class="explore" @click="city.endIntro()">I’ll explore on my own</button>
          </div>
        </Transition>
        <button v-if="!done" type="button" class="hurry" @click="finish">Show all</button>
      </section>
    </div>
  </Transition>
</template>

<style scoped>
.intro { position: absolute; inset: 0; z-index: 10; pointer-events: none; }
.intro > * { pointer-events: auto; }
.intro .ring { pointer-events: none; }

.ring { position: absolute; width: 150px; height: 150px; transform: translate(-50%, -50%); }
.ring span { position: absolute; inset: 0; border-radius: 999px; border: 3px solid #fff; animation: ring 1.3s ease-out infinite; }
.ring span + span { animation-delay: 0.65s; }

.top { position: absolute; top: calc(20px + var(--safe-t)); left: calc(20px + var(--safe-l)); right: calc(20px + var(--safe-r)); display: flex; justify-content: space-between; align-items: center; pointer-events: none; }
.top > * { pointer-events: auto; }
.brand { background: var(--k-panel); border: 1px solid var(--k-line); border-radius: var(--k-radius); padding: 10px 16px; font-family: var(--k-display); font-weight: 800; font-size: 20px; box-shadow: 0 10px 30px -12px rgba(15, 25, 40, 0.35); }
.skip { height: 44px; padding: 0 18px; border-radius: 999px; border: 1px solid rgba(255, 255, 255, 0.7); background: rgba(27, 42, 58, 0.55); color: #fff; font-family: var(--k-mono); font-size: 13px; cursor: pointer; }
.skip:hover { background: rgba(27, 42, 58, 0.75); }

.bubble { position: absolute; width: 470px; box-sizing: border-box; background: var(--k-panel-solid); color: var(--k-ink); border-radius: 22px; padding: 20px 22px 22px; display: flex; flex-direction: column; gap: 14px; box-shadow: 0 24px 60px -20px rgba(15, 25, 40, 0.55); animation: pop 0.35s ease-out both; }
.tail { position: absolute; left: -10px; top: 118px; width: 22px; height: 22px; background: var(--k-panel-solid); transform: rotate(45deg); border-radius: 4px; }
.who { display: flex; align-items: center; gap: 10px; font-family: var(--k-mono); font-size: 12px; letter-spacing: 0.1em; text-transform: uppercase; color: var(--k-sub); }
.mute { margin-left: auto; font-size: 11px; letter-spacing: 0; text-transform: none; }
.bars { display: flex; align-items: center; gap: 3px; height: 14px; }
.bars i { width: 3px; height: 14px; border-radius: 2px; background: var(--k-accent); animation: bar 0.5s ease-in-out infinite; }
.bars i:nth-child(2) { animation-delay: 0.15s; }
.bars i:nth-child(3) { animation-delay: 0.3s; }
.lines { display: flex; flex-direction: column; gap: 8px; min-height: 140px; }
.lines p { margin: 0; font-size: 17px; font-weight: 500; line-height: 1.4; }
.lines p.first { font-family: var(--k-display); font-weight: 800; font-size: 26px; line-height: 1.15; }
.caret { color: var(--k-accent); animation: blink 0.8s steps(1) infinite; }

.choices { display: flex; flex-direction: column; gap: 8px; }
.primary { display: flex; align-items: center; gap: 12px; height: 52px; padding: 0 18px; border: 0; border-radius: 14px; background: var(--k-accent); color: var(--k-accent-ink); font-family: var(--k-body); font-weight: 800; font-size: 15px; cursor: pointer; }
.primary:hover { filter: brightness(0.92); }
.mins { margin-left: auto; font-family: var(--k-mono); font-size: 12px; font-weight: 500; opacity: 0.85; }
.pair { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.choice { display: flex; align-items: center; justify-content: center; height: 46px; border-radius: 12px; border: 1px solid var(--k-line); background: transparent; color: var(--k-ink); font-family: var(--k-body); font-weight: 700; font-size: 14px; cursor: pointer; text-decoration: none; box-sizing: border-box; }
.choice:hover, .explore:hover { background: rgba(127, 127, 127, 0.12); }
.fit { gap: 8px; }
.explore { height: 44px; border: 0; border-radius: 12px; background: transparent; color: var(--k-sub); font-family: var(--k-body); font-weight: 700; font-size: 14px; cursor: pointer; }
.hurry { align-self: flex-end; border: 0; background: transparent; color: var(--k-sub); font-family: var(--k-mono); font-size: 11px; cursor: pointer; padding: 4px 0; text-decoration: underline; }

@media (max-width: 860px) {
  .ring { width: 80px; height: 80px; }
  .top { top: calc(12px + var(--safe-t)); left: calc(12px + var(--safe-l)); right: calc(12px + var(--safe-r)); }
  .brand { font-size: 16px; padding: 8px 12px; }
  .skip { font-size: 12px; padding: 0 16px; }
  .bubble { left: calc(10px + var(--safe-l)) !important; right: calc(10px + var(--safe-r)); top: auto !important; bottom: calc(12px + var(--safe-b)); width: auto; padding: 16px; gap: 12px; max-height: 62dvh; overflow: auto; }
  .tail { left: 50%; top: -9px; margin-left: -10px; width: 20px; height: 20px; }
  .lines { min-height: 120px; gap: 6px; }
  .lines p { font-size: 15px; }
  .lines p.first { font-size: 22px; }
  .primary { height: 50px; }
}

.intro-leave-active { transition: opacity 0.35s; }
.intro-leave-to { opacity: 0; }
.pop-enter-active { transition: opacity 0.3s, transform 0.3s; }
.pop-enter-from { opacity: 0; transform: translateY(8px); }
@keyframes ring { 0% { transform: scale(0.7); opacity: 0.75; } 100% { transform: scale(1.5); opacity: 0; } }
@keyframes bar { 0%, 100% { transform: scaleY(0.35); } 50% { transform: scaleY(1); } }
@keyframes blink { 0%, 49% { opacity: 1; } 50%, 100% { opacity: 0; } }
@keyframes pop { 0% { opacity: 0; transform: translateY(8px) scale(0.97); } 100% { opacity: 1; transform: none; } }
</style>

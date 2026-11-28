<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { storeToRefs } from 'pinia';
import { useCityStore } from '../stores/city';

const city = useCityStore();
const { drive, byId, plan, tour, activeTour, introActive } = storeToRefs(city);

const show = computed(() => !!drive.value && !introActive.value);
const dest = computed(() => (drive.value ? byId.value[drive.value.to] ?? null : null));
const line = computed(() => dest.value?.subtitle || (drive.value ? `Driving to ${drive.value.name}.` : ''));
const mode = computed(() => {
  if (tour.value && activeTour.value) return `Tour · ${activeTour.value.name} · stop ${tour.value.i + 1}/${activeTour.value.stops.length}`;
  return 'Free drive · you choose the stops';
});
const spots = computed(() => (plan.value?.spots ?? []).filter(s => s.id !== 'gate'));

// Taleh narrates the destination while driving.
const ch = ref(0);
let typer: ReturnType<typeof setInterval> | undefined;
watch([show, line], () => {
  clearInterval(typer);
  ch.value = 0;
  if (!show.value) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { ch.value = line.value.length; return; }
  typer = setInterval(() => { if (ch.value >= line.value.length) clearInterval(typer); else ch.value++; }, 28);
}, { immediate: true });
onBeforeUnmount(() => clearInterval(typer));
const typing = computed(() => ch.value < line.value.length);

function pick(id: string) {
  if (id === drive.value?.to) return;
  city.stopTour(); // the visitor took the wheel: leave the guided tour
  city.go(id);
}
function exitTour() { city.stopTour(); city.skipDrive(); }
</script>

<template>
  <Transition name="cab">
    <div v-if="show && drive" class="cab" role="region" aria-label="Inside the car">
      <div class="glass" aria-hidden="true" />
      <div class="mirror" aria-hidden="true" />
      <div class="dash" aria-hidden="true" />
      <svg class="wheel" viewBox="0 0 430 430" aria-hidden="true">
        <circle cx="215" cy="215" r="190" fill="none" stroke="#0E1116" stroke-width="34" />
        <circle cx="215" cy="215" r="190" fill="none" stroke="#2A313B" stroke-width="6" />
        <path d="M40 230 H175 M255 230 H390 M215 255 V400" stroke="#0E1116" stroke-width="30" stroke-linecap="round" />
        <circle cx="215" cy="228" r="48" fill="#0E1116" />
        <circle cx="215" cy="228" r="16" fill="#FF7A2F" />
      </svg>

      <div class="mode"><span class="dot" />{{ mode }}</div>
      <div class="ctl">
        <button type="button" @click="city.skipDrive()">Skip drive ›</button>
        <button v-if="tour" type="button" @click="exitTour">Exit tour</button>
      </div>

      <div class="talk">
        <span class="face" aria-hidden="true">T</span>
        <div class="say">
          <div class="who">
            <span>Taleh · driving</span>
            <span v-if="typing" class="bars" aria-hidden="true"><i /><i /><i /></span>
          </div>
          <p aria-live="polite">{{ line.slice(0, ch) }}<span v-if="typing" class="caret" aria-hidden="true">▍</span></p>
        </div>
      </div>

      <nav class="nav" aria-label="Navigation map">
        <div class="nav-head">
          <i class="fa-solid fa-location-arrow" aria-hidden="true" />
          <span class="eyebrow">Navigation</span>
          <span class="hint">Tap a district to go there</span>
        </div>
        <div class="map" :style="plan ? { backgroundImage: `url(&quot;${plan.src}&quot;)` } : undefined">
          <button
            v-for="s in spots"
            :key="s.id"
            type="button"
            class="spot"
            :class="{ on: s.id === drive.to }"
            :aria-label="`Drive to ${s.name}`"
            :aria-current="s.id === drive.to ? 'location' : undefined"
            :title="s.name"
            :style="{ left: `${s.left}%`, top: `${s.top}%`, width: `${s.size}%` }"
            @click="pick(s.id)"
          />
        </div>
        <div class="dest">
          <div class="dest-row">
            <span class="sw" :style="{ background: dest?.color }" />
            <span class="eyebrow">Driving to</span>
          </div>
          <div class="dest-name">{{ drive.name }}</div>
          <div class="eta" aria-hidden="true"><div :key="drive.to" /></div>
        </div>
      </nav>
    </div>
  </Transition>
</template>

<style scoped>
.cab { --gl: 70px; --gt: 54px; --gb: 270px; position: absolute; inset: 0; z-index: 8; overflow: hidden; pointer-events: none; color: #EAF0F6; font-family: var(--k-body); }
.cab > .mode, .cab > .ctl, .cab > .talk, .cab > .nav { pointer-events: auto; }
.glass { position: absolute; left: var(--gl); right: var(--gl); top: var(--gt); bottom: var(--gb); border-radius: 56px 56px 26px 26px; box-shadow: 0 0 0 100vmax #171C23, inset 0 0 60px rgba(0, 0, 0, 0.35); }
.mirror { position: absolute; left: 50%; top: calc(var(--gt) - 14px); width: 240px; height: 58px; margin-left: -120px; border-radius: 16px; background: #222933; border: 3px solid #0E1116; box-shadow: inset 0 0 0 6px #3A4350; }
.dash { position: absolute; left: -40px; right: -40px; bottom: -40px; height: calc(var(--gb) + 60px); background: #20262F; border-radius: 50% 50% 0 0 / 70px 70px 0 0; box-shadow: inset 0 3px 0 #2C3440; }
.wheel { position: absolute; left: 12%; top: calc(100% - var(--gb) - 30px); width: 430px; height: 430px; animation: sway 4s ease-in-out infinite; }

.mode { position: absolute; top: calc(var(--gt) + 62px); left: calc(var(--gl) + 40px); height: 40px; display: flex; align-items: center; gap: 8px; padding: 0 16px; border-radius: 999px; background: rgba(14, 17, 22, 0.6); font-family: var(--k-mono); font-size: 12px; max-width: 45%; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; box-sizing: border-box; }
.dot { width: 8px; height: 8px; border-radius: 999px; background: #FF7A2F; flex: none; }
.ctl { position: absolute; top: calc(var(--gt) + 62px); right: calc(var(--gl) + 40px); display: flex; gap: 8px; }
.ctl button { height: 40px; padding: 0 16px; border-radius: 999px; border: 1px solid rgba(255, 255, 255, 0.45); background: rgba(14, 17, 22, 0.6); color: #fff; font-family: var(--k-mono); font-size: 12px; cursor: pointer; }
.ctl button:hover { background: rgba(255, 255, 255, 0.2); }

.talk { position: absolute; left: max(24px, calc(100% - 96px - 392px - 460px)); bottom: calc(var(--gb) + 30px); width: 420px; display: flex; gap: 14px; align-items: flex-end; }
.face { flex: none; width: 52px; height: 52px; border-radius: 999px; background: #1C1F24; border: 3px solid #F6F2E9; display: flex; align-items: center; justify-content: center; color: #F6F2E9; font-family: var(--k-display); font-weight: 800; font-size: 21px; box-sizing: border-box; }
.say { flex: 1; background: #F6F2E9; color: #1B2A3A; border-radius: 20px 20px 20px 6px; padding: 14px 18px 16px; box-shadow: 0 24px 50px -20px rgba(0, 0, 0, 0.6); display: flex; flex-direction: column; gap: 8px; }
.who { display: flex; align-items: center; gap: 10px; font-family: var(--k-mono); font-size: 11px; letter-spacing: 0.1em; text-transform: uppercase; color: #5B6675; }
.say p { margin: 0; font-size: 16px; font-weight: 500; line-height: 1.45; min-height: 70px; }
.bars { display: flex; align-items: center; gap: 3px; height: 12px; }
.bars i { width: 3px; height: 12px; border-radius: 2px; background: #2F6FED; animation: bar 0.5s ease-in-out infinite; }
.bars i:nth-child(2) { animation-delay: 0.15s; }
.bars i:nth-child(3) { animation-delay: 0.3s; }
.caret { color: #2F6FED; animation: blink 0.8s steps(1) infinite; }

.nav { position: absolute; right: 96px; bottom: 34px; width: 392px; background: #0E1116; border: 1px solid #2C3440; border-radius: 22px; padding: 14px; box-sizing: border-box; display: flex; flex-direction: column; gap: 10px; box-shadow: 0 30px 60px -20px rgba(0, 0, 0, 0.7); }
.nav-head { display: flex; align-items: center; gap: 8px; padding: 0 4px; color: #8EA0B4; font-size: 12px; }
.eyebrow { font-family: var(--k-mono); font-size: 11px; letter-spacing: 0.1em; text-transform: uppercase; color: #8EA0B4; }
.hint { margin-left: auto; }
.map { position: relative; width: 100%; aspect-ratio: 1; border-radius: 14px; overflow: hidden; background-color: #93BE72; background-size: cover; background-position: center; }
.spot { position: absolute; aspect-ratio: 1; min-width: 32px; transform: translate(-50%, -50%); border-radius: 999px; border: 2px solid transparent; background: transparent; padding: 0; cursor: pointer; box-sizing: border-box; transition: border-color 0.15s, background 0.15s; }
.spot:hover, .spot:focus-visible { border-color: #fff; background: rgba(255, 255, 255, 0.22); }
.spot.on { border-color: #FF7A2F; background: rgba(255, 122, 47, 0.22); animation: ping 1.2s ease-out infinite; cursor: default; }
.dest { display: flex; flex-direction: column; gap: 8px; padding: 2px 4px 4px; }
.dest-row { display: flex; align-items: center; gap: 10px; }
.sw { width: 12px; height: 12px; border-radius: 4px; }
.dest-name { font-family: var(--k-display); font-weight: 800; font-size: 24px; line-height: 1; }
.eta { height: 6px; border-radius: 999px; background: #2C3440; overflow: hidden; }
.eta div { height: 100%; width: 0; border-radius: 999px; background: #2F6FED; animation: fill 7s linear forwards; }

@media (max-width: 1100px) and (min-width: 861px) {
  .talk { left: 24px; width: min(420px, calc(100% - 96px - 392px - 48px)); }
}
@media (max-width: 860px) {
  .cab { --gl: 14px; --gt: calc(34px + var(--safe-t)); --gb: calc(236px + var(--safe-b)); }
  .glass { border-radius: 30px 30px 18px 18px; }
  .mirror { width: 120px; height: 34px; margin-left: -60px; top: calc(var(--gt) - 8px); border-radius: 10px; border-width: 2px; box-shadow: inset 0 0 0 4px #3A4350; }
  .dash { height: calc(var(--gb) + 34px); border-radius: 50% 50% 0 0 / 40px 40px 0 0; }
  .wheel { left: -110px; top: calc(100% - 204px); width: 300px; height: 300px; }
  .mode { top: calc(var(--gt) + 42px); left: 26px; height: 36px; font-size: 11px; padding: 0 12px; max-width: calc(100% - 200px); }
  .ctl { top: calc(var(--gt) + 38px); right: 26px; }
  .ctl button { height: 44px; padding: 0 12px; font-size: 11px; }
  .talk { left: 22px; right: 22px; width: auto; bottom: calc(var(--safe-b) + 312px); gap: 10px; }
  .face { width: 40px; height: 40px; font-size: 16px; border-width: 2px; }
  .say { padding: 12px 14px 14px; }
  .say p { font-size: 14px; min-height: 60px; }
  .nav { right: 10px; bottom: calc(12px + var(--safe-b)); width: 226px; padding: 10px; gap: 8px; border-radius: 18px; }
  .hint { display: none; }
  .spot { min-width: 40px; }
  .dest-name { font-size: 16px; }
}

.cab-enter-active, .cab-leave-active { transition: opacity 0.4s; }
.cab-enter-from, .cab-leave-to { opacity: 0; }
@keyframes sway { 0%, 100% { transform: rotate(-4deg); } 50% { transform: rotate(5deg); } }
@keyframes bar { 0%, 100% { transform: scaleY(0.35); } 50% { transform: scaleY(1); } }
@keyframes blink { 0%, 49% { opacity: 1; } 50%, 100% { opacity: 0; } }
@keyframes fill { 0% { width: 4%; } 100% { width: 96%; } }
@keyframes ping { 0% { box-shadow: 0 0 0 0 rgba(255, 122, 47, 0.7); } 100% { box-shadow: 0 0 0 14px rgba(255, 122, 47, 0); } }
</style>

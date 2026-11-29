<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { storeToRefs } from 'pinia';
import { useCityStore, type Overlay } from '../stores/city';
import { skillsOf, yearsLabel } from '../content/derive';
import type { DistrictItem } from '../types/city';
import CareerElevator from './CareerElevator.vue';
import SkillFinder from './SkillFinder.vue';
import DiplomaWall from './DiplomaWall.vue';
import ContactCard from './ContactCard.vue';

const city = useCityStore();
const { walk, walkDistrict: d, walkItems, overlay, introActive, nextDistrict, recapReady, passport } = storeToRefs(city);

/** Each district's signature view, shown instead of the street when chosen. */
const SIGNATURE: Record<string, { o: Exclude<Overlay, null>; label: string; icon: string }> = {
  business: { o: 'elevator', label: 'Ride the elevator', icon: 'fa-solid fa-elevator' },
  tech: { o: 'skills', label: 'Skill finder', icon: 'fa-solid fa-magnifying-glass' },
  education: { o: 'diplomas', label: 'Diploma wall', icon: 'fa-solid fa-award' },
  gate: { o: 'contact', label: 'Contact card', icon: 'fa-solid fa-address-card' },
};
const sig = computed(() => (d.value ? SIGNATURE[d.value.slug] ?? null : null));
const showSig = computed(() => !!sig.value && overlay.value === sig.value.o);
const show = computed(() => !!walk.value && !!d.value && !introActive.value);

const stop = computed(() => (walk.value && !walk.value.ended ? walkItems.value[walk.value.i] ?? null : null));
const item = computed(() => stop.value?.item ?? null);
const n = computed(() => walkItems.value.length);

const KIND: Record<string, string> = { business: 'Job', innovation: 'Project', education: 'Education', tech: 'Facility', gate: 'About', park: 'Place' };
function split(it: DistrictItem) {
  const [head, ...rest] = it.label.split(':');
  return { title: head.trim(), sub: rest.join(':').trim() };
}
/** What Taleh says at the door, built only from CMS facts. */
function lineFor(slug: string, it: DistrictItem) {
  const { title, sub } = split(it), years = yearsLabel(it.meta), skills = skillsOf(it);
  const when = years ? ` (${years.replace(' → now', ' to today').replace(' → ', '–')})` : '';
  switch (slug) {
    case 'business': return sub ? `${title}: I worked here as ${sub}${when}.` : `${title}${when}.`;
    case 'innovation': return `This is ${title}${when}.${skills.length ? ` Built with ${skills.join(', ')}.` : ''}`;
    case 'education': return `${title}${sub ? `, ${sub}` : ''}${when}.`;
    case 'tech': return `${title}: ${it.meta.split('·').map(s => s.trim()).join(', ')}.`;
    default: return `${it.label}${it.meta ? `: ${it.meta}` : ''}.`;
  }
}
const line = computed(() => (d.value && item.value ? lineFor(d.value.slug, item.value) : ''));
const detail = computed(() => {
  const it = item.value; if (!it || !d.value) return null;
  const { title, sub } = split(it);
  const isTech = d.value.slug === 'tech';
  return {
    kind: KIND[d.value.slug] ?? 'Stop',
    years: yearsLabel(it.meta),
    title, sub,
    chips: isTech ? it.meta.split('·').map(s => s.trim()).filter(Boolean) : skillsOf(it),
    note: !yearsLabel(it.meta) && !isTech ? it.meta : '',
    rows: ([['Problem', it.problem], ['I built', it.built], ['Result', it.result]] as const).filter(([, v]) => !!v) as [string, string][],
    link: it.link ? { url: it.link, label: it.linkLabel || 'Open link' } : null,
  };
});

// ---- typing + talking ----
const ch = ref(0);
let typer: ReturnType<typeof setInterval> | undefined;
watch([line, show, showSig], () => {
  clearInterval(typer); ch.value = 0;
  if (!show.value || showSig.value || !line.value) { city.setTalking(false); return; }
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { ch.value = line.value.length; return; }
  city.setTalking(true);
  typer = setInterval(() => {
    if (ch.value >= line.value.length) { clearInterval(typer); city.setTalking(false); } else ch.value++;
  }, 26);
}, { immediate: true });
const typing = computed(() => ch.value < line.value.length);

// ---- bubble follows Taleh's head ----
const head = ref<{ x: number; y: number; visible: boolean } | null>(null);
let raf = 0;
function follow() { head.value = city.avatarScreen(); raf = requestAnimationFrame(follow); }
watch(show, on => { cancelAnimationFrame(raf); if (on) follow(); }, { immediate: true });
onBeforeUnmount(() => { cancelAnimationFrame(raf); clearInterval(typer); city.setTalking(false); });
const bubbleStyle = computed(() => {
  const h = head.value;
  if (!h?.visible) return { left: '24px', top: '45%' };
  return {
    left: `${Math.max(16, Math.min(h.x - 460, window.innerWidth - 980))}px`,
    top: `${Math.max(90, Math.min(h.y - 80, window.innerHeight - 260))}px`,
  };
});
const ringStyle = computed(() => (head.value?.visible ? { left: `${head.value.x}px`, top: `${head.value.y}px` } : { display: 'none' }));

const stamped = computed(() => !!d.value && passport.value.includes(d.value.slug));
function toggleSig() { if (sig.value) city.openOverlay(showSig.value ? null : sig.value.o); }
</script>

<template>
  <div v-if="show && d && walk" class="walk" role="region" :aria-label="`Walking through ${d.name}`">
    <div v-if="typing && !showSig && !walk.ended" class="ring" :style="ringStyle" aria-hidden="true"><span /></div>

    <header class="bar">
      <div class="pill">
        <span class="sw" :style="{ background: d.color }" />
        <span class="name">{{ d.name }}</span>
        <span v-if="!showSig" class="count">{{ walk.ended ? `all ${n} seen` : `stop ${walk.i + 1} of ${n}` }}</span>
      </div>
      <div v-if="!showSig" class="dots" aria-hidden="true">
        <span v-for="k in n" :key="k" :class="{ on: walk.ended || k - 1 <= walk.i }" />
      </div>
      <button v-if="sig" type="button" class="sig-btn" :aria-pressed="showSig" @click="toggleSig">
        <i :class="showSig ? 'fa-solid fa-person-walking' : sig.icon" aria-hidden="true" />{{ showSig ? 'Walk the street' : sig.label }}
      </button>
      <button type="button" class="leave" @click="city.leaveDistrict()">Leave district <span aria-hidden="true">×</span></button>
    </header>

    <!-- signature view -->
    <section v-if="showSig" class="sig panel">
      <CareerElevator v-if="overlay === 'elevator'" />
      <SkillFinder v-else-if="overlay === 'skills'" />
      <DiplomaWall v-else-if="overlay === 'diplomas'" />
      <ContactCard v-else-if="overlay === 'contact'" />
    </section>

    <!-- street walk -->
    <template v-else-if="!walk.ended && detail">
      <div class="bubble" :style="bubbleStyle">
        <span class="tail" aria-hidden="true" />
        <div class="who">Taleh<span v-if="typing" class="bars" aria-hidden="true"><i /><i /><i /></span></div>
        <p aria-live="polite">{{ line.slice(0, ch) }}<span v-if="typing" class="caret" aria-hidden="true">▍</span></p>
      </div>

      <article :key="walk.i" class="card panel">
        <div class="stripe" :style="{ background: d.color }" />
        <div class="m-line">
          <div class="who">Taleh<span v-if="typing" class="bars" aria-hidden="true"><i /><i /><i /></span></div>
          <p>{{ line.slice(0, ch) }}<span v-if="typing" class="caret" aria-hidden="true">▍</span></p>
        </div>
        <div class="body">
          <div class="eyebrow">{{ detail.kind }}<template v-if="detail.years"> · {{ detail.years }}</template></div>
          <h2>{{ detail.title }}</h2>
          <p v-if="detail.sub" class="sub">{{ detail.sub }}</p>
          <p v-if="detail.note" class="note">{{ detail.note }}</p>
          <ul v-if="detail.chips.length" class="chips" aria-label="Stack">
            <li v-for="c in detail.chips" :key="c">{{ c }}</li>
          </ul>
          <dl v-if="detail.rows.length" class="rows">
            <div v-for="[k, v] in detail.rows" :key="k"><dt>{{ k }}</dt><dd>{{ v }}</dd></div>
          </dl>
          <a v-if="detail.link" class="link" :href="detail.link.url" target="_blank" rel="noopener">
            <i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true" />{{ detail.link.label }}
          </a>
        </div>
        <div class="nav">
          <button type="button" class="prev" :disabled="walk.i === 0" aria-label="Previous stop" @click="city.prevStop()">‹ <span class="wide">Previous</span></button>
          <button type="button" class="next" @click="city.nextStop()">
            <template v-if="walk.i + 1 < n">Next: {{ split(walkItems[walk.i + 1].item).title }} ›</template>
            <template v-else>End of the street ›</template>
          </button>
        </div>
      </article>

      <nav class="stops" aria-label="Stops on this street">
        <button
          v-for="(s, k) in walkItems"
          :key="k"
          type="button"
          :class="{ on: k === walk.i }"
          :aria-current="k === walk.i ? 'step' : undefined"
          @click="city.walkTo(k)"
        ><span class="k">{{ k + 1 }}</span>{{ split(s.item).title }}</button>
      </nav>
    </template>

    <!-- end of the street -->
    <section v-else-if="walk.ended" class="end" aria-label="Where to next">
      <div v-if="stamped" class="stamp" aria-label="Passport stamp">
        <span class="s1">Visited</span><span class="s2">{{ d.name.replace(' District', '') }}</span><span class="s3">passport {{ passport.length }} / 5</span>
      </div>
      <h2>Where to next?</h2>
      <button v-if="nextDistrict" type="button" class="exit primary" @click="city.go(nextDistrict.slug)">
        <span class="ic"><i class="fa-solid fa-car-side" aria-hidden="true" /></span>
        <span class="tx"><b>Next: {{ nextDistrict.name }}</b><small>Taleh’s pick · {{ nextDistrict.items.length }} stops</small></span>
        <span class="go" aria-hidden="true">›</span>
      </button>
      <button type="button" class="exit" @click="city.openOverlay('map')">
        <span class="ic"><i class="fa-solid fa-location-arrow" aria-hidden="true" /></span>
        <span class="tx"><b>Back to the car</b><small>Pick any district on the map</small></span>
      </button>
      <button type="button" class="exit" @click="city.openOverlay('contact')">
        <span class="ic"><i class="fa-solid fa-envelope" aria-hidden="true" /></span>
        <span class="tx"><b>Contact Taleh</b><small>Email, LinkedIn, CV</small></span>
      </button>
      <div class="end-links">
        <button type="button" class="textbtn" @click="city.prevStop()">‹ Back to the last stop</button>
        <a v-if="recapReady" href="#/recap">See your recap ›</a>
      </div>
    </section>
  </div>
</template>

<style scoped>
.walk { position: absolute; inset: 0; z-index: 7; pointer-events: none; color: var(--k-ink); }
.walk > * { pointer-events: auto; }
.walk > .ring { pointer-events: none; }
.panel { background: var(--k-panel-solid); border-radius: 22px; box-shadow: 0 30px 70px -24px rgba(15, 25, 40, 0.6); }

.ring { position: absolute; width: 96px; height: 96px; transform: translate(-50%, -50%); }
.ring span { position: absolute; inset: 0; border-radius: 999px; border: 3px solid #fff; animation: ring 1.3s ease-out infinite; }

.bar { position: absolute; top: calc(20px + var(--safe-t)); left: calc(20px + var(--safe-l)); right: calc(20px + var(--safe-r)); display: flex; align-items: center; gap: 12px; pointer-events: none; }
.bar > * { pointer-events: auto; }
.pill { display: flex; align-items: center; gap: 10px; height: 48px; padding: 0 18px; border-radius: var(--k-radius); background: var(--k-panel); border: 1px solid var(--k-line); box-shadow: 0 10px 30px -12px rgba(15, 25, 40, 0.35); min-width: 0; }
.sw { width: 12px; height: 12px; border-radius: 4px; flex: none; }
.name { font-family: var(--k-display); font-weight: 800; font-size: 18px; white-space: nowrap; }
.count { font-family: var(--k-mono); font-size: 12px; color: var(--k-sub); white-space: nowrap; }
.dots { display: flex; gap: 6px; width: 200px; pointer-events: none; }
.dots span { flex: 1; height: 6px; border-radius: 999px; background: rgba(255, 255, 255, 0.65); }
.dots span.on { background: var(--k-accent); }
.sig-btn, .leave { height: 44px; padding: 0 16px; border-radius: 999px; font-family: var(--k-mono); font-size: 13px; cursor: pointer; display: flex; align-items: center; gap: 8px; white-space: nowrap; }
.sig-btn { margin-left: auto; border: 0; background: var(--k-accent); color: var(--k-accent-ink); font-weight: 500; }
.leave { border: 1px solid rgba(255, 255, 255, 0.7); background: rgba(27, 42, 58, 0.55); color: #fff; }
.sig-btn + .leave { margin-left: 0; }
.bar > .leave:first-of-type { margin-left: auto; }

.bubble { position: absolute; width: 400px; box-sizing: border-box; background: var(--k-panel-solid); border-radius: 20px; padding: 14px 18px 16px; box-shadow: 0 24px 60px -20px rgba(15, 25, 40, 0.55); display: flex; flex-direction: column; gap: 6px; }
.tail { position: absolute; right: -10px; top: 64px; width: 22px; height: 22px; background: var(--k-panel-solid); transform: rotate(45deg); border-radius: 4px; }
.who { display: flex; align-items: center; gap: 10px; font-family: var(--k-mono); font-size: 11px; letter-spacing: 0.1em; text-transform: uppercase; color: var(--k-sub); }
.bubble p, .m-line p { margin: 0; font-size: 16px; font-weight: 500; line-height: 1.45; min-height: 46px; }
.bars { display: flex; align-items: center; gap: 3px; height: 12px; }
.bars i { width: 3px; height: 12px; border-radius: 2px; background: var(--k-accent); animation: bar 0.5s ease-in-out infinite; }
.bars i:nth-child(2) { animation-delay: 0.15s; }
.bars i:nth-child(3) { animation-delay: 0.3s; }
.caret { color: var(--k-accent); animation: blink 0.8s steps(1) infinite; }

.card { position: absolute; right: calc(40px + var(--safe-r)); top: 96px; max-height: calc(100% - 192px); width: 480px; display: flex; flex-direction: column; overflow: hidden; animation: slideIn 0.35s ease-out both; }
.stripe { height: 8px; flex: none; }
.m-line { display: none; }
.body { flex: 1; overflow: auto; padding: 22px 26px 16px; display: flex; flex-direction: column; gap: 10px; }
.eyebrow { font-family: var(--k-mono); font-size: 11px; letter-spacing: 0.1em; text-transform: uppercase; color: var(--k-sub); }
.body h2 { margin: 0; font-family: var(--k-display); font-weight: 800; font-size: 30px; line-height: 1.05; }
.sub { margin: 0; font-size: 16px; font-weight: 700; }
.note { margin: 0; font-size: 14px; color: var(--k-sub); }
.chips { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 6px; }
.chips li { font-family: var(--k-mono); font-size: 12px; padding: 4px 10px; border-radius: 999px; background: #fff; border: 1px solid var(--k-line); color: #1B2A3A; }
.rows { margin: 4px 0 0; }
.rows div { display: grid; grid-template-columns: 90px minmax(0, 1fr); gap: 12px; padding: 12px 0; border-top: 1px solid var(--k-line); }
.rows dt { font-family: var(--k-mono); font-size: 11px; letter-spacing: 0.08em; text-transform: uppercase; color: var(--k-sub); padding-top: 2px; }
.rows dd { margin: 0; font-size: 15px; line-height: 1.45; }
.link { align-self: flex-start; display: flex; align-items: center; gap: 8px; height: 40px; padding: 0 14px; border-radius: 12px; border: 1px solid var(--k-line); color: var(--k-ink); text-decoration: none; font-weight: 700; font-size: 14px; }
.nav { display: flex; gap: 8px; padding: 14px 18px 18px; border-top: 1px solid var(--k-line); }
.prev { height: 50px; padding: 0 18px; border-radius: 14px; border: 1px solid var(--k-line); background: transparent; color: var(--k-ink); font-family: var(--k-body); font-weight: 700; font-size: 15px; cursor: pointer; }
.prev:disabled { opacity: 0.4; cursor: default; }
.next { flex: 1; min-width: 0; height: 50px; padding: 0 14px; border: 0; border-radius: 14px; background: var(--k-accent); color: var(--k-accent-ink); font-family: var(--k-body); font-weight: 800; font-size: 15px; cursor: pointer; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

.stops { position: absolute; left: calc(40px + var(--safe-l)); right: 560px; bottom: calc(28px + var(--safe-b)); display: flex; gap: 8px; flex-wrap: wrap; }
.stops button { height: 44px; padding: 0 14px; border-radius: 999px; border: 1px solid var(--k-line); background: var(--k-panel); color: var(--k-ink); font-family: var(--k-body); font-weight: 700; font-size: 13px; cursor: pointer; display: flex; align-items: center; gap: 8px; }
.stops button.on { border: 2px solid var(--k-accent); }
.stops .k { font-family: var(--k-mono); font-size: 11px; color: var(--k-sub); }

.sig { position: absolute; right: calc(40px + var(--safe-r)); top: 96px; max-height: calc(100% - 136px); width: min(760px, calc(100% - 80px)); overflow: auto; animation: slideIn 0.35s ease-out both; }

.end { position: absolute; right: calc(40px + var(--safe-r)); top: 96px; width: 470px; display: flex; flex-direction: column; gap: 12px; }
.end h2 { margin: 0 0 4px; font-family: var(--k-display); font-weight: 800; font-size: 30px; color: #fff; text-shadow: 0 2px 16px rgba(0, 0, 0, 0.4); }
.exit { display: flex; align-items: center; gap: 14px; padding: 16px 20px; border-radius: 18px; border: 2px solid transparent; background: var(--k-panel-solid); color: var(--k-ink); text-align: left; font-family: var(--k-body); cursor: pointer; animation: up 0.4s ease-out both; }
.exit:hover { border-color: var(--k-accent); }
.exit.primary { background: var(--k-accent); color: var(--k-accent-ink); }
.ic { width: 44px; height: 44px; border-radius: 12px; background: rgba(127, 127, 127, 0.16); display: flex; align-items: center; justify-content: center; flex: none; font-size: 17px; }
.tx { display: flex; flex-direction: column; gap: 2px; }
.tx b { font-size: 16px; }
.tx small { font-size: 13px; opacity: 0.8; }
.go { margin-left: auto; font-size: 22px; }
.end-links { display: flex; justify-content: space-between; align-items: center; }
.end-links a, .textbtn { color: #fff; font-weight: 700; font-size: 14px; text-shadow: 0 1px 8px rgba(0, 0, 0, 0.45); }
.textbtn { border: 0; background: none; cursor: pointer; font-family: var(--k-body); padding: 8px 0; }
.stamp { align-self: flex-end; margin-bottom: -28px; width: 130px; height: 130px; border-radius: 999px; border: 4px solid var(--k-accent); color: var(--k-accent); background: var(--k-panel); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; box-sizing: border-box; transform: rotate(-8deg); animation: stamp 0.6s cubic-bezier(0.2, 0.8, 0.3, 1.2) 0.2s both; }
.s1, .s3 { font-family: var(--k-mono); font-size: 10px; letter-spacing: 0.1em; text-transform: uppercase; }
.s2 { font-family: var(--k-display); font-weight: 800; font-size: 18px; text-align: center; line-height: 1.05; padding: 0 10px; }

@media (max-width: 1100px) and (min-width: 861px) {
  .card { width: 420px; }
  .bubble { width: 340px; }
  .stops { right: 480px; }
  .dots { display: none; }
}
@media (max-width: 860px) {
  .bar { top: calc(12px + var(--safe-t)); left: calc(12px + var(--safe-l)); right: calc(12px + var(--safe-r)); gap: 8px; }
  .pill { height: 40px; padding: 0 12px; }
  .name { font-size: 15px; }
  .count, .dots { display: none; }
  .sig-btn { height: 44px; padding: 0 12px; font-size: 0; gap: 0; }
  .sig-btn i { font-size: 15px; }
  .leave { height: 44px; padding: 0 14px; font-size: 0; }
  .leave span { font-size: 18px; }
  .bubble, .stops, .ring { display: none; }
  .card { left: 0; right: 0; top: auto; bottom: 0; width: auto; max-height: min(58dvh, 500px); border-radius: 22px 22px 0 0; padding-bottom: var(--safe-b); }
  .stripe { display: none; }
  .m-line { display: flex; flex-direction: column; gap: 6px; padding: 14px 18px 10px; border-bottom: 1px solid var(--k-line); }
  .m-line p { font-size: 14px; min-height: 40px; }
  .body { padding: 14px 18px 8px; }
  .body h2 { font-size: 24px; }
  .rows div { grid-template-columns: 1fr; gap: 4px; }
  .nav { padding: 10px 14px 14px; }
  .wide { display: none; }
  .sig { left: 0; right: 0; top: auto; bottom: 0; width: auto; max-height: 78dvh; border-radius: 22px 22px 0 0; padding-bottom: var(--safe-b); }
  .end { left: calc(12px + var(--safe-l)); right: calc(12px + var(--safe-r)); top: auto; bottom: calc(12px + var(--safe-b)); width: auto; }
  .end h2 { font-size: 24px; }
  .stamp { width: 96px; height: 96px; margin-bottom: -20px; }
}
@keyframes ring { 0% { transform: scale(0.7); opacity: 0.75; } 100% { transform: scale(1.5); opacity: 0; } }
@keyframes bar { 0%, 100% { transform: scaleY(0.35); } 50% { transform: scaleY(1); } }
@keyframes blink { 0%, 49% { opacity: 1; } 50%, 100% { opacity: 0; } }
@keyframes up { 0% { opacity: 0; transform: translateY(10px); } 100% { opacity: 1; transform: none; } }
@keyframes stamp { 0% { opacity: 0; transform: scale(1.8) rotate(-18deg); } 60% { opacity: 1; transform: scale(0.92) rotate(-8deg); } 100% { opacity: 1; transform: scale(1) rotate(-8deg); } }
</style>

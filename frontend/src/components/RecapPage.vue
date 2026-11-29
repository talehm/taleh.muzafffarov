<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { storeToRefs } from 'pinia';
import { useCityStore } from '../stores/city';
import { skinVars } from '../theme/skins';
import { contactFrom, facilitySkills, parseYears, realItems, skillsOf, yearsLabel } from '../content/derive';

const city = useCityStore();
const { k, byId, profile, passport, loading, error, content } = storeToRefs(city);
const vars = computed(() => skinVars(k.value));
onMounted(() => { if (!content.value) city.load(); });

const split = (label: string) => { const [a, ...b] = label.split(':'); return { a: a.trim(), b: b.join(':').trim() }; };
const jobs = computed(() => realItems(byId.value.business).map(it => ({ ...split(it.label), years: yearsLabel(it.meta), y: parseYears(it.meta) }))
  .sort((x, y) => (y.y?.from ?? 0) - (x.y?.from ?? 0)));
const projects = computed(() => realItems(byId.value.innovation).map(it => ({ name: it.label, years: yearsLabel(it.meta), stack: skillsOf(it).join(' · '), result: it.result })));
const skills = computed(() => facilitySkills(byId.value.tech));
const education = computed(() => realItems(byId.value.education).map(it => ({ ...split(it.label), years: yearsLabel(it.meta) })));
const contact = computed(() => contactFrom(byId.value.gate));

const facts = computed(() => {
  const out: { k: string; v: string }[] = [];
  const now = jobs.value.filter(j => j.y && j.y.to === null).sort((a, b) => a.y!.from - b.y!.from)[0];
  if (now) out.push({ k: 'Now', v: `${now.b || 'Working'} at ${now.a} since ${now.y!.from}` });
  const first = jobs.value[jobs.value.length - 1];
  if (first?.y) out.push({ k: 'Started', v: `${first.b || first.a} in ${first.y.from}` });
  const deg = education.value.filter(e => /m\.?sc/i.test(e.b))[0] ?? education.value.find(e => e.b);
  if (deg) out.push({ k: 'Studied', v: `${deg.b}, ${deg.a}` });
  if (contact.value.languages) out.push({ k: 'Speaks', v: contact.value.languages });
  return out;
});
const visited = (slug: string) => passport.value.includes(slug);

const link = computed(() => `${location.origin}${location.pathname}#/recap`);
const copied = ref(false);
async function copy() {
  try { await navigator.clipboard.writeText(link.value); } catch { /* select-and-copy still works */ }
  copied.value = true; setTimeout(() => { copied.value = false; }, 1800);
}
</script>

<template>
  <main class="recap" :style="vars">
    <div class="wrap">
      <a class="back" href="#/">‹ Back to the city</a>
      <p v-if="loading && !content" class="state">Loading…</p>
      <p v-else-if="error && !content" class="state err" role="alert">Couldn’t load the content: {{ error }} <button type="button" @click="city.load()">Retry</button></p>
      <template v-else>
        <header class="card head">
          <div class="who">
            <span class="eyebrow">Your visit to Taleh City · recap</span>
            <h1>{{ profile?.fullName || 'Taleh Muzaffarov' }}</h1>
            <p v-if="contact.role" class="role">{{ contact.role }}<template v-if="contact.roleNote"> · {{ contact.roleNote }}</template></p>
            <span v-if="profile?.availability" class="avail"><span />{{ profile.availability }}</span>
          </div>
          <div class="acts">
            <a v-if="profile?.cvUrl" class="primary" :href="profile.cvUrl" target="_blank" rel="noopener" download>Download CV</a>
            <a v-if="contact.email" :class="profile?.cvUrl ? 'ghost' : 'primary'" :href="`mailto:${contact.email}`">Email Taleh</a>
            <a v-for="l in contact.links" :key="l.url" class="ghost" :href="l.url" target="_blank" rel="noopener">{{ l.label }}</a>
          </div>
        </header>

        <section v-if="facts.length" class="facts">
          <div v-for="f in facts" :key="f.k"><span>{{ f.k }}</span><b>{{ f.v }}</b></div>
        </section>

        <div class="cols">
          <section class="card" :class="{ ghosted: !visited('business') }">
            <h2><span class="sw" :style="{ background: byId.business?.color }" />Experience<small>{{ visited('business') ? '✓ visited' : 'not visited yet' }}</small></h2>
            <div v-for="j in jobs" :key="j.a + j.b" class="row"><span><b>{{ j.a }}</b><template v-if="j.b"> · {{ j.b }}</template></span><span class="yrs">{{ j.years }}</span></div>
          </section>
          <section class="card" :class="{ ghosted: !visited('innovation') }">
            <h2><span class="sw" :style="{ background: byId.innovation?.color }" />Projects<small>{{ visited('innovation') ? '✓ visited' : 'not visited yet' }}</small></h2>
            <div v-for="p in projects" :key="p.name" class="row col">
              <span class="line"><b>{{ p.name }}</b><span class="yrs">{{ p.years }}</span></span>
              <span v-if="p.stack" class="stack">{{ p.stack }}</span>
              <span v-if="p.result" class="res">{{ p.result }}</span>
            </div>
          </section>
          <section class="card" :class="{ ghosted: !visited('tech') }">
            <h2><span class="sw" :style="{ background: byId.tech?.color }" />Skills<small>{{ visited('tech') ? '✓ visited' : 'not visited yet' }}</small></h2>
            <div v-for="g in skills" :key="g.group" class="row skill"><span class="g">{{ g.group }}</span><b>{{ g.skills.join(' · ') }}</b></div>
          </section>
          <section class="card" :class="{ ghosted: !visited('education') }">
            <h2><span class="sw" :style="{ background: byId.education?.color }" />Education<small>{{ visited('education') ? '✓ visited' : 'not visited yet' }}</small></h2>
            <div v-for="e in education" :key="e.a + e.b" class="row"><span><b>{{ e.b || e.a }}</b><template v-if="e.b"> · {{ e.a }}</template></span><span class="yrs">{{ e.years }}</span></div>
          </section>
        </div>

        <section class="card share">
          <div>
            <h2>Forward to your hiring manager</h2>
            <p>This page has its own link and opens without the 3D city, so it works in any inbox.</p>
          </div>
          <label>Share link<input type="text" :value="link" readonly @focus="($event.target as HTMLInputElement).select()"></label>
          <button type="button" :class="{ ok: copied }" @click="copy">{{ copied ? 'Copied ✓' : 'Copy link' }}</button>
        </section>
      </template>
    </div>
  </main>
</template>

<style scoped>
.recap { min-height: 100%; background: #EFEADF; color: var(--k-ink); font-family: var(--k-body); padding: 32px 16px 48px; box-sizing: border-box; }
.wrap { max-width: 1040px; margin: 0 auto; display: flex; flex-direction: column; gap: 20px; }
.back { align-self: flex-start; font-weight: 700; color: var(--k-accent); text-decoration: none; }
.state { color: var(--k-sub); }
.state.err { color: #B3261E; }
.card { background: var(--k-panel-solid); border: 1px solid var(--k-line); border-radius: 22px; padding: 24px 26px; }
.head { display: flex; gap: 24px; align-items: flex-end; flex-wrap: wrap; }
.who { flex: 1 1 400px; display: flex; flex-direction: column; gap: 8px; }
.eyebrow { font-family: var(--k-mono); font-size: 12px; letter-spacing: 0.1em; text-transform: uppercase; color: var(--k-sub); }
h1 { margin: 0; font-family: var(--k-display); font-weight: 800; font-size: clamp(34px, 6vw, 52px); line-height: 1; }
.role { margin: 0; font-size: 18px; font-weight: 600; }
.avail { display: inline-flex; align-self: flex-start; align-items: center; gap: 8px; padding: 6px 12px; border-radius: 999px; background: #E6F4EC; color: #1E6B47; font-weight: 700; font-size: 13px; }
.avail span { width: 8px; height: 8px; border-radius: 999px; background: #1E9E5A; }
.acts { display: flex; flex-direction: column; gap: 8px; width: 240px; }
.acts a { display: flex; align-items: center; justify-content: center; height: 46px; border-radius: 14px; text-decoration: none; font-weight: 800; font-size: 15px; }
.primary { background: var(--k-accent); color: var(--k-accent-ink); }
.ghost { border: 1px solid var(--k-line); background: #fff; color: #1B2A3A; }
.facts { background: #1F3550; color: #F6F2E9; border-radius: 22px; padding: 22px 28px; display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 18px; }
.facts div { display: flex; flex-direction: column; gap: 4px; }
.facts span { font-family: var(--k-mono); font-size: 11px; letter-spacing: 0.1em; text-transform: uppercase; color: #F3D9A4; }
.facts b { font-size: 16px; line-height: 1.35; }
.cols { display: grid; grid-template-columns: repeat(auto-fit, minmax(420px, 1fr)); gap: 20px; }
.card.ghosted { background: transparent; border: 2px dashed #CFC4AC; }
h2 { margin: 0 0 8px; display: flex; align-items: center; gap: 10px; font-family: var(--k-display); font-weight: 800; font-size: 22px; }
h2 small { margin-left: auto; font-family: var(--k-mono); font-size: 11px; font-weight: 400; color: var(--k-sub); }
.sw { width: 12px; height: 12px; border-radius: 4px; }
.row { display: flex; justify-content: space-between; gap: 12px; padding: 10px 0; border-top: 1px solid var(--k-line); font-size: 15px; }
.row.col { flex-direction: column; gap: 3px; }
.line { display: flex; justify-content: space-between; gap: 12px; }
.yrs { font-family: var(--k-mono); font-size: 12px; color: var(--k-sub); white-space: nowrap; }
.stack { font-family: var(--k-mono); font-size: 12px; color: #1F4AA8; }
.res { font-size: 13px; color: var(--k-sub); }
.row.skill { justify-content: flex-start; }
.g { width: 90px; flex: none; font-family: var(--k-mono); font-size: 11px; text-transform: uppercase; color: var(--k-sub); padding-top: 2px; }
.share { display: flex; align-items: flex-end; gap: 16px; flex-wrap: wrap; }
.share > div { flex: 1 1 320px; }
.share p { margin: 0; color: var(--k-sub); font-size: 14px; }
.share label { display: flex; flex-direction: column; gap: 4px; font-size: 12px; color: var(--k-sub); flex: 1 1 260px; }
.share input { height: 44px; border-radius: 12px; border: 1px solid var(--k-line); background: #fff; padding: 0 12px; font-family: var(--k-mono); font-size: 13px; color: #1B2A3A; }
.share button { height: 44px; padding: 0 18px; border-radius: 12px; border: 0; background: var(--k-accent); color: var(--k-accent-ink); font-family: var(--k-body); font-weight: 800; font-size: 14px; cursor: pointer; }
.share button.ok { background: #1E9E5A; color: #fff; }
@media (max-width: 600px) { .cols { grid-template-columns: 1fr; } .acts { width: 100%; } .card { padding: 18px; } }
</style>

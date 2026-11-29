<script setup lang="ts">
import { computed } from 'vue';
import { storeToRefs } from 'pinia';
import { useCityStore } from '../stores/city';
import { realItems, yearsLabel } from '../content/derive';

const city = useCityStore();
const { byId, profile } = storeToRefs(city);

const frames = computed(() => realItems(byId.value.education).map(it => {
  const [school, ...rest] = it.label.split(':');
  const degree = rest.join(':').trim();
  const kind = /^b\.?sc/i.test(degree) ? 'Bachelor of Science' : /^m\.?sc/i.test(degree) ? 'Master of Science' : degree ? 'Degree' : 'Certification';
  const title = degree.replace(/^[BM]\.?Sc\.?\s*/i, '') || school.trim();
  const note = it.meta.split('·').slice(1).join('·').trim();
  return { kind, title, school: degree ? school.trim() : '', years: yearsLabel(it.meta), note, cert: !degree };
}));
const thesisStop = computed(() => realItems(byId.value.innovation).findIndex(it => /thesis/i.test(it.label)));
</script>

<template>
  <div class="dw">
    <div class="intro">
      <span class="face" aria-hidden="true">T</span>
      <p>My campus: the degrees and certifications on the wall, in the order they happened.</p>
    </div>
    <div class="wall">
      <figure v-for="f in frames" :key="f.title" :class="{ cert: f.cert }">
        <span class="k">{{ f.kind }}</span>
        <span class="t">{{ f.title }}</span>
        <span v-if="f.school" class="s">{{ f.school }}</span>
        <span v-if="f.note" class="n">{{ f.note }}</span>
        <span class="seal" aria-hidden="true" />
        <span class="y">{{ f.years }}</span>
      </figure>
    </div>
    <article v-if="profile?.thesisTitle || thesisStop >= 0" class="thesis">
      <div class="th-head">
        <span class="eyebrow">M.Sc. thesis</span>
        <button v-if="thesisStop >= 0" type="button" class="see" @click="city.enterDistrict('innovation', thesisStop)">See it in Innovation ›</button>
      </div>
      <h3 v-if="profile?.thesisTitle">{{ profile.thesisTitle }}</h3>
      <p v-if="profile?.thesisAbstract">{{ profile.thesisAbstract }}</p>
    </article>
  </div>
</template>

<style scoped>
.dw { padding: 22px; display: flex; flex-direction: column; gap: 16px; }
.intro { display: flex; gap: 12px; align-items: flex-start; }
.face { flex: none; width: 36px; height: 36px; border-radius: 999px; background: #1C1F24; color: #F6F2E9; display: flex; align-items: center; justify-content: center; font-family: var(--k-display); font-weight: 800; }
.intro p { margin: 0; font-size: 15px; line-height: 1.45; padding-top: 6px; }
.wall { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 14px; }
figure { margin: 0; border: 10px solid #7A5236; border-radius: 6px; background: #FBF8F1; color: #1B2A3A; box-shadow: inset 0 0 0 2px #C9A97A, 0 12px 24px -12px rgba(0, 0, 0, 0.5); padding: 16px 12px; display: flex; flex-direction: column; align-items: center; gap: 6px; text-align: center; min-height: 200px; box-sizing: border-box; }
figure.cert { border-color: #2D3A48; box-shadow: inset 0 0 0 2px #8EA0B4, 0 12px 24px -12px rgba(0, 0, 0, 0.5); }
.k { font-family: var(--k-mono); font-size: 10px; letter-spacing: 0.12em; text-transform: uppercase; color: #8A6A3C; }
.cert .k { color: #4D6278; }
.t { font-family: Georgia, 'Times New Roman', serif; font-weight: 700; font-size: 17px; line-height: 1.2; }
.s { font-size: 13px; color: #5B6675; }
.n { font-size: 12px; color: #5B6675; }
.seal { margin-top: auto; width: 38px; height: 38px; border-radius: 999px; background: #C9473A; box-shadow: inset 0 0 0 3px #E46A5C; }
.cert .seal { background: #2F6FED; box-shadow: inset 0 0 0 3px #6E9BF5; }
.y { font-family: var(--k-mono); font-size: 12px; }
.thesis { border: 1px solid var(--k-line); border-radius: 18px; background: #fff; color: #1B2A3A; padding: 16px 18px; display: flex; flex-direction: column; gap: 8px; }
.th-head { display: flex; align-items: center; }
.eyebrow { font-family: var(--k-mono); font-size: 11px; letter-spacing: 0.1em; text-transform: uppercase; color: #5B6675; }
.see { margin-left: auto; border: 0; background: none; color: #2F6FED; font-family: var(--k-body); font-weight: 700; font-size: 13px; cursor: pointer; padding: 8px 0; }
.thesis h3 { margin: 0; font-family: var(--k-display); font-weight: 800; font-size: 20px; }
.thesis p { margin: 0; font-size: 14px; line-height: 1.5; color: #5B6675; }
@media (max-width: 860px) { .dw { padding: 16px; } .wall { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
</style>

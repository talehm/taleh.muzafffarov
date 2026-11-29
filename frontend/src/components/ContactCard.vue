<script setup lang="ts">
import { computed, ref } from 'vue';
import { storeToRefs } from 'pinia';
import { useCityStore } from '../stores/city';
import { contactFrom } from '../content/derive';

const city = useCityStore();
const { byId, profile } = storeToRefs(city);
const c = computed(() => contactFrom(byId.value.gate));
const initials = computed(() => (profile.value?.fullName ?? 'Taleh Muzaffarov').split(/\s+/).map(w => w[0]).join('').slice(0, 2));
const copied = ref(false);
async function copy() {
  if (!c.value.email) return;
  try { await navigator.clipboard.writeText(c.value.email); } catch { /* clipboard blocked: the mailto link still works */ }
  copied.value = true; setTimeout(() => { copied.value = false; }, 1800);
}
</script>

<template>
  <div class="cc">
    <div class="who">
      <span class="av" aria-hidden="true">{{ initials }}</span>
      <span class="id">
        <b>{{ profile?.fullName || 'Taleh Muzaffarov' }}</b>
        <span v-if="c.role" class="role">{{ c.role }}</span>
        <span v-if="c.roleNote" class="note">{{ c.roleNote }}</span>
      </span>
    </div>
    <div v-if="profile?.availability" class="avail"><span />{{ profile.availability }}</div>
    <div class="rows">
      <div v-if="c.email" class="row">
        <i class="fa-solid fa-envelope" aria-hidden="true" />
        <span class="tx"><small>Email</small><a :href="`mailto:${c.email}`">{{ c.email }}</a></span>
        <button type="button" class="copy" :class="{ ok: copied }" @click="copy">{{ copied ? 'Copied ✓' : 'Copy' }}</button>
      </div>
      <a v-for="l in c.links" :key="l.url" class="row" :href="l.url" target="_blank" rel="noopener">
        <i :class="l.label === 'LinkedIn' ? 'fa-brands fa-linkedin' : l.label === 'GitHub' ? 'fa-brands fa-github' : 'fa-solid fa-link'" aria-hidden="true" />
        <span class="tx"><small>{{ l.label }}</small><span>{{ l.url.replace(/^https?:\/\//, '') }}</span></span>
        <span class="chev" aria-hidden="true">›</span>
      </a>
      <div v-if="c.languages" class="row">
        <i class="fa-solid fa-language" aria-hidden="true" />
        <span class="tx"><small>Languages</small><span>{{ c.languages }}</span></span>
      </div>
    </div>
    <div class="acts">
      <a v-if="profile?.cvUrl" class="primary" :href="profile.cvUrl" target="_blank" rel="noopener" download><i class="fa-solid fa-download" aria-hidden="true" />Download CV</a>
      <a v-else-if="c.email" class="primary" :href="`mailto:${c.email}?subject=CV%20request`"><i class="fa-solid fa-envelope" aria-hidden="true" />Ask for the CV</a>
      <a v-if="profile?.calendarUrl" class="ghost" :href="profile.calendarUrl" target="_blank" rel="noopener"><i class="fa-solid fa-calendar" aria-hidden="true" />Book a call</a>
    </div>
  </div>
</template>

<style scoped>
.cc { display: flex; flex-direction: column; }
.who { padding: 22px 24px 18px; display: flex; gap: 16px; align-items: center; border-bottom: 1px solid var(--k-line); }
.av { width: 60px; height: 60px; border-radius: 18px; background: #1C1F24; color: #F6F2E9; display: flex; align-items: center; justify-content: center; font-family: var(--k-display); font-weight: 800; font-size: 24px; flex: none; }
.id { display: flex; flex-direction: column; gap: 3px; }
.id b { font-family: var(--k-display); font-weight: 800; font-size: 24px; line-height: 1; }
.role { font-size: 15px; font-weight: 600; }
.note { font-family: var(--k-mono); font-size: 12px; color: var(--k-sub); }
.avail { padding: 12px 24px; display: flex; align-items: center; gap: 10px; background: #E6F4EC; color: #1E6B47; font-weight: 700; font-size: 14px; }
.avail span { width: 8px; height: 8px; border-radius: 999px; background: #1E9E5A; }
.rows { padding: 8px 12px; display: flex; flex-direction: column; }
.row { display: flex; align-items: center; gap: 14px; padding: 12px; border-radius: 12px; color: var(--k-ink); text-decoration: none; }
a.row:hover { background: rgba(127, 127, 127, 0.1); }
.row > i { width: 20px; text-align: center; color: var(--k-sub); font-size: 17px; }
.tx { display: flex; flex-direction: column; min-width: 0; }
.tx small { font-size: 12px; color: var(--k-sub); }
.tx > :last-child { font-weight: 700; font-size: 15px; color: var(--k-ink); text-decoration: none; overflow-wrap: anywhere; }
.copy { margin-left: auto; height: 36px; padding: 0 14px; border-radius: 999px; border: 1px solid var(--k-line); background: transparent; color: var(--k-ink); font-family: var(--k-body); font-weight: 700; font-size: 13px; cursor: pointer; flex: none; }
.copy.ok { background: #1E9E5A; border-color: #1E9E5A; color: #fff; }
.chev { margin-left: auto; color: var(--k-sub); }
.acts { padding: 14px 16px 16px; display: flex; gap: 8px; border-top: 1px solid var(--k-line); }
.acts a { flex: 1; display: flex; align-items: center; justify-content: center; gap: 8px; height: 50px; border-radius: 14px; text-decoration: none; font-weight: 800; font-size: 15px; }
.primary { background: var(--k-accent); color: var(--k-accent-ink); }
.ghost { border: 1px solid var(--k-line); color: var(--k-ink); }
</style>

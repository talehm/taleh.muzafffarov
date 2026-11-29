import { defineStore } from 'pinia';
import { computed, ref, shallowRef } from 'vue';
import { fetchCityContent } from '../api/strapi';
import type { CityContent, District, DistrictItem } from '../types/city';
import { matchBuilding, realItems } from '../content/derive';
import type { CityDriveDetail, CityPlan, CitySceneElement } from '../scene/types';
import { SKINS, type SkinId } from '../theme/skins';

const TOUR_STOP_DELAY_MS = 3800;
const INTRO_KEY = 'taleh-city:intro-seen';
const PASSPORT_KEY = 'taleh-city:passport';
/** Districts that carry a passport stamp, in the suggested visiting order. */
export const PASSPORT_STOPS = ['gate', 'business', 'innovation', 'tech', 'education'] as const;
export const RECAP_AT = 3;
export type Overlay = 'skills' | 'elevator' | 'diplomas' | 'contact' | 'rolefit' | 'passport' | 'map' | null;

function loadPassport(): string[] {
  try { const v = JSON.parse(localStorage.getItem(PASSPORT_KEY) || '[]'); return Array.isArray(v) ? v.filter(x => typeof x === 'string') : []; } catch { return []; }
}
export const DEFAULT_INTRO_LINES = [
  'Hi, welcome to my city! I’m Taleh.',
  'I’m a full-stack software engineer in Leipzig, with a networking background.',
  'I’m happy to guide you through. Where shall we go?',
];

function introSeen() {
  try { return localStorage.getItem(INTRO_KEY) === '1'; } catch { return false; }
}
const PLAY_STEP_MS = 700;

export const useCityStore = defineStore('city', () => {
  // ---- content (Strapi) ----
  const content = ref<CityContent | null>(null);
  const loading = ref(false);
  const error = ref<string | null>(null);

  // ---- UI state (same as the design's Component.state) ----
  const selected = ref<string | null>(null);
  const year = ref(2026);
  const skin = ref<SkinId>('A');
  const night = ref(false);
  const instant = ref(false);
  const status = ref('Taleh is waiting for you at the city entrance');
  const query = ref('');
  const tour = ref<{ t: number; i: number } | null>(null);
  const playing = ref(false);
  const plan = shallowRef<CityPlan | null>(null);
  const introActive = ref(!introSeen());
  /** Set while the camera rides inside the car. */
  const drive = ref<{ to: string; name: string } | null>(null);
  /** Street walk inside a district: one stop per CMS item. */
  const walk = ref<{ district: string; i: number; ended: boolean } | null>(null);
  const overlay = ref<Overlay>(null);
  const passport = ref<string[]>(loadPassport());
  const customTour = ref<{ name: string; stops: string[] } | null>(null);

  let scene: CitySceneElement | null = null;
  let tourTimer: ReturnType<typeof setTimeout> | undefined;
  let playTimer: ReturnType<typeof setInterval> | undefined;

  // ---- derived ----
  const k = computed(() => SKINS[skin.value]);
  const districts = computed(() => content.value?.districts ?? []);
  const byId = computed(() => Object.fromEntries(districts.value.map(d => [d.slug, d])) as Record<string, District>);
  const tours = computed(() => content.value?.tours ?? []);
  const milestones = computed(() => Object.fromEntries((content.value?.milestones ?? []).map(m => [m.year, m.text])) as Record<number, string>);
  const profile = computed(() => content.value?.profile ?? null);
  const currentYear = computed(() => profile.value?.currentYear ?? 2026);
  const timelineStart = computed(() => profile.value?.timelineStart ?? 2011);
  const timelineEnd = computed(() => profile.value?.timelineEnd ?? 2030);
  const selectedDistrict = computed(() => (selected.value ? byId.value[selected.value] ?? null : null));
  const introLines = computed(() => {
    const raw = profile.value?.introLines?.split('\n').map(l => l.trim()).filter(Boolean);
    return raw?.length ? raw : DEFAULT_INTRO_LINES;
  });
  const activeTour = computed(() => {
    if (!tour.value) return null;
    if (tour.value.t === -1) return customTour.value ? { slug: 'custom', name: customTour.value.name, order: -1, stops: customTour.value.stops } : null;
    return tours.value[tour.value.t] ?? null;
  });
  const walkDistrict = computed(() => (walk.value ? byId.value[walk.value.district] ?? null : null));
  const walkItems = computed<{ item: DistrictItem; building: string | null }[]>(() => {
    const d = walkDistrict.value; if (!d) return [];
    const names = scene?.buildingsOf(d.slug) ?? [];
    return realItems(d).map((item, k) => ({ item, building: matchBuilding(item.label, names, k) }));
  });
  const recapReady = computed(() => passport.value.length >= RECAP_AT);
  /** Next stamp-worthy district not visited yet, in the suggested order. */
  const nextDistrict = computed(() => {
    const cur = walk.value?.district;
    const order = PASSPORT_STOPS.filter(s => s !== cur && byId.value[s]);
    return byId.value[order.find(s => !passport.value.includes(s)) ?? order[0] ?? ''] ?? null;
  });
  const milestone = computed(() => {
    for (let y = year.value; y >= timelineStart.value; y--) if (milestones.value[y]) return milestones.value[y];
    return 'Today';
  });
  const searchResults = computed(() => {
    const q = query.value.trim().toLowerCase();
    const out: { label: string; district: District }[] = [];
    if (q.length < 2) return out;
    for (const d of districts.value) {
      for (const it of d.items) {
        if (out.length >= 6) return out;
        if (`${it.label} ${it.meta}`.toLowerCase().includes(q)) out.push({ label: it.label, district: d });
      }
    }
    return out;
  });

  // ---- content loading ----
  async function load() {
    loading.value = true;
    error.value = null;
    try {
      content.value = await fetchCityContent();
      year.value = currentYear.value;
      if (profile.value?.idleStatus) status.value = profile.value.idleStatus;
      scene?.setYear(year.value);
    } catch (e) {
      error.value = e instanceof Error ? e.message : String(e);
    } finally {
      loading.value = false;
    }
  }

  // ---- scene bridge ----
  function attachScene(el: CitySceneElement) {
    scene = el;
    el.addEventListener('city-select', e => {
      endIntro();
      const { district, building } = (e as CustomEvent<{ district: string; building: string | null }>).detail;
      const w = walk.value;
      // Clicking a building on the current street jumps to that stop (after the scene's own reframing).
      const k = w && w.district === district && building ? walkItems.value.findIndex(x => x.building === building) : -1;
      if (k >= 0) { setTimeout(() => walkTo(k)); return; }
      walk.value = null; overlay.value = null;
      selected.value = district;
    });
    el.addEventListener('city-status', e => {
      const detail = (e as CustomEvent<{ text: string; arrived?: string }>).detail;
      status.value = detail.text;
      const tr = tour.value;
      if (detail.arrived && tr && activeTour.value?.stops[tr.i] === detail.arrived) {
        clearTimeout(tourTimer);
        tourTimer = setTimeout(advanceTour, TOUR_STOP_DELAY_MS);
      }
    });
    el.addEventListener('city-drive', e => {
      const d = (e as CustomEvent<CityDriveDetail>).detail;
      drive.value = d.on && d.to ? { to: d.to, name: d.name ?? '' } : null;
    });
    el.setYear(year.value);
    el.setNight(night.value);
    if (introActive.value) el.introView();
    el.setInstant(instant.value);
    if (el.plan) plan.value = el.plan;
  }

  function setYear(y: number) { year.value = y; scene?.setYear(y); }
  function setNight(on: boolean) { night.value = on; scene?.setNight(on); }
  function setInstant(on: boolean) { instant.value = on; scene?.setInstant(on); }
  function setSkin(id: SkinId) { skin.value = id; setNight(id === 'B'); }

  function go(id: string) {
    endIntro();
    walk.value = null; overlay.value = null;
    selected.value = id;
    query.value = '';
    scene?.goTo(id);
  }
  function closeSelection() { selected.value = null; scene?.resetView(); }
  function resetView() { selected.value = null; stopTour(); scene?.resetView(); }

  // ---- tours ----
  function startCustomTour(stops: string[], name: string) {
    customTour.value = { name, stops };
    startTour(-1);
  }
  function startTour(t: number) {
    clearTimeout(tourTimer);
    walk.value = null; overlay.value = null;
    const stops = t === -1 ? customTour.value?.stops : tours.value[t]?.stops;
    if (!stops?.length) return;
    tour.value = { t, i: 0 };
    go(stops[0]);
  }
  function advanceTour() {
    clearTimeout(tourTimer);
    const tr = tour.value;
    const stops = activeTour.value?.stops;
    if (!tr || !stops) return;
    if (tr.i + 1 >= stops.length) { tour.value = null; return; }
    tour.value = { t: tr.t, i: tr.i + 1 };
    go(stops[tr.i + 1]);
  }
  function stopTour() { clearTimeout(tourTimer); tour.value = null; }

  // ---- welcome intro & driving ----
  function endIntro() {
    if (!introActive.value) return;
    introActive.value = false;
    try { localStorage.setItem(INTRO_KEY, '1'); } catch { /* private mode: show again next time */ }
    scene?.introEnd();
  }
  function replayIntro() {
    stopTour();
    selected.value = null;
    setInstantOnce(() => scene?.goTo('gate'));
    scene?.resetView();
    introActive.value = true;
    scene?.introView();
  }
  /** Teleports without the cinematic drive (used to get back to the gate for the intro). */
  function setInstantOnce(fn: () => void) {
    const was = instant.value;
    scene?.setInstant(true); fn(); scene?.setInstant(was);
  }
  function setTalking(on: boolean) { scene?.setTalking(on); }
  function skipDrive() { scene?.skipDrive(); }

  // ---- district walk, passport ----
  function stamp(slug: string) {
    if (!(PASSPORT_STOPS as readonly string[]).includes(slug) || passport.value.includes(slug)) return;
    passport.value = [...passport.value, slug];
    try { localStorage.setItem(PASSPORT_KEY, JSON.stringify(passport.value)); } catch { /* not persisted */ }
  }
  function focusStop() {
    const w = walk.value; if (!w || w.ended) return;
    const b = walkItems.value[w.i]?.building;
    if (w.district === 'gate' || !b || !scene?.focusBuilding(b)) {
      if (w.district === 'gate') { setInstantOnce(() => scene?.goTo('gate')); scene?.closeUp(); }
    }
  }
  /** Enter a district: start the street walk (and its signature view where it has one). */
  function enterDistrict(slug: string, i = 0) {
    endIntro(); clearTimeout(tourTimer); tour.value = null;
    const d = byId.value[slug]; if (!d) return;
    selected.value = slug; query.value = '';
    if (!realItems(d).length) { walk.value = null; scene?.goTo(slug); return; }
    walk.value = { district: slug, i: Math.max(0, Math.min(i, realItems(d).length - 1)), ended: false };
    overlay.value = slug === 'tech' ? 'skills' : slug === 'gate' ? 'contact' : null;
    focusStop();
    if (overlay.value) stamp(slug);
  }
  function walkTo(i: number) {
    const w = walk.value; if (!w) return;
    const n = walkItems.value.length;
    if (i >= n) { walk.value = { ...w, ended: true }; stamp(w.district); return; }
    walk.value = { ...w, i: Math.max(0, i), ended: false };
    if (i + 1 >= Math.ceil(n / 2)) stamp(w.district);
    focusStop();
  }
  function nextStop() { if (walk.value) walkTo(walk.value.i + 1); }
  function prevStop() { if (walk.value) walkTo(walk.value.ended ? walkItems.value.length - 1 : walk.value.i - 1); }
  function leaveDistrict() {
    const w = walk.value; walk.value = null; overlay.value = null;
    if (w) scene?.goTo(w.district);
  }
  /** Each district's signature view; opening it counts as a visit. */
  const SIGNATURE: Record<string, Overlay> = { business: 'elevator', tech: 'skills', education: 'diplomas', gate: 'contact' };
  function openOverlay(o: Overlay) {
    endIntro(); overlay.value = o;
    const w = walk.value;
    if (w && o && SIGNATURE[w.district] === o) stamp(w.district);
  }
  function resetPassport() { passport.value = []; try { localStorage.removeItem(PASSPORT_KEY); } catch { /* ignore */ } }
  function avatarScreen() { return scene?.avatarScreen() ?? null; }

  // ---- timeline playback ----
  function togglePlay() {
    if (playing.value) { clearInterval(playTimer); playing.value = false; return; }
    playing.value = true;
    setYear(timelineStart.value);
    playTimer = setInterval(() => {
      if (year.value >= currentYear.value) { clearInterval(playTimer); playing.value = false; return; }
      setYear(year.value + 1);
    }, PLAY_STEP_MS);
  }

  function dispose() { clearTimeout(tourTimer); clearInterval(playTimer); scene = null; }

  return {
    content, loading, error, selected, year, skin, night, instant, status, query, tour, playing, plan, introActive, drive, introLines,
    walk, walkDistrict, walkItems, overlay, passport, recapReady, nextDistrict,
    k, districts, byId, tours, milestones, profile, currentYear, timelineStart, timelineEnd,
    selectedDistrict, activeTour, milestone, searchResults,
    load, attachScene, setYear, setNight, setInstant, setSkin, go, closeSelection, resetView,
    startTour, advanceTour, stopTour, togglePlay, dispose, endIntro, replayIntro, setTalking, skipDrive, avatarScreen,
    startCustomTour, enterDistrict, walkTo, nextStop, prevStop, leaveDistrict, openOverlay, stamp, resetPassport,
  };
});

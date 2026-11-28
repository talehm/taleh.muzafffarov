import { defineStore } from 'pinia';
import { computed, ref, shallowRef } from 'vue';
import { fetchCityContent } from '../api/strapi';
import type { CityContent, District } from '../types/city';
import type { CityDriveDetail, CityPlan, CitySceneElement } from '../scene/types';
import { SKINS, type SkinId } from '../theme/skins';

const TOUR_STOP_DELAY_MS = 3800;
const INTRO_KEY = 'taleh-city:intro-seen';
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
  const activeTour = computed(() => (tour.value ? tours.value[tour.value.t] ?? null : null));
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
    el.addEventListener('city-select', e => { endIntro(); selected.value = (e as CustomEvent<{ district: string }>).detail.district; });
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
    selected.value = id;
    query.value = '';
    scene?.goTo(id);
  }
  function closeSelection() { selected.value = null; scene?.resetView(); }
  function resetView() { selected.value = null; stopTour(); scene?.resetView(); }

  // ---- tours ----
  function startTour(t: number) {
    clearTimeout(tourTimer);
    const stops = tours.value[t]?.stops;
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
    k, districts, byId, tours, milestones, profile, currentYear, timelineStart, timelineEnd,
    selectedDistrict, activeTour, milestone, searchResults,
    load, attachScene, setYear, setNight, setInstant, setSkin, go, closeSelection, resetView,
    startTour, advanceTour, stopTour, togglePlay, dispose, endIntro, replayIntro, setTalking, skipDrive, avatarScreen,
  };
});

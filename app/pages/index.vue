<script setup lang="ts">
import type { RigState, TheoryId, ViewMode } from '~/types/signalvej'
import type { TryOut } from '~/components/TroubleShoot.vue'
import { DEFAULT_RIG, THEORY_NAME, gainState } from '~/data/rig'
import { computeFlow, walkOrder } from '~/data/engine'
import { PRESETS } from '~/data/presets'
import type { BoardTool } from '~/components/SignalBoard.vue'
import { ChevronRight, Minus, Plus } from 'lucide-vue-next'
import { ZOOM_MAX, ZOOM_MIN } from '~/composables/useBoardZoom'

const SITE = 'https://signalvej.allanasp.dk'
const REPO = 'https://github.com/allanasp/signalvej'

const { t, tm, rt, locale } = useI18n()
const { theoryName } = useText()
const switchLocalePath = useSwitchLocalePath()
const reduced = useReducedMotion()
const { board, byId, move, loadPreset, add, connect, removeNode } = useBoard()
const text = useText()

const rig = reactive<RigState>({ ...DEFAULT_RIG })
const view = ref<ViewMode>('all')
const playing = ref(false)
const selected = ref<string>('mic')
const theoryTab = ref<TheoryId>('niveauer')
const tool = ref<BoardTool>('select')
const boardRef = ref<{ pointAt: (x: number, y: number) => { x: number, y: number } | null, edgeAt: (x: number, y: number) => string | null } | null>(null)
const wrapRef = ref<HTMLElement | null>(null)

const flow = computed(() => computeFlow(board.value, rig))
const steps = computed(() => walkOrder(board.value))
const node = computed(() => byId.value.get(selected.value) ?? board.value.nodes[0] ?? null)
const has = (id: string) => byId.value.has(id)

const VIEWS = computed<{ id: ViewMode, label: string }[]>(() => [
  { id: 'all', label: t('page.views.all') },
  { id: 'insert', label: t('page.views.insert') },
  { id: 'send', label: t('page.views.send') },
])
const NORMALS = computed(() => [
  { value: 'half', label: t('page.normals.half'), hint: t('page.normals.halfHint') },
  { value: 'full', label: t('page.normals.full'), hint: t('page.normals.fullHint') },
])
const THEORY_TABS = computed(() => (Object.keys(THEORY_NAME) as TheoryId[]).map(id => ({ id, label: theoryName(id) })))
const other = computed(() => (locale.value === 'da' ? 'en' : 'da'))

function step(delta: number) {
  const list = steps.value
  if (!list.length) return
  const i = list.indexOf(selected.value)
  const next = Math.min(list.length - 1, Math.max(0, (i < 0 ? 0 : i) + delta))
  selected.value = list[next]!
}

function openTheory(id: TheoryId) {
  theoryTab.value = id
  nextTick(() => {
    document.getElementById('teori')?.scrollIntoView({ behavior: reduced.value ? 'auto' : 'smooth', block: 'start' })
    document.getElementById(`tab-${id}`)?.focus({ preventScroll: true })
  })
}

const notice = ref('')

function tryOut(setup: TryOut) {
  /* The questions are about the studio preset. If its units are gone, it is loaded again */
  const needed = ['in', 'mute', 'fader', 'aux1', 'aux2', setup.select]
  notice.value = ''
  if (board.value.preset !== 'studie' || !needed.every(has)) {
    loadPreset('studie')
    notice.value = t('page.presetReloaded')
  }
  Object.assign(rig, setup.rig)
  view.value = setup.view
  selected.value = setup.select
  playing.value = true
  nextTick(() => document.getElementById('tavle')?.scrollIntoView({ behavior: reduced.value ? 'auto' : 'smooth', block: 'start' }))
}

/* ---------- The canvas: adding, cabling and removing ---------- */

function nameOf(id: string): string {
  const n = byId.value.get(id)
  return n ? text.unit(n).name : id
}

/* The middle of the part of the board that is on screen, in board units */
function visibleMiddle(): { x: number, y: number } | undefined {
  const el = wrapRef.value
  if (!el) return undefined
  const r = el.getBoundingClientRect()
  const top = Math.max(r.top, 0)
  const bottom = Math.min(r.bottom, window.innerHeight)
  const left = Math.max(r.left, 0)
  const right = Math.min(r.right, window.innerWidth)
  return boardRef.value?.pointAt((left + right) / 2, (top + bottom) / 2) ?? undefined
}

function placed(id: string, key: 'added' | 'inserted') {
  selected.value = id
  notice.value = t(`canvas.${key}`, { name: nameOf(id) })
}

function addUnit(type: string) {
  const node = add(type, { near: visibleMiddle() })
  if (node) placed(node.id, 'added')
}

function dropUnit(type: string, clientX: number, clientY: number) {
  const at = boardRef.value?.pointAt(clientX, clientY)
  if (!at) {
    notice.value = t('canvas.dropOutside')
    return
  }
  const isSource = type === 'mic' || type === 'guitar' || type === 'synth'
  const into = isSource ? null : boardRef.value?.edgeAt(at.x, at.y)
  const node = add(type, into ? { into, at } : { at })
  if (node) placed(node.id, into ? 'inserted' : 'added')
}

function lay(from: string, to: string, fromPort: string) {
  const edge = connect(from, to, fromPort)
  notice.value = edge
    ? t('canvas.connected', { from: nameOf(from), to: nameOf(to) })
    : t('canvas.notConnected', { to: nameOf(to) })
}

function removeUnit(id = selected.value) {
  if (!id || !byId.value.has(id)) return
  const name = nameOf(id)
  removeNode(id)
  notice.value = t('canvas.removed', { name })
  selected.value = board.value.nodes[0]?.id ?? ''
}

function choosePreset(id: string) {
  const p = PRESETS.find(x => x.id === id)
  if (!p) return
  const name = text.presetName(p)
  if (!window.confirm(t('add.confirm', { name }))) return
  loadPreset(p.id)
  notice.value = t('add.loaded', { name })
  selected.value = board.value.nodes[0]?.id ?? ''
}

/* A canvas message stays a few seconds, then the board is clear again */
let noteTimer: ReturnType<typeof setTimeout> | null = null
watch(notice, (v) => {
  if (noteTimer) clearTimeout(noteTimer)
  if (v) noteTimer = setTimeout(() => (notice.value = ''), 6000)
})

watch(tool, (v) => {
  if (v === 'cable') notice.value = t('canvas.cableMode')
})

/* On a phone the board scrolls sideways and zooms. The first message says so */
const { narrow, zoom, style: zoomStyle, moreRight, zoomIn, zoomOut } = useBoardZoom(wrapRef)
watch(narrow, (v) => {
  if (v) notice.value = t('canvas.phoneHint')
})

function reset() {
  Object.assign(rig, DEFAULT_RIG)
  view.value = 'all'
}

/* A short sentence for screen readers whenever the setup changes what is heard */
const status = computed(() => {
  const parts: string[] = []
  if (has('pb')) {
    if (!rig.cable) parts.push(t('page.status.noCable'))
    else if (rig.normal === 'half') parts.push(t('page.status.half'))
    else parts.push(t('page.status.full'))
  }
  if (has('mute') && rig.mute) parts.push(t('page.status.muted'))
  else if (has('fader') && rig.fader === 0) parts.push(t('page.status.faderDown'))
  const g = gainState(rig.gain)
  if (has('in') && g === 'klip') parts.push(t('page.status.clip'))
  if (has('in') && g === 'lav') parts.push(t('page.status.low'))
  const w = flow.value.warnings.size
  if (w) parts.push(t('page.status.warnings', { n: w }, w))
  return parts.join(' ')
})

const silentCount = computed(() => board.value.nodes.filter(n => n.role === 'sink' && !flow.value.live.has(n.id)).length)

/* ---------- SEO: one head per language ---------- */

const pageUrl = computed(() => (locale.value === 'da' ? SITE : `${SITE}/en`))
const ogImage = computed(() => `${SITE}/og-${locale.value}.png`)
const i18nHead = useLocaleHead({ dir: false, lang: true, seo: true })

useHead(() => ({
  htmlAttrs: { lang: i18nHead.value.htmlAttrs?.lang },
  link: [
    /* hreflang alternates from the i18n module; canonical is set here so it is always the full address */
    ...(i18nHead.value.link ?? []).filter(l => l.rel !== 'canonical'),
    { rel: 'canonical', href: pageUrl.value },
  ],
  meta: [...(i18nHead.value.meta ?? [])],
  script: [{
    type: 'application/ld+json',
    innerHTML: JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'LearningResource',
      'name': t('meta.learningName'),
      'description': t('meta.description'),
      'url': pageUrl.value,
      'inLanguage': locale.value === 'da' ? 'da-DK' : 'en-GB',
      'image': ogImage.value,
      'learningResourceType': ['Interactive resource', 'Simulation'],
      'educationalLevel': 'Beginner',
      'interactivityType': 'active',
      'isAccessibleForFree': true,
      'teaches': (tm('meta.about') as unknown[]).map(x => rt(x as Parameters<typeof rt>[0])),
      'author': { '@type': 'Person', 'name': 'Allan Asp', 'url': 'https://www.allanasp.dk' },
      'license': 'https://opensource.org/licenses/MIT',
      'isBasedOn': REPO,
    }),
  }],
}))

useSeoMeta({
  title: () => t('meta.title'),
  description: () => t('meta.description'),
  ogTitle: () => t('meta.title'),
  ogDescription: () => t('meta.description'),
  ogType: 'website',
  ogUrl: () => pageUrl.value,
  ogSiteName: 'Signalvej',
  ogImage: () => ogImage.value,
  ogImageWidth: 1200,
  ogImageHeight: 630,
  ogImageAlt: () => t('meta.ogAlt'),
  twitterCard: 'summary_large_image',
  twitterTitle: () => t('meta.title'),
  twitterDescription: () => t('meta.description'),
  twitterImage: () => ogImage.value,
})
</script>

<template>
  <div class="page">
    <a class="skip" href="#tavle">{{ t('page.skip') }}</a>

    <header class="head">
      <div class="head-text">
        <div class="topline">
          <p class="kicker">{{ t('page.kicker') }}</p>
          <NuxtLink class="lang" :to="switchLocalePath(other)" :hreflang="other" :lang="other" :aria-label="t('page.langSwitchLabel')">
            {{ t('page.langSwitch') }}
          </NuxtLink>
        </div>
        <h1 class="title">Signalvej</h1>
        <p class="lead">{{ t('page.lead') }}</p>
      </div>
      <ClientOnly>
        <RackHero class="head-3d" />
      </ClientOnly>
    </header>

    <main>
      <section id="tavle" class="board-section" aria-labelledby="tavle-title">
        <h2 id="tavle-title" class="sr-only">{{ t('page.boardTitle') }}</h2>

        <ClientOnly>
          <div class="controls">
            <div class="control-group control-group--signal" role="group" aria-labelledby="signal-label">
              <p id="signal-label" class="group-label">{{ t('page.signal') }}</p>
              <GTButton :variant="playing ? 'secondary' : 'primary'" :aria-pressed="playing" @click="playing = !playing">
                {{ playing ? t('page.stop') : t('page.play') }}
              </GTButton>
              <div class="seg" role="group" :aria-label="t('page.view')">
                <span class="seg-label">{{ t('page.view') }}</span>
                <GTButton
                  v-for="v in VIEWS"
                  :key="v.id"
                  size="sm"
                  :variant="view === v.id ? 'secondary' : 'outlined'"
                  :aria-pressed="view === v.id"
                  @click="view = v.id"
                >
                  {{ v.label }}
                </GTButton>
              </div>
            </div>

            <fieldset v-if="has('pb')" class="control-group">
              <legend>{{ t('page.patchbay') }}</legend>
              <GTToggle v-model="rig.cable" :label="t('page.cable')" />
              <GTRadioGroup v-model="rig.normal" name="normal" :label="t('page.normalling')" :options="NORMALS" />
            </fieldset>

            <fieldset v-if="has('in') || has('fader') || has('mute')" class="control-group">
              <legend>{{ t('page.channel') }}</legend>
              <GTSlider v-if="has('in')" v-model="rig.gain" :min="0" :max="100" :step="1" :label="t('page.gain')" show-value />
              <GTSlider v-if="has('fader')" v-model="rig.fader" :min="0" :max="100" :step="1" :label="t('page.fader')" show-value />
              <GTToggle v-if="has('mute')" v-model="rig.mute" :label="t('page.mute')" />
              <GTButton variant="unstyled" size="sm" class="reset" @click="reset">{{ t('page.reset') }}</GTButton>
            </fieldset>
          </div>

          <p class="sr-only" aria-live="polite">{{ status }}</p>

          <div class="stage">
            <div :class="['canvas', { 'is-narrow': narrow }]">
              <BoardToolbar
                v-model:tool="tool"
                :can-remove="!!selected && has(selected)"
                @add="addUnit"
                @drop="dropUnit"
                @preset="choosePreset"
                @remove="removeUnit()"
              />
              <p class="canvas-note" role="status" :class="{ 'is-empty': !notice }">{{ notice }}</p>
              <div v-if="narrow" class="zoom" role="group" :aria-label="t('canvas.zoom')">
                <button type="button" class="zoom-btn" :aria-label="t('canvas.zoomOut')" :disabled="zoom <= ZOOM_MIN" @click="zoomOut">
                  <Minus :size="18" :stroke-width="1.75" aria-hidden="true" />
                </button>
                <span class="zoom-level">{{ Math.round(zoom * 100) }} %</span>
                <button type="button" class="zoom-btn" :aria-label="t('canvas.zoomIn')" :disabled="zoom >= ZOOM_MAX" @click="zoomIn">
                  <Plus :size="18" :stroke-width="1.75" aria-hidden="true" />
                </button>
              </div>
              <span v-if="narrow && moreRight" class="more" aria-hidden="true">
                <ChevronRight :size="20" :stroke-width="1.75" />
              </span>
              <div ref="wrapRef" class="board-wrap" tabindex="0" role="region" :aria-label="t('page.region')" :style="zoomStyle">
                <SignalBoard
                  ref="boardRef"
                  :board="board"
                  :flow="flow"
                  :rig="rig"
                  :view="view"
                  :playing="playing"
                  :selected="selected"
                  :reduced="reduced"
                  :tool="tool"
                  @select="selected = $event"
                  @move="move"
                  @connect="lay"
                  @remove="removeUnit"
                  @hint="notice = t(`canvas.${$event}`)"
                />
              </div>
            </div>
            <UnitPanel
              v-if="node"
              class="panel"
              :node="node"
              :flow="flow"
              :steps="steps"
              :reduced="reduced"
              @step="step"
              @theory="openTheory"
              @select="selected = $event"
            />
          </div>

          <ul class="legend" :aria-label="t('page.legend.label')">
            <li><span class="sym sym--dry" aria-hidden="true" />{{ t('page.legend.dry') }}</li>
            <li><span class="sym sym--pre" aria-hidden="true" />{{ t('page.legend.pre') }}</li>
            <li><span class="sym sym--post" aria-hidden="true" />{{ t('page.legend.post') }}</li>
            <li><span class="sym sym--wet" aria-hidden="true" />{{ t('page.legend.wet') }}</li>
            <li><span class="sym sym--patch" aria-hidden="true" />{{ t('page.legend.patch') }}</li>
            <li><span class="sym sym--dead" aria-hidden="true" />{{ t('page.legend.dead') }}</li>
            <li><span class="sym sym--warn" aria-hidden="true" />{{ t('page.legend.warn') }}</li>
            <li v-if="silentCount > 0" class="legend-note">{{ t('page.legend.silent', { n: silentCount }, silentCount) }}</li>
          </ul>
          <p v-if="reduced" class="note">{{ t('page.reduced') }}</p>

          <template #fallback>
            <div class="board-fallback">{{ t('page.loading') }}</div>
          </template>
        </ClientOnly>
      </section>

      <section class="section" aria-labelledby="fejl-title">
        <h2 id="fejl-title" class="h2">{{ t('page.troubleTitle') }}</h2>
        <p class="section-lead">{{ t('page.troubleLead') }}</p>
        <ClientOnly>
          <TroubleShoot @try="tryOut" />
        </ClientOnly>
      </section>

      <section id="teori" class="section" aria-labelledby="teori-title">
        <h2 id="teori-title" class="h2">{{ t('page.theoryTitle') }}</h2>
        <ClientOnly>
          <GTTabs v-model="theoryTab" :tabs="THEORY_TABS" :aria-label="t('page.theoryTabs')">
            <GTTabPanel id="niveauer"><TheoryLevels /><TheorySources topic="niveauer" /></GTTabPanel>
            <GTTabPanel id="decibel"><TheoryDecibel /><TheorySources topic="decibel" /></GTTabPanel>
            <GTTabPanel id="balanceret"><TheoryBalanced /><TheorySources topic="balanceret" /></GTTabPanel>
            <GTTabPanel id="impedans"><TheoryImpedance /><TheorySources topic="impedans" /></GTTabPanel>
            <GTTabPanel id="serie"><TheorySeries /><TheorySources topic="serie" /></GTTabPanel>
            <GTTabPanel id="fase"><TheoryPhase /><TheorySources topic="fase" /></GTTabPanel>
            <GTTabPanel id="digital"><TheoryDigital /><TheorySources topic="digital" /></GTTabPanel>
          </GTTabs>
          <template #fallback>
            <ul class="topics">
              <li v-for="tab in THEORY_TABS" :key="tab.id">{{ tab.label }}</li>
            </ul>
          </template>
        </ClientOnly>
      </section>
    </main>

    <footer class="foot">
      <section class="issues" aria-labelledby="issues-title">
        <h2 id="issues-title" class="h3">{{ t('page.foot.issuesTitle') }}</h2>
        <p>{{ t('page.foot.issuesLead') }}</p>
        <ul class="issue-links">
          <li><a :href="`${REPO}/issues/new?template=fejl.yml`" rel="noopener" target="_blank">{{ t('page.foot.bug') }}</a></li>
          <li><a :href="`${REPO}/issues/new?template=forslag.yml`" rel="noopener" target="_blank">{{ t('page.foot.feature') }}</a></li>
          <li><a :href="REPO" rel="noopener" target="_blank">{{ t('page.foot.source') }}</a></li>
        </ul>
      </section>
      <p>{{ t('page.foot.convention') }}</p>
      <p>{{ t('page.foot.lab') }}</p>
    </footer>
  </div>
</template>

<style scoped>
.page {
  max-width: 1760px;
  margin: 0 auto;
  padding: var(--space-xl) var(--space-lg) var(--space-3xl);
  display: flex;
  flex-direction: column;
  gap: var(--space-2xl);
}

.head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-lg);
}

.skip {
  position: absolute;
  left: var(--space-md);
  top: -4rem;
  padding: var(--space-sm) var(--space-md);
  background: var(--sv-signal);
  color: #0a0a09;
  z-index: 10;
}

.skip:focus {
  top: var(--space-md);
}

.topline {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: var(--space-md);
}

.lang {
  color: var(--sv-ink);
  text-decoration: underline;
  text-underline-offset: 0.2em;
}

.head-text {
  flex: 1 1 30rem;
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
  max-width: 52rem;
}

.head-3d {
  flex: 1 1 26rem;
  height: 16rem;
}

.kicker {
  margin: 0;
  color: var(--sv-ink-3);
}

.title {
  margin: 0;
  font-family: 'Staatliches', sans-serif;
  font-weight: 400;
  font-size: clamp(3.5rem, 9vw, 6.5rem);
  line-height: 0.9;
}

.lead {
  margin: 0;
  font-size: 1.1875rem;
  line-height: 1.55;
  color: var(--sv-ink-2);
}

main {
  display: flex;
  flex-direction: column;
  gap: var(--space-3xl);
}

.board-section {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
}

.controls {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 22rem), 1fr));
  gap: var(--space-md);
  align-items: stretch;
}

.control-group {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  align-content: flex-start;
  gap: var(--space-md);
  margin: 0;
  padding: var(--space-lg);
  border: 1px solid var(--sv-line);
  background: var(--color-background-alt, #121210);
  min-width: 0;
}

/* The legend floats, so it sits inside the box and every group starts at the same top edge */
.control-group legend,
.group-label {
  float: left;
  width: 100%;
  margin: 0;
  padding: 0;
  font-size: 0.9375rem;
  color: var(--sv-ink-3);
}

.control-group--signal {
  flex-direction: column;
  align-items: flex-start;
  flex-wrap: nowrap;
}

.seg {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-xs);
}

.seg-label {
  margin-right: var(--space-xs);
  color: var(--sv-ink-3);
}

.reset {
  text-decoration: underline;
}

.control-group :deep(.slider) {
  flex: 1 1 11rem;
  width: auto;
  min-width: 11rem;
}

.stage {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-md);
  align-items: flex-start;
}

.canvas {
  position: relative;
  flex: 999 1 1100px;
  min-width: 0;
}

/* Messages from the canvas float at its bottom edge, so the page does not jump when one appears */
.canvas-note {
  position: absolute;
  left: 76px;
  right: var(--space-md);
  bottom: var(--space-md);
  z-index: 2;
  width: fit-content;
  max-width: 40rem;
  margin: 0;
  padding: var(--space-sm) var(--space-md);
  background: var(--color-surface-raised, #20201d);
  border: 1px solid var(--sv-line-2);
  color: var(--sv-ink);
  font-size: 0.9375rem;
  pointer-events: none;
}

/* Kept in the page while empty, so screen readers still hear the next message */
.canvas-note.is-empty {
  padding: 0;
  border-color: transparent;
  background: transparent;
}

/* A dotted canvas. The left padding keeps the units clear of the floating toolbar */
.board-wrap {
  padding-left: 64px;
  background-color: var(--sv-board);
  background-image: radial-gradient(circle, #46453d 1.2px, transparent 1.6px);
  background-size: 24px 24px;
  background-position: 12px 12px;
  min-width: 0;
  overflow-x: auto;
  border: 1px solid var(--sv-line);
}

/* A phone: the board scrolls sideways inside its frame. A finger there scrolls, two fingers zoom */
.canvas.is-narrow .board-wrap {
  overscroll-behavior-x: contain;
  touch-action: pan-x pan-y;
}

.zoom {
  position: absolute;
  top: var(--space-sm);
  right: var(--space-sm);
  z-index: 2;
  display: flex;
  align-items: center;
  background: var(--color-surface-raised, #20201d);
  border: 1px solid var(--sv-line-2);
}

.zoom-btn {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--sv-ink);
  cursor: pointer;
}

.zoom-btn:disabled {
  color: var(--sv-ink-3);
  cursor: default;
}

.zoom-btn:focus-visible {
  outline: 2px solid var(--sv-signal);
  outline-offset: -2px;
}

.zoom-level {
  min-width: 3.25rem;
  text-align: center;
  font-size: 0.875rem;
  font-variant-numeric: tabular-nums;
  color: var(--sv-ink-2);
}

/* The right edge fades out and points on while more of the board lies that way */
.more {
  position: absolute;
  top: 1px;
  right: 1px;
  bottom: 1px;
  z-index: 1;
  display: grid;
  place-items: center end;
  width: 3rem;
  padding-right: 2px;
  background: linear-gradient(to left, var(--sv-board) 25%, transparent);
  color: var(--sv-ink-2);
  pointer-events: none;
}

.board-wrap:focus-visible {
  outline: 2px solid var(--sv-signal);
  outline-offset: 2px;
}

.board-fallback {
  aspect-ratio: 1620 / 715;
  display: grid;
  place-items: center;
  color: var(--sv-ink-3);
}

.panel {
  flex: 1 1 20rem;
  min-width: 18rem;
}

.legend {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-sm) var(--space-lg);
  font-size: 0.9375rem;
  color: var(--sv-ink-2);
}

.legend li {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
}

.legend-note {
  color: var(--sv-ink);
}

.sym {
  display: inline-block;
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: var(--sv-signal);
}

.sym--pre {
  border-radius: 0;
  width: 10px;
  height: 10px;
  transform: rotate(45deg);
  background: var(--sv-ink);
}

.sym--post {
  background: transparent;
  border: 2.5px solid var(--sv-signal);
  box-sizing: border-box;
}

.sym--wet {
  width: 18px;
  height: 18px;
  opacity: 0.75;
  filter: blur(2px);
}

.sym--patch {
  width: 22px;
  height: 5px;
  border-radius: 3px;
  background: var(--sv-patch);
}

.sym--dead {
  width: 22px;
  height: 0;
  border-radius: 0;
  background: none;
  border-top: 3px dashed var(--sv-ink-3);
}

.sym--warn {
  width: 18px;
  height: 12px;
  border-radius: 0;
  background: none;
  border: 2px dashed var(--sv-warn);
}

.h3 {
  margin: 0;
  font-family: 'Staatliches', sans-serif;
  font-weight: 400;
  font-size: 1.75rem;
}

.note {
  margin: 0;
  color: var(--sv-ink-3);
}

.section {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
  scroll-margin-top: var(--space-lg);
}

.h2 {
  margin: 0;
  font-family: 'Staatliches', sans-serif;
  font-weight: 400;
  font-size: 2.75rem;
  line-height: 1;
}

.section-lead {
  margin: 0;
  color: var(--sv-ink-2);
}

.foot {
  border-top: 1px solid var(--sv-line);
  padding-top: var(--space-lg);
  color: var(--sv-ink-3);
  font-size: 0.9375rem;
  line-height: 1.5;
}

.foot p {
  margin: 0 0 var(--space-xs);
}

.issues {
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
  margin-bottom: var(--space-lg);
  color: var(--sv-ink-2);
}

.issue-links {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-sm) var(--space-lg);
}

.issue-links a {
  color: var(--sv-ink);
  font-size: 1.0625rem;
  text-decoration: underline;
  text-underline-offset: 0.2em;
}

.issue-links a:hover {
  color: var(--sv-signal);
}

/* Seven tabs are wider than a phone. They wrap, so the page never gets wider than the screen */
.section :deep(.gt-tabs__list) {
  flex-wrap: wrap;
}

.topics {
  margin: 0;
  color: var(--sv-ink-2);
}
</style>

<script setup lang="ts">
import type { ComponentPublicInstance } from 'vue'
import { gsap } from 'gsap'
import { MotionPathPlugin } from 'gsap/MotionPathPlugin'
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin'
import type { Level, PulseKind, RigState, Segment, Unit, ViewMode } from '~/types/signalvej'
import {
  BANDS, JACKS, LEVEL_NAME, SEGMENTS, TAPS, UNITS, VIEW,
  gainState, liveSegments, liveUnits, routesFor,
} from '~/data/rig'

const props = defineProps<{
  rig: RigState
  view: ViewMode
  playing: boolean
  selected: string | null
  reduced: boolean
}>()

const emit = defineEmits<{ select: [id: string] }>()

const live = computed(() => liveUnits(props.rig))
const liveSegs = computed(() => liveSegments(props.rig))
const gain = computed(() => gainState(props.rig.gain))
const normalBroken = computed(() => props.rig.cable && props.rig.normal === 'full')

const drawn = SEGMENTS.filter(s => s.kind !== 'hidden' && s.kind !== 'patch')
const hidden = SEGMENTS.filter(s => s.kind === 'hidden')
const patchSeg = SEGMENTS.find(s => s.kind === 'patch') as Segment

const SPEED = 340 /* viewBox units per second */
const WAVE_GAP = 0.85 /* seconds between waves of pulses */

/* Element refs, filled from the template */
const segEls = new Map<string, SVGPathElement>()
const unitEls = new Map<string, SVGGElement>()
const ledEls = new Map<string, SVGCircleElement>()
const pulseLayer = ref<SVGGElement | null>(null)
const patchGroup = ref<SVGGElement | null>(null)
const patchWrap = ref<SVGGElement | null>(null)
const faderCap = ref<SVGRectElement | null>(null)
const cableLayer = ref<SVGGElement | null>(null)

function asEl<T extends Element>(el: Element | ComponentPublicInstance | null): T | null {
  return el instanceof Element ? (el as T) : null
}
function setSeg(id: string, el: Element | ComponentPublicInstance | null) {
  const p = asEl<SVGPathElement>(el)
  if (p) segEls.set(id, p)
}
function setUnit(id: string, el: Element | ComponentPublicInstance | null) {
  const g = asEl<SVGGElement>(el)
  if (g) unitEls.set(id, g)
}
function setCap(el: Element | ComponentPublicInstance | null) {
  faderCap.value = asEl<SVGRectElement>(el)
}
function setLed(id: string, el: Element | ComponentPublicInstance | null) {
  const c = asEl<SVGCircleElement>(el)
  if (c) ledEls.set(id, c)
}

function inView(groups: string[]): boolean {
  return props.view === 'all' || groups.includes(props.view)
}

const SHORT_LEVEL: Record<Level, string> = { mic: 'MIC', inst: 'INSTR', line: 'LINE', speaker: 'HØJTT', sound: 'LYD' }
function levelLine(u: Unit): string {
  const a = u.levelIn ? SHORT_LEVEL[u.levelIn] : ''
  const b = u.levelOut ? SHORT_LEVEL[u.levelOut] : ''
  return a === b ? a : `${a} → ${b}`
}

function statusText(id: string): string {
  if (id === 'mute' && props.rig.mute) return 'MUTED'
  return live.value.has(id) ? 'SIGNAL' : 'TAVS'
}

function ariaLabel(u: Unit): string {
  const lvl = [u.levelIn && `ind: ${LEVEL_NAME[u.levelIn]}`, u.levelOut && `ud: ${LEVEL_NAME[u.levelOut]}`].filter(Boolean).join(', ')
  const state = statusText(u.id) === 'TAVS' ? 'tavs' : statusText(u.id) === 'MUTED' ? 'muted' : 'har signal'
  return `${u.name}, ${state}. ${lvl}. Vis forklaring.`
}

function onKey(e: KeyboardEvent, id: string) {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault()
    emit('select', id)
  }
}

/* Screws in the corners of a rack unit */
function screws(u: Unit) {
  const { x, y, w, h } = u.box
  return [[x + 8, y + 8], [x + w - 8, y + 8], [x + 8, y + h - 8], [x + w - 8, y + h - 8]]
}

/* Midpoints for the still pictures shown with reduced motion */
const mids = ref<{ id: string, x: number, y: number, a: number }[]>([])
function measureMids() {
  const out: { id: string, x: number, y: number, a: number }[] = []
  for (const s of SEGMENTS) {
    if (s.kind === 'hidden') continue
    const el = segEls.get(s.id)
    if (!el) continue
    const len = el.getTotalLength()
    const p = el.getPointAtLength(len / 2)
    const q = el.getPointAtLength(Math.min(len, len / 2 + 2))
    out.push({ id: s.id, x: p.x, y: p.y, a: Math.atan2(q.y - p.y, q.x - p.x) * 180 / Math.PI })
  }
  mids.value = out
}
const stillArrows = computed(() => mids.value.filter(m => liveSegs.value.has(m.id)))

/* ---------- Pulses ---------- */

const NS = 'http://www.w3.org/2000/svg'
let loop: gsap.core.Timeline | null = null
const running = new Set<gsap.core.Timeline>()

function makeDot(kind: PulseKind): SVGElement {
  let el: SVGElement
  if (kind === 'pre') {
    el = document.createElementNS(NS, 'rect')
    el.setAttribute('x', '-6')
    el.setAttribute('y', '-6')
    el.setAttribute('width', '12')
    el.setAttribute('height', '12')
    el.setAttribute('transform', 'rotate(45)')
  }
  else {
    el = document.createElementNS(NS, 'circle')
    el.setAttribute('r', '7')
  }
  el.setAttribute('class', `pulse pulse--${kind}`)
  const wrap = document.createElementNS(NS, 'g')
  wrap.appendChild(el)
  return wrap
}

function flash(id: string) {
  const led = ledEls.get(id)
  if (!led) return
  gsap.fromTo(led, { attr: { r: 6.5 }, opacity: 1 }, { attr: { r: 4 }, opacity: 0.9, duration: 0.45, ease: 'power2.out', overwrite: true })
}

function runRoute(segments: string[], kind: PulseKind) {
  const layer = pulseLayer.value
  if (!layer) return
  const dot = makeDot(kind)
  const inner = dot.firstElementChild as SVGElement
  layer.appendChild(dot)
  const faderScale = 0.45 + 0.55 * (props.rig.fader / 100)
  const tl = gsap.timeline({
    onComplete: () => {
      dot.remove()
      running.delete(tl)
    },
  })
  running.add(tl)
  gsap.set(dot, { opacity: 0 })
  tl.to(dot, { opacity: 1, duration: 0.15 })
  for (const id of segments) {
    const path = segEls.get(id)
    if (!path) continue
    const dur = path.getTotalLength() / SPEED
    if (id === 'rev-ret') {
      /* The reverb sends back only the tail: a bigger, softer pulse */
      tl.set(inner, { attr: { filter: 'url(#wet)' } })
      tl.to(inner, { scale: 1.9, opacity: 0.75, duration: 0.3, transformOrigin: '50% 50%' })
    }
    tl.to(dot, { duration: dur, ease: 'none', motionPath: { path, align: path, alignOrigin: [0.5, 0.5] } }, id === 'rev-ret' ? '<' : undefined)
    const seg = SEGMENTS.find(s => s.id === id)
    if (seg) tl.call(flash, [seg.to])
    if (id === 'in-hpf') {
      if (gain.value === 'lav') tl.to(inner, { scale: 0.55, opacity: 0.45, duration: 0.15, transformOrigin: '50% 50%' }, '<')
      if (gain.value === 'klip') {
        tl.set(inner, { attr: { class: `pulse pulse--${kind} pulse--clip` } }, '<')
        tl.to(inner, { scale: 1.5, duration: 0.15, transformOrigin: '50% 50%' }, '<')
      }
    }
    if (id === 'mute-fader' && kind !== 'pre') tl.to(dot, { scale: faderScale, duration: 0.2 })
  }
  tl.to(dot, { opacity: 0, duration: 0.3 })
}

function wave() {
  for (const r of routesFor(props.rig)) runRoute(r.segments, r.kind)
}

function stopPulses() {
  loop?.kill()
  loop = null
  for (const tl of running) tl.kill()
  running.clear()
  pulseLayer.value?.replaceChildren()
}

function startPulses() {
  stopPulses()
  if (props.reduced || !props.playing) return
  loop = gsap.timeline({ repeat: -1 })
  loop.call(wave)
  loop.to({}, { duration: WAVE_GAP })
}

/* ---------- Views, patch cable, fader ---------- */

function applyView(animate: boolean) {
  const dur = animate && !props.reduced ? 0.55 : 0
  for (const u of UNITS) {
    const g = unitEls.get(u.id)
    if (!g) continue
    const on = inView(u.groups)
    gsap.to(g.querySelectorAll('[data-dim]'), { opacity: on ? 1 : 0.28, duration: dur, ease: 'power2.out' })
    gsap.to(g.querySelectorAll('[data-text]'), { opacity: on ? 1 : 0.75, duration: dur, ease: 'power2.out' })
  }
  for (const s of SEGMENTS) {
    const el = segEls.get(s.id)
    if (!el || s.kind === 'hidden' || s.kind === 'patch') continue
    const target = el.closest('[data-seg]') ?? el
    gsap.to(target, { opacity: inView(s.groups) ? 1 : 0.14, duration: dur, ease: 'power2.out' })
  }
  if (patchWrap.value) gsap.to(patchWrap.value, { opacity: props.view === 'all' ? 1 : 0.14, duration: dur, ease: 'power2.out' })
}

function showPatch(on: boolean, animate: boolean) {
  const g = patchGroup.value
  const cord = segEls.get(patchSeg.id)
  if (!g || !cord) return
  const plugs = g.querySelectorAll('.plug')
  if (!animate || props.reduced) {
    gsap.set(g, { autoAlpha: on ? 1 : 0 })
    gsap.set(cord, { drawSVG: '0% 100%' })
    gsap.set(plugs, { scale: 1, transformOrigin: '50% 50%' })
    return
  }
  if (on) {
    gsap.set(g, { autoAlpha: 1 })
    gsap.timeline()
      .fromTo(plugs[0] ?? [], { scale: 0, transformOrigin: '50% 50%' }, { scale: 1, duration: 0.25, ease: 'back.out(3)' })
      .fromTo(cord, { drawSVG: '0% 0%' }, { drawSVG: '0% 100%', duration: 0.7, ease: 'power2.inOut' })
      .fromTo(plugs[1] ?? [], { scale: 0, transformOrigin: '50% 50%' }, { scale: 1, duration: 0.25, ease: 'back.out(3)' }, '-=0.1')
  }
  else {
    gsap.timeline()
      .to(cord, { drawSVG: '100% 100%', duration: 0.45, ease: 'power2.in' })
      .to(g, { autoAlpha: 0, duration: 0.2 })
  }
}

function moveFader(animate: boolean) {
  if (!faderCap.value) return
  gsap.to(faderCap.value, { x: (props.rig.fader / 100) * 42, duration: animate && !props.reduced ? 0.35 : 0, ease: 'power2.out' })
}

function intro() {
  if (!cableLayer.value) return
  const cables = cableLayer.value.querySelectorAll('.seg-core, .seg-trace')
  const units = [...unitEls.values()]
  gsap.timeline()
    .from(units, { opacity: 0, y: 8, duration: 0.5, stagger: 0.025, ease: 'power2.out' })
    .from(cables, { drawSVG: '0% 0%', duration: 0.6, stagger: 0.03, ease: 'power1.inOut', clearProps: 'all' }, 0.2)
}

let ctx: gsap.Context | null = null

onMounted(() => {
  gsap.registerPlugin(MotionPathPlugin, DrawSVGPlugin)
  ctx = gsap.context(() => {
    measureMids()
    showPatch(props.rig.cable, false)
    moveFader(false)
    applyView(false)
    if (!props.reduced) intro()
    startPulses()
  })
})

onBeforeUnmount(() => {
  stopPulses()
  ctx?.revert()
})

watch(() => props.playing, () => startPulses())
watch(() => props.reduced, () => startPulses())
watch(() => props.view, () => applyView(true))
watch(() => props.rig.cable, on => showPatch(on, true))
watch(() => props.rig.fader, () => moveFader(true))
/* Anything that changes the routes starts the waves over, so no pulse runs a dead route */
watch(() => [props.rig.cable, props.rig.normal, props.rig.mute, props.rig.fader > 0, gain.value], () => {
  if (props.playing) startPulses()
})

watch(() => props.selected, (id) => {
  if (!id || props.reduced) return
  const ring = unitEls.get(id)?.querySelector('.u-ring')
  if (ring) gsap.fromTo(ring, { opacity: 1, scale: 1.08, transformOrigin: '50% 50%' }, { scale: 1, duration: 0.6, ease: 'elastic.out(1, 0.5)' })
})
</script>

<template>
  <svg
    class="board"
    :viewBox="`0 0 ${VIEW.w} ${VIEW.h}`"
    role="group"
    aria-label="Signalvejen fra mikrofon til højttalere. Hver enhed kan vælges for en forklaring."
  >
    <defs>
      <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
        <circle cx="1" cy="1" r="1" fill="#1f1f1b" />
      </pattern>
      <linearGradient id="metal" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#2a2a25" />
        <stop offset="0.5" stop-color="#20201d" />
        <stop offset="1" stop-color="#191916" />
      </linearGradient>
      <filter id="glow" x="-100%" y="-100%" width="300%" height="300%">
        <feGaussianBlur stdDeviation="3" result="b" />
        <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
      </filter>
      <filter id="wet" x="-150%" y="-150%" width="400%" height="400%">
        <feGaussianBlur stdDeviation="2.4" />
      </filter>
      <marker id="arrow" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="7" markerHeight="7" orient="auto">
        <path d="M1,1 L9,5 L1,9 z" fill="var(--sv-signal)" />
      </marker>
    </defs>

    <rect :width="VIEW.w" :height="VIEW.h" fill="var(--sv-board)" />
    <rect :width="VIEW.w" :height="VIEW.h" fill="url(#grid)" />

    <!-- Bands -->
    <g aria-hidden="true">
      <text v-for="b in BANDS" :key="b.label" class="band" :x="44" :y="b.y + 14">{{ b.label.toUpperCase() }}</text>
      <rect x="30" y="335" width="1575" height="100" class="strip" />
    </g>

    <!-- Cables and traces -->
    <g ref="cableLayer" aria-hidden="true">
      <g v-for="s in drawn" :key="s.id" data-seg :class="['seg', `seg--${s.kind}`, { 'is-dead': !liveSegs.has(s.id) }]">
        <path v-if="s.kind === 'cable'" :d="s.d" class="seg-jacket" />
        <path :id="`seg-${s.id}`" :ref="el => setSeg(s.id, el)" :d="s.d" :class="s.kind === 'cable' ? 'seg-core' : 'seg-trace'" />
        <g v-if="s.tag" class="tag">
          <rect :x="s.tag.x - 24" :y="s.tag.y - 11" width="48" height="20" />
          <text :x="s.tag.x" :y="s.tag.y + 5">{{ s.tag.text }}</text>
        </g>
      </g>
      <path v-for="s in hidden" :key="s.id" :ref="el => setSeg(s.id, el)" :d="s.d" fill="none" stroke="none" />
      <g v-for="t in TAPS" :key="t.label" class="tap">
        <circle :cx="t.x" :cy="t.y" r="7" />
        <text :x="t.x" :y="t.y - 14">{{ t.label }}</text>
      </g>
    </g>

    <!-- Units -->
    <g
      v-for="u in UNITS"
      :key="u.id"
      :ref="el => setUnit(u.id, el)"
      :class="['unit', `unit--${u.look}`, { 'is-live': live.has(u.id), 'is-selected': selected === u.id }]"
      role="button"
      tabindex="0"
      :aria-label="ariaLabel(u)"
      :aria-pressed="selected === u.id"
      @click="emit('select', u.id)"
      @keydown="onKey($event, u.id)"
    >
      <rect class="u-ring" :x="u.box.x - 5" :y="u.box.y - 5" :width="u.box.w + 10" :height="u.box.h + 10" />
      <g data-dim>
        <rect class="u-body" :x="u.box.x" :y="u.box.y" :width="u.box.w" :height="u.box.h" />
        <template v-if="u.look === 'rack'">
          <circle v-for="(s, i) in screws(u)" :key="i" class="screw" :cx="s[0]" :cy="s[1]" r="2.6" />
        </template>
        <template v-if="u.look === 'source'">
          <rect class="mic-head" :x="u.box.x + 85" :y="u.box.y + 30" width="26" height="42" rx="13" />
          <line class="mic-grille" :x1="u.box.x + 88" :x2="u.box.x + 108" :y1="u.box.y + 44" :y2="u.box.y + 44" />
          <line class="mic-grille" :x1="u.box.x + 88" :x2="u.box.x + 108" :y1="u.box.y + 52" :y2="u.box.y + 52" />
          <line class="mic-stand" :x1="u.box.x + 98" :x2="u.box.x + 98" :y1="u.box.y + 72" :y2="u.box.y + 96" />
        </template>
        <circle :ref="el => setLed(u.id, el)" class="led" :cx="u.box.x + u.box.w - 14" :cy="u.box.y + 17" r="4" />
      </g>
      <g data-text>
        <text class="u-name" :x="u.box.x + 12" :y="u.box.y + 26">{{ u.short }}</text>
        <text class="u-level" :x="u.box.x + 12" :y="u.box.y + u.box.h - 21">{{ levelLine(u) }}</text>
        <text class="u-status" :x="u.box.x + 12" :y="u.box.y + u.box.h - 7">
          {{ u.id === 'in' && live.has('in') ? `GAIN ${gain.toUpperCase()}` : statusText(u.id) }}
        </text>
      </g>
      <!-- Fader slot and cap -->
      <g v-if="u.id === 'fader'" aria-hidden="true" data-dim>
        <line class="fader-slot" :x1="u.box.x + 66" :x2="u.box.x + 108" :y1="u.box.y + 34" :y2="u.box.y + 34" />
        <rect :ref="setCap" class="fader-cap" :x="u.box.x + 61" :y="u.box.y + 27" width="10" height="14" />
      </g>
    </g>

    <!-- Patchbay face: jacks, labels and the normal -->
    <g aria-hidden="true" class="bay">
      <text class="jack-label" :x="JACKS.top[0]!.x" :y="JACKS.top[0]!.y - 17">STGBX 1</text>
      <text class="jack-label" :x="JACKS.top[1]!.x" :y="JACKS.top[1]!.y - 17">STGBX 2</text>
      <text class="jack-label" :x="JACKS.btm[0]!.x" :y="JACKS.btm[0]!.y + 27">PRE 1</text>
      <text class="jack-label" :x="JACKS.btm[1]!.x" :y="JACKS.btm[1]!.y + 27">PRE 2</text>
      <g v-for="(j, i) in [...JACKS.top, ...JACKS.btm]" :key="i">
        <circle class="jack" :cx="j.x" :cy="j.y" r="9" />
        <circle class="jack-hole" :cx="j.x" :cy="j.y" r="3.5" />
      </g>
      <text class="bay-mode" x="702" y="236" text-anchor="end">{{ rig.normal === 'half' ? 'HALF-NORMALLED' : 'FULDT NORMALLED' }}</text>
      <g v-if="normalBroken" class="broken">
        <line x1="535" y1="134" x2="555" y2="146" />
        <line x1="555" y1="134" x2="535" y2="146" />
        <text x="506" y="143">BRUDT</text>
      </g>
    </g>

    <!-- The patch cord, drawn in when it goes in -->
    <g ref="patchWrap" aria-hidden="true">
    <g ref="patchGroup" class="patch">
      <path class="seg-jacket" :d="patchSeg.d" />
      <path :ref="el => setSeg(patchSeg.id, el)" class="patch-core" :d="patchSeg.d" />
      <circle class="plug" :cx="JACKS.top[0]!.x" :cy="JACKS.top[0]!.y" r="7" />
      <circle class="plug" :cx="JACKS.btm[1]!.x" :cy="JACKS.btm[1]!.y" r="7" />
    </g>
    </g>

    <!-- Still pictures of the flow, for reduced motion -->
    <g v-if="reduced && playing" aria-hidden="true">
      <path
        v-for="m in stillArrows"
        :key="m.id"
        d="M-7,-6 L7,0 L-7,6 z"
        class="still-arrow"
        :transform="`translate(${m.x} ${m.y}) rotate(${m.a})`"
      />
    </g>

    <g ref="pulseLayer" aria-hidden="true" filter="url(#glow)" />
  </svg>
</template>

<style scoped>
.board {
  display: block;
  width: 100%;
  height: auto;
  min-width: 1100px;
  font-family: 'Staatliches', sans-serif;
}

.band {
  font-size: 16px;
  letter-spacing: 0.14em;
  fill: var(--sv-ink-3);
}

.strip {
  fill: #141412;
  stroke: var(--sv-line);
}

/* Cables: a dark jacket under a lighter core, like rubber over copper */
.seg-jacket {
  fill: none;
  stroke: #050504;
  stroke-width: 8;
  stroke-linecap: round;
}

.seg-core {
  fill: none;
  stroke: #5a5850;
  stroke-width: 4;
  stroke-linecap: round;
}

.seg-trace {
  fill: none;
  stroke: #4a4a42;
  stroke-width: 2;
}

.seg:not(.is-dead) .seg-core {
  stroke: #8a8679;
}

.seg:not(.is-dead) .seg-trace {
  stroke: var(--sv-signal);
  stroke-opacity: 0.55;
}

/* Silent lines are dashed, so the state never rests on colour */
.seg.is-dead .seg-core,
.seg.is-dead .seg-trace {
  stroke-dasharray: 3 7;
}

.tag rect {
  fill: var(--sv-bg);
  stroke: var(--sv-line-2);
}

.tag text {
  font-size: 13px;
  letter-spacing: 0.1em;
  text-anchor: middle;
  fill: var(--sv-ink-2);
}

.tap circle {
  fill: var(--sv-bg);
  stroke: var(--sv-signal);
  stroke-width: 2.5;
}

.tap text {
  font-size: 13px;
  letter-spacing: 0.1em;
  text-anchor: middle;
  fill: var(--sv-ink-2);
}

/* Units */
.unit {
  cursor: pointer;
  outline: none;
}

.u-body {
  fill: #161614;
  stroke: var(--sv-line-2);
  stroke-width: 1;
}

.unit--rack .u-body,
.unit--source .u-body {
  fill: url(#metal);
  stroke: #46463e;
}

.unit:hover .u-body {
  stroke: var(--sv-ink-3);
}

.u-ring {
  fill: none;
  stroke: var(--sv-signal);
  stroke-width: 2;
  opacity: 0;
}

.unit:focus-visible .u-ring {
  opacity: 1;
  stroke-dasharray: 6 4;
}

.unit.is-selected .u-ring {
  opacity: 1;
}

.screw {
  fill: #121210;
  stroke: #4a4a42;
}

.mic-head {
  fill: #2a2a25;
  stroke: var(--sv-ink-3);
}

.mic-grille,
.mic-stand {
  stroke: var(--sv-ink-3);
  stroke-width: 2;
}

.led {
  fill: #2a2a25;
  stroke: #46463e;
}

.unit.is-live .led {
  fill: var(--sv-signal);
  stroke: var(--sv-signal);
  filter: url(#glow);
}

.u-name {
  font-size: 21px;
  letter-spacing: 0.05em;
  fill: var(--sv-ink);
}

.u-level {
  font-size: 14px;
  letter-spacing: 0.08em;
  fill: var(--sv-ink-2);
}

.u-status {
  font-size: 13px;
  letter-spacing: 0.14em;
  fill: var(--sv-ink-3);
}

.unit.is-live .u-status {
  fill: var(--sv-ink);
}

.fader-slot {
  stroke: #050504;
  stroke-width: 4;
  stroke-linecap: round;
}

.fader-cap {
  fill: var(--sv-ink);
}

/* Patchbay face */
.jack {
  fill: #0c0c0b;
  stroke: #6a675e;
  stroke-width: 2;
}

.jack-hole {
  fill: #000;
}

.jack-label {
  font-size: 13px;
  letter-spacing: 0.08em;
  text-anchor: middle;
  fill: var(--sv-ink-2);
}

.bay-mode {
  font-size: 12px;
  letter-spacing: 0.12em;
  fill: var(--sv-ink-2);
}

.broken line {
  stroke: var(--sv-warn);
  stroke-width: 3;
}

.broken text {
  font-size: 13px;
  letter-spacing: 0.1em;
  fill: var(--sv-warn);
  text-anchor: end;
}

.patch .seg-jacket {
  stroke-width: 9;
}

.patch-core {
  fill: none;
  stroke: var(--sv-patch);
  stroke-width: 5;
  stroke-linecap: round;
}

.plug {
  fill: #2a2a25;
  stroke: var(--sv-patch);
  stroke-width: 3;
}

.still-arrow {
  fill: var(--sv-signal);
}

/* Pulses are made in script, so they need :deep */
:deep(.pulse) {
  fill: var(--sv-signal);
}

:deep(.pulse--post) {
  fill: var(--sv-bg);
  stroke: var(--sv-signal);
  stroke-width: 2.5;
}

:deep(.pulse--pre) {
  fill: var(--sv-ink);
}

:deep(.pulse--patch) {
  fill: var(--sv-patch);
}

:deep(.pulse--clip) {
  stroke: var(--sv-warn);
  stroke-width: 3;
}
</style>

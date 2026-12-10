<script setup lang="ts">
import type { ComponentPublicInstance } from 'vue'
import { gsap } from 'gsap'
import { MotionPathPlugin } from 'gsap/MotionPathPlugin'
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin'
import type { Board, BoardNode, Level, RigState, ViewMode } from '~/types/signalvej'
import type { Flow, Leg } from '~/data/engine'
import { atHome, boardHeight, edgePath, insOf, outsOf, usesHandPath } from '~/data/engine'
import { BAY, presetById } from '~/data/presets'
import { VIEW, gainState } from '~/data/rig'
import { iconFor } from '~/data/icons'

export type BoardTool = 'select' | 'cable'

const props = defineProps<{
  board: Board
  flow: Flow
  rig: RigState
  view: ViewMode
  playing: boolean
  selected: string | null
  reduced: boolean
  tool: BoardTool
}>()

const emit = defineEmits<{
  select: [id: string]
  move: [id: string, x: number, y: number]
  connect: [from: string, to: string, fromPort: string]
  remove: [id: string]
  hint: [key: string]
}>()

const { t } = useI18n()
const text = useText()

const byId = computed(() => new Map(props.board.nodes.map(n => [n.id, n])))
const decor = computed(() => presetById(props.board.preset))
const height = computed(() => boardHeight(props.board))
const gain = computed(() => gainState(props.rig.gain))

const edges = computed(() => props.board.edges.map(e => ({
  ...e,
  path: edgePath(e, byId.value),
  hand: usesHandPath(e, byId.value),
})))

const SPEED = 340 /* board units per second */
const WAVE_GAP = 0.85 /* seconds between waves of pulses */

/* ---------- Element refs ---------- */

const svg = ref<SVGSVGElement | null>(null)
const measure = ref<SVGPathElement | null>(null)
const pulseLayer = ref<SVGGElement | null>(null)
const cableLayer = ref<SVGGElement | null>(null)
const unitEls = new Map<string, SVGGElement>()
const ledEls = new Map<string, SVGCircleElement>()
const patchGroup = ref<SVGGElement | null>(null)
const faderCap = ref<SVGRectElement | null>(null)

function asEl<T extends Element>(el: Element | ComponentPublicInstance | null): T | null {
  return el instanceof Element ? (el as T) : null
}
function setUnit(id: string, el: Element | ComponentPublicInstance | null) {
  const g = asEl<SVGGElement>(el)
  if (g) unitEls.set(id, g)
  else unitEls.delete(id)
}
function setLed(id: string, el: Element | ComponentPublicInstance | null) {
  const c = asEl<SVGCircleElement>(el)
  if (c) ledEls.set(id, c)
  else ledEls.delete(id)
}
function setPatch(el: Element | ComponentPublicInstance | null) {
  patchGroup.value = asEl<SVGGElement>(el)
}
function setCap(el: Element | ComponentPublicInstance | null) {
  faderCap.value = asEl<SVGRectElement>(el)
}

function inView(groups: string[]): boolean {
  return props.view === 'all' || groups.includes(props.view)
}

/* ---------- Text on the units ---------- */

function short(l: Level): string {
  return t(`board.short.${l}`)
}

function levelLine(n: BoardNode): string {
  if (n.role === 'passive' && !n.levelIn) {
    const got = props.flow.incoming.get(n.id)
    return got ? short(got) : t('board.status.passive')
  }
  const a = n.levelIn ? short(n.levelIn) : ''
  const b = n.levelOut ? short(n.levelOut) : ''
  if (!a) return b
  if (!b) return a
  return a === b ? a : `${a} → ${b}`
}

type State = 'off' | 'muted' | 'level' | 'gain' | 'live' | 'silent'

function stateOf(n: BoardNode): State {
  const stop = props.flow.stops.get(n.id)
  if (stop === 'slukket') return 'off'
  if (stop === 'muted') return 'muted'
  if (props.flow.warnings.has(n.id)) return 'level'
  if (n.id === 'in' && props.flow.live.has('in')) return 'gain'
  return props.flow.live.has(n.id) ? 'live' : 'silent'
}

function statusText(n: BoardNode): string {
  const s = stateOf(n)
  if (s === 'gain') return t('board.status.gain', { state: t(`board.gain.${gain.value}`) })
  return t(`board.status.${s === 'live' ? 'signal' : s}`)
}

function ariaLabel(n: BoardNode): string {
  const levels = [
    n.levelIn && t('board.in', { level: text.levelName(n.levelIn) }),
    n.levelOut && t('board.out', { level: text.levelName(n.levelOut) }),
  ].filter(Boolean).join(', ')
  const s = stateOf(n)
  return t('board.unitAria', { name: text.unit(n).name, state: t(`board.state.${s === 'gain' ? 'live' : s}`), levels })
}

function screws(n: BoardNode) {
  return [[8, 8], [n.w - 8, 8], [8, n.h - 8], [n.w - 8, n.h - 8]]
}

function showPorts(n: BoardNode): boolean {
  return props.tool === 'cable' || !!n.added || !atHome(n)
}

/* Wide units carry their icon at the top, next to the LED. Narrow ones in the bottom corner */
function iconAt(n: BoardNode): { x: number, y: number } {
  /* A fader draws its slot in the bottom half, so its icon goes up top as well */
  return n.w >= 160 || n.role === 'fader' ? { x: n.w - 46, y: 9 } : { x: n.w - 26, y: n.h - 24 }
}

/* ---------- Dragging and keys ---------- */

let drag: { id: string, ox: number, oy: number, sx: number, sy: number, moved: boolean, pointer: number } | null = null
let suppressClick = false

function toBoard(e: PointerEvent): { x: number, y: number } {
  const m = svg.value?.getScreenCTM()
  if (!m) return { x: 0, y: 0 }
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse())
  return { x: p.x, y: p.y }
}

/* ---------- Laying a cable with the cable tool ---------- */

let link: { from: string, port: string, pointer: number } | null = null
const linkLine = ref<{ x1: number, y1: number, x2: number, y2: number } | null>(null)

function startLink(e: PointerEvent, n: BoardNode) {
  const outs = outsOf(n)
  if (!outs.length) {
    emit('hint', 'noOut')
    return
  }
  const p = toBoard(e)
  /* The output nearest to where the cable was grabbed, so a patchbay can use either of its two */
  const port = outs.reduce((a, b) => (Math.hypot(n.x + b.x - p.x, n.y + b.y - p.y) < Math.hypot(n.x + a.x - p.x, n.y + a.y - p.y) ? b : a))
  link = { from: n.id, port: port.id, pointer: e.pointerId }
  linkLine.value = { x1: n.x + port.x, y1: n.y + port.y, x2: p.x, y2: p.y }
  svg.value?.setPointerCapture?.(e.pointerId)
}

function endLink(e: PointerEvent) {
  if (!link) return
  const el = document.elementFromPoint(e.clientX, e.clientY)?.closest<SVGGElement>('[data-unit]')
  const to = el?.dataset.unit
  if (to && to !== link.from) emit('connect', link.from, to, link.port)
  else if (linkLine.value && Math.hypot(linkLine.value.x2 - linkLine.value.x1, linkLine.value.y2 - linkLine.value.y1) > 20) emit('hint', 'dropOnUnit')
  link = null
  linkLine.value = null
  suppressClick = true
}

function onDown(e: PointerEvent, n: BoardNode) {
  if (e.button !== 0) return
  if (props.tool === 'cable') {
    e.preventDefault()
    startLink(e, n)
    return
  }
  const p = toBoard(e)
  drag = { id: n.id, ox: n.x, oy: n.y, sx: p.x, sy: p.y, moved: false, pointer: e.pointerId }
  suppressClick = false
}

function onMove(e: PointerEvent) {
  if (link && linkLine.value && e.pointerId === link.pointer) {
    const p = toBoard(e)
    linkLine.value = { ...linkLine.value, x2: p.x, y2: p.y }
    return
  }
  if (!drag || e.pointerId !== drag.pointer) return
  const p = toBoard(e)
  const dx = p.x - drag.sx
  const dy = p.y - drag.sy
  if (!drag.moved && Math.hypot(dx, dy) < 5) return
  if (!drag.moved) {
    drag.moved = true
    ;(e.currentTarget as Element).setPointerCapture?.(e.pointerId)
  }
  emit('move', drag.id, drag.ox + dx, drag.oy + dy)
}

function onUp(e: PointerEvent) {
  if (link) {
    endLink(e)
    return
  }
  if (drag?.moved) suppressClick = true
  drag = null
}

function onClick(id: string) {
  if (suppressClick) {
    suppressClick = false
    return
  }
  emit('select', id)
}

function onKey(e: KeyboardEvent, n: BoardNode) {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault()
    emit('select', n.id)
    return
  }
  if (e.key === 'Delete' || e.key === 'Backspace') {
    e.preventDefault()
    emit('remove', n.id)
    return
  }
  const step = e.shiftKey ? 50 : 10
  const d: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }
  const m = d[e.key]
  if (m) {
    e.preventDefault()
    emit('move', n.id, n.x + m[0], n.y + m[1])
  }
}

/* ---------- Still pictures for reduced motion ---------- */

const mids = ref<{ id: string, x: number, y: number, a: number }[]>([])
function measureMids() {
  const el = measure.value
  if (!el) return
  const out: { id: string, x: number, y: number, a: number }[] = []
  for (const e of edges.value) {
    if (!props.flow.liveEdges.has(e.id) || !e.path) continue
    el.setAttribute('d', e.path)
    const len = el.getTotalLength()
    const p = el.getPointAtLength(len / 2)
    const q = el.getPointAtLength(Math.min(len, len / 2 + 2))
    out.push({ id: e.id, x: p.x, y: p.y, a: Math.atan2(q.y - p.y, q.x - p.x) * 180 / Math.PI })
  }
  mids.value = out
}

/* ---------- Pulses ---------- */

const NS = 'http://www.w3.org/2000/svg'
let loop: gsap.core.Timeline | null = null
const running = new Set<gsap.core.Timeline>()

/* A pulse carries both shapes, so it can turn into a pre-fader copy on the way */
function makeDot(): SVGGElement {
  const wrap = document.createElementNS(NS, 'g')
  const inner = document.createElementNS(NS, 'g')
  const circle = document.createElementNS(NS, 'circle')
  circle.setAttribute('r', '7')
  circle.setAttribute('class', 'p-round')
  const rect = document.createElementNS(NS, 'rect')
  for (const [k, v] of [['x', '-6'], ['y', '-6'], ['width', '12'], ['height', '12'], ['transform', 'rotate(45)'], ['class', 'p-square']]) rect.setAttribute(k!, v!)
  inner.append(circle, rect)
  inner.setAttribute('class', 'pulse pulse--dry')
  wrap.appendChild(inner)
  return wrap
}

function flash(id: string) {
  const led = ledEls.get(id)
  if (!led) return
  gsap.fromTo(led, { attr: { r: 6.5 }, opacity: 1 }, { attr: { r: 4 }, opacity: 0.9, duration: 0.45, ease: 'power2.out', overwrite: true })
}

function runRoute(legs: Leg[]) {
  const layer = pulseLayer.value
  const ruler = measure.value
  if (!layer || !ruler || !legs.length) return
  const dot = makeDot()
  const inner = dot.firstElementChild as SVGGElement
  layer.appendChild(dot)
  const tl = gsap.timeline({
    onComplete: () => {
      dot.remove()
      running.delete(tl)
    },
  })
  running.add(tl)
  gsap.set(dot, { opacity: 0 })
  tl.to(dot, { opacity: 1, duration: 0.15 })
  let kind = 'dry'
  let clip = false
  for (const leg of legs) {
    if (leg.kind && leg.kind !== kind) {
      kind = leg.kind
      tl.set(inner, { attr: { class: `pulse pulse--${kind}${clip ? ' pulse--clip' : ''}` } })
    }
    if (leg.wet) {
      tl.set(inner, { attr: { filter: 'url(#wet)' } })
      tl.to(inner, { scale: 1.9, opacity: 0.75, duration: 0.3, transformOrigin: '50% 50%' })
    }
    if (leg.gain === 'lav') tl.to(inner, { scale: 0.55, opacity: 0.45, duration: 0.15, transformOrigin: '50% 50%' })
    if (leg.gain === 'klip') {
      clip = true
      tl.set(inner, { attr: { class: `pulse pulse--${kind} pulse--clip` } })
      tl.to(inner, { scale: 1.5, duration: 0.15, transformOrigin: '50% 50%' })
    }
    if (leg.scale !== undefined && kind !== 'pre') tl.to(dot, { scale: leg.scale, duration: 0.2 })
    ruler.setAttribute('d', leg.d)
    const dur = Math.max(0.05, ruler.getTotalLength() / SPEED)
    tl.to(dot, { duration: dur, ease: 'none', motionPath: { path: leg.d } }, leg.wet ? '<' : undefined)
    if (leg.flash) tl.call(flash, [leg.flash])
  }
  tl.to(dot, { opacity: 0, duration: 0.3 })
}

function wave() {
  for (const r of props.flow.routes) runRoute(r)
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

/* ---------- Views, patch cord, fader ---------- */

function applyView(animate: boolean) {
  const dur = animate && !props.reduced ? 0.55 : 0
  for (const n of props.board.nodes) {
    const g = unitEls.get(n.id)
    if (!g) continue
    const on = inView(n.groups)
    gsap.to(g.querySelectorAll('[data-dim]'), { opacity: on ? 1 : 0.28, duration: dur, ease: 'power2.out' })
    gsap.to(g.querySelectorAll('[data-text]'), { opacity: on ? 1 : 0.75, duration: dur, ease: 'power2.out' })
  }
  cableLayer.value?.querySelectorAll<SVGGElement>('[data-groups]').forEach((el) => {
    const groups = (el.dataset.groups ?? '').split(' ').filter(Boolean)
    gsap.to(el, { opacity: inView(groups) ? 1 : 0.14, duration: dur, ease: 'power2.out' })
  })
}

function showPatch(on: boolean, animate: boolean) {
  const g = patchGroup.value
  const cord = g?.querySelector<SVGPathElement>('.patch-core')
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
      .fromTo(plugs[0] ?? [], { scale: 0, transformOrigin: '50% 50%' }, { scale: 1, duration: 0.25, ease: 'power2.out' })
      .fromTo(cord, { drawSVG: '0% 0%' }, { drawSVG: '0% 100%', duration: 0.7, ease: 'power2.inOut' })
      .fromTo(plugs[1] ?? [], { scale: 0, transformOrigin: '50% 50%' }, { scale: 1, duration: 0.25, ease: 'power2.out' }, '-=0.1')
  }
  else {
    gsap.timeline()
      .to(cord, { drawSVG: '100% 100%', duration: 0.45, ease: 'power2.in' })
      .to(g, { autoAlpha: 0, duration: 0.2 })
  }
}

function faderX(n: BoardNode): number {
  const v = n.id === 'fader' ? props.rig.fader : (n.level ?? 75)
  return (v / 100) * 42
}

function moveFader(animate: boolean) {
  const n = byId.value.get('fader')
  if (!faderCap.value || !n) return
  gsap.to(faderCap.value, { x: faderX(n), duration: animate && !props.reduced ? 0.35 : 0, ease: 'power2.out' })
}

function intro() {
  if (!cableLayer.value) return
  const cables = cableLayer.value.querySelectorAll('.seg-core, .seg-trace')
  gsap.timeline()
    .from([...unitEls.values()], { opacity: 0, y: 8, duration: 0.4, stagger: 0.012, ease: 'power2.out', clearProps: 'opacity,transform' })
    .from(cables, { drawSVG: '0% 0%', duration: 0.45, stagger: 0.012, ease: 'power1.inOut', clearProps: 'all' }, 0.15)
}

/* A new unit pops in and its cables are drawn */
function greet(ids: string[]) {
  if (props.reduced) return
  for (const id of ids) {
    const g = unitEls.get(id)
    if (g) gsap.from(g, { opacity: 0, scale: 0.9, transformOrigin: '50% 50%', duration: 0.3, ease: 'power2.out', clearProps: 'opacity,transform' })
  }
  const cords = cableLayer.value?.querySelectorAll<SVGPathElement>(ids.map(id => `[data-ends~="${CSS.escape(id)}"] .seg-core`).join(','))
  if (cords?.length) gsap.from(cords, { drawSVG: '0% 0%', duration: 0.6, ease: 'power2.inOut', clearProps: 'all' })
}

/* ---------- For the toolbar: where a drop lands, and on which cable ---------- */

function pointAt(clientX: number, clientY: number): { x: number, y: number } | null {
  const el = svg.value
  const m = el?.getScreenCTM()
  if (!el || !m) return null
  const r = el.getBoundingClientRect()
  if (clientX < r.left || clientX > r.right || clientY < r.top || clientY > r.bottom) return null
  const p = new DOMPoint(clientX, clientY).matrixTransform(m.inverse())
  return { x: p.x, y: p.y }
}

/* The cable within a few units of a point, if any. Paths are sampled, so it works for curves too */
function edgeAt(x: number, y: number): string | null {
  const el = measure.value
  if (!el) return null
  let best: { id: string, d: number } | null = null
  for (const e of edges.value) {
    if (!e.path) continue
    el.setAttribute('d', e.path)
    const len = el.getTotalLength()
    for (let s = 0; s <= len; s += 6) {
      const p = el.getPointAtLength(s)
      const d = Math.hypot(p.x - x, p.y - y)
      if (d < 18 && (!best || d < best.d)) best = { id: e.id, d }
    }
  }
  return best?.id ?? null
}

defineExpose({ pointAt, edgeAt })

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

/* Any change to the ways the signal runs starts the waves over, so no pulse runs a dead route */
const routeKey = computed(() => JSON.stringify(props.flow.routes))
let restart: ReturnType<typeof setTimeout> | null = null
watch(routeKey, () => {
  if (restart) clearTimeout(restart)
  restart = setTimeout(() => {
    measureMids()
    if (props.playing) startPulses()
  }, 150)
})

watch(() => props.board.nodes.map(n => n.id), (now, before) => {
  const fresh = now.filter(id => !before.includes(id))
  nextTick(() => {
    applyView(false)
    showPatch(props.rig.cable, false)
    moveFader(false)
    if (fresh.length) greet(fresh)
  })
})
watch(() => props.board.edges.length, () => nextTick(() => applyView(false)))

watch(() => props.selected, (id) => {
  if (!id || props.reduced) return
  const ring = unitEls.get(id)?.querySelector('.u-ring')
  if (ring) gsap.fromTo(ring, { opacity: 1, scale: 1.08, transformOrigin: '50% 50%' }, { scale: 1, duration: 0.3, ease: 'power2.out' })
})
</script>

<template>
  <svg
    ref="svg"
    :class="['board', { 'is-cable': tool === 'cable' }]"
    :viewBox="`0 0 ${VIEW.w} ${height}`"
    role="group"
    :aria-label="t('board.aria')"
    @pointermove="onMove"
    @pointerup="onUp"
    @pointercancel="onUp"
  >
    <defs>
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
    </defs>

    <!-- The canvas and its dots are drawn by the frame around the board, so they run on under the toolbar -->
    <rect :width="VIEW.w" :height="height" fill="transparent" />
    <path ref="measure" d="M0,0" fill="none" stroke="none" />

    <!-- Bands from the preset -->
    <g aria-hidden="true">
      <text v-for="b in decor.bands" :key="b.label" class="band" :x="44" :y="b.y + 14">{{ text.band(b.label).toUpperCase() }}</text>
      <rect v-for="(s, i) in decor.strips" :key="i" :x="s.x" :y="s.y" :width="s.w" :height="s.h" class="strip" />
      <text v-if="!board.nodes.length" class="empty" :x="VIEW.w / 2" :y="height / 2">{{ t('board.empty') }}</text>
    </g>

    <!-- Cables and traces -->
    <g ref="cableLayer" aria-hidden="true">
      <g
        v-for="e in edges"
        :key="e.id"
        :data-groups="e.groups.join(' ')"
        :data-ends="`${e.from} ${e.to}`"
        :class="['seg', `seg--${e.kind}`, { 'is-dead': !flow.liveEdges.has(e.id) }]"
      >
        <path v-if="e.kind === 'cable'" :d="e.path" class="seg-jacket" />
        <path :d="e.path" :class="e.kind === 'cable' ? 'seg-core' : 'seg-trace'" />
        <g v-if="e.tag && e.hand" class="tag">
          <rect :x="e.tag.x - 30" :y="e.tag.y - 11" width="60" height="20" />
          <text :x="e.tag.x" :y="e.tag.y + 5">{{ t(`board.tag.${e.tag.text}`) }}</text>
        </g>
        <g v-if="e.tap && e.hand" class="tap">
          <circle :cx="e.tap.x" :cy="e.tap.y" r="7" />
          <text :x="e.tap.x" :y="e.tap.y - 14">{{ e.tap.label }}</text>
        </g>
      </g>
    </g>

    <!-- Units. The outer group places the unit, the inner one is animated -->
    <g v-for="n in board.nodes" :key="n.id" :transform="`translate(${n.x} ${n.y})`">
    <g
      :ref="el => setUnit(n.id, el)"
      :class="['unit', `unit--${n.look}`, {
        'is-live': flow.live.has(n.id),
        'is-selected': selected === n.id,
        'is-warn': flow.warnings.has(n.id),
        'is-off': !n.on,
      }]"
      role="button"
      tabindex="0"
      :data-unit="n.id"
      :aria-label="ariaLabel(n)"
      :aria-pressed="selected === n.id"
      @pointerdown="onDown($event, n)"
      @click="onClick(n.id)"
      @keydown="onKey($event, n)"
    >
      <rect class="u-ring" x="-5" y="-5" :width="n.w + 10" :height="n.h + 10" />
      <g data-dim>
        <rect class="u-body" :width="n.w" :height="n.h" />
        <template v-if="n.look === 'rack'">
          <circle v-for="(s, i) in screws(n)" :key="i" class="screw" :cx="s[0]" :cy="s[1]" r="2.6" />
        </template>
        <circle :ref="el => setLed(n.id, el)" class="led" :cx="n.w - 14" cy="17" r="4" />
      </g>
      <g data-text>
        <text class="u-name" x="12" y="26">{{ n.short }}</text>
        <text class="u-level" x="12" :y="n.h - 21">{{ levelLine(n) }}</text>
        <text class="u-status" x="12" :y="n.h - 7">{{ statusText(n) }}</text>
        <component :is="iconFor(n.type)" class="u-icon" :x="iconAt(n).x" :y="iconAt(n).y" :size="16" :stroke-width="1.75" aria-hidden="true" />
      </g>

      <!-- Fader slot and cap -->
      <g v-if="n.role === 'fader' && n.w >= 115" aria-hidden="true" data-dim>
        <line class="fader-slot" x1="66" x2="108" y1="34" y2="34" />
        <rect v-if="n.id === 'fader'" :ref="setCap" class="fader-cap" x="61" y="27" width="10" height="14" />
        <rect v-else class="fader-cap" :x="61 + faderX(n)" y="27" width="10" height="14" />
      </g>

      <!-- Ports on units the person has placed -->
      <g v-if="showPorts(n)" aria-hidden="true" data-dim>
        <circle v-for="p in insOf(n)" :key="`i-${p.id}`" class="port port--in" :cx="p.x" :cy="p.y" r="5" />
        <circle v-for="p in outsOf(n)" :key="`o-${p.id}`" class="port port--out" :cx="p.x" :cy="p.y" r="5" />
      </g>

      <!-- Patchbay face: jacks, labels and the normal -->
      <g v-if="n.role === 'patchbay'" aria-hidden="true" class="bay">
        <path :d="BAY.inToTop" class="bay-trace" :class="{ 'is-dead': !flow.live.has(n.id) }" />
        <path :d="BAY.normal" class="bay-trace" :class="{ 'is-dead': flow.normalBroken || !flow.live.has(n.id) }" />
        <path :d="BAY.out1" class="bay-trace" :class="{ 'is-dead': flow.normalBroken || !flow.live.has(n.id) }" />
        <path :d="BAY.out2" class="bay-trace" :class="{ 'is-dead': !rig.cable || !flow.live.has(n.id) }" />
        <text class="jack-label" :x="BAY.jacks.top[0]!.x" :y="BAY.jacks.top[0]!.y - 17">STGBX 1</text>
        <text class="jack-label" :x="BAY.jacks.top[1]!.x" :y="BAY.jacks.top[1]!.y - 17">STGBX 2</text>
        <text class="jack-label" :x="BAY.jacks.btm[0]!.x" :y="BAY.jacks.btm[0]!.y + 27">PRE 1</text>
        <text class="jack-label" :x="BAY.jacks.btm[1]!.x" :y="BAY.jacks.btm[1]!.y + 27">PRE 2</text>
        <g v-for="(j, i) in [...BAY.jacks.top, ...BAY.jacks.btm]" :key="i">
          <circle class="jack" :cx="j.x" :cy="j.y" r="9" />
          <circle class="jack-hole" :cx="j.x" :cy="j.y" r="3.5" />
        </g>
        <text class="bay-mode" x="232" y="196" text-anchor="end">{{ rig.normal === 'half' ? t('board.bay.half') : t('board.bay.full') }}</text>
        <g v-if="flow.normalBroken" class="broken">
          <line x1="65" y1="94" x2="85" y2="106" />
          <line x1="85" y1="94" x2="65" y2="106" />
          <text x="36" y="103">{{ t('board.bay.broken') }}</text>
        </g>
        <g :ref="setPatch" class="patch">
          <path class="seg-jacket" :d="BAY.cord" />
          <path class="patch-core" :d="BAY.cord" />
          <circle class="plug" :cx="BAY.jacks.top[0]!.x" :cy="BAY.jacks.top[0]!.y" r="7" />
          <circle class="plug" :cx="BAY.jacks.btm[1]!.x" :cy="BAY.jacks.btm[1]!.y" r="7" />
        </g>
      </g>
    </g>
    </g>

    <!-- Still pictures of the flow, for reduced motion -->
    <g v-if="reduced && playing" aria-hidden="true">
      <path
        v-for="m in mids"
        :key="m.id"
        d="M-7,-6 L7,0 L-7,6 z"
        class="still-arrow"
        :transform="`translate(${m.x} ${m.y}) rotate(${m.a})`"
      />
    </g>

    <g ref="pulseLayer" aria-hidden="true" filter="url(#glow)" />

    <!-- The cable being laid with the cable tool -->
    <g v-if="linkLine" class="link" aria-hidden="true">
      <line :x1="linkLine.x1" :y1="linkLine.y1" :x2="linkLine.x2" :y2="linkLine.y2" />
      <circle :cx="linkLine.x2" :cy="linkLine.y2" r="5" />
    </g>
  </svg>
</template>

<style scoped>
.board {
  display: block;
  /* The page sets these two on a phone, where the board zooms; elsewhere it fills the frame */
  width: var(--board-w, 100%);
  height: auto;
  min-width: var(--board-min, 1100px);
  font-family: 'Staatliches', sans-serif;
  /* A finger on the board scrolls it, but the browser does not zoom the page; the frame zooms the board instead */
  touch-action: pan-x pan-y;
  user-select: none;
  -webkit-user-select: none;
}

.band {
  font-size: 16px;
  letter-spacing: 0.06em;
  fill: var(--sv-ink-3);
}

.strip {
  fill: #141412;
  stroke: var(--sv-line);
}

.empty {
  font-size: 22px;
  letter-spacing: 0.04em;
  text-anchor: middle;
  fill: var(--sv-ink-3);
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

.seg-trace,
.bay-trace {
  fill: none;
  stroke: #4a4a42;
  stroke-width: 2;
}

.seg:not(.is-dead) .seg-core {
  stroke: #8a8679;
}

.seg:not(.is-dead) .seg-trace,
.bay-trace:not(.is-dead) {
  stroke: var(--sv-signal);
  stroke-opacity: 0.55;
}

/* Silent lines are dashed, so the state never rests on colour */
.seg.is-dead .seg-core,
.seg.is-dead .seg-trace,
.bay-trace.is-dead {
  stroke-dasharray: 3 7;
}

.tag rect {
  fill: var(--sv-bg);
  stroke: var(--sv-line-2);
}

.tag text {
  font-size: 14px;
  letter-spacing: 0.04em;
  text-anchor: middle;
  fill: var(--sv-ink-2);
}

.tap circle {
  fill: var(--sv-bg);
  stroke: var(--sv-signal);
  stroke-width: 2.5;
}

.tap text {
  font-size: 14px;
  letter-spacing: 0.04em;
  text-anchor: middle;
  fill: var(--sv-ink-2);
}

/* Units */
.unit {
  cursor: grab;
  outline: none;
}

/* A finger moves a unit once it is chosen, or lays a cable with the cable tool. On other units it scrolls */
.unit.is-selected,
.board.is-cable .unit {
  touch-action: none;
}

.unit:active {
  cursor: grabbing;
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

/* A level that does not fit gets a dashed warning frame and the word NIVEAU */
.unit.is-warn .u-body {
  stroke: var(--sv-warn);
  stroke-width: 2;
  stroke-dasharray: 6 4;
}

.unit.is-warn .u-status {
  fill: var(--sv-warn);
}

.unit.is-off .u-body {
  fill: #0e0e0c;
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

.u-icon {
  color: var(--sv-ink-3);
  pointer-events: none;
}

.unit.is-live .u-icon {
  color: var(--sv-ink-2);
}

.board.is-cable .unit {
  cursor: crosshair;
}

.board.is-cable .port--out {
  fill: var(--sv-patch);
  stroke: var(--sv-patch);
}

.link {
  pointer-events: none;
}

.link line {
  stroke: var(--sv-patch);
  stroke-width: 3;
  stroke-dasharray: 6 5;
  stroke-linecap: round;
}

.link circle {
  fill: var(--sv-patch);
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
  font-size: 15px;
  letter-spacing: 0.03em;
  fill: var(--sv-ink-2);
}

.u-status {
  font-size: 14px;
  letter-spacing: 0.04em;
  fill: var(--sv-ink-3);
}

.unit.is-live .u-status {
  fill: var(--sv-ink);
}

.port {
  stroke: var(--sv-ink-2);
  stroke-width: 2;
}

.port--in {
  fill: var(--sv-board);
}

.port--out {
  fill: var(--sv-ink-2);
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
  font-size: 14px;
  letter-spacing: 0.04em;
  text-anchor: middle;
  fill: var(--sv-ink-2);
}

.bay-mode {
  font-size: 13px;
  letter-spacing: 0.04em;
  fill: var(--sv-ink-2);
}

.broken line {
  stroke: var(--sv-warn);
  stroke-width: 3;
}

.broken text {
  font-size: 14px;
  letter-spacing: 0.04em;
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

/* Pulses are made in script, so they need :deep. Each carries a round and a square shape */
:deep(.pulse .p-square) {
  display: none;
}

:deep(.pulse--pre .p-round) {
  display: none;
}

:deep(.pulse--pre .p-square) {
  display: inline;
  fill: var(--sv-ink);
}

:deep(.pulse .p-round) {
  fill: var(--sv-signal);
}

:deep(.pulse--post .p-round) {
  fill: var(--sv-bg);
  stroke: var(--sv-signal);
  stroke-width: 2.5;
}

:deep(.pulse--patch .p-round) {
  fill: var(--sv-patch);
}

:deep(.pulse--clip .p-round),
:deep(.pulse--clip .p-square) {
  stroke: var(--sv-warn);
  stroke-width: 3;
}
</style>

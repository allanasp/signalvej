<script setup lang="ts">
import { gsap } from 'gsap'

const reduced = useReducedMotion()

const balanced = ref(true)
const noise = ref(60)
const clock = ref(0)
const { t } = useI18n()

const W = 520
const ROW = 46
const STEPS = 120

/* A burst of interference that drifts along the cable */
function burst(x: number): number {
  const c = ((clock.value * 120) % (W + 200)) - 100
  const d = (x - c) / 18
  return Math.exp(-d * d) * Math.sin(x / 2.2) * (noise.value / 100) * 18
}
function sig(x: number): number {
  return Math.sin((x / W) * Math.PI * 4 - clock.value * 2) * 12
}

function path(fn: (x: number) => number, y0: number): string {
  let d = ''
  for (let i = 0; i <= STEPS; i++) {
    const x = (i / STEPS) * W
    d += `${i ? 'L' : 'M'}${x.toFixed(1)},${(y0 - fn(x)).toFixed(1)}`
  }
  return d
}

const hot = computed(() => path(x => sig(x) + burst(x), ROW))
const cold = computed(() => path(x => (balanced.value ? -sig(x) : 0) + burst(x), ROW * 2.2))
/* The receiver takes hot minus cold. Unbalanced, it is hot against ground, so the noise stays */
const out = computed(() => path(x => (balanced.value ? (sig(x) * 2) / 2 : sig(x) + burst(x)), ROW * 3.6))

function tick(_time: number, delta: number) {
  clock.value += delta / 1000
}

onMounted(() => {
  if (!reduced.value) gsap.ticker.add(tick)
  else clock.value = 1.1
})
onBeforeUnmount(() => gsap.ticker.remove(tick))
watch(reduced, (r) => {
  if (r) gsap.ticker.remove(tick)
  else gsap.ticker.add(tick)
})
</script>

<template>
  <div class="theory-grid">
    <div class="theory-prose">
      <i18n-t keypath="theory.balanced.p1" tag="p">
        <template #term><strong>{{ t('theory.balanced.p1Term') }}</strong></template>
      </i18n-t>
      <p>{{ t('theory.balanced.p2') }}</p>
      <i18n-t keypath="theory.balanced.p3" tag="p">
        <template #term><strong>{{ t('theory.balanced.p3Term') }}</strong></template>
      </i18n-t>
      <i18n-t keypath="theory.balanced.p4" tag="p">
        <template #term><strong>{{ t('theory.balanced.p4Term') }}</strong></template>
      </i18n-t>
      <p>{{ t('theory.balanced.p5') }}</p>
    </div>
    <figure class="figure">
      <figcaption class="caption">{{ t('theory.balanced.caption') }}</figcaption>
      <div class="controls">
        <GTToggle v-model="balanced" :label="t('theory.balanced.toggle')" />
        <GTSlider v-model="noise" :min="0" :max="100" :step="5" :label="t('theory.balanced.noiseLabel')" show-value />
      </div>
      <svg :viewBox="`0 0 ${W} ${ROW * 4.3}`" role="img" :aria-label="balanced ? t('theory.balanced.ariaBalanced') : t('theory.balanced.ariaUnbalanced')">
        <text x="0" :y="ROW - 26" class="lbl">{{ t('theory.balanced.hot') }}</text>
        <path :d="hot" class="wave" />
        <text x="0" :y="ROW * 2.2 - 26" class="lbl">{{ balanced ? t('theory.balanced.coldInverted') : t('theory.balanced.noCold') }}</text>
        <path :d="cold" class="wave wave--cold" />
        <line x1="0" :x2="W" :y1="ROW * 2.95" :y2="ROW * 2.95" class="divider" />
        <text x="0" :y="ROW * 3.6 - 26" class="lbl">{{ t('theory.balanced.out') }}</text>
        <path :d="out" class="wave wave--out" />
      </svg>
      <p aria-live="polite" class="result">
        {{ balanced ? t('theory.balanced.resultBalanced') : t('theory.balanced.resultUnbalanced') }}
      </p>
    </figure>
  </div>
</template>

<style scoped>
.controls {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
}

svg {
  width: 100%;
  height: auto;
  overflow: visible;
}

.lbl {
  font-family: 'Staatliches', sans-serif;
  font-size: 13px;
  letter-spacing: 0.04em;
  fill: var(--sv-ink-2);
}

.wave {
  fill: none;
  stroke: var(--sv-ink);
  stroke-width: 2;
}

.wave--cold {
  stroke-dasharray: 5 3;
}

.wave--out {
  stroke: var(--sv-signal);
  stroke-width: 3;
}

.divider {
  stroke: var(--sv-line-2);
}

.result {
  margin: 0;
  line-height: 1.5;
}
</style>

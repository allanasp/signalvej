<script setup lang="ts">
import { gsap } from 'gsap'

const reduced = useReducedMotion()

const balanced = ref(true)
const noise = ref(60)
const t = ref(0)

const W = 520
const ROW = 46
const STEPS = 120

/* A burst of interference that drifts along the cable */
function burst(x: number): number {
  const c = ((t.value * 120) % (W + 200)) - 100
  const d = (x - c) / 18
  return Math.exp(-d * d) * Math.sin(x / 2.2) * (noise.value / 100) * 18
}
function sig(x: number): number {
  return Math.sin((x / W) * Math.PI * 4 - t.value * 2) * 12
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
  t.value += delta / 1000
}

onMounted(() => {
  if (!reduced.value) gsap.ticker.add(tick)
  else t.value = 1.1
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
      <p>En <strong>balanceret</strong> forbindelse har tre ledere: hot, cold og skærm. På XLR er ben 1 skærm, ben 2 hot og ben 3 cold. TRS-jack kan også være balanceret.</p>
      <p>Signalet sendes på hot og vendt om på cold. Støj, der rammer kablet undervejs, lander ens på begge ledere. Modtageren trækker cold fra hot: signalet bliver tilbage, og støjen går ud. Det kaldes common-mode rejection.</p>
      <p>En <strong>ubalanceret</strong> forbindelse (TS-jack, phono) har ingen cold-leder. Støjen bliver i signalet, så den er mere sårbar på lange kabler.</p>
      <p><strong>Brum fra jordsløjfer:</strong> når to apparater med hver sin strømforsyning forbindes, kan stellet danne en sløjfe, der giver brum ved 50 Hz. En DI-boks med ground lift kan bryde stelforbindelsen. En DI-boks gør også et ubalanceret, højohmigt instrumentsignal balanceret og lavohmigt.</p>
      <p>48 V fantomføde sendes på ben 2 og 3 i forhold til ben 1, så kondensatormikrofonen får strøm gennem det samme kabel.</p>
    </div>
    <figure class="figure">
      <figcaption class="caption">Øvelse: send støj gennem kablet</figcaption>
      <div class="controls">
        <GTToggle v-model="balanced" label="Balanceret forbindelse" />
        <GTSlider v-model="noise" :min="0" :max="100" :step="5" label="Støj på kablet" show-value />
      </div>
      <svg :viewBox="`0 0 ${W} ${ROW * 4.3}`" role="img" :aria-label="balanced ? 'Balanceret: støjen ligger ens på hot og cold og forsvinder i modtageren' : 'Ubalanceret: støjen bliver i signalet ud af modtageren'">
        <text x="0" :y="ROW - 26" class="lbl">HOT (BEN 2)</text>
        <path :d="hot" class="wave" />
        <text x="0" :y="ROW * 2.2 - 26" class="lbl">{{ balanced ? 'COLD (BEN 3), VENDT' : 'INGEN COLD, KUN STEL' }}</text>
        <path :d="cold" class="wave wave--cold" />
        <line x1="0" :x2="W" :y1="ROW * 2.95" :y2="ROW * 2.95" class="divider" />
        <text x="0" :y="ROW * 3.6 - 26" class="lbl">UD AF MODTAGEREN</text>
        <path :d="out" class="wave wave--out" />
      </svg>
      <p aria-live="polite" class="result">
        {{ balanced
          ? 'Støjen er ens på hot og cold, så den går ud i modtageren. Kun signalet er tilbage.'
          : 'Uden cold-leder kan modtageren ikke skille støjen fra. Den bliver i signalet.' }}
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
  letter-spacing: 0.1em;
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

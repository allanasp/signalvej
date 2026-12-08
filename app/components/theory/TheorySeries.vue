<script setup lang="ts">
import { gsap } from 'gsap'

const reduced = useReducedMotion()

type Mode = 'insert' | 'aux' | 'direct'
const MODES = [
  { value: 'insert', label: 'Insert (serie)', hint: 'Ud og ind samme sted. Hele signalet går igennem.' },
  { value: 'aux', label: 'Aux send og return (parallel)', hint: 'En kopi til en effekt, der blandes ind igen.' },
  { value: 'direct', label: 'Direct out (parallel)', hint: 'En kopi af én kanal ud til en optager.' },
]
const mode = ref<string>('insert')
const off = ref(false)

const box = computed(() => ({ insert: 'KOMPRESSOR', aux: 'RUMKLANG', direct: 'OPTAGER' })[mode.value as Mode])

/* Which lines carry signal with the current choice */
const live = computed(() => {
  const m = mode.value as Mode
  return {
    in: true,
    through: m !== 'insert',
    send: true,
    back: m !== 'direct' && !off.value,
    out: m === 'insert' ? !off.value : true,
  }
})

const result = computed(() => {
  const m = mode.value as Mode
  if (m === 'insert') return off.value
    ? 'Insertet er en seriekobling. Når kompressoren er slukket, kommer der intet tilbage, og resten af kanalen er tavs.'
    : 'Hele signalet går ud gennem kompressoren og tilbage i kanalen.'
  if (m === 'aux') return off.value
    ? 'Det tørre signal fortsætter. Kun efterklangen forsvinder, fordi den kom fra en kopi.'
    : 'Det tørre signal går lige igennem. En kopi går til rumklangen, og efterklangen lægges oveni i bussen.'
  return off.value
    ? 'Pulten mærker intet. Direct out tager kun en kopi, så mixet er uændret.'
    : 'En kopi af kanalen går ud til optageren, uden at afbryde signalet i pulten.'
})

const svg = ref<SVGSVGElement | null>(null)
let tween: gsap.core.Tween | null = null

function march() {
  tween?.kill()
  if (reduced.value || !svg.value) return
  tween = gsap.fromTo(svg.value.querySelectorAll('.ln.on'), { strokeDashoffset: 24 }, { strokeDashoffset: 0, duration: 0.6, ease: 'none', repeat: -1 })
}

onMounted(march)
watch([mode, off, reduced], () => nextTick(march))
onBeforeUnmount(() => tween?.kill())
</script>

<template>
  <div class="theory-grid">
    <div class="theory-prose">
      <p><strong>Serie</strong>: hele signalet løber gennem ét led efter det andet. Ændrer eller muter du et tidligt led, påvirker det alt bagefter. Gain, HPF, EQ og insertet sidder i serie.</p>
      <p><strong>Parallel</strong>: signalet deles i kopier, der løber hver sin vej og måske blandes sammen igen. Aux sends, direct out og parallel kompression er parallelle veje.</p>
      <p>En <strong>bus</strong> er stedet, hvor parallelle veje lægges sammen. På stereobussen mødes kanalens tørre signal og efterklangen fra returen.</p>
      <p>En <strong>subgruppe</strong> er en bus, der samler fx alle trommer. En <strong>DCA</strong> flytter ikke lyd, den styrer kun faderne på en gruppe kanaler.</p>
    </div>
    <figure class="figure">
      <figcaption class="caption">Øvelse: tre måder at tage signalet ud</figcaption>
      <GTRadioGroup v-model="mode" name="series-mode" label="Forbindelse" :options="MODES" />
      <GTToggle v-model="off" :label="mode === 'direct' ? 'Træk kablet ud af optageren' : 'Sluk effekten'" />
      <svg ref="svg" viewBox="0 0 520 210" role="img" :aria-label="result">
        <text x="20" y="40" class="lbl">KANAL IND</text>
        <text x="500" y="40" class="lbl" text-anchor="end">{{ mode === 'aux' ? 'BUS' : 'VIDERE I KANALEN' }}</text>
        <path d="M20,60 H200" :class="['ln', { on: live.in }]" />
        <path d="M200,60 H320" :class="['ln', { on: live.through, gone: !live.through }]" />
        <path d="M320,60 H500" :class="['ln', { on: live.out }]" />
        <path d="M200,60 V165 H210" :class="['ln', { on: live.send }]" />
        <path v-if="mode !== 'direct'" :d="mode === 'insert' ? 'M310,165 H320 V60' : 'M310,165 H420 V60'" :class="['ln', { on: live.back }]" />
        <circle v-if="mode === 'aux'" cx="420" cy="60" r="6" class="sum" />
        <rect x="210" y="140" width="100" height="50" :class="['bx', { dead: off }]" />
        <text x="260" y="170" class="lbl" text-anchor="middle">{{ box }}</text>
        <text v-if="off" x="260" y="205" class="lbl lbl--off" text-anchor="middle">{{ mode === 'direct' ? 'FRAKOBLET' : 'SLUKKET' }}</text>
        <text x="200" y="48" class="tap" text-anchor="middle">{{ mode === 'insert' ? 'BRUDT' : 'KOPI' }}</text>
      </svg>
      <p class="result" aria-live="polite">{{ result }}</p>
    </figure>
  </div>
</template>

<style scoped>
svg {
  width: 100%;
  height: auto;
}

.ln {
  fill: none;
  stroke: var(--sv-line-2);
  stroke-width: 3;
  stroke-dasharray: 3 6;
}

.ln.on {
  stroke: var(--sv-signal);
  stroke-dasharray: 16 8;
}

.ln.gone {
  stroke-opacity: 0.3;
}

.bx {
  fill: #1b1b18;
  stroke: var(--sv-ink-3);
}

.bx.dead {
  stroke-dasharray: 4 4;
}

.sum {
  fill: var(--sv-bg);
  stroke: var(--sv-signal);
  stroke-width: 2.5;
}

.lbl {
  font-family: 'Staatliches', sans-serif;
  font-size: 14px;
  letter-spacing: 0.08em;
  fill: var(--sv-ink-2);
}

.lbl--off {
  fill: var(--sv-warn);
}

.tap {
  font-family: 'Staatliches', sans-serif;
  font-size: 12px;
  letter-spacing: 0.1em;
  fill: var(--sv-ink);
}

.result {
  margin: 0;
  line-height: 1.5;
}
</style>

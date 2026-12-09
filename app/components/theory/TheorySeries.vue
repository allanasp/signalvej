<script setup lang="ts">
import { gsap } from 'gsap'

const reduced = useReducedMotion()

type Mode = 'insert' | 'aux' | 'direct'
const { t } = useI18n()

const MODE_IDS: Mode[] = ['insert', 'aux', 'direct']
const MODES = computed(() => MODE_IDS.map(value => ({
  value,
  label: t(`theory.series.modes.${value}.label`),
  hint: t(`theory.series.modes.${value}.hint`),
})))
const mode = ref<string>('insert')
const off = ref(false)

const box = computed(() => t(`theory.series.box.${mode.value}`))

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
  return t(`theory.series.result.${m}${off.value ? 'Off' : 'On'}`)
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
      <i18n-t keypath="theory.series.p1" tag="p">
        <template #term><strong>{{ t('theory.series.p1Term') }}</strong></template>
      </i18n-t>
      <i18n-t keypath="theory.series.p2" tag="p">
        <template #term><strong>{{ t('theory.series.p2Term') }}</strong></template>
      </i18n-t>
      <i18n-t keypath="theory.series.p3" tag="p">
        <template #term><strong>{{ t('theory.series.p3Term') }}</strong></template>
      </i18n-t>
      <i18n-t keypath="theory.series.p4" tag="p">
        <template #subgroup><strong>{{ t('theory.series.subgroupTerm') }}</strong></template>
        <template #dca><strong>{{ t('theory.series.dcaTerm') }}</strong></template>
      </i18n-t>
    </div>
    <figure class="figure">
      <figcaption class="caption">{{ t('theory.series.caption') }}</figcaption>
      <GTRadioGroup v-model="mode" name="series-mode" :label="t('theory.series.modeLabel')" :options="MODES" />
      <GTToggle v-model="off" :label="mode === 'direct' ? t('theory.series.unplug') : t('theory.series.switchOff')" />
      <svg ref="svg" viewBox="0 0 520 210" role="img" :aria-label="result">
        <text x="20" y="40" class="lbl">{{ t('theory.series.channelIn') }}</text>
        <text x="500" y="40" class="lbl" text-anchor="end">{{ mode === 'aux' ? t('theory.series.bus') : t('theory.series.onward') }}</text>
        <path d="M20,60 H200" :class="['ln', { on: live.in }]" />
        <path d="M200,60 H320" :class="['ln', { on: live.through, gone: !live.through }]" />
        <path d="M320,60 H500" :class="['ln', { on: live.out }]" />
        <path d="M200,60 V165 H210" :class="['ln', { on: live.send }]" />
        <path v-if="mode !== 'direct'" :d="mode === 'insert' ? 'M310,165 H320 V60' : 'M310,165 H420 V60'" :class="['ln', { on: live.back }]" />
        <circle v-if="mode === 'aux'" cx="420" cy="60" r="6" class="sum" />
        <rect x="210" y="140" width="100" height="50" :class="['bx', { dead: off }]" />
        <text x="260" y="170" class="lbl" text-anchor="middle">{{ box }}</text>
        <text v-if="off" x="260" y="205" class="lbl lbl--off" text-anchor="middle">{{ mode === 'direct' ? t('theory.series.disconnected') : t('theory.series.off') }}</text>
        <text x="200" y="48" class="tap" text-anchor="middle">{{ mode === 'insert' ? t('theory.series.broken') : t('theory.series.copy') }}</text>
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
  letter-spacing: 0.04em;
  fill: var(--sv-ink-2);
}

.lbl--off {
  fill: var(--sv-warn);
}

.tap {
  font-family: 'Staatliches', sans-serif;
  font-size: 13px;
  letter-spacing: 0.04em;
  fill: var(--sv-ink);
}

.result {
  margin: 0;
  line-height: 1.5;
}
</style>

<script setup lang="ts">
import { gsap } from 'gsap'

const reduced = useReducedMotion()
const { t } = useI18n()
const digital = ref(true)
const peak = ref(-12)

const chain = computed(() => digital.value
  ? ['mic', 'preamp', 'ad', 'channel', 'da', 'speaker']
  : ['mic', 'preamp', 'channel', 'speaker'])
const isConv = (s: string) => s === 'ad' || s === 'da'

const list = ref<HTMLElement | null>(null)
watch(digital, async () => {
  await nextTick()
  if (reduced.value || !list.value) return
  gsap.from(list.value.querySelectorAll('.conv'), { scale: 0.4, opacity: 0, duration: 0.4, ease: 'back.out(2)', stagger: 0.1 })
})

const clipped = computed(() => peak.value > 0)
const pos = (v: number) => `${((Math.min(v, 0) + 60) / 66) * 100}%`
</script>

<template>
  <div class="theory-grid">
    <div class="theory-prose">
      <i18n-t keypath="theory.digital.p1" tag="p">
        <template #ad><strong>{{ t('theory.digital.adTerm') }}</strong></template>
        <template #da><strong>{{ t('theory.digital.daTerm') }}</strong></template>
      </i18n-t>
      <p>{{ t('theory.digital.p2') }}</p>
      <i18n-t keypath="theory.digital.p3" tag="p">
        <template #term><strong>{{ t('theory.digital.latencyTerm') }}</strong></template>
      </i18n-t>
    </div>
    <figure class="figure">
      <figcaption class="caption">{{ t('theory.digital.caption') }}</figcaption>
      <GTToggle v-model="digital" :label="t('theory.digital.toggle')" />
      <ol ref="list" class="chain" :aria-label="t('theory.digital.chainLabel')">
        <li v-for="s in chain" :key="s" :class="{ conv: isConv(s) }">{{ t(`theory.digital.chain.${s}`) }}</li>
      </ol>
      <GTSlider v-model="peak" :min="-60" :max="6" :step="1" :label="t('theory.digital.sliderLabel')" show-value />
      <div class="meter" aria-hidden="true">
        <span class="fill" :style="{ width: pos(peak) }" />
        <span class="mark" :style="{ left: pos(-18) }"><i>−18</i></span>
        <span class="ceil"><i>0 dBFS</i></span>
      </div>
      <p :class="['result', { clip: clipped }]" aria-live="polite">
        <span class="readout">{{ clipped ? t('theory.digital.clip') : t('theory.digital.peak', { v: peak }) }}</span>
        {{ clipped ? t('theory.digital.clipText') : t('theory.digital.okText') }}
      </p>
    </figure>
  </div>
</template>

<style scoped>
.chain {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-sm);
}

.chain li {
  padding: var(--space-xs) var(--space-sm);
  border: 1px solid var(--sv-line-2);
  font-family: 'Staatliches', sans-serif;
  letter-spacing: 0.06em;
}

.chain li:not(:last-child)::after {
  content: ' →';
  color: var(--sv-ink-3);
}

.chain .conv {
  border: 2px solid var(--sv-signal);
}

.meter {
  position: relative;
  height: 1rem;
  margin-top: var(--space-md);
  background: var(--sv-line);
}

.fill {
  display: block;
  height: 100%;
  background: var(--sv-signal);
  transition: width 0.12s ease-out;
}

.mark,
.ceil {
  position: absolute;
  top: -0.4rem;
  bottom: -0.4rem;
  border-left: 1px dashed var(--sv-ink-3);
}

.ceil {
  left: 90.9%;
  border-left: 2px solid var(--sv-warn);
}

.mark i,
.ceil i {
  position: absolute;
  top: -1.2rem;
  left: 0.25rem;
  font-style: normal;
  font-size: 0.75rem;
  white-space: nowrap;
  color: var(--sv-ink-2);
}

.result {
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
  padding: var(--space-md);
  border: 1px solid var(--sv-signal);
  line-height: 1.5;
}

.result.clip {
  border: 2px solid var(--sv-warn);
}

@media (prefers-reduced-motion: reduce) {
  .fill {
    transition: none;
  }
}
</style>

<script setup lang="ts">
import { gsap } from 'gsap'

const reduced = useReducedMotion()
const bars = ref<HTMLElement | null>(null)

type Src = 'mic' | 'inst' | 'line' | 'speaker'
type Inp = 'mic' | 'hiz' | 'line'

const { t } = useI18n()

/* Widths only show the order of the levels. They are not to scale */
const LEVELS: { id: Src, width: number }[] = [
  { id: 'speaker', width: 100 },
  { id: 'line', width: 70 },
  { id: 'inst', width: 42 },
  { id: 'mic', width: 18 },
]

const SOURCE_IDS: Src[] = ['mic', 'inst', 'line', 'speaker']
const INPUT_IDS: Inp[] = ['mic', 'hiz', 'line']
const SOURCES = computed(() => SOURCE_IDS.map(value => ({ value, label: t(`theory.levels.sources.${value}`) })))
const INPUTS = computed(() => INPUT_IDS.map(value => ({ value, label: t(`theory.levels.inputs.${value}`) })))

const src = ref<string>('mic')
const inp = ref<string>('line')

type Ok = 'ja' | 'nej' | 'fare'

const VERDICTS: Record<Src, Record<Inp, Ok>> = {
  mic: { mic: 'ja', hiz: 'nej', line: 'nej' },
  inst: { mic: 'nej', hiz: 'ja', line: 'nej' },
  line: { mic: 'nej', hiz: 'nej', line: 'ja' },
  speaker: { mic: 'fare', hiz: 'fare', line: 'fare' },
}

const verdict = computed(() => ({
  ok: VERDICTS[src.value as Src][inp.value as Inp],
  text: t(`theory.levels.verdicts.${src.value}.${inp.value}`),
}))

watch(src, () => highlight())
function highlight() {
  if (!bars.value) return
  const rows = bars.value.querySelectorAll<HTMLElement>('li')
  rows.forEach((row) => {
    const on = row.dataset.id === src.value
    gsap.to(row, { opacity: on ? 1 : 0.8, duration: reduced.value ? 0 : 0.3 })
  })
}

onMounted(() => {
  highlight()
  if (reduced.value || !bars.value) return
  gsap.from(bars.value.querySelectorAll('.fill'), { scaleX: 0, transformOrigin: '0 50%', duration: 0.8, stagger: 0.12, ease: 'power3.out' })
})
</script>

<template>
  <div class="theory-grid">
    <div class="theory-prose">
      <p>{{ t('theory.levels.p1') }}</p>
      <p>{{ t('theory.levels.p2') }}</p>
      <ol ref="bars" class="ladder" :aria-label="t('theory.levels.ladderLabel')">
        <li v-for="l in LEVELS" :key="l.id" :data-id="l.id">
          <span class="name">{{ t(`theory.levels.ladder.${l.id}.name`) }}</span>
          <span class="bar" aria-hidden="true"><span class="fill" :style="{ width: `${l.width}%` }" /></span>
          <span class="desc">{{ t(`theory.levels.ladder.${l.id}.text`) }}</span>
        </li>
      </ol>
    </div>
    <figure class="figure">
      <figcaption class="caption">{{ t('theory.levels.caption') }}</figcaption>
      <GTRadioGroup v-model="src" name="lvl-src" :label="t('theory.levels.sourceLabel')" :options="SOURCES" />
      <GTRadioGroup v-model="inp" name="lvl-inp" :label="t('theory.levels.inputLabel')" :options="INPUTS" />
      <p :class="['verdict', `verdict--${verdict.ok}`]" aria-live="polite">
        <span class="readout">{{ t(`theory.levels.mark.${verdict.ok}`) }}</span>
        <span>{{ verdict.text }}</span>
      </p>
    </figure>
  </div>
</template>

<style scoped>
.ladder {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
}

.ladder li {
  display: grid;
  grid-template-columns: 9.5rem 1fr;
  gap: var(--space-xs) var(--space-md);
  align-items: center;
}

.name {
  font-family: 'Staatliches', sans-serif;
  font-size: 1.125rem;
  letter-spacing: 0.04em;
  color: var(--sv-ink);
}

.bar {
  height: 0.75rem;
  background: var(--sv-line);
}

.fill {
  display: block;
  height: 100%;
  background: var(--sv-signal);
}

.desc {
  grid-column: 2;
  font-size: 0.9375rem;
  line-height: 1.5;
}

.verdict {
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-xs);
  padding: var(--space-md);
  border: 1px solid var(--sv-line-2);
  line-height: 1.5;
}

/* Border style changes with the verdict, so it is never colour alone */
.verdict--ja {
  border-color: var(--sv-signal);
}

.verdict--nej {
  border-style: dashed;
}

.verdict--fare {
  border: 2px solid var(--sv-warn);
}
</style>

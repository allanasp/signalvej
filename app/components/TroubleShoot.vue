<script setup lang="ts">
import type { RigState, ViewMode } from '~/types/signalvej'

export interface TryOut {
  rig: Partial<RigState>
  select: string
  view: ViewMode
}

const emit = defineEmits<{ try: [setup: TryOut] }>()

const { t } = useI18n()

/* Texts live in trouble.q.<id> in the locale files. Only the logic and the diagram setup stay here */
interface Question {
  id: string
  options: string[]
  answer: string
  tryOut: TryOut
}

const QUESTIONS: Question[] = [
  {
    id: 'tap',
    options: ['a', 'b'],
    answer: 'b',
    tryOut: { rig: { fader: 100, mute: false }, select: 'aux2', view: 'send' },
  },
  {
    id: 'order',
    options: ['a', 'b'],
    answer: 'b',
    tryOut: { rig: { mute: true }, select: 'aux1', view: 'send' },
  },
  {
    id: 'gain',
    options: ['a', 'b', 'c'],
    answer: 'b',
    tryOut: { rig: { gain: 95, mute: false }, select: 'in', view: 'all' },
  },
]

const options = (q: Question) => q.options.map(value => ({ value, label: t(`trouble.q.${q.id}.options.${value}`) }))

const answers = reactive<Record<string, string | undefined>>({})

function feedback(q: Question): string {
  const a = answers[q.id]
  if (!a) return ''
  const why = t(`trouble.q.${q.id}.why`)
  return a === q.answer ? t('trouble.correct', { why }) : t('trouble.wrong', { why })
}
</script>

<template>
  <div class="grid">
    <article v-for="(q, i) in QUESTIONS" :key="q.id" class="card">
      <h3 class="title">{{ i + 1 }}. {{ t(`trouble.q.${q.id}.title`) }}</h3>
      <p class="text">{{ t(`trouble.q.${q.id}.text`) }}</p>
      <GTRadioGroup
        v-model="answers[q.id]"
        :name="`q-${q.id}`"
        :label="t('trouble.answerLabel', { n: i + 1 })"
        :options="options(q)"
      />
      <p class="feedback" aria-live="polite">
        <strong v-if="answers[q.id]">{{ answers[q.id] === q.answer ? '✓' : '✗' }}</strong>
        {{ feedback(q) }}
      </p>
      <GTButton variant="outlined" size="sm" @click="emit('try', q.tryOut)">
        {{ t('trouble.tryButton') }}
      </GTButton>
    </article>
  </div>
</template>

<style scoped>
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(17rem, 1fr));
  gap: var(--space-md);
}

.card {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-sm);
  padding: var(--space-lg);
  border: 1px solid var(--sv-line);
  background: var(--color-background-alt, #121210);
}

.title {
  margin: 0;
  font-family: 'Staatliches', sans-serif;
  font-weight: 400;
  font-size: 1.5rem;
  line-height: 1.1;
}

.text {
  margin: 0;
  color: var(--sv-ink-2);
  line-height: 1.5;
}

.feedback {
  margin: 0;
  min-height: 1.5em;
  line-height: 1.5;
}
</style>

<script setup lang="ts">
import type { RigState, ViewMode } from '~/types/signalvej'

export interface TryOut {
  rig: Partial<RigState>
  select: string
  view: ViewMode
}

const emit = defineEmits<{ try: [setup: TryOut] }>()

interface Question {
  id: string
  title: string
  text: string
  options: { value: string, label: string }[]
  answer: string
  why: string
  tryOut: TryOut
}

const QUESTIONS: Question[] = [
  {
    id: 'tap',
    title: 'Hvor tappes signalet?',
    text: 'Sangeren vil have mere af sig selv i hovedtelefonerne. Du skruer op for kanal 1\'s fader. Hjælper det?',
    options: [
      { value: 'a', label: 'Ja, alt efter faderen bliver kraftigere' },
      { value: 'b', label: 'Nej, medhøret tappes før faderen' },
    ],
    answer: 'b',
    why: 'Medhøret går via aux 2, som er pre-fader. Faderen sidder efter tappet, så den ændrer kun hovedmixet. Skru op for aux 2 i stedet.',
    tryOut: { rig: { fader: 100, mute: false }, select: 'aux2', view: 'send' },
  },
  {
    id: 'order',
    title: 'Hvad sidder før, og hvad sidder efter?',
    text: 'Du muter kanal 1. Hvad sker der med rumklangen fra kanalen?',
    options: [
      { value: 'a', label: 'Den fortsætter, den har sin egen returkanal' },
      { value: 'b', label: 'Den forsvinder også' },
    ],
    answer: 'b',
    why: 'Aux 1 tappes efter mute og fader. Når kanalen er muted, kommer der intet til rumklangen, og returen bliver tavs. Medhøret på aux 2 fortsætter, fordi det tappes før mute i denne opstilling.',
    tryOut: { rig: { mute: true }, select: 'aux1', view: 'send' },
  },
  {
    id: 'gain',
    title: 'Er gain-strukturen sund?',
    text: 'Lyden forvrænger, selvom faderen står lavt. Hvor skal du kigge først?',
    options: [
      { value: 'a', label: 'Træk faderen længere ned' },
      { value: 'b', label: 'Gain på indgangen' },
      { value: 'c', label: 'Rumklangens return' },
    ],
    answer: 'b',
    why: 'Forvrængningen opstår tidligt i kæden, hvor gain er for højt. Alt efter det punkt får det forvrængede signal, så faderen kan kun gøre det svagere, ikke rent.',
    tryOut: { rig: { gain: 95, mute: false }, select: 'in', view: 'all' },
  },
]

const answers = reactive<Record<string, string | undefined>>({})

function feedback(q: Question): string {
  const a = answers[q.id]
  if (!a) return ''
  return a === q.answer ? `Rigtigt. ${q.why}` : `Ikke helt. ${q.why}`
}
</script>

<template>
  <div class="grid">
    <article v-for="(q, i) in QUESTIONS" :key="q.id" class="card">
      <h3 class="title">{{ i + 1 }}. {{ q.title }}</h3>
      <p class="text">{{ q.text }}</p>
      <GTRadioGroup
        v-model="answers[q.id]"
        :name="`q-${q.id}`"
        :label="`Dit svar på spørgsmål ${i + 1}`"
        :options="q.options"
      />
      <p class="feedback" aria-live="polite">
        <strong v-if="answers[q.id]">{{ answers[q.id] === q.answer ? '✓' : '✗' }}</strong>
        {{ feedback(q) }}
      </p>
      <GTButton variant="outlined" size="sm" @click="emit('try', q.tryOut)">
        Prøv det i diagrammet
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

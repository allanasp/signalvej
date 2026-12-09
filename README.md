# Signalvej

Et undervisningsværktøj om signalveje i studiet. Følg lyden fra mikrofonen gennem stageboks, patchbay og kanalstrip ud til højttalerne og musikerens hovedtelefoner. Et Lab-projekt på allanasp.dk.

## Hvad kan den

- **Tavlen er en preset:** studieopstillingen herunder er bare udgangspunktet. Tavlen er et lærred med prikker og en værktøjslinje i venstre side, som på en whiteboard. Fra værktøjslinjen trækker man enheder ind fra kataloget (kilder, DI-boks, preamp, gate, kompressor, EQ, aux sends, rumklang, delay, busser, A/D, højttalere, hovedtelefoner, optager), eller klikker for at sætte dem ind. Slipper man en enhed på et kabel, kommer den til at sidde i serie. Med kabelværktøjet trækker man et kabel fra én enhed til en anden. Hver enhed har sit eget ikon. Man kan flytte enhederne med musen eller piletasterne, fjerne dem med skraldespanden eller Delete, og vælge en anden opstilling fra værktøjslinjen. Tavlen gemmes i browseren, og der er også en tom tavle at bygge fra.
- **Niveaukontrol:** får en enhed et niveau, den ikke er bygget til (mic i en line-indgang, instrument uden DI, line i passive højttalere og så videre), viser den NIVEAU! med en stiplet ramme og en forklaring i panelet.
- **Studiepresettet:** Mic A → stageboks → patchbay (normalled) → preamp → kanal 1 (indgang, HPF, insert med kompressor, EQ, pre-fader tap, mute, fader, post-fader tap, pan) → stereobus → master → højttalere. Aux 2 (pre) går til medhør, aux 1 (post) til rumklang på 100 % wet og tilbage via en return.
- **Afspil signal:** pulser løber gennem kablerne med GSAP (MotionPathPlugin) og deler sig ved tappene. Tørt signal, pre-kopi, post-kopi og efterklang har hver sin form.
- **Vis:** hele vejen, kun insert eller kun send og return. Resten tones ned.
- **Patchkabel** fra stageboks 1 til preamp 2, med half-normalled eller fuldt normalled.
- **Kanal 1:** gain (lav, sund, klip), fader og mute styrer, hvad der når frem.
- **Forklaringer:** klik på en enhed, eller gå trinvis gennem signalvejen. Hvert trin viser niveau før og efter og linker til teorien.
- **Fejlsøgning:** tre spørgsmål fra tavlen, som kan afprøves i diagrammet.
- **Teori:** niveauer, decibel og headroom, balanceret forbindelse og brum, impedans og DI, serie og parallel, fase og polaritet, analog og digital. Hver fane har en lille øvelse.
- 3D-patchbay i toppen med TresJS (pynt, `aria-hidden`).

Med `prefers-reduced-motion` står alt stille, og Afspil viser pile på de kabler, der har signal.

## Sprog, søgning og statistik

- Hele siden findes på dansk (`/`) og engelsk (`/en`) med `@nuxtjs/i18n`. Teksterne ligger i `i18n/locales/`. Engelske navne på enheder og presets ligger i `app/data/text.en.ts`.
- Begge sider prerendres med egen titel, beskrivelse, canonical (`https://signalvej.allanasp.dk`), hreflang, Open Graph billede (`public/og-da.png`, `public/og-en.png`) og JSON-LD (`LearningResource`). `public/sitemap.xml` har begge sprog. Billederne laves med `scripts/og/render.sh`.
- Matomo kører uden cookies og respekterer Do Not Track (`app/plugins/matomo.client.ts`). Siden deler site 3 med allanasp.dk, og domænet sættes foran sidetitlen, så sider fra forskellige subdomæner holdes adskilt.
- Fejl og ønsker skrives som issues på GitHub. Linkene står i bunden af siden.

## Faglige forbehold

Pulte er forskellige. Signalvej følger én almindelig rækkefølge i kanalen. Den øverste jack i patchbayen følger den almindelige konvention for half-normalled. Åbne spørgsmål er markeret med `[MANGLER]` i `app/data/rig.ts`.

## Fælles data med Patchbay

`app/types/signalvej.ts` bruger samme form som Patchbays `app/types/patchbay.ts` for `Device`, `SignalType`, `NormalType`, `PortDir` og stik (`BayPoint` = `PatchPoint` uden noter), så udstyr og stik kan flyttes mellem de to.

## Kom i gang

```bash
bun install
bun run dev
bun run lint
bun run typecheck
bun run generate
```

Nuxt 4, TypeScript, Grundtone (`@grundtone/nuxt`, komponenter med præfiks `GT`), GSAP og TresJS. Kører kun i browseren (`ssr: false`) og bygges statisk.

## Licens

MIT

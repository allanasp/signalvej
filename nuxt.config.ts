import { createTheme } from '@grundtone/core'

const description = 'Følg lyden fra mikrofonen gennem stageboks, patchbay og kanalstrip ud til højttalerne. Et undervisningsværktøj om signalveje i studiet.'

/* Same night, ink and one blue as the other Lab projects. Always dark, so light gets the same tokens */
const labTokens = {
  typography: {
    fontFamily: {
      base: '\'Alata\', system-ui, sans-serif',
      heading: '\'Staatliches\', sans-serif',
      mono: '\'Alata\', system-ui, sans-serif',
    },
  },
  radius: {
    none: '0', xs: '0', sm: '0', md: '0', lg: '0',
    xl: '0', '2xl': '0', '3xl': '0', full: '9999px',
  },
  colors: {
    primary: '#6b99ff',
    primaryLight: '#93b5ff',
    primaryDark: '#4a78e0',
    onPrimary: '#0a0a09',
    secondary: '#c9c3b4',
    secondaryLight: '#f2ede0',
    secondaryDark: '#9a9486',
    background: '#0a0a09',
    backgroundAlt: '#121210',
    surface: '#141412',
    surfaceAlt: '#1b1b18',
    surfaceRaised: '#20201d',
    text: '#f2ede0',
    textSecondary: '#c9c3b4',
    textTertiary: '#9a9486',
    borderLight: '#24241f',
    borderMedium: '#3a3a33',
    focus: '#6b99ff',
    focusRing: 'rgba(107, 153, 255, 0.35)',
  },
}

const labTheme = createTheme({ light: labTokens, dark: labTokens })

/* The page's own address. Used for canonical, og:url and the sitemap */
const siteUrl = 'https://signalvej.allanasp.dk/'

export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: false },
  /* Client only, like Patchbay: the board is drawn in the browser, and Grundtone's generated ids stay stable */
  ssr: false,
  nitro: { prerender: { routes: ['/'] } },

  modules: ['@grundtone/nuxt', '@tresjs/nuxt', '@nuxt/eslint'],

  grundtone: {
    /* Spread into plain objects to match the module's option type */
    theme: { light: { ...labTheme.light }, dark: { ...labTheme.dark } },
  },

  css: [
    '@grundtone/design-system/dist/index.css',
    '@fontsource/alata/400.css',
    '@fontsource/staatliches/400.css',
    '~/assets/css/main.css',
  ],

  app: {
    head: {
      htmlAttrs: { lang: 'da' },
      title: 'Signalvej',
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { name: 'description', content: description },
        { name: 'theme-color', content: '#0a0a09' },
        { name: 'color-scheme', content: 'dark' },
        { property: 'og:type', content: 'website' },
        { property: 'og:title', content: 'Signalvej' },
        { property: 'og:description', content: description },
        { property: 'og:url', content: siteUrl },
      ],
      link: [
        { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
        { rel: 'canonical', href: siteUrl },
      ],
    },
  },

  eslint: {
    config: { stylistic: false },
  },
})

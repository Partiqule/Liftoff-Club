import localFont from 'next/font/local'

/** Bouncy display capitals. Luckiest Guy, by Astigmatic. SIL Open Font License. */
export const luckiest = localFont({
  src: '../node_modules/@fontsource/luckiest-guy/files/luckiest-guy-latin-400-normal.woff2',
  weight: '400',
  style: 'normal',
  display: 'swap',
  variable: '--font-luckiest',
  adjustFontFallback: 'Arial',
  preload: true,
  fallback: ['Arial Black', 'Arial', 'sans-serif'],
})

/** Round display for figures and buttons. Titan One, by Rodrigo Fuenzalida. SIL Open Font License. */
export const titan = localFont({
  src: '../node_modules/@fontsource/titan-one/files/titan-one-latin-400-normal.woff2',
  weight: '400',
  style: 'normal',
  display: 'swap',
  variable: '--font-titan',
  adjustFontFallback: 'Arial',
  preload: true,
  fallback: ['Arial Black', 'Arial', 'sans-serif'],
})

/** Reading text. Nunito, by Vernon Adams. SIL Open Font License. */
export const nunito = localFont({
  src: [
    {
      path: '../node_modules/@fontsource/nunito/files/nunito-latin-400-normal.woff2',
      weight: '400',
      style: 'normal',
    },
    {
      path: '../node_modules/@fontsource/nunito/files/nunito-latin-700-normal.woff2',
      weight: '700',
      style: 'normal',
    },
  ],
  display: 'swap',
  variable: '--font-nunito',
  adjustFontFallback: 'Arial',
  preload: true,
  fallback: ['Avenir Next', 'Segoe UI', 'sans-serif'],
})

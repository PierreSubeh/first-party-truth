// The federation. One place to update when domains move to their .org homes.
export const FAMILY = {
  corrections: {
    name: 'corrections.txt',
    tagline: 'The Public Corrections Protocol',
    url: 'https://correctionstxt.vercel.app',
    file: '/.well-known/corrections.json',
  },
  offers: {
    name: 'offers.txt',
    tagline: 'The Promo Truth File',
    url: 'https://offerstxt.vercel.app',
    file: '/.well-known/offers.json',
  },
  darkshare: {
    name: 'Dark Share',
    tagline: 'Open Origin Codes, OOC/1',
    url: 'https://darkshare-ooc.vercel.app',
    file: null,
  },
} as const;

# Edward Fumakule — Portfolio

A responsive Next.js App Router portfolio with charcoal and electric-lime styling, custom network artwork, portrait hero, field experience, accessible mobile navigation, GitHub links and a downloadable one-page resume.

## Run locally

Requires Node.js 20.9 or newer.

```sh
npm install
npm run dev
```

Open http://localhost:3000.

## Production

```sh
npm run build
```

The static export is written to `out/`. Deploy that folder to a static host, or import this repository into a host supporting Next.js.

## Content

- Page and interactions: `app/page.tsx`
- Responsive styles: `app/globals.css`
- Page metadata: `app/layout.tsx`
- Portrait and downloadable resume: `public/`

GitHub: https://github.com/edward-codes

Biography and skills are based on Edward’s supplied CV. Update the expected-graduation wording once formal graduation is confirmed.

## Verification

The React preview bundled successfully. A full Next.js production build remains unverified because dependency downloads were unavailable in the authoring environment.

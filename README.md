# Sumeet Kumar Monti · Developer Portfolio

**[Visit the live portfolio](https://sumeet-kumar-monti.vercel.app/)** · [Explore projects](https://sumeet-kumar-monti.vercel.app/#projects) · [Try the training lab](https://sumeet-kumar-monti.vercel.app/#training) · [View résumé](https://sumeet-kumar-monti.vercel.app/sumeetKumarMonti_Resume.pdf)

I build Python applications and teach technical concepts through interactive examples. This portfolio brings together my work in backend development, computer vision and technical training. Each project explains the problem, the implementation and the result.

![Desktop homepage in dark mode with a network illustration surrounding Sumeet’s portrait](docs/screenshots/home-1440.jpg)

## What to explore

- **[Sumeet Ki Dukaan](https://sumeet-ki-dukaan.onrender.com/)** — Try a simulated checkout or [read the source](https://github.com/SUMEETKUMARMONTI/SUMEET-KI-DUKAAN) to see how FastAPI and PostgreSQL handle competing orders for the last item in stock.
- **[VisionGuard AI](https://sumeet-kumar-monti.vercel.app/#projects)** — Explore a crowd monitoring dashboard that uses OpenCV and YOLOv8n to count people and flag crowded scenes.
- **[Interactive training lab](https://sumeet-kumar-monti.vercel.app/#training)** — Move the detection threshold and compare precision, recall and F1. The exercise uses illustrative data so visitors can see how fewer false alarms can mean more missed detections.

## Screenshots

| Project gallery · desktop | Home · mobile |
| --- | --- |
| [![Project cards and technology filters](docs/screenshots/projects-1440.jpg)](docs/screenshots/projects-1440.jpg) | [<img src="docs/screenshots/home-390.jpg" width="175" alt="Mobile homepage in light mode">](docs/screenshots/home-390.jpg) |

## Tech stack

| Layer | Tools |
| --- | --- |
| Application | Next.js 16 App Router, React 19, TypeScript |
| Interface | Tailwind CSS 4, custom CSS, Lucide icons |
| Graphics and images | Three.js, WebGL, Sharp |
| Quality | Playwright, ESLint, TypeScript, Prettier |
| Delivery | Static export, GitHub, Vercel |

## Design decisions

**Navigation adapts to the screen.** The [navigation component](src/components/Deck.tsx) supports keyboard, wheel and swipe input. On smaller screens, sections scroll vertically. Each section has a shareable URL.

**Graphics are optional.** The [portrait animation](src/components/Islands.tsx) loads on demand and skips WebGL on compact displays or when visitors prefer reduced motion. The training chart renders with the initial page so the lesson does not depend on a second download.

**Content lives in one place.** [Portfolio data](src/data/portfolio.json) supplies project descriptions, skills and training examples. The [page](src/app/page.tsx) uses that data to build the project gallery and filters.

## Run locally

Use Node.js 24 and npm.

```bash
git clone https://github.com/SUMEETKUMARMONTI/sumeet-kumar-monti-portfolio.git
cd sumeet-kumar-monti-portfolio
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). Local development works without credentials. For a custom site origin, copy [.env.example](.env.example) to `.env.local` and set `NEXT_PUBLIC_ORIGIN` without a trailing slash.

## Build and test

```bash
npm run lint
npm run build
npx playwright install chromium
node --env-file-if-exists=.env.local -e "process.env.STATIC_TEST='1'; import('./test.mjs')"
```

The [browser tests](test.mjs) use the static build in `out/` and exercise all eight sections at 360, 768, 1024 and 1440 pixels. They check navigation, theme switching, project filters, training results, contact links and horizontal overflow.

## Deployment

Vercel builds pushes to `main` and publishes the [production site](https://sumeet-kumar-monti.vercel.app/). The [build preparation script](prepare.mjs) generates the social preview, sitemap and robots file. Production settings live in Vercel.

## PrepPath

[Browser practice app](https://sumeet-kumar-monti.vercel.app/preppath) · [Full source and Docker setup](https://github.com/SUMEETKUMARMONTI/sumeet-kumar-monti-portfolio/tree/preppath-source) · [Download source](public/preppath/PrepPath.zip)

The full edition runs Spring Boot, PostgreSQL and React. Follow the AI setup guide on the source branch for optional Gemini and Groq support. The public browser edition runs locally in your browser.

# Sumeet Kumar Monti • Portfolio

Use Node 24 and npm from the directory containing package.json.

```sh
npm install
npm run dev
```

Open the local URL printed in the terminal. To check a production export run the following commands.

```sh
npm run lint
npx tsc --noEmit
npm run build
```

The build writes out/. Serve it over HTTP. The server-rendered page and static slides are in src/app/page.tsx. The layout defines the social metadata and Person schema. Deck handles hash navigation, input, focus, and slide visibility. The portrait network uses a dynamically imported Three.js scene with a small WebGL2 renderer. CSS handles the skill ring and training bars. The sample exercise uses illustrative data, separate from observed VisionGuard results.

## Navigation

Desktop uses a perspective coverflow. Arrow keys, Page Up and Page Down, horizontal swipes, the footer dots and arrow buttons change slides. Wheel events first scroll a long slide to the edge. On narrow screens native vertical scrolling has proximity snapping. Reduced motion removes depth and animated transitions. Use #home, #about, #projects, #skills, #experience, #training, #publications or #contact. A skill label rotates with its ring and opens a filtered project list when selected. All clears the filter.

## Editing

Edit src/data/portfolio.json, then run npm run format and rebuild. Keep the eight section names in the same order as their IDs. Edit the role cards and corresponding roleText together. The location, company, project details and other unfinished fields use a TODO: prefix. Keep that prefix until a field is ready. Avoid private notes. The contact phone and WhatsApp links are public, including the phone in JSON-LD. The mail form opens an email draft until contact.form contains a Formspree HTTPS endpoint. Use no secrets in the JSON.

For a project, duplicate an existing object and use a unique id. Supply title, problem, approach, result, stack and tags. Set image to a root-relative WebP path in public, github and demo to full URLs and action to link text. The api slot requires its full stack, GitHub and demo. The data slot needs dataset, cleaning, eda, model, metricsText and notebook. Add matching names to ring for project filtering. Put units and context in VisionGuard metric strings. Use a public GIF or video path for video. Task Manager uses a sample image until image is filled.

Certificate preview images live in public/certificates. Use matching ID.webp and ID.pdf filenames. The ai-python record uses the supplied image. Blockchain is course-only. Verification badges depend on a real verification URL. Internship dates are inclusive in India time. Update both displayed dates and ISO start/end if they change.

**TODO: replace public/resume.pdf** with your revised Python and FastAPI/SQL résumé, including trainer and tech assistant availability and the Python Programming Intern entry. The supplied PDF is unchanged in this revision. Confirm dates and employer before publishing.

## Vercel

1. In Vercel import the project directory containing package.json, or link it with the CLI below. Use Node 24, install with npm ci, build with npm run build, and publish out as a static site using the Other preset. Keep the default base path empty.
2. Set NEXT_PUBLIC_ORIGIN in Project Settings → Environment Variables for production to the final HTTPS site origin without a trailing slash. Replace https://YOUR-SITE.vercel.app with your assigned domain. For a local production build, put the same setting in .env.local. Without it, metadata defaults to localhost. NEXT_PUBLIC_PLAUSIBLE_DOMAIN is optional.
3. The build runs prepare.mjs to set the date in India time, generate share.png and write sitemap.xml and robots.txt. If Vercel assigns a new domain, set the origin and redeploy. Inspect the canonical URL, share image, download links, WhatsApp and contact options before circulating the link.

```sh
npx vercel login
npx vercel
npx vercel --prod
```

The local files CAREER_REPORT.md, mobile-audit.json and test.mjs are ignored. If already tracked, remove them from the Git index before publishing. The optional local test script expects a server at URL or http://127.0.0.1:3100/ and a Playwright Chromium installation.


## Automatic deployment

Vercel builds pushes to `main` for [the live portfolio](https://sumeet-kumar-monti.vercel.app/). Check the deployment commit in Vercel before verifying the live site. Keep production settings in Vercel and local overrides in the ignored `.env.local` file.

After installing Playwright Chromium, run the responsive checks against production in PowerShell.

```powershell
$env:URL = 'https://sumeet-kumar-monti.vercel.app/'
node test.mjs
```

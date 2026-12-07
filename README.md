<div align="center">
  <br />
  <img src="public/images/cdt-logo-stroke.svg" alt="Collab Digital Twins Logo" height="72" />
  <br /><br />

  <h1>CDT HOME</h1>

  <p><strong>The public face of Collab Digital Twins</strong></p>

  <p>
    <a href="https://collabdt.org">Website</a> ·
    <a href="https://docs.google.com/forms/d/e/1FAIpQLScB12Qc7khiOk4a_E753jDccx6026AjO-_FINBKoZZZtkmqnA/viewform" target="_blank" rel="noopener">Beta Access</a> ·
    <a href="https://collabdt.org/privacypolicy">Privacy Policy</a> ·
    <a href="https://collabdt.org/cookiepolicy">Cookie Policy</a>
  </p>

  <br />

  <img src="https://img.shields.io/badge/license-AGPL%203.0-orange?style=flat-square" alt="License" />
  <img src="https://img.shields.io/badge/platform-web-orange?style=flat-square" alt="Platform" />
  <img src="https://img.shields.io/badge/i18n-EN%20%C2%B7%20FR%20%C2%B7%20ES-orange?style=flat-square" alt="Internationalized" />
  <img src="https://img.shields.io/badge/not--for--profit-Canadian-orange?style=flat-square" alt="Canadian not-for-profit" />

  <br /><br />

  <img src="https://img.shields.io/badge/Next.js%2015-black?style=flat-square&logo=next.js" alt="Next.js" />
  <img src="https://img.shields.io/badge/React%2019-20232a?style=flat-square&logo=react&logoColor=61dafb" alt="React" />
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Tailwind%20CSS-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Framer%20Motion-0055FF?style=flat-square&logo=framer&logoColor=white" alt="Framer Motion" />

  <br /><br />
  <hr />
  <br />
</div>

## About

`cdt-home` is the standalone marketing site for **Collab Digital Twins** — the landing page, story, contributors, and contact entry-point for the broader CDT platform. It is built to run on its own, deploy anywhere a modern Node.js runtime is available, and read as the first impression of the project.

Collab Digital Twins is the technology that powers web-based, non-proprietary platforms for the visualization and interaction of multi-scale geospatial information systems (GIS), open data, open building information modelling (BIM), and a wide range of other digital media — including text, images, animated and static 3D models, IFCs, and point clouds. CDT is stewarded by [Collab Digital Twins](https://collabdt.org), a Canadian not-for-profit established to promote openness, innovation, and long-term public benefit. Our mission is to **democratize digital twin technologies**.

---

## Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 15 (App Router, `output: 'standalone'`) |
| UI runtime | React 19 |
| Styling | Tailwind CSS 3 + `tailwindcss-animate` |
| Motion | Framer Motion |
| Icons | lucide-react |
| Toasts | sonner |
| Internationalization | `next-intl` (cookie-based locale — EN · FR · ES) |
| Mail | nodemailer (contact form) |
| Media hosting | MinIO (hero video, background image) |
| Container | Multi-stage Dockerfile, standalone Node server |

---

## Local development

```bash
npm install
cp .env.example .env.local   # fill in SMTP if you want the contact form to send mail
npm run dev
```

Open <http://localhost:3000>.

### Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Start the Turbopack dev server. |
| `npm run build` | Production build. |
| `npm run start` | Serve the production build. |
| `npm run lint` | Next.js / ESLint check. |
| `npm run check-types` | TypeScript no-emit type check. |
| `npm run add-video -- <spec.json>` | Compress a new demo video and add it to the gallery (see [Videos](#videos)). |

---

## Videos

The homepage demos and the plugin gallery play videos that ship with the site; nothing is loaded from object storage.

| What | Where |
|---|---|
| Homepage demos | `public/videos/`, listed in `src/data/demos.ts`, text in `src/i18n/messages/*.json` under `HomePage.demos` |
| Plugin demos | `public/videos/plugins/`, listed with their text in `src/data/plugins.ts` |
| Poster (still frame) per video | `public/images/video-posters/` |
| 12-second silent hover preview | `public/videos/teasers/` |

The two main videos (homepage overview and plugins overview) autoplay muted. Thumbnails show the poster, play the
preview on hover, and play the full video on click.

### Adding a demo or a plugin demo

One command compresses the video, makes its poster and preview, and registers it in the gallery.

**One-time setup**

- ffmpeg: `winget install Gyan.FFmpeg` (Windows) or `brew install ffmpeg` (macOS), then open a new terminal.
- On Windows, Git Bash must be installed (it ships with Git for Windows).

**Steps**

1. Put the raw recording in `videos-inbox/` at the repo root. The folder is git-ignored, so originals never get committed.
2. Copy an example spec next to it and fill it in:
   - plugin demo: `scripts/examples/plugin.example.json`
   - homepage demo: `scripts/examples/demo.example.json`
3. Check the spec without writing anything:
   ```bash
   npm run add-video -- videos-inbox/my-plugin.json --dry-run
   ```
4. Run it for real:
   ```bash
   npm run add-video -- videos-inbox/my-plugin.json
   ```
5. `npm run dev`, open the page and check the poster, the hover preview and the full video.
6. Commit the new files in `public/` and the changes in `src/`.

**Spec fields**

| Field | For | Required | Notes |
|---|---|---|---|
| `type` | both | yes | `"plugin"` or `"demo"` |
| `video` | both | yes | Path to the recording, relative to the spec file. Any format ffmpeg reads (`.mp4`, `.mov`, `.mkv`). |
| `slug` | plugin | yes | Letters, digits and dashes. Used in the page URL (`/plugins#slug`) and must be unique. |
| `key` | demo | yes | Letters, digits and dashes. Unique among the homepage demos. |
| `category` | plugin | yes | One of `PLUGIN_CATEGORIES` in `src/data/plugins.ts` (`live-data`, `planning`, `simulations`, `facility-management`, `utilities`). |
| `name`, `shortName`, `description` | plugin | yes | `{ "En", "Fr", "Es" }`. `shortName` is the tile label: one or two words. |
| `title`, `body` | demo | yes | `{ "En", "Fr", "Es" }`, shown beside the video. |
| `thumbnailTime` | both | no | Second used for the poster and where the preview starts. Default `2`. |
| `trimEnd` | both | no | Second where the video ends; anything after it is cut. Omit to keep the whole recording. `thumbnailTime` must fall before it. |
| `fileName` | both | no | Defaults to `cdt-ps-<slug>.mp4` (plugin) or `cdt-<key>.mp4` (demo). |
| `sourcePath` | plugin | no | Folder under `plugins/` in the public plugins repo, to link the source. |

All three languages are required, so a new entry never shows up untranslated.

**What the script does**

- Refuses to run if the spec is incomplete, the slug or key already exists, the category is unknown, or
  `thumbnailTime` or `trimEnd` is past the end of the video. Nothing is written in that case.
- Cuts the recording at `trimEnd` when it is set, then compresses to 720p, at most 30 fps, H.264 (CRF 27, `veryslow`) with the index at the front of the file, and drops
  the audio track when it is silent. Screen recordings typically shrink 5–20×.
- Writes the poster and the 12-second preview at `thumbnailTime`.
- Adds the entry to `src/data/plugins.ts`, or to `src/data/demos.ts` plus the three messages files.

The compression alone is also available for a whole folder: `scripts/compress-videos.sh <in-dir> <out-dir>`.

### Replacing or removing a video

- **Replace:** delete the old `.mp4`, its poster and its preview from `public/`, then run
  `scripts/compress-videos.sh` on the new recording with the same file name. The entry in `src/data` stays as is.
- **Remove:** delete those three files and the entry in `src/data` (and, for a demo, its `HomePage.demos.<key>` text in each
  messages file).

### Size limits

GitHub rejects files over 100 MB and GitHub Pages sites over 1 GB, and every replaced video stays in git history. Keep
videos short, and re-cut them sparingly.

## Environment variables

| Variable | Required | Notes |
|---|---|---|
| `EMAIL_HOST` / `EMAIL_PORT` / `EMAIL_USER` / `EMAIL_PASS` / `EMAIL_FROM` | yes (for `/api/contact`) | SMTP credentials for nodemailer. Port defaults to `465` (TLS). |
| `CONTACT_RECIPIENT` | no | Address that receives form submissions. Defaults to `info@collabdt.org`. |

---

## Internationalization

- Messages live in `src/i18n/messages/{en,fr,es}.json` under the `HomePage` namespace.
- Locale is selected via the `NEXT_LOCALE` cookie (`En` / `Fr` / `Es`). The navbar's language toggle writes that cookie and calls `router.refresh()`.
- No middleware required; resolution is server-side via `src/i18n/getUserLocale.ts`.

---

## Project layout

```
home/
  src/
    app/                       # Next.js App Router entry
      layout.tsx
      page.tsx
      api/contact/route.ts     # POST handler that calls sendEmail()
      cookiepolicy/page.tsx
      privacypolicy/page.tsx
    components/
      home/                    # page sections (Hero, About, Contributors, Contact, Footer, Navbar, Deployment)
      policy/                  # PolicyLayout + policy.css (shared by cookiepolicy & privacypolicy)
      ui/                      # UI primitives (Button, Card, Input, Textarea, LanguageToggle, CdtIcon, AnimatedBackground)
    i18n/
      config.ts
      request.ts
      getUserLocale.ts
      messages/{en,fr,es}.json
    lib/
      email.ts                 # nodemailer wrapper
      language.ts              # Language enum
      utils.ts                 # cn() classname helper
    styles/
      globals.css              # Tailwind base + shadcn theme tokens
      sovereign-tokens.css     # CSS variables for the "Sovereign Architect" design system
      home.css                 # home-specific component classes (tonal-card, btn-sovereign, hp-input, marquee, ...)
  public/
    favicon.ico
    images/                    # logos, OG card, homepage assets, team photos
  Dockerfile                   # multi-stage build, runs `node server.js` (standalone output)
  next.config.ts               # output: 'standalone', wrapped with createNextIntlPlugin
```

---

## Deployment

### Vercel / Netlify

`npm run build` produces a standard Next.js build. Set the SMTP env vars and deploy.

### Docker

```bash
docker build -t cdt-home .
docker run -p 3000:3000 --env-file .env.local cdt-home
```

The `output: 'standalone'` config in `next.config.ts` keeps the runtime image small — no dev dependencies, no source files shipped to the container.

---

## Relationship to `cdt-na`

This app was extracted from `../cdt-na/src/app/home` and made self-contained. The originals there can still serve the home page inside the monorepo; this copy is intended to live in its own repository going forward. UI primitives originally imported from `cdt-na/src/core` were copied verbatim into `src/components/ui` so this app has no path-based dependency on `cdt-na`.

---

## Contributing

We welcome community contributions.

Any contribution intentionally submitted for inclusion in a Collab Digital Twins project shall comply with the standard licensing model (**AGPL 3.0**).

### License

GNU Affero General Public License v3.0 — <https://www.gnu.org/licenses/agpl-3.0.en.html>

---

## Beta Access

To participate in the beta, complete the short **[beta access form](https://docs.google.com/forms/d/e/1FAIpQLScB12Qc7khiOk4a_E753jDccx6026AjO-_FINBKoZZZtkmqnA/viewform)**. We review submissions and contact you with onboarding details.

---

<div align="center">
  <sub>Stewarded by a Canadian not-for-profit organization for long-term public benefit.</sub>
</div>

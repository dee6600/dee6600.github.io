# dee6600.github.io

Personal portfolio of **Durgesh Reddiyar**, robotics researcher and engineer: safe and secure robot autonomy with reinforcement learning.

Live at **https://dee6600.github.io/** once published (see below).

A static site with no build step: plain HTML, CSS and JavaScript. The only libraries are d3 and Observable Plot for the research charts, pinned in `assets/vendor/`.

## What's on the page

One scrolling page, `index.html`, with a sticky top bar that jumps to each section and highlights where you are.

| Section | What it shows |
| --- | --- |
| Hero | Animated quadrotor drawing that plays the rotor-fault story, 5+ years of experience at a glance |
| About | Bio, an audience switcher (Researcher / Hiring team / Client), numbers from the work, client list |
| Projects | 14 projects with filters. Each card opens a case study (challenge, approach, outcome, photos and videos) |
| Research | Research direction, the rotor-fault study with Isaac Sim videos, and the hand-detection adapter study |
| Field notes | What broke and what was done about it, including negative results |
| Journey | Timeline from B.Tech to now |
| Skills | Skill groups tied to projects, a capability matrix, tool marquee |
| Publications | Manuscripts, journal article and reports with "copy citation", recognition and courses |
| Services | For clients: service areas and how engagements work |
| Contact | Email, LinkedIn, GitHub and the four downloadable documents |

`404.html` is shown for broken links.

The theme is light by default. The toggle in the top bar switches to dark, and the choice is remembered in the browser.

## Share tailored links

The home page switcher reads a `?for=` parameter, so you can send each audience a link that opens on their view:

- Professors and labs: `https://dee6600.github.io/?for=research`
- Recruiters and hiring managers: `https://dee6600.github.io/?for=hiring`
- Clients: `https://dee6600.github.io/?for=client`

Each case study has its own link, for example `https://dee6600.github.io/#case-wheelme` or `#case-traffic`. Section links work too: `#work`, `#research`, `#publications`, `#contact`.

## Publish on GitHub Pages

1. Create an empty public repository on GitHub named exactly **`dee6600.github.io`** (no README, no licence).
2. From this folder:
   ```bash
   git add -A
   git commit -m "Portfolio site"
   git remote add origin https://github.com/dee6600/dee6600.github.io.git
   git push -u origin main
   ```
3. On GitHub: **Settings → Pages → Build and deployment → Source: Deploy from a branch**, branch `main`, folder `/ (root)`.
4. After a minute the site is live at `https://dee6600.github.io/`.

`.nojekyll` is included so GitHub serves the files as they are.

## Preview locally

```bash
python3 -m http.server 4173
```

Then open http://localhost:4173.

## Editing

- **Content:** all of it is in `index.html`. Each project is an `<article class="card">` in the `#work` section with a matching `<template id="case-…">` holding its case study. `data-tags` on a card sets which filters it appears under: `robotics aerial vision ml industry health space`. To add one, copy an existing card and template and give both a new `case-…` id.
- **Styles:** `assets/css/style.css`. Colour tokens are at the top (`:root` for light, `:root[data-theme="dark"]` for dark), then one block per section.
- **Behaviour:** `assets/js/main.js` runs the animations and interactions. The rotating hero phrases are in the `phrases` array.
- **Research charts:** `assets/js/charts.js` draws FIG. 03 and FIG. 04 with Observable Plot from `assets/data/rotor-results.json`, a subset of the published aero-safe-rl results copied unchanged. Plot and d3 load only when the research section comes near.

Other files:

- `assets/docs/`: the downloadable CVs (General, Robotics, Research), the Consulting Profile, and the gait technical report (`Reddiyar_Gait_Field_Pipeline_2026.pdf`, built from `gait-workshop/docs/paper`). Replace a file with a newer PDF of the same name to update it.
- `assets/media/`: project videos (MP4 with JPG posters) and figures (WebP), about 4 MB in all.
- `assets/img/og-card.png`: the preview image LinkedIn, Slack and WhatsApp show when the link is shared.

## Third-party content

- Fonts come from Google Fonts.
- d3 and Observable Plot are served from `assets/vendor/`. Versions and licences are in `assets/vendor/LICENSES.md`.
- The Isaac Sim videos in the research section are served from the `aero-safe-rl-site` GitHub Pages site.
- YouTube videos in the DWA case study load only when the visitor presses play, through `youtube-nocookie.com`. Until then only the thumbnail is fetched from `i.ytimg.com`.

## Accessibility and performance

- Respects `prefers-reduced-motion`: animations stop, videos get controls instead of autoplay.
- Videos load only when scrolled into view; off-screen animations pause.
- No horizontal scrolling at phone width. On phones the top bar folds into a menu button.

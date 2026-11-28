# site

Harinder Singh's personal site: one line a day about code (something I learned, built, fixed or was happy
about), with my projects and milestones on the same line of time. Three static pages: the log, the changelog
and about.

## How it builds

Plain HTML, CSS and JavaScript. The only build step is a dependency-free Node script, `build/export.mjs`:

- **Production:** the content comes from a private store at build time. The script fetches it once, checks its
  shape, and writes static files to `dist/`. The pages make no network calls of their own.
- **Previews and local builds:** the script reads `content.sample.json` instead and puts "preview" in the titles.

Either way it merges `profile.json`, writes `dist/content.js` and the avatar, and copies the pages. It stops
with an error, and writes nothing, when the content is missing, has no lines, has a bad shape, or contains
something that looks like an email address, a phone number or a credential.

## Run it locally

```sh
npm run build        # builds dist/ from content.sample.json
open dist/index.html
```

Node 20 or newer. There are no dependencies to install.

## Privacy check

```sh
npm run setup        # once per clone: runs the check before every git push
npm run check
```

`scripts/check-private.mjs` scans every file that git would track for generic patterns (email addresses,
10-digit numbers, credentials) and for a list of private terms that lives outside this repo, in the file named
by `SITE_PRIVATE_TERMS_FILE`. It fails when that variable is unset or the file is missing. Without the list, run
`node scripts/check-private.mjs --no-private-terms` for the generic patterns only.

`vercel link` writes a `.env.local` with a Vercel token. Keep it untracked: `.gitignore` and `.vercelignore` both
exclude `.env*`.

## Fonts

Self-hosted from `fonts/`, so the pages load nothing from another origin. Each file is a Latin subset made with
fontTools from the official release:

| File | From | Licence |
|---|---|---|
| `site-serif-regular.woff2` (weights 400 to 600, optical size 8 to 60) and `site-serif-italic.woff2` (400) | Source Serif 4, release 4.005R, [github.com/adobe-fonts/source-serif](https://github.com/adobe-fonts/source-serif) | SIL Open Font License 1.1, `fonts/OFL-source-serif.txt` |
| `jetbrains-mono.woff2` (weights 400 to 500) | JetBrains Mono, release 2.304, [github.com/JetBrains/JetBrainsMono](https://github.com/JetBrains/JetBrainsMono) | SIL Open Font License 1.1, `fonts/OFL-jetbrains-mono.txt` |

"Source" is a Reserved Font Name under its licence, so the subset serif is renamed "Site Serif".

## Licence

The code is MIT (see `LICENSE`). The writing, the avatar and the images made from it (`og.png`, the icons) are
© Harinder Singh, all rights reserved. The fonts keep their own licence (above).

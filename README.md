# site

Harinder Singh's personal site: one line a day about code (something I learned, built, fixed or was happy
about), with my projects and milestones on the same line of time. Three static pages: the log, the changelog
and about.

## How it builds

Plain HTML, CSS and JavaScript. The only build step is a dependency-free Node script, `build/export.mjs`:

- **Production:** the content comes from a private store at build time. The script fetches it once, checks its
  shape, and writes static files to `dist/`. The pages make no network calls of their own.
- **Previews and local builds:** the script reads `content.sample.json` instead and puts "preview" in the titles.

Either way it merges `profile.json`, writes `dist/content.js` and the avatar, and copies the pages. For the log,
the changelog and about it also runs the page's own script once in Node (`build/prerender.mjs`, a small stand-in
for the DOM) and writes what it draws into the HTML, so the text is there without JavaScript; in the browser the
script draws the same markup again. A Google site-verification code goes in `profile.json`
`googleSiteVerification` and lands in the head of `/`. It stops
with an error, and writes nothing, when the content is missing, has no lines, has a bad shape, or contains
something that looks like an email address, a phone number or a credential.

## Run it locally

```sh
npm run build        # builds dist/ from content.sample.json
open dist/index.html
```

Node 20 or newer. There are no dependencies to install.

## Stories

A project can have a story page at `/story/<id>/`. Each story is a folder, `stories/<id>/`, where `<id>` is the
project's id in the content:

- `index.md`: front matter (`project`, `title`, `lede`, `status`, `started` as `YYYY-MM`, `facts`, `stack`), then
  Markdown: `### ` headings, paragraphs, `*an aside*`, `**bold**`, inline code, and images as
  `![alt text](file.webp "caption")`. Two image lines in a row sit side by side; a lone tall (phone) image sits
  at phone width.
- A timeline row is one list line, `- date · text` or `- date · tag · text` (a tag marks a big chapter; a date is
  `28 Sep 2025`, `Sep 2025`, `2025` or `around 2020`). A new
  chapter is one new line at the end of the list. A list of `- **Term** text` lines is drawn as a term list.
- The images beside it: `.webp` only, under 300 KB each, with no EXIF, XMP or ICC data
  (`cwebp -metadata none`).

The build renders `story.html` for each folder, copies the images, and adds `story` to that project, so its row
shows a "the story" link. It also writes the index at `/story/` from `story-index.html`, a "next story" link at
the foot of each story (in folder order, wrapping round), and `sitemap.xml` and `robots.txt` for every page. On
Vercel, `cleanUrls` serves `/about` and `/changelog`; the `.html` addresses redirect to them. It stops and writes nothing when the project id is unknown, an image is missing, too big,
carries metadata or is not used, a front-matter field is missing, or the text matches a private pattern.
`npm test` runs these checks on broken sample stories.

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

# James Villanueva: Software Engineering Portfolio

My portfolio site, for recruiters and hiring managers. It covers who I am, the projects I've built, my research and experience, my resume, and how to reach me. It's a static site built with [Eleventy](https://www.11ty.dev/) (v3) from Nunjucks templates, for CSE 134B Homework 6.

## Requirements

[Node.js](https://nodejs.org/). Tested with Node v26.13.0 and npm 11.20.0.

## Commands

Run these from the repo root:

```sh
npm install     # install Eleventy, at the exact versions in package-lock.json
npm run build   # build the complete site into _site/
npm start       # build, serve it at http://localhost:8080/, and rebuild on every save
```

`npm start` keeps running until you press Ctrl+C. If port 8080 is busy, Eleventy picks another one and prints the address.

The build output goes to **`_site/`**: plain HTML, CSS, JavaScript, images and the resume PDF, ready for any static host. `_site/` and `node_modules/` aren't committed (see `.gitignore`); `npm run build` and `npm install` recreate them.

## Where things live

| Path | What it is |
| --- | --- |
| `eleventy.config.js` | Build settings: `src/` in, `_site/` out, which files are copied unchanged, and the HTML base plugin, which adds a path prefix to root-relative URLs when one is passed with `--pathprefix` |
| `src/_includes/base.njk` | The shared layout every page uses: `<head>`, header, `<main>` and footer |
| `src/_includes/header.njk` | Site header: name, theme toggle and main nav |
| `src/_includes/footer.njk` | Site footer |
| `src/_data/nav.json` | Main nav links (text and URL), in order |
| `src/*.njk`, `src/projects/*.njk` | The pages, one file each (see below) |
| `src/styles.css`, `src/theme.js`, `src/form.js`, `src/fact-panel.js`, `src/images/`, `src/resume.pdf` | Copied into `_site/` unchanged, at the same paths (`/styles.css`, `/images/...`) |

### Pages

Each page file holds front matter (`title`, `description`, and optionally `bodyClass` and `scripts`) and that page's main content. The layout adds everything else. Eleventy gives each page a folder URL: `src/about.njk` becomes `_site/about/index.html`, served at `/about/`.

| URL | Source |
| --- | --- |
| `/` | `src/index.njk` |
| `/about/` | `src/about.njk` |
| `/projects/` | `src/projects.njk` |
| `/projects/watchtower/` | `src/projects/watchtower.njk` |
| `/research/` | `src/research.njk` |
| `/experience/` | `src/experience.njk` |
| `/contact/` | `src/contact.njk` (uses `/form.js`) |
| `/experiments/` | `src/experiments.njk` (uses `/fact-panel.js`; linked from the footer) |

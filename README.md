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

## Deployment

Live site: **https://jamesvillanueva-dev.github.io/CSE-134-HW6/**

Every push to `main` builds and deploys the site through the GitHub Actions workflow in [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml). It installs the locked dependencies with `npm ci`, builds with Eleventy, and publishes `_site/` to GitHub Pages. It can also be started by hand from the repo's Actions tab. One-time setup: Settings → Pages → Source: GitHub Actions.

GitHub Pages serves the site from the subpath `/CSE-134-HW6/`. That base path isn't written in the source or the config. The workflow gets it from GitHub and passes it at build time with `--pathprefix`, and Eleventy's HTML base plugin adds it to every root-relative link. A plain `npm run build` uses no prefix, so the same source also works at the root of any other static host. To preview the subpath version locally:

```sh
npx @11ty/eleventy --serve --pathprefix=/CSE-134-HW6/
```

### Moving to another host

The build is plain static files, so any static host can serve it. Either:

- run `npm run build` and upload the contents of `_site/` to the host, or
- point the host at this repo with build command `npm run build` and output folder `_site`.

## Rebuild checks (Parts 1 and 2)

### Part 1: shared layout

Every page's shell comes from four files: [`src/_includes/base.njk`](src/_includes/base.njk) (the layout), [`header.njk`](src/_includes/header.njk), [`footer.njk`](src/_includes/footer.njk), and the nav links in [`src/_data/nav.json`](src/_data/nav.json). Edit one of them, for example change a footer link, rebuild, and the change shows up on every page, such as [Home](https://jamesvillanueva-dev.github.io/CSE-134-HW6/), [About](https://jamesvillanueva-dev.github.io/CSE-134-HW6/about/), [Projects](https://jamesvillanueva-dev.github.io/CSE-134-HW6/projects/), [Contact](https://jamesvillanueva-dev.github.io/CSE-134-HW6/contact/) and [WatchTower](https://jamesvillanueva-dev.github.io/CSE-134-HW6/projects/watchtower/).

### Part 2: projects collection

- Source: [`src/projects/*.md`](src/projects/), one Markdown file per project, with front matter.
- [`src/projects/projects.11tydata.json`](src/projects/projects.11tydata.json) gives every entry its layout, tag and URL.
- [`src/_includes/project.njk`](src/_includes/project.njk) is the one detail template.
- [`src/projects.njk`](src/projects.njk) is the index.

**Adding an entry:** My Dashboard, the third entry, was added by creating only `src/projects/my-dashboard.md` (commit `6f6bf84`, which changes that one file). After the rebuild it appeared on the [index](https://jamesvillanueva-dev.github.io/CSE-134-HW6/projects/) and got its own [detail page](https://jamesvillanueva-dev.github.io/CSE-134-HW6/projects/my-dashboard/).

**Renaming an entry:** changing a project's `title` in its `.md` file and rebuilding updates the index, its detail page and the homepage's featured cards.

## Where things live

| Path | What it is |
| --- | --- |
| `eleventy.config.js` | Build settings: `src/` in, `_site/` out, which files are copied unchanged, and the HTML base plugin, which adds a path prefix to root-relative URLs when one is passed with `--pathprefix` |
| `.github/workflows/deploy.yml` | Builds the site and deploys it to GitHub Pages on every push to `main` |
| `src/_includes/base.njk` | The shared layout every page uses: `<head>`, header, `<main>` and footer |
| `src/_includes/header.njk` | Site header: name, theme toggle and main nav |
| `src/_includes/footer.njk` | Site footer |
| `src/_data/nav.json` | Main nav links (text and URL), in order |
| `src/*.njk` | The pages, one file each (see below) |
| `src/projects/*.md` | Project entries, one Markdown file per project (see [Projects](#projects)) |
| `src/projects/projects.11tydata.json` | Settings every project entry gets: detail layout, `projects` tag, URL, tab title and meta description |
| `src/_includes/project.njk` | The one template for every project detail page |
| `src/_includes/project-status.njk` | A project's status line, shared by the index cards and the detail pages |
| `src/styles.css`, `src/theme.js`, `src/form.js`, `src/fact-panel.js`, `src/repo-activity.js`, `src/images/`, `src/resume.pdf` | Copied into `_site/` unchanged, at the same paths (`/styles.css`, `/images/...`) |

### Pages

Each page file holds front matter (`title`, `description`, and optionally `bodyClass` and `scripts`) and that page's main content. The layout adds everything else. Eleventy gives each page a folder URL: `src/about.njk` becomes `_site/about/index.html`, served at `/about/`.

| URL | Source |
| --- | --- |
| `/` | `src/index.njk` |
| `/about/` | `src/about.njk` |
| `/projects/` | `src/projects.njk` (cards generated from `src/projects/*.md`) |
| `/projects/<name>/` | `src/projects/<name>.md`, built with `src/_includes/project.njk` (uses `/repo-activity.js` when the entry's `repo` is on GitHub) |
| `/research/` | `src/research.njk` |
| `/experience/` | `src/experience.njk` |
| `/contact/` | `src/contact.njk` (uses `/form.js`) |
| `/experiments/` | `src/experiments.njk` (uses `/fact-panel.js`; linked from the footer) |

### Projects

Each project is one Markdown file in `src/projects/`. Its front matter and body are the single source for three views: its card on `/projects/`, its card in Home's "Featured projects" (if featured), and its detail page at `/projects/<file name>/`.

| Field | Required | Used for |
| --- | --- | --- |
| `title` | yes | The project name: card heading, detail page heading, and the browser tab (for example `WatchTower \| James Villanueva`) |
| `summary` | yes | One sentence for the cards; also the detail page's meta description |
| `order` | yes | Sort order on `/projects/` and Home, lowest first |
| `status` | no | For example `In development`, which shows the progress bar |
| `stack` | no | YAML list of tools, shown on the detail page |
| `repo` | no | Link to the source code, shown on the detail page. A GitHub address (`https://github.com/<owner>/<name>`) also adds a "Recent activity" section with the latest commits |
| `featured` | no | `true` to show the card on Home |

The Markdown body below the front matter becomes the rest of the detail page.

To add a project, create `src/projects/<name>.md` with that front matter and body. The next build adds its card and creates its detail page; no other file needs to change, because `projects.11tydata.json` gives every file in the folder its layout, tag and URL.

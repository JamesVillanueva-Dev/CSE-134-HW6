# James Villanueva: Software Engineering Portfolio

My portfolio site for recruiters and hiring managers. It covers who I am, the projects I've built, my research and experience, my resume, and how to reach me. I built it as a static site with [Eleventy](https://www.11ty.dev/) (v3) and Nunjucks templates for CSE 134B Homework 6.

## Requirements

[Node.js](https://nodejs.org/). I tested with Node v26.13.0 and npm 11.20.0.

## Commands

Run these from the repo root:

```sh
npm install     # install Eleventy, at the exact versions in package-lock.json
npm run build   # build the complete site into _site/
npm start       # build, serve it at http://localhost:8080/, and rebuild on every save
```

`npm start` runs until you press Ctrl+C. If port 8080 is busy, Eleventy picks another port and prints the address.

The build goes to `_site/`: plain HTML, CSS, JavaScript, images and the resume PDF, ready for any static host. `_site/` and `node_modules/` aren't committed (see `.gitignore`); `npm run build` and `npm install` recreate them.

## Deployment

Live site: https://jamesvillanueva-dev.github.io/CSE-134-HW6/

Every push to `main` builds and deploys the site with the GitHub Actions workflow in [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml). It installs the locked dependencies with `npm ci`, builds with Eleventy, and publishes `_site/` to GitHub Pages. I can also start it by hand from the repo's Actions tab. One-time setup: Settings → Pages → Source: GitHub Actions.

GitHub Pages serves the site from the subpath `/CSE-134-HW6/`. That path isn't written in the source or the config. The workflow gets it from GitHub and passes it at build time with `--pathprefix`, and Eleventy's HTML base plugin adds it to every root-relative link. A plain `npm run build` uses no prefix, so the same source also works at the root of any other static host. To preview the subpath version locally:

```sh
npx @11ty/eleventy --serve --pathprefix=/CSE-134-HW6/
```

### Moving to another host

The build is plain static files, so any static host can serve it. Either:

- run `npm run build` and upload the contents of `_site/` to the host, or
- point the host at this repo with build command `npm run build` and output folder `_site`.

## Rebuild checks (Parts 1 and 2)

### Part 1: shared layout

Every page's shell comes from four files: [`src/_includes/base.njk`](src/_includes/base.njk) (the layout), [`header.njk`](src/_includes/header.njk), [`footer.njk`](src/_includes/footer.njk), and the nav links in [`src/_data/nav.json`](src/_data/nav.json). If I edit one of them, for example change a footer link, and rebuild, the change shows up on every page, such as [Home](https://jamesvillanueva-dev.github.io/CSE-134-HW6/), [About](https://jamesvillanueva-dev.github.io/CSE-134-HW6/about/), [Projects](https://jamesvillanueva-dev.github.io/CSE-134-HW6/projects/), [Contact](https://jamesvillanueva-dev.github.io/CSE-134-HW6/contact/) and [WatchTower](https://jamesvillanueva-dev.github.io/CSE-134-HW6/projects/watchtower/).

### Part 2: projects collection

- Source: [`src/projects/*.md`](src/projects/), one Markdown file per project, with front matter.
- [`src/projects/projects.11tydata.json`](src/projects/projects.11tydata.json) gives every entry its layout, tag and URL.
- [`src/_includes/project.njk`](src/_includes/project.njk) is the one detail template.
- [`src/projects.njk`](src/projects.njk) is the index.

**Adding an entry.** I added My Dashboard, the third entry, by creating only `src/projects/my-dashboard.md` (commit `6f6bf84`, which changes only that file). After the rebuild it appeared on the [index](https://jamesvillanueva-dev.github.io/CSE-134-HW6/projects/) and got its own [detail page](https://jamesvillanueva-dev.github.io/CSE-134-HW6/projects/my-dashboard/).

**Renaming an entry.** Changing a project's `title` in its `.md` file and rebuilding updates the index, its detail page and the homepage's featured cards.

## Where things live

| Path | What it is |
| --- | --- |
| `eleventy.config.js` | Build settings: `src/` in, `_site/` out, which files are copied unchanged, the HTML base plugin (it adds a path prefix to root-relative URLs when one is passed with `--pathprefix`), and the two filters the Project explorer uses |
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
| `src/styles.css`, `src/theme.js`, `src/form.js`, `src/fact-panel.js`, `src/repo-activity.js`, `src/explore.js`, `src/images/`, `src/resume.pdf` | Copied into `_site/` unchanged, at the same paths (`/styles.css`, `/images/...`) |

### Pages

Each page file has front matter (`title`, `description`, and optionally `bodyClass` and `scripts`) and that page's main content. The layout adds everything else. Eleventy gives each page a folder URL: `src/about.njk` becomes `_site/about/index.html`, served at `/about/`.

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
| `/explore/` | `src/explore.njk` (uses `/explore.js`; linked from the Projects page; see [Extra credit](#extra-credit-project-explorer)) |
| `/projects.json` | `src/projects-json.njk` (the project data the explorer loads) |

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

To add a project, I create `src/projects/<name>.md` with that front matter and body. The next build adds its card and creates its detail page. No other file needs to change, because `projects.11tydata.json` gives every file in the folder its layout, tag and URL.

## Portfolio Walkthrough

### 1. Visitor task and design decisions

**Who the site is for and their task.** My site is for interviewers and recruiters who want to find out who I am as an engineer. One task they come to do is look into a specific project to see what it is and whether it's real, active work.

**Their route from the homepage.** From the [homepage](https://jamesvillanueva-dev.github.io/CSE-134-HW6/), they click the My Dashboard card under "Featured projects" (or Projects in the nav, then [My Dashboard](https://jamesvillanueva-dev.github.io/CSE-134-HW6/projects/my-dashboard/)). On that page, the Recent activity section lists the project's latest commits. The Show more commits button expands the list from 3 to 10, and each View commit link opens that commit on GitHub.

**Why the component is there.** The widget is on the project page because that's where someone goes for more specific details about a project. It isn't on the homepage, where it would be a random extra. Real commits show that the project exists and what I've worked on recently, and the links let them jump straight to the code.

**Which files do what.**
- Shared layout: `src/_includes/base.njk`, `src/_includes/header.njk`, `src/_includes/footer.njk`, and the nav links in `src/_data/nav.json`
- Page content: `src/index.njk`, `src/about.njk` and the other pages, plus one Markdown file per project in `src/projects/*.md`
- Project detail template: `src/_includes/project.njk` (it adds the Recent activity section only when a project has a `repo`)
- Component: `src/repo-activity.js` (the `<repo-activity>` element and the outside toggle), styled in `src/styles.css`

**Build time vs. in the browser.** When I push, GitHub Actions runs Eleventy, which turns my templates and Markdown files into finished HTML pages in `_site/`. Before any JavaScript runs, the My Dashboard page already has the project's description, stack, the Recent activity heading, and a fallback link to the commits on GitHub. When a visitor opens the page, `repo-activity.js` replaces that link with the live widget, calls the GitHub API with `fetch()` (`loadCommits()`, line 152), and builds the commit list. The Show more commits choice is saved in localStorage. The GitHub request is the only part that depends on the network after the page loads.

### 2. Testing and failure recovery

I tested this on the deployed [My Dashboard page](https://jamesvillanueva-dev.github.io/CSE-134-HW6/projects/my-dashboard/).

**When it works.** The Recent activity list showed the 3 latest commits, each with a date and a View commit link. The newest was "feat: added morning brief widget" from Aug 15, 2026. The status said "Showing the 3 most recent commits." Pressing Show more commits expanded the list to 10.

**When the request is blocked.** With the page loaded, I set DevTools → Network to Offline and pressed the widget's Refresh button. My first try still showed commits. The Network panel showed why: the request was served from "(disk cache)", because GitHub's response lets the browser reuse it for 60 seconds.

![DevTools Network panel showing the GitHub request served from the disk cache](docs/offline-cached.png)

*My first try offline: the commits still showed because the browser reused its saved copy.*

To fix that, I added `cache: "no-cache"` to the `fetch()` options (`src/repo-activity.js` line 182, commit `941fe9f`), so every request checks with GitHub. After that, going offline showed "Couldn't load recent commits. Check your connection and press Try again." The button changed to Try again, and the last three commits stayed on screen. The nav and the rest of the page kept working.

![Recent activity section showing the error message, the Try again button and the last three commits](docs/offline-error.png)

*Offline after the fix: the error message, the Try again button, and the last commits still on screen.*

**When I unblocked it and retried.** I switched back to No throttling and pressed Try again. The commits loaded again, the status went back to "Showing the 3 most recent commits." and the button went back to Refresh, all without reloading the page.

![Recent activity section after a successful retry, with three commits and the Refresh button](docs/retry-success.png)

*Back online: Try again loaded the commits without reloading the page.*

**With JavaScript disabled.** Every page, the nav, and the project's description and stack were still readable. The widget showed the fallback link "See recent commits on GitHub" instead, and the Show more commits button stayed hidden.

**Where this is in the code.**
- `src/repo-activity.js`:
  - `loadCommits()` sends the request (line 152)
  - the button gets `aria-disabled` while loading (line 170)
  - the `response.ok` check (line 188)
  - the `catch` block (line 216), with specific messages for 403 and 404 (lines 223–226)
  - the button changes to "Try again" (line 230)
- `src/_includes/project.njk`:
  - the toggle starts hidden (line 47)
  - the fallback link is inside `<repo-activity>` (lines 50–51)

### 3. Technical explanation: B. Fetch and error handling

`fetch()` only rejects, which sends my code to `catch`, when there's no response at all, like being offline or a timeout. A 404 is different. It's still an HTTP response, so the promise resolves, but with `response.ok === false`.

That's why my component checks `response.ok` itself (`src/repo-activity.js` line 188). If it's false, the code throws an error carrying the status, which sends it to the same `catch` block (line 216). For a 404, the visitor sees "GitHub couldn't find this repository. It may have been renamed, moved or made private." (line 225) and the Try again button.

**How I verified it.** In DevTools → Elements, I changed the `repo` attribute on `<repo-activity>` to a repo that doesn't exist and pressed Refresh. I saw the 404 in the Network panel and that message on the page.

![The widget showing the 404 message after changing the repo attribute to a repo that doesn't exist](docs/not-found.png)

*Changing the repo attribute to a repo that doesn't exist: the 404 message and Try again, with the last commits still on screen.*

### 4. Changed requirement: A. The API is frequently unavailable

**Design decision.** If GitHub can't be reached, visitors should still see recent commits, clearly labeled as possibly out of date, instead of only an error.

**Technical approach.** In `src/repo-activity.js`, after each successful load, I'd save the commit list and a timestamp to localStorage, for example under the key `hw6-repo-activity-cache`. When a request fails and there's saved data, I'd show it with a status like "Showing saved commits from Dec 11, 3:44 PM. GitHub couldn't be reached." and keep the Try again button. The plain error would only show if nothing is saved. I'd read and write the cache inside `try`/`catch`, like the existing preference code.

**Tradeoff.** The saved list can be stale, and it only helps visitors who loaded the page successfully before. Fetching the commits at build time in an Eleventy data file would help everyone, but it would only update on each deploy.

**How I'd test it.** I'd load the page once online, go offline, reload the widget, and check that the saved list appears with the timestamp label. Then I'd clear localStorage and check that the plain error shows. I'd also test with storage blocked.

### 5. AI code review

I asked an AI assistant (Claude, in an incognito chat so it only saw this code) to review `readCommit()` from `src/repo-activity.js` (line 39), using the assignment's prompt.

![The AI's maintainability review of my readCommit() function, part 1: my prompt and its main suggestion](docs/ai-review.png)
![The AI's review, part 2: benefit, tradeoff and suggested tests](docs/ai-review-2.png)
![The AI's review, part 3: context that would change its advice](docs/ai-review-3.png)

**What it recommended.** It said the function is already easy to maintain because each rule (message, date, URL) is its own early-return block, so changing one rule can't break the others. It suggested making rejections explain themselves: move the logic into a `checkCommit()` that returns a reason like `"url-invalid"` or `"date-invalid"`, and keep `readCommit()` as a thin wrapper so the code that calls it doesn't change.

**Checking it against my code.**
- Supports it: my checks are separate blocks (line 39 onward). The AI asked whether callers silently filter out `null`, and mine does: `.map(readCommit).filter((commit) => commit !== null)` (lines 202–203). So a commit that fails a check disappears and nothing records why. Visitors only see an error when every commit fails (lines 206–207).
- Its test cases are accurate: they match how my current function behaves. A valid commit passes, all seven broken ones return `null`, and its point that the second `.trim()` removes a Windows `\r` is correct.
- Contradicts it: it called the change "mechanical," and its tests import `readCommit` from `./readCommit.js`. That doesn't work in my project as it is. The function lives inside `repo-activity.js`, which is loaded as a plain script, not a module (`src/_includes/project.njk` line 55), and it registers the custom element as soon as it loads (line 291). My `package.json` also has no test runner.

**My decision: revise.** I'd keep the idea of naming the reason, but use it for developers instead of adding a new contract the rest of the component depends on. `loadCommits()` would log each skipped commit's reason with `console.warn`, so anyone debugging a missing commit can see why in the console, while visitors see exactly what they see now.

**What I'd test first.** Before changing anything, I'd move `readCommit()` into its own small module file and run the AI's `readCommit` tests with Node's built-in test runner (`node --test`) to lock in the current behavior. Then I'd add `checkCommit()` and run the same tests again, plus its reason checks. Finally, I'd load the My Dashboard page to confirm the commit list, the toggle, and the error and retry behavior are unchanged, and that the console shows a warning when a commit is skipped.

## Extra credit: Project explorer

Live: [https://jamesvillanueva-dev.github.io/CSE-134-HW6/explore/](https://jamesvillanueva-dev.github.io/CSE-134-HW6/explore/)

The Project explorer is one page at `/explore/` (`src/explore.njk`, script `src/explore.js`). It finds the projects that use a given technology. The page has two views: a form, and a result view such as "Projects using Clerk (2)", which shows a linked card for each match or "No projects use Python yet." The Projects page links to it ("Find projects by technology →"). It isn't in the nav.

How the pieces fit:
- Eleventy builds `/projects.json` from my project entries (`src/projects-json.njk`). Its `url` values already include the GitHub Pages path prefix. `explore.js` loads it with the relative path `../projects.json`.
- Two filters in `eleventy.config.js`, `techNames` and `allTechNames`, remove notes in parentheses from the `stack` items, so "Clerk (authentication)" matches "Clerk". The same names fill the suggestions under the text box (`<datalist>`).
- Every result has its own URL, like `/explore/?topic=React`. It still works when pasted into a new tab or refreshed, and Back and Forward move between the two views.

The submit handler is in `src/explore.js` at line 125 (`form.addEventListener("submit", ...)`). It calls `event.preventDefault()` (line 127) and trims the value (line 129). It disables the button and shows "Searching…" (lines 132–133). Then it sends the POST with `fetch()` (lines 136–141):
- `method: "POST"`: line 137
- `headers: { "Content-Type": "application/json" }`: line 138
- `body: JSON.stringify({ inputs: { topic: topic } })`: line 139

Next it checks the status:
- 400: it shows the service's `error` message (lines 145–153).
- Any other status that isn't OK: it throws an error (lines 156–158).
- 200: it reads the JSON and checks that `inputs.topic` is non-empty text (lines 161–166).

The `catch` block (lines 178–189) shows a connection message when there was no response at all, and a general message for anything else. `finally` (lines 190–198) always turns the button back on, so the visitor can try again.

The code that updates the result view:
- `renderResults()` (lines 87–102):
  - keeps the projects that use the technology; `usesTechnology()` (line 67) ignores upper and lower case
  - sets the heading to `Projects using <topic> (<count>)`
  - rebuilds the list with `replaceChildren()` and `createProjectItem()` (lines 105–123)
  - shows either the list or the no-match message
  - only uses `createElement` and `textContent`, so typed text is never run as HTML
- `showResultView()` (lines 79–83) hides the form and shows the results.
- The submit handler calls both with the topic the service sent back (lines 169–171). Then `history.pushState()` changes the URL to `?topic=<value>` (line 175), and focus moves to the results heading (line 177).
- `showViewFromUrl()` (lines 204–235) shows the right view for the current URL, with no POST. It runs when the page loads (line 251) and on Back and Forward (`popstate`, lines 238–240).
- "Change technology" (lines 244–249) goes back to the form with the last technology still filled in.

**What would happen if I removed `preventDefault()`?** The browser would do a normal form submission and reload the page with the input in the query string, cancelling the fetch so the POST might never be sent and losing the JavaScript view state.

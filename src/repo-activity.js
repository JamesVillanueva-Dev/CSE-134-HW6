// <repo-activity repo="owner/name">: the latest commits from a project's
// GitHub repository, plus the "Show more commits" toggle outside it. The HTML
// holds a plain link to the commits on GitHub as the no-JavaScript fallback;
// the component replaces it with the live list.

const API_ROOT = "https://api.github.com/repos/";

// Commits requested from GitHub (newest first), and the most ever shown.
const MAX_COMMITS = 10;

const COLLAPSED_COUNT = 3;

// A different key from the other scripts', so the settings never overwrite
// each other.
const VIEW_KEY = "hw6-repo-activity-view";

// The repo attribute goes into a URL, so it must be exactly "owner/name".
const REPO_PATTERN = /^[\w.-]+\/[\w.-]+$/;

// Created once and reused. It shows dates in the visitor's time zone, like
// GitHub does.
const DATE_FORMAT = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

const LOADING_MESSAGE = "Loading recent commits…";
const ERROR_MESSAGE =
  "Couldn't load recent commits. Check your connection and press Try again.";
const RATE_LIMIT_MESSAGE =
  "GitHub's hourly limit on requests from your network has been reached. Please try again later.";
const NOT_FOUND_MESSAGE =
  "GitHub couldn't find this repository. It may have been renamed, moved or made private.";

// Checks one commit from GitHub's response and returns { message, date, url },
// or null so loadCommits() skips it. Data from another site is never trusted
// as is.
function readCommit(item) {
  const message = item?.commit?.message;
  const dateText = item?.commit?.author?.date;
  const url = item?.html_url;

  // Only the first line is shown: by convention it's the commit's summary.
  if (typeof message !== "string") {
    return null;
  }
  const firstLine = message.trim().split("\n")[0].trim();
  if (firstLine === "") {
    return null;
  }

  // new Date() doesn't throw on bad input; it returns an Invalid Date. The
  // typeof check comes first because new Date(null) would become 1970.
  if (typeof dateText !== "string") {
    return null;
  }
  const date = new Date(dateText);
  if (Number.isNaN(date.getTime())) {
    return null;
  }

  // Only links to github.com, so a "javascript:" URL can't become a link.
  // The trailing "/" rejects look-alikes like "https://github.com.example.com".
  if (typeof url !== "string" || !url.startsWith("https://github.com/")) {
    return null;
  }

  return { message: firstLine, date: date, url: url };
}

class RepoActivity extends HTMLElement {
  // "expanded" is set by the "Show more commits" toggle outside the component.
  static observedAttributes = ["expanded"];

  constructor() {
    super();

    // Extra clicks are ignored while a request is running.
    this.isLoading = false;
    this.isBuilt = false;

    // The last commits that loaded. Kept so "expanded" can redraw without a
    // new request, and so the list stays on screen if a later request fails.
    this.commits = [];

    // True only while the status line shows the count, so toggling
    // "expanded" doesn't overwrite a loading or error message.
    this.statusShowsCount = false;
  }

  // Runs again if the element is moved, so the interface is only built once.
  connectedCallback() {
    if (this.isBuilt) {
      return;
    }
    this.isBuilt = true;

    // Remove the fallback link.
    this.replaceChildren();

    // Built with createElement and textContent, never innerHTML, so commit
    // messages from GitHub can't run as HTML. The list stays hidden until the
    // first commits arrive.
    this.list = document.createElement("ol");
    this.list.hidden = true;

    this.refreshButton = document.createElement("button");
    this.refreshButton.type = "button";
    this.refreshButton.textContent = "Refresh";

    this.statusParagraph = document.createElement("p");
    this.statusParagraph.setAttribute("role", "status");

    this.refreshButton.addEventListener("click", () => {
      this.loadCommits();
    });

    this.appendChild(this.list);
    this.appendChild(this.refreshButton);
    this.appendChild(this.statusParagraph);

    this.loadCommits();
  }

  attributeChangedCallback(name, oldValue, newValue) {
    if (name === "expanded") {
      this.updateExpandedView();
    }
  }

  // Redraws from this.commits, so it never sends a new request.
  updateExpandedView() {
    // With <repo-activity expanded> in the HTML, this runs before
    // connectedCallback has built the list; the first load draws it.
    if (!this.list) {
      return;
    }

    this.renderList();

    if (this.statusShowsCount) {
      this.showCountStatus();
    }
  }

  visibleCount() {
    const limit = this.hasAttribute("expanded") ? MAX_COMMITS : COLLAPSED_COUNT;
    return Math.min(limit, this.commits.length);
  }

  async loadCommits() {
    if (this.isLoading) {
      return;
    }

    const repo = this.getAttribute("repo") ?? "";
    if (!REPO_PATTERN.test(repo)) {
      console.error(`<repo-activity> needs repo="owner/name", but got "${repo}".`);
      this.statusParagraph.textContent =
        "This list doesn't say which GitHub repository to show.";
      return;
    }

    // Set before any await, so a second click is already ignored.
    this.isLoading = true;
    this.statusShowsCount = false;

    // aria-disabled instead of disabled, so the button keeps keyboard focus.
    this.refreshButton.setAttribute("aria-disabled", "true");
    this.statusParagraph.textContent = LOADING_MESSAGE;

    try {
      // No token: the repo is public, and a token in a web page would be
      // visible to everyone. GitHub lets browsers reuse a response for 60
      // seconds, so "no-cache" makes Refresh really check with GitHub.
      const response = await fetch(
        `${API_ROOT}${repo}/commits?per_page=${MAX_COMMITS}`,
        {
          headers: { Accept: "application/vnd.github+json" },
          signal: AbortSignal.timeout(10000),
          cache: "no-cache",
        }
      );

      // fetch() doesn't reject on HTTP errors, so check the status and keep
      // it on the error for "catch" to pick the message.
      if (!response.ok) {
        const error = new Error(`HTTP status ${response.status}`);
        error.status = response.status;
        throw error;
      }

      const data = await response.json();

      if (!Array.isArray(data)) {
        throw new Error("The response isn't a list of commits.");
      }

      // Items that fail readCommit()'s checks are skipped.
      const commits = data
        .map(readCommit)
        .filter((commit) => commit !== null)
        .slice(0, MAX_COMMITS);

      if (commits.length === 0) {
        throw new Error("The response has no commits that can be shown.");
      }

      this.commits = commits;
      this.renderList();

      this.statusShowsCount = true;
      this.showCountStatus();
      this.refreshButton.textContent = "Refresh";
    } catch (error) {
      // The last list that loaded stays on screen.
      console.error("Couldn't load commits from GitHub:", error);

      // GitHub uses 403 and 429 for its rate limit (60 requests an hour per
      // network without a login), and 404 for a repo that doesn't exist.
      let message = ERROR_MESSAGE;
      if (error.status === 403 || error.status === 429) {
        message = RATE_LIMIT_MESSAGE;
      } else if (error.status === 404) {
        message = NOT_FOUND_MESSAGE;
      }
      this.statusParagraph.textContent = message;

      this.refreshButton.textContent = "Try again";
    } finally {
      this.isLoading = false;
      this.refreshButton.removeAttribute("aria-disabled");
    }
  }

  renderList() {
    this.list.replaceChildren();

    const shownCommits = this.commits.slice(0, this.visibleCount());
    for (const commit of shownCommits) {
      this.list.appendChild(this.createCommitItem(commit));
    }

    this.list.hidden = shownCommits.length === 0;
  }

  // <li>
  //   <p class="commit-message">feat: added morning brief widget</p>
  //   <p class="commit-details"><time datetime="...">Aug 15, 2026</time> <a>View commit</a></p>
  // </li>
  createCommitItem(commit) {
    const item = document.createElement("li");

    const message = document.createElement("p");
    message.className = "commit-message";
    message.textContent = commit.message;

    const details = document.createElement("p");
    details.className = "commit-details";

    const time = document.createElement("time");
    time.setAttribute("datetime", commit.date.toISOString());
    time.textContent = DATE_FORMAT.format(commit.date);

    // Every link reads "View commit", so aria-label adds the message to tell
    // them apart. It starts with the visible words, so voice control users
    // can still say "click View commit".
    const link = document.createElement("a");
    link.href = commit.url;
    link.textContent = "View commit";
    link.setAttribute("aria-label", `View commit: ${commit.message}`);

    details.appendChild(time);
    details.appendChild(link);
    item.appendChild(message);
    item.appendChild(details);
    return item;
  }

  showCountStatus() {
    const count = this.visibleCount();
    if (count === 1) {
      this.statusParagraph.textContent = "Showing the most recent commit.";
    } else {
      this.statusParagraph.textContent = `Showing the ${count} most recent commits.`;
    }
  }
}

customElements.define("repo-activity", RepoActivity);

// The "Show more commits" toggle sets the component's observed "expanded"
// attribute and remembers the choice in localStorage.
const activityToggle = document.getElementById("activity-toggle");
const repoActivity = document.querySelector("repo-activity");

if (activityToggle && repoActivity) {
  // Hidden in the HTML, so it never shows when JavaScript is off.
  activityToggle.hidden = false;

  let view = "collapsed";

  // localStorage can throw when storage is blocked. Values other than the
  // two known ones are ignored.
  try {
    const savedView = localStorage.getItem(VIEW_KEY);

    if (savedView === "expanded" || savedView === "collapsed") {
      view = savedView;
    }
  } catch (error) {
    // Storage unavailable: start collapsed.
  }

  repoActivity.toggleAttribute("expanded", view === "expanded");

  activityToggle.setAttribute(
    "aria-pressed",
    String(repoActivity.hasAttribute("expanded"))
  );

  activityToggle.addEventListener("click", () => {
    const isExpanded = repoActivity.toggleAttribute("expanded");

    activityToggle.setAttribute("aria-pressed", String(isExpanded));

    // Apply first, then save, so the toggle still works if storage is
    // blocked; the choice just isn't remembered.
    try {
      localStorage.setItem(VIEW_KEY, isExpanded ? "expanded" : "collapsed");
    } catch (error) {
      console.warn("Couldn't save the commit list preference:", error);
    }
  });
}

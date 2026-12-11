// repo-activity.js: the <repo-activity> Web Component (Homework 6, Part 3).
//
// Shows the latest commits from a project's GitHub repository. A visitor
// (for example a recruiter) reading a project page can see that the
// project is real, that it's still being worked on, and what changed
// most recently.
//
// Loaded only on project pages that have a GitHub repo. The template
// src/_includes/project.njk renders the "Recent activity" section with a
// <script src="/repo-activity.js" defer> tag inside it, so pages without
// a repo never download this file. "defer" runs the file once the whole
// page has been parsed, so every element it looks for already exists.
//
// In the HTML, the element has one attribute, repo="owner/name", and a
// plain link to the repo's commit history on GitHub inside it. That link
// is the fallback: with JavaScript off, it's what visitors get. When this
// script runs, the component removes the link and builds the live
// interface (a list of commits, a Refresh button and a status line),
// then loads the commits from GitHub's API with fetch(), without
// reloading the page.
//
// Same patterns as fact-panel.js (Homework 5): no Shadow DOM, elements
// built with createElement and textContent, colors from custom properties
// (--repo-activity-*) set in styles.css, and a button outside the
// component ("Show more commits", section 4) that changes an observed
// attribute and remembers the choice with localStorage.

// ---------------------------------------------------------------------
// 1. Settings
// ---------------------------------------------------------------------

// GitHub's REST API. A repo's commits are at
// https://api.github.com/repos/<owner>/<name>/commits.
const API_ROOT = "https://api.github.com/repos/";

// How many commits to ask GitHub for. That's also the most the list
// ever shows (when it's expanded). GitHub sends the newest first.
const MAX_COMMITS = 10;

// How many commits the list shows when it isn't expanded.
const COLLAPSED_COUNT = 3;

// The localStorage key the "Show more commits" setting is saved under
// (see section 4). The saved value is always "expanded" or "collapsed".
// The name is different from theme.js's "portfolio-theme" and
// fact-panel.js's "hw5-fact-panel-mode", so the settings never
// overwrite each other.
const VIEW_KEY = "hw6-repo-activity-view";

// The shape the repo attribute must have: "owner/name". A regular
// expression: ^ and $ mean the whole value must match. [\w.-]+ means one
// or more letters, digits, underscores, dots or hyphens (the characters
// GitHub allows in names), then a "/", then the same again. The value is
// put into a URL, so it's checked first.
const REPO_PATTERN = /^[\w.-]+\/[\w.-]+$/;

// Turns a date into text like "Aug 15, 2026". Intl.DateTimeFormat is
// built into the browser. It's created once here and reused for every
// commit. It shows the date in the visitor's own time zone, like
// GitHub does.
const DATE_FORMAT = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

// Messages for the status line. The three failure messages are picked
// in loadCommits() (section 3), based on what went wrong.
const LOADING_MESSAGE = "Loading recent commits…";
const ERROR_MESSAGE =
  "Couldn't load recent commits. Check your connection and press Try again.";
const RATE_LIMIT_MESSAGE =
  "GitHub's hourly limit on requests from your network has been reached. Please try again later.";
const NOT_FOUND_MESSAGE =
  "GitHub couldn't find this repository. It may have been renamed, moved or made private.";

// ---------------------------------------------------------------------
// 2. Checking one commit from GitHub's answer
// ---------------------------------------------------------------------

// GitHub sends a lot of data for each commit. The list only needs three
// things: the message, the date, and the address of the commit's page.
// This function takes one item, checks those three, and returns them as
// { message, date, url }. If anything is missing or the wrong type, it
// returns null, and loadCommits() skips that item. Data from another
// website is checked before it's used, never trusted as it is.
function readCommit(item) {
  // ?. (optional chaining) gives undefined instead of crashing when a
  // part along the way (item, item.commit, ...) is null or missing.
  const message = item?.commit?.message;
  const dateText = item?.commit?.author?.date;
  const url = item?.html_url;

  // 1. The message must be a string. Only its first line is shown: by
  //    convention that's the commit's one-line summary, and any lines
  //    after it are a longer description. trim() removes spaces and
  //    blank lines from both ends first, so the first line is real text.
  //    A message that's empty after that is skipped.
  if (typeof message !== "string") {
    return null;
  }
  const firstLine = message.trim().split("\n")[0].trim();
  if (firstLine === "") {
    return null;
  }

  // 2. The date must be a string that turns into a real date. new Date()
  //    doesn't throw on nonsense like "banana"; it makes an "Invalid
  //    Date" whose getTime() is NaN (not a number), so check for that.
  //    The typeof check comes first because new Date(null) would
  //    quietly become January 1, 1970.
  if (typeof dateText !== "string") {
    return null;
  }
  const date = new Date(dateText);
  if (Number.isNaN(date.getTime())) {
    return null;
  }

  // 3. The link must go to a page on github.com. This stops anything
  //    else, like a "javascript:" address, from becoming a link on the
  //    page. The "/" at the end of the check matters: it rejects look-alikes
  //    such as "https://github.com.example.com/".
  if (typeof url !== "string" || !url.startsWith("https://github.com/")) {
    return null;
  }

  return { message: firstLine, date: date, url: url };
}

// ---------------------------------------------------------------------
// 3. The component class
// ---------------------------------------------------------------------

// "extends HTMLElement" makes RepoActivity a new kind of HTML element.
// It gets everything a normal element has (appendChild, getAttribute,
// hasAttribute...) and adds the methods below.
class RepoActivity extends HTMLElement {
  // The browser only calls attributeChangedCallback() for attributes
  // listed here. "expanded" is set and removed by the "Show more commits"
  // button outside the component (section 4).
  static observedAttributes = ["expanded"];

  // Runs when a RepoActivity is created, before it's on the page. Only
  // set up starting values here; building the interface waits for
  // connectedCallback().
  constructor() {
    // super() runs HTMLElement's constructor first. It's required in
    // any class that extends another one, before "this" can be used.
    super();

    // True while a request to GitHub is waiting for an answer. Used to
    // ignore extra clicks so only one request runs at a time.
    this.isLoading = false;

    // Becomes true once the interface is built (see connectedCallback).
    this.isBuilt = false;

    // The commits from the last request that worked, as
    // { message, date, url } objects, newest first. They're kept so that
    // a change to "expanded" can redraw the list without asking GitHub
    // again, and so the list stays on screen if a later request fails.
    this.commits = [];

    // True while the status line says how many commits are showing
    // ("Showing the 3 most recent commits."). It's false while loading
    // and after a failure, so pressing "Show more commits" then doesn't
    // replace the loading or error message.
    this.statusShowsCount = false;
  }

  // Runs every time the element is added to the page. That can happen
  // more than once (for example if the element is moved), so the
  // isBuilt flag makes sure the interface is only built the first time.
  connectedCallback() {
    if (this.isBuilt) {
      return; // already built: stop here so nothing gets duplicated
    }
    this.isBuilt = true;

    // Remove the fallback link that's inside the element in the HTML.
    // replaceChildren() with nothing in the parentheses removes every
    // child. That link is for visitors without JavaScript; the live
    // interface built below takes its place.
    this.replaceChildren();

    // Build each piece with document.createElement() and set text with
    // textContent. textContent treats the value as plain text, never as
    // HTML, which is why innerHTML isn't used anywhere. That matters
    // here: commit messages come from another website, and with
    // textContent any "<tags>" in them just show up as text.

    // The list of commits. <ol> (ordered list) because the order means
    // something: number 1 is the newest. Saved on "this" because
    // renderList() fills it. It starts hidden, so no empty list shows
    // while the first request is loading.
    this.list = document.createElement("ol");
    this.list.hidden = true;

    // The control. type="button" means it never tries to submit a form.
    // A native <button> already works with the keyboard: Tab to reach
    // it, then Enter or Space to press it. Saved on "this" because
    // loadCommits() changes its text and its aria-disabled attribute.
    this.refreshButton = document.createElement("button");
    this.refreshButton.type = "button";
    this.refreshButton.textContent = "Refresh";

    // Status line for the loading, success and error messages.
    // role="status" makes it a polite live region: when its text
    // changes, screen readers read the new text out without moving the
    // user's focus. loadCommits() fills it in (see the end of this
    // method).
    this.statusParagraph = document.createElement("p");
    this.statusParagraph.setAttribute("role", "status");

    // When the button is clicked (or pressed with Enter/Space), load the
    // commits again. An arrow function is used so "this" still means the
    // component inside it (a regular function would get the button).
    this.refreshButton.addEventListener("click", () => {
      this.loadCommits();
    });

    // appendChild() adds each element as the last child of this
    // <repo-activity>, so they appear in this order on the page.
    this.appendChild(this.list);
    this.appendChild(this.refreshButton);
    this.appendChild(this.statusParagraph);

    // Load the commits right away, so the visitor doesn't have to press
    // anything to see them.
    this.loadCommits();
  }

  // Runs when an attribute listed in observedAttributes is added,
  // removed or changed. The browser passes in the attribute's name, its
  // old value and its new value (null means "not present").
  attributeChangedCallback(name, oldValue, newValue) {
    if (name === "expanded") {
      this.updateExpandedView();
    }
  }

  // Shows 3 or all of the commits to match the "expanded" attribute. It
  // redraws from this.commits, the data that's already here, so it never
  // sends a new request to GitHub.
  updateExpandedView() {
    // If the HTML already had <repo-activity expanded>, this runs (from
    // attributeChangedCallback) BEFORE connectedCallback has built
    // anything, so there's no list yet. Stop here; connectedCallback
    // loads the commits, and that draws the list with the right count.
    if (!this.list) {
      return;
    }

    this.renderList();

    // Update "Showing the 3/10 most recent commits." to the new count,
    // but leave a loading or error message alone.
    if (this.statusShowsCount) {
      this.showCountStatus();
    }
  }

  // How many commits to show right now: up to 10 (MAX_COMMITS) when the
  // "expanded" attribute is there, otherwise 3 (COLLAPSED_COUNT).
  // Math.min() picks the smaller number, so a repo with fewer commits
  // than that just shows all of them.
  visibleCount() {
    const limit = this.hasAttribute("expanded") ? MAX_COMMITS : COLLAPSED_COUNT;
    return Math.min(limit, this.commits.length);
  }

  // Asks GitHub for the repo's latest commits and shows them.
  //
  // "async" lets this method use "await", which pauses the method until
  // a slow step (like the network request) finishes, without freezing
  // the page. Everything that can fail is inside "try"; if any step
  // throws an error, the code jumps straight to "catch".
  async loadCommits() {
    // A request is already running: ignore this click.
    if (this.isLoading) {
      return;
    }

    // Which repo to load, from the repo attribute (for example
    // "JamesVillanueva-Dev/my-dashboard"). ?? "" turns a missing
    // attribute (null) into an empty string. If it isn't "owner/name",
    // there's nothing sensible to ask GitHub for, so stop with a message.
    const repo = this.getAttribute("repo") ?? "";
    if (!REPO_PATTERN.test(repo)) {
      console.error(`<repo-activity> needs repo="owner/name", but got "${repo}".`);
      this.statusParagraph.textContent =
        "This list doesn't say which GitHub repository to show.";
      return;
    }

    // Start of the request. isLoading is set right away (before any
    // await), so a second click a moment later is already ignored.
    this.isLoading = true;
    this.statusShowsCount = false;

    // aria-disabled="true" tells screen readers the button is
    // unavailable, and styles.css greys it out. Unlike the disabled
    // property, it doesn't take keyboard focus off the button, so a
    // keyboard user stays where they were. The click itself is ignored
    // by the isLoading check above.
    this.refreshButton.setAttribute("aria-disabled", "true");
    this.statusParagraph.textContent = LOADING_MESSAGE;

    // Any commits from an earlier request stay on screen while this one
    // loads, and stay there if it fails.

    try {
      // fetch() sends the request. await waits for the response headers.
      // - per_page=10 asks for the 10 newest commits (GitHub's default
      //   is 30).
      // - headers: Accept is the media type GitHub's docs recommend for
      //   its REST API; it answers with JSON.
      // - signal: AbortSignal.timeout(10000) cancels the request if it
      //   takes longer than 10,000 ms (10 seconds), which throws an error.
      // If the network is down, fetch() itself throws an error.
      // No login or token: this is a public repo, and a token in a public
      // web page would be visible to everyone.
      const response = await fetch(
        `${API_ROOT}${repo}/commits?per_page=${MAX_COMMITS}`,
        {
          headers: { Accept: "application/vnd.github+json" },
          signal: AbortSignal.timeout(10000),
          cache: "no-cache",
        }
      );

      // response.ok is true only for HTTP statuses 200-299. A 403 or 404
      // doesn't make fetch() throw, so check it and throw our own error.
      // The status number is saved on the error, so "catch" below can
      // pick the right message for the visitor.
      if (!response.ok) {
        const error = new Error(`HTTP status ${response.status}`);
        error.status = response.status;
        throw error;
      }

      // Read the body and turn the JSON text into a JavaScript value.
      // If the body isn't valid JSON, response.json() throws an error.
      const data = await response.json();

      // GitHub answers with an array (a list) of commits. Anything else
      // means something went wrong, so don't try to read it.
      if (!Array.isArray(data)) {
        throw new Error("The response isn't a list of commits.");
      }

      // Check every item with readCommit() (section 2).
      // - map() runs readCommit on each item and makes a new array of
      //   the results: a { message, date, url } object, or null.
      // - filter() keeps only the results that aren't null, so items
      //   that failed the checks are skipped.
      // - slice(0, MAX_COMMITS) keeps at most 10, in case GitHub ever
      //   sends more than were asked for.
      const commits = data
        .map(readCommit)
        .filter((commit) => commit !== null)
        .slice(0, MAX_COMMITS);

      // No item passed the checks: there's nothing to show, so treat it
      // as a failure like any other.
      if (commits.length === 0) {
        throw new Error("The response has no commits that can be shown.");
      }

      // Success: keep the new commits and draw the list. renderList()
      // uses textContent, so the commit messages are shown as plain
      // text, never run as HTML.
      this.commits = commits;
      this.renderList();

      // Replace any old error message, and change "Try again" back.
      this.statusShowsCount = true;
      this.showCountStatus();
      this.refreshButton.textContent = "Refresh";
    } catch (error) {
      // Any failure lands here: no network, timeout, bad HTTP status,
      // invalid JSON, or no usable commits. The last list that loaded
      // stays on screen, because renderList() never ran.

      // Log the details for the developer (visible in the console).
      console.error("Couldn't load commits from GitHub:", error);

      // Tell the visitor in plain words. error.status is only set for
      // the HTTP errors above (it's undefined for the others).
      // - 403 (and 429, which GitHub also uses) means GitHub's rate limit:
      //   without a login, each network may make 60 requests an hour.
      // - 404 means GitHub has no public repo with that name.
      // - Anything else gets the general message.
      let message = ERROR_MESSAGE;
      if (error.status === 403 || error.status === 429) {
        message = RATE_LIMIT_MESSAGE;
      } else if (error.status === 404) {
        message = NOT_FOUND_MESSAGE;
      }
      this.statusParagraph.textContent = message;

      // Offer a retry. It's the same button and does the same thing as
      // Refresh; the new label just says what it's for right now.
      this.refreshButton.textContent = "Try again";
    } finally {
      // "finally" runs after try OR catch, whichever happened, so the
      // button always becomes usable again after either outcome.
      this.isLoading = false;
      this.refreshButton.removeAttribute("aria-disabled");
    }
  }

  // Redraws the list from this.commits: 3 commits, or up to 10 when
  // "expanded" is on.
  renderList() {
    // Remove the old list items first (replaceChildren() with nothing in
    // the parentheses empties the list).
    this.list.replaceChildren();

    // slice(0, n) gives the first n commits, which are the newest.
    // for...of goes through them one at a time.
    const shownCommits = this.commits.slice(0, this.visibleCount());
    for (const commit of shownCommits) {
      this.list.appendChild(this.createCommitItem(commit));
    }

    // Show the list only if it has something in it.
    this.list.hidden = shownCommits.length === 0;
  }

  // Builds one <li> for the list. It looks like this:
  //   <li>
  //     <p class="commit-message">feat: added morning brief widget</p>
  //     <p class="commit-details">
  //       <time datetime="2026-08-15T17:52:12.000Z">Aug 15, 2026</time>
  //       <a href="https://github.com/..." aria-label="View commit: feat: ...">View commit</a>
  //     </p>
  //   </li>
  createCommitItem(commit) {
    const item = document.createElement("li");

    // The commit message's first line, as plain text.
    const message = document.createElement("p");
    message.className = "commit-message"; // hook for styles.css
    message.textContent = commit.message;

    // One line under it with the date and the link.
    const details = document.createElement("p");
    details.className = "commit-details";

    // <time> marks the text as a date. Its datetime attribute holds the
    // exact moment in a standard format computers can read
    // (toISOString() gives one, like "2026-08-15T17:52:12.000Z"), while
    // the visible text is the short, readable version.
    const time = document.createElement("time");
    time.setAttribute("datetime", commit.date.toISOString());
    time.textContent = DATE_FORMAT.format(commit.date);

    // Link to the commit's page on GitHub. readCommit() already checked
    // that the address starts with https://github.com/.
    // Every link's visible text is "View commit", so on their own (for
    // example in a screen reader's list of links) they'd all sound the
    // same. aria-label gives each one a full name that includes the
    // message: "View commit: feat: added morning brief widget". It starts
    // with the visible words, so someone using voice control can still
    // say "click View commit".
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

  // Sets the success message, for example "Showing the 3 most recent
  // commits." The number is how many are on screen, so it changes when
  // "expanded" does. One commit gets its own wording, so the sentence
  // still reads correctly.
  showCountStatus() {
    const count = this.visibleCount();
    if (count === 1) {
      this.statusParagraph.textContent = "Showing the most recent commit.";
    } else {
      this.statusParagraph.textContent = `Showing the ${count} most recent commits.`;
    }
  }
}

// Register the class under a tag name. Custom element names must
// contain a hyphen, which keeps them from clashing with built-in tags.
// From here on, every <repo-activity> on the page is a RepoActivity, and
// connectedCallback runs for the one already on the page.
customElements.define("repo-activity", RepoActivity);

// ---------------------------------------------------------------------
// 4. The "Show more commits" button (outside the component), saved with
//    localStorage
// ---------------------------------------------------------------------

const activityToggle = document.getElementById("activity-toggle");
const repoActivity = document.querySelector("repo-activity");

// Only set up the button if both elements are on this page.
if (activityToggle && repoActivity) {
  // The button starts with the hidden attribute in the HTML, so it never
  // shows when JavaScript is off (where it couldn't do anything).
  // JavaScript is running, so reveal it.
  activityToggle.hidden = false;

  // --- Restore the saved preference on page load ---

  // Start with the default: 3 commits. "let" (not const) because the
  // saved value may replace it below.
  let view = "collapsed";

  // localStorage can throw (for example when storage is blocked or in
  // some private modes), so reading it is wrapped in try/catch, like in
  // theme.js and fact-panel.js.
  try {
    // getItem() returns the saved string, or null if nothing was saved.
    const savedView = localStorage.getItem(VIEW_KEY);

    // Only accept the two values we know. null (nothing saved) or junk
    // like "banana" fails this check, so view stays "collapsed".
    if (savedView === "expanded" || savedView === "collapsed") {
      view = savedView;
    }
  } catch (error) {
    // Reading failed: keep the default, so the list starts collapsed.
  }

  // Apply the view the same way the button does: by setting or removing
  // the observed "expanded" attribute. The second argument "forces" the
  // result: true always adds the attribute, false always removes it. A
  // change runs the component's attributeChangedCallback. (The commits
  // are usually still loading at this point; when they arrive, the list
  // is drawn with the right count.)
  repoActivity.toggleAttribute("expanded", view === "expanded");

  // Now that the component is in its starting state, make aria-pressed
  // match it ("true" = showing more). String() turns true/false into
  // "true"/"false".
  activityToggle.setAttribute(
    "aria-pressed",
    String(repoActivity.hasAttribute("expanded"))
  );

  // --- Change and save the preference when the button is used ---

  activityToggle.addEventListener("click", () => {
    // toggleAttribute("expanded") adds the attribute if it's missing and
    // removes it if it's there. It returns true if the attribute is now
    // present, false if it was just removed. The change triggers the
    // component's attributeChangedCallback, which redraws the list.
    const isExpanded = repoActivity.toggleAttribute("expanded");

    // aria-pressed tells screen readers whether the toggle is on.
    activityToggle.setAttribute("aria-pressed", String(isExpanded));

    // Apply first (above), save second (here). Saving has its own
    // try/catch: if storage is blocked, the list has already changed on
    // this page; the choice just won't be remembered after a reload.
    // The ternary (condition ? a : b) turns true/false into the saved
    // words "expanded"/"collapsed".
    try {
      localStorage.setItem(VIEW_KEY, isExpanded ? "expanded" : "collapsed");
    } catch (error) {
      // console.warn (not error): the page still works, so it's only a
      // warning for the developer, visible in the console.
      console.warn("Couldn't save the commit list preference:", error);
    }
  });
}

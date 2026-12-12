// Project explorer: find my projects that use a given technology.
//
// The page has two views, the form and the results, and switches between
// them without reloading. Each result has its own URL (/explore/?topic=React),
// so it can be shared or refreshed, and Back and Forward move between views.
// A search is checked by the course's validation service before it's shown.

const VALIDATE_URL = "https://api.oq-134b.site/validate-inputs";

// Relative, so it works with or without the GitHub Pages path prefix.
// HtmlBasePlugin only rewrites URLs in HTML, not in JavaScript.
const PROJECTS_URL = "../projects.json";

const TIMEOUT_MS = 10000;

const CONNECTION_MESSAGE =
  "Couldn't reach the server. Check your connection, then press Show projects to try again.";
const GENERAL_MESSAGE =
  "Something went wrong with the search. Please press Show projects to try again.";
const PROJECTS_ERROR_MESSAGE =
  "Couldn't load the project list. Check your connection, then press Show projects to try again.";

const form = document.getElementById("explore-form");
const topicInput = document.getElementById("topic");
const submitButton = form.querySelector('button[type="submit"]');
const statusParagraph = document.getElementById("explore-status");
const resultsView = document.getElementById("results-view");
const resultsHeading = document.getElementById("results-heading");
const resultsList = document.getElementById("results-list");
const noResults = document.getElementById("no-results");
const changeTopicLink = document.getElementById("change-topic");

// Saved so the form view can restore it after a result changes the title.
const PAGE_TITLE = document.title;

// role="status" in the HTML announces each message. "is-error" marks errors
// with a red bar as well as color.
function setStatus(message, isError = false) {
  statusParagraph.textContent = message;
  statusParagraph.classList.toggle("is-error", isError);
}

// Cached after the first load, so Back, Forward and later searches don't
// download it again. If loading fails it stays null, and the next call
// tries again.
let projectList = null;

async function getProjects() {
  if (projectList === null) {
    const response = await fetch(PROJECTS_URL, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) {
      throw new Error(`projects.json: HTTP status ${response.status}`);
    }
    const data = await response.json();
    if (!Array.isArray(data)) {
      throw new Error("projects.json isn't a list.");
    }
    projectList = data;
  }
  return projectList;
}

// "technologies" has the notes in parentheses removed at build time, so
// "Clerk" matches "Clerk (authentication)". The match ignores case.
function usesTechnology(project, topic) {
  const wanted = topic.toLowerCase();
  return project.technologies.some((name) => name.toLowerCase() === wanted);
}

function showFormView() {
  form.hidden = false;
  resultsView.hidden = true;
  document.title = PAGE_TITLE;
  setStatus("");
}

function showResultView() {
  form.hidden = true;
  resultsView.hidden = false;
  setStatus("");
}

// Built with createElement and textContent, so the topic (typed, or taken
// from the URL) is always shown as text, never run as HTML.
function renderResults(topic, projects) {
  const matches = projects.filter((project) => usesTechnology(project, topic));

  resultsHeading.textContent = `Projects using ${topic} (${matches.length})`;

  resultsList.replaceChildren();
  for (const project of matches) {
    resultsList.appendChild(createProjectItem(project));
  }

  resultsList.hidden = matches.length === 0;
  noResults.hidden = matches.length > 0;
  noResults.textContent = `No projects use ${topic} yet.`;

  document.title = `Projects using ${topic} | James Villanueva`;
}

// Same card markup as the Projects page, so it gets the same styles.
function createProjectItem(project) {
  const item = document.createElement("li");
  const card = document.createElement("project-card");

  const heading = document.createElement("h3");
  const link = document.createElement("a");
  // Already includes the path prefix (added when projects.json was built).
  link.href = project.url;
  link.textContent = project.title;
  heading.appendChild(link);

  const summary = document.createElement("p");
  summary.textContent = project.summary;

  card.appendChild(heading);
  card.appendChild(summary);
  item.appendChild(card);
  return item;
}

form.addEventListener("submit", async (event) => {
  // Without this, the browser would reload the page and cancel the request.
  event.preventDefault();

  const topic = topicInput.value.trim();

  // Disabled while waiting, so a second click can't send a second request.
  submitButton.disabled = true;
  setStatus("Searching…");

  try {
    const response = await fetch(VALIDATE_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ inputs: { topic: topic } }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });

    // 400: the service explains why in "error". A body that isn't JSON
    // still gets a message.
    if (response.status === 400) {
      const problem = await response.json().catch(() => null);
      const reason =
        typeof problem?.error === "string"
          ? problem.error
          : "The technology wasn't accepted.";
      setStatus(`Couldn't search: ${reason} Enter a technology, then press Show projects.`, true);
      return;
    }

    // fetch() doesn't reject on other HTTP errors, so throw one.
    if (!response.ok) {
      throw new Error(`Validation service: HTTP status ${response.status}`);
    }

    // 200 echoes the validated inputs: {"inputs": {"topic": "React"}}.
    const data = await response.json();
    const validTopic = data?.inputs?.topic;
    if (typeof validTopic !== "string" || validTopic.trim() === "") {
      throw new Error("The response has no inputs.topic.");
    }
    const resultTopic = validTopic.trim();

    // Use the topic the service returned, not the raw text box value.
    const projects = await getProjects();
    renderResults(resultTopic, projects);
    showResultView();

    // A new history entry with the result's own URL, so Back returns to
    // the form.
    history.pushState(null, "", `?topic=${encodeURIComponent(resultTopic)}`);

    resultsHeading.focus();
  } catch (error) {
    // The form stays on screen with the text still in the box, so the
    // visitor can try again.
    console.error("The search failed:", error);

    // A TypeError means no response at all (for example offline);
    // TimeoutError comes from the timeout signal.
    if (error.name === "TypeError" || error.name === "TimeoutError") {
      setStatus(CONNECTION_MESSAGE, true);
    } else {
      setStatus(GENERAL_MESSAGE, true);
    }
  } finally {
    submitButton.disabled = false;

    // Disabling the clicked button moved focus to <body>. Put it back, so a
    // keyboard user can retry with one key press.
    if (document.activeElement === document.body) {
      submitButton.focus();
    }
  }
});

// Shows the view that matches the URL. There's no POST here: a ?topic= URL
// came from a search that was already validated. moveFocus is only true for
// Back and Forward; on page load the browser handles focus.
async function showViewFromUrl(moveFocus = false) {
  const params = new URLSearchParams(window.location.search);
  const topic = (params.get("topic") ?? "").trim();

  if (topic === "") {
    showFormView();
    if (moveFocus) {
      topicInput.focus();
    }
    return;
  }

  // Filled in, so going back to the form keeps the topic.
  topicInput.value = topic;

  // Hidden right away, so the form doesn't flash while the list loads.
  form.hidden = true;
  setStatus("Loading projects…");

  try {
    const projects = await getProjects();
    renderResults(topic, projects);
    showResultView();
    if (moveFocus) {
      resultsHeading.focus();
    }
  } catch (error) {
    console.error("Couldn't load projects.json:", error);
    showFormView();
    setStatus(PROJECTS_ERROR_MESSAGE, true);
  }
}

// The browser has already changed the URL when "popstate" fires.
window.addEventListener("popstate", () => {
  showViewFromUrl(true);
});

// The link's real href (/explore/) works without JavaScript. Here it adds a
// history entry instead of reloading, so Back returns to the result.
changeTopicLink.addEventListener("click", (event) => {
  event.preventDefault();
  history.pushState(null, "", window.location.pathname);
  showFormView();
  topicInput.focus();
});

showViewFromUrl();

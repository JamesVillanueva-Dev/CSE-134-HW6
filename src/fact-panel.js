// <fact-panel>: shows a random fact from the Useless Facts API, plus the
// "Compact view" toggle outside the component. There's no Shadow DOM, so
// styles.css styles it through the --fact-panel-* custom properties.

const API_URL = "https://uselessfacts.jsph.pl/api/v2/facts/random?language=en";

// A different key from theme.js, so the two settings never overwrite each
// other.
const MODE_KEY = "hw5-fact-panel-mode";

// Shown on page load, so the panel has content even if the API is down.
// Only the first one is used now; the others are left over from Part 1.
const SAMPLE_FACTS = [
  { text: "Octopuses have three hearts.", source: "sample data" },
  { text: "Bananas are berries, but strawberries aren't.", source: "sample data" },
  { text: "A group of flamingos is called a flamboyance.", source: "sample data" },
];

class FactPanel extends HTMLElement {
  static observedAttributes = ["compact"];

  constructor() {
    super();

    // Extra clicks are ignored while a request is running.
    this.isLoading = false;
    this.isBuilt = false;
  }

  // Runs again if the element is moved, so the interface is only built once.
  connectedCallback() {
    if (this.isBuilt) {
      return;
    }
    this.isBuilt = true;

    // Built with createElement and textContent, never innerHTML, so text from
    // the API can't run as HTML.
    const heading = document.createElement("h2");
    heading.textContent = "Random useless fact";

    this.factParagraph = document.createElement("p");
    this.factParagraph.className = "fact-text";

    this.sourceParagraph = document.createElement("p");
    this.sourceParagraph.className = "fact-source";

    this.fetchButton = document.createElement("button");
    this.fetchButton.type = "button";
    this.fetchButton.textContent = "Get a new fact";

    this.statusParagraph = document.createElement("p");
    this.statusParagraph.setAttribute("role", "status");

    this.fetchButton.addEventListener("click", () => {
      this.loadFact();
    });

    // Fill in the text before the live region is on the page, so screen
    // readers don't announce it on page load.
    this.showFact(SAMPLE_FACTS[0]);
    this.statusParagraph.textContent = "Showing a sample fact.";

    this.updateCompactView();

    this.appendChild(heading);
    this.appendChild(this.factParagraph);
    this.appendChild(this.sourceParagraph);
    this.appendChild(this.fetchButton);
    this.appendChild(this.statusParagraph);
  }

  attributeChangedCallback(name, oldValue, newValue) {
    if (name === "compact") {
      this.updateCompactView();
    }
  }

  updateCompactView() {
    // With <fact-panel compact> in the HTML, this runs before
    // connectedCallback has built anything; connectedCallback calls it again.
    if (!this.sourceParagraph) {
      return;
    }

    this.sourceParagraph.hidden = this.hasAttribute("compact");
  }

  async loadFact() {
    if (this.isLoading) {
      return;
    }

    // Set before any await, so a second click is already ignored.
    this.isLoading = true;

    // aria-disabled instead of disabled, so the button keeps keyboard focus.
    this.fetchButton.setAttribute("aria-disabled", "true");
    this.statusParagraph.textContent = "Loading a new fact…";

    try {
      const response = await fetch(API_URL, {
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(10000),
      });

      // fetch() doesn't reject on HTTP errors like 404 or 500.
      if (!response.ok) {
        throw new Error(`HTTP status ${response.status}`);
      }

      const data = await response.json();

      // Validate the API's data before showing it.
      if (typeof data?.text !== "string" || data.text.trim() === "") {
        throw new Error("The response has no fact text.");
      }

      let source = "Useless Facts API";
      if (typeof data.source === "string" && data.source.trim() !== "") {
        source = data.source.trim();
      }

      this.showFact({ text: data.text.trim(), source: source });

      this.statusParagraph.textContent = "New fact loaded.";
      this.fetchButton.textContent = "Get a new fact";
    } catch (error) {
      // The last fact stays on screen, and the button offers a retry.
      console.error("Couldn't load a fact from the API:", error);

      this.statusParagraph.textContent =
        "Couldn't load a new fact. Check your connection and press Try again.";
      this.fetchButton.textContent = "Try again";
    } finally {
      this.isLoading = false;
      this.fetchButton.removeAttribute("aria-disabled");
    }
  }

  showFact(fact) {
    this.factParagraph.textContent = fact.text;
    this.sourceParagraph.textContent = `Source: ${fact.source}`;
  }
}

customElements.define("fact-panel", FactPanel);

// The "Compact view" toggle sets the panel's observed "compact" attribute
// and remembers the choice in localStorage.
const compactToggle = document.getElementById("compact-toggle");
const factPanel = document.querySelector("fact-panel");

if (compactToggle && factPanel) {
  // Hidden in the HTML, so it never shows when JavaScript is off.
  compactToggle.hidden = false;

  let mode = "expanded";

  // localStorage can throw when storage is blocked. Values other than the
  // two known ones are ignored.
  try {
    const savedMode = localStorage.getItem(MODE_KEY);

    if (savedMode === "compact" || savedMode === "expanded") {
      mode = savedMode;
    }
  } catch (error) {
    // Storage unavailable: start expanded.
  }

  factPanel.toggleAttribute("compact", mode === "compact");

  compactToggle.setAttribute(
    "aria-pressed",
    String(factPanel.hasAttribute("compact"))
  );

  compactToggle.addEventListener("click", () => {
    const isCompact = factPanel.toggleAttribute("compact");

    compactToggle.setAttribute("aria-pressed", String(isCompact));

    // Apply first, then save, so the toggle still works if storage is
    // blocked; the choice just isn't remembered.
    try {
      localStorage.setItem(MODE_KEY, isCompact ? "compact" : "expanded");
    } catch (error) {
      console.warn("Couldn't save the compact view preference:", error);
    }
  });
}

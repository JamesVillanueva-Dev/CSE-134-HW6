// Light/dark theme. Loaded in <head> without defer, so a saved dark theme is
// applied before the first paint and the page never flashes light first.
// styles.css redefines its color variables under :root[data-theme="dark"].

const THEME_KEY = "portfolio-theme";

// localStorage can throw when storage is blocked, so fall back to light.
// Only the two known values are accepted.
try {
  const savedTheme = localStorage.getItem(THEME_KEY);
  if (savedTheme === "dark" || savedTheme === "light") {
    document.documentElement.dataset.theme = savedTheme;
  }
} catch (error) {
  // Storage unavailable: keep the default light theme.
}

function currentTheme() {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

// The label is always "Dark theme"; aria-pressed says whether it's on.
function syncButton(button) {
  button.setAttribute("aria-pressed", String(currentTheme() === "dark"));
}

// The button is in <body>, which doesn't exist yet while this runs in <head>.
document.addEventListener("DOMContentLoaded", () => {
  const button = document.getElementById("theme-toggle");
  if (!button) {
    return;
  }

  // Hidden in the HTML, so it never shows when JavaScript is off.
  button.hidden = false;
  syncButton(button);

  button.addEventListener("click", () => {
    const newTheme = currentTheme() === "dark" ? "light" : "dark";

    // Apply first, so switching works on this page even if saving fails.
    document.documentElement.dataset.theme = newTheme;
    syncButton(button);

    try {
      localStorage.setItem(THEME_KEY, newTheme);
    } catch (error) {
      // Can't save; the theme still changed on this page.
    }
  });
});

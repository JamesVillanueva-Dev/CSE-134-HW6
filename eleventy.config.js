// eleventy.config.js: build settings for the portfolio.
//
// Eleventy (11ty) is a static site generator. `npm run build` reads the
// templates in src/, wraps each page in the shared layout, and writes
// plain HTML files to _site/. That folder is the complete site: there's
// no server code, so any static host (GitHub Pages) can serve it as is.
//
// Eleventy finds this file because of its name and because it's in the
// folder the npm scripts run from (the repo root). It's an ES module
// (import/export) because package.json has "type": "module".

// HtmlBasePlugin ships with Eleventy, so there's nothing extra to install.
import { HtmlBasePlugin } from "@11ty/eleventy";

// The default export is a function Eleventy calls once at startup. It
// passes in eleventyConfig, the object used to change how the build works.
export default function (eleventyConfig) {
  // --- Path prefix (for GitHub Pages) ------------------------------------
  //
  // Every internal link and asset in the templates starts with "/", like
  // href="/about/" or src="/theme.js". That works when the site is at the
  // root of a domain, as in the local preview (http://localhost:8080/).
  //
  // GitHub Pages serves this repo from a subfolder, /CSE-134-HW6/, where
  // "/about/" would point outside the site. HtmlBasePlugin fixes that at
  // build time: in the finished HTML it rewrites every URL that starts
  // with "/" (in href, src, srcset and similar attributes) to start with
  // the path prefix instead, so "/about/" becomes "/CSE-134-HW6/about/".
  //
  // The prefix is deliberately NOT set in this file. It's passed on the
  // command line when building for GitHub Pages:
  //   npx @11ty/eleventy --pathprefix=/CSE-134-HW6/
  // Without the flag the prefix is "/", the plugin changes nothing, and
  // local builds keep working at the root.
  eleventyConfig.addPlugin(HtmlBasePlugin);

  // --- Passthrough copy --------------------------------------------------
  //
  // These files aren't templates, so Eleventy copies them to _site/
  // unchanged. It drops the input folder from the path: "src/styles.css"
  // is written to "_site/styles.css" and served at "/styles.css", the same
  // URLs the site used before it moved to Eleventy.
  eleventyConfig.addPassthroughCopy("src/styles.css"); // every page
  eleventyConfig.addPassthroughCopy("src/theme.js"); // light/dark theme, every page
  eleventyConfig.addPassthroughCopy("src/form.js"); // Contact form messages
  eleventyConfig.addPassthroughCopy("src/fact-panel.js"); // Web Component on Experiments
  eleventyConfig.addPassthroughCopy("src/repo-activity.js"); // Web Component on project pages with a GitHub repo
  eleventyConfig.addPassthroughCopy("src/images"); // the whole folder
  eleventyConfig.addPassthroughCopy("src/resume.pdf");
}

// Folder settings. This is a separate named export because Eleventy needs
// the folders before it runs the function above. includes and data are
// relative to input, and the values below are Eleventy's defaults, written
// out so the folder layout is visible in one place.
export const config = {
  dir: {
    input: "src", // pages, layouts, data and assets
    includes: "_includes", // src/_includes/: the base layout, header and footer
    data: "_data", // src/_data/: global data files, like nav.json
    output: "_site", // the built site (not committed: see .gitignore)
  },
};

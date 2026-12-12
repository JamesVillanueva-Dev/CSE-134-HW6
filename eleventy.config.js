import { HtmlBasePlugin } from "@11ty/eleventy";

export default function (eleventyConfig) {
  // GitHub Pages serves the site from /CSE-134-HW6/. The prefix is passed at
  // build time (--pathprefix) instead of being written here, so local builds
  // still work at the root. The plugin adds it to every root-relative URL.
  eleventyConfig.addPlugin(HtmlBasePlugin);

  // Copied to _site/ unchanged, at the same URLs (src/styles.css → /styles.css).
  eleventyConfig.addPassthroughCopy("src/styles.css");
  eleventyConfig.addPassthroughCopy("src/theme.js");
  eleventyConfig.addPassthroughCopy("src/form.js");
  eleventyConfig.addPassthroughCopy("src/fact-panel.js");
  eleventyConfig.addPassthroughCopy("src/repo-activity.js");
  eleventyConfig.addPassthroughCopy("src/explore.js");
  eleventyConfig.addPassthroughCopy("src/images");
  eleventyConfig.addPassthroughCopy("src/resume.pdf");

  // Stack items can carry a note, like "Clerk (authentication)". The Project
  // explorer matches on the plain name, so these filters drop the note.
  const techName = (item) => item.replace(/\s*\(.*\)$/, "");

  // One project's technologies, for /projects.json.
  eleventyConfig.addFilter("techNames", (stack = []) => [
    ...new Set(stack.map(techName)),
  ]);

  // Every technology across all projects, A to Z, for the explorer's
  // suggestions.
  eleventyConfig.addFilter("allTechNames", (projects) => {
    const names = projects
      .flatMap((project) => project.data.stack ?? [])
      .map(techName);
    return [...new Set(names)].sort((a, b) => a.localeCompare(b));
  });
}

// Eleventy's default folders, written out so the layout is visible in one
// place.
export const config = {
  dir: {
    input: "src",
    includes: "_includes",
    data: "_data",
    output: "_site",
  },
};

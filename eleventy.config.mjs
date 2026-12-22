import pluginRss from "@11ty/eleventy-plugin-rss";
import { library } from "./lib/anilist.js";
import { nowSections } from "./lib/now.js";

export default function (eleventyConfig) {
  eleventyConfig.addPlugin(pluginRss);
  eleventyConfig.addFilter("library", library);
  eleventyConfig.addFilter("now_sections", nowSections);

  // Site data (replaces Jekyll's _config.yml globals)
  eleventyConfig.addGlobalData("site", {
    title: "Amelia",
    description:
      "Amelia’s personal site: projects, anime, manga, music, and monthly updates.",
    author: "Amelia",
    url: "https://seven.oops.wtf",
    discordId: "882124409945587773",
    socials: [
      { name: "YouTube", handle: "@7op3", url: "https://youtube.com/@7op3" },
      { name: "Twitter / X", handle: "@shockhorrors", url: "https://twitter.com/shockhorrors" },
      { name: "Sonosphere", handle: "ame", url: "https://sonosphere.fm/user/ame" },
      { name: "GitHub", handle: "7op3", url: "https://github.com/7op3" },
      { name: "AniList", handle: "warps", url: "https://anilist.co/user/warps" },
    ],
  });

  // Build timestamp (replaces Jekyll's site.time)
  const now = new Date();
  eleventyConfig.addGlobalData("build", {
    time: now,
    year: now.getFullYear(),
  });

  // Fallback <updated> for the Atom feed when there are no updates yet.
  eleventyConfig.addGlobalData("feed", {
    updated: "2026-12-01T00:00:00Z",
  });

  // Monthly Now updates, newest first. Each file is tagged `now`.
  eleventyConfig.addCollection("now", (collectionApi) =>
    collectionApi.getFilteredByTag("now").sort((a, b) => b.date - a.date)
  );

  // Static assets (CSS, JS, favicons) and Cloudflare Pages files
  eleventyConfig.addPassthroughCopy({
    "site/assets": "assets",
    "site/_headers": "_headers",
    "_redirects": "_redirects",
    "site/_routes.json": "_routes.json",
  });

  // Jekyll filter shims for Liquid
  eleventyConfig.addFilter("relativeUrl", (path) => {
    if (!path) return path;
    return path.startsWith("/") ? path : `/${path}`;
  });

  // Jekyll's `where_exp` for simple equality lookups: arr | first_where: "name", "Watching"
  eleventyConfig.addFilter("first_where", (arr, key, value) => {
    if (!Array.isArray(arr)) return null;
    return arr.find((item) => item && item[key] === value) || null;
  });

  // Safe for inline <script>: escapes chars that could close the tag or break JS parsing.
  const jsonEscapes = {
    "<": "\\u003c",
    ">": "\\u003e",
    "&": "\\u0026",
    "\u2028": "\\u2028",
    "\u2029": "\\u2029",
  };
  eleventyConfig.addFilter("jsonify", (obj) => {
    const json = JSON.stringify(obj);
    return json === undefined ? json : json.replace(/[<>&\u2028\u2029]/g, (c) => jsonEscapes[c]);
  });

  eleventyConfig.addFilter("number_format", (n) => {
    const num = Number(n);
    return Number.isFinite(num) ? num.toLocaleString("en-US") : n;
  });

  return {
    dir: {
      input: "site",
      includes: "_includes",
      layouts: "_layouts",
      data: "_data",
      output: "_site",
    },
    templateFormats: ["liquid", "md"],
    markdownTemplateEngine: "liquid",
    htmlTemplateEngine: "liquid",
  };
}

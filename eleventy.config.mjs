import pluginRss from "@11ty/eleventy-plugin-rss";

export default function (eleventyConfig) {
  eleventyConfig.addPlugin(pluginRss);

  // Site data (replaces Jekyll's _config.yml globals)
  eleventyConfig.addGlobalData("site", {
    title: "Amelia",
    description:
      "Personal website of Amelia (7op3) — links, recommendations, and the occasional work in progress.",
    author: "Amelia",
    url: "https://seven.oops.wtf",
    socials: [
      { name: "YouTube", url: "https://youtube.com/@7op3" },
      { name: "Twitter / X", url: "https://twitter.com/shockhorrors" },
      { name: "Sonosphere", url: "https://sonosphere.fm/user/ame" },
      { name: "GitHub", url: "https://github.com/7op3" },
      { name: "AniList", url: "https://anilist.co/user/warps" },
    ],
  });

  // Build timestamp (replaces Jekyll's site.time)
  const now = new Date();
  eleventyConfig.addGlobalData("build", {
    time: now,
    year: now.getFullYear(),
  });

  // No posts yet — feed renders empty until the first post lands
  eleventyConfig.addCollection("posts", () => []);

  // Static assets (CSS, JS, favicons)
  eleventyConfig.addPassthroughCopy({ "site/assets": "assets", "_redirects": "_redirects" });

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

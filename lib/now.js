// Split Eleventy's rendered Markdown, not its source/front matter. Each monthly
// update in site/now/*.md is the single copy of its paragraphs; nothing here
// duplicates them.
export function nowSections(html = '') {
  const sections = [];
  const headings = [...html.matchAll(/<h2(?:\s[^>]*)?>([\s\S]*?)<\/h2>/gi)];
  const intro = html.slice(0, headings[0]?.index ?? html.length).trim();
  if (intro) sections.push({ title: '', titleHtml: '', body: intro });
  for (let i = 0; i < headings.length; i++) {
    const heading = headings[i];
    const title = heading[1].replace(/<[^>]*>/g, '');
    sections.push({
      // title and titleHtml are already rendered Markdown, not unescaped plain
      // text. Keep their entity encoding and inline formatting intact in the
      // template; title is the tag-stripped form of titleHtml.
      title,
      titleHtml: heading[1],
      body: html.slice(heading.index + heading[0].length, headings[i + 1]?.index ?? html.length).trim(),
    });
  }
  return sections;
}

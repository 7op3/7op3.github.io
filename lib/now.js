// Split Eleventy's rendered Markdown, not its source/front matter. The monthly
// update remains editable in site/now.md; no second copy of its paragraphs exists.
export function nowSections(html = '') {
  const sections = [];
  const headings = [...html.matchAll(/<h2(?:\s[^>]*)?>([\s\S]*?)<\/h2>/gi)];
  const intro = html.slice(0, headings[0]?.index ?? html.length).trim();
  if (intro) sections.push({ title: '', category: 'This month', body: intro });
  for (let i = 0; i < headings.length; i++) {
    const heading = headings[i];
    const title = heading[1].replace(/<[^>]*>/g, '');
    sections.push({
      title,
      category: title === 'NIKKE' ? 'Playing' : title === 'The site' ? 'Making' : 'This month',
      body: html.slice(heading.index + heading[0].length, headings[i + 1]?.index ?? html.length).trim(),
    });
  }
  return sections;
}

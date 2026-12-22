// Progressive enhancement: all snapshot entries remain visible without JavaScript.
document.querySelector('[data-library-controls]')?.removeAttribute('hidden');
document.querySelector('[data-music-controls]')?.removeAttribute('hidden');
const kindButtons = [...document.querySelectorAll('button[data-kind]')];
const statusFilter = document.querySelector('select[data-status-filter]');
const search = document.querySelector('input[type="search"]');
let selectedKind = 'all';
let selectedStatus = statusFilter?.value || 'all';
function filterLibrary() {
  let total = 0;
  const query = (search?.value || '').toLocaleLowerCase().trim();
  for (const section of document.querySelectorAll('.library-section[data-kind]')) {
    let visible = 0;
    for (const card of section.querySelectorAll('.media-card')) {
      const titles = card.dataset.search || card.querySelector('h3').textContent;
      card.hidden = !titles.toLocaleLowerCase().includes(query);
      if (!card.hidden) visible++;
    }
    section.hidden = !visible
      || (selectedKind !== 'all' && section.dataset.kind !== selectedKind)
      || (selectedStatus !== 'all' && section.dataset.status !== selectedStatus);
    // Searching should reveal matching planned titles even while collapsed.
    if (section.tagName === 'DETAILS' && query && visible > 0 && !section.hidden) section.open = true;
    if (!section.hidden) total += visible;
  }
  const empty = document.querySelector('.empty-message');
  if (empty) empty.hidden = total > 0;
}
for (const button of kindButtons) button.addEventListener('click', () => {
  selectedKind = button.dataset.kind;
  kindButtons.forEach(b => b.setAttribute('aria-pressed', String(b === button)));
  filterLibrary();
});
statusFilter?.addEventListener('change', () => {
  selectedStatus = statusFilter.value;
  filterLibrary();
});
search?.addEventListener('input', filterLibrary);
const musicButtons = [...document.querySelectorAll('button[data-music]')];
const periodButtons = [...document.querySelectorAll('button[data-period]')];
let selectedMusic = 'all';
let selectedPeriod = document.querySelector('button[data-period][aria-pressed="true"]')?.dataset.period || 'overall';
function filterMusic() {
  for (const block of document.querySelectorAll('[data-period-block]')) {
    const active = block.dataset.periodBlock === selectedPeriod;
    block.hidden = !active;
    if (!active) continue;
    for (const section of block.querySelectorAll('section[data-music]')) {
      section.hidden = selectedMusic !== 'all' && selectedMusic !== section.dataset.music;
    }
  }
  for (const section of document.querySelectorAll('section[data-music][data-standalone]')) {
    section.hidden = selectedMusic !== 'all' && selectedMusic !== section.dataset.music;
  }
  document.querySelector('.listening-grid')?.classList.toggle('single-category', selectedMusic !== 'all');
}
for (const button of musicButtons) button.addEventListener('click', () => {
  selectedMusic = button.dataset.music;
  musicButtons.forEach(b => b.setAttribute('aria-pressed', String(b === button)));
  filterMusic();
});
for (const button of periodButtons) button.addEventListener('click', () => {
  selectedPeriod = button.dataset.period;
  periodButtons.forEach(b => b.setAttribute('aria-pressed', String(b === button)));
  filterMusic();
});
for (const list of document.querySelectorAll('.expandable')) {
  const children = [...list.children];
  const button = list.nextElementSibling;
  const limit = Number(list.dataset.limit);
  if (!button || children.length <= limit) continue;
  button.hidden = false;
  let expanded = false;
  const originalLabel = button.innerHTML;
  const apply = () => children.forEach((child, i) => { child.hidden = !expanded && i >= limit; });
  button.setAttribute('aria-expanded', 'false');
  button.setAttribute('aria-label', button.textContent.trim());
  button.addEventListener('click', () => {
    expanded = !expanded;
    button.setAttribute('aria-expanded', String(expanded));
    button.innerHTML = expanded ? 'Show less <span aria-hidden="true">↑</span>' : originalLabel;
    button.setAttribute('aria-label', expanded ? 'Show less — ' + list.parentElement.querySelector('h2').textContent : button.textContent.trim());
    apply();
  });
  apply();
}

(function () {
  var PAGE_SIZE = 15;
  document.querySelectorAll('[data-collection]').forEach(function (collection) {
    var sections = Array.from(collection.querySelectorAll('[data-collection-section]'));
    var filters = collection.querySelector('.anilist-filters');
    if (!filters) return;
    filters.hidden = false;
    filters.addEventListener('click', function (event) {
      var button = event.target.closest('[data-filter]');
      if (!button) return;
      filters.querySelectorAll('[data-filter]').forEach(function (item) {
        var selected = item === button;
        item.classList.toggle('active', selected);
        item.setAttribute('aria-pressed', String(selected));
      });
      var visible = 0;
      sections.forEach(function (section) {
        section.hidden = button.dataset.filter !== 'all' && section.dataset.type !== button.dataset.filter;
        if (!section.hidden) visible++;
      });
      var empty = collection.querySelector('[data-filter-empty]');
      if (empty) empty.hidden = visible > 0 || sections.length === 0;
    });
  });
  document.querySelectorAll('[data-media-list]').forEach(function (list) {
    var items = Array.from(list.children).filter(function (item) { return item.classList.contains('anilist-item'); });
    if (items.length <= PAGE_SIZE) return;
    var shown = PAGE_SIZE;
    var button = document.createElement('button');
    button.className = 'filter-btn pagination-btn';
    button.type = 'button';
    function apply() {
      items.forEach(function (item, index) { item.hidden = index >= shown; });
      button.textContent = shown >= items.length ? 'Show less' : 'Show ' + Math.min(PAGE_SIZE, items.length - shown) + ' more';
      button.setAttribute('aria-label', button.textContent + ' — ' + list.dataset.listName);
      button.setAttribute('aria-expanded', String(shown >= items.length));
    }
    button.addEventListener('click', function () {
      shown = shown >= items.length ? PAGE_SIZE : Math.min(shown + PAGE_SIZE, items.length);
      apply();
    });
    list.appendChild(button);
    apply();
  });
})();

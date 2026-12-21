(function () {
  // External artwork is decorative; leave titles and progress usable if a CDN fails.
  function updateArt(art, failed) {
    art.hidden = failed;
    var fallback = art.nextElementSibling;
    if (fallback && fallback.hasAttribute('data-art-fallback')) fallback.hidden = !failed;
  }
  document.addEventListener('error', function (event) {
    if (event.target.matches && event.target.matches('img[data-optional-art]')) updateArt(event.target, true);
  }, true);
  document.addEventListener('load', function (event) {
    if (event.target.matches && event.target.matches('img[data-optional-art]')) updateArt(event.target, false);
  }, true);
  document.querySelectorAll('img[data-optional-art]').forEach(function (art) {
    if (art.complete) updateArt(art, !art.naturalWidth);
  });

  var button = document.getElementById('theme-toggle');
  var label = document.getElementById('theme-label');
  var themeColor = document.querySelector('meta[name="theme-color"]');
  var systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
  var explicitChoice = false;
  try { explicitChoice = /^(light|dark)$/.test(localStorage.getItem('theme')); } catch (error) {}

  function render() {
    var dark = document.documentElement.dataset.theme === 'dark';
    button.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
    if (themeColor) themeColor.setAttribute('content', dark ? '#1a1b26' : '#e1e2e7');
    label.textContent = dark ? 'Light' : 'Dark';
    document.querySelectorAll('link[data-theme-icon]').forEach(function (icon) {
      icon.media = icon.dataset.themeIcon === (dark ? 'dark' : 'light') ? 'all' : 'not all';
    });
  }

  if (!button || !label) return;
  button.hidden = false;
  render();
  button.addEventListener('click', function () {
    var theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = theme;
    explicitChoice = true;
    try { localStorage.setItem('theme', theme); } catch (error) {}
    render();
  });
  systemTheme.addEventListener('change', function (event) {
    if (explicitChoice) return;
    document.documentElement.dataset.theme = event.matches ? 'dark' : 'light';
    render();
  });
})();

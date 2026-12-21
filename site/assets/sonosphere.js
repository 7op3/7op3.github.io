(function () {
  // Rendered snapshots are the baseline. Live scrobbles update the same fields
  // without replacing the approved tile markup or clearing it on network errors.
  var widgets = Array.from(document.querySelectorAll('[data-listening]'));
  if (!widgets.length) return;
  var timer;
  var retries = 0;
  var loading = false;
  var localDev = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && /^(4000|8080)$/.test(location.port);
  var endpoint = localDev ? 'https://lastfm-proxy.unkwngly28.workers.dev/api/sonosphere' : '/api/sonosphere';

  function text(widget, field, value) {
    widget.querySelectorAll('[data-track-' + field + ']').forEach(function (element) {
      // Unchanged polls must not retrigger the polite live region.
      var next = value || '';
      if (element.textContent !== next) element.textContent = next;
    });
  }

  function https(value) {
    try { var url = new URL(value); return url.protocol === 'https:' ? url.href : ''; }
    catch (error) { return ''; }
  }

  function render(track) {
    widgets.forEach(function (widget) {
      text(widget, 'status', track.nowPlaying ? 'NOW PLAYING' : 'LAST SCROBBLED');
      text(widget, 'name', track.name);
      text(widget, 'artist', track.artist);
      text(widget, 'album', track.album);
      var albumLine = widget.querySelector('[data-album-line]');
      if (albumLine) albumLine.hidden = !track.album;
      var date = track.timestamp ? new Date(Number(track.timestamp) * 1000) : null;
      text(widget, 'date', track.nowPlaying ? 'Playing now' : date && !isNaN(date.getTime())
        ? date.toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'UTC' }).replace(',', '') + ' UTC'
        : 'Latest scrobble');
      var link = widget.querySelector('[data-track-url]');
      if (link) link.href = https(track.url) || https(track.profileUrl) || 'https://sonosphere.fm/user/ame';
      var art = widget.querySelector('img[data-optional-art]');
      var fallback = widget.querySelector('[data-art-fallback]');
      var imageUrl = https(track.image);
      if (imageUrl) {
        if (!art && fallback) {
          art = document.createElement('img');
          art.alt = '';
          art.setAttribute('data-optional-art', '');
          fallback.before(art);
        }
        if (art && (art.src !== imageUrl || art.naturalWidth > 0)) {
          art.hidden = false;
          if (fallback) fallback.hidden = true;
          if (art.src !== imageUrl) art.src = imageUrl;
        }
      } else {
        if (art) art.hidden = true;
        if (fallback) fallback.hidden = false;
      }
    });
  }

  function schedule(delay) {
    clearTimeout(timer);
    timer = setTimeout(fetchTrack, delay);
  }

  function fetchTrack() {
    if (loading || document.hidden) return;
    loading = true;
    var controller = new AbortController();
    var timeout = setTimeout(function () { controller.abort(); }, 8000);
    fetch(endpoint, { cache: 'no-store', credentials: 'omit', signal: controller.signal })
      .then(function (response) {
        if (!response.ok) throw new Error('Listening data unavailable');
        return response.json();
      })
      .then(function (track) {
        if (!track.available || !track.name || !track.artist) throw new Error('No recent scrobbles');
        render(track);
        retries = 0;
        schedule(track.nowPlaying ? 30000 : 120000);
      })
      .catch(function () {
        widgets.forEach(function (widget) { text(widget, 'status', 'LAST SYNCED'); });
        schedule(retries++ < 3 ? 15000 : 120000);
      })
      .finally(function () { clearTimeout(timeout); loading = false; });
  }
  document.addEventListener('visibilitychange', function () {
    clearTimeout(timer);
    if (!document.hidden) fetchTrack();
  });
  fetchTrack();
})();

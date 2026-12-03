---
layout: page.liquid
title: Sonosphere
permalink: /sonosphere/
---

My listening history from <a href="{{ sonosphere.profileUrl }}">Sonosphere</a>, refreshed every 6 hours.

<div class="anilist-stats" id="sonosphere-stats">
  <span class="stat-item">Loading stats...</span>
</div>

<div id="sonosphere-media" aria-label="Sonosphere listening data">
  {%- assign has_data = false -%}
  {%- if sonosphere -%}
    {%- if sonosphere.topArtists.size > 0 or sonosphere.topAlbums.size > 0 or sonosphere.topTracks.size > 0 or sonosphere.recentTracks.size > 0 -%}
      {%- assign has_data = true -%}
    {%- endif -%}
  {%- endif -%}
  {%- if has_data -%}
    <div class="anilist-filters" id="sonosphere-filters">
      <button class="filter-btn active" data-filter="all">All</button>
      <button class="filter-btn" data-filter="artists">Artists</button>
      <button class="filter-btn" data-filter="albums">Albums</button>
      <button class="filter-btn" data-filter="tracks">Tracks</button>
      <button class="filter-btn" data-filter="recent">Recent</button>
    </div>

    {%- if sonosphere.topArtists.size > 0 -%}
      <section class="sonosphere-section" data-section="artists">
        <h3 class="anilist-section-title">Top Artists</h3>
        <div class="anilist-list sonosphere-list" data-type="artists">
          {%- for artist in sonosphere.topArtists -%}
            {%- capture meta %}{{ artist.plays | number_format }} plays{% endcapture -%}
            {%- include "sonosphere-item.liquid", item: artist, meta: meta -%}
          {%- endfor -%}
        </div>
      </section>
    {%- endif -%}

    {%- if sonosphere.topAlbums.size > 0 -%}
      <section class="sonosphere-section" data-section="albums">
        <h3 class="anilist-section-title">Top Albums</h3>
        <div class="anilist-list sonosphere-list" data-type="albums">
          {%- for album in sonosphere.topAlbums -%}
            {%- capture meta %}by {{ album.artist }} · {{ album.plays | number_format }} plays{% endcapture -%}
            {%- include "sonosphere-item.liquid", item: album, meta: meta -%}
          {%- endfor -%}
        </div>
      </section>
    {%- endif -%}

    {%- if sonosphere.topTracks.size > 0 -%}
      <section class="sonosphere-section" data-section="tracks">
        <h3 class="anilist-section-title">Top Tracks</h3>
        <div class="anilist-list sonosphere-list" data-type="tracks">
          {%- for track in sonosphere.topTracks -%}
            {%- capture meta %}by {{ track.artist }} · {{ track.plays | number_format }} plays{% endcapture -%}
            {%- include "sonosphere-item.liquid", item: track, meta: meta -%}
          {%- endfor -%}
        </div>
      </section>
    {%- endif -%}

    {%- if sonosphere.recentTracks.size > 0 -%}
      <section class="sonosphere-section" data-section="recent">
        <h3 class="anilist-section-title">Recent Tracks</h3>
        <div class="anilist-list sonosphere-list" data-type="recent">
          {%- for track in sonosphere.recentTracks -%}
            {%- capture meta %}{{ track.artist }}{% if track.album != '' %} · {{ track.album }}{% endif %}{% endcapture -%}
            {%- capture submeta %}{% if track.nowPlaying %}Now playing{% else %}{{ track.date }}{% endif %}{% endcapture -%}
            {%- include "sonosphere-item.liquid", item: track, meta: meta, submeta: submeta -%}
          {%- endfor -%}
        </div>
      </section>
    {%- endif -%}
  {%- else -%}
    <p class="anilist-empty" id="sonosphere-empty">Sonosphere data is currently unavailable.</p>
  {%- endif -%}
</div>

<script src="/assets/pagination.js" defer></script>
<script>
(function () {
  var data = {{ sonosphere | jsonify | default: "null" }};
  var stats = document.getElementById('sonosphere-stats');
  if (!data) {
    if (stats) stats.innerHTML = '<span class="stat-item">No data available</span>';
    var empty = document.getElementById('sonosphere-empty');
    if (empty) empty.style.display = '';
    return;
  }

  if (stats && data.stats && data.stats.playcount) {
    stats.innerHTML = '<span class="stat-item"><strong>' + data.stats.playcount.toLocaleString() + '</strong> scrobbles</span>';
  } else if (stats) {
    stats.innerHTML = '<span class="stat-item">Stats unavailable</span>';
  }

  var filters = document.getElementById('sonosphere-filters');
  if (!filters) return;

  filters.addEventListener('click', function (event) {
    var btn = event.target.closest('.filter-btn');
    if (!btn) return;
    var filter = btn.dataset.filter;
    filters.querySelectorAll('.filter-btn').forEach(function (b) { b.classList.remove('active'); });
    btn.classList.add('active');
    document.querySelectorAll('.sonosphere-section').forEach(function (section) {
      section.style.display = (filter === 'all' || section.dataset.section === filter) ? '' : 'none';
    });
  });
})();
</script>

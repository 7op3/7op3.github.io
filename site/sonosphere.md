---
layout: page.liquid
templateEngineOverride: liquid
title: Sonosphere
category: Listening
description: "My listening history, updated every six hours."
permalink: /sonosphere/
---

<div class="collection-summary">
  <div class="anilist-stats" id="sonosphere-stats">
    <span class="stat-item"><strong>{{ sonosphere.stats.playcount | default: 0 | number_format }}</strong> scrobbles</span>
  </div>
  <a href="{{ sonosphere.profileUrl | default: 'https://sonosphere.fm/user/ame' | escape }}">My profile ↗</a>
</div>
<div id="sonosphere-media" data-collection aria-label="Listening history">
  <div class="anilist-filters" role="group" aria-label="Filter listening history" hidden>
    <button type="button" class="filter-btn active" data-filter="all" aria-pressed="true">All</button>
    <button type="button" class="filter-btn" data-filter="artists" aria-pressed="false">Artists</button>
    <button type="button" class="filter-btn" data-filter="albums" aria-pressed="false">Albums</button>
    <button type="button" class="filter-btn" data-filter="tracks" aria-pressed="false">Tracks</button>
    <button type="button" class="filter-btn" data-filter="recent" aria-pressed="false">Recent</button>
  </div>
  {% if sonosphere.topArtists.size > 0 %}
    <section data-collection-section data-type="artists" aria-labelledby="artists-heading">
      <h2 class="anilist-section-title" id="artists-heading">Top artists <span class="section-count">{{ sonosphere.topArtists.size }}</span></h2>
      <div class="anilist-list sonosphere-list" data-media-list data-list-name="Top artists">
        {% for artist in sonosphere.topArtists %}
          {% capture meta %}{{ artist.plays | number_format }} plays{% endcapture %}
          {% include "sonosphere-item.liquid", item: artist, meta: meta, submeta: "" %}
        {% endfor %}
      </div>
    </section>
  {% endif %}
  {% if sonosphere.topAlbums.size > 0 %}
    <section data-collection-section data-type="albums" aria-labelledby="albums-heading">
      <h2 class="anilist-section-title" id="albums-heading">Top albums <span class="section-count">{{ sonosphere.topAlbums.size }}</span></h2>
      <div class="anilist-list sonosphere-list" data-media-list data-list-name="Top albums">
        {% for album in sonosphere.topAlbums %}
          {% capture meta %}{{ album.artist }} · {{ album.plays | number_format }} plays{% endcapture %}
          {% include "sonosphere-item.liquid", item: album, meta: meta, submeta: "" %}
        {% endfor %}
      </div>
    </section>
  {% endif %}
  {% if sonosphere.topTracks.size > 0 %}
    <section data-collection-section data-type="tracks" aria-labelledby="tracks-heading">
      <h2 class="anilist-section-title" id="tracks-heading">Top tracks <span class="section-count">{{ sonosphere.topTracks.size }}</span></h2>
      <div class="anilist-list sonosphere-list" data-media-list data-list-name="Top tracks">
        {% for track in sonosphere.topTracks %}
          {% capture meta %}{{ track.artist }} · {{ track.plays | number_format }} plays{% endcapture %}
          {% include "sonosphere-item.liquid", item: track, meta: meta, submeta: "" %}
        {% endfor %}
      </div>
    </section>
  {% endif %}
  {% if sonosphere.recentTracks.size > 0 %}
    <section data-collection-section data-type="recent" aria-labelledby="recent-heading">
      <h2 class="anilist-section-title" id="recent-heading">Recent tracks <span class="section-count">{{ sonosphere.recentTracks.size }}</span></h2>
      <div class="anilist-list sonosphere-list" data-media-list data-list-name="Recent tracks">
        {% for track in sonosphere.recentTracks %}
          {% capture meta %}{{ track.artist }}{% if track.album != '' %} · {{ track.album }}{% endif %}{% endcapture %}
          {% capture submeta %}{% if track.nowPlaying %}Playing when this list was updated{% else %}{{ track.date }}{% endif %}{% endcapture %}
          {% include "sonosphere-item.liquid", item: track, meta: meta, submeta: submeta %}
        {% endfor %}
      </div>
    </section>
  {% endif %}
  {% unless sonosphere.topArtists.size > 0 or sonosphere.topAlbums.size > 0 or sonosphere.topTracks.size > 0 or sonosphere.recentTracks.size > 0 %}
    <p class="anilist-empty">Listening history is unavailable. You can still visit <a href="https://sonosphere.fm/user/ame">my Sonosphere profile</a>.</p>
  {% endunless %}
  <p class="anilist-empty" data-filter-empty hidden>No listening history in this category.</p>
</div>
{% if sonosphere.fetchedAt %}
<p class="data-updated">Last synced <time datetime="{{ sonosphere.fetchedAt | escape }}">{{ sonosphere.fetchedAt | date: "%d %b %Y, %H:%M", "UTC" }} UTC</time></p>
{% endif %}
<script src="/assets/pagination.js" defer></script>

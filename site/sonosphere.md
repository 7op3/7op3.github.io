---
layout: base.liquid
templateEngineOverride: liquid
title: Sonosphere
description: "My listening history, one scrobble at a time."
permalink: /sonosphere/
---

{% assign overall = sonosphere.ranges | first_where: "id", "overall" %}
{% assign track = sonosphere.recentTracks | first %}
<header class="page-heading">
  <div><p class="eyebrow">SONOSPHERE</p><h1>Always listening<span>.</span></h1><p>{{ description }}</p></div>
  <a class="subtle-button" href="{{ sonosphere.profileUrl | default: 'https://sonosphere.fm/user/ame' | escape }}">ame on Sonosphere <span class="arrow" aria-hidden="true">↗</span></a>
</header>
<div class="music-overview">
  <section class="tile listening-summary"><span class="eyebrow">THE RUNNING TOTAL</span><strong>{{ sonosphere.stats.playcount | default: 0 | number_format }}</strong><p>scrobbles</p><span class="tiny-note">A lot of music. A few familiar names.</span></section>
  <section class="tile last-track" data-listening aria-live="polite" aria-atomic="true">
    <div>{% include "image.liquid", image_url: track.image, eager: true, image_fallback: '♪' %}</div>
    <div>
      <p class="eyebrow" data-track-status>LAST SCROBBLED</p>
      <h2 data-track-name>{{ track.name | default: 'Nothing scrobbled yet.' | escape }}</h2>
      <p><span data-track-artist>{{ track.artist | escape }}</span><span data-album-line> · <span data-track-album>{{ track.album | escape }}</span></span></p>
      <p class="tiny-note" data-track-date>{% if track.date %}{{ track.date | escape }} UTC{% else %}At last sync{% endif %}</p>
      <a class="text-link" data-track-url href="{{ track.url | default: 'https://sonosphere.fm/user/ame' | escape }}">View track <span class="arrow" aria-hidden="true">↗</span></a>
    </div>
  </section>
</div>
<div class="collection-controls" data-music-controls hidden>
  <div class="segments" role="group" aria-label="Listening category">
    <button type="button" data-music="all" aria-pressed="true">Overview</button>
    <button type="button" data-music="artists" aria-pressed="false">Artists</button>
    <button type="button" data-music="albums" aria-pressed="false">Albums</button>
    <button type="button" data-music="tracks" aria-pressed="false">Tracks</button>
    <button type="button" data-music="recent" aria-pressed="false">Recent</button>
  </div>
  {% if sonosphere.ranges.size > 1 %}
  <div class="segments period-segments" role="group" aria-label="Time range">
    {% for range in sonosphere.ranges %}
    <button type="button" data-period="{{ range.id }}" aria-pressed="{% if range.id == "overall" %}true{% else %}false{% endif %}">{{ range.label | escape }}</button>
    {% endfor %}
  </div>
  {% endif %}
</div>
<div class="listening-grid">
  {% for range in sonosphere.ranges %}
  <div class="listening-period" data-period-block="{{ range.id }}"{% unless range.id == "overall" %} hidden{% endunless %}>
    {% if range.topArtists.size > 0 %}
    {% assign max_plays = range.topArtists.first.plays | at_least: 1 %}
    <section class="tile top-artists" data-music="artists" aria-labelledby="artists-heading-{{ range.id }}">
      <div class="tile-top"><h2 id="artists-heading-{{ range.id }}">Top artists</h2><span class="eyebrow">{{ range.label | upcase }}</span></div>
      <div class="expandable" data-limit="8" id="artists-list-{{ range.id }}">
        {% for artist in range.topArtists %}
        <a class="artist-row" href="{{ artist.url | escape }}">
          <span class="rank">{{ forloop.index | prepend: '0' | slice: -2, 2 }}</span>
          {% include "image.liquid", image_url: artist.image, eager: false, image_fallback: '♪' %}
          <span>{{ artist.name | escape }}<small>{{ artist.plays | default: 0 | number_format }} plays</small></span>
          <div class="play-bar" style="--play:{{ artist.plays | default: 0 | times: 1.0 | divided_by: max_plays }}" aria-hidden="true"></div><span class="arrow" aria-hidden="true">↗</span>
        </a>
        {% endfor %}
      </div>
      <button type="button" class="more-button" aria-controls="artists-list-{{ range.id }}" hidden>Show all {{ range.topArtists.size }} artists <span aria-hidden="true">↓</span></button>
    </section>
    {% endif %}
    {% if range.topAlbums.size > 0 %}
    <section class="tile top-albums" data-music="albums" aria-labelledby="albums-heading-{{ range.id }}">
      <div class="tile-top"><h2 id="albums-heading-{{ range.id }}">Top albums</h2><span class="eyebrow">{{ range.label | upcase }}</span></div>
      <div class="album-grid expandable" data-limit="6" id="albums-list-{{ range.id }}">
        {% for album in range.topAlbums %}
        <a class="album-card" href="{{ album.url | escape }}">
          {% include "image.liquid", image_url: album.image, eager: false, image_fallback: '♪' %}
          <h3>{{ album.name | escape }}</h3><p>{{ album.artist | escape }}</p><small>{{ album.plays | default: 0 | number_format }} plays</small>
        </a>
        {% endfor %}
      </div>
      <button type="button" class="more-button" aria-controls="albums-list-{{ range.id }}" hidden>Show all {{ range.topAlbums.size }} albums <span aria-hidden="true">↓</span></button>
    </section>
    {% endif %}
    {% if range.topTracks.size > 0 %}
    <section class="tile tracks-tile" data-music="tracks" aria-labelledby="tracks-heading-{{ range.id }}">
      <div class="tile-top"><h2 id="tracks-heading-{{ range.id }}">Top tracks</h2><span class="eyebrow">{{ range.label | upcase }}</span></div>
      <div class="expandable" data-limit="5" id="tracks-list-{{ range.id }}">{% include "track-ledger.liquid", tracks: range.topTracks, track_limit: range.topTracks.size, show_dates: false %}</div>
      <button type="button" class="more-button" aria-controls="tracks-list-{{ range.id }}" hidden>Show all {{ range.topTracks.size }} tracks <span aria-hidden="true">↓</span></button>
    </section>
    {% endif %}
    {% unless range.topArtists.size > 0 or range.topAlbums.size > 0 or range.topTracks.size > 0 %}
    <p class="empty-message">No listening data for this time range.</p>
    {% endunless %}
  </div>
  {% endfor %}
  {% if sonosphere.recentTracks.size > 0 %}
  <section class="tile tracks-tile" data-music="recent" data-standalone aria-labelledby="recent-tracks-heading">
    <div class="tile-top"><h2 id="recent-tracks-heading">Recent tracks</h2><span class="eyebrow">LATEST SCROBBLES</span></div>
    <div class="expandable" data-limit="8" id="recent-list">{% include "track-ledger.liquid", tracks: sonosphere.recentTracks, track_limit: sonosphere.recentTracks.size, show_dates: true %}</div>
    <button type="button" class="more-button" aria-controls="recent-list" hidden>Show all {{ sonosphere.recentTracks.size }} recent tracks <span aria-hidden="true">↓</span></button>
  </section>
  {% endif %}
  {% unless overall.topArtists.size > 0 or overall.topAlbums.size > 0 or overall.topTracks.size > 0 or sonosphere.recentTracks.size > 0 %}
  <p>Listening history is unavailable. You can still visit <a href="https://sonosphere.fm/user/ame">my Sonosphere profile</a>.</p>
  {% endunless %}
</div>
{% if sonosphere.fetchedAt %}<p class="sync-note">Last updated <time datetime="{{ sonosphere.fetchedAt | escape }}">{{ sonosphere.fetchedAt | date: "%Y-%m-%d %H:%M", "UTC" }} UTC</time> · Lists are snapshots, checked every six hours</p>{% endif %}
<script src="/assets/sonosphere.js" defer></script>
<script src="/assets/pagination.js" defer></script>

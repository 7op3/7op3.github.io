---
layout: home.liquid
templateEngineOverride: liquid
title: Home
description: "Amelia’s personal site: things I’m making, watching, reading, and listening to."
permalink: /
---

{% assign library = anilist | library %}
{% assign track = sonosphere.recentTracks | first %}
{% assign now_update = collections.all | where: "url", "/now/" | first %}
<div class="board-label"><span>AMELIA’S LITTLE CORNER</span><span>CODE · ANIME · MANGA · MUSIC</span></div>
<div class="home-grid">
  <section class="tile intro">
    <div class="identity"><span class="monogram" aria-hidden="true">a.</span><span>seven.oops.wtf</span></div>
    <div><h1>Hi, I’m<br><em>Amelia.</em></h1><p>I write code, watch anime, read manga, and listen to music.</p></div>
    <div class="intro-bottom"><span>A few things I’m into.</span><span aria-hidden="true">↘</span></div>
  </section>
  <a class="tile music-tile" href="/sonosphere/" id="sonosphere-track" data-listening aria-live="polite" aria-atomic="true">
    <div class="music-copy">
      <p class="eyebrow"><span class="sound-bars" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span data-track-status>LAST SCROBBLED</span></p>
      <h2 data-track-name>{{ track.name | default: 'Nothing scrobbled yet.' | escape }}</h2>
      <p><span data-track-artist>{{ track.artist | escape }}</span><br><span data-track-album>{{ track.album | escape }}</span></p>
      <span class="text-link">My listening history <span class="arrow" aria-hidden="true">↗</span></span>
    </div>
    <div class="album-object">{% include "image.liquid", image_url: track.image, eager: true, image_fallback: '♪' %}<span class="record" aria-hidden="true"></span></div>
  </a>
  <a class="tile collection-tile" href="/anilist/">
    <div class="tile-top"><span class="eyebrow">WATCHING & READING</span><span class="arrow" aria-hidden="true">↗</span></div>
    <div class="cover-fan" aria-hidden="true">
      {% for entry in library.current limit: 3 %}{% if entry.media.coverImage.large %}<img data-optional-art src="{{ entry.media.coverImage.large | escape }}" alt="" width="82" height="116">{% endif %}{% endfor %}
    </div>
    <h2>On my shelf.</h2><p>{{ library.animeCount }} anime <span>·</span> {{ library.mangaCount }} manga</p>
  </a>
  <a class="tile now-tile" href="/now/">
    <div class="tile-top"><span class="eyebrow">THE NOW PAGE</span><span class="arrow" aria-hidden="true">↗</span></div>
    <div class="calendar"><span>{{ now_update.data.updated | date: "%B", "UTC" | upcase }}</span><strong>{{ now_update.data.updated | date: "%d", "UTC" }}<span>’{{ now_update.data.updated | date: "%y", "UTC" }}</span></strong></div>
    <h2>A little update.</h2><p>{{ now_update.data.summary | default: 'What I’m up to this month.' | escape }}</p>
  </a>
  <section class="tile shelf-tile" aria-labelledby="current-heading">
    <div class="tile-top"><h2 id="current-heading">In progress</h2><a class="text-link" href="/anilist/">My AniList <span class="arrow" aria-hidden="true">↗</span></a></div>
    <div class="current-shelf">
      {% for entry in library.current %}
        {% include "anilist-current-item.liquid", media: entry.media, entry: entry, kind: entry.kind %}
      {% else %}<p>Nothing on my current list right now.</p>{% endfor %}
    </div>
  </section>
  <section class="tile elsewhere" aria-labelledby="elsewhere-heading">
    <div class="tile-top"><h2 id="elsewhere-heading">Elsewhere</h2><span class="little-star" aria-hidden="true">✳</span></div>
    {% assign social_names = "YouTube,Twitter / X,GitHub,AniList,Sonosphere" | split: "," %}
    {% for name in social_names %}{% assign social = site.socials | first_where: "name", name %}
    <a class="social-row" href="{{ social.url | escape }}"><span class="social-icon" aria-hidden="true">{% include "social-icon.liquid", service: social.name %}</span><span>{{ social.name | escape }}<small>{{ social.handle | escape }}</small></span><span class="arrow" aria-hidden="true">↗</span></a>
    {% endfor %}
  </section>
  <section class="tile recent-tile" aria-labelledby="recent-heading">
    <div class="tile-top"><h2 id="recent-heading">On repeat, lately.</h2><a class="text-link" href="/sonosphere/">Sonosphere <span class="arrow" aria-hidden="true">↗</span></a></div>
    {% include "track-ledger.liquid", tracks: sonosphere.recentTracks, track_limit: 5, show_dates: true %}
    {% unless sonosphere.recentTracks.size > 0 %}<p>No recent scrobbles in the latest snapshot.</p>{% endunless %}
  </section>
  <section class="tile number-tile" aria-labelledby="listening-count-heading">
    <a class="home-listening-summary" href="/sonosphere/">
    <div class="tile-top"><span class="eyebrow" id="listening-count-heading">LISTENING, IN NUMBERS</span><span class="arrow" aria-hidden="true">↗</span></div>
    <strong>{{ sonosphere.stats.playcount | default: 0 | number_format }}</strong><p>scrobbles & counting.</p>
    <div class="artist-chips">{% for artist in sonosphere.topArtists limit: 4 %}<span>{% include "image.liquid", image_url: artist.image, eager: false, image_fallback: '♪' %}{{ artist.name | escape }}</span>{% endfor %}</div>
    </a>
    {% include "discord-presence.liquid" %}
  </section>
</div>
<script type="module" src="/assets/discord.js"></script>

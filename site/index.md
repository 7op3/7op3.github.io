---
layout: home.liquid
templateEngineOverride: liquid
title: Home
description: "Amelia’s personal site: things I’m making, watching, reading, and listening to."
permalink: /
---

<header class="home-intro">
  <h1 class="home-heading">Hi, I’m Amelia.</h1>
  <p class="home-lead">I write code, watch anime, read manga, and listen to music.</p>
  <a class="now-link" href="/now/">What I’m up to this month <span aria-hidden="true">↗</span></a>
</header>

{% assign library = anilist | library %}
<section class="home-activity" aria-labelledby="activity-heading">
  <div class="section-heading">
    <h2 id="activity-heading">On AniList</h2>
    <a href="/anilist/">View all <span aria-hidden="true">↗</span></a>
  </div>
  <div class="activity-grid">
    <section class="activity-section" aria-labelledby="watching-heading">
      <h3 id="watching-heading" class="shelf-heading">Watching</h3>
      <div class="cover-shelf">
      {% for entry in library.watching limit: 3 %}
        {% include "anilist-current-item.liquid", media: entry.media, entry: entry, kind: "anime", progress_type: "episodes" %}
      {% else %}
        <p class="activity-empty">Nothing on the watch list right now.</p>
      {% endfor %}
      </div>
    </section>
    <section class="activity-section" aria-labelledby="reading-heading">
      <h3 id="reading-heading" class="shelf-heading">Reading</h3>
      <div class="cover-shelf">
      {% for entry in library.reading limit: 3 %}
        {% include "anilist-current-item.liquid", media: entry.media, entry: entry, kind: "manga", progress_type: "chapters" %}
      {% else %}
        <p class="activity-empty">Nothing on the reading list right now.</p>
      {% endfor %}
      </div>
    </section>
  </div>
</section>

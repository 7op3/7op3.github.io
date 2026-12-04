---
layout: home.liquid
templateEngineOverride: liquid
title: Home
description: "Amelia’s personal site: things I’m making, watching, reading, and listening to."
permalink: /
---

<p class="eyebrow">7op3 / personal site</p>
<h1 class="home-heading">Hi, I’m Amelia.</h1>
<p class="home-lead">I build things for the web, watch anime, read manga, and listen to a lot of music.</p>
<p class="home-note">This is where I keep my projects and interests. For a more personal update, there’s my <a href="/now/">now page</a>.</p>

{% assign library = anilist | library %}
<section class="home-activity" aria-labelledby="activity-heading">
  <div class="section-heading">
    <h2 id="activity-heading">Currently into</h2>
    <a href="/anilist/">Full AniList list ↗</a>
  </div>
  <div class="activity-grid">
    <section class="activity-section" aria-labelledby="watching-heading">
      <h3 id="watching-heading">Watching</h3>
      {% for entry in library.watching limit: 3 %}
        {% include "anilist-current-item.liquid", media: entry.media, entry: entry, kind: "anime", progress_type: "episodes" %}
      {% else %}
        <p class="activity-empty">Nothing on the watch list right now.</p>
      {% endfor %}
    </section>
    <section class="activity-section" aria-labelledby="reading-heading">
      <h3 id="reading-heading">Reading</h3>
      {% for entry in library.reading limit: 3 %}
        {% include "anilist-current-item.liquid", media: entry.media, entry: entry, kind: "manga", progress_type: "chapters" %}
      {% else %}
        <p class="activity-empty">Nothing on the reading list right now.</p>
      {% endfor %}
    </section>
  </div>
</section>

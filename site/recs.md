---
layout: page.liquid
templateEngineOverride: liquid
title: Recommendations
category: Interests
description: "Things I’d like to pass along, plus what I’m watching and reading."
permalink: /recs/
---

<section class="recommendations" aria-labelledby="picks-heading">
  <h2 id="picks-heading">My picks</h2>
  <p class="recommendations-empty">I haven’t added any recommendations yet.</p>
</section>

{% assign library = anilist | library %}
<section class="current-shelf" aria-labelledby="current-heading">
  <h2 id="current-heading">On my list</h2>
  <p>My current anime and manga from <a href="/anilist/">AniList</a>.</p>
  <h3>Watching</h3>
  <div class="anilist-current-list">
    {% for entry in library.watching %}
      {% include "anilist-current-item.liquid", media: entry.media, entry: entry, kind: "anime", progress_type: "episodes" %}
    {% else %}
      <p class="anilist-empty">Nothing on the watch list right now.</p>
    {% endfor %}
  </div>
  <h3>Reading</h3>
  <div class="anilist-current-list">
    {% for entry in library.reading %}
      {% include "anilist-current-item.liquid", media: entry.media, entry: entry, kind: "manga", progress_type: "chapters" %}
    {% else %}
      <p class="anilist-empty">Nothing on the reading list right now.</p>
    {% endfor %}
  </div>
</section>

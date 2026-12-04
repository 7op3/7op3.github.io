---
layout: page.liquid
templateEngineOverride: liquid
title: Recommendations
category: Interests
description: "Things I’d like to pass along, plus what I’m watching and reading."
permalink: /recs/
---

<p>I haven’t added any recommendations yet.</p>
{% assign library = anilist | library %}
<section class="recommendations-shelf" aria-labelledby="current-heading">
  <h2 id="current-heading">On my list</h2>
  <p>My current anime and manga from <a href="/anilist/">AniList</a>.</p>
  <div class="current-shelf">
    {% for entry in library.current %}
      {% include "anilist-current-item.liquid", media: entry.media, entry: entry, kind: entry.kind %}
    {% else %}<p>Nothing on my current list right now.</p>{% endfor %}
  </div>
</section>

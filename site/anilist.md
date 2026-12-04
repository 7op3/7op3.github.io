---
layout: page.liquid
templateEngineOverride: liquid
title: AniList
category: Watching & reading
description: "My anime and manga, grouped by progress. Updated every six hours."
permalink: /anilist/
---

{% assign library = anilist | library %}
<div class="collection-summary">
  <div class="anilist-stats" id="anilist-stats">
    <span class="stat-item"><strong>{{ library.animeCount }}</strong> anime</span>
    <span class="stat-item"><strong>{{ library.mangaCount }}</strong> manga</span>
    <span class="stat-item"><strong>{{ library.completedCount }}</strong> completed in total</span>
  </div>
  <a href="https://anilist.co/user/warps">My profile ↗</a>
</div>
<div id="anilist-media" data-collection aria-label="Anime and manga collection">
  <div class="anilist-filters" role="group" aria-label="Filter by media type" hidden>
    <button type="button" class="filter-btn active" data-filter="all" aria-pressed="true">All</button>
    <button type="button" class="filter-btn" data-filter="anime" aria-pressed="false">Anime</button>
    <button type="button" class="filter-btn" data-filter="manga" aria-pressed="false">Manga</button>
  </div>
  {% for section in library.sections %}
    <section data-collection-section data-type="{{ section.kind }}" aria-labelledby="section-{{ section.id }}">
      <h2 class="anilist-section-title" id="section-{{ section.id }}">{{ section.title }} <span class="section-count">{{ section.entries.size }}</span></h2>
      <div class="anilist-list" data-media-list data-list-name="{{ section.title }}">
        {% for entry in section.entries %}
          {% include "anilist-item.liquid", media: entry.media, entry: entry, kind: section.kind %}
        {% endfor %}
      </div>
    </section>
  {% else %}
    <p class="anilist-empty">AniList data is unavailable. You can still visit <a href="https://anilist.co/user/warps">my profile</a>.</p>
  {% endfor %}
  <p class="anilist-empty" data-filter-empty hidden>No titles in this category.</p>
</div>
<script src="/assets/pagination.js" defer></script>

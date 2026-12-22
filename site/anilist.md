---
layout: base.liquid
templateEngineOverride: liquid
title: AniList
description: "My anime and manga, grouped by progress."
permalink: /anilist/
---

{% assign library = anilist | library %}
<header class="page-heading">
  <div><p class="eyebrow">THE COLLECTION</p><h1>Anime & manga<span>.</span></h1><p>{{ description }}</p></div>
  <a class="subtle-button" href="https://anilist.co/user/warps">warps on AniList <span class="arrow" aria-hidden="true">↗</span></a>
</header>
<div class="stats-grid" aria-label="Collection totals">
  <div class="tile stat"><span class="eyebrow">ANIME</span><strong>{{ library.animeCount }}<small>titles</small></strong></div>
  <div class="tile stat"><span class="eyebrow">MANGA</span><strong>{{ library.mangaCount }}<small>titles</small></strong></div>
  <div class="tile stat"><span class="eyebrow">EPISODES</span><strong>{{ library.episodesWatched | number_format }}<small>watched</small></strong></div>
  <div class="tile stat"><span class="eyebrow">CHAPTERS</span><strong>{{ library.chaptersRead | number_format }}<small>read</small></strong></div>
  <div class="tile stat"><span class="eyebrow">MEAN SCORE</span><strong>{% if library.scoredCount %}{{ library.meanScore }}<small>/10</small>{% else %}—<small>no scores</small>{% endif %}</strong></div>
  <div class="tile stat"><span class="eyebrow">COMPLETED</span><strong>{{ library.completedCount }}<small>in total</small></strong></div>
</div>
<div class="collection-controls" data-library-controls hidden>
  <div class="segments" role="group" aria-label="Media type">
    <button type="button" data-kind="all" aria-pressed="true">All titles</button>
    <button type="button" data-kind="anime" aria-pressed="false">Anime</button>
    <button type="button" data-kind="manga" aria-pressed="false">Manga</button>
  </div>
  <div class="library-filters">
    <label class="search status-filter"><span class="sr-only">Status</span><select data-status-filter aria-label="Filter by status">
      <option value="all">All statuses</option>
      {% for filter in library.statusFilters %}<option value="{{ filter.value }}">{{ filter.label | escape }}</option>{% endfor %}
    </select></label>
    <label class="search"><span aria-hidden="true">⌕</span><input type="search" placeholder="Find a title…" aria-label="Find an anime or manga"></label>
  </div>
</div>
<div class="library">
  {% for section in library.sections %}
  {% if section.planned %}
  <details class="tile library-section planned-section" data-kind="{{ section.kind }}" data-status="{{ section.status }}" data-size="{% if section.entries.size == 1 %}single{% elsif section.entries.size < 4 %}few{% else %}many{% endif %}">
    <summary class="tile-top planned-toggle">
      <h2 id="section-{{ section.id }}">{{ section.title | escape }} <span class="section-count">{{ section.entries.size }}</span></h2>
      <span class="eyebrow planned-hint"><span class="when-closed">SHOW</span><span class="when-open">HIDE</span></span>
    </summary>
    <div class="media-grid">
      {% for entry in section.entries %}{% include "anilist-item.liquid", media: entry.media, entry: entry, kind: section.kind %}{% endfor %}
    </div>
  </details>
  {% else %}
  <section class="tile library-section" data-kind="{{ section.kind }}" data-status="{{ section.status }}" data-size="{% if section.entries.size == 1 %}single{% elsif section.entries.size < 4 %}few{% else %}many{% endif %}" aria-labelledby="section-{{ section.id }}">
    <div class="tile-top"><h2 id="section-{{ section.id }}">{{ section.title | escape }} <span class="section-count">{{ section.entries.size }}</span></h2><span class="eyebrow">{{ section.kind | upcase }}</span></div>
    <div class="media-grid">
      {% for entry in section.entries %}{% include "anilist-item.liquid", media: entry.media, entry: entry, kind: section.kind %}{% endfor %}
    </div>
  </section>
  {% endif %}
  {% else %}<p>AniList data is unavailable. You can still visit <a href="https://anilist.co/user/warps">my profile</a>.</p>{% endfor %}
</div>
<p class="empty-message" role="status" hidden>No titles found. Try another search or media type.</p>
<p class="sync-note">From my AniList snapshot{% if anilist.fetchedAt %} · Last updated <time datetime="{{ anilist.fetchedAt | escape }}">{{ anilist.fetchedAt | date: "%Y-%m-%d %H:%M", "UTC" }} UTC</time>{% endif %} · Refreshed every six hours</p>
<script src="/assets/pagination.js" defer></script>

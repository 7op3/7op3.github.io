---
layout: page.liquid
templateEngineOverride: liquid
title: Socials
category: Elsewhere
description: "My accounts around the web."
permalink: /socials/
---

<ul class="social-list">
{% for social in site.socials %}
  <li><a href="{{ social.url | escape }}"><span><span class="social-name">{{ social.name | escape }}</span><span class="social-handle">{{ social.handle | escape }}</span></span><span class="social-arrow" aria-hidden="true">↗</span></a></li>
{% endfor %}
</ul>

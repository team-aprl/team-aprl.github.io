---
---
// Jekyll bundles each controller once. Only run the ones listed by the current page.
(() => {
  const controllers = {
    {% assign scripts = site.pages | map: 'extra_scripts' | compact | uniq %}
    {% for script in scripts %}
    "{{ script }}": (signal) => {
      {% include_relative {{ script }} %}
    },
    {% endfor %}
  };
  {% include_relative lightbox.js %}
  {% include_relative header-stickiness.js %}
  {% include_relative nav-toggle.js %}
  {% include_relative contact-copy.js %}
  {% include navigation.js %}
  {% include_relative site-search.js %}
})();

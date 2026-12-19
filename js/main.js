(function () {
  'use strict';

  var year = document.querySelector('[data-year]');
  if (year) year.textContent = String(new Date().getFullYear());

  // Highlight the section currently in view in the left-hand navigation.
  var links = Array.prototype.slice.call(document.querySelectorAll('[data-toc]'));
  if (!links.length || !('IntersectionObserver' in window)) return;

  var byId = {};
  links.forEach(function (link) { byId[link.getAttribute('href').slice(1)] = link; });

  var visible = {};
  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) { visible[entry.target.id] = entry.isIntersecting; });
    var current = null;
    links.some(function (link) {
      var id = link.getAttribute('href').slice(1);
      if (visible[id]) { current = id; return true; }
      return false;
    });
    links.forEach(function (link) {
      if (link === byId[current]) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });
  }, { rootMargin: '-35% 0px -55% 0px' });

  Object.keys(byId).forEach(function (id) {
    var section = document.getElementById(id);
    if (section) observer.observe(section);
  });
})();

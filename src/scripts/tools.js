import { ALL_CATEGORIES_FILTER, ALL_TOOLS_FILTER, TOOL_CATEGORIES } from '../data/tools.js';
import { T } from './lang.js';
import { mountFigure } from './figure.js';
import spec from './figures/rack.js';
import { shelfIndex } from '../lib/form-figures.js';

export function initTools() {
  const root = document.getElementById('fig-tools');
  const cards = [...root.querySelectorAll('.tool')];
  const groups = [...root.querySelectorAll('[data-tool-group]')];
  const count = root.querySelector('[data-tools-count]');
  let activeFilter = ALL_TOOLS_FILTER;
  let activeCategory = ALL_CATEGORIES_FILTER;
  const figure = mountFigure('tools-stage', spec, 0);

  function applyFilters() {
    for (const card of cards) {
      const matchesTag = activeFilter === ALL_TOOLS_FILTER || card.dataset.toolTags.split(' ').includes(activeFilter);
      const matchesCategory = activeCategory === ALL_CATEGORIES_FILTER || card.dataset.toolCat === activeCategory;
      card.hidden = !(matchesTag && matchesCategory);
    }

    const shown = TOOL_CATEGORIES.map(() => 0);
    for (const group of groups) {
      const visibleInGroup = group.querySelectorAll('.tool:not([hidden])').length;
      shown[TOOL_CATEGORIES.findIndex((category) => category.id === group.dataset.toolGroup)] = visibleInGroup;
      const badge = group.querySelector('[data-group-count]');
      if (badge) badge.textContent = String(visibleInGroup);
      group.hidden = visibleInGroup === 0;
    }

    const visibleTotal = cards.filter((card) => !card.hidden).length;
    count.textContent = T.tools.shown(visibleTotal, cards.length);
    figure.set(shelfIndex(TOOL_CATEGORIES, activeCategory), shown);
  }

  root.addEventListener('click', (event) => {
    const filterBtn = event.target.closest('[data-tool-filter]');
    if (filterBtn) {
      activeFilter = filterBtn.dataset.toolFilter;
      for (const other of root.querySelectorAll('[data-tool-filter]')) {
        other.setAttribute('aria-pressed', String(other === filterBtn));
      }
      applyFilters();
      return;
    }

    const categoryBtn = event.target.closest('[data-tool-category]');
    if (categoryBtn) {
      activeCategory = categoryBtn.dataset.toolCategory;
      for (const other of root.querySelectorAll('[data-tool-category]')) {
        other.setAttribute('aria-pressed', String(other === categoryBtn));
      }
      applyFilters();
    }
  });

  applyFilters();
}

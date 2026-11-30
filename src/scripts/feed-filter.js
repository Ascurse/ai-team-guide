import { isFilterEmpty, nextFilterType, searchWithType, typeFromSearch } from '../lib/posts.mjs';

const row = document.querySelector('.feed-filter');

if (row) {
  const buttons = [...row.querySelectorAll('button')];
  const items = [...document.querySelectorAll('.post-list > li[data-type]')];
  const types = items.map((item) => item.dataset.type);
  const emptyLine = document.querySelector('.feed-empty-type');
  let current = typeFromSearch(location.search);

  const apply = () => {
    for (const button of buttons) button.setAttribute('aria-pressed', String((button.dataset.type ?? null) === current));
    for (const item of items) item.hidden = current !== null && item.dataset.type !== current;
    if (emptyLine) emptyLine.hidden = !isFilterEmpty(types, current);
  };

  row.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    current = nextFilterType(current, button.dataset.type ?? null);
    history.replaceState(history.state, '', `${location.pathname}${searchWithType(location.search, current)}${location.hash}`);
    apply();
  });

  apply();
  row.hidden = false;
}

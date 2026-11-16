import * as ru from '../data/skill.js';
import * as en from '../data/en/skill.js';
import { LANG, T } from './lang.js';
import { mountFigure } from './figure.js';
import spec from './figures/folder.js';
import { routineIndex } from '../lib/form-figures.js';

const { SKILL_ROUTINES } = LANG === 'en' ? en : ru;

const LABEL_RESET_MS = 2000;

export function initSkill() {
  const root = document.getElementById('fig-skill');
  const figure = mountFigure('skill-stage', spec, 0);

  async function copy(button) {
    const label = button.textContent;
    try {
      await navigator.clipboard.writeText(button.dataset.copy);
      button.textContent = T.copy.copied;
    } catch {
      button.textContent = T.copy.failed;
    }
    setTimeout(() => { button.textContent = label; }, LABEL_RESET_MS);
  }

  root.addEventListener('click', (event) => {
    const copyButton = event.target.closest('[data-copy]');
    if (copyButton) { copy(copyButton); return; }
    const button = event.target.closest('[data-routine]');
    if (!button) return;
    for (const other of root.querySelectorAll('[data-routine]')) other.setAttribute('aria-pressed', String(other === button));
    for (const panel of root.querySelectorAll('[data-panel]')) panel.hidden = panel.dataset.panel !== button.dataset.routine;
    figure.set(routineIndex(SKILL_ROUTINES, button.dataset.routine));
  });
}

import { animate, inView, scroll, stagger } from 'motion';
import * as ruCycle from '../data/cycle.js';
import * as enCycle from '../data/en/cycle.js';
import { LANG, T } from './lang.js';
import { mountFigure } from './figure.js';
import ringSpec from './figures/ring.js';
import { cycleStation } from '../lib/scheme-figures.js';

const { CYCLE_FRAMES, CYCLE_NODES, VERDICT_NO, VERDICT_YES } = LANG === 'en' ? enCycle : ruCycle;
const $ = (id) => document.getElementById(id);
const SETTLE = { duration: 0.3, ease: [0.16, 1, 0.3, 1] };
const NODE_ENTER = 0.06;
const CHIP_ENTER = 0.02;
const READS_START = 0.3;
const FLIGHT_START = 0.9;
const FLIGHT_STAGGER = 0.09;
const FLIGHT_DURATION = 0.5;
const TICK_DURATION = 0.5;

export const isCalm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function initCycle() {
  if (isCalm()) return;
  const figure = $('fig-cycle');
  const run = $('cy-run');
  const verdicts = { [VERDICT_NO]: run.dataset.no, [VERDICT_YES]: run.dataset.yes };
  let current = -1;

  run.hidden = false;
  figure.classList.add('is-live');
  const ring = mountFigure('cycle-stage', ringSpec, cycleStation(CYCLE_FRAMES[0]));

  function show(index) {
    const frame = CYCLE_FRAMES[index];
    current = index;
    ring.set(cycleStation(frame));
    const stage = CYCLE_NODES.find((node) => node.id === frame.node).name;
    $('cy-count').textContent = `${T.cycle.step(index + 1, CYCLE_FRAMES.length)} · ${stage}${verdicts[frame.verdict] ?? ''}`;
    $('cy-text').textContent = frame.text;
    animate($('cy-text'), { opacity: [0, 1], y: [6, 0] }, { duration: 0.2 });
  }

  show(0);
  scroll((progress) => {
    const index = Math.min(CYCLE_FRAMES.length - 1, Math.floor(progress * CYCLE_FRAMES.length));
    if (index !== current) show(index);
  }, { target: run });
}

let running = [];

function tick(el, delay) {
  const target = Number(el.textContent);
  el.textContent = 0;
  running.push(animate(0, target, { delay, duration: TICK_DURATION, onUpdate: (v) => { el.textContent = Math.round(v); } }));
}

function flyToMain(tree, sub, chip, delay) {
  const parent = tree.getBoundingClientRect();
  const from = sub.getBoundingClientRect();
  const to = chip.getBoundingClientRect();
  const fly = document.createElement('i');
  fly.className = 'k-result fly';
  fly.style.left = `${from.left - parent.left + from.width / 2}px`;
  fly.style.top = `${from.top - parent.top}px`;
  tree.append(fly);
  const flight = animate(fly, {
    x: [0, to.left - from.left - from.width / 2],
    y: [0, to.top - from.top],
    opacity: [0, 1],
  }, { delay, duration: FLIGHT_DURATION, ease: 'easeInOut' });
  running.push(flight);
  flight.then(() => {
    if (!fly.isConnected) return;
    fly.remove();
    chip.style.opacity = 1;
    running.push(animate(chip, { scale: [0, 1] }, SETTLE));
  });
}

export function flowDelegation(tree, { main, subs, results }) {
  if (isCalm()) return;
  // stop() дописывает в счётчик промежуточное значение, поэтому итоги запоминаем до него
  const totals = [main, subs, results].map((el) => [el, el.textContent]);
  running.forEach((control) => control.stop());
  running = [];
  totals.forEach(([el, text]) => { el.textContent = text; });
  tree.querySelectorAll('.fly').forEach((fly) => fly.remove());
  const mainChips = [...tree.querySelector('.node').querySelectorAll('.chips i')];
  const subNodes = [...tree.querySelectorAll('.node-sub')];

  if (!subNodes.length) {
    mainChips.forEach((chip) => { chip.style.opacity = 0; });
    running.push(animate(mainChips, { opacity: [0, 1], scale: [0, 1] }, { delay: stagger(CHIP_ENTER), duration: 0.2 }));
    tick(main, 0);
    return;
  }

  const reads = subNodes.flatMap((node) => [...node.querySelectorAll('.chips i')]);
  [...mainChips, ...reads, ...subNodes].forEach((el) => { el.style.opacity = 0; });
  running.push(animate(subNodes, { opacity: [0, 1], y: [-8, 0] }, { delay: stagger(NODE_ENTER), duration: 0.25 }));
  running.push(animate(reads, { opacity: [0, 1], scale: [0, 1] }, { delay: stagger(CHIP_ENTER, { startDelay: READS_START }), duration: 0.2 }));
  tick(subs, READS_START);
  subNodes.forEach((node, i) => flyToMain(tree, node, mainChips[i], FLIGHT_START + i * FLIGHT_STAGGER));
  tick(results, FLIGHT_START);
}

export function onFirstView(el, callback) {
  inView(el, () => { callback(); }, { amount: 0.4 });
}

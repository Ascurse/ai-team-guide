import * as ruDelegation from '../data/delegation.js';
import * as enDelegation from '../data/en/delegation.js';
import * as ruLadder from '../data/ladder.js';
import * as enLadder from '../data/en/ladder.js';
import { PRICES, compactCurve, money } from '../lib/sim.js';
import { LANG, T } from './lang.js';
import { flowDelegation, isCalm, onFirstView } from './motion.js';
import { mountFigure } from './figure.js';
import ladderSpec from './figures/ladder.js';
import deskSpec from './figures/desk.js';
import stepsSpec from './figures/steps.js';

const { DELEGATION_TASKS, FILE_READS, MAX_PARALLEL, splitReads } = LANG === 'en' ? enDelegation : ruDelegation;
const { LADDER, effortGainTo, ladderBars } = LANG === 'en' ? enLadder : ruLadder;

const $ = (id) => document.getElementById(id);
const MIN_STAIR = 0.02;
const LATE_COMPACT = 4;
const PHASE_SHARE = 0.6;
const CURVE_HEIGHT = 240;
const CURVE_PAD = { top: 16, right: 8, bottom: 22, left: 8 };

const press = (buttons, active) => buttons.forEach((b) => b.setAttribute('aria-pressed', String(b === active)));

export function initLadder() {
  const stairs = [...document.querySelectorAll('#l-stairs .stair')];
  const metrics = [...document.querySelectorAll('[data-metric]')];
  const levels = [...document.querySelectorAll('[data-level]')];
  const start = LADDER.findIndex((m) => m.id === stairs.find((b) => b.getAttribute('aria-pressed') === 'true')?.dataset.id);
  const figure = mountFigure('ladder-stage', ladderSpec, Math.max(start, 0));
  const shapeFigure = (metric) => figure.shape(ladderBars(metric).map((bar) => bar.share));
  shapeFigure('session');

  function showMetric(button) {
    press(metrics, button);
    shapeFigure(button.dataset.metric);
    ladderBars(button.dataset.metric).forEach((bar, i) => {
      stairs[i].querySelector('.stair-value').textContent = bar.label;
      stairs[i].querySelector('i').style.transform = `scaleY(${bar.share && Math.max(bar.share, MIN_STAIR)})`;
    });
  }

  function showModel(button) {
    press(stairs, button);
    const model = LADDER.find((m) => m.id === button.dataset.id);
    figure.set(LADDER.indexOf(model));
    const [input, output] = PRICES[model.id];
    $('l-name').textContent = model.name;
    $('l-use').textContent = model.use;
    $('l-facts').textContent = T.ladder.facts(model.speed, input, output);
  }

  function showEffort(button) {
    press(levels, button);
    const { level } = button.dataset;
    const msg = $('l-effort-msg');
    msg.className = level === 'max' ? 'msg alert' : 'msg';
    msg.textContent = level === 'low'
      ? T.ladder.effortLow
      : level === 'max'
        ? T.ladder.effortMax(effortGainTo(level))
        : T.ladder.effortGain(effortGainTo(level));
  }

  metrics.forEach((b) => { b.onclick = () => showMetric(b); });
  stairs.forEach((b) => { b.onclick = () => showModel(b); });
  levels.forEach((b) => { b.onclick = () => showEffort(b); });
}

const chips = (kind, count) => `<i class="k-${kind}"></i>`.repeat(count);

export function initDelegation() {
  const counts = [...document.querySelectorAll('[data-count]')];
  const figure = mountFigure('deleg-stage', deskSpec, +counts.find((b) => b.getAttribute('aria-pressed') === 'true').dataset.count);

  function render(button) {
    press(counts, button);
    const count = +button.dataset.count;
    figure.set(count);
    const shares = splitReads(count);
    const mainChips = count ? chips('result', count) : chips('read', FILE_READS);
    const subs = shares.map((reads) => `<div class="node node-sub"><strong>${T.delegation.subagent}</strong><div>${T.delegation.subagentRole}</div><div class="chips">${chips('read', reads)}</div></div>`).join('');
    $('d-tree').innerHTML = `<div class="node"><strong>${T.delegation.main}</strong><div>${T.delegation.mainRole}</div><div class="chips">${mainChips}</div></div>${count ? `<div class="subs">${subs}</div>` : ''}`;
    $('d-main').textContent = count ? 0 : FILE_READS;
    $('d-subs').textContent = count ? FILE_READS : 0;
    $('d-results').textContent = count;
    const msg = $('d-msg');
    msg.className = count > MAX_PARALLEL ? 'msg alert' : 'msg';
    msg.textContent = count === 0
      ? T.delegation.noSubagents
      : count > MAX_PARALLEL
        ? T.delegation.overLimit
        : T.delegation.withSubagents;
  }

  function renderTask() {
    const task = DELEGATION_TASKS[+$('d-task').value];
    $('d-verdict').textContent = task.yes ? T.delegation.yes : T.delegation.no;
    $('d-why').textContent = task.why;
  }

  let hasPlayed = false;
  const play = () => {
    hasPlayed = true;
    flowDelegation($('d-tree'), { main: $('d-main'), subs: $('d-subs'), results: $('d-results') });
  };

  counts.forEach((b) => { b.onclick = () => { render(b); play(); }; });
  $('d-replay').hidden = isCalm();
  $('d-replay').onclick = () => { render(counts.find((b) => b.getAttribute('aria-pressed') === 'true')); play(); };
  $('d-task').onchange = renderTask;
  render(counts.find((b) => b.getAttribute('aria-pressed') === 'true'));
  renderTask();
  onFirstView($('d-tree'), () => { if (!hasPlayed) play(); });
}

function drawCurve(svg, length, at, { plain, compacted, breakEven }) {
  const width = svg.clientWidth;
  const top = Math.max(...plain, ...compacted);
  const x = (turn) => CURVE_PAD.left + ((turn - 1) / (length - 1)) * (width - CURVE_PAD.left - CURVE_PAD.right);
  const y = (cost) => CURVE_HEIGHT - CURVE_PAD.bottom - (cost / top) * (CURVE_HEIGHT - CURVE_PAD.top - CURVE_PAD.bottom);
  const line = (totals) => totals.map((cost, i) => `${i ? 'L' : 'M'}${x(i + 1).toFixed(1)} ${y(cost).toFixed(1)}`).join('');
  const anchor = x(at) > width * 0.75 ? 'end' : 'start';
  const shift = anchor === 'end' ? -6 : 6;
  const paid = breakEven && `<circle class="dot" cx="${x(breakEven)}" cy="${y(compacted[breakEven - 1])}" r="5"/>`;
  svg.setAttribute('viewBox', `0 0 ${width} ${CURVE_HEIGHT}`);
  svg.innerHTML = `<line class="axis" x1="${CURVE_PAD.left}" x2="${width - CURVE_PAD.right}" y1="${CURVE_HEIGHT - CURVE_PAD.bottom}" y2="${CURVE_HEIGHT - CURVE_PAD.bottom}"/>
<line class="mark-line" x1="${x(at)}" x2="${x(at)}" y1="${CURVE_PAD.top}" y2="${CURVE_HEIGHT - CURVE_PAD.bottom}"/>
<text x="${x(at) + shift}" y="${CURVE_PAD.top + 4}" text-anchor="${anchor}">/compact</text>
<text x="${CURVE_PAD.left}" y="${CURVE_HEIGHT - 6}">${T.curve.axisTurn(1)}</text>
<text x="${width - CURVE_PAD.right}" y="${CURVE_HEIGHT - 6}" text-anchor="end">${T.curve.axisTurn(length)}</text>
<path class="plain" d="${line(plain)}"/><path class="comp" d="${line(compacted)}"/>${paid || ''}`;
}

export function initCurve() {
  const price = PRICES['GPT-6.1 Terra'];
  const length = $('c-length');
  const at = $('c-at');
  const svg = $('c-svg');
  const figure = mountFigure('curve-stage', stepsSpec, +at.value);
  figure.setTurns(+length.value);

  function render() {
    at.max = +length.value - 1;
    const turns = +length.value;
    const turn = Math.min(+at.value, +at.max);
    at.value = turn;
    figure.setTurns(turns);
    figure.set(turn);
    const curve = compactCurve(turns, turn, price);
    $('c-length-n').textContent = turns;
    $('c-at-n').textContent = turn;
    $('c-plain').textContent = money(curve.plain.at(-1));
    $('c-comp').textContent = money(curve.compacted.at(-1));
    $('c-saved').textContent = (curve.saved < 0 ? '−' : '') + money(Math.abs(curve.saved));
    const msg = $('c-msg');
    msg.className = curve.breakEven ? 'msg' : 'msg alert';
    msg.textContent = curve.breakEven
      ? T.curve.paidBack(curve.steps)
      : turns - turn <= LATE_COMPACT
        ? T.curve.tooLate(turns - turn)
        : T.curve.tooEarly;
    drawCurve(svg, turns, turn, curve);
  }

  length.oninput = render;
  at.oninput = render;
  $('c-phase').onclick = () => { at.value = Math.round(+length.value * PHASE_SHARE); render(); };
  $('c-late').onclick = () => { at.value = +length.value - 2; render(); };
  new ResizeObserver(render).observe(svg);
  render();
}

const source = 'https://github.com/Ameen-GAMAL/floor-plan-studio/blob/7837c198347b40a364238f0763747767b8318786/outputs/';
const rooms = ['Meeting room', 'Reception', 'Shared workroom', 'Private office A', 'Private office B'];
const fixtures = {
  baseline: {
    label: 'Baseline brief',
    title: 'Five rooms within the baseline brief',
    detail: 'The baseline meeting room clears the 18.00 m² minimum. Select a room to see how the independent validator measured it.',
    values: [[20.90, 18, 28], [19.00, 16, 22], [26.98, 24, 32], [18.62, 16, 22], [19.00, 16, 22]],
  },
  changed: {
    label: 'Larger meeting room',
    title: '24.13 m² measured for the meeting room',
    detail: 'Raising the minimum to 24.00 m² changed the plan. The two private offices shrank while staying within their required area ranges.',
    values: [[24.13, 24, 28], [19.00, 16, 22], [26.98, 24, 32], [16.15, 16, 22], [18.24, 16, 22]],
  },
  impossible: {
    label: 'Infeasible brief',
    title: 'The room minimums exceed the shell',
    detail: 'The rooms require 172.00 m² and the inside shell has only 149.76 m². The prototype stops before solving and keeps the mandatory minimums intact.',
  },
};

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

const area = value => `${value.toFixed(2)} m²`;

export function mountFloor(root) {
  const controller = new AbortController();
  const options = { signal: controller.signal };
  const panel = element('section', 'demo-panel vf-demo vf-floor');
  const choices = element('div', 'demo-controls vf-controls');
  choices.setAttribute('role', 'group');
  choices.setAttribute('aria-label', 'Recorded plan variants');
  const content = element('div', 'vf-layout');
  const figure = element('div', 'vf-floor-figure');
  const plan = element('img', 'vf-plan');
  plan.width = 915;
  plan.height = 630;
  const proof = element('div', 'vf-proof');
  proof.hidden = true;
  proof.append(element('h3', 'vf-heading', 'Area shortfall'));
  for (const [label, value, marker] of [
    ['Total room minimums', 172, 'is-demand'],
    ['Available inside shell', 149.76, 'is-capacity'],
  ]) {
    const bar = element('div', 'vf-proof-bar');
    const copy = element('p', 'vf-proof-placeholder');
    copy.append(element('span', '', label), element('strong', '', area(value)));
    const track = element('div', 'vf-proof-track');
    track.setAttribute('aria-hidden', 'true');
    const fill = element('span', marker);
    fill.style.width = `${value / 172 * 100}%`;
    track.append(fill);
    bar.append(copy, track);
    proof.append(bar);
  }
  proof.append(element('p', 'vf-proof-total', '22.24 m² short before circulation and partitions'));
  figure.append(plan, proof);

  const aside = element('div', 'vf-inspector');
  const summary = element('div', 'vf-stage');
  summary.setAttribute('aria-live', 'polite');
  const outcome = element('p', 'vf-kicker');
  const heading = element('h3', 'vf-heading');
  const detail = element('p', 'vf-detail');
  summary.append(outcome, heading, detail);
  const roomLabel = element('label', 'vf-room-label', 'Inspect a room');
  const room = element('select', 'vf-select');
  rooms.forEach((name, index) => {
    const option = element('option', '', name);
    option.value = String(index);
    room.append(option);
  });
  roomLabel.append(room);
  const facts = element('dl', 'vf-facts');
  facts.setAttribute('aria-live', 'polite');
  const values = ['Measured area', 'Required range'].map(label => {
    const pair = element('div', 'vf-fact');
    const value = element('dd');
    pair.append(element('dt', '', label), value);
    facts.append(pair);
    return value;
  });
  const links = element('div', 'vf-links');
  const download = element('a', 'vf-link vf-download', 'Download SVG');
  const evidence = element('a', 'vf-link', 'Open recorded result');
  links.append(download, evidence);
  aside.append(summary, roomLabel, facts, links);
  content.append(figure, aside);
  panel.append(choices, content, element('p', 'demo-muted vf-note',
    'This walkthrough displays recorded solver outputs over synthetic briefs. Geometry validation is limited to the implemented checks. Architectural and regulatory review remain unverified.'));

  let current = 'baseline';
  const controls = Object.entries(fixtures).map(([key, fixture]) => {
    const button = element('button', 'vf-choice', fixture.label);
    button.type = 'button';
    button.addEventListener('click', () => {
      room.value = '0';
      show(key);
    }, options);
    choices.append(button);
    return [key, button];
  });

  function showRoom() {
    const measured = fixtures[current].values?.[Number(room.value)];
    if (!measured) return;
    values[0].textContent = area(measured[0]);
    values[1].textContent = `${measured[1].toFixed(2)}–${measured[2].toFixed(2)} m²`;
  }

  function show(key) {
    current = key;
    const fixture = fixtures[key];
    const feasible = Boolean(fixture.values);
    controls.forEach(([name, button]) => button.setAttribute('aria-pressed', String(name === key)));
    heading.textContent = fixture.title;
    detail.textContent = fixture.detail;
    outcome.textContent = feasible ? 'Geometry checks passed' : 'Infeasible before solving';
    plan.hidden = !feasible;
    proof.hidden = feasible;
    roomLabel.hidden = !feasible;
    facts.hidden = !feasible;
    download.hidden = !feasible;
    evidence.href = `${source}${key}-result.json`;
    if (feasible) {
      plan.alt = `${fixture.label} dimensioned layout with five rooms, corridor, and indicative furniture`;
      plan.src = new URL(`./assets/floor-${key}.svg`, import.meta.url).href;
      download.href = plan.src;
      download.download = `synthetic-floor-${key}.svg`;
      showRoom();
    }
  }

  room.addEventListener('change', showRoom, options);
  root.replaceChildren(panel);
  show('baseline');
  return () => controller.abort();
}

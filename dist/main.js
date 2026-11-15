const projects = [
  {
    id: 'floor',
    title: 'Constraint Optimization for Floor Plans',
    lane: 'Optimization · Floor Plan Studio',
    summary: 'Turn an office brief into layout constraints and check the solver’s output with independent geometry validation.',
    measure: '24.13 m² revised meeting room',
    kind: 'Recorded solver example',
    intro: 'Compare a baseline, a larger meeting room, and a brief that the solver rejects. Inspect rooms and download either feasible plan.',
    finding: 'The recorded solver run increased the meeting room from 20.90 to 24.13 m². The third brief requests more area than the usable shell offers. Feasibility here follows the fixture’s rules.',
    repository: 'floor-plan-studio',
    commit: '7837c198347b40a364238f0763747767b8318786',
    evidence: [['Solver evidence', 'docs/media/capture.json'], ['Narrated walkthrough', 'docs/media/floor-plan-walkthrough.mp4']],
    load: async () => (await import('./floor-demo.js')).mountFloor,
  },
  {
    id: 'search',
    title: 'Hybrid Search & Retrieval Evaluation',
    lane: 'Applied AI · Information retrieval',
    summary: 'Build lexical, dense, and hybrid rankings, then compare them on held-out queries with relevance judgments.',
    measure: '0.7228 hybrid nDCG@10 on SciFact',
    kind: 'Live keyword ranking',
    intro: 'Type a query or pick a suggestion. BM25 ranks eight sample notes in your browser and shows which query terms contribute.',
    finding: 'On 300 SciFact test queries, the repository’s hybrid run scored 0.7228 nDCG@10, compared with 0.6839 for BM25. The browser uses its own eight-note corpus and runs lexical ranking only.',
    repository: 'Advanced-Information-Retrieval-System',
    commit: 'da3f34c105a054cd4121ac11c0c6d40c42c2facc',
    evidence: [['SciFact benchmark', 'benchmarks/scifact/summary.json']],
    art: ['Ranking experiment', 'BM25 → hybrid retrieval', ['SciFact', '300 test queries']],
    load: async () => (await import('./interactive-demos.js')).mountSearch,
  },
  {
    id: 'vision',
    title: 'Computer Vision for PPE Monitoring',
    lane: 'Computer vision · VisionGuard Safety AI',
    summary: 'Track detections over time and store the evidence behind a PPE alert for later review.',
    measure: '216 CPU timing observations across 24 clip frames',
    kind: 'Synthetic event replay',
    intro: 'Step through a six-second fixture and inspect the recorded event emitted by the helmet rule.',
    finding: 'The fixture verifies the rule and its event record using synthetic detections. The repository documents its CPU benchmark separately. Field accuracy requires labeled footage and independent validation.',
    repository: 'VisionGuard-Safety-AI',
    commit: '00d508b4299f25453a7e9f71061f93d0e5f09fb5',
    evidence: [['CPU benchmark manifest', 'benchmarks/cpu-steelwork/manifest.json'], ['Replay generator', 'scripts/synthetic_demo.py']],
    art: ['Synthetic event log', 'Helmet alert at 2.1 s', ['Frame 21', 'Recorded rule output']],
    load: async () => (await import('./vision-demo.js')).mountVision,
  },
  {
    id: 'agents',
    title: 'Local AI Agents for Data Investigation',
    lane: 'Agentic AI · Data verification',
    summary: 'Use a local language model to investigate CSV data, with independent Python checks for totals and coverage.',
    measure: 'Three reproducible synthetic scenarios',
    kind: 'Live data checks',
    intro: 'Switch fixtures and toggle duplicate handling. Coverage, transaction counts, and totals are recalculated in the browser.',
    finding: 'The full project offers a local Ollama workflow with a record of tool calls and budget use. This browser sample runs the deterministic checks on the repository’s synthetic scenarios.',
    repository: 'data-investigation-agents',
    commit: '25bc4992ff65c8f5df2ac273bf1b701f4c93567c',
    evidence: [['Example investigation', 'docs/example/report.md']],
    art: ['Investigation checks', 'Coverage → duplicates → totals', ['3 scenarios', 'Synthetic data']],
    load: async () => (await import('./interactive-demos.js')).mountInvestigation,
  },
  {
    id: 'credit',
    title: 'Fairness-Gated MLOps for Credit Risk',
    lane: 'MLOps · Model validation',
    summary: 'Build a reproducible training and monitoring pipeline with a release gate based on held-out fairness metrics.',
    measure: '0.1688 equalized-odds gap blocked release',
    kind: 'Fairness threshold explorer',
    intro: 'Explore the held-out group metrics and adjust a hypothetical cutoff to see how the selected gap compares.',
    finding: 'The recorded release stayed blocked. Its held-out equalized-odds gap for the sex attribute exceeded the configured 0.10 limit. The browser shows aggregate evaluation evidence.',
    repository: 'credit-risk-mlops-fairness',
    commit: '8a985eccf1c9135c91851c9842b0e7beda2cbbe4',
    evidence: [['Held-out fairness report', 'docs/evidence/validation-test-v2/fairness_report.json']],
    art: ['Held-out fairness gate', '0.1688 observed · 0.10 limit', ['Release blocked', 'Aggregate metrics']],
    load: async () => (await import('./benchmark-demos.js')).mountCredit,
  },
  {
    id: 'mhealth',
    title: 'Time-Series ML for Activity Recognition',
    lane: 'Model evaluation · MHEALTH benchmark',
    summary: 'Compare four wearable-sensor classifiers and a selection policy with a whole person held out in each fold.',
    measure: '0.9577 mean macro F1 for logistic regression',
    kind: 'Held-out benchmark explorer',
    intro: 'Choose a held-out participant and a model. Compare macro F1 and accuracy across models, and inspect the aggregate result.',
    finding: 'Logistic regression averaged 0.9577 macro F1 across held-out subjects, with a 95% subject-bootstrap interval of 0.9302–0.9818. The selection policy picked logistic regression in all ten folds. The browser ships aggregate results only.',
    repository: 'Multi-Model-Benchmarking-MHEALTH',
    commit: 'f193f1f583e2347c048f97718077d84fc3805dfb',
    evidence: [['Nested evaluation results', 'results/nested/benchmark_results.md']],
    art: ['Leave-one-subject-out evaluation', '10 held-out participants', ['Macro F1', 'Subject bootstrap']],
    load: async () => (await import('./benchmark-demos.js')).mountMhealth,
  },
];
const projectOrder = ['agents', 'search', 'credit', 'vision', 'mhealth', 'floor'];

function element(tag, content, className) {
  const node = document.createElement(tag);
  if (content) node.textContent = content;
  if (className) node.className = className;
  return node;
}

function link(label, url, className = 'text-link') {
  const node = element('a', label, className);
  node.href = url;
  node.append(element('span', '↗'));
  node.lastChild.setAttribute('aria-hidden', 'true');
  return node;
}

function github(project, view, path = '') {
  return `https://github.com/Ameen-GAMAL/${project.repository}/${view}/${project.commit}${path ? '/' + path : ''}`;
}

function projectCard(project) {
  const card = element('article', '', 'project-card');
  const art = element('div', '', `project-art art-${project.id}`);
  art.setAttribute('aria-hidden', 'true');
  if (project.art) {
    const [label, value, tags] = project.art;
    const console = element('div', '', 'art-console');
    const pills = element('div', '', 'art-pills');
    pills.append(...tags.map(tag => element('span', tag)));
    console.append(element('small', label), element('strong', value), pills);
    art.append(console);
  } else {
    const image = element('img');
    image.src = 'assets/studio-hero.jpg';
    image.alt = '';
    image.loading = 'lazy';
    art.append(image);
  }

  const body = element('div', '', 'card-body');
  const metric = element('div', '', 'card-meta');
  const dot = element('i');
  dot.setAttribute('aria-hidden', 'true');
  metric.append(dot, element('span', project.measure));
  const actions = element('div', '', 'card-actions');
  const demoLink = link('Try demo', `#demo-${project.id}`, 'primary');
  demoLink.setAttribute('aria-label', `Try demo for ${project.title}`);
  const [evidenceTitle, evidencePath] = project.evidence[0];
  const evidenceLink = link('Evidence', github(project, 'blob', evidencePath));
  evidenceLink.setAttribute('aria-label', `${evidenceTitle} for ${project.title}`);
  const sourceLink = link('Source code', github(project, 'tree'));
  sourceLink.setAttribute('aria-label', `Source code for ${project.title}`);
  actions.append(demoLink, evidenceLink, sourceLink);
  const scope = element('p', project.kind, 'card-scope');
  body.append(element('p', project.lane, 'card-lane'), element('h3', project.title), element('p', project.summary), metric, scope, actions);
  card.append(art, body);
  return card;
}

const grid = document.querySelector('#project-grid');
const dialog = document.querySelector('#project-dialog');
const closeButton = document.querySelector('#close-demo');
const host = document.querySelector('#demo-host');
const heading = document.querySelector('#dialog-title');
const intro = document.querySelector('#dialog-intro');
const kind = document.querySelector('#dialog-kind');
const notes = document.querySelector('#case-note');
const links = document.querySelector('#dialog-links');
let dispose;
let openProject;
let previousHash = '';
let trigger;
let run = 0;

grid.append(...projectOrder.map(id => projectCard(projects.find(project => project.id === id))));

function clearDemo() {
  run += 1;
  dispose?.();
  dispose = undefined;
  openProject = undefined;
  host.replaceChildren();
}

function closeDemo() {
  if (dialog.open) dialog.close();
}

async function syncDemo() {
  const project = projects.find(item => location.hash === `#demo-${item.id}`);
  if (!project) {
    closeDemo();
    return;
  }
  if (openProject === project.id) return;

  clearDemo();
  const currentRun = run;
  openProject = project.id;
  heading.textContent = project.title;
  intro.textContent = project.intro;
  kind.textContent = project.kind;
  notes.replaceChildren(element('h3', 'Evidence from the project'), element('p', project.finding));
  links.replaceChildren(link('Source code', github(project, 'tree')), ...project.evidence.map(
    ([label, path]) => link(label, github(project, 'blob', path)),
  ));
  const loading = element('p', 'Loading demo…', 'demo-muted');
  loading.setAttribute('role', 'status');
  host.replaceChildren(loading);
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;

  try {
    const mount = await project.load();
    if (currentRun !== run || !dialog.open) return;
    const panel = element('div');
    host.replaceChildren(panel);
    const cleanup = mount(panel);
    if (typeof cleanup === 'function') dispose = cleanup;
  } catch {
    if (currentRun !== run || !dialog.open) return;
    const error = element('p', 'The demo could not load. Reload this page to try again.', 'demo-muted');
    error.setAttribute('role', 'alert');
    host.replaceChildren(error);
  }
}

document.addEventListener('click', event => {
  const anchor = event.target.closest('a[href^="#demo-"]');
  if (!anchor || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  if (!dialog.open) {
    trigger = anchor;
    previousHash = location.hash.startsWith('#demo-') ? '#projects' : location.hash;
  }
});

closeButton.addEventListener('click', closeDemo);
dialog.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || event.isComposing) return;
  event.preventDefault();
  closeDemo();
});
dialog.addEventListener('close', () => {
  const closedId = openProject;
  clearDemo();
  if (location.hash === `#demo-${closedId}`) {
    history.replaceState(null, '', previousHash || location.pathname + location.search);
  }
  const fallback = closedId && grid.querySelector(`a[href="#demo-${closedId}"]`);
  (trigger || fallback)?.focus({ preventScroll: true });
  trigger = undefined;
  previousHash = '';
});

window.addEventListener('hashchange', syncDemo);
syncDemo();

const integer = new Intl.NumberFormat("en");

function node(tag, text = null, className = "") {
  const element = document.createElement(tag);
  if (text !== null) element.textContent = text;
  if (className) element.className = className;
  return element;
}

function table(labels, caption) {
  const element = node("table", null, "demo-table bench-table");
  const header = node("thead");
  const row = node("tr");
  const body = node("tbody");
  for (const label of labels) {
    const cell = node("th", label);
    cell.scope = "col";
    row.append(cell);
  }
  header.append(row);
  element.append(node("caption", caption, "bench-sr-only"), header, body);
  const wrapper = node("div", null, "bench-table-wrap");
  wrapper.tabIndex = 0;
  wrapper.setAttribute("role", "region");
  wrapper.setAttribute("aria-label", caption);
  wrapper.append(element);
  return { wrapper, element, body };
}

function rowLabel(text) {
  const cell = node("th", text);
  cell.scope = "row";
  return cell;
}

function selectControl(labelText, options, initial) {
  const label = node("label", null, "bench-control");
  const select = node("select");
  for (const [value, text] of options) {
    const option = node("option", text);
    option.value = value;
    select.append(option);
  }
  select.value = initial;
  label.append(node("span", labelText), select);
  return { label, select };
}

function liveLine() {
  const line = node("p", null, "demo-statline bench-summary");
  line.setAttribute("aria-live", "polite");
  line.setAttribute("aria-atomic", "true");
  return line;
}

async function mount(root, asset, loadingText, render) {
  if (!root) return;
  const loading = node("p", loadingText, "demo-muted");
  loading.setAttribute("role", "status");
  root.replaceChildren(loading);
  try {
    const response = await fetch(new URL(`./assets/${asset}`, import.meta.url));
    if (!response.ok) throw new Error("Benchmark data unavailable");
    const page = render(await response.json());
    root.replaceChildren(page);
  } catch {
    root.replaceChildren(node("p", "The interactive data is unavailable. The linked benchmark evidence has the full results.", "demo-muted"));
  }
}

const metric = value => value.toFixed(3);
const pointFormat = value => (100 * value).toFixed(2);
const gap = value => `${pointFormat(value)} pp`;
const pct = value => `${100 * value}%`;

function showMhealth(data) {
  const models = Object.keys(data.modelSummaries);
  const subjects = [...new Set(data.folds.map(row => row.subject))];
  const grouped = new Map(subjects.map(subject => [subject, data.folds.filter(row => row.subject === subject)]));
  if (subjects.length !== 10 || models.length !== 5 || data.folds.length !== 50 ||
      subjects.some(subject => grouped.get(subject).length !== models.length)) {
    throw new Error("Unexpected MHEALTH fold records");
  }

  const subject = selectControl("Held-out subject", subjects.map(id => [String(id), `Subject ${id}`]), String(subjects[0]));
  const model = selectControl("Model to inspect", models.map(name => [name, name]), "Selected pipeline");
  const container = node("div", null, "demo-panel benchmark-explorer");
  const controls = node("div", null, "demo-controls bench-controls");
  controls.append(subject.label, model.label);

  const summary = liveLine();
  const detail = node("p", null, "demo-muted");
  const results = table(["Model", "Macro-F1", "Accuracy", "Features"], "Held-out subject results by model");

  function update() {
    const subjectId = Number(subject.select.value);
    const name = model.select.value;
    const fold = grouped.get(subjectId);
    const inspected = fold.find(row => row.model === name);
    const aggregate = data.modelSummaries[name];
    summary.textContent = `${metric(inspected.f1)} macro-F1 on subject ${subjectId}`;
    detail.textContent = `${name}${inspected.selected ? ` (${inspected.selected})` : ""} · ${integer.format(inspected.testWindows)} held-out windows · ${aggregate.mean.toFixed(4)} mean over all 10 subjects (95% subject-bootstrap interval ${aggregate.interval.map(bound => bound.toFixed(4)).join("–")}).`;
    results.element.caption.textContent = `Held-out subject ${subjectId} results by model`;
    results.body.replaceChildren(...fold.map(result => {
      const line = node("tr", null, result.model === name ? "bench-highlight" : "");
      const label = rowLabel(result.model);
      if (result.selected) label.append(node("small", result.selected, "bench-row-note"));
      const f1 = node("td", null, "bench-score-number");
      const track = node("span", null, "bench-f1-track");
      track.setAttribute("aria-hidden", "true");
      track.style.setProperty("--bench-f1", pct(result.f1));
      f1.append(node("span", metric(result.f1)), track);
      line.append(label, f1, node("td", metric(result.accuracy)), node("td", result.features === "full" ? "8 stats" : "Mean only"));
      return line;
    }));
  }

  subject.select.addEventListener("change", update);
  model.select.addEventListener("change", update);
  container.append(controls, summary, detail, results.wrapper,
    node("p", "Each subject was held out once. Feature and model selection used only the inner development folds.", "demo-muted bench-note"));
  update();
  return container;
}

function simulatedStatus(row, limit) {
  if (row.point > limit) return "exceeded";
  if (!row.supported || row.interval[1] > limit) return "review";
  return "within";
}

const statusLabels = {
  exceeded: "Limit exceeded",
  review: "Review required",
  within: "Within simulated limit",
};

function gapTrack(row, limit) {
  const track = node("span", null, "bench-gap-track");
  track.setAttribute("aria-hidden", "true");
  const [low, high] = row.interval;
  track.style.setProperty("--bench-low", pct(low / 0.4));
  track.style.setProperty("--bench-high", pct(high / 0.4));
  track.style.setProperty("--bench-point", pct(row.point / 0.4));
  track.style.setProperty("--bench-limit", pct(limit / 0.4));
  track.append(node("span", null, "bench-ci-band"), node("span", null, "bench-limit-mark"), node("span", null, "bench-point-mark"));
  return track;
}

function showCredit(data) {
  if (data.rows.length !== 4 || data.testRows !== 300 || data.recordedStatus !== "failed" || !Number.isFinite(data.recordedLimit)) {
    throw new Error("Unexpected credit fairness report");
  }
  const container = node("div", null, "demo-panel benchmark-explorer");
  const controls = node("div", null, "demo-controls bench-controls");
  const label = node("label", null, "bench-control bench-range");
  const slider = node("input");
  slider.type = "range";
  slider.min = "0";
  slider.max = "40";
  slider.step = "1";
  slider.value = String(data.recordedLimit * 100);
  label.append(node("span", "Illustrative gap limit"), slider);
  const limitText = node("span", null, "bench-limit-value");
  const reset = node("button", "Reset to recorded limit", "bench-reset");
  reset.type = "button";
  controls.append(label, limitText, reset);
  const summary = liveLine();
  const results = table(["Group and metric", "Observed gap", "95% interval", "At chosen limit"], "Final-test fairness gap intervals");

  function update() {
    const limit = Number(slider.value) / 100;
    const statuses = data.rows.map(row => simulatedStatus(row, limit));
    const overall = statuses.includes("exceeded") ? "exceeded" : statuses.includes("review") ? "review" : "within";
    slider.setAttribute("aria-valuetext", `${slider.value} percentage points`);
    limitText.textContent = `${slider.value} pp`;
    summary.textContent = `Simulated marginal check · ${statusLabels[overall]}`;
    summary.dataset.state = overall;
    results.body.replaceChildren(...data.rows.map((row, index) => {
      const line = node("tr");
      const name = rowLabel(row.metric);
      name.append(node("small", row.group, "bench-row-note"));
      const interval = node("td", `${row.interval.map(pointFormat).join("–")} pp`);
      interval.append(gapTrack(row, limit));
      const status = node("span", statusLabels[statuses[index]], "bench-status");
      status.dataset.state = statuses[index];
      const statusCell = node("td");
      statusCell.append(status);
      line.append(name, node("td", gap(row.point)), interval, statusCell);
      return line;
    }));
  }

  slider.addEventListener("input", update);
  reset.addEventListener("click", () => {
    slider.value = String(data.recordedLimit * 100);
    update();
  });
  container.append(
    node("p", `Recorded release blocked at ${gap(data.recordedLimit)} · ${data.testRows} final-test rows.`, "demo-statline bench-recorded"),
    controls, summary, results.wrapper,
    node("p", "Each bar spans its interval on a 0–40 percentage point scale. The dot marks the observed gap and the dashed line marks your chosen limit.", "demo-muted"),
    node("p", "Educational aggregate analysis. A point above the limit exceeds it. An interval extending past the limit requires review when the point is within it. The full release gate also checks model validation before release.", "demo-muted bench-note"),
  );
  update();
  return container;
}

export function mountMhealth(root) {
  return mount(root, "mhealth-benchmark.json", "Loading the held-out subject scores…", showMhealth);
}

export function mountCredit(root) {
  return mount(root, "credit-fairness.json", "Loading the final-test fairness intervals…", showCredit);
}

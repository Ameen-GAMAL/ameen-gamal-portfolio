/** Browser-local portfolio previews. The examples use synthetic inputs. */

const NOTES = [
  {
    title: "How BM25 ranks a keyword search",
    text: "BM25 scores keyword matches using term frequency, document frequency, and document length. Repeating a term helps less with each additional occurrence.",
  },
  {
    title: "Candidate recall and cutoff",
    text: "Recall at a cutoff asks how many judged relevant documents appear in the candidate list. A reranker cannot recover a candidate the retriever never returned.",
  },
  {
    title: "Sparse and dense retrieval",
    text: "Sparse retrieval uses exact terms such as a paper title. Dense retrieval uses embeddings for semantic matches, which can help when query and document vocabulary differ.",
  },
  {
    title: "Reciprocal rank fusion",
    text: "Reciprocal rank fusion combines ranked results from multiple retrieval methods. It uses document rank rather than requiring each method to share a score scale.",
  },
  {
    title: "Cross-encoder reranking",
    text: "A cross encoder scores a query and document together. Reranking a small shortlist controls the added latency compared with processing a whole collection.",
  },
  {
    title: "Latency measurement",
    text: "Warm search latency varies by hardware, workload, and cache state. A p95 latency is the value that at least 95 percent of observations fall at or below.",
  },
  {
    title: "Held-out relevance evaluation",
    text: "A held-out test split measures ranking quality on queries reserved for evaluation. Choose ranking options using development data before measuring the held-out queries.",
  },
  {
    title: "Document frequency and rare terms",
    text: "Document frequency counts the notes that contain a term. In BM25 a rare term contributes more to the score than a common term, all else equal.",
  },
];

function tokenize(text) {
  return text.toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
}

function indexNotes(notes) {
  const entries = notes.map((note) => {
    const tokens = tokenize(note.title + " " + note.text);
    const frequency = new Map();
    for (const token of tokens) frequency.set(token, (frequency.get(token) || 0) + 1);
    return { note, frequency, length: tokens.length };
  });
  const documentFrequency = new Map();
  for (const { frequency } of entries) {
    for (const token of frequency.keys()) {
      documentFrequency.set(token, (documentFrequency.get(token) || 0) + 1);
    }
  }
  const averageLength = entries.reduce((sum, entry) => sum + entry.length, 0) / entries.length;
  return { entries, documentFrequency, averageLength };
}

const noteIndex = indexNotes(NOTES);

export function rankNotes(query) {
  const terms = [...new Set(tokenize(query.trim()))];
  const { entries, documentFrequency, averageLength } = noteIndex;
  const k1 = 1.2;
  const b = 0.75;
  return entries.map(({ note, frequency, length }, position) => {
    const matched = terms.filter((term) => frequency.has(term));
    const lengthScale = k1 * (1 - b + b * length / averageLength);
    const score = matched.reduce((sum, term) => {
      const tf = frequency.get(term);
      const df = documentFrequency.get(term);
      const idf = Math.log1p((entries.length - df + 0.5) / (df + 0.5));
      return sum + idf * tf * (k1 + 1) / (tf + lengthScale);
    }, 0);
    return { ...note, matched, score, position };
  }).filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score || a.position - b.position);
}

const INVESTIGATIONS = [
  { key: "missing", label: "Did sales slow down, or are dates missing?" },
  { key: "decline", label: "Which region recorded a lower daily rate?" },
  { key: "duplicates", label: "How sensitive are totals to exact duplicates?" },
];

function sampleRows(scenario) {
  const rows = [];
  for (const [month, days] of [["01", 31], ["02", 28]]) {
    for (let day = 1; day <= days; day += 1) {
      for (const region of ["North", "South"]) {
        const southFebruary = month === "02" && region === "South";
        if (scenario === "missing" && southFebruary && day > 14) continue;
        rows.push({
          date: "2026-" + month + "-" + String(day).padStart(2, "0"),
          region,
          sales: scenario === "decline" && southFebruary ? 50 : 100,
        });
      }
    }
  }
  if (scenario === "duplicates") {
    rows.push(...rows.filter(({ date, region }) => date.startsWith("2026-01") && region === "North"));
  }
  return rows;
}

const keyFor = ({ date, region, sales }) => [date, region, sales].join("|");
const months = [["2026-01", "January"], ["2026-02", "February"]];

export function investigateSample(scenario, removeDuplicates = false) {
  const source = sampleRows(scenario);
  const unique = [...new Map(source.map((row) => [keyFor(row), row])).values()];
  const rows = removeDuplicates ? unique : source;
  const grouped = new Map();
  for (const { date, region, sales } of rows) {
    const key = date.slice(0, 7) + region;
    if (!grouped.has(key)) grouped.set(key, { total: 0, dates: new Set() });
    const record = grouped.get(key);
    record.total += sales;
    record.dates.add(date);
  }
  const evidence = months.flatMap(([period, month]) => ["North", "South"].map((region) => {
    const { total, dates } = grouped.get(period + region);
    const matched = rows.filter((row) => row.region === region && row.date.startsWith(period));
    const checked = total === matched.reduce((sum, row) => sum + row.sales, 0);
    return { month, region, total, days: dates.size, dailyRate: total / dates.size, checked };
  }));
  const sumJanuary = (data) => data.reduce((total, row) => row.date.startsWith("2026-01") ? total + row.sales : total, 0);
  return {
    rows, evidence,
    sourceCount: source.length,
    duplicateCount: source.length - unique.length,
    januaryTotal: sumJanuary(source),
    januaryUnique: sumJanuary(unique),
  };
}

const formatNumber = new Intl.NumberFormat("en", { maximumFractionDigits: 2 });

function element(document, tag, text, className = "") {
  const item = document.createElement(tag);
  if (text !== undefined) item.textContent = text;
  if (className) item.className = className;
  return item;
}

function button(document, text, type = "button") {
  const item = element(document, "button", text);
  item.type = type;
  return item;
}

function liveStatus(document) {
  const status = element(document, "p", "", "demo-statline");
  status.setAttribute("role", "status");
  return status;
}

function evidenceTable(document, caption, columns, rows) {
  const wrap = element(document, "div", undefined, "demo-table-scroll");
  wrap.setAttribute("role", "region");
  wrap.setAttribute("aria-label", caption);
  wrap.tabIndex = 0;
  const table = element(document, "table", undefined, "demo-table");
  table.append(element(document, "caption", caption));
  const head = element(document, "thead");
  const headers = element(document, "tr");
  for (const column of columns) {
    const heading = element(document, "th", column);
    heading.scope = "col";
    headers.append(heading);
  }
  head.append(headers);
  const body = element(document, "tbody");
  for (const data of rows) {
    const row = element(document, "tr");
    for (const field of data) row.append(element(document, "td", String(field)));
    body.append(row);
  }
  table.append(head, body);
  wrap.append(table);
  return wrap;
}

export function mountInvestigation(root) {
  const doc = root.ownerDocument;
  const intro = element(doc, "p", "Explore generated sales rows in your browser. The preview recomputes evidence without a model or file upload.", "demo-muted");
  const controls = element(doc, "form", undefined, "demo-controls");
  const label = element(doc, "label", "Investigation question");
  const select = element(doc, "select");
  for (const { key, label: question } of INVESTIGATIONS) {
    const option = element(doc, "option", question);
    option.value = key;
    select.append(option);
  }
  label.append(select);

  const dedupLabel = element(doc, "label");
  const deduplicate = element(doc, "input");
  deduplicate.type = "checkbox";
  dedupLabel.append(deduplicate, doc.createTextNode(" Exclude exact duplicates"));
  controls.append(label, dedupLabel, button(doc, "Calculate evidence", "submit"));

  const panel = element(doc, "div", undefined, "demo-panel");
  const status = liveStatus(doc);
  const results = element(doc, "div", undefined, "demo-results");
  panel.append(status, results);
  root.replaceChildren(intro, controls, panel);

  function render() {
    const { sourceCount, rows, duplicateCount, evidence, januaryTotal, januaryUnique } =
      investigateSample(select.value, deduplicate.checked);
    const checks = evidence.filter(({ checked }) => checked).length;
    status.textContent = rows.length + " of " + sourceCount + " rows analyzed · " +
      duplicateCount + " exact duplicate" + (duplicateCount === 1 ? "" : "s") + " found";
    const january = evidence.find((item) => item.month === "January" && item.region === "South");
    const february = evidence.find((item) => item.month === "February" && item.region === "South");
    let explanation = "South has " + february.days + " observed February days versus " + january.days +
      " in January. Its recorded rate is " + formatNumber.format(january.dailyRate) + " versus " +
      formatNumber.format(february.dailyRate) + " sales units per observed day.";
    if (select.value === "duplicates") {
      explanation = "January’s total changes from " + formatNumber.format(januaryTotal) + " to " +
        formatNumber.format(januaryUnique) + " when exact duplicates are excluded.";
    }
    const caveat = select.value === "duplicates"
      ? "This measures sensitivity to duplicate removal. The rows’ validity still needs review."
      : "Observed days describe the records available. The data alone cannot establish why coverage or sales changed.";
    const table = evidenceTable(doc, "Recorded sales by period and region",
      ["Period", "Region", "Observed days", "Total", "Per day"],
      evidence.map(({ month, region, days, total, dailyRate }) => [
        month, region, days, formatNumber.format(total), formatNumber.format(dailyRate),
      ]));
    const details = element(doc, "details");
    details.append(element(doc, "summary", "Inspect the first six input rows"),
      evidenceTable(doc, "Synthetic input sample", ["Date", "Region", "Sales"],
        rows.slice(0, 6).map(({ date, region, sales }) => [date, region, sales])));
    results.replaceChildren(element(doc, "p", explanation), table,
      element(doc, "p", checks + " of " + evidence.length + " grouped totals agree with a direct filter and sum.", "demo-statline"),
      element(doc, "p", caveat, "demo-muted"), details);
  }
  controls.addEventListener("submit", (event) => {
    event.preventDefault();
    render();
  });
  select.addEventListener("change", render);
  deduplicate.addEventListener("change", render);
  render();
}

export function mountSearch(root) {
  const doc = root.ownerDocument;
  const intro = element(doc, "p", "Try BM25 keyword ranking on eight short technical notes. This preview uses exact terms and calculates scores in your browser.", "demo-muted");
  const controls = element(doc, "form", undefined, "demo-controls");
  const label = element(doc, "label", "Search the notes");
  const query = element(doc, "input");
  query.type = "search";
  query.maxLength = 100;
  query.value = "keyword search";
  label.append(query);
  controls.append(label, button(doc, "Search notes", "submit"));

  const examples = element(doc, "div", undefined, "demo-controls");
  examples.setAttribute("aria-label", "Example queries");
  for (const phrase of ["candidate recall", "rank fusion", "latency"]) {
    const sample = button(doc, phrase);
    sample.addEventListener("click", () => {
      query.value = phrase;
      render();
    });
    examples.append(sample);
  }
  const panel = element(doc, "div", undefined, "demo-panel");
  const status = liveStatus(doc);
  const results = element(doc, "ol", undefined, "demo-results");
  panel.append(status, results);
  root.replaceChildren(intro, controls, examples, panel);

  function render() {
    const value = query.value.trim();
    const ranked = rankNotes(value);
    results.replaceChildren();
    if (!tokenize(value).length) {
      status.textContent = "Enter a search term to rank the notes.";
      return;
    }
    if (!ranked.length) {
      status.textContent = "No matching notes. Try an example or search for a shorter term.";
      return;
    }
    status.textContent = ranked.length + " matching note" + (ranked.length === 1 ? "" : "s") +
      " · BM25 scores are relative to this query";
    for (const { title, text, score, matched } of ranked) {
      const result = element(doc, "li");
      result.append(element(doc, "strong", title), element(doc, "p", text),
        element(doc, "span", "BM25 " + score.toFixed(3) + " · matched " + matched.join(", "), "demo-muted"));
      results.append(result);
    }
  }
  controls.addEventListener("submit", (event) => {
    event.preventDefault();
    render();
  });
  render();
}

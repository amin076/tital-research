// Deterministic retrieval, not a factual or semantic verifier. All offsets refer
// to the supplied snapshot; selection never rewrites or joins source sentences.
export const PASSAGE_BUDGET = 18000;
export const EXCERPT_BUDGET = 480;
export const PASSAGE_BOUNDARY = '\n[passage boundary]\n';
const WINDOW = 2900;
const sentenceSegmenter = new Intl.Segmenter('en', {granularity: 'sentence'});
const stopWords = new Set(('the and this that these those from with for are does what which can have will would there how where when were their about into why could should more than was did has under against whether is it its an as at be by of on or to in a we our they not no only ' +
  'evidence data study studies reported question find check original primary independent conclusion research ' +
  'چه آیا برای این آن است در از که را به با می').split(' '));
// These are document-language cues, not verdicts. A cue needs query-related
// source context before it receives a reserved place in a bounded selection.
const cues = {
  provenance: /\b(?:correct(?:ion|ed|s)|erratum|retract(?:ed|ion)|withdrawn|supersed(?:ed|es)|amend(?:ed|ment)|mislabell?ed|misattribut(?:ed|ion))\b/iu,
  counterevidence: /\b(?:contradict(?:s|ed|ion|ory)?|inconsisten(?:t|cy)|failed|failure|not replicated|null result|no (?:significant|consistent|reliable|measurable) (?:effect|difference|improvement|benefit))\b/iu,
  limitation: /\b(?:limitation(?:s)?|limited|(?:restricted|confined)\s+to|caveat(?:s)?|uncertain(?:ty)?|however|nevertheless|although|despite|except(?:ion(?:s)?)?|cannot|not|only|bias(?:ed)?|confound(?:ing|er|ers)?|leakage|contaminat(?:ed|ion))\b/iu
};
const continuation = /^(?:however|nevertheless|nonetheless|although|but|yet|despite|therefore|thus|these|those|this|such|it|they|only|neither|instead|in contrast|by contrast)\b/iu;
const structuralHeading = /^(?:(?:\d+(?:\.\d+)*[.)]?|[ivxlcdm]+[.)])\s+)?(?:abstract|summary|introduction|background|methods?|methodology|materials|results?|discussion|conclusions?|limitations?|caveats?|corrections?|erratum|references|appendix|supplement)(?:\s|:|$)/iu;

// Matching-only English inflection normalization. Source strings and numeric
// or alphanumeric tokens stay unchanged; letter-only names can share a key.
function wordForm(word) {
  if (!/^[a-z]{5,}$/u.test(word) || /(?:ss|us|is)$/u.test(word) || /^(?:series|species)$/u.test(word)) return word;
  if (/ies$/u.test(word)) return word.slice(0, -3) + 'y';
  if (/(?:ches|shes|xes|zes|sses)$/u.test(word)) return word.slice(0, -2);
  return word.endsWith('s') ? word.slice(0, -1) : word;
}
const tokens = text => new Set((text.normalize('NFKC').toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [])
  .filter(word => word.length > 1 && !stopWords.has(word)).map(wordForm));
const canonical = text => text.normalize('NFKC').toLowerCase().replace(/\s+/gu, ' ').trim();
const signals = text => Object.keys(cues).filter(key => cues[key].test(text));
const intersects = (a, b) => a.start < b.end && b.start < a.end;

function trimSpan(content, start, end) {
  while (start < end && /\s/u.test(content[start])) start++;
  while (end > start && /\s/u.test(content[end - 1])) end--;
  return {start, end};
}

function heading(line, following = '') {
  const markdown = /^(#{1,6})\s+(.+?)\s*#*$/u.exec(line);
  if (markdown) return {text: markdown[2], offset: markdown[1].length + 1};
  if (line.length > 160 || /[.!?؟]$/u.test(line)) return null;
  if (structuralHeading.test(line) || /^\d+(?:\.\d+)*[.)]?\s+\p{L}/u.test(line) ||
      (line.length > 3 && /\p{Lu}/u.test(line) && line === line.toUpperCase())) return {text: line, offset: 0};
  // A short unpunctuated title preceding another block is context, not an
  // observation. Lower-case wrapped prose and isolated one-line sources stay
  // eligible; numerical statements are not classified as plain titles.
  if ((line.length <= 120 && line.split(/\s+/u).length <= 14 && /^\p{Lu}/u.test(line) &&
       !/[\d,;:]$/u.test(line) && !/\d/u.test(line) && /^[\p{Lu}#]/u.test(following)) ||
      /^(?:issued|published|updated|date|version)\s*:?\s*\d/iu.test(line)) return {text: line, offset: 0};
  return null;
}

// Blank lines, headings, tables/code and the existing passage separator are
// context boundaries. Wrapped prose stays together, including its whitespace.
function unitsOf(content) {
  const units = [];
  let paragraph = 0, section = 0, group = 0, start = null, end = 0;
  let currentHeading = null, topicHeading = null, fence = null;
  const flush = () => {
    if (start === null) return;
    for (const part of sentenceSegmenter.segment(content.slice(start, end))) {
      const span = trimSpan(content, start + part.index, start + part.index + part.segment.length);
      if (span.start < span.end) units.push({...span, paragraph, section, group,
        heading: currentHeading, topicHeading, text: content.slice(span.start, span.end)});
    }
    start = null;
    paragraph++;
  };
  const lines = [...content.matchAll(/[^\r\n]*(?:\r\n|[\r\n]|$)/gu)];
  for (const [lineIndex, match] of lines.entries()) {
    if (!match[0]) continue;
    const raw = match[0].replace(/[\r\n]+$/u, '');
    const span = trimSpan(content, match.index, match.index + raw.length);
    const line = content.slice(span.start, span.end);
    if (!line) { flush(); continue; }
    if (line === '[passage boundary]') {
      flush(); group++; section++; currentHeading = topicHeading = null; continue;
    }
    const fenceMatch = /^(?:`{3,}|~{3,})/u.exec(line);
    if (fenceMatch) { flush(); group++; fence = fence ? null : fenceMatch[0][0]; continue; }
    if (fence || /^(?:\||<\/?[a-z]|https?:\/\/|[-=_]{3,}$)/iu.test(line)) { flush(); group++; continue; }
    const following = lines.slice(lineIndex + 1, lineIndex + 4).map(next => next[0].trim()).find(Boolean) ?? '';
    const h = heading(line, following);
    if (h) {
      flush(); section++;
      currentHeading = {start: span.start + h.offset, end: span.end, text: h.text, group};
      if (!structuralHeading.test(h.text)) topicHeading = currentHeading;
      continue;
    }
    if (/^(?:[-*+]\s|\d+[.)]\s)/u.test(line)) flush();
    if (start === null) start = span.start;
    end = span.end;
  }
  flush();
  return units;
}

function index(content, query) {
  const terms = [...tokens(query)].slice(0, 40);
  const units = unitsOf(content);
  const counts = new Map(terms.map(term => [term, 0]));
  for (const unit of units) {
    unit.terms = tokens(unit.text);
    for (const term of terms) if (unit.terms.has(term)) counts.set(term, counts.get(term) + 1);
  }
  const weights = new Map(terms.map(term => [term, 1 + Math.log((units.length + 1) / (counts.get(term) + 1))]));
  const describe = span => {
    const text = content.slice(span.start, span.end);
    const found = tokens(text);
    const matchedTerms = terms.filter(term => found.has(term));
    return {...span, text, matchedTerms, score: matchedTerms.reduce((sum, term) => sum + weights.get(term), 0)};
  };
  for (const unit of units) Object.assign(unit, describe(unit));
  return {content, terms, units, weights, describe};
}

function wordEnd(content, start, end) {
  if (end >= content.length || /\s/u.test(content[end]) || /\s/u.test(content[end - 1])) return end;
  let at = end;
  while (at > start && !/\s/u.test(content[at - 1])) at--;
  // A single token can exceed the budget. Preserve the bound, flag clipping,
  // and avoid splitting a UTF-16 surrogate pair even in that unusual case.
  if (at === start) return /[\uD800-\uDBFF]/u.test(content[end - 1]) ? end - 1 : end;
  return at;
}

function fragments(content, unit, limit) {
  if (unit.end - unit.start <= limit) return [{start: unit.start, end: unit.end, partialSentence: false}];
  const spans = [];
  let start = unit.start;
  while (start < unit.end) {
    const end = wordEnd(content, start, Math.min(unit.end, start + limit));
    spans.push({...trimSpan(content, start, end), partialSentence: true});
    if (end >= unit.end) break;
    // An overlap retains short qualifications at a window edge. It is not an
    // extra evidence slot, and duplicates/contained spans are removed later.
    let next = Math.max(start + 1, end - Math.floor(limit / 4));
    while (next < end && !/\s/u.test(content[next - 1])) next++;
    start = next > start ? next : end;
  }
  return spans;
}

// Only explicit presentational labels are ignored for repetition detection.
// Unknown labels (including prediction/measurement roles) remain distinct.
function observationKey(text) {
  const value = canonical(text), colon = value.indexOf(':');
  if (colon > 0 && colon <= 100 && value.length - colon > 40) {
    const prefix = value.slice(0, colon);
    if (/^(?:summary|quotation|quote|excerpt|quoted (?:text|result)|copied text|reproduced text|reprinted text)$/u.test(prefix)) return value.slice(colon + 1).trim();
  }
  return value;
}
function containsSentence(whole, part) {
  const text = canonical(whole), quote = canonical(part), at = text.indexOf(quote);
  return at >= 0 && (at === 0 || /[.!?؟]\s$/u.test(text.slice(0, at))) &&
    (at + quote.length === text.length || /[.!?؟]$/u.test(quote));
}
const hasQuantity = text => /(?<![\p{L}\p{N}_-])[-+]?\d+(?:[.,]\d+)?(?![\p{L}\p{N}_])/u.test(text);

function packedContext(doc, index, accept) {
  const seed = doc.units[index];
  let left = index, right = index;
  const included = new Set([observationKey(seed.text)]);
  while (true) {
    const choices = [right + 1, left - 1].filter(i => {
      const unit = doc.units[i];
      if (!unit || unit.group !== seed.group || unit.section !== seed.section || included.has(observationKey(unit.text))) return false;
      const start = Math.min(unit.start, doc.units[left].start), end = Math.max(unit.end, doc.units[right].end);
      return end - start <= EXCERPT_BUDGET && accept(doc.content.slice(start, end));
    });
    if (!choices.length) break;
    choices.sort((a, b) => Number(doc.units[b].paragraph === seed.paragraph) - Number(doc.units[a].paragraph === seed.paragraph) ||
      (continuation.test(seed.text) && left === index ? a - b : b - a));
    const next = choices[0];
    included.add(observationKey(doc.units[next].text));
    left = Math.min(left, next); right = Math.max(right, next);
  }
  return {start: doc.units[left].start, end: doc.units[right].end, firstUnit: left, lastUnit: right};
}

function candidates(doc, accept = () => true) {
  const unique = new Map();
  for (const [i, unit] of doc.units.entries()) {
    for (const part of fragments(doc.content, unit, EXCERPT_BUDGET)) {
      let span = part, context = null;
      if (!part.partialSentence && accept(unit.text)) {
        span = packedContext(doc, i, accept);
        if (span.start !== part.start || span.end !== part.end) context = 'contiguous_neighborhood';
      }
      // A short explicit topic heading may supply context without inventing a
      // title prefix. The selected heading/body range is still one substring.
      const h = [unit.heading, unit.topicHeading].find(candidate => candidate &&
        candidate.group === unit.group && unit.end - candidate.start <= EXCERPT_BUDGET && doc.describe(candidate).score);
      if (!doc.describe(span).score && h && h.group === unit.group && span.end - h.start <= EXCERPT_BUDGET) {
        span = {...span, start: h.start}; context = 'heading';
      }
      const row = doc.describe(span);
      row.signals = signals(row.text);
      if (unit.heading && row.score) row.signals = [...new Set([...row.signals, ...signals(unit.heading.text)])];
      if (!row.score || row.text.length < 10 || !accept(row.text)) continue;
      const seed = doc.describe(part);
      // A directly relevant numerical statement receives one matched-term's
      // weight. It is an information-selection cue, not a reliability score.
      const quantityWeight = seed.score && hasQuantity(seed.text) ? seed.score / seed.matchedTerms.length : 0;
      row.priority = seed.score + .25 * Math.max(0, row.score - seed.score) + quantityWeight;
      row.seedStart = part.start; row.seedEnd = part.end; row.seedText = seed.text;
      row.contextKeys = part.partialSentence ? [observationKey(seed.text)] :
        doc.units.slice(span.firstUnit ?? i, (span.lastUnit ?? i) + 1).map(sentence => observationKey(sentence.text));
      const key = canonical(row.text);
      if (!unique.has(key) || unique.get(key).priority < row.priority) unique.set(key, {...row, context, partialSentence: part.partialSentence});
    }
  }
  return [...unique.values()];
}

function ranked(rows) {
  return [...rows].sort((a, b) => (b.priority ?? b.score) - (a.priority ?? a.score) || a.start - b.start || a.end - b.end);
}

function related(row, primary, terms) {
  if ((row.priority ?? row.score) < (primary.priority ?? primary.score) / 3) return false;
  // A shared year/number alone cannot attach an unrelated warning to a topic.
  const lexical = terms.filter(term => /\p{L}/u.test(term));
  return !lexical.length || row.matchedTerms.some(term => lexical.includes(term) && primary.matchedTerms.includes(term));
}
const relevantQualification = (row, primary, terms) => row.signals.length > 0 && related(row, primary, terms);

function chooseExcerpts(doc, rows) {
  if (!rows.length) return [];
  const primary = rows[0];
  const different = row => row !== primary && canonical(row.text) !== canonical(primary.text) &&
    !containsSentence(primary.text, row.text) &&
    (observationKey(row.seedText) !== observationKey(primary.seedText) || row.contextKeys.some(key => !primary.contextKeys.includes(key))) &&
    !(row.start >= primary.start && row.end <= primary.end);
  const remaining = rows.filter(row => different(row) && related(row, primary, doc.terms));
  const marginal = row => {
    const newTerms = row.matchedTerms.filter(term => !primary.matchedTerms.includes(term)).reduce((sum, term) => sum + doc.weights.get(term), 0);
    const overlap = Math.max(0, Math.min(row.end, primary.end) - Math.max(row.start, primary.start));
    return (row.priority + newTerms) * (1 - overlap / row.text.length);
  };
  remaining.sort((a, b) => marginal(b) - marginal(a) || a.start - b.start);
  const qualified = remaining.filter(row => relevantQualification(row, primary, doc.terms));
  const second = qualified[0] ?? remaining[0];
  if (!second) return [primary];
  // The contextual qualification already includes the first observation.
  // Return it once, then use any remaining slot for genuinely separate text.
  if (second.start <= primary.start && second.end >= primary.end) {
    const other = remaining.find(row => row !== second && !intersects(row, second));
    return other ? [second, other] : [second];
  }
  return [primary, second];
}

/** At most two exact source spans. Metadata is retrieval evidence, not truth. */
export function selectExcerpts(content, query, {accept = () => true} = {}) {
  const doc = index(content, query);
  return chooseExcerpts(doc, ranked(candidates(doc, accept)));
}

function merge(spans) {
  const sorted = [...spans].sort((a, b) => a.start - b.start || a.end - b.end), result = [];
  for (const span of sorted) {
    const last = result.at(-1);
    if (last && span.start <= last.end) last.end = Math.max(last.end, span.end);
    else result.push({start: span.start, end: span.end});
  }
  return result;
}
const serializedLength = spans => spans.reduce((sum, span) => sum + span.end - span.start, 0) +
  Math.max(0, spans.length - 1) * PASSAGE_BOUNDARY.length;

function endBefore(doc, start, limit) {
  const maximum = Math.min(doc.content.length, start + limit);
  let end = 0;
  for (const unit of doc.units) {
    if (unit.end > maximum) break;
    if (unit.end >= start + limit / 2) end = unit.end;
  }
  return end || wordEnd(doc.content, start, maximum);
}

function around(doc, row) {
  // Keep nearby source context with a qualification. Local extraction still
  // has its separate two-by-480 budget when it later receives this selection.
  const lower = Math.max(0, row.start - 400);
  const before = doc.units.find(unit => unit.start >= lower && unit.start <= row.start);
  const start = before?.start ?? row.start;
  const end = Math.max(row.end, endBefore(doc, start, 1600));
  return {start, end};
}

function report(doc, spans, reasons) {
  const ranges = merge(spans).map(span => ({...span, text: doc.content.slice(span.start, span.end),
    reasons: [...new Set(reasons.filter(reason => intersects(reason, span)).map(reason => reason.reason))]}));
  const text = ranges.map(span => span.text).join(PASSAGE_BOUNDARY);
  return {text, spans: ranges, sourceLength: doc.content.length, selectedCharacters: ranges.reduce((sum, span) => sum + span.text.length, 0),
    budget: PASSAGE_BUDGET, audit: {verbatim: ranges.every(span => doc.content.slice(span.start, span.end) === span.text),
      withinBudget: text.length <= PASSAGE_BUDGET, ordered: ranges.every((span, i) => !i || ranges[i - 1].end <= span.start)}};
}

/** Fixed-budget prompt selection. Opening context and relevant caveats compete
 * for the same character allowance; no extra provider calls are introduced. */
export function selectPassages(content, query) {
  if (content.length <= PASSAGE_BUDGET) return report({content}, [{start: 0, end: content.length}], [{start: 0, end: content.length, reason: 'complete_snapshot'}]);
  const doc = index(content, query), windows = [];
  for (let start = 0; start < content.length;) {
    const end = endBefore(doc, start, WINDOW);
    windows.push(doc.describe({start, end}));
    start = end;
  }
  if (!windows.some(row => row.score)) {
    const end = endBefore(doc, 0, PASSAGE_BUDGET);
    return report(doc, [{start: 0, end}], [{start: 0, end, reason: 'opening_no_query_match'}]);
  }
  let selected = [], reasons = [];
  const usedText = new Set();
  const add = (span, reason) => {
    const next = merge([...selected, span]);
    if (serializedLength(next) > PASSAGE_BUDGET || serializedLength(next) === serializedLength(selected)) return false;
    selected = next; reasons.push({...span, reason}); usedText.add(canonical(content.slice(span.start, span.end))); return true;
  };
  add(windows[0], 'opening_context');
  const core = ranked(windows).find(row => row.score && !usedText.has(canonical(row.text)));
  if (core) add(core, 'query_match');

  const anchors = ranked(candidates(doc));
  // Preserve the same bounded local contexts before filling the prompt with
  // broad keyword windows. This avoids dropping a sparse, quantified passage
  // merely because repeated administrative prose has more query occurrences.
  for (const row of chooseExcerpts(doc, anchors)) {
    if (!add(around(doc, row), 'local_context')) add(row, 'local_context');
  }
  const primary = anchors[0];
  if (primary) {
    const qualifications = anchors.filter(row => relevantQualification(row, primary, doc.terms));
    for (const kind of Object.keys(cues)) {
      if (qualifications.some(row => row.signals.includes(kind) && selected.some(span => row.start >= span.start && row.end <= span.end))) continue;
      const row = qualifications.find(row => row.signals.includes(kind));
      if (row && !add(around(doc, row), kind)) add(row, kind);
    }
  }
  // Distinct query coverage takes precedence over repeated occurrences. The
  // rank is deterministic and never uses model output, labels or test answers.
  const remaining = windows.filter(row => row.score);
  while (remaining.length) {
    const covered = new Set(selected.flatMap(span => doc.describe(span).matchedTerms));
    remaining.sort((a, b) => {
      const score = row => row.score + row.matchedTerms.filter(term => !covered.has(term)).reduce((sum, term) => sum + doc.weights.get(term), 0);
      return score(b) - score(a) || a.start - b.start;
    });
    const row = remaining.shift();
    if (!usedText.has(canonical(row.text))) add(row, 'query_coverage');
  }
  return report(doc, selected, reasons);
}

// Compatibility entry point used by engine.mjs and existing callers.
export const passages = (content, query) => selectPassages(content, query).text;

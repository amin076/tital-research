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
const layoutKey = text => text.normalize('NFKC').toLowerCase().replace(/\s+/gu, ' ').trim();
// Evidence equality preserves case and compatibility distinctions: mPa and
// MPa, or a subscript and an ordinary digit, must never become one quotation.
const quoteKey = text => text.normalize('NFC').replace(/\s+/gu, ' ').trim();
const signals = text => Object.keys(cues).filter(key => cues[key].test(text));
const intersects = (a, b) => a.start < b.end && b.start < a.end;

function trimSpan(content, start, end) {
  while (start < end && /\s/u.test(content[start])) start++;
  while (end > start && /\s/u.test(content[end - 1])) end--;
  return {start, end};
}

const locationLabel = /\b(?:chapter|section|paragraph|passage|page|appendix|folio|leaf)$/iu;
const numberedLabel = line => /^([\p{L}\p{M}][\p{L}\p{M}\s—–-]{1,100})\s+(\d{1,4})[.)]?$/u.exec(line);
function numericContext(text) {
  const label = numberedLabel(text);
  return /\d/u.test(text) && !(label && locationLabel.test(label[1].trim())) &&
    !(/^\d+(?:\.\d+)*[.)]?\s/u.test(text) && structuralHeading.test(text));
}

function heading(line, following = '', numbered = false) {
  const markdown = /^(#{1,6})\s+(.+?)\s*#*$/u.exec(line);
  if (markdown) return {text: markdown[2], offset: markdown[1].length + 1, preserve: numericContext(markdown[2])};
  if (numbered) return {text: line, offset: 0};
  // Ambiguous numeric labels are section boundaries, but their source text is
  // required context for the following observation, not discarded navigation.
  if (numberedLabel(line) && line.split(/\s+/u).length <= 12 && following.length >= 40 && /[.!?؟]$/u.test(following)) {
    return {text: line, offset: 0, preserve: true};
  }
  if (line.length > 160 || /[.!?؟]$/u.test(line)) return null;
  if (structuralHeading.test(line) || /^\d+(?:\.\d+)*[.)]?\s+\p{L}/u.test(line) ||
      (line.length > 3 && /\p{Lu}/u.test(line) && line === line.toUpperCase())) return {text: line, offset: 0, preserve: numericContext(line)};
  // A short unpunctuated title preceding another block is context, not an
  // observation. Lower-case wrapped prose and isolated one-line sources stay
  // eligible; numerical statements are not classified as plain titles.
  if ((line.length <= 120 && line.split(/\s+/u).length <= 14 && /^\p{Lu}/u.test(line) &&
       !/[\d,;:]$/u.test(line) && !/\d/u.test(line) && /^[\p{Lu}#]/u.test(following)) ||
      /^(?:issued|published|updated|date|version)\s*:?\s*\d/iu.test(line)) return {text: line, offset: 0, preserve: numericContext(line)};
  return null;
}

function indexedHeadings(lines) {
  const candidates = [];
  for (const [index, match] of lines.entries()) {
    const line = match[0].trim();
    const number = numberedLabel(line);
    if (!number || line.split(/\s+/u).length > 12) continue;
    // Increasing numbers alone do not establish layout: a repeated label can
    // encode a measured condition. Only explicit document-location labels are
    // eligible; unknown numeric labels become preserved context boundaries.
    if (!locationLabel.test(number[1].trim())) continue;
    const next = lines.slice(index + 1, index + 4).map(row => row[0].trim()).find(Boolean) ?? '';
    if (next.length >= 40 && /[.!?؟]$/u.test(next)) candidates.push({index, label: layoutKey(number[1]), number: Number(number[2])});
  }
  // Consecutive numbering across prose sections is a layout cue. Isolated
  // unpunctuated measurements and nonsequential values remain source content.
  const consecutive = candidates.slice(1).filter((row, i) => row.number === candidates[i].number + 1).length;
  const selected = new Set(candidates.length >= 3 && candidates[0].number <= 1 && consecutive >= .8 * (candidates.length - 1) ?
    candidates.map(row => row.index) : []);
  // A bounded passage can omit intervening sections. Repeated labels with
  // increasing ordinals remain layout even when numbering has gaps.
  const labels = new Map();
  for (const row of candidates) {
    if (!labels.has(row.label)) labels.set(row.label, []);
    labels.get(row.label).push(row);
  }
  for (const rows of labels.values()) if (rows.length >= 3 &&
    rows.slice(1).filter((row, i) => row.number > rows[i].number).length >= .8 * (rows.length - 1)) {
    for (const row of rows) selected.add(row.index);
  }
  return selected;
}

// Blank lines, headings, tables/code and the existing passage separator are
// context boundaries. Wrapped prose stays together, including its whitespace.
function unitsOf(content, linked=false) {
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
  const numbered = indexedHeadings(lines);
  // A repeated numbered question on a line of its own is a navigation
  // prompt. Keep the answer as prose and start a new section each time.
  const prompts = new Map();
  for (const [i, m] of lines.entries()) {
    const line = m[0].trim();
    if (line.length > 100 || !/\d/u.test(line) || !line.endsWith('?')) continue;
    const pattern = line.replace(/\d+/gu, '#');
    if (!prompts.has(pattern)) prompts.set(pattern, []);
    prompts.get(pattern).push(i);
  }
  const recurring = new Set([...prompts.values()].filter(group => group.length >= 3).flat());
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
    // Isolate prose cells, retaining original offsets. Never stitch columns
    // into a statement, interpret bare numbers, or include fenced rows.
    if (!fence && line.startsWith('|') && line.endsWith('|')) {
      flush(); group++; section++; currentHeading = topicHeading = null;
      if (!/\b(?:ignore|disregard)\b.{0,60}\binstructions\b|<[^>]+>|```/iu.test(line)) {
        for (const cell of line.matchAll(/\|([^|]+)(?=\|)/gu)) {
          const value = cell[1].trim();
          if (value.length < 32 || !/[.!?]$/u.test(value) || !/\p{L}/u.test(value)) continue;
          start = span.start + cell.index + 1 + cell[1].indexOf(value);
          end = start + value.length;
          flush(); group++; section++;
        }
      }
      continue;
    }
    if (fence || /^(?:\||<\/?[a-z]|https?:\/\/|[-=_]{3,}$)/iu.test(line)) { flush(); group++; continue; }
    const following = lines.slice(lineIndex + 1, lineIndex + 4).map(next => next[0].trim()).find(Boolean) ?? '';
    // A declarative revision ending in a number can resemble a section
    // label. Preserve the sentence, but keep actual numbered headings intact.
    const numericSentence=linked&&/\d[.]$/u.test(line)&&numberedLabel(line)&&
      (revision.test(line)||observation.test(line)||resultVerb.test(line));
    const h = numericSentence ? null : recurring.has(lineIndex) ? {text: line, offset: 0} : heading(line, following, numbered.has(lineIndex));
    if (h) {
      flush(); section++;
      currentHeading = {start: span.start + h.offset, end: span.end, text: h.text, group, preserve: !!h.preserve};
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

function index(content, query, linked=false) {
  const terms = [...tokens(query)].slice(0, 40);
  const units = unitsOf(content,linked);
  const counts = new Map(terms.map(term => [term, 0]));
  const repetitions = new Map(), templates = new Map(), vocabulary = new Map();
  for (const unit of units) {
    unit.terms = tokens(unit.text);
    const key = observationKey(unit.text);
    repetitions.set(key, (repetitions.get(key) ?? 0) + 1);
    const template = numericTemplate(key);
    templates.set(template, (templates.get(template) ?? 0) + 1);
    for (const term of unit.terms) vocabulary.set(term, (vocabulary.get(term) ?? 0) + 1);
    for (const term of terms) if (unit.terms.has(term)) counts.set(term, counts.get(term) + 1);
  }
  const weights = new Map(terms.map(term => [term, 1 + Math.log((units.length + 1) / (counts.get(term) + 1))]));
  const describe = span => {
    const text = content.slice(span.start, span.end);
    const found = tokens(text);
    const matchedTerms = terms.filter(term => found.has(term));
    return {...span, text, matchedTerms, score: matchedTerms.reduce((sum, term) => sum + weights.get(term), 0)};
  };
  for (const unit of units) {
    const key = observationKey(unit.text), templateCount = templates.get(numericTemplate(key));
    Object.assign(unit, describe(unit), {repetitions: Math.max(repetitions.get(key), templateCount)});
  }
  return {content, terms, units, weights, counts, vocabulary, describe};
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
  const value = quoteKey(text), colon = value.indexOf(':');
  if (colon > 0 && colon <= 100 && value.length - colon > 40) {
    const prefix = value.slice(0, colon);
    if (/^(?:summary|quotation|quote|excerpt|quoted (?:text|result)|copied text|reproduced text|reprinted text)$/iu.test(prefix)) return value.slice(colon + 1).trim();
  }
  return value;
}
function containsSentence(whole, part) {
  const text = quoteKey(whole), quote = quoteKey(part), at = text.indexOf(quote);
  return at >= 0 && (at === 0 || /[.!?؟]\s$/u.test(text.slice(0, at))) &&
    (at + quote.length === text.length || /[.!?؟]$/u.test(quote));
}
const cardinal = '(?:zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|million|billion)';
const quantityPattern = new RegExp('(?<![\\p{L}\\p{N}_])[-+]?\\d+(?:[.,:]\\d+)?(?![\\p{L}\\p{N}_])|\\b' + cardinal + '(?:[ -]+(?:and[ -]+)?' + cardinal + ')*\\b', 'giu');
const ordinalPrefix = /\b(?:page|chapter|section|paragraph|passage|point|item|entry|figure|table|appendix|folio|version|edition|batch|leaf)\s+(?:number\s+)?$/iu;
const measurementLanguage = /\b(?:report(?:s|ed)|record(?:s|ed)|measur(?:e|es|ed)|observ(?:e|es|ed)|averag(?:e|es|ed)|median|mean|count(?:s|ed)|total(?:s|ed)?|var(?:y|ies|ied)|yield(?:s|ed)?|result(?:s|ed)?|fell|rose|increase(?:s|d)?|decrease(?:s|d)?|match(?:es|ed)?|retain(?:s|ed)?|respond(?:s|ed)?|detect(?:s|ed)?|receiv(?:e|es|ed)|classifi(?:ed|es)|mark(?:s|ed)?|contain(?:s|ed)?|produce(?:s|d)?|range(?:s|d)?|offset|score(?:s|d)?|rate|ratio|fraction|agreed)\b/iu;
const measurementUnit = /(?:%|\b(?:percent|hertz|kilohertz|megahertz|(?:nano|micro|milli)?seconds?|minutes?|hours?|days?|degrees?|celsius|kelvin|(?:kilo|milli|micro)?grams?|(?:kilo|centi|milli|micro)?met(?:er|re)s?|(?:milli)?lit(?:er|re)s?|volts?|amperes?|pascals?|joules?|watts?|ohms?|lux|Hz|kHz|MHz|kg|mg|mm|cm|km)\b)/iu;
const concreteIdentifier = /\b(?:[\p{L}]{1,12}[-_]?\d[\p{L}\p{N}_-]*|\d+[\p{L}][\p{L}\p{N}_-]*)\b/u;
function numericalInformation(text) {
  const numbers = [...text.matchAll(quantityPattern)].filter(match => !ordinalPrefix.test(text.slice(Math.max(0, match.index - 35), match.index)));
  const measured = numbers.some(match => measurementLanguage.test(text.slice(Math.max(0, match.index - 45), match.index + match[0].length + 20)) ||
    measurementUnit.test(text.slice(Math.max(0, match.index - 15), match.index + match[0].length + 35)));
  if (numbers.length > 1 || measured) return 2;
  return concreteIdentifier.test(text) ? 1 : 0;
}
const presentationTerms = /\b(?:editor(?:ial)?|publisher|reader|caption|illustration|typeface|typograph(?:y|ic|ical)|typesetting|font|decorative|ornamental|designer|artwork|layout|margin|printing|spine|booklet|courier|paperwork|cover|page|envelope)\b/giu;
const documentIntroduction = /\b(?:document|article|paper|report|edition|guide|commentary|essay|dialogue|conversation|exchange|chapter|note|summary|companion)\b[^.;!?]{0,60}\b(?:introduc(?:e|es|ed)|accompan(?:y|ies|ied)|outlin(?:e|es|ed))\b/iu;
const documentNavigation = /\b(?:document|article|paper|report|edition|guide|commentary|essay|chapter|note)\b[^.;!?]{0,40}\b(?:describ(?:e|es|ed)|explain(?:s|ed)?|discuss(?:es|ed)?)\b[^.;!?]{0,80}\b(?:pages?|captions?|illustrations?|layout|readers?|publication)\b/iu;
function presentationWeight(text, numerical) {
  // This distinguishes explicit publication/navigation prose from the domain
  // account. Numerical results and concrete identifiers remain eligible even
  // when reported in a caption; this is only a ranking cue, never validation.
  if (numerical) return 1;
  const terms = new Set([...text.matchAll(presentationTerms)].map(match => match[0].toLowerCase()));
  return documentIntroduction.test(text) || documentNavigation.test(text) || terms.size >= 2 ? .25 : 1;
}
// Ranking-only repetition includes changed numerical identifiers. Exact quote
// identity retains every number, sign and source-role label; no templates are
// used to merge measurements or to suppress a source version.
const numericTemplate = text => text.replace(/\d+(?:[.,]\d+)?/gu, '#');

function packedContext(doc, index, accept, contextStart) {
  const seed = doc.units[index];
  let left = index, right = index;
  const included = new Set([observationKey(seed.text)]);
  while (true) {
    const choices = [right + 1, left - 1].filter(i => {
      const unit = doc.units[i];
      if (!unit || unit.group !== seed.group || unit.section !== seed.section || included.has(observationKey(unit.text))) return false;
      const start = Math.min(unit.start, doc.units[left].start, contextStart ?? seed.start), end = Math.max(unit.end, doc.units[right].end);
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
      // Reserve room for a related heading before adding neighboring prose.
      // Its relevance does not disappear when the body already matches the
      // question. Unknown numeric labels are retained even without a match.
      const h = [unit.heading, unit.topicHeading].find(candidate => candidate &&
        candidate.group === unit.group && part.end - candidate.start <= EXCERPT_BUDGET &&
        (candidate.preserve || doc.describe(candidate).score) &&
        accept(doc.content.slice(candidate.start, part.end)));
      if (!part.partialSentence && accept(unit.text)) {
        span = packedContext(doc, i, accept, h?.start);
        if (span.start !== part.start || span.end !== part.end) context = 'contiguous_neighborhood';
      }
      // The heading/body range remains one original substring. The accept
      // predicate also checks intervening structural markup or instructions.
      if (h && span.end - h.start <= EXCERPT_BUDGET) {
        span = {...span, start: h.start}; context = 'heading';
      }
      const row = doc.describe(span);
      row.signals = signals(row.text);
      if (unit.heading && row.score) row.signals = [...new Set([...row.signals, ...signals(unit.heading.text)])];
      if (row.text.length < 10 || !accept(row.text)) continue;
      const seed = doc.describe(part);
      // Quantities written in words and concrete source identifiers carry
      // information too. Section numbering alone gets no numerical bonus.
      const numerical = numericalInformation(seed.text);
      const quantityWeight = seed.score ? numerical * seed.score / seed.matchedTerms.length : 0;
      row.repetitions = unit.repetitions;
      // Binary lexical-length normalization prevents a long sentence from
      // winning merely by mentioning the topic alongside unrelated details.
      row.lexicalLength = Math.sqrt(Math.max(1, tokens(seed.text).size));
      row.repetitionFactor = 1 + Math.log(unit.repetitions);
      row.presentationWeight = presentationWeight(seed.text, numerical);
      row.priority = (seed.score + .25 * Math.max(0, row.score - seed.score) + quantityWeight) /
        (row.lexicalLength * row.repetitionFactor) * row.presentationWeight;
      row.seedStart = part.start; row.seedEnd = part.end; row.seedText = seed.text;
      row.contextKeys = part.partialSentence ? [observationKey(seed.text)] :
        doc.units.slice(span.firstUnit ?? i, (span.lastUnit ?? i) + 1).map(sentence => observationKey(sentence.text));
      if (context === 'heading') {
        row.contextKeys.push(observationKey(h.text));
        row.headingSpan = {start: h.start, end: h.end};
      }
      const key = quoteKey(row.text);
      if (!unique.has(key) || unique.get(key).priority < row.priority) unique.set(key, {...row, context, partialSentence: part.partialSentence});
    }
  }
  return [...unique.values()];
}

function ranked(rows) {
  return [...rows].sort((a, b) => (b.priority ?? b.score) - (a.priority ?? a.score) || a.start - b.start || a.end - b.end);
}

function related(row, doc) {
  // Complementary excerpts may address different parts of the question. A
  // shared year is insufficient; a lone common word is also weak evidence of
  // relevance when the document contains several distinct query concepts.
  if (!row.score) return false;
  const lexical = doc.terms.filter(term => /\p{L}/u.test(term) && doc.counts.get(term));
  const matched = row.matchedTerms.filter(term => lexical.includes(term));
  return !lexical.length || matched.length >= Math.min(2, lexical.length) ||
    matched.some(term => doc.counts.get(term) <= doc.units.length / 2);
}
const relevantQualification = (row, doc) => row.signals.length > 0 && related(row, doc);

// Fit on a trusted, previously collected reference corpus only. One vote per
// cluster, regardless of mirrors. The returned ranker retains no full sources.
function phrases(text) {
  const words = text.toLowerCase().match(/\p{L}+/gu) ?? [];
  return new Set(words.slice(3).map((_, i) => words.slice(i, i + 4).join(' ')));
}

export function fitTemplateProfile(clusters) {
  const counts = new Map(), seen = new Set();
  for (const {id, documents} of clusters) {
    if (typeof id !== 'string' || !id.trim() || seen.has(id) || !Array.isArray(documents))
      throw Error('Expected distinct reference clusters');
    seen.add(id);
    const distinct = new Set();
    for (const document of documents) {
      if (typeof document !== 'string') throw Error('Expected reference text');
      for (const phrase of phrases(document)) distinct.add(phrase);
    }
    for (const phrase of distinct) counts.set(phrase, (counts.get(phrase) ?? 0) + 1);
  }
  const common = new Set();
  for (const [phrase, count] of counts) if (count >= 5) common.add(phrase);
  return Object.freeze({
    clusters: seen.size, size: common.size,
    coverage(text) {
      const keys = phrases(text);
      let matches = 0;
      for (const key of keys) if (common.has(key)) matches++;
      return matches / Math.max(1, keys.size);
    }
  });
}

// Sparse short paragraphs can carry a result and its operating conditions
// inside a much longer report. Inspect every unit in the packed quotation:
// deduplication may have kept the adjacent sentence as the ranking seed.
function foreground(doc, rows) {
  const sizes = new Map();
  for (const u of doc.units) sizes.set(u.paragraph, (sizes.get(u.paragraph) ?? 0) + u.text.length);
  const lengths = [...sizes.values()].sort((a, b) => a - b);
  if (lengths.length < 5 || lengths.at(-1) < 220) return rows;
  const typical = lengths[Math.floor(lengths.length / 2)];
  const limit = Math.min(190, .62 * (typical < 170 ? lengths.at(-1) : typical));
  const byStart = new Map(doc.units.map(u => [u.start, u]));
  const closing = new Set(doc.units.filter(u =>
    /^(?:end of |copyright |all rights reserved|printed by |published by )/iu.test(u.text)).map(u => u.paragraph));
  const compact = rows.filter(row => {
    const units = row.firstUnit === undefined ? [byStart.get(row.seedStart)] :
      doc.units.slice(row.firstUnit, row.lastUnit + 1);
    return units.some(unit => {
      if (!unit || closing.has(unit.paragraph)) return false;
      const len = sizes.get(unit.paragraph);
      if (len < 35 || len > limit || !/[.!?](?:\s*\([^()]{1,90}\))?$/u.test(unit.text)) return false;
      if (/\b(?:supplement|edition|index|handbook|manual|publication|guide|appendix)\b.{0,80}\b(?:material|documentation|reader|describe[sd]?|accompanies|introduces|outline[sd]?)\b/iu.test(unit.text)) return false;
      return !/\b(?:reader edition|ornamental|typeface|printed copies|office copies|pagination|dispatch form|editorial reply)\b/iu.test(unit.text);
    });
  });
  // In lists of short observations there is no useful structural contrast.
  if (compact.length > Math.max(3, lengths.length / 4)) return rows;
  const title = doc.describe({start: 0, end: Math.min(180, doc.content.split('\n',1)[0].length)});
  const topical = title.text.length < 180 && !/[.!?]$/u.test(title.text.trim()) && title.matchedTerms.some(term => /\p{L}/u.test(term) && term.length >= 4);
  for (const row of compact) {
    row.focus = true;
    const empirical = numericalInformation(row.text) || /\b(?:before|after|from|compared|during|means|without|defined|each|every|same|only|independently|assigned|measured|collected|obtained|interval|observed)\b/iu.test(row.text);
    // A title can supply the subject of an otherwise elliptical measurement.
    // Exclude layout metadata. The quote still requires human review.
    const layout = /\b(?:printed form|form[- ]design|page number|office cop(?:y|ies)|file name|typesetting|pagination|index heading)\b/iu;
    if (topical && empirical && !row.score && !layout.test(row.text)) row.indirect = true;
    if (row.indirect) row.priority = 1;
    row.priority *= 8;
    row.presentationWeight *= 8;
  }
  return rows;
}

function rankEvidence(doc, rows, profile) {
  if (profile && doc.units.length >= 20) {
    for (const row of rows) {
      if (profile.coverage(row.seedText) < .25) continue;
      // Downweight both initial and complementary ranks. Never delete a
      // sentence or infer anything about its truth from template frequency.
      row.priority *= .02;
      row.presentationWeight *= .02;
    }
  }
  return ranked(rows);
}

function chooseExcerpts(doc, rows) {
  if (!rows.length || (!rows[0].score && !rows[0].indirect)) return [];
  const primary = rows[0];
  // The selected observation supplies lexical anchors for a complementary
  // definition or condition that uses its concrete details instead of the
  // wording of the question. These are source words, not generated synonyms.
  const sourceTerms = [...tokens(primary.seedText)].filter(term => !doc.terms.includes(term) &&
    /\p{L}/u.test(term) && doc.vocabulary.get(term) > 1 && doc.vocabulary.get(term) <= doc.units.length / 2);
  const frequencies = sourceTerms.map(term => doc.vocabulary.get(term)).sort((a, b) => a - b);
  const median = frequencies[Math.floor((frequencies.length - 1) / 2)] ?? 0;
  // A bridge must occur outside the seed. Among those terms, common document
  // labels are weak anchors; use the more distinctive half by unit frequency.
  const details = sourceTerms.filter(term => doc.vocabulary.get(term) <= median);
  const affinity = row => {
    const words = tokens(row.seedText), matched = details.filter(term => words.has(term));
    return {matched, score: matched.reduce((sum, term) => sum + 1 + Math.log((doc.units.length + 1) / (doc.vocabulary.get(term) + 1)), 0)};
  };
  const different = row => row !== primary && quoteKey(row.text) !== quoteKey(primary.text) &&
    !containsSentence(primary.text, row.text) &&
    (observationKey(row.seedText) !== observationKey(primary.seedText) || row.contextKeys.some(key => !primary.contextKeys.includes(key))) &&
    !(row.start >= primary.start && row.end <= primary.end);
  // Discourse cues can connect a qualification that uses a pronoun or
  // changed vocabulary. They do not establish entailment or causality.
  const condition = /\b(?:its|each|those|these|that|same|sample|cohort|group|series|trial|measurement|baseline|observations?|entries|session|method|factor|alternative|during|before|after|instead|whereas|despite|without|with|means|because|from|only|using|used)\b/iu;
  const complementary = row => row.indirect || row.focus && primary.focus &&
    (row.score || continuation.test(row.seedText) || condition.test(row.seedText));
  const remaining = rows.filter(row => different(row) && (complementary(row) || related(row, doc) || affinity(row).matched.length >= 2 ||
    row.matchedTerms.some(term => /\p{L}/u.test(term)) && affinity(row).matched.length >= 1));
  const marginal = row => {
    const newTerms = row.matchedTerms.filter(term => !primary.matchedTerms.includes(term)).reduce((sum, term) => sum + doc.weights.get(term), 0);
    const overlap = Math.max(0, Math.min(row.end, primary.end) - Math.max(row.start, primary.start));
    // A source may reproduce the entire earlier observation inside a longer
    // presentation label. Discount the already selected characters without
    // stripping unknown role labels or merging different measurements.
    const copied = row.seedText !== primary.seedText && row.seedText.includes(primary.seedText) ?
      primary.seedText.length / row.seedText.length : 0;
    return (row.priority + row.presentationWeight * (.25 * newTerms + affinity(row).score) /
      (row.lexicalLength * row.repetitionFactor)) * (1 - overlap / row.text.length) * (1 - copied);
  };
  remaining.sort((a, b) => marginal(b) - marginal(a) || a.start - b.start);
  // A generic negation is not a reason to displace a definition, condition or
  // other complementary observation. Rank the additional source information.
  const linked = primary.focus ? remaining.filter(row => row.focus && !intersects(row, primary)) : [];
  const second = linked.length === 1 ? linked[0] : remaining[0];
  if (!second) return [primary];
  // The contextual qualification already includes the first observation.
  // Return it once, then use any remaining slot for genuinely separate text.
  if (second.start <= primary.start && second.end >= primary.end) {
    const other = remaining.find(row => row !== second && !intersects(row, second));
    return other ? [second, other] : [second];
  }
  return [primary, second];
}

// Optional local ranking diagnostic. Only use the supplied passage. A
// recurring phrase has one vote per paragraph, independent of line wrapping.
// A repeated result is still admissible and no wording is removed.
function localContext(doc,rows){
  if(doc.units.length<20)return rows;
  const groups=new Map();
  for(const u of doc.units){
    for(const key of phrases(u.text)){
      if(!groups.has(key))groups.set(key,new Set());
      groups.get(key).add(u.paragraph);
    }
  }
  for(const row of rows){
    const keys=phrases(row.seedText);
    if(keys.size<4)continue;
    let repeated=0;
    for(const k of keys)if(groups.get(k)?.size>=2)repeated++;
    const fraction=repeated/keys.size;
    const weight=1/(1+9*fraction*fraction);
    row.priority*=weight;
    row.presentationWeight*=weight;
  }
  return rows;
}

// Exploratory alternative. Distinguish a reported result from how groups
// were constructed or which observations qualify it. These English cues
// cannot establish topicality or validity, so keep the original primary
// and require one unambiguous additional candidate. No learned template,
// case labels or cross-document statistics enter this decision.
function complementaryRole(doc,query,rows,original,policy){
  const [first,second]=original;
  if(!first)return null;
  const design=/\b(?:assign(?:ed|ment)|random(?:ly|i[sz](?:ed|ation))?|allocat(?:ed|ion)|blind(?:ed|ing)?|mask(?:ed|ing)|placebo|self[- ]select(?:ed|ion)|opted|volunteered|counterbalanced|matched pairs?)\b/iu;
  const contrast=/\b(?:only|except|whereas|versus|relative to|instead|although|despite|but|neither|fewer|lower|higher|failed|no difference|unchanged)\b/iu;
  const relevantDesign=/\b(?:caus(?:e|es|ed|al)|expla(?:in|ins|ned|nation)|account(?:s|ed)? for|address(?:es|ed)?|design|compar(?:e|ing|ison)|bias|confound(?:er|ing)?|isolat(?:e|ing)|effect)\b/iu.test(query);
  // A reference to a method or an explicit absence of documentation
  // need not describe the assignment that actually occurred. Leave such
  // material in the ordinary retrieval pool, never promote it as execution.
  const indirect=/\b(?:instructions?|tutorial|example|illustration|propos(?:e|al|ed)|plan(?:s|ned)?|hypothetical|would|could|may|might|should|whether|if)\b|\b(?:no|not|without|lacks?)\s+(?:(?:a|any|the)\s+)?(?:evidence|record|information|data|report|details?|documentation|description|indication)\b/iu;
  const role=s=>relevantDesign&&design.test(s)?'design':
    policy==='role'&&numericalInformation(s)===2&&contrast.test(s)?'qualified measurement':null;
  if(original.some(r=>role(r.text))||second&&numericalInformation(second.text)===2)return null;
  const words=t=>[...tokens(t)].filter(w=>w.length>=4&&/\p{L}/u.test(w));
  const anchors=new Set([...words(first.text),...words(query)]);
  const supported=row=>words(row.seedText).some(t=>anchors.has(t)&&doc.vocabulary.get(t)<=Math.max(2,doc.units.length/3));
  const candidates=rows.filter(row=>!row.partialSentence&&!intersects(row,first)&&
    !containsSentence(first.text,row.seedText)&&role(row.seedText)&&supported(row)&&
    (!['observed','bridge','bounded'].includes(policy)||!indirect.test(row.text)));
  if(!candidates.length||candidates.some(r=>!intersects(r,candidates[0])))return null;
  return [first,candidates[0]];
}

// Development-only two-pass selection. Each peer contributes its original
// first quote only, never suggested replacements. Matching enables review
// of local source text. It conveys no extra independent corroboration.
function measurementBridge(rows,original,peers){
  const [first,second]=original;
  if(!first||!second||numericalInformation(second.text)||second.signals.length)return null;
  const amounts=s=>new Set([...s.matchAll(quantityPattern)]
    .filter(m=>!ordinalPrefix.test(s.slice(Math.max(0,m.index-35),m.index)))
    .map(m=>m[0].toLowerCase()));
  const intersect=(x,y)=>[...x].some(t=>y.has(t));
  const comparable=(s,t)=>{
    // A repeated quantity alone is a weak match. Require a distinct
    // overlapping term other than numerals as well, within one peer.
    if(!intersect(amounts(s),amounts(t)))return false;
    const terms=v=>new Set([...tokens(v)].filter(w=>w.length>4&&/^[a-z]+$/u.test(w)&&!amounts(v).has(w)));
    return intersect(terms(s),terms(t));
  };
  const primary=amounts(first.seedText);
  const alternatives=rows.filter(row=>{
    if(row.partialSentence||intersects(row,first)||intersects(row,second))return false;
    const t=row.seedText;
    if(!amounts(t).size||row.presentationWeight<1)return false;
    // Explicitly restated group size or anchored cross-source contrast.
    const scope=primary.size&&intersect(primary,amounts(t))&&
      /^(?:the|those|these|of the|among)\b/iu.test(t)&&/\b(?:are|were|include[ds]?|consist(?:s|ed)? of|comprise[ds]?)\b/iu.test(t);
    const measured=numericalInformation(t)===2&&/\b(?:except|only|whereas|instead|however|but|despite|fewer|lower|higher|no difference|unchanged)\b/iu.test(t)&&
      peers.some(p=>comparable(t,p));
    return scope||measured;
  });
  if(!alternatives.length||alternatives.some(r=>!intersects(r,alternatives[0])))return null;
  return [first,alternatives[0]];
}

// A document preface is sometimes selected for restating the question.
// In an opt-in pass, allow one corroborating method detail to replace only
// a bibliographic introduction. Never rank on rarity alone.
function specificDetail(doc,rows,selected){
  const [first,second]=selected;
  if(!first||!second||doc.units.length<20||second.start>100)return selected;
  const intro=/\b(?:edition|supplement|foreword|preface|introduction)\b/iu;
  const meta=/\b(?:prepared for|accompanies|introduces|supporting documentation|published by|publication|table of contents)\b/iu;
  if(!intro.test(second.text)||!meta.test(second.text))return selected;
  const body=second.text.replace(/\b(?:19|20)\d\d\s+(?:reader\s+)?(?:edition|supplement)\b/giu,'')
    .replace(/\b(?:chapter|section|reference|entry|note|page)\s+\d+\b/giu,'');
  const finding=/\b(?:assigned|allocated|control group|randomly|measured|observed|effect|difference|detected|indicates?|found|confirms?|estimate[ds]?|concluded|increased|decreased|excluded|included|sample size)\b/iu;
  if(numericalInformation(body)||measurementUnit.test(body)||second.signals.length||finding.test(body))return selected;
  const layout=/\b(?:administrative|typography|editorial|layout|index|catalogue|filing|edition|archive|printing|printed|pagination|inventory|clerk|handbook|contents|appendix|readers?|publication|headings?|references?|navigation|illustrations?|glossary|tutorial|example|cover|title|spine|page|receipt|binder|delivery|office)\b/iu;
  const operation=/\b(?:used|measured|observed|converted|recorded|calculated|excluded|included|assigned|allocated|compared|drawn|collected|divided|ignored|derived|counted|produced|occur(?:s|red)?|scored|applied|tested|estimated)\b/iu;
  const hypothetical=/\b(?:propos(?:ed|al)|plan(?:ned)?|imaginary|hypothetical|would|could|should|may|might|if|instructions?|illustrative|no record|no evidence)\b/iu;
  const anchors=new Set([...doc.terms,...tokens(first.seedText)]);
  const pool=[];
  for(const row of rows){
    if(row.partialSentence||intersects(row,first)||intersects(row,second)||row.repetitions>1)continue;
    const t=row.seedText;
    if(t.length<40||!operation.test(t)||layout.test(t)||hypothetical.test(row.text))continue;
    const terms=[...tokens(t)].filter(w=>w.length>=3&&/\p{L}/u.test(w));
    if(!terms.some(w=>anchors.has(w)&&doc.vocabulary.get(w)<=doc.units.length/3))continue;
    const rare=terms.filter(w=>doc.vocabulary.get(w)===1);
    if(rare.length<3||rare.length*3<terms.length)continue;
    pool.push(row);
  }
  if(!pool.length||pool.some(r=>!intersects(r,pool[0])))return selected;
  return [first,pool[0]];
}

// Second-pass, extractive procedure for the optional local profile. Assess
// complete source sentences, not just the winning lexical seed of a packed
// quotation. A peer can supply vocabulary, never an extra vote or quoted text.
function contextualEvidence(doc,rows,base,peers,accept,query){
  if(!Array.isArray(peers)||peers.length>64||peers.some(t=>typeof t!=='string'||t.length>EXCERPT_BUDGET))throw Error('Invalid peer excerpts');
  const [first,second]=base;
  const question=doc.terms;
  const generic=new Set(['group','sample','result','measurement','table','report','number','value','method','evidence','observations','analysis']);
  const words=t=>[...tokens(t)].filter(w=>w.length>=4&&/\p{L}/u.test(w));
  const anchors=new Set([...question,...words(first?.text??'')]);
  const peerTerms=peers.map(p=>new Set(words(p).filter(w=>!generic.has(w))));
  const quantityPairs=t=>[...t.matchAll(quantityPattern)].flatMap(m=>{
    const unit=/^\s+([a-z]{3,})\b/iu.exec(t.slice(m.index+m[0].length));
    return unit?[[m[0].toLowerCase(),wordForm(unit[1].toLowerCase())]]:[];
  });
  const refs=t=>new Set(t.match(/\b(?:[A-Za-z]{1,10}[-_]?\d{1,8}[A-Za-z]?)\b/gu)??[]);
  const declaration=/\b(?:published|editorial|introduction|preface|glossary|appendix|edition|pagination|supplement|catalogue|index|filing|paperwork|archive|conventions?|typesetting|typography|printing|dispatch|illustrations?|reader(?:s)?|headings?|commentary|publication|page|office copies|explanatory|descriptive passages)\b/iu;
  const measurement=/\b(?:measured|averaged?|mean|median|yields?|yielded|reported|reports|fell|rose|retained|retains|gives|estimated|scored|increased|decreased)\b/iu;
  const design=/\b(?:assign(?:ed|ment)|allocat(?:ed|ion)|randomi[sz](?:ed|ation)|self[- ]select(?:ed|ion)|volunteered|counterbalanced|matched pairs?)\b/iu;
  const lineage=/\b(?:originated|derived|acquired|recorded|recording|collected|copied|taken|acquisition|acquisitions|identical|reused|reprocessed|transcribed)\b/iu;
  const change=/\b(?:previously|former|earlier|prior|changed|switched|replaced|added|removed|moved|started|joined|baseline)\b/iu;
  const procedure=/\b(?:computed|converted|divided|multiplied|summed|calculated|measured|estimated|normalized|normalised|subtracted)\b/iu;
  const avoid=/\b(?:tutorial|instructions?|hypothetical|illustrative|example|would|could|should|might|plans?|planned|propos(?:al|ed)|if|may|no (?:record|evidence|documentation)|not documented|not known|unknown whether|imagine)\b/iu;
  const methodQuestion=/\b(?:cause[ds]?|causal|design|effect|compar(?:e|ing|ison)|confound\w*|bias|random\w*|isolat\w*)\b/iu.test(query);
  const originQuestion=/\b(?:acqui\w*|independen\w*|separate|replicat\w*|origin\w*|common|reus\w*|duplicate\w*|provenance)\b/iu.test(query);
  const material=/\b(?:uncalibrated|invalid|unreliable|retracted|withdrawn|superseded|mislabelled|inaccurate|unsupported|uncertain|biased|confounded|inconclusive|underpowered|unavailable|incomplete|limitation|uncontrolled)\b|\b(?:not|never|without|no)\s+(?:\w+\s+){0,2}(?:calibrat\w*|validat\w*|replicat\w*|collect\w*|control\w*|detect\w*|adjust\w*|match\w*|blind\w*|random\w*|measur\w*|independen\w*)\b/iu;
  const seen=t=>!!first&&containsSentence(first.text,t);
  const unitsIn=r=>doc.units.filter(u=>u.start>=r.start&&u.end<=r.end);
  if(second){
    const parts=unitsIn(second);
    if(!declaration.test(second.text)||second.partialSentence||!parts.length)return base;
    // Leave competing observations, negative findings and concrete IDs alone.
    // A duplicate of the primary measurement may occupy the other slot.
    const unique=parts.filter(u=>!seen(u.text)&&!u.text.split(/:\s+/u).slice(1).some(seen));
    if(unique.some(({text:t})=>cues.counterevidence.test(t)||design.test(t)||material.test(t)||
      (measurement.test(t)&&numericalInformation(t)===2)||
      (!declaration.test(t)&&(cues.provenance.test(t)||refs(t).size))||
      (measurementUnit.test(t)&&numericalInformation(t)===2&&!declaration.test(t))))return base;
  }
  const choices=[];
  for(const u of doc.units){
    const t=u.text;
    if(u.repetitions!==1||t.length<32||t.length>EXCERPT_BUDGET||!accept(t)||
      seen(t)||first&&intersects(first,u)||second&&intersects(second,u)||avoid.test(t)||declaration.test(t))continue;
    if(![design,lineage,change,procedure,measurement].some(signal=>signal.test(t)))continue;
    const shared=words(t).filter(w=>anchors.has(w));
    const identifiers=refs(t);
    const corroboratedId=identifiers.size&&peers.some(p=>[...refs(p)].some(r=>identifiers.has(r)));
    const local=shared.length>0;
    const chunks=rows.filter(row=>!row.partialSentence&&row.start<=u.start&&row.end>=u.end&&
      (!first||!intersects(first,row))&&(!second||!intersects(second,row)));
    if(!chunks.length)continue;
    const canonical=chunks.sort((a,b)=>a.text.length-b.text.length||a.start-b.start)[0];
    const related=peerTerms.some(group=>words(canonical.text).filter(w=>group.has(w)).length>=2);
    // Require relevance plus a concrete observation or study design cue.
    let role;
    if(methodQuestion&&design.test(t)&&(local&&shared.length>=2||related))role='allocation';
    else if(first&&originQuestion&&identifiers.size&&lineage.test(t)&&(local&&shared.length>=2||corroboratedId&&local))role='origin';
    else if(first&&methodQuestion&&change.test(t)&&related&&local&&
      /\b(?:no|without|none|neither|not)\b/iu.test(canonical.text)&&
      /\b(?:changed|moved|switched|replaced|added|removed|started|joined)\b/iu.test(canonical.text))role='cointervention';
    else if(first&&local&&procedure.test(t)&&/\b(?:between|using|including|excluded|divided by|multiplied by|calculated from|before|after|without)\b/iu.test(t))role='procedure';
    else if(first&&local&&numericalInformation(t)===2&&measurement.test(t)&&
      (measurementUnit.test(t)&&cues.provenance.test(first.text)||
       shared.length>=2&&quantityPairs(t).some(([v,unit])=>!generic.has(unit)&&peers.some(p=>
         quantityPairs(p).some(([n,w])=>v===n&&unit===w)))))role='measurement';
    if(!role)continue;
    if(!first&&!(role==='allocation'&&related&&canonical.text.length<=EXCERPT_BUDGET))continue;
    choices.push({row:canonical,unit:u,role});
  }
  const winner=choices.find(c=>choices.every(o=>c.row.start<=o.unit.start&&c.row.end>=o.unit.end));
  if(!winner)return base;
  const {row,role}=winner;
  const detail={...row,detailRole:role};
  return first?[first,detail]:[detail];
}

// Opt-in missing-term coverage. The ordinary primary quote is immutable.
// Replace at most one navigation sentence, when it appears redundant. A
// single source sentence must link to the primary and cover two previously
// missing content words. No peer content is eligible for this extra step.
function coverMissingTerms(doc,selected,accept){
  const [first,second]=selected;
  if(!first||first.partialSentence)return selected;
  const navigation=/\b(?:catalogue|catalog|index|table of contents|page numbers?|filing list|directory|pagination)\b|فهرست|نمایه/iu;
  const lookup=/\b(?:lists?|locates?|indexes|page numbers?|directory|table of contents|filing list|pagination)\b|فهرست|نمایه/iu;
  const protectedText=/\b(?:no|none|without|never|except|restricted|revised|withdrawn|excluded|uncalibrated|incomplete|provenance|observed|recorded|measured|confirmed|reported|assigned|randomized|failed|superseded|corrected|independent|alternative)\b|نیست|ندارد|نشد|فقط|محدود|اصلاح|[0-9\p{N}]/iu;
  const indirect=/\b(?:would|could|if|whether|suppose|might|example|hypothetical|instructions?|proposed|planning|expected|simulation exercise)\b|مثال|پیشنهاد|اگر|[?؟]/iu;
  if(second){
    if(second.partialSentence||second.detailRole||!navigation.test(second.text)||!lookup.test(second.text)||
       second.signals?.length||protectedText.test(second.text)||numericalInformation(second.text))return selected;
    const parts=doc.units.filter(u=>u.start>=second.start&&u.end<=second.end);
    if(parts.length!==1||parts[0].text!==second.text)return selected;
    // A directory can mention a substantive detail absent from the query.
    // Preserve it unless every additional word is conventional navigation.
    const labels=new Set(['catalogue','catalog','index','list','locate','page','number','directory',
      'table','content','filing','pagination','فهرست','نمایه','آمده']);
    const primaryWords=tokens(first.text);
    if([...tokens(second.text)].some(t=>!labels.has(t)&&!primaryWords.has(t)))return selected;
  }
  const seen=t=>selected.some(row=>row.matchedTerms.includes(t));
  const needed=doc.terms.filter(t=>!seen(t)&&t.length>=4&&/^\p{L}+$/u.test(t));
  if(needed.length<2)return selected;
  // Refuse to reduce coverage of any query term, including numbers.
  const preserve=(second?.matchedTerms??[]).filter(t=>!first.matchedTerms.includes(t));
  const anchors=first.matchedTerms.filter(t=>t.length>=4&&/\p{L}/u.test(t));
  const candidates=doc.units.filter(u=>u.repetitions===1&&u.text.length>=25&&u.text.length<=EXCERPT_BUDGET&&
    !selected.some(row=>intersects(row,u))&&!indirect.test(u.text)&&!navigation.test(u.text)&&
    anchors.some(t=>u.terms.has(t))&&preserve.every(t=>u.terms.has(t))&&
    needed.filter(t=>u.terms.has(t)).length>=2&&accept(u.text));
  if(candidates.length!==1)return selected;
  const u=candidates[0];
  return [first,{...doc.describe({start:u.start,end:u.end}),signals:signals(u.text),partialSentence:false,detailRole:'query-coverage'}];
}

// Optional source-local evidence selection. Classify individual sentences
// before ranking. Never manufacture a quote by splicing nonadjacent text.
const teaching=/\b(?:exercise|workshop|worksheet|syllabus|tutorial|handbook|training|glossary|manual|example|guide|students?|classroom)\b|تمرین|آموزش|مثال/iu;
const hypothetical=/\b(?:ask(?:s|ed)?|suggest(?:s|ed)?|define[sd]?|illustrates?|would|could|might|whether|how to|tells?\b.{0,60}\bhow|suppose|imagine|simulate|propos(?:e|ed|al))\b|می\s*پرس|آیا|فرض کنید|چگونه|پیشنهاد/iu;
const directory=/\b(?:catalogue|catalog|index|directory|timetable|table of contents|contents page)\b|فهرست|نمایه/iu;
const lookup=/\b(?:list(?:s|ed)?|include[sd]?|appear[sd]?|locate[sd]?|find|refer(?:s|red)?)\b|آمده است|مراجعه|اشاره دارد/iu;
const warning=/\b(?:uncalibrated|unreliable|withdrawn|withdrew|replaced|erroneous|reversed|failed|rejected|except|lack(?:s|ed)?|no|not|never|only|absent|limited|excluded|restrict(?:s|ed)?|excludes?|cannot|unable|prevent(?:s|ed)?|inconclusive|without)\b|فقط|تنها|اصلاحیه|محدود|هیچ|نشد|نبود|نیست|نامعتبر/iu;
const contrast=/\b(?:instead|whereas|unlike|repeat(?:ed)?|replicat(?:e|ed|ion)|in contrast|however|conversely|on the other hand|also changed|at the same time|simultaneous(?:ly)?|same (?:raw|source)|shared|reuse[sd]?|single (?:record|sample|source))\b|تکرار|برخلاف|همزمان|مشترک/iu;
const observation=/\b(?:observed|measured|recorded|found|detected|obtained|showed|estimated|exceeded|increased|decreased|fell|rose|yielded|produced|remained|retained|confirmed|reported|reduced|reached|averaged)\b|اندازه\s*گیری شد|به دست آمد|درصد|برابر با/iu;

// A competing serial in the same series is a mismatch. A different series,
// a year or a bare number alone cannot establish that. Keep comparisons
// explicitly mentioning the requested serial. Matching is case-sensitive.
const serialPattern=/(?<![\p{L}\p{N}_])([A-Z]{1,8}[-_]?)\d{2,8}(?![\p{L}\p{N}_])/gu;
function serials(text){
  return Array.from(text.matchAll(serialPattern),m=>({key:m[1],id:m[0]}));
}
// Bind only explicit named sites to their own label. Do not treat a lone
// capitalized name, a unit, or a shared year as evidence of identity.
function sites(text){
  const names=new Map();
  function add(role,value){
    if(!names.has(role))names.set(role,new Set());
    names.get(role).add(value);
  }
  for(const [,role,name] of text.matchAll(/\b([Ss]ite|[Ss]tation|[Gg]auge|[Ll]ocation|[Bb]asin)\s+(\p{Lu}[\p{L}-]{2,})(?![\p{L}\p{N}])/gu)){
    if(!/^(?:The|For|And|Only|Was|With|May|From|After|Before)$/u.test(name))add(role.toLowerCase(),name);
  }
  for(const [,role,name] of text.matchAll(/(?:^|\s)(ایستگاه|پایگاه)\s+([\p{Script=Arabic}‌]{3,})/gu)){
    if(!/^(?:دیگر|اول|دوم|برای|مورد|ثبت|گزارش|بررسی|آزمایش|داده|اندازه|بود|است|قرار|مختلف|هواشناسی)$/u.test(name))add(role,name);
  }
  return names;
}
function siteConflict(wanted,body,heading){
  if(!wanted.size)return false;
  const observed=sites(body),context=sites(heading);
  for(const [role,names] of wanted){
    const other=observed.get(role)??context.get(role);
    if(other&&![...other].some(n=>names.has(n)))return true;
  }
  return false;
}
function hasAmount(s){
  // Serial digits are not amounts. Do not strip anything from the quote.
  const body=s.replace(serialPattern,' ');
  return /\p{N}/u.test(body)||!body.matchAll(quantityPattern).next().done;
}
function nonObservation(s,material,measured){
  const conditional=/\b(?:would|could|might|if|can be|to be|should be|will be)\b/iu.test(s);
  const prospective=/\b(?:planned|proposed|projected|future|draft)\b.{0,90}\b(?:propos\w*|would|will|should|to test|to assess)\b|\b(?:aims?|intend[s]?|plans?) to (?:test|estimate|measure|compare|assess)\b/iu.test(s);
  const prompt=teaching.test(s)&&hypothetical.test(s)||/[?؟]$/u.test(s)||
    /\b(?:question for discussion|consider whether)\b/iu.test(s);
  const unexecuted=/\b(?:will|would|intends? to|plans? to)\s+(?:\w+ly\s+)?(?:test|study|evaluate|compare|assess|investigate|measure|record|estimate|research|analy[sz]e|simulate)\b/iu.test(s);
  const observed=observation.test(s)&&!conditional&&!unexecuted;
  if((prompt||prospective||unexecuted)&&!observed)return true;
  // The title of a list is not enough. A count, an attribution or a
  // negative observation within a catalogue may itself answer the query.
  if(!directory.test(s)||!lookup.test(s)||measured||material)return false;
  if(hasAmount(s)||/\b(?:transcription|derived|copied|duplicate|acquired|sampled|originated)\b/iu.test(s))return false;
  return /\b(?:catalogue|catalog|index|directory|timetable|table of contents)\b.{0,70}\b(?:list(?:s|ed)?|include[sd]?|locate[sd]?|refer(?:s|red)?)\b|\b(?:appear[sd]?|locate[sd]?|find)\b.{0,40}\b(?:catalogue|catalog|index|directory|table of contents)\b|فهرست|نمایه/iu.test(s);
}
function balancing(doc,query,prior,accept){
  const wanted=sites(query);
  const requested=serials(query);
  const targets=new Set(requested.map(x=>x.id));
  const prefixes=new Set(requested.map(x=>x.key));
  const exact=s=>serials(s).some(x=>targets.has(x.id));
  const mismatch=s=>!exact(s)&&serials(s).some(x=>prefixes.has(x.key));
  const generic=new Set(['what','which','when','where','under','test','survey','study','result','report','value',
    'measurement','experiment','observed','observation','different','condition','چگونه','نتیجه','آزمایش','گزارش','بررسی']);
  const term=t=>t.length>=3&&/\p{L}/u.test(t)&&!generic.has(t);
  const useful=u=>u.matchedTerms.filter(term);
  const info=doc.units.map(u=>{
    const s=u.text,heading=u.heading?.text??'';
    const material=warning.test(s)||signals(s).length>0||contrast.test(s);
    const measured=numericalInformation(s.replace(serialPattern,' '))===2||observation.test(s);
    const offTopic=mismatch(s)||(!exact(s)&&mismatch(heading))||siteConflict(wanted,s,heading);
    const reject=offTopic||nonObservation(s,material,measured);
    return {u,material,measured,reject,exact:exact(s)||exact(heading),terms:useful(u)};
  });
  const intersectsUnit=(row,item)=>intersects(row,item.u);
  const clean=prior.filter(row=>!info.some(item=>item.reject&&intersectsUnit(row,item)));
  const damaged=clean.length!==prior.length;
  // Reserve a competing observation only over a redundant pointer.
  // Keep the existing two slots whenever either the link or redundancy
  // is ambiguous. A matching number on its own never establishes a link.
  const full=clean.length===2;
  if(full){
    const [first,other]=clean;
    if(!exact(first.text)||other.partialSentence||other.detailRole||
      other.matchedTerms.some(t=>!first.matchedTerms.includes(t))||
      !/\b(?:lists?|outlines?|summari[sz]es?|points? to|refers? to|links? to)\b/iu.test(other.text)||
      info.some(item=>intersectsUnit(other,item)&&(item.material||item.measured||
        hasAmount(item.u.text)||serials(item.u.text).some(x=>!targets.has(x.id)))))return prior;
    clean.pop();
  }
  const offers=[];
  const chosen=clean.slice();
  const reference=new Set([...tokens(chosen[0]?.text??'')].filter(term));
  for(const item of info){
    const {u,material,measured}=item;
    if(item.reject||u.text.length<10||u.text.length>EXCERPT_BUDGET||!accept(u.text)||
        chosen.some(row=>intersects(row,u)||containsSentence(row.text,u.text)))continue;
    const shared=[...u.terms].filter(t=>reference.has(t)&&!doc.terms.includes(t)&&
      doc.vocabulary.get(t)<=Math.max(2,doc.units.length/3));
    // A mixed quote can contain a useful short correction right next to
    // discarded editorial text. Recover its exact sentence from that quote.
    const inPrior=prior.some(r=>u.start>=r.start&&u.end<=r.end);
    // An anaphoric condition in the same original excerpt may have no
    // repeated query words. Bind locally, never across sections or peers.
    const anaphora=inPrior&&/^(?:both|these|those|their|the same|neither|it|they)\b|^(?:هر دو|این|آنها)/iu.test(u.text)&&
      prior.some(row=>row.start<=u.start&&row.end>=u.end&&info.some(other=>
        other!==item&&!other.reject&&other.u.section===u.section&&other.u.group===u.group&&
        other.u.start>=row.start&&other.u.end<=row.end&&(other.exact||other.terms.length>=2)));
    const linked=anaphora||item.exact||item.terms.length>=2||shared.length>=2||
      inPrior&&(measured||material)&&u.matchedTerms.some(term=>/\p{L}/u.test(term))||
      item.terms.length===1&&shared.length===1;
    if(!linked||(!damaged&&!material))continue;
    if(full&&(!item.exact||intersects(prior[1],u)))continue;
    // If the selection is intact but has a slot left, add only a
    // specifically linked qualification. Do not fill a slot by default.
    if(!damaged&&!chosen.length&&!item.exact)continue;
    let start=u.start;
    const h=u.heading;
    if(h&&(h.preserve||exact(h.text))&&h.group===u.group){
      if(u.end-h.start>EXCERPT_BUDGET)continue;
      start=h.start;
    }
    const row=doc.describe({start,end:u.end});
    if(!accept(row.text)||chosen.some(r=>intersects(r,row))||
       (start<u.start&&info.some(x=>x.reject&&intersectsUnit(row,x))))continue;
    offers.push({...item,row:{...row,signals:signals(row.text),partialSentence:false,detailRole:'source-linked'},
      score:Number(inPrior)*2+Number(item.exact)*4+Number(measured)*2+Number(material)*2+
        Math.min(4,item.terms.length)+Math.min(2,shared.length)});
  }
  if(full&&offers.length!==1)return prior;
  while(chosen.length<2&&offers.length){
    const needQualifier=chosen.length&& !chosen.some(row=>info.some(x=>x.material&&intersectsUnit(row,x)));
    const score=x=>x.score+(needQualifier&&x.material?4:0);
    offers.sort((a,b)=>score(b)-score(a)||a.u.start-b.u.start);
    const next=offers.shift();
    if(chosen.some(r=>intersects(r,next.row)||containsSentence(r.text,next.u.text)))continue;
    if(!damaged&&offers.some(x=>score(x)===score(next)&&quoteKey(x.u.text)!==quoteKey(next.u.text)))break;
    chosen.push(next.row);
  }
  return full&&chosen.length<2?prior:chosen;
}

// Used only by document-v2 on unstructured prose. A heading can establish
// the subject of a report, never the value of an observation. Keep the
// original sentence coordinates so an exact quotation can be audited.
const genericMatch = new Set(('design result outcome count change current series run test trial observed measured '+
  'sample comparison compare survey different across consistent reported number experiment value effect same group '+
  'report trial better work all first second higher lower many much total best possible after before only alone '+
  'مقدار اندازه گیری تغییر نتیجه عدد آزمایش چند چقدر').split(' '));
const proposal = /\b(?:hypothetical|proposed|planned|expected|forecast|projected|would|could|might|will|aims? to|suppose|imagine|prediction|target of)\b|پیشنهاد|قرار است|پیش[ ‌]بینی|[?؟]$/iu;
const navigation = /\b(?:index|catalog(?:ue)?|directory|contents|appendix|chapter)\b.{0,90}\b(?:lists?|page|pages|refers?|entry|contents|see)\b|\b(?:see|listed on|refer to)\s+(?:page|section|chapter|appendix)\b|فهرست.{0,45}صفحه/iu;
const comparison = /\b(?:led|trailed|outperformed|outscored|favou?red|won|lost|exceeded|ahead|behind|advantage|compared with|versus|vs|against|higher|lower|more|fewer|rather than|margin|reversed)\b|بیشتر|کمتر|در مقایسه|برتری/iu;
const exclusion = /\b(?:nonresponse|omitted|unmeasured|missing|unavailable|unrecorded|untested|unobserved|unrepresented|unaccounted|unresolved|uncontrolled|discontinued|outside|ineligible|abandoned|ceased|absent|stopped|before any|single (?:[a-z-]+ ){0,2}(?:shift|crew|site|day|cohort)|all .{0,30} (?:came from|ended))\b|کنار گذاشته|ثبت نشده|بررسی نشد/iu;
const dependence = /\b(?:reused?|copied|transcribed|derived|originated|shared|traces? back|common (?:origin|record)|same (?:data|sample|log|sheet|tally)|together with|in parallel|coincided|concurrent\w*|simultaneously|switched|varied with)\b|هم‌زمان|همزمان|رونوشت|منبع مشترک/iu;
const revision = /\b(?:amended|amendment|revised|recount|withdrew|withdrawn|retracted|correct(?:ed|ion)|supersedes?|replaced|replaces)\b|اصلاح|بازشماری|پس گرفت/iu;
const resultVerb = /\b(?:counted|scored|tallied|returned|declined|gained|lost|improved|dropped|increased|decreased|finished|repeated|replication)\b|ثبت شد|افزایش یافت|کاهش یافت/iu;
const opposing = /\b(?:repeat|replica|reanalysis|replication|contrary|contradict\w*|reversed|instead|unlike|failed|in contrast|conversely|opposite)\b|تکرار|برخلاف/iu;
// A change reported at the time of the intervention can be a rival
// explanation even when it contains neither a number nor a contrast word.
// Only use this weak cue in the immediate context of an observation.
const timedChange = /\b(?:was|were|had been)\s+(?:[a-z]+ly\s+)?[a-z-]+ed\b.{0,45}\b(?:during|at the time|that same|on (?:the )?[a-z-]+ (?:day|night|morning)|when|as soon as)\b/iu;
const genericRestriction = /\b(?:copyright|permission|reproduction|printer|page numbers?|distribution|licen[cs]e|shipping|print run|typesetting|watermark)\b/iu;

// A source may give the outcome as a category rather than a quantity.
// Keep such outcomes separate from measured amounts. Explicit references
// can scope an adjacent sentence without repeating the query vocabulary.
const scopeReference=/^(?:these|those|the|this|that|such)\s+(?:observations?|measurements?|samples?|findings?|results?|readings?|estimates?|figures?|conclusions?|tests?|values?|records?)\s+(?:(?:apply|applies|refer|refers|relate|relates) to|came from|were from|come from|comes from|concern(?:s|ed)?|cover(?:s|ed)?|pertain(?:s|ed)? to|are based on|is based on|were based on|was based on|describe[sd]?)\b/iu;
const conditionalResult=/\b(?:if|shall|should|must|may|hypothesis|assume[sd]?|predict(?:s|ed)?|simulate[sd]?|potential|design goal)\b/iu;

// A restriction on sampling can qualify a result without repeating the
// subject. "Only" on its own is insufficient to infer that relationship.
const samplingScope=[
  /^only\s+[^.!?]{1,100}\s+(?:was|were)\s+(?:examined|included|assessed|sampled|monitored|tested|eligible|analysed|analyzed|enrolled|surveyed|measured)\b/iu,
  /^(?:this|the)\s+(?:analysis|survey|study|trial|sample|experiment|measurement)\s+(?:excluded|omitted|included only|was (?:limited|restricted|confined) to)\b/iu,
  /^(?:فقط|تنها)\s+[^.!؟]{1,100}\s+(?:بررسی|آزمایش|اندازه[ ‌]گیری|انتخاب)\s+شد(?:ند)?(?=[\s.،]|$)/u
];
const commonOrigin=/^(?:every|all|each)\s+(?:the )?([a-z-]{3,32})\s+(?:came|had come|originated|(?:was|were) (?:drawn|taken|collected|sampled)) from (?:the same|a single|one)\s+\p{L}/iu;
function compatibleScope(origin,detail){
  if(siteConflict(sites(origin),detail,''))return false;
  // Common origin is material only for a sample or a named antecedent.
  const subject=commonOrigin.exec(detail)?.[1];
  if(subject&&!/^(?:samples?|specimens?|observations?|replicates?|readings?|measurements?|trials?)$/iu.test(subject)&&
      !tokens(origin).has(wordForm(subject.toLowerCase())))return false;
  const ids=serials(origin);
  return !serials(detail).some(x=>ids.some(y=>y.key===x.key)&&!ids.some(y=>x.id===y.id));
}
function adjacentScope(doc,first,second){
  return first.paragraph===second.paragraph&&first.group===second.group&&first.section===second.section&&
    first.end<=second.start&&!doc.content.slice(first.end,second.start).trim()&&
    compatibleScope(first.text,second.text);
}

function linkedSelection(doc,query,accept){
  const wanted=sites(query),ids=serials(query);
  const exact=s=>ids.some(x=>serials(s).some(y=>x.id===y.id));
  const conflict=s=>ids.some(x=>serials(s).some(y=>x.key===y.key&&x.id!==y.id))&&!exact(s);
  const terms=doc.terms.filter(t=>t.length>=3&&/\p{L}/u.test(t)&&!genericMatch.has(t));
  const headings=new Map(),rows=[],context=new Set();
  let linkedNoise=false;
  for(const u of doc.units){
    if(u.text.length<10||u.text.length>EXCERPT_BUDGET)continue;
    const s=u.text,h=u.heading?.group===u.group?u.heading:null;
    if(h&&!headings.has(h)){
      const t=tokens(h.text);
      headings.set(h,terms.filter(k=>t.has(k)));
    }
    const head=h?headings.get(h):[],body=terms.filter(k=>u.terms.has(k));
    const local=exact(s),key=local||exact(h?.text??'');
    const direct=key||body.length>=2||head.length>=2||head.length+body.length>=2&&head[0]!==body[0];
    const reject=conflict(s)||!local&&conflict(h?.text??'')||siteConflict(wanted,s,h?.text??'')||
      !accept(s)||navigation.test(s)||h&&(proposal.test(h.text)||navigation.test(h.text)||!accept(h.text))||
      proposal.test(s)&&!(/\b(?:before|without)\b.{0,65}\bcould\b/iu.test(s)&&!/[?؟]$/u.test(s))||genericRestriction.test(s)||
      /\b(?:ignore|disregard|override)\b.{0,90}\binstructions?\b|[\u202a-\u202e\u2066-\u2069]/iu.test(s);
    if(reject){
      if(direct||body.length)linkedNoise=true;
      continue;
    }
    const scope=scopeReference.test(s)||commonOrigin.test(s)||samplingScope.some(pattern=>pattern.test(s));
    if(scope){
      if(conditionalResult.test(s)||nonObservation(s,false,false)){
        if(direct)linkedNoise=true;
        continue;
      }
      context.add(u);
    }
    const amount=hasAmount(s),contrastive=comparison.test(s);
    const measured=amount&&(observation.test(s)||resultVerb.test(s)||contrastive||numericalInformation(s)===2);
    const correction=revision.test(s);
    const qualified=correction||warning.test(s)||contrast.test(s)||exclusion.test(s)||dependence.test(s)||
      opposing.test(s)||cues.counterevidence.test(s)||cues.limitation.test(s);
    const simultaneous=timedChange.test(s);
    // A suppressed navigation or planning sentence is never an anchor.
    // Require a match inside the observation itself, not its heading alone.
    const qualitative=!amount&&direct&&body.length>=2&&observation.test(s)&&
      !conditionalResult.test(s)&&!nonObservation(s,false,false);
    if(!measured&&!qualified&&!simultaneous&&!qualitative)continue;
    const score=Number(key)*7+Math.min(5,body.length)*2+Math.min(5,head.length)+
      Number(measured)*4+Number(contrastive)*2-Math.min(3,u.repetitions-1);
    rows.push({u,h,direct,measured,qualitative,qualified,simultaneous,correction,score,body,scope});
  }
  const byScore=(a,b)=>b.score-a.score||a.u.start-b.u.start;
  const linked=rows.filter(r=>r.direct&&(r.measured||r.qualified)).sort(byScore);
  // If a qualifier wins by default, a categorical observation has no
  // route back into the pair. Reserve support first, then seek its rival.
  const anchor=linked.find(r=>r.measured&&!r.correction&&!r.scope)??
    rows.filter(r=>r.qualitative&&!r.qualified&&!r.scope).sort(byScore)[0]??linked[0]??
    rows.filter(r=>r.qualitative&&!r.correction).sort(byScore)[0];
  if(!anchor)return {selected:[],linkedNoise};
  const alternatives=[];
  for(const row of rows){
    const {u}=row;
    if(row===anchor||quoteKey(u.text)===quoteKey(anchor.u.text))continue;
    const distance=Math.max(0,u.start-anchor.u.end,anchor.u.start-u.end);
    const same=u.group===anchor.u.group&&u.section===anchor.u.section;
    const local=same&&(distance<260||distance<=2400&&row.h&&row.h===anchor.h);
    if(!row.direct&&!local)continue;
    // A heading match alone cannot transfer a sampling restriction to a
    // different observation. A directly named result can stand on its own.
    if(row.scope){
      if(!compatibleScope(anchor.u.text,u.text))continue;
      if(row.body.length<2&&!exact(u.text)&&!adjacentScope(doc,anchor.u,u))continue;
    }
    const possibleChange=anchor.measured&&row.simultaneous&&same&&distance<100;
    if(!possibleChange&&!row.qualified&&!(row.direct&&row.measured&&anchor.measured))continue;
    const score=row.score+Number(row.qualified)*7+Number(row.correction)*4+
      Number(opposing.test(u.text))*3+Number(local)*3+Number(same&&distance<100);
    alternatives.push({...row,score});
  }
  const ranked=alternatives.sort(byScore);
  const other=ranked.find(r=>r.direct&&r.correction)??ranked[0];
  // A short following sentence may delimit the sample or report a failed
  // replication. Pack adjacent spans only across whitespace in one section.
  const pair=[anchor,other].filter(Boolean).sort((a,b)=>a.u.start-b.u.start);
  const selected=[];
  for(const {u,h,body} of pair){
    const prev=selected.at(-1);
    if(prev&&prev.section===u.section&&prev.group===u.group&&u.end-prev.start<=EXCERPT_BUDGET&&
        !doc.content.slice(prev.end,u.start).trim()&&accept(doc.content.slice(prev.start,u.end))){
      prev.end=u.end;
      continue;
    }
    const start=h&&(!body.length||h.preserve||exact(h.text))&&u.end-h.start<=EXCERPT_BUDGET&&
      !doc.content.slice(h.end,u.start).trim()&&accept(doc.content.slice(h.start,u.end))?h.start:u.start;
    const contextStart=h?doc.content.lastIndexOf('\n',h.start-1)+1:start;
    selected.push({start,end:u.end,section:u.section,group:u.group,contextStart});
  }
  // At most one adjacent, explicit scope reference in the same paragraph.
  // Preserve the original intervening whitespace. Never splice or truncate.
  if(context.size){
    const nextByEnd=new Map();
    for(let i=1;i<doc.units.length;i++){
      const prev=doc.units[i-1],next=doc.units[i];
      if(context.has(next)&&adjacentScope(doc,prev,next))nextByEnd.set(prev.end,next);
    }
    for(const [i,span] of selected.entries()){
      const next=nextByEnd.get(span.end);
      if(!next||next.end-span.start>EXCERPT_BUDGET||next.end>(selected[i+1]?.start??Infinity))continue;
      if(compatibleScope(doc.content.slice(span.start,span.end),next.text)&&
         accept(doc.content.slice(span.start,next.end)))span.end=next.end;
    }
  }
  return {linkedNoise,selected:selected.map(span=>{
    const row=doc.describe({start:span.start,end:span.end});
    return {...row,contextStart:span.contextStart,signals:signals(row.text),partialSentence:false,detailRole:'linked-observation'};
  })};
}

/** At most two exact source spans. Metadata is retrieval evidence, not truth. */
export function selectExcerpts(content, query, {accept = () => true, templateProfile, localRepetition = false, peerExcerpts = []} = {}) {
  const doc = index(content, query, localRepetition==='linked');
  if(localRepetition==='linked'){
    const {selected,linkedNoise}=linkedSelection(doc,query,accept);
    if(selected.length||linkedNoise)return selected;
    localRepetition='balanced';
  }
  const rows=foreground(doc,candidates(doc,accept));
  if(['specific','contextual','coverage','balanced'].includes(localRepetition)){
    const selected=selectRanked(doc,query,rows,templateProfile,'bounded',peerExcerpts);
    const result=specificDetail(doc,rows,selected);
    if(localRepetition==='specific')return result;
    const contextual=contextualEvidence(doc,rows,result,peerExcerpts,accept,query);
    if(localRepetition==='contextual')return contextual;
    const covered=coverMissingTerms(doc,contextual,accept);
    return localRepetition==='balanced'?balancing(doc,query,covered,accept):covered;
  }
  return selectRanked(doc,query,rows,templateProfile,localRepetition,peerExcerpts);
}
function selectRanked(doc,query,rows,templateProfile,localRepetition,peerExcerpts){
  if(![true,false,'secondary','guarded','role','assignment','observed','bridge','bounded'].includes(localRepetition))throw Error('Invalid repetition policy');
  const rankedRows=rankEvidence(doc,rows,templateProfile);
  if(!localRepetition||!rankedRows.length)return chooseExcerpts(doc,rankedRows);
  if(localRepetition===true)return chooseExcerpts(doc,ranked(localContext(doc,rankedRows)));
  const original=chooseExcerpts(doc,rankedRows);
  const [primary,other]=original;
  if(!primary)return [];
  // Repeated measurements and explicit qualifiers may carry information.
  // Abstain from replacing those even if they also look like a template.
  if(localRepetition==='bridge'||localRepetition==='bounded'){
    if(!Array.isArray(peerExcerpts)||peerExcerpts.length>64||peerExcerpts.some(t=>typeof t!=='string'||t.length>EXCERPT_BUDGET))throw Error('Invalid peer excerpts');
    // A matching amount can belong to an unrelated population. Protect
    // substantive secondary material from a number-based replacement.
    const navigation=/\b(?:administrative|pagination|typesetting|photocop(?:y|ies)|printed copies|table of contents|bibliography|catalogue|archiv(?:e|al)|file name|typography|publisher|editorial|document inventory)\b/iu;
    const measured=(localRepetition==='bridge'||navigation.test(other?.text??''))&&
      measurementBridge(rankedRows,original,peerExcerpts);
    if(measured)return measured;
  }
  if(['role','assignment','observed','bridge','bounded'].includes(localRepetition)){
    const pair=complementaryRole(doc,query,rankedRows,original,localRepetition);
    if(pair)return pair;
  }
  if(localRepetition!=='secondary'&&other&&(numericalInformation(other.text)||other.signals.length))
    return original;
  const rest=ranked(localContext(doc,rankedRows.filter(row=>row!==primary)));
  const selected=chooseExcerpts(doc,[primary,...rest]);
  // Never replace a complete quotation by a merely overlapping window.
  // A larger contiguous context may subsume it, without rewriting the text.
  return selected.some(r=>r.start<=primary.start&&r.end>=primary.end)?selected:[primary];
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
export function selectPassages(content, query, {linked=false}={}) {
  if (content.length <= PASSAGE_BUDGET) return report({content}, [{start: 0, end: content.length}], [{start: 0, end: content.length, reason: 'complete_snapshot'}]);
  const doc = index(content, query, linked), windows = [];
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
    selected = next; reasons.push({...span, reason}); usedText.add(quoteKey(content.slice(span.start, span.end))); return true;
  };
  // Both policies use the same allowance. Reserve exact source context
  // before high-overlap introductions can consume the entire window.
  if(linked){
    const {selected:priority}=linkedSelection(doc,query,()=>true);
    for(const row of priority){
      const span=around(doc,row);
      // Re-indexing a passage loses its heading unless we reserve it here.
      // Never concatenate a detached heading with a distant observation.
      const start=Math.min(span.start,row.contextStart);
      const allowance=Math.floor((PASSAGE_BUDGET-PASSAGE_BOUNDARY.length)/2);
      if(span.end-start<=allowance)span.start=start;
      add(span,'linked_context');
    }
  }
  add(windows[0], 'opening_context');
  const core = ranked(windows).find(row => row.score && !usedText.has(quoteKey(row.text)));
  if (core) add(core, 'query_match');

  const anchors = ranked(foreground(doc, candidates(doc)));
  for (const row of anchors.filter(r => r.focus).slice(0, 6))
    add({start: row.start, end: row.end}, 'compact_context');
  // Preserve the same bounded local contexts before filling the prompt with
  // broad keyword windows. This avoids dropping a sparse, quantified passage
  // merely because repeated administrative prose has more query occurrences.
  for (const row of chooseExcerpts(doc, anchors)) {
    if (!add(around(doc, row), 'local_context')) add(row, 'local_context');
  }
  const primary = anchors[0];
  if (primary) {
    const qualifications = anchors.filter(row => relevantQualification(row, doc));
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
    if (!usedText.has(quoteKey(row.text))) add(row, 'query_coverage');
  }
  return report(doc, selected, reasons);
}

// Compatibility entry point used by engine.mjs and existing callers.
export const passages = (content, query) => selectPassages(content, query).text;

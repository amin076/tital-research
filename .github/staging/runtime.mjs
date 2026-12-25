// Browser entry point for the isolated Firebase preview. The application
// modules below are taken unchanged from the pinned candidate checkout.
// The bundler substitutes IndexedDB for store.mjs. Search/fetch can only
// see the supplied synthetic source set, never a provider or an HTTP API.
import {z} from 'zod';
import {hash} from './src/core.mjs';
import {request, cycle, summary, hydrate, continuation, continueTopic, questionForAttempt} from './src/director/session.mjs';
import {scientificActions} from './src/director/research-controls.mjs';
import {webAdapter} from './src/director/modes.mjs';
import {withStore} from './src/director/store.mjs';
import {recall, propose} from './src/director/topics.mjs';
import {humanReview, status} from './src/director/engine.mjs';
import {diagnose, finding, classify} from './src/director/diagnostics.mjs';

const workspace = 'browser:stage';
const actions = scientificActions(workspace);
const actor = 'preview-operator';
const samples = [
  {
    label: 'Alden lens bench test',
    question: 'What change in signal was measured for the Alden lens, and which condition limits that measurement?',
    documents: [
      'The Alden lens increased signal intensity by 14 percent in the bench trial.\n\nHowever, the Alden lens result applied only to dry conditions and excluded high humidity.'
    ]
  },
  {
    label: 'Circuit bench test',
    question: 'How does doubling resistance affect the current at fixed voltage, and which conditions limit that result?',
    documents: [
      'The circuit bench test held the voltage at 12 V. Doubling resistance from 3 ohms to 6 ohms reduced the current from 4 A to 2 A at fixed voltage.\n\nThis current comparison applied only to an ideal resistor at a stable temperature.',
      'An independent simulation recorded a current of 2 A through 6 ohms at 12 V. A separate run measured a current of 4 A through 3 ohms at the same voltage. The simulation did not test temperature drift.'
    ]
  },
  {
    label: 'آزمایش آونگ',
    question: 'طول آونگ چگونه بر دورهٔ نوسان آن اثر گذاشت و چه محدودیتی در آزمایش وجود داشت؟',
    documents: [
      'در آزمایش آونگ با طول یک متر، دورهٔ نوسان دو ثانیه اندازه‌گیری شد. با افزایش طول آونگ به چهار متر، دورهٔ نوسان به چهار ثانیه رسید.\n\nاین رابطه فقط برای زاویه‌های کوچک بررسی شد. آزمایش برای نوسان با دامنهٔ زیاد انجام نشد.'
    ]
  }
];
const documentsSchema = z.array(z.string().trim().min(10).max(40000)).min(1).max(3);
const field = z.string().trim().min(1).max(500).regex(/[\p{L}\p{N}]/u);
const runId = z.string().regex(/^RUN-[a-f0-9-]{36}$/);
const hypothesis = z.strictObject({runId, question:field, statement:field, prediction:field, falsifier:field});
const review = z.strictObject({runId, claimId:z.string().regex(/^CL-[a-f0-9-]{36}$/),
  decision:z.enum(['APPROVE','REJECT']), reason:z.string().trim().min(1).max(400)});
const health = {service:'tital', version:4, profiles:['free'], freeEngine:'local-extractive',
  deviceEngine:null, evidencePolicy:'document-v2', staging:true, storage:'IndexedDB'};
const recent = [];
let progress = null;

function fail(code, message) {
  throw Object.assign(Error(message), {code});
}
function parse(schema, data) {
  const result = schema.safeParse(data);
  if (!result.success) fail('INPUT', 'Invalid preview input');
  return result.data;
}
function sourcesFor(documents) {
  return parse(documentsSchema, documents).map((content, index) => {
    const sample = samples.find(s => s.documents.includes(content));
    return {title:(sample?.label ?? 'Local synthetic source') + ' · ' + (index + 1),
      url:'https://lab-' + (index + 1) + '.example.org/Tital/' + hash(content),
      publishDate:'2025-01-01', content};
  });
}
function snapshots(run) {
  return (run?.fetchedSnapshots ?? run?.research?.snapshots ?? []).map(d => ({
    title:run.research?.sources?.find(s => s.id === d.sourceId)?.title ?? 'Local synthetic source',
    url:d.url, publishDate:d.publishDate, content:d.content
  }));
}
async function pagesFor(input, documents) {
  // A branch or manager continuation always uses the saved topic's own pages.
  if (input.topicId || input.gapId) {
    return withStore(workspace, async state => {
      const company = state?.companies.find(c => input.topicId
        ? c.id === input.topicId : c.gaps.some(g => g.id === input.gapId));
      const run = company && state.runs.findLast(r => r.companyId === company.id && snapshots(r).length);
      if (!run) fail('BRANCH_UNAVAILABLE', 'No source set found for this topic');
      return snapshots(run);
    });
  }
  if (documents?.length) return sourcesFor(documents);
  const sample = samples.find(s => s.question === input.question);
  if (!sample) fail('SOURCES_REQUIRED', 'Add a synthetic source or select a sample');
  return sourcesFor(sample.documents);
}
function adapter(pages, signal) {
  const base = webAdapter('free', {TITAL_PILOT_PROFILE:'document-v2'});
  if (!base.local || base.neural || base.evidencePolicy !== 'document-v2') throw Error('Wrong preview profile');
  return {...base, mode:'FIXTURE', location:'browser', async invoke(role, args) {
    signal?.throwIfAborted();
    if (role === 'search') return {tokens:0, value:pages.map(({title,url,publishDate}) => ({title,url,publishDate}))};
    if (role === 'fetch') {
      const page = pages.find(p => p.url === args[0].url);
      if (page) return {tokens:0, value:page};
    }
    throw Error('External providers are disabled in this preview');
  }};
}

async function dispatch(action, input, signal) {
  if (action === 'health') return {...health};
  if (action === 'me') return {role:'admin', staging:true};
  if (action === 'status') {
    if (progress) return {busy:true, progress};
    return withStore(workspace, async s => s ? {...status(s), history:
      s.companies.flatMap(c => c.gaps.flatMap(g => g.runIds.map((id, i) =>
        ({id, topicId:c.id, question:questionForAttempt(g,i)})))).slice(-60).reverse()} : {history:[]});
  }
  if (progress) fail('BUSY', 'A research cycle is running');
  if (action === 'research' || action === 'continue') {
    const {documents, ...body} = input;
    const data = parse(action === 'research' ? request : continuation, body);
    if ((data.profile && data.profile !== 'free') || data.deviceSession || data.historyCsv)
      fail('PROFILE_UNAVAILABLE', 'Only local document extraction is available');
    progress = {stage:'start'};
    try {
      const source = adapter(await pagesFor(data, documents), signal);
      const run = action === 'research' ? cycle : continueTopic;
      return await run(workspace, data, source, update => {
        signal?.throwIfAborted();
        progress = update;
      });
    } finally { progress = null; }
  }
  if (action === 'reset') return withStore(workspace, async (_, save) => {
    await save(null);
    recent.length = 0;
    return {reset:true};
  });
  if (action === 'diagnostics' && !input.runId) return {recent, scope:'browser tab'};
  const entry = actions['research_' + action];
  if (entry) return entry[1](parse(entry[0], input), {actor});
  return withStore(workspace, async (state, save, readArchived) => {
    if (action === 'document') {
      const page = state?.runs.flatMap(snapshots).find(d => d.url === input.url);
      if (!page) fail('INPUT', 'Unknown synthetic document');
      return page;
    }
    if (action === 'recall') return recall(state?.companies.find(c => c.id === input.topicId), parse(field,input.question));
    const run = state?.runs.find(r => r.id === input.runId);
    if (!run) fail('INPUT', 'Unknown run');
    const company = state.companies.find(c => c.id === run.companyId);
    if (action === 'diagnostics') return {runId:run.id, diagnostics:diagnose(run)};
    if (action === 'run') {
      await hydrate(company, state.runs, readArchived);
      return summary(run, company);
    }
    if (action === 'hypothesis') {
      const data = parse(hypothesis, input);
      if (run.status === 'RUNNING') fail('BUSY', 'Run incomplete');
      let item;
      try { item = propose(state, company.id, {...data, author:actor}); }
      catch { return {saved:false}; }
      item.originRunId = run.id;
      company.gaps.find(g => g.id === item.gapId).parentRunId = run.id;
      await save(state);
      return {saved:true, gapId:item.gapId};
    }
    if (action === 'review') {
      const {claimId,decision,reason} = parse(review,input);
      humanReview(state,run.id,claimId,decision,actor,reason);
      await save(state);
      return {saved:true};
    }
    fail('PATH', 'Unsupported preview action');
  });
}

export async function stagingRequest(path, input = {}, signal) {
  const action = String(path).replace(/^\/?(?:api\/)?/, '');
  signal?.throwIfAborted();
  try {
    const result = await dispatch(action, structuredClone(input ?? {}), signal);
    return structuredClone(result);
  } catch (error) {
    const report = {at:new Date().toISOString(), severity:'ERROR', issues:[finding(action, classify(error))]};
    recent.unshift(report);
    if (recent.length > 20) recent.pop();
    throw error;
  }
}

globalThis.stagingRequest = stagingRequest;
globalThis.titalStage = Object.freeze({api:stagingRequest, samples:structuredClone(samples)});

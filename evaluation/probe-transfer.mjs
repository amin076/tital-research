// Development only. Do not join labels or the omitted reading until after freeze.
import {createHash} from 'node:crypto';

const digest = x => createHash('sha256').update(JSON.stringify(x)).digest('hex');
const positive = x => Number.isFinite(x) && x > 0;
const named = x => typeof x === 'string' && x.trim().length > 0;

export function freezeProbe({referenceX, levels, readings, survivors, predictions, tolerance}) {
  if (!positive(referenceX) || !positive(tolerance) || !Array.isArray(levels) ||
      levels.length < 3 || levels.length > 20 || !Array.from(levels).every(positive) ||
      new Set([referenceX,...levels]).size !== levels.length+1 ||
      !Array.isArray(readings) || readings.length !== levels.length-1 ||
      !Array.from(readings).every(m => levels.includes(m?.x) && positive(m.value)) ||
      new Set(readings.map(m=>m.x)).size !== readings.length ||
      !Array.isArray(survivors) || !Array.from(survivors).every(named) ||
      new Set(survivors).size !== survivors.length) throw Error('invalid probe design');
  const used=[referenceX,...readings.map(m=>m.x)];
  const x=levels.find(level=>!used.includes(level));
  const position=x<Math.min(...used)||x>Math.max(...used)?'beyond':'within';
  const id=survivors.length===1?survivors[0]:null;
  const prediction=id===null?null:predictions?.get(id)?.get(x);
  if (id!==null && !positive(prediction)) throw Error('missing frozen prediction');
  const record={scientificStatus:'UNVERIFIED',position,x,tolerance,id,prediction,
    status:id!==null?'SINGLE':survivors.length?'MULTIPLE':'NONE',
    inputDigest:digest([referenceX,levels,readings.map(({x,value})=>[x,value]),survivors])};
  return {...record,sha256:digest(record)};
}

// The digest detects accidental changes in replay. It does not certify blindness.
export function scoreProbe({sha256,...record}, {x,value,truth}) {
  if (digest(record)!==sha256 || record.x!==x || !named(truth)) throw Error('probe mismatch');
  const shared={scientificStatus:'UNVERIFIED',identityCorrect:null,forecastWithinTolerance:null,absoluteError:null};
  if (value===undefined) return {...shared,status:'MISSING_READING'};
  if (!positive(value)) throw Error('invalid omitted reading');
  if (record.status!=='SINGLE') return {...shared,status:record.status};
  const absoluteError=Math.abs(record.prediction-value);
  return {...shared,status:'SCORED',identityCorrect:record.id===truth,absoluteError,
    forecastWithinTolerance:absoluteError<=record.tolerance};
}

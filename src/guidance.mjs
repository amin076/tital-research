// A deterministic check of reported results against previously issued guidance.
// Caller supplies normalized point observations, never inferred unit conversions.
export function checkGuidance(range,actual,asOf) {
  for(const key of ['issuer','metric','period','unit','scope']){
    if(!range[key]||range[key]!==actual[key])throw Error('Incomparable '+key);
  }
  for(const date of [range.date,actual.date,asOf]){
    if(!/^\d{4}-\d\d-\d\d$/.test(date)||new Date(date).toISOString().slice(0,10)!==date)throw Error('Invalid date');
  }
  if(![range.low,range.high,actual.value].every(Number.isFinite)||range.low>range.high)throw Error('Invalid values');
  if(range.date>=actual.date||range.date>asOf)throw Error('Invalid chronology');
  if(!range.source||!actual.source||!range.origin||!actual.origin)throw Error('Missing provenance');
  if(actual.date>asOf)return {status:'UNKNOWN',question:'Find the published actual for '+range.period+' '+range.metric};
  return {
    status:actual.value<range.low?'BELOW':actual.value>range.high?'ABOVE':'WITHIN',
    aboveLow:actual.value-range.low,belowHigh:range.high-actual.value,
    origins:new Set([range.origin,actual.origin]).size,
    sources:[range.source,actual.source],
    question:range.origin===actual.origin?'Can an independent source corroborate the reported figure?':'Check the reporting boundaries of both sources.'
  };
}

"""Audit the final development comparison, without running either experiment again."""
import json
from math import exp, isclose, log
from confidence_recalibration import refit
from confidence_audit import (MODULE, calibrate, check_fit, check_predictions, decision, fit,
                              metrics, panel, part_data, require, uncertainty)


def linked(report,adjustment):
    model=report['selfCheck']
    update=report['groupedCheck']
    require(model['lock']==update['parent'] and model['forecast']==update['forecast']
            and model['receipts']==update['receipts'],'mismatched comparison')
    a,b=adjustment['link']
    for t,u in zip(model['targets'],update['targets'],strict=True):
        if t['prior']!='PROVISIONAL':
            require(t==u,'caution bypass')
        else:
            p=t['probability']
            expected=1/(1+exp(-a-b*log(p/(1-p))))
            require(isclose(expected,u['probability'],rel_tol=1e-12) and
                    u['reason']==('PROVISIONAL' if expected>=.95 else 'ERROR_RISK'),
                    'invalid probability link')


def audit():
    fitted,calibration=fit()
    check_fit(fitted)
    adjustment=refit()
    line=next(l for l in MODULE.read_text().splitlines() if l.startswith('const grouped='))
    require(json.loads(line.split('=',1)[1][:-1])==adjustment,'cross-fit coefficients')
    baseline=fitted['correct']/fitted['agreements']
    hashes=[]
    rows={'first':[],'grouped':[]}
    used=0
    for part in range(8,12):
        digest,cases,ends,truth,inputs=part_data(part)
        require(digest not in calibration['archives']+hashes,'archive reuse')
        hashes.append(digest)
        for end in ends:
            linked(end,adjustment)
        for name in rows:
            rows[name].extend(check_predictions(cases,ends,truth,inputs,grouped=name=='grouped'))
        used+=sum(r['spent']-8 for r in cases)
    require(len({tuple(panel.grid(j)) for j in range(120)})==120,'repeated grid')
    results={}
    for name,observations in rows.items():
        outcome=metrics(observations,baseline)
        provisional=[r for r in observations if r['prior']]
        group=calibrate([r['p'] for r in provisional],[r['correct'] for r in provisional])
        results[name]=dict(overall=outcome,provisional=group,decision=decision(outcome),
                           uncertainty=uncertainty(observations,baseline,start=80),
                           familiar=metrics(observations[:768],baseline),
                           novel=metrics(observations[768:],baseline),
                           byGroup={g:metrics([r for r in observations if panel.SERIES[r['series']]==g],baseline)
                                    for g in panel.GROUPS+panel.NOVEL},
                           priorErrors=[[r['case'],r['target'],r['p'],r['now']]
                                        for r in provisional if not r['correct']])
    changed=sum(a['now']!=b['now'] for a,b in zip(*rows.values(),strict=True))
    return dict(archives=hashes,adjustment=adjustment,changedDecisions=changed,
                costs=dict(construction=1920,challenges=used,reservedOnly=480-used,fullSearches=120),
                results=results)


if __name__=='__main__':
    print(json.dumps(audit(),indent=2,allow_nan=False))

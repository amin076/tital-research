"""Only saved observations enter this audit. The scorer alone reads switch labels."""
import json
from collections import Counter
from copy import deepcopy
from math import hypot, sqrt, isclose
from hashlib import sha256
import sys
import change_panel as panel
import change_followup
from peak_audit import DOCS, TOL, block, decode, require

OUT=DOCS/'change-results.json'
EMPTY=dict(version=0,anchor=None,candidate=None,bank=[])
ALERT=('POSSIBLE_CHANGE','REPEATED_CHANGE')


def near(x,y):
    return isclose(x,y,rel_tol=1e-8,abs_tol=2e-7)


def trend(values,axis,omit=None):
    x=[v if i!=omit else 0 for i,v in enumerate(axis)]
    slope=sum(a*b for a,b in zip(x,values))/sum(a*a for a in x)
    return [v-a*slope if i!=omit else 0 for i,(v,a) in enumerate(zip(values,x))]


def distance(a,b):
    x,y=hypot(*a),hypot(*b)
    similarity=max(0,min(1,sum(u*v for u,v in zip(a,b))/x/y)) if x and y else 0
    d=sqrt(1-similarity**2)
    return d,d*min(x,y)/sqrt(8)


def compare(reference,observed,axis,reported):
    if reference is None:
        require(reported is None,'spurious reference')
        return False,False
    angle,rms=distance(reference,observed)
    trim=min(distance(trend(reference,axis,i),trend(observed,axis,i))[1] for i in range(8))
    conflict=angle>=.32 and rms>=1.9 and trim>=1.2
    close=angle<=.22 or rms<=1.25
    require(all(near(reported[k],v) for k,v in [('angle',angle),('rms',rms),('robust',trim)])
            and reported['conflict']==conflict and reported['close']==close,'detector mismatch')
    return conflict,close


class RevisionAudit:
    modes={'LATE','TIMING','ADAPTIVE','TREND'}

    @staticmethod
    def allocate(arm,pk,prior,grid,values,left,remaining):
        prev=prior[-1]['peak']['revision']['state'] if prior else EMPTY
        p=pk['change']
        require(p['previous']==prev and p['policy']==arm,'stale scope')
        earlier={l['source']:l['peak']['revision']['residual'] for l in prior}
        axis=[(x-1)/TOL for x in grid]
        feature=trend([(v-1)/TOL for v in values],axis)
        strength=hypot(*feature)/sqrt(8)
        require(len(p['residual'])==8 and all(near(v,u) for v,u in zip(p['residual'],feature))
                and near(p['strength'],strength),'signature')
        conflict,close=compare(earlier.get(prev['anchor']),feature,axis,p['anchor'])
        _,repeat=compare(earlier.get(prev['candidate']),feature,axis,p['candidate'])
        if strength<2:
            event='WEAK_SIGNAL'
        elif not prev['anchor']:
            event='INITIAL'
        elif conflict:
            event='REPEATED_CHANGE' if repeat else 'POSSIBLE_CHANGE'
        elif close:
            event='RETURN' if prev['candidate'] else 'COMPATIBLE'
        else:
            event='UNCERTAIN'
        if arm=='TREND' and len(prior)>=2 and not prev['candidate'] and prev['anchor']:
            start=next(j for j,l in enumerate(prior) if l['peak']['revision']['state']['version']==prev['version'])
            if len(prior)-start>=2 and strength>=2:
                path=p['trajectory']
                values=[h['peak']['revision']['residual'] for h in prior]
                recent=compare(values[-1],feature,axis,path['recent'])
                old=compare(values[-2],values[-1],axis,path['earlier'])
                compare(values[start],feature,axis,path['total'])
                r=path['total']
                moving=(r['rms']>=1.85 and r['angle']>=.22 and r['robust']>=.85 and
                        max(path['recent']['rms'],path['earlier']['rms'])<.8*r['rms']
                        and not recent[0] and not old[0] and
                        all(hypot(*a)>=2*sqrt(8) for a in values[-2:]))
                require(path['origin']==prior[start]['source'] and path['moving']==moving,'trajectory')
                if moving:
                    event='GRADUAL'
        require(event==p['event'],'event')
        sources=[l['source'] for l in prior if l['peak']['templates']]
        allowed=(prev['bank'] if event in ('RETURN','COMPATIBLE') else
                 [prev['candidate']] if event=='REPEATED_CHANGE' else [])
        if arm not in ('ADAPTIVE','TREND'):
            allowed=sources
        require(p['eligible']==[s for s in sources if s in allowed] and
                p['withheld']==[s for s in sources if s not in allowed],'borrowed across change')
        if left==0:
            reason='EXHAUSTED'
        elif arm=='LATE':
            reason='FIXED_SLOT' if len(prior) in (0,3,5) else 'WAIT'
        elif left>=remaining:
            reason='REMAINING_SLOTS'
        elif event in ALERT:
            reason='INVESTIGATE'
        elif left==1:
            reason='RESERVE'
        elif event=='GRADUAL':
            reason='REFRESH'
        elif not prior or event=='INITIAL':
            reason='ESTABLISH'
        elif not prev['bank'] and event!='WEAK_SIGNAL':
            reason='NO_VALIDATED_TEMPLATE'
        else:
            reason='WAIT'
        require(p['reason']==reason,'allocation reason')
        return reason not in ('WAIT','RESERVE','EXHAUSTED')

    @staticmethod
    def finish(i,arm,initial,end,detail,checks,live):
        plan=initial['search']['peak']['change']
        state=deepcopy(plan['previous'])
        event=plan['event']
        sources=plan['eligible']+plan['withheld']
        supported=len(checks)==2 and bool(live)
        learned=bool(detail['templates'])
        source='run-'+str(i)
        if event=='INITIAL':
            state.update(anchor=source,version=1)
            action='OBSERVE_BASELINE'
        elif event in ALERT:
            if event=='REPEATED_CHANGE' and supported:
                state.update(version=state['version']+1,anchor=source,
                             bank=[state['candidate']] if state['candidate'] in sources else [],candidate=None)
                action='REVISE_SCOPE'
            else:
                state.update(candidate=source)
                action='QUARANTINE'
        elif event=='GRADUAL':
            state.update(candidate=None)
            if supported:
                state.update(version=state['version']+1,anchor=source,bank=[])
                action='REFRESH_DRIFT'
            else:
                action='TRACK_DRIFT'
        elif event=='RETURN' and arm=='TREND' and not supported:
            state.update(candidate=None)
            action='WITHHOLD'
        elif event in ('COMPATIBLE','RETURN'):
            if supported:
                state.update(anchor=source)
            state.update(candidate=None)
            action='RESTORE_SCOPE' if event=='RETURN' else 'KEEP_SCOPE'
        else:
            action='WITHHOLD'
            state.update(candidate=None)
        if learned and action not in ('QUARANTINE','WITHHOLD'):
            state['bank'].append(source)
        decision=end['revision']
        require(decision['state']==state and decision['action']==action and decision['closed'] and
                decision['supported']==supported and decision['learned']==learned and
                decision['reviewRequired']==(action in ('QUARANTINE','REVISE_SCOPE','WITHHOLD','TRACK_DRIFT','REFRESH_DRIFT')) and
                decision['withheldByPolicy']==(arm in ('ADAPTIVE','TREND')) and not decision['reviewPins'],'invalid revision')
        return dict(residual=plan['residual'],state=state,action=action)


def metrics(rows):
    codes=''.join(r['codes'] for r in rows)
    agreed=''.join(r['agreement'] for r in rows)
    return dict(targets=len(codes),strict=codes.count('A'),mixed=codes.count('M'),wrong=codes.count('N'),
                empty=codes.count('E'),allFour=sum(r['codes']=='AAAA' for r in rows),
                extrapolation=codes[3::4].count('A'),agreements=agreed.count('1'),
                falseAgreement=sum(a=='1' and c!='A' for a,c in zip(agreed,codes)),
                checks=sum(r['spent']-8 for r in rows),searches=sum(r['used'] for r in rows),
                failedSearches=sum(r['used'] and not r['retained'] for r in rows),
                peakTrials=sum(r['peakTrials'] for r in rows),lightTrials=sum(r['light'] for r in rows),
                commonTrials=sum(r['otherTrials'] for r in rows),borrowed=sum(r['borrowed'] for r in rows))


def summarize(cases,panel=panel):
    require(len(cases)==6*len(panel.SERIES),'incomplete study')
    summary={}
    for arm in panel.ARMS:
        rows=[v[arm] for v in cases]
        groups={k:[] for k in ['before','after','stable','drift','narrow','one_point','transient']}
        timing=[]
        for j,(kind,switch) in enumerate(panel.SERIES):
            series=rows[6*j:6*j+6]
            require(sum(r['used'] for r in series)==(6 if arm=='MIX_FULL' else 3),'series allocation')
            if kind=='jump':
                groups['before']+=series[:switch]
                groups['after']+=series[switch:]
            else:
                groups[kind]+=series
            if arm in RevisionAudit.modes:
                timing.append(dict(series=j,kind=kind,onset=switch,
                    alerts=[k for k,r in enumerate(series) if r['event'] in ALERT],
                    revisions=[k for k,r in enumerate(series) if r['action']=='REVISE_SCOPE'],
                    searches=[k for k,r in enumerate(series) if r['used']]))
        result=dict(overall=metrics(rows),sections={k:metrics(v) for k,v in groups.items()},
                    status=dict(Counter(r['status'] for r in rows)),codes=[r['codes'] for r in rows])
        if timing:
            jumps=[d for d in timing if d['kind']=='jump']
            other=[d for d in timing if d['kind']!='jump']
            result['detection']=dict(firstChanged=sum(d['onset'] in d['alerts'] for d in jumps),
                eventually=sum(any(t>=d['onset'] for t in d['alerts']) for d in jumps),
                premature=sum(any(t<d['onset'] for t in d['alerts']) for d in jumps),
                revisedAfter=sum(any(t>d['onset'] for t in d['revisions']) for d in jumps),
                followupAvailable=sum(d['onset']<5 for d in jumps),
                controlsAlerted=sum(bool(d['alerts']) for d in other),
                controlsRevised=sum(bool(d['revisions']) for d in other),
                actions=dict(Counter(r['action'] for r in rows)),series=timing)
        if arm=='TREND':
            advice=[(d,c) for r in rows for d,c in zip(r['advice'],r['codes'])]
            result['advice']={d:dict(count=sum(v==d for v,c in advice),
                failed=sum(v==d and c!='A' for v,c in advice)) for d in sorted(set(v for v,c in advice))}
            result['gradualSeries']=[j for j,(kind,_) in enumerate(panel.SERIES)
                if kind=='drift' and any(r['event']=='GRADUAL' for r in rows[6*j:6*j+6])]
            result['events']={k:dict(Counter(r['event'] for r in subset)) for k,subset in groups.items()}
        summary[arm]=result
    for key in ['SURVIVORS','LATE','TIMING']:
        if key not in summary:
            continue
        before=summary[key]['codes']
        after=summary['ADAPTIVE']['codes']
        pairs=list(zip(''.join(before),''.join(after)))
        summary[key]['adaptiveVsThisArm']=dict(gains=sum(a!='A' and b=='A' for a,b in pairs),
            losses=sum(a=='A' and b!='A' for a,b in pairs),
            changedSearches=sum(c[key]['used']!=c['ADAPTIVE']['used'] for c in cases))
    if 'TREND' in summary:
        for key in ['SURVIVORS','LATE','ADAPTIVE','MIX_FULL']:
            before=summary[key]['codes']
            after=summary['TREND']['codes']
            pairs=list(zip(''.join(before),''.join(after)))
            subset=[c for c in cases if c[key]['spent']==c['TREND']['spent']]
            summary[key]['trendVsThisArm']=dict(gains=sum(a!='A' and b=='A' for a,b in pairs),
                losses=sum(a=='A' and b!='A' for a,b in pairs),
                sameRealizedReadingCount=dict(profiles=len(subset),
                    control=sum(c[key]['codes'].count('A') for c in subset),
                    trend=sum(c['TREND']['codes'].count('A') for c in subset)))
    return summary


def audit(panel=panel,prefix='change'):
    digests={}
    cases=[]
    for part in range(4):
        path=DOCS/f'{prefix}-{part}.jsonl.xz'
        data=path.read_bytes()
        digests[path.name]=sha256(data).hexdigest()
        cases.extend(block(panel,part,*decode(data),revision=RevisionAudit))
    return dict(scope='Development only. All fixtures exposed. No causal identification or release.',
                tolerance=TOL,fitPerArm=8*len(cases),archives=digests,arms=summarize(cases,panel))


if __name__=='__main__':
    followup='--followup' in sys.argv
    if followup:
        OUT=DOCS/'trend-results.json'
    result=audit(change_followup,'trend') if followup else audit()
    if '--write' in sys.argv:
        OUT.write_text(json.dumps(result,indent=2)+'\n')
    require(json.loads(OUT.read_bytes())==result,'scorecard changed')
    for name,arm in result['arms'].items():
        print(name,arm['overall']['strict'],arm['sections']['after']['strict'],
              arm['overall']['checks'],arm['overall']['falseAgreement'])

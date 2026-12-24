"""New synthetic development documents. No previous test data or external I/O."""
from hashlib import sha256
from pathlib import Path
import json
import random
import sys

# Instruments are fictional. The two designs are alternatives, not evidence
# labels. Topic, name and outcome vary together across four related questions.
GROUPS = {
    'scope': [
        ('cork graders', 'intact seals', 'the tapered jaw', 'the flat jaw'),
        ('velvet looms', 'unbroken edges', 'the brass comb', 'the bone comb'),
        ('paper folders', 'square corners', 'the wide roller', 'the narrow roller')],
    'shared_provenance': [
        ('clay turntables', 'round bases', 'the foot drive', 'the belt drive'),
        ('copper winders', 'smooth loops', 'the split guide', 'the fixed guide'),
        ('enamel screens', 'clean prints', 'the coarse mesh', 'the fine mesh')],
    'opposing_evidence': [
        ('ribbon cutters', 'straight cuts', 'the bevel blade', 'the rotary blade'),
        ('reed presses', 'usable reeds', 'the stone plate', 'the wood plate'),
        ('tin stamps', 'legible marks', 'the leaf spring', 'the coil spring')],
    'causal_alternatives': [
        ('rope twisters', 'balanced strands', 'the open frame', 'the closed frame'),
        ('lens sorters', 'correct matches', 'the green lamp', 'the violet lamp'),
        ('wax moulds', 'complete figures', 'the vented lid', 'the plain lid')],
    'memory_revision': [
        ('letter punches', 'sharp outlines', 'the oval die', 'the round die'),
        ('tile trolleys', 'undamaged loads', 'the solid tyre', 'the hollow tyre'),
        ('cable spools', 'untangled coils', 'the low flange', 'the high flange')],
    'wrong_problem_execution': [
        ('quartz polishers', 'clear faces', 'the wool pad', 'the felt pad'),
        ('canvas trimmers', 'even borders', 'the spring stop', 'the screw stop'),
        ('glass coolers', 'uncracked panes', 'the upper rack', 'the lower rack')]
}
NAMES = 'Gannet Marlin Badger Juniper Saffron Robin Chervil Heron Starling Laurel Clover Mulberry Sparrow Pepper Heather Quince Bracken Osprey'.split()
QUESTIONS = {
    'scope': 'Does the advantage in {metric} apply to every shift using {topic}?',
    'shared_provenance': 'Do independent teams agree about {metric} for {topic}?',
    'opposing_evidence': 'Which design consistently delivers more {metric} across all {topic}?',
    'causal_alternatives': 'Was the change in {metric} on {topic} caused by design alone?',
    'memory_revision': 'What is the current count of {metric} in the comparison of {topic}?',
    'wrong_problem_execution': 'Which design yields more {metric} after prolonged use of {topic}?'
}
KIND = dict(scope='scope',shared_provenance='provenance',opposing_evidence='limitation',
            causal_alternatives='alternative',memory_revision='revision',wrong_problem_execution='limitation')


def passages(family, design, i, style):
    equipment,metric,a,b=design
    name=NAMES[i]
    topic=name+' '+equipment
    x,y=52+(i*7+style)%24,31+(i+style*3)%20
    station=['Harbour','Elm','Mill','Grove'][style]
    reference=f'{station} batch {100+i}'
    question=QUESTIONS[family].format(topic=topic,metric=metric)
    question=question[:-1]+[' at the inlet?', ' in the west hall?', ' in the autumn series?', ' during the evening run?'][style]
    facts=[
      f'At {reference}, {a} produced {x} {metric} against {y} for {b}.',
      f'The {name} comparison yielded {x} {metric} with {a} and {y} with {b}.',
      f'Inspectors counted {x} {metric} for {a}, compared with {y} for {b} in {reference}.',
      f'For {topic}, {a} led {b} by {x-y} {metric} in the evening run.']
    # The qualifying text may share only a heading or a local referent.
    limits={
      'scope':[f'Only {x} morning operators were represented in the tally.',
               'Recruitment was restricted to the first shift at the west hall.',
               'Every participant came from a single daytime crew.',
               'Night crews were excluded from this comparison.'],
      'shared_provenance':['Both teams transcribed the same tally sheet.',
               'The second bulletin reused the original inspection ledger.',
               'Each account traces back to one handwritten log.',
               'Both summaries were copied from a common register.'],
      'opposing_evidence':[f'The repeat at the outlet favoured {b} by {i+4} pieces.',
               f'In the east hall {b} led by {i+6} on the same scoring rule.',
               f'The replica trial reversed the ranking and gave {b} a margin of {i+2}.',
               f'In the morning run {b} finished {i+9} pieces ahead.'],
      'causal_alternatives':['The feed rate also changed when the new design was fitted.',
               'Operators switched lubricant at the same time as the design change.',
               'The mounting angle varied together with the choice of design.',
               'A replacement motor was installed simultaneously with the switch.'],
      'memory_revision':[f'A recount corrected the leading total to {x-4}.',
               f'The signed amendment replaces the first figure with {x+1}.',
               f'The final ledger supersedes the preliminary count with {x-3}.',
               f'Inspectors withdrew the original total after finding {style+i} duplicates.'],
      'wrong_problem_execution':['No follow-up measurements were taken after the initial run.',
               'The instruments were returned before any long-term checks could begin.',
               'All scoring ended at installation, leaving durability unmeasured.',
               'Only the first cycle was tested and later wear was never assessed.']
    }
    return question,topic,metric,facts[style],limits[family][style]


def block(k,seed):
    words=['packing desk','repair bay','lending desk','parts counter','north shed','return chute']
    return '\n\n'.join(f"Inventory slip {seed+k*31+j}. The {words[(j+seed)%6]} shipped {20+(j*19+seed)%93} containers. "
                        "The receiving clerk attached the receipt to a parcel before forwarding the invoice for monthly reconciliation."
                        for j in range(k))


def panel():
    result=[]
    all_groups=[(family,d) for family,items in GROUPS.items() for d in items]
    for i,(family,design) in enumerate(all_groups):
        for style in range(4):
            q,topic,metric,hit,qualification=passages(family,design,i,style)
            case=i*4+style
            rng=random.Random(10817+case)
            # Separate non-results compete for retrieval. They are not part of
            # the gold evidence and count as noise even if an excerpt also hits.
            distractor=f'The {topic} catalogue lists {metric} on page {i+16} for reference.'
            draft=f'A proposed survey would compare {metric} across {topic} with {94+i} operators.'
            title='## '+topic+' — '+metric
            extra=block(5,case)
            body=[title,hit]
            if style%2:body.append(extra)
            if family!='opposing_evidence' or style%2==0:body.append(qualification)
            core='\n\n'.join(body)
            if style>=2:
                # Related questions share one collected volume per three groups,
                # plus one individually generated long report per group.
                if style==2:
                    group=i//3*3
                    sections=[]
                    for j in range(group,group+3):
                        fam,other=all_groups[j]
                        _,topic2,metric2,x,y=passages(fam,other,j,style)
                        sections.extend([block(37,j+300),'## '+topic2+' — '+metric2,x,y])
                    text='\n\n'.join(sections)
                else:
                    competing='\n\n'.join(f'Proposed test {number} would compare {topic} for {metric} on the evening run.' for number in range(41))
                    text='\n\n'.join([distractor,competing,block(85,case),core,block(21,case+60)])
            else:
                text='\n\n'.join([distractor,draft,core,block(3,case)])
            documents=[text]
            if family=='opposing_evidence' and style%2:
                documents.append(title+'\n\n'+qualification)
            noise=(draft if style%2 else distractor)+'\n\n'+block(2,case+500)
            documents.append(noise)
            rng.shuffle(documents)
            sources=[]
            for k,content in enumerate(documents):
                key=sha256(content.encode()).hexdigest()[:14]
                sources.append(dict(id=key,url=f'https://folio{k}.example.org/{key}',title='Instrument log '+key,
                    publishDate='2026-01-12',content=content))
            required=[]
            for kind,value in [('support',hit),(KIND[family],qualification)]:
                origin=[s['id'] for s in sources if value in s['content']]
                assert len(origin)==1
                required.append(dict(kind=kind,sourceId=origin[0],text=value))
            result.append(dict(id=f'd{case:03}',family=family,cluster=i,style=style,question=q,sources=sources,
                               noise=[s['id'] for s in sources if s['content']==noise],
                               forbidden=[distractor,draft],required=required))
    return result


def prepare(root):
    root.mkdir(exist_ok=False,parents=True)
    cases=panel()
    assert len({r['question'] for r in cases})==len(cases)==72
    assert sum(any(len(s['content'])>18000 for s in r['sources']) for r in cases)==36
    for c in cases:
        assert 1<=len(c['sources'])<=3 and all(len(s['content'])<=500000 for s in c['sources'])
    stripped=[{k:c[k] for k in ('id','question','sources')} for c in cases]
    for name,data in [('blind',stripped),('labels',cases)]:
        (root/(name+'.json')).write_text(json.dumps(data,ensure_ascii=False,sort_keys=True)+'\n',encoding='utf-8')


if __name__=='__main__':
    prepare(Path(sys.argv[1]))

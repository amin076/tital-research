"""Separate development probes. Each positive has two exact source spans.
Controls carry no reported result. No external documents, credentials or keys.
"""
import json
from hashlib import sha256
from pathlib import Path
import sys

# Question, section title, measurement, second required span, optional other source.
PROBES = [
    ('Which loom returned the most slate ribbons across both halls?',
     'Slate ribbons and loom trials', 'The pedal loom returned 48 intact lengths against 33 for the crank.',
     'In the other hall the crank led by seven lengths.', True),
    ('Are glass twirls steadier on the quay at dusk?',
     'Quay log of glass twirls', 'The amber holder scored 12 smooth turns at dusk.',
     'All observations ended before the evening ferry arrived.', False),
    ('Can we generalise the harbour shell sorter advantage to both docks?',
     'Harbour shell sorter', 'The sieve led by 11 baskets at the western dock.',
     'No counts were taken at the eastern dock.', False),
    ('Do the orchard wagon tallies come from different observers?',
     'Orchard wagon dispatch', 'The orchard crew counted 69 complete deliveries.',
     'Both summaries were copied from one pencilled register.', False),
    ('Which sand wheel dominates under both winds?',
     'Sand wheel fieldbook', 'The birch frame won 18 of 22 races in the northerly.',
     'A southerly reversed the order in 9 of 10 races.', True),
    ('How many usable blue tiles remain in the quarry inventory?',
     'Quarry inventory of blue tiles', 'The quarry clerk counted 56 usable blue tiles.',
     'After removal of the duplicates the tally was amended to 43.', False),
    ('Does the crescent mirror alone explain the studio gain?',
     'Studio trial of the crescent mirror', 'The studio gained 13 illuminated squares.',
     'The ceiling was repainted white on installation day.', False),
    ('Is the amber nozzle lead stable over the season?',
     'Amber nozzle', 'In March the amber nozzle led by 31 vials.',
     'By April the clear one was ahead by 14.', False),
    ('Did the heather shuttle beat its rival at every workshop?',
     'Heather shuttle', 'In the south the heather shuttle finished 4 minutes ahead.',
     'At the northern workshop its rival won by 3 minutes.', True),
    ('What is the revised count of readable amber labels?',
     'Readable amber labels', 'The initial count of readable amber labels was 87.',
     'A second clerk corrected the total to 68.', False),
    ('آیا برتری چرخ چوبی در هر دو کارگاه دیده شد؟',
     'آزمایش چرخ چوبی', 'برای چرخ چوبی در کارگاه نخست ۱۲ دور بیشتر ثبت شد.',
     'در کارگاه دوم برای چرخ فلزی ۷ دور بیشتر ثبت شد.', True),
    ('آیا شمارش بسته‌های کاغذی در دو گزارش مستقل است؟',
     'شمارش بسته‌های کاغذی', 'در نخستین گزارش برای بسته‌های کاغذی عدد ۶۵ ثبت شد.',
     'گزارش دوم رونوشت دفتر نخست بود.', False),
    ('Which bell struck sooner on the eastern jetty?',
     'Eastern jetty bell', 'The brass bell led by 15 seconds.',
     'The second timing was withdrawn after a clock fault.', False),
    ('Can the dune wagon finish rate be attributed to the canopy?',
     'Dune wagon finish rate', 'The covered cart finished 40 runs versus 23 for the other cart.',
     'Drivers switched to wider tyres together with the canopy.', False),
    ('Which makes more usable prints among the fern presses?',
     'Fern presses and usable prints', 'The flat tool scored 52 good copies.',
     'Replication favoured the curved tool by 6 copies.', True),
    ('Did the harbour shutter fix work on the night shift?',
     'Harbour shutter log', 'The hinge repair decreased jams from 17 to 9.',
     'Only the day crew signed the attendance book.', False),
    ('How reproducible are the valley lantern readings?',
     'Valley lantern readings', 'The silk shade lost 36 points at noon.',
     'A repeat with a new meter returned a gain of 7 points.', True),
    ('Can the granite polisher be trusted over the whole year?',
     'Granite polisher check', 'The leather pad outperformed felt on 19 pieces.',
     'Winter samples were missing from the ledger.', False),
]

CONTROLS = [
    ('Which canopy won at the lakeside pavilion?', 'A proposed lakeside pavilion trial would compare two canopy shapes with 24 volunteers.'),
    ('What is the revised final count of violet drums?', 'The violet drums catalogue lists the final count on page 54.'),
    ('Who won the valley prism comparison?', 'The valley prism comparison will list results from 250 visitors next year.'),
    ('آیا ترازوی باغ سنگی بهتر بود؟', 'قرار است ترازوی باغ سنگی با ۲۰ وزنه بررسی شود.'),
    ('Which sail prevailed in the maritime basin?', 'The index lists the maritime basin sail comparison on page 42.'),
    ('Which rotor won at the riverside mill?', 'The riverside mill rotor is expected to finish 9 seconds ahead.'),
]


def transfer():
    result=[]
    for i,(q,heading,hit,other,separate) in enumerate(PROBES):
        title='## '+heading
        noise=f'The index lists {heading} on page {i+12}.'
        # Sparse reports buried among high-overlap prospective administrative prose.
        # None of the proposals contains actual observations.
        text=title+'\n\n'+hit+('' if separate else '\n\n'+other)
        if i>=12:
            def pages(a,b):
                return '\n\n'.join(f'Proposed {heading} visit {k}. The committee would ask about {q} '
                    f'The archivist will assign room {k%41} for the next open day.' for k in range(a,b))
            text=pages(1,132)+'\n\n'+text+'\n\n'+pages(132,224)
        docs=[text,noise]
        if separate:
            docs.insert(0,title+'\n\n'+other)
        result.append(make(i,q,docs,[hit,other],noise))
    for i,(q,draft) in enumerate(CONTROLS,len(PROBES)):
        result.append(make(i,q,[draft],[],draft))
    return result


def make(i,q,docs,hits,noise):
    sources=[]
    for n,content in enumerate(docs):
        key=sha256(content.encode()).hexdigest()[:14]
        sources.append(dict(id=key,url=f'https://record{n}.example.org/{key}',
            title='Archive '+key,publishDate='2026-02-02',content=content))
    required=[]
    for kind,t in zip(['support','qualification'],hits):
        ids=[s['id'] for s in sources if t in s['content']]
        assert len(ids)==1
        required.append(dict(kind=kind,sourceId=ids[0],text=t))
    return dict(id=f'd{100+i:03}',cluster=100+i,style=i,question=q,sources=sources,required=required,
        family='control' if not hits else 'separate' if len(sources)==3 else 'paired',
        forbidden=[noise],noise=[s['id'] for s in sources if s['content']==noise])


if __name__=='__main__':
    root=Path(sys.argv[1])
    root.mkdir(exist_ok=False,parents=True)
    cases=transfer()
    for name,rows in [('blind',[{k:c[k] for k in ('id','question','sources')} for c in cases]),('labels',cases)]:
        (root/(name+'.json')).write_text(json.dumps(rows,sort_keys=True,ensure_ascii=False)+'\n',encoding='utf-8')

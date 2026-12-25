"""Targeted stage diagnostics, separate from the primary and transfer panels."""
from pathlib import Path
import sys
import json
from evidence_transfer import make


def boundaries():
    cases=[]
    for i,topic in enumerate(['willow shuttle','brass capstan','maple slider','copper flywheel']):
        q=f'Is the {topic} reliable?'
        a=f'The {topic} scored {12+i*5}.'
        b=f'The audit team revised the original count to {10+i*4}.'
        text='\n\n'.join([a,b,'Receipt books are available from a separate office during working hours.'])
        row=make(100+i,q,[text],[a,b],'')
        row.update(family='empty_response',forbidden=[])
        cases.append(row)

    def filler(n):
        return '\n\n'.join(f'Clerk {j} kept a handwritten note about the colour of the filing cabinet and its brass handle.' for j in range(n))

    for i,topic in enumerate(['glacier whistle','ridge chime','gorge horn','harbour siren',
                              'prairie bell','garden gong','picnic drum','valley flute']):
        q=f'Can the {topic} be heard from distant hills?'
        intro='\n\n'.join(f'A proposed survey of the {topic} would measure distances from {j+21} huts in distant hills. '
                          f'The {topic} catalogue lists all distant hills on page {j}.' for j in range(210))
        a=f'The small device reached {51-i} huts versus {38+i} for the large one.'
        b='The upper meadow was unrepresented in the sample.'
        text='\n\n'.join(filter(None,[intro,filler(135),'## '+topic.capitalize(),filler([0,6,16,32][i%4]),a,
                                       filler(12 if i>=4 else 0),b,filler(3)]))
        row=make(104+i,q,[text],[a,b],'')
        row.update(family='buried_section',forbidden=['A proposed survey','catalogue lists'])
        cases.append(row)
    return cases


if __name__=='__main__':
    root=Path(sys.argv[1])
    root.mkdir(exist_ok=False,parents=True)
    cases=boundaries()
    for name,rows in [('blind',[{k:c[k] for k in ('id','question','sources')} for c in cases]),('labels',cases)]:
        (root/(name+'.json')).write_text(json.dumps(rows,sort_keys=True,ensure_ascii=False)+'\n',encoding='utf-8')

"""Walk-forward evaluation. Only observations through t may predict t+h."""
import csv, datetime, hashlib, json, math, statistics as st, sys
if sys.argv[1:]==['--install']:
    import pathlib, urllib.request
    base=pathlib.Path('/opt/flan')
    base.mkdir(exist_ok=True)
    # Pinned Apache-2.0 FLAN-T5 small ONNX conversion. Never load remote code.
    for path,digest in {
        'tokenizer.json':'d7af4599a1914d04aaf44839418757f40ccca4c78033edeba369484978378335',
        'onnx/encoder_model_quantized.onnx':'968ce399b8dcdfd4c36833db51e9f78f327f7272ee9e2777fc2b3c8693208e90',
        'onnx/decoder_model_quantized.onnx':'7f090cbd1281a9c896a070b424ceb18df45da6e78d16895a14c72387708db216'
    }.items():
        url='https://huggingface.co/Xenova/flan-t5-small/resolve/311454e83bc784267fd7eef5940ee854144abbec/'+path
        with urllib.request.urlopen(url,timeout=120) as res:
            data=res.read(70000000)
        if hashlib.sha256(data).hexdigest()!=digest:
            raise ValueError('Model file digest mismatch')
        (base/path.split('/')[-1]).write_bytes(data)
    sys.exit()
if sys.argv[1:]==['--generate']:
    sys.path.insert(0,'/opt/inference')
    import json,sys,os
    import onnxruntime as ort
    import numpy as np
    from tokenizers import Tokenizer
    base='/opt/flan/'
    tok=Tokenizer.from_file(base+'tokenizer.json')
    opt=ort.SessionOptions()
    opt.intra_op_num_threads=1
    opt.inter_op_num_threads=1
    opt.enable_cpu_mem_arena=False
    opt.graph_optimization_level=ort.GraphOptimizationLevel.ORT_ENABLE_BASIC
    def load(name):
        return ort.InferenceSession(base+name+'_model_quantized.onnx',sess_options=opt,providers=['CPUExecutionProvider'])
    enc,dec=load('encoder'),load('decoder')
    def generate(prompt):
        x=np.array([tok.encode(prompt).ids[:360]],dtype=np.int64)
        mask=np.ones_like(x)
        hidden=enc.run(None,{'input_ids':x,'attention_mask':mask})[0]
        out=[0]
        for _ in range(42):
            logits=dec.run(['logits'],{'encoder_attention_mask':mask,'input_ids':np.array([out],dtype=np.int64),'encoder_hidden_states':hidden})[0]
            word=int(logits[0,-1].argmax())
            if word==1:break
            out.append(word)
            if len(out)>7 and out[-3:]==out[-6:-3]:break
        return tok.decode(out,skip_special_tokens=True).strip()
    print(json.dumps([generate(s) for s in json.load(sys.stdin)]))
    sys.exit()
lines=list(csv.reader(sys.stdin))
if lines and lines[0]==['condition','auc','f1']:
    cases={}
    import re
    for name,a,f in lines[1:]:
        if not re.fullmatch(r'[a-zA-Z0-9_.-]{1,50}',name) or name in cases or not (0<=float(a)<=1 and 0<=float(f)<=1):
            raise ValueError('Invalid benchmark')
        cases[name]=(float(a),float(f))
    ref=cases.pop('baseline')
    if not 2<=len(cases)<=50: raise ValueError('Need a baseline and two cases')
    results=sorted([dict(name=k,auc=a,f1=f,aucLoss=ref[0]-a,f1Loss=ref[1]-f) for k,(a,f) in cases.items()],key=lambda v:-v['aucLoss'])
    print(json.dumps(dict(kind='benchmark',n=len(cases)+1,baseline=ref,results=results,
        digest=hashlib.sha256(json.dumps(lines).encode()).hexdigest())))
    sys.exit()
rows = []
for line in lines:
    if not line or (not rows and [v.strip().lower() for v in line] == ['date','close']):
        continue
    date, value = line
    day = datetime.date.fromisoformat(date.strip())
    price = float(value)
    if not (1e-9 <= price <= 1e12 and day <= datetime.datetime.now(datetime.timezone.utc).date()
            and (not rows or day.isoformat() > rows[-1][0])):
        raise ValueError('Expected ascending unique dates and positive prices')
    rows.append([day.isoformat(), price])
if not 26 <= len(rows) <= 500:
    raise ValueError('Expected 26–500 sessions')
p = [v for d,v in rows]
returns = [math.log(b/a) for a,b in zip(p,p[1:])]
results = []
for h in (1,5,10,20):
    errors, baseline, hits, reversal = [], [], [], []
    for t in range(20,len(p)-h):
        sample = returns[t-20:t]
        errors.append(abs(p[t]*math.exp(st.mean(sample)*h)-p[t+h]))
        reversal.append(abs(p[t]*math.exp(-st.mean(sample)*h)-p[t+h]))
        baseline.append(abs(p[t]-p[t+h]))
        hits.append(abs(math.log(p[t+h]/p[t])) <= st.stdev(sample)*math.sqrt(h))
    if len(errors)>=5:
        results.append(dict(horizon=h,n=len(errors),drift=st.mean(errors),
                            flat=st.mean(baseline),reversal=st.mean(reversal),inside=sum(hits),nonOverlap=len(errors[::h]),flatBlocked=st.mean(baseline[::h]),driftBlocked=st.mean(errors[::h]),reversalBlocked=st.mean(reversal[::h])))
print(json.dumps(dict(lastPrice=p[-1],kind="prices",first=rows[0][0],last=rows[-1][0],n=len(rows),
    digest=hashlib.sha256(json.dumps(rows).encode()).hexdigest(),
    change=p[-1]/p[-21]-1,volatility=st.stdev(returns[-20:]),results=results),allow_nan=False))

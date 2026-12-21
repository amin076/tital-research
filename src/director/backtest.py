"""Walk-forward evaluation. Only observations through t may predict t+h."""
import csv, datetime, hashlib, json, math, statistics as st, sys
rows = []
for line in csv.reader(sys.stdin):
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
    errors, baseline, hits = [], [], []
    for t in range(20,len(p)-h):
        sample = returns[t-20:t]
        errors.append(abs(p[t]*math.exp(st.mean(sample)*h)-p[t+h]))
        baseline.append(abs(p[t]-p[t+h]))
        hits.append(abs(math.log(p[t+h]/p[t])) <= st.stdev(sample)*math.sqrt(h))
    if len(errors)>=5:
        results.append(dict(horizon=h,n=len(errors),drift=st.mean(errors),
                            flat=st.mean(baseline),inside=sum(hits)))
print(json.dumps(dict(first=rows[0][0],last=rows[-1][0],n=len(rows),
    digest=hashlib.sha256(json.dumps(rows).encode()).hexdigest(),
    change=p[-1]/p[-21]-1,volatility=st.stdev(returns[-20:]),results=results),allow_nan=False))

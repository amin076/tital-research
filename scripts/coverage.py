"""Read public indexes and selected issuer reports. No credentials required."""
import re, json, subprocess, html, hashlib, datetime as dt, concurrent.futures, pathlib
from urllib.request import Request, urlopen
from urllib.error import HTTPError

reports = {
'BHP':['https://www.bhp.com/-/media/documents/investors/annual-reports/2025/250819_bhpannualreport2025.pdf','https://www.bhp.com/-/media/documents/media/reports-and-presentations/2026/260716_bhpoperationalreviewfortheyearended30june2026.pdf'],
'RIO':['https://www.riotinto.com/-/media/content/documents/invest/reports/annual-reports/2025-annual-report.pdf','https://www.riotinto.com/-/media/content/documents/invest/financial-news-and-performance/production/2025/2025-third-qor.pdf'],
'WDS':['https://www.woodside.com/docs/default-source/investor-documents/major-reports-%28static-pdfs%29/2025-annual-report/annual-report-2025.pdf','https://www.woodside.com/docs/default-source/investor-documents/quarterly-and-half-yearly-pdfs-and-data-tables/2026/030-first-quarter-2026-report.pdf']}
def rows(s):
    return re.findall(r'<tr\b[^>]*>(.*?)</tr>',s,re.I|re.S)
def parse(t,k,b):
    if k in ('annual','operations'):
        if not b.startswith(b'%PDF'): raise ValueError()
        s=subprocess.run(['pdftotext','-layout','-','-'],input=b,capture_output=True,timeout=40,check=True).stdout.decode()
        if not re.search({'WDS':'woodside','RIO':'rio tinto','BHP':'bhp'}[t],s[:20000],re.I):raise ValueError()
        out={'pages':s.count('\f'),'heading':' '.join(s.split())[:100]}
        for i,page in enumerate(s.split('\f'),1):
            if k=='annual' and t=='WDS' and '2025' in s[:5000]:
                m=re.search(r'Revenue from ordinary activities\s+.*?to US\$([\d,]+) million',page)
                if m:
                    out.update(revenue=int(m[1].replace(',','')),end='2025-12-31',page=i)
                    break
            if k=='annual' and t=='RIO' and 'Annual Report 2025' in s[:500]:
                m=re.search(r'Consolidated sales revenue \(US\$ millions\)\s+([\d,]+)',page)
                if m:
                    out.update(revenue=int(m[1].replace(',','')),end='2025-12-31',page=i)
                    break
            if k=='annual': continue
            pat=r'^\s*(?:consolidated |sales |total )?revenue\s+.*?\d,\d{3}' if k=='annual' else r'^\s*(?:production volumes|copper production|iron ore production|pilbara iron ore|copper\b).*?\d'
            m=re.search(pat,page,re.M|re.I)
            if m and 'line' not in out:out.update(line=' '.join(page[m.start():].strip().splitlines()[0].split())[:130],page=i)
        return out
    s=b.decode('utf8','replace')
    data=[]
    if k=='asx':
        if 'Announcements released as '+t not in s:raise ValueError()
        for row in rows(s):
            d=re.search(r'\d\d/\d\d/\d{4}',row)
            m=re.search(r'idsId=(\d+)">\s*([^<]+)',row)
            if d and m:data.append([dt.datetime.strptime(d[0],'%d/%m/%Y').date().isoformat(),m[1],html.unescape(m[2]).strip()[:150]])
    else:
        if 'Currency is AUD' not in s or t not in s:raise ValueError()
        for row in rows(s):
            cells=[re.sub('<[^>]+>','',x).strip() for x in re.findall(r'<td\b[^>]*>(.*?)</td>',row,re.S)]
            if len(cells)!=8:continue
            try:
                d=dt.datetime.strptime(cells[0],'%b %d, %Y').date().isoformat()
                price=float(cells[4].replace(',',''))
                volume=int(cells[7].replace(',',''))
                if 0<price<1e6 and volume>=0:data.append([d,price,volume])
            except ValueError:continue
    if not data:raise ValueError()
    return {'items':sorted(data,reverse=True)[:30]}
def collect(t):
    result={}
    for k,url in dict(asx=f'https://www.asx.com.au/asx/v2/statistics/announcements.do?by=asxCode&asxCode={t}&timeframe=D&period=M6',prices=f'https://stockanalysis.com/quote/asx/{t}/history/',annual=reports[t][0],operations=reports[t][1]).items():
        row=result[k]={'url':url,'at':dt.datetime.now(dt.timezone.utc).isoformat()}
        try:
            with urlopen(Request(url,headers={'User-Agent':'Tital Research amin076@users.noreply.github.com'}),timeout=38) as r:
                b=r.read(64000001)
            if len(b)>64000000:raise ValueError()
            row.update(parse(t,k,b),status='OK',sha=hashlib.sha256(b).hexdigest())
        except HTTPError as e:row['status']='HTTP '+str(e.code)
        except Exception as e:row['status']=type(e).__name__
        print(t,k,row['status'],flush=True)
    return result
if __name__=='__main__':
    with concurrent.futures.ThreadPoolExecutor(3) as pool:
        data=dict(zip(reports,pool.map(collect,reports)))
    if not any(x['status']=='OK' for v in data.values() for x in v.values()):raise SystemExit(1)
    pathlib.Path('coverage.json').write_text(json.dumps(data,allow_nan=False,separators=(',',':')))

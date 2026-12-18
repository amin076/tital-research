"""Read only selected members of the official SEC nightly archives."""
import io, json, re, sys, time, zipfile
from urllib.request import Request, urlopen
from pathlib import Path
from email.utils import parsedate_to_datetime

ids = ['0000811809','0000863064','0000844551']
class Archive(io.RawIOBase):
    def __init__(self, path):
        self.url = 'https://www.sec.gov/Archives/edgar/daily-index/'+path+'.zip'
        self.pos = 0
        self.offset = 0
        self.buf = b''
        self.size = None
        self.modified = None
        self.count = 0
        self.load(-65536)
    def load(self, start, length=65536):
        self.count += 1
        if self.count > 18 or length > 90000000:
            raise ValueError('Unexpected ZIP directory size')
        time.sleep(0.4)
        span = str(start) if start<0 else f'{start}-{min(start+length,self.size)-1}'
        headers={'Range':'bytes='+span,'User-Agent':'Tital Research amin076@users.noreply.github.com','Accept-Encoding':'identity'}
        with urlopen(Request(self.url,headers=headers),timeout=55) as r:
            if r.status!=206:raise ValueError('Partial download unavailable')
            m=re.fullmatch(r'bytes (\d+)-(\d+)/(\d+)',r.headers['Content-Range'])
            off,end,size=map(int,m.groups())
            modified=r.headers.get('Last-Modified')
            if self.size and (size!=self.size or modified!=self.modified):raise ValueError('Archive changed')
            if off!=(start if start>=0 else size+start) or end+1!=min(size,off+length):raise ValueError('Unexpected range')
            self.buf=r.read(length+1)
            if len(self.buf)!=end-off+1:raise ValueError('Incomplete range')
            self.offset,self.size,self.modified=off,size,modified
    def seekable(self):return True
    def tell(self):return self.pos
    def seek(self,n,whence=0):
        self.pos=[0,self.pos,self.size][whence]+n
        if self.pos<0:raise ValueError('negative seek')
        return self.pos
    def read(self,n=-1):
        n=min(self.size-self.pos,n if n>=0 else self.size)
        if n<=0:return b''
        if not (self.offset<=self.pos and self.pos+n<=self.offset+len(self.buf)):
            self.load(self.pos,max(65536,n))
        i=self.pos-self.offset
        self.pos+=n
        return self.buf[i:i+n]

def download(folder,path):
    archive=Archive(path)
    with zipfile.ZipFile(archive) as z:
        for cik in ids:
            member=z.getinfo('CIK'+cik+'.json')
            if member.file_size>6000000 or member.compress_size>6000000:raise ValueError('Oversized member')
            archive.load(member.header_offset,member.compress_size+4096)
            data=z.read(member)
            if int(json.loads(data)['cik'])!=int(cik):raise ValueError('Wrong CIK')
            Path(folder+'-'+cik+'.json').write_bytes(data)
    if archive.modified:
        Path(folder+'-date.txt').write_text(parsedate_to_datetime(archive.modified).isoformat())
    print(path,archive.count,archive.modified)

if __name__=='__main__':
    download('facts','xbrl/companyfacts')
    try:download('sub','bulkdata/submissions')
    except Exception as err:print('Filing notices unavailable',str(err),file=sys.stderr)

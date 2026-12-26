# 獨立核對 .app 簽署：逐頁雜湊、Info.plist、資源清單、巢狀程式 cdhash
import sys,os,struct,hashlib,plistlib,re,base64
APP=sys.argv[1]; bad=[]; info={}
def macho(p):
    with open(p,'rb') as f: return f.read(4) in (b'\xcf\xfa\xed\xfe',b'\xca\xfe\xba\xbe')
def code(p):
    b=open(p,'rb').read(); assert b[:4]==b'\xcf\xfa\xed\xfe',p; nc=struct.unpack('<I',b[16:20])[0]; o=32; r=None; seg=None
    for _ in range(nc):
        c,s=struct.unpack('<II',b[o:o+8])
        if c==0x1d: r=struct.unpack('<II',b[o+8:o+16])
        if c==0x19 and b[o+8:o+24].rstrip(b'\0')==b'__LINKEDIT': seg=struct.unpack('<QQQQ',b[o+24:o+56])
        o+=s
    if not r: return None
    off,n=r; sb=b[off:off+n]; m,l,cnt=struct.unpack('>III',sb[:12]); assert m==0xfade0cc0; R={}
    if seg[2]+seg[3]!=len(b): bad.append(f'{p} LINKEDIT 尾 {seg[2]+seg[3]} != 檔案 {len(b)}')
    if off+n!=len(b): bad.append(f'{p} 簽署唔喺檔尾')
    for i in range(cnt):
        t,of=struct.unpack('>II',sb[12+i*8:20+i*8]); mm,ll=struct.unpack('>II',sb[of:of+8]); R[t]=(mm,sb[of:of+ll])
    cd=R[0][1]; v,flags,ho,io,ns,nc2,cl=struct.unpack('>7I',cd[8:36]); hs,ht,pf,ps=cd[36],cd[37],cd[38],cd[39]; H={1:hashlib.sha1,2:hashlib.sha256}[ht]; pg=1<<ps; idd=cd[io:cd.index(b'\0',io)].decode()
    if cl!=off: bad.append(f'{p} codeLimit {cl} != {off}')
    for i in range(nc2):
        if H(b[i*pg:min((i+1)*pg,cl)]).digest()[:hs]!=cd[ho+i*hs:ho+(i+1)*hs]: bad.append(f'{p} 第 {i} 頁雜湊錯'); break
    if nc2!=(cl+pg-1)//pg: bad.append(p+' 頁數')
    sp={k:cd[ho-k*hs:ho-(k-1)*hs] for k in range(1,ns+1)}
    if 2 in R and sp.get(2) and H(R[2][1]).digest()!=sp[2]: bad.append(p+' requirements 雜湊')
    ex=struct.unpack('>QQQ',cd[64:88]) if v>=0x20400 else None
    return dict(ident=idd,flags=hex(flags),ver=hex(v),sp=sp,cdhash=H(cd).digest()[:20],slots=[hex(t) for t in R],page=pg,H=H,exec=ex,alt=[H for H in R if H>=0x1000])
def sha(p): return hashlib.sha256(open(p,'rb').read()).digest()
def bundle(d):
    # d＝有 Info.plist 嘅目錄（.app/Contents 或 .framework/Versions/A）
    ap=d.endswith('Contents'); pl=os.path.join(d,'Info.plist') if ap else os.path.join(d,'Resources/Info.plist'); I=plistlib.load(open(pl,'rb')); ex=os.path.join(d,'MacOS',I['CFBundleExecutable']) if ap else os.path.join(d,I['CFBundleExecutable']); c=code(ex); cr=os.path.join(d,'_CodeSignature/CodeResources')
    if not c or not os.path.exists(cr): bad.append(d+' 冇封存'); return c
    z=b'\0'*32
    if c['sp'].get(1,z)!=sha(pl): bad.append(d+' Info.plist 雜湊')
    if c['sp'].get(3,z)!=sha(cr): bad.append(d+' CodeResources 雜湊')
    Q=plistlib.load(open(cr,'rb')); F=Q['files2']; rules=Q['rules2']; seen=set(); nest=0
    for k,v in F.items():
        p=os.path.join(d,k); v=v if isinstance(v,dict) else {'hash':v}
        if not os.path.lexists(p):
            if not v.get('optional'): bad.append(d+' 欠 '+k)
            continue
        seen.add(k)
        if 'symlink' in v:
            if os.readlink(p)!=v['symlink']: bad.append(d+' 捷徑 '+k)
        elif 'cdhash' in v:
            nest+=1; sub=None
            if os.path.isdir(p): sub=bundle(os.path.join(p,'Contents') if p.endswith('.app') else os.path.realpath(os.path.join(p,'Versions/Current')))
            else: sub=code(p)
            if not sub or sub['cdhash']!=v['cdhash']: bad.append(d+' 巢狀 cdhash '+k)
        elif 'hash2' in v:
            if sha(p)!=v['hash2']: bad.append(d+' 雜湊 '+k)
        else: bad.append(d+' 冇 hash2 '+k)
    # 有冇檔案漏咗封存
    for r,ds,fs in os.walk(d):
        for n in fs+[x for x in ds if os.path.islink(os.path.join(r,x))]:
            k=os.path.relpath(os.path.join(r,n),d)
            if k in seen or k.startswith('_CodeSignature') or os.path.join(d,k)==ex or any(k.startswith(s+'/') for s in seen): continue
            hit=[(x,(w if isinstance(w,dict) else {})) for x,w in rules.items() if re.search(x,k)]; w=max(hit,key=lambda q:q[1].get('weight',1)) if hit else None
            if not (w and w[1].get('omit')): bad.append(d+' 冇封存嘅檔案 '+k)
    info[os.path.relpath(d,APP)]=(c['ident'],c['flags'],c['ver'],'資源',len(F),'巢狀',nest,c['slots'],c['page'],'exec',c['exec']); return c
bundle(os.path.join(APP,'Contents'))
for k,v in info.items(): print(k,v)
n=0
for r,ds,fs in os.walk(APP):
    for f in fs:
        p=os.path.join(r,f)
        if not os.path.islink(p) and os.path.getsize(p)>4 and macho(p):
            n+=1; c=code(p); print(' ',os.path.relpath(p,APP)[-70:],c and (c['ident'],c['flags'],oct(os.stat(p).st_mode&0o777)))
print('Mach-O',n,'問題',len(bad)); [print('✗',b) for b in bad[:30]]

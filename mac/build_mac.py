#!/usr/bin/env python3
"""ElectronMacKit — 將網頁砌做 Mac 獨立程式（.app）。喺 Mac 或 Linux 都行到。
用法：python3 build_mac.py app.json --out <資料夾> [--arch arm64|x64] [--zip] [--cache <資料夾>]
app.json 嘅欄位睇 README.md。要有 Python 3.9+ 同 Pillow。"""
import argparse, hashlib, io, json, os, platform, plistlib, shutil, stat, struct, subprocess, sys, tarfile, urllib.request, zipfile
HERE = os.path.dirname(os.path.abspath(__file__))
RCS = '0.29.0'  # rcodesign：喺 Linux 做「ad-hoc」簽署（Apple 晶片嘅 Mac 唔俾行冇簽署嘅程式）。下面嘅雜湊同官方 SHA256SUMS 對過
RCS_SHA = {'x86_64': 'dbe85cedd8ee4217b64e9a0e4c2aef92ab8bcaaa41f20bde99781ff02e600002', 'aarch64': '4af92c87ddf52f5f2d1258a3b4e56c7dcb8f1b2468df744976c5f139e031961f'}

def sha(p):
    h = hashlib.sha256()
    with open(p, 'rb') as f:
        for b in iter(lambda: f.read(1 << 20), b''): h.update(b)
    return h.hexdigest()

def fetch(url, dst, want=None):
    if os.path.exists(dst) and (not want or sha(dst) == want): return dst
    print('下載', url); tmp = dst + '.part'
    with urllib.request.urlopen(url, timeout=120) as r, open(tmp, 'wb') as f: shutil.copyfileobj(r, f, 1 << 20)
    if want and sha(tmp) != want: raise SystemExit('下載嘅檔案雜湊唔啱：' + url)
    os.replace(tmp, dst); return dst

def electron(ver, arch, cache):
    base = f'https://github.com/electron/electron/releases/download/v{ver}/'; name = f'electron-v{ver}-darwin-{arch}.zip'
    sums = fetch(base + 'SHASUMS256.txt', os.path.join(cache, f'SHASUMS256-{ver}.txt'))
    want = next(l.split()[0] for l in open(sums) if l.split()[1].lstrip('*') == name)
    return fetch(base + name, os.path.join(cache, name), want)

def unzip(z, dst, only):
    """解壓，保留捷徑（symlink）同可執行權限；Python 內置嘅 extractall 兩樣都會甩"""
    with zipfile.ZipFile(z) as f:
        for i in f.infolist():
            if not i.filename.startswith(only): continue
            p = os.path.join(dst, i.filename); mode = i.external_attr >> 16
            if i.is_dir(): os.makedirs(p, exist_ok=True); continue
            os.makedirs(os.path.dirname(p), exist_ok=True)
            if stat.S_ISLNK(mode): os.symlink(f.read(i).decode(), p); continue
            with f.open(i) as a, open(p, 'wb') as b: shutil.copyfileobj(a, b, 1 << 20)
            os.chmod(p, (mode & 0o777) or 0o644)

def icns(png, dst):
    """1024 PNG → .icns（唔使 iconutil）"""
    from PIL import Image
    im = Image.open(png).convert('RGBA'); out = b''
    for k, n in (('icp4', 16), ('icp5', 32), ('ic07', 128), ('ic08', 256), ('ic09', 512), ('ic10', 1024), ('ic11', 32), ('ic12', 64), ('ic13', 256), ('ic14', 512)):
        b = io.BytesIO(); (im if im.width == n else im.resize((n, n), Image.LANCZOS)).save(b, 'PNG'); d = b.getvalue(); out += k.encode() + struct.pack('>I', len(d) + 8) + d
    open(dst, 'wb').write(b'icns' + struct.pack('>I', len(out) + 8) + out)

def sign(app, cache):
    if sys.platform == 'darwin': subprocess.run(['codesign', '--force', '--deep', '--sign', '-', app], check=True); return
    a = {'AMD64': 'x86_64', 'arm64': 'aarch64'}.get(platform.machine(), platform.machine()); exe = os.path.join(cache, f'rcodesign-{RCS}-{a}')
    if not os.path.exists(exe):
        n = f'apple-codesign-{RCS}-{a}-unknown-linux-musl'; t = fetch(f'https://github.com/indygreg/apple-platform-rs/releases/download/apple-codesign%2F{RCS}/{n}.tar.gz', os.path.join(cache, n + '.tar.gz'), RCS_SHA[a])
        with tarfile.open(t) as f, open(exe, 'wb') as o: shutil.copyfileobj(f.extractfile(f'{n}/rcodesign'), o)
        os.chmod(exe, 0o755)
    r = subprocess.run([exe, 'sign', app], capture_output=True, text=True)
    if r.returncode: print(r.stdout[-3000:], r.stderr[-3000:]); raise SystemExit('簽署失敗')

def build(cfgp, out, arch, cache, mkzip):
    base = os.path.dirname(os.path.abspath(cfgp)); C = json.load(open(cfgp, encoding='utf-8')); P = lambda p: p if os.path.isabs(p) else os.path.join(base, p)
    os.makedirs(cache, exist_ok=True); os.makedirs(out, exist_ok=True); z = electron(C.get('electron', '45.8.2'), arch, cache)
    tmp = os.path.join(out, '.build'); shutil.rmtree(tmp, ignore_errors=True); unzip(z, tmp, 'Electron.app/')
    app = os.path.join(tmp, C['title'] + '.app'); os.rename(os.path.join(tmp, 'Electron.app'), app); K = os.path.join(app, 'Contents'); R = os.path.join(K, 'Resources')
    # 只留要用嘅語言，細返幾十 MB
    keep = {l + '.lproj' for l in C.get('langs', ['en', 'zh_TW', 'zh_CN'])}
    for d in (R, os.path.join(K, 'Frameworks/Electron Framework.framework/Versions/A/Resources')):
        for n in os.listdir(d):
            if n.endswith('.lproj') and n not in keep: shutil.rmtree(os.path.join(d, n))
    for n in ('default_app.asar', 'electron.icns'): os.remove(os.path.join(R, n))
    os.rename(os.path.join(K, 'MacOS/Electron'), os.path.join(K, 'MacOS', C['exe'])); icns(P(C['icon']), os.path.join(R, 'icon.icns'))
    # Electron Helper 個名唔好改：主程式會搵「Electron Helper」，搵唔到先用 CFBundleName 砌
    pl = os.path.join(K, 'Info.plist'); I = plistlib.load(open(pl, 'rb'))
    for k in [k for k in I if k.endswith('UsageDescription')] + ['ElectronAsarIntegrity', 'NSAppTransportSecurity']: I.pop(k, None)
    I.update(CFBundleName=C['title'], CFBundleDisplayName=C['title'], CFBundleExecutable=C['exe'], CFBundleIdentifier=C['id'], CFBundleIconFile='icon.icns', CFBundleShortVersionString=C['version'], CFBundleVersion=str(C.get('build', C['version'])), LSApplicationCategoryType=C.get('category', 'public.app-category.games'), NSHumanReadableCopyright=C.get('copyright', ''), CFBundleDevelopmentRegion='zh_TW')
    plistlib.dump(I, open(pl, 'wb'))
    # 官方 Helper 嘅 Info.plist 冇寫 CFBundleExecutable，簽署工具會當佢唔係程式而漏咗封存，macOS 就會話「程式已損毀」
    for n in os.listdir(os.path.join(K, 'Frameworks')):
        if not n.endswith('.app'): continue
        q = os.path.join(K, 'Frameworks', n, 'Contents/Info.plist'); H = plistlib.load(open(q, 'rb')); x = n[:-4]; t = x[x.find('(') + 1:-1] if '(' in x else ''
        H.update(CFBundleExecutable=x, CFBundleIdentifier=C['id'] + '.helper' + ('.' + t if t else ''), CFBundleShortVersionString=C['version'], CFBundleVersion=str(C.get('build', C['version']))); plistlib.dump(H, open(q, 'wb'))
    A = os.path.join(R, 'app'); os.makedirs(A); shutil.copy(os.path.join(HERE, 'main.js'), A)
    json.dump({'name': C['exe'].lower(), 'productName': C['title'], 'version': C['version'], 'main': 'main.js'}, open(os.path.join(A, 'package.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    json.dump({k: C[k] for k in C if k not in ('icon', 'game', 'electron', 'langs', 'licenses')}, open(os.path.join(A, 'app.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    shutil.copytree(P(C['game']), os.path.join(A, 'game'), ignore=shutil.ignore_patterns('.DS_Store', '*.map'), symlinks=False)
    L = os.path.join(R, 'licenses'); os.makedirs(L)
    with zipfile.ZipFile(z) as f:
        for n in ('LICENSE', 'LICENSES.chromium.html'): open(os.path.join(L, 'Electron-' + n), 'wb').write(f.read(n))
    for n in C.get('licenses', []): shutil.copy(P(n), L)
    for d, ds, fs in os.walk(A):
        for n in ds: os.chmod(os.path.join(d, n), 0o755)
        for n in fs: os.chmod(os.path.join(d, n), 0o644)
    sign(app, cache); fin = os.path.join(out, C['title'] + '.app')
    if os.path.lexists(fin): shutil.rmtree(fin)
    os.rename(app, fin); shutil.rmtree(tmp, ignore_errors=True)
    n = sum(os.path.getsize(os.path.join(d, f)) for d, _, fs in os.walk(fin) for f in fs if not os.path.islink(os.path.join(d, f))); print('整好', fin, f'{n / 1e6:.0f} MB')
    if mkzip:
        q = os.path.join(out, f"{C['exe']}-{C['version']}-mac-{arch}.zip"); top = os.path.dirname(fin)
        with zipfile.ZipFile(q, 'w', zipfile.ZIP_DEFLATED, compresslevel=6) as f:
            for d, ds, fs in os.walk(fin):
                for x in sorted(ds + fs):
                    p = os.path.join(d, x); a = os.path.relpath(p, top); m = os.lstat(p).st_mode; i = zipfile.ZipInfo(a + ('/' if stat.S_ISDIR(m) else ''), (2026, 1, 1, 0, 0, 0)); i.external_attr = m << 16; i.create_system = 3; i.compress_type = zipfile.ZIP_DEFLATED
                    f.writestr(i, os.readlink(p) if stat.S_ISLNK(m) else b'' if stat.S_ISDIR(m) else open(p, 'rb').read())
        print('壓縮檔', q, f'{os.path.getsize(q) / 1e6:.0f} MB')
    return fin

if __name__ == '__main__':
    a = argparse.ArgumentParser(); a.add_argument('config'); a.add_argument('--out', default='dist'); a.add_argument('--arch', default='arm64'); a.add_argument('--cache', default=os.path.expanduser('~/.cache/electron-mac-kit')); a.add_argument('--zip', action='store_true'); o = a.parse_args(); build(o.config, o.out, o.arch, o.cache, o.zip)

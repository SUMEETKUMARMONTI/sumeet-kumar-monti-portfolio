"""Stage the standalone build at /preppath for a Vercel clean-URL host.
Only copies release assets. It never modifies an existing portfolio or database.
"""
from pathlib import Path
import re,shutil,sys
root=Path(__file__).resolve().parents[1]
build=Path(sys.argv[1])
dest=Path(sys.argv[2])
dest.mkdir(parents=True,exist_ok=False)
paths=re.compile(r'/(assets/|preppath\.svg|manifest\.webmanifest|launch\.webp|maker\.webp|library\.json|icon192\.png|icon512\.png|studio\.css|PrepPath\.zip|revision\.(?:html|css|js)|sw\.js|classic/)')
for p in build.rglob('*'):
    if not p.is_file() or p.name in ('robots.txt','summit.webp') or 'vs' in p.relative_to(build).parts:continue
    out=dest/p.relative_to(build)
    out.parent.mkdir(exist_ok=True,parents=True)
    if p.suffix not in ('.html','.css','.js','.webmanifest'):
        shutil.copyfile(p,out)
        continue
    content=paths.sub(lambda m:'/preppath/'+{'classic/':'classic','revision.html':'revision'}.get(m[1],m[1]),p.read_text())
    if p.name in ['manifest.webmanifest','revision.html']:
        content=content.replace('"/"','"/preppath/start"')
    if p.name=='sw.js':
        content=content.replace('prep-revision-v1','preppath-revision-v2').replace('url.origin !== location.origin ||','url.origin !== location.origin || !url.pathname.startsWith("/preppath/") ||')
    out.write_text(content)
    if p.name=='index.html':(dest/'start.html').write_text(content)
shutil.copytree(root/'docs/classic',dest/'classic')
classic=dest/'classic/index.html'
classic.write_text(classic.read_text().replace('<html lang=en>','<html lang=en><base href="/preppath/classic/">'))

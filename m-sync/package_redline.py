#!/usr/bin/env python3
"""Check SDK-free Redline package and generate the verified catalog entry."""
import hashlib
import json
import re
import shutil
import tarfile
from pathlib import Path
ROOT = Path.cwd()
dist = ROOT / 'dist'
icon = dist / 'redline.png'
spec = json.loads((ROOT / 'apps/redline/app.json').read_text())
v = spec['version']
assert re.fullmatch(r'[0-9]+\.[0-9]+\.[0-9]+', v)
assert spec['id'] == 'redline' and spec['title'] == 'M_Redline'
package = dist / f'redline@{v}.tgz'
with tarfile.open(package, 'r:gz') as archive:
    names = set(archive.getnames())
    assert not any('/node_modules/oap-sdk' in n for n in names)
    assert 'package/javascript/m-pacing.js' in names
    assert archive.extractfile('package/javascript/m-pacing.js').read() == (ROOT / 'apps/redline/m-pacing.js').read_bytes()
    assert 'package/LICENSE' in names and 'package/LICENSE-MPL-2.0.txt' in names
    assert 'package/rhmiData/application.json' in names
    assert archive.extractfile('package/rhmiData/variantGroups/Common/images/redline_icon.png').read() == (ROOT / 'apps/redline/icon.png').read_bytes()
    p = json.load(archive.extractfile('package/package.json'))
    assert p['name'] == 'redline' and p['version'] == v
    assert p.get('mguAppStartType') == 'autostart'
shutil.copyfile(ROOT / 'apps/redline/icon.png', icon)
def sha(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()
url = f'https://github.com/nunovelasco-creator/M_Redline/releases/download/v{v}/'
entry = {'id':'redline','kind':'app','title':'M_Redline','version':v,
    'description':spec['description']+' | Experimental HUD pacing; test parked.',
    'author':'cauliflowermossgrape and contributors; M_Redline adaptations by nunovelasco-creator',
    'requires':{'idrive7-renderd':'2.1.19'},
    'mguHmi':spec['mguHmi'],'uninstallable':True,'texts':spec.get('texts',{}),
    'artifact':{'name':package.name,'size':package.stat().st_size,'sha256':sha(package),'url':url+f'redline%40{v}.tgz'},
    'icon':url+'redline.png','iconSha256':sha(icon)}
# Preserve the explicitly reviewed Store renderer minimum; the upstream app spec may
# advertise a lower minimum, but distribution must not relax the accepted contract.
# The existing M_STORE apps already require this renderer minimum; no renderer
# is bundled or replaced by this package. The HUD uses the existing cluster-render.
(dist / 'catalog.json').write_text(json.dumps({'schema':2,'components':[entry]},indent=2,ensure_ascii=False)+'\n')
print('M_Redline archive structure and catalog verified')

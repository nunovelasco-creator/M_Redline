#!/usr/bin/env python3
"""Check SDK-free Redline package and generate the verified catalog entry."""
import hashlib
import json
import shutil
import tarfile
from pathlib import Path
ROOT = Path.cwd()
dist = ROOT / 'dist'
package = dist / 'redline@2.1.26.tgz'
icon = dist / 'redline.png'
spec = json.loads((ROOT / 'apps/redline/app.json').read_text())
assert spec['id'] == 'redline' and spec['version'] == '2.1.26' and spec['title'] == 'M_Redline'
with tarfile.open(package, 'r:gz') as archive:
    names = set(archive.getnames())
    assert not any('/node_modules/oap-sdk' in n for n in names)
    assert 'package/javascript/m-pacing.js' in names
    assert 'package/LICENSE' in names and 'package/LICENSE-MPL-2.0.txt' in names
    assert 'package/rhmiData/application.json' in names
    assert archive.extractfile('package/rhmiData/variantGroups/Common/images/redline_icon.png').read() == (ROOT / 'apps/redline/icon.png').read_bytes()
    p = json.load(archive.extractfile('package/package.json'))
    assert p['name'] == 'redline' and p['version'] == '2.1.26'
    assert p.get('mguAppStartType') == 'autostart'
shutil.copyfile(ROOT / 'apps/redline/icon.png', icon)
def sha(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()
url = 'https://github.com/nunovelasco-creator/M_Redline/releases/download/v2.1.26/'
entry = {'id':'redline','kind':'app','title':'M_Redline','version':'2.1.26',
    'description':spec['description']+' | Experimental HUD pacing; test parked.',
    'author':'cauliflowermossgrape and contributors; M_Redline adaptations by nunovelasco-creator',
    'requires':{'idrive7-renderd':'2.1.19'},
    'mguHmi':spec['mguHmi'],'uninstallable':True,'texts':spec.get('texts',{}),
    'artifact':{'name':package.name,'size':package.stat().st_size,'sha256':sha(package),'url':url+'redline%402.1.26.tgz'},
    'icon':url+'redline.png','iconSha256':sha(icon)}
# The existing M_STORE apps already require this renderer minimum; no renderer
# is bundled or replaced by this package. The HUD uses the existing cluster-render.
(dist / 'catalog.json').write_text(json.dumps({'schema':2,'components':[entry]},indent=2,ensure_ascii=False)+'\n')
print('M_Redline archive structure and catalog verified')

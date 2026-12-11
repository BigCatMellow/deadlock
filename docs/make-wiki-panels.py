from pathlib import Path
import xml.etree.ElementTree as ET
import hashlib,json,base64
root=Path(__file__).resolve().parents[1]
ns='http://www.w3.org/2000/svg';ET.register_namespace('',ns)
manifest=json.loads((root/'docs/wiki/art/hero-renders/intro-manifest.json').read_text())
assets=[]
for a in manifest['assets']:
 if a.get('layer')!='name logo':continue
 source=root/a['path'];raw=source.read_bytes();assert hashlib.sha256(raw).hexdigest()==a['sha256']
 logo=ET.fromstring(raw);logo.set('x','36');logo.set('y','26');logo.set('width','568');logo.set('height','128');logo.set('preserveAspectRatio','xMidYMid meet')
 panel=ET.Element('{'+ns+'}svg',{'width':'640','height':'180','viewBox':'0 0 640 180'})
 ET.SubElement(panel,'{'+ns+'}rect',{'x':'1','y':'1','width':'638','height':'178','rx':'8','fill':'#171d1c','stroke':'#c9bea5','stroke-width':'2'})
 panel.append(logo)
 slug=source.parent.name;path=f'docs/wiki/art/field-guide/nameplates/{slug}.svg';data=ET.tostring(panel,encoding='utf-8',xml_declaration=True)+b'\n';(root/path).parent.mkdir(parents=True,exist_ok=True);(root/path).write_bytes(data)
 assets.append(dict(key='nameplate:'+a['hero'],path=path,sha256=hashlib.sha256(data).hexdigest(),source_path=a['path'],source_sha256=a['sha256'],source=a['source'],credit='Valve Corporation',derivation='Original name SVG fitted to a dark 640x180 panel with padding; lettering and paths unchanged.'))
assert len(assets)==44
game=json.loads((root/'docs/wiki/art/game/manifest.json').read_text())
navigation={'items/extra-stamina','items/extended-magazine','items/reactive-barrier','items/extra-health','items/extra-charge','items/divine-barrier'}
for a in game['assets']:
 if a['category']!='ability' and a['key'] not in navigation:continue
 raw=(root/a['path']).read_bytes();assert hashlib.sha256(raw).hexdigest()==a['sha256']
 path=a['path'].replace('/game/abilities/','/field-guide/abilities/').replace('.png','.svg')
 if a['key'] in navigation:path=a['path'].replace('/game/items/','/field-guide/navigation/').replace('.png','.svg')
 target=root/path;target.parent.mkdir(parents=True,exist_ok=True)
 data=('<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160"><rect x="1" y="1" width="158" height="158" rx="16" fill="#171d1c" stroke="#c9bea5" stroke-width="2"/><image x="18" y="18" width="124" height="124" href="data:image/png;base64,'+base64.b64encode(raw).decode()+'"/></svg>\n').encode()
 target.write_bytes(data)
 key='navigation:'+a['key'] if a['key'] in navigation else 'ability:'+a['hero']+':'+a['name']
 assets.append(dict(key=key,path=path,sha256=hashlib.sha256(data).hexdigest(),source_path=a['path'],source_sha256=a['sha256'],source=a.get('source',a.get('source_url')),credit='Valve Corporation',derivation='Unchanged PNG embedded in a dark SVG panel with padding.'))
assert len(assets)==226
(root/'docs/wiki/art/field-guide/manifest.json').write_text(json.dumps(dict(purpose='Wiki nameplates and ability icons readable in both GitHub themes',permission='Owner-approved noncommercial fan work; Valve artwork remains Valve property. See AGENTS.md and original asset manifests.',assets=assets),indent=2)+'\n')

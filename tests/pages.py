from pathlib import Path
import re, json
from urllib.parse import urlsplit
from xml.etree import ElementTree
d=Path('dist')
titles=set()
for p in d.rglob('*.html'):
 s=p.read_text()
 t=re.search(r'<title>(.*?)</title>',s)[1]
 assert t not in titles
 titles.add(t)
 assert not re.search(r'1\.7\.1|[Jj]á uso a versão|\.exe|Sua família',s)
 if p.parent.name!='painel':
  assert 'name="description"' in s
  assert (d/urlsplit(re.search('property="og:image" content="([^"]+)"',s)[1]).path[1:]).is_file()
 for raw in re.findall('(?:href|src)="([^"]+)"',s)+re.findall('(?:srcset="|, )([^ "]+.webp) [0-9]+w',s):
  u=urlsplit(raw)
  if u.scheme:
   assert u.scheme=='https',raw
   continue
  q=p.parent/u.path if u.path else p
  assert q.is_file(),(p,raw)
  if u.fragment:assert 'id="'+u.fragment+'"' in q.read_text(),raw
assert len(titles)==12
assert len(ElementTree.parse(d/'sitemap.xml').getroot())==10
assert len(list(d.glob('social/*.jpg')))==11
print('Pages and links OK')

import json, time, datetime
from urllib.request import urlopen
from pathlib import Path

def fetch(path):
    for i in range(3):
        try:
            with urlopen('https://json.edhrec.com/pages'+path+'.json',timeout=25) as r:
                return json.load(r)
        except OSError:
            if i == 2: raise
            time.sleep(2+i)

def rows(page):
    return page['container']['json_dict']['cardlists'][0]['cardviews']

page=fetch('/tags')
tags={t['url'].split('/')[-1]:t['name'] for t in rows(page)}
colours={}
for g in page['related_info']:
    for item in g['items']:
        time.sleep(.45)
        url=item['url']
        slug=url.split('/')[-1]
        data=rows(fetch(url))
        counts={}
        for t in data:
            key=t['url'].split('/')[2]
            n=t.get('num_decks')
            if type(n)==int and n>=0:
                counts[key]=n
                tags.setdefault(key,t['name'])
        print(slug,len(counts),flush=True)
        colours[slug]=dict(name=item['textLeft'].replace('Color','Colour'),mana=''.join(item['colors']).upper(),counts=counts)

assert len(colours)==32 and len(tags)>350
file=Path('catalogue.json')
if file.exists():
    old=json.loads(file.read_text())
    snapshot_daily=old.get("daily",{})
    assert len(tags)>=len(old['tags'])*.9
    for key,c in colours.items():
        assert len(c['counts'])>=len(old['colours'][key]['counts'])*.8
assert all(c['counts'] for c in colours.values())
snapshot=dict(daily=snapshot_daily if file.exists() else {},date=str(datetime.datetime.now(datetime.timezone.utc).date()),tags=tags,colours=colours)
tmp=file.with_suffix('.tmp')
tmp.write_text(json.dumps(snapshot,sort_keys=True,separators=(',',':')))
tmp.replace(file)


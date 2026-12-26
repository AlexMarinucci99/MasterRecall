"""Refresh a private local Markdown digest from public GitHub commit metadata."""
import argparse
import http.client
import json
from pathlib import Path
import re
import sys
import time

HEADER='<!-- MasterRecall public commits · '


def fetch(slug):
    if not re.fullmatch(r'[A-Za-z0-9-]{1,39}/[A-Za-z0-9_.-]{1,100}',slug) or slug.split('/')[1] in ('.','..'):
        raise ValueError('Expected owner/repository')
    conn=http.client.HTTPSConnection('api.github.com',timeout=25)
    try:
        conn.request('GET','/repos/'+slug+'/commits?per_page=12',
                     headers={'Accept':'application/vnd.github+json','User-Agent':'MasterRecall'})
        r=conn.getresponse()
        if r.status!=200:
            raise ValueError(f'GitHub status {r.status}')
        return json.loads(r.read(2_000_000))
    finally:
        conn.close()


def refresh(slug,path,read=fetch):
    header=HEADER+slug+' -->\n'
    if path.suffix!='.md' or path.is_symlink() or (path.exists() and not path.read_text(encoding='utf-8').startswith(header)):
        raise ValueError('Choose a new Markdown file or a generated digest for this repository.')
    commits=read(slug)
    lines=[header,'# '+slug,'']
    for item in commits:
        sha=item['sha']
        if not re.fullmatch('[a-f0-9]{40}',sha):
            raise ValueError('Invalid commit ID')
        title=item['commit']['message'].splitlines()[0][:220]
        title=re.sub(r'([\\\[\]()*_<>!`#])',r'\\\1',title)
        lines.append(f'- {sha[:10]} · {title}')
    result='\n'.join(lines)+'\n'
    if path.exists() and result==path.read_text(encoding='utf-8'):
        return False
    tmp=path.with_suffix('.md.part')
    with tmp.open('x',encoding='utf-8') as f:
        f.write(result)
    tmp.replace(path)
    return True


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('repository')
    p.add_argument('path',type=Path)
    p.add_argument('--watch',action='store_true',help='Refresh every 10 minutes until Ctrl+C')
    args=p.parse_args()
    try:
        while True:
            print('Updated' if refresh(args.repository,args.path) else 'Unchanged',flush=True)
            if not args.watch:
                break
            time.sleep(600)
    except KeyboardInterrupt:
        pass
    except (ValueError,OSError,http.client.HTTPException,KeyError,IndexError) as exc:
        sys.exit(f'GitHub import: {exc}')

"""Build, verify, package or compare the published arcade. Never publishes anything."""
from pathlib import Path
import argparse, concurrent.futures, hashlib, json, os, platform, shutil, subprocess, sys, urllib.request, zipfile
root=Path(__file__).resolve().parents[1]
os.chdir(root)
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--out',type=Path,default=Path(os.environ.get('TMPDIR','qa-out'))/'astra-qa')
parser.add_argument('--live',help='Compare existing docs with URL without rebuilding. Then exercise site.')
parser.add_argument('--skip-browser',action='store_true',help='Only run rules/build or file comparison')
parser.add_argument('--zip',action='store_true',help='Make an offline bundle in output folder')
args=parser.parse_args()
out=args.out.resolve()
if out.is_relative_to(root/'docs'):sys.exit('Keep QA output outside docs.')
out.mkdir(parents=True,exist_ok=True)
def run(*cmd):
 print('+',' '.join(map(str,cmd)),flush=True)
 subprocess.run(cmd,check=True)
def digest(b):return hashlib.sha256(b).hexdigest()
def tree(folder):
 return {p.relative_to(root).as_posix():digest(p.read_bytes()) for p in sorted((root/folder).rglob('*')) if p.is_file() and '__pycache__' not in p.parts}
def sources():
 files={k:v for d in ['src','apex','art','tools','tests'] for k,v in tree(d).items()}
 for k in ('package-lock.json','package.json','requirements.txt'):files[k]=digest(Path(k).read_bytes())
 return files
before=sources()
npm=shutil.which('npm.cmd' if os.name=='nt' else 'npm')
if not args.live:
 if not npm or not Path('node_modules/esbuild').exists():sys.exit('Install Node dependencies first with npm ci')
 run(npm,'test')
 run(npm,'run','build')
artifacts=tree('docs')
manifest=Path('docs/sw.js').read_text('utf-8').splitlines()[0].split('files=',1)[1].rstrip(';')
names=['docs/'+n for n in json.loads(manifest)]+['docs/sw.js']
assert set(names)==set(artifacts)-{'docs/.nojekyll'}
if args.live:
 def check(k):
  url=args.live.rstrip('/')+'/'+k[5:]
  with urllib.request.urlopen(urllib.request.Request(url,headers={'Cache-Control':'no-cache'}),timeout=40) as r:
   if digest(r.read())!=artifacts[k]:raise ValueError('Remote bytes differ: '+url)
 with concurrent.futures.ThreadPoolExecutor(max_workers=5) as pool:list(pool.map(check,names))
 print('Remote response SHA-256 matches for',len(names),'files',flush=True)
if not args.skip_browser:
 extra=['--url',args.live] if args.live else []
 for name,opts in [('play',[]),('play',['--mobile']),('console',[])]:
  run(sys.executable,'tests/'+name+'.py','--out',str(out),*opts,*extra)
if before!=sources() or artifacts!=tree('docs'):sys.exit('Inputs or build changed during the checks. Repeat on a stable tree.')
report={'python':platform.python_version(),'node':subprocess.check_output(['node','-v'],text=True).strip(),'live':args.live,'browser_checks':not args.skip_browser,'inputs':before,'files':artifacts}
if args.zip:
 dest=out/'astra-arcade-offline.zip'
 with zipfile.ZipFile(dest,'w',zipfile.ZIP_DEFLATED) as z:
  for name in sorted([*artifacts,'tools/serve.py','OFFLINE.md']):
   info=zipfile.ZipInfo('astra-arcade/'+name)
   info.compress_type=zipfile.ZIP_DEFLATED
   z.writestr(info,Path(name).read_bytes())
 with zipfile.ZipFile(dest) as z:assert z.testzip() is None
 report['zip']=digest(dest.read_bytes())
 print(dest,report['zip'])
(out/('live.json' if args.live else 'build.json')).write_text(json.dumps(report,ensure_ascii=False,indent=2),'utf-8')
print('Evidence:',out)

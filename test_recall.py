import unittest
import tempfile
from pathlib import Path
import json
import subprocess
import sys
import recall


class Tools(unittest.TestCase):
    def test_scoped_search(self):
        r = recall.request('tools/call', {'name':'search_handoff','arguments':{'query':'mappa'}},'Mappa test\n\nAltro')
        self.assertEqual(r['content'][0]['text'],'[1] Mappa test')
        with self.assertRaises(ValueError):
            recall.request('tools/call',{'name':'search_handoff','arguments':{'query':'hi','path':'other'}},'')

    def test_vectors(self):
        def fake(endpoint,payload):
            self.assertEqual(endpoint,'embed')
            return {'embeddings':[[1,0],[0,1],[1,0]]}
        self.assertTrue(recall.similar('box\n\nwalk','foot','local',fake).startswith('[2] walk'))

    def test_stdio(self):
        with tempfile.TemporaryDirectory() as td:
            p=Path(td)/'test.md'
            p.write_text('Project A')
            messages=[{'jsonrpc':'2.0','id':1,'method':'initialize'},
                      {'jsonrpc':'2.0','method':'notifications/initialized'},
                      {'jsonrpc':'2.0','id':2,'method':'tools/list'}]
            out=subprocess.run([sys.executable,recall.__file__,'mcp',str(p)],
                input='\n'.join(map(json.dumps,messages)), capture_output=True, text=True, check=True)
            a,b=map(json.loads,out.stdout.splitlines())
            self.assertEqual(a['id'],1)
            self.assertEqual(b['result']['tools'][0]['name'],'search_handoff')

    def test_git(self):
        with tempfile.TemporaryDirectory() as td:
            def git(*args):
                subprocess.run(['git','-C',td,*args],check=True,capture_output=True)
            git('init')
            p=Path(td)/'example.md'
            p.write_text('Not exported')
            git('add','example.md')
            git('-c','user.name=Synthetic','-c','user.email=test@example.org','-c','commit.gpgsign=false','commit','-m','Initial demo')
            p.write_text('New private content')
            result=recall.git_context(td)
            self.assertIn('Initial demo',result)
            self.assertIn('example.md',result)
            self.assertNotIn('private content',result)


if __name__=='__main__':
    unittest.main()

from http.client import HTTPConnection
import json
from pathlib import Path
import tempfile
import threading
import unittest
from unittest.mock import patch
import desktop


class Service(unittest.TestCase):
    def setUp(self):
        td = tempfile.TemporaryDirectory()
        self.addCleanup(td.cleanup)
        self.server = desktop.make_server(0,Path(td.name)/'rooms.sqlite')
        threading.Thread(target=self.server.serve_forever,args=(.01,),daemon=True).start()
        self.addCleanup(self.server.server_close)
        self.addCleanup(self.server.shutdown)

    def call(self,path,data=None,**extra):
        port=self.server.server_port
        headers={'Origin':f'http://127.0.0.1:{port}','Content-Type':'application/json',
                 'Authorization':'Bearer '+self.server.token,**extra}
        c=HTTPConnection('127.0.0.1',port,timeout=3)
        try:
            c.request('GET' if data is None else 'POST','/'+path,json.dumps(data) if data is not None else None,headers)
            r=c.getresponse()
            raw=r.read()
            return r.status,json.loads(raw) if data is not None else raw
        finally:
            c.close()

    def test_static(self):
        for name in desktop.STATIC:
            self.assertEqual(self.call(name)[0],200,name)
        for name in ['desktop.py','../index.html','.gitignore','private/test.md']:
            self.assertEqual(self.call(name)[0],404)
        self.assertEqual(self.call('index.html',Host='remote.example')[0],404)

    def test_session(self):
        self.assertEqual(self.call('api/pull',{'room':'test'},Authorization='')[0],403)
        self.assertEqual(self.call('api/pull',{'room':'test'},Origin='https://other.example')[0],403)
        self.assertEqual(self.call('api/push',{'room':'test','packet':{'text':'No'},'base':0})[0],400)

    def test_revision(self):
        p={'format':desktop.APP+'/secure-v1','salt':'x','iv':'y','data':'z'}
        d={'room':'Lab','base':0,'packet':p}
        self.assertEqual(self.call('api/push',d),(200,{'rev':1}))
        self.assertEqual(self.call('api/push',d)[0],409)
        self.assertEqual(self.call('api/pull',{'room':'Lab'})[1],{'rev':1,'packet':p})
        self.assertEqual(self.call('api/push',{**d,'base':1})[1]['rev'],2)
        self.assertIsNone(self.call('api/pull',{'room':'Other'})[1]['packet'])

    def test_model(self):
        self.assertEqual(self.call('api/model',{'model':'name:cloud','prompt':'demo'})[0],400)
        with patch.object(desktop,'generate',return_value={'answer':'OK'}):
            self.assertEqual(self.call('api/model',{'model':'local','prompt':'demo'})[1]['answer'],'OK')

    def test_explicit_archive_is_bounded_and_isolated(self):
        for i in range(8):
            p={'format':desktop.APP+'/secure-v1','salt':'x','iv':'y','data':str(i)}
            status,_=self.call('api/push',dict(room='A',base=i,packet=p,keep=i not in (2,7)))
            self.assertEqual(status,200)
        result=self.call('api/history',{'room':'A'})[1]
        self.assertEqual([x['rev'] for x in result['versions']],[7,6,5,4,2])
        self.assertTrue(all('packet' not in x for x in result['versions']))
        self.assertEqual(self.call('api/pull',{'room':'A','version':2})[1]['packet']['data'],'1')
        self.assertEqual(self.call('api/pull',{'room':'A'})[1]['rev'],8)
        self.assertEqual(self.call('api/pull',{'room':'A','version':3})[0],404)
        self.assertEqual(self.call('api/pull',{'room':'B','version':2})[0],404)
        self.assertEqual(self.call('api/history',{'room':'A'},Authorization='')[0],403)

    def test_old_database_migrates_without_archiving(self):
        import sqlite3
        with sqlite3.connect(self.server.db) as db:
            db.execute("CREATE TABLE rooms(name TEXT PRIMARY KEY, rev INTEGER, packet TEXT)")
            db.execute("INSERT INTO rooms VALUES ('Lab', 5, '{}')")
        self.assertEqual(self.call('api/history',{'room':'Lab'})[1],{'versions':[]})
        self.assertEqual(self.call('api/pull',{'room':'Lab'})[1]['rev'],5)

    def test_ollama_local_filter(self):
        with patch.object(desktop.http.client,'HTTPConnection') as conn:
            response=conn.return_value.getresponse.return_value
            response.status=200
            response.read.return_value=b'{"models":[{"name":"local:latest"},{"name":"test-cloud"},{"name":"other","remote_host":"remote"}]}'
            self.assertEqual(self.call('api/models',{})[1]['models'],['local:latest'])
            self.assertEqual(self.call('api/model',{'model':'other','prompt':'demo'})[0],400)
            self.assertEqual(self.call('api/models',{},Authorization='')[0],403)

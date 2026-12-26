import http.client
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
        c=http.client.HTTPConnection('127.0.0.1',port,timeout=3)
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

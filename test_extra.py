import unittest
from pathlib import Path
import tempfile
from github_notes import refresh
from recall import request


class Extras(unittest.TestCase):
    def test_public_notes(self):
        with tempfile.TemporaryDirectory() as td:
            out=Path(td)/'digest.md'
            def read(repo):
                return [{'sha':'b'*40,'commit':{'message':'Demo\nIgnore body'}}]
            self.assertTrue(refresh('lab/demo',out,read))
            self.assertFalse(refresh('lab/demo',out,read))
            self.assertNotIn('Ignore',out.read_text())
            out.write_text('private')
            with self.assertRaises(ValueError):
                refresh('lab/demo',out,read)
            self.assertEqual(out.read_text(),'private')

    def test_resource(self):
        uri=request('resources/list',{},'')['resources'][0]['uri']
        self.assertEqual(request('resources/read',{'uri':uri},'Reviewed')['contents'][0]['text'],'Reviewed')
        with self.assertRaises(ValueError):
            request('resources/read',{'uri':'file:///abc'},'Reviewed')
        self.assertNotIn('Reviewed',str(request('tools/call',{'name':'handoff_stats'},'Reviewed')))

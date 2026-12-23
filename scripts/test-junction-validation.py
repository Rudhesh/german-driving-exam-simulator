import copy, importlib.util, unittest
from pathlib import Path
spec=importlib.util.spec_from_file_location('validator',Path(__file__).with_name('validate-junctions.py')); v=importlib.util.module_from_spec(spec); spec.loader.exec_module(v)
class ValidationTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.n,cls.g,cls.i=v.load(); cls.baseline=set(v.validate(cls.n,cls.g,cls.i)['failures'])
    def missing_mesh(self,key,message):
        g=dict(self.g);g[key]=[]; self.assertTrue(any(message in e for e in set(v.validate(self.n,g,self.i)['failures'])-self.baseline))
    def missing_sign(self,code):
        i=copy.deepcopy(self.i); target=next(s for s in i['signs'] if s['code']==code);i['signs'].remove(target);self.assertTrue(any(e.startswith(target['junction']+'/'+target['road']+': missing Zeichen '+code) for e in v.validate(self.n,self.g,i)['failures']))
    def test_clean_baseline(self): self.assertEqual(self.baseline,set())
    def test_bike_markings(self): self.missing_mesh("bikeMarkings","missing bicycle markings")
    def test_priority_sign(self): self.missing_sign("306")
    def test_island(self): self.missing_mesh('refugeIslands','missing island mesh')
    def test_splitter(self): self.missing_mesh('splitterIslands','missing island mesh')
    def test_keep_right(self): self.missing_sign('222')
    def test_arrow(self): self.missing_mesh('turnArrows','missing left pocket arrow')
    def test_yield_line(self): self.missing_mesh('yieldLines','missing Wartelinie')
    def test_yield_sign(self): self.missing_sign('205')
    def test_stop_line(self): self.missing_mesh('stopLines','missing Haltlinie')
    def test_stop_sign(self): self.missing_sign('206')
    def test_roundabout_sign(self): self.missing_sign('215')
    def test_signal(self):
        i=copy.deepcopy(self.i); h=i['heads'].pop(); self.assertIn(h['junction']+'/'+h['road']+': missing signal head',v.validate(self.n,self.g,i)['failures'])
    def test_signal_plan(self):
        i=copy.deepcopy(self.i);i['plans']={};self.assertTrue(any('missing signal group' in e for e in v.validate(self.n,self.g,i)['failures']))
    def test_crossing(self): self.missing_mesh('zebraCrossings','missing crossing markings')
if __name__=='__main__': unittest.main()

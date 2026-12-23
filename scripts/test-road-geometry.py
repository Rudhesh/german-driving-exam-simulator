import importlib.util, json, unittest
from pathlib import Path
from shapely.geometry import Point
spec=importlib.util.spec_from_file_location('builder',Path(__file__).with_name('build-road-geometry.py')); mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod)
class GeometryTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.network=json.loads((mod.ROOT/'data/fahrstadt/network.json').read_text());cls.data,cls.shapes=mod.generate(cls.network)
    def test_counts(self):
        self.assertEqual(self.data['counts'],dict(roads=38,nodes=33,turnFlares=4,roundabouts=2,refugeIslands=1,splitterIslands=5,aprons=1,exclusionZones=2))
    def test_valid(self):
        for shape in self.shapes: self.assertTrue(shape.is_valid);self.assertGreater(shape.area,0)
    def test_no_overlap(self):
        a,b,c=self.shapes
        self.assertLess(a.intersection(b).area,1e-6);self.assertLess(a.intersection(c).area,1e-6)
    def test_roundabout_holes(self):
        for n in self.network['junctions']:
            if 'roundabout' in n['kind']: self.assertFalse(self.shapes[0].covers(Point(n['position'])))
    def test_dividers(self):
        for key in ('aprons','refugeIslands','splitterIslands','exclusionStripes'):
            self.assertGreater(len(self.data[key]),0,key)
    def test_mesh_winding(self):
        for key in ('asphalt','pavement','roundaboutCenters','aprons','refugeIslands','splitterIslands','exclusionStripes'):
            p=self.data[key];self.assertEqual(len(p)%6,0)
            for i in range(0,len(p),6):
                x,z,u,v,a,b=p[i:i+6];self.assertLessEqual((u-x)*(b-z)-(v-z)*(a-x),1e-7)
if __name__=='__main__': unittest.main()

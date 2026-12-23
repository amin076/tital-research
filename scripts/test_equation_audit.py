import unittest
from fractions import Fraction
from itertools import product

from equation_audit import audit, evaluate


def row(values, source='synthetic-v1'):
    return dict(location=source,coefficients=values)


def check(**changes):
    fixture=dict(equation=row([0,-1,0,1]),potential=row([0,0,'-1/2',0,'1/4']),
                 curve=dict(**row([1,0,-1]),scale_squared='1/2'))
    return audit(**{**fixture,**changes})


class Identities(unittest.TestCase):
    def test_three_distinct_signs(self):
        a=check(equation=row([0,1,0,1]),potential=row([0,0,'-1/2',0,'-1/4']))
        self.assertEqual(a['status'],'RECONCILE')
        self.assertEqual([c['residual'] for c in a['comparisons']],
                         [['0','-2','0','-2'],['0','-2'],['0','0','0','2']])

    def test_endpoint_obstruction_survives_identical_equations(self):
        a=check()
        self.assertEqual(a['status'],'NO_IDENTITY_CONFLICT')
        self.assertEqual(a['boundaryStatus'],'NOT_VERIFIED')
        b=check(finite_boundary_values=[-1,1])
        self.assertEqual(b['unreachableFiniteValues'],['-1','1'])
        self.assertEqual(b['scientificStatus'],'UNVERIFIED')
        self.assertEqual(b['status'],'RECONCILE')

    def test_generated_curves_agree_with_independent_point_checks(self):
        for a,b,c in product(range(-2,3),repeat=3):
            if not (a or b or c):
                continue
            result=check(curve=dict(**row([a,b,c]),scale_squared='2/3'))
            coeffs=list(map(Fraction,result['laws']['curve']))
            for y in range(-3,4):
                self.assertEqual(evaluate(coeffs,y),Fraction(2,3)*(a+b*y+c*y*y)*(b+2*c*y))

    def test_fail_closed_on_bad_coefficients(self):
        for values in [[],[True],[.5],['1/0'],['NaN'],[1]*26,['y**2']]:
            with self.assertRaises(ValueError):
                check(equation=row(values))


if __name__=='__main__':
    unittest.main()

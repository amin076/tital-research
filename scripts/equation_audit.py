"""Compare three independently transcribed laws with exact coefficients.

Only scalar autonomous systems with rational polynomials in ascending
order. The equation is y'' = F(y). The functional has integrand
(y')²/2 + V(y). The proposed nonconstant curve obeys y' = k P(y).
No arbitrary expression evaluation or numerical solution is performed.
"""
import json
import re
import sys
from fractions import Fraction
from itertools import zip_longest


def rational(value):
    if type(value) is int:
        value = str(value)
    if not isinstance(value, str) or not re.fullmatch(r'-?[0-9]{1,20}(?:/[1-9][0-9]{0,19})?', value):
        raise ValueError("expected integer or exact fraction")
    return Fraction(value)


def normal(poly):
    result = list(poly)
    while len(result) > 1 and not result[-1]:
        result.pop()
    return result or [Fraction(0)]


def polynomial(row):
    location = row.get('location')
    values = row.get('coefficients')
    if not isinstance(location, str) or not location.strip() or len(location)>400:
        raise ValueError("provide source version and location")
    if not isinstance(values, list) or not 1 <= len(values) <= 25:
        raise ValueError("expected polynomial of degree at most 24")
    return normal(map(rational, values))


def derivative(poly):
    return normal(i*x for i, x in enumerate(poly) if i)


def product(a, b):
    terms = [Fraction(0)] * (len(a) + len(b) - 1)
    for i,x in enumerate(a):
        for j,y in enumerate(b):
            terms[i+j] += x*y
    return normal(terms)


def evaluate(poly, y):
    result = Fraction(0)
    for c in reversed(poly):
        result = result*y + c
    return result


def audit(*, equation, potential, curve, finite_boundary_values=None):
    rhs, energy, velocity = map(polynomial, (equation,potential,curve))
    k2 = rational(curve['scale_squared'])
    if k2 <= 0 or not any(velocity):
        raise ValueError("nonconstant real branch required")
    # For a nonconstant continuous branch, identity on its range implies
    # polynomial identity. A few sampled zeros would be insufficient.
    laws = dict(equation=rhs, stationary=derivative(energy),
                curve=[k2*c for c in product(velocity, derivative(velocity))])
    comparisons = []
    for left,right in [('stationary','equation'),('curve','equation'),('curve','stationary')]:
        residual = normal(a-b for a,b in zip_longest(laws[left],laws[right],fillvalue=0))
        comparisons.append(dict(left=left,right=right,residual=list(map(str,residual)),
                                identity=not any(residual)))
    # Polynomial velocity is locally Lipschitz. Reaching a zero of P at
    # finite x forces a constant solution by local uniqueness.
    if finite_boundary_values is None:
        finite_boundary_values = []
    if not isinstance(finite_boundary_values,list) or len(finite_boundary_values)>2:
        raise ValueError("supply at most two finite endpoint values")
    impossible = [str(y) for y in map(rational,finite_boundary_values) if evaluate(velocity,y)==0]
    conflict = bool(impossible) or any(not r['identity'] for r in comparisons)
    return dict(input=dict(equation=equation,potential=potential,curve=curve,
                           finite_boundary_values=finite_boundary_values),
                laws={key:list(map(str,value)) for key,value in laws.items()},
                comparisons=comparisons,unreachableFiniteValues=impossible,
                boundaryStatus='INCOMPATIBLE' if impossible else 'NOT_VERIFIED',
                status='RECONCILE' if conflict else 'NO_IDENTITY_CONFLICT',
                scientificStatus='UNVERIFIED',
                scope='Conditional on supplied transcriptions and first-order curve law. Stationarity is necessary only. No minimum, existence, finite boundary fit or empirical validation inferred.')


if __name__=='__main__':
    print(json.dumps(audit(**json.load(sys.stdin)),indent=2))

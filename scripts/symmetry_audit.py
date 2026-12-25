"""Recheck mathematical assumptions in development examples with exact arithmetic."""
from fractions import Fraction as Q
from itertools import combinations_with_replacement
import json

# Apply substitutions to (a1,a2,a3,a4). Output convention E=(a1-a3,a2-a4).
TURN = ((1, 2, 3, 0), ((0, 1), (-1, 0)))
MIRROR = ((0, 3, 2, 1), ((1, 0), (0, -1)))


def rank(rows):
    basis = {}
    for row in rows:
        work = list(map(Q, row))
        for j, value in enumerate(work):
            if not value:
                continue
            if j not in basis:
                basis[j] = [x/value for x in work]
                break
            for k, x in enumerate(basis[j]):
                work[k] -= value*x
    return len(basis)


def dimensions(degree, generators):
    """Dimension of homogeneous real polynomial vector maps obeying each action."""
    if type(degree) is not int or not 0 <= degree <= 3:
        raise ValueError("only degrees 0 to 3")
    terms = list(combinations_with_replacement(range(4), degree))
    size = len(terms)
    equations = []
    for perm, matrix in generators:
        if sorted(perm) != list(range(4)) or len(matrix) != 2 or any(len(r) != 2 for r in matrix):
            raise ValueError("invalid generator")
        # Coefficients of f(g x) - g f(x) for every output and monomial.
        for i, row in enumerate(matrix):
            for j, term in enumerate(terms):
                dest = terms.index(tuple(sorted(perm[k] for k in term)))
                eq = [0]*(2*size)
                eq[i*size+j] = 1
                for k, weight in enumerate(row):
                    eq[k*size+dest] -= weight
                equations.append(eq)
    return 2*size - rank(equations)


def reflected_term(features):
    a, b, c, d = features
    s = a-b+c-d
    return (s*(b-d), s*(a-c))


def step(q, p, h):
    """Kick-drift-kick for H=(p²+q²)/2, h in oscillator time units."""
    mid = p-Q(h)*q/2
    q1 = q+Q(h)*mid
    return q1, mid-Q(h)*q1/2


def oscillator(h):
    q, p = step(1, 0, h)
    b, d = step(0, 1, h)
    return dict(h=str(h), state=[str(q), str(p)], determinant=str(q*d-b*p),
                initial="1/2", energy=str((p*p+q*q)/2),
                modifiedChange=str((p*p+(1-Q(h)**2/4)*(q*q-1))/2))


def grid(n, corrected):
    if type(n) is not int or n <= 0:
        raise ValueError("invalid grid")
    points = [(i, j) for i in range(n) for j in range(n)]
    images = [(j, n-i-int(corrected)) for i, j in points]
    outside = len(set(images)-set(points))
    if outside:
        return dict(outside=outside, fourthPowerIdentity=None)
    rotate = dict(zip(points, images))
    return dict(outside=0, fourthPowerIdentity=all(rotate[rotate[rotate[rotate[x]]]] == x for x in points))


def report():
    point = (1, 0, 0, 0)
    x, y = reflected_term(point)
    parts = [12312, 736, 718, 1254, 1272]
    return dict(scope="Examples and conditional counterexamples for catalogue 737 v6. No performance inference.",
                zeroBased=[dict(n=n, printed=grid(n, False), corrected=grid(n, True)) for n in range(1, 11)],
                dimensions={k: [dimensions(d, gens) for d in (1, 2)]
                            for k, gens in [("quarterTurn", [TURN]), ("withMirror", [TURN, MIRROR])]},
                mirror=dict(input=point, transformedInputOutput=reflected_term(tuple(point[i] for i in MIRROR[0])),
                            transformedOutput=[x, -y]),
                table23=dict(parts=parts, sum=sum(parts), table=16292, prose=16712),
                oscillator=[oscillator(Q(1, k)) for k in (1, 2, 4, 8, 16)])


if __name__ == "__main__":
    print(json.dumps(report(), indent=2))

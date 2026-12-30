"""Fitted menswear blocks for Ava.

Work on a unit dress form. The radius is the allowance for each successive
layer. At runtime the rig maps the dress form to the actual avatar before
applying the allowance. All front panels use the same grain coordinates.
"""

from math import asin, cos, exp, pi, sin, sqrt, tau

def shoulder(angle):
    return asin(-.301 - .05 * cos(angle) + .158 * sin(angle) ** 2)


def collar_anchors():
    # Keep one vertex per meridian from the highest edge of the rolled seam.
    for i in range(88):
        alpha = tau * i / 88
        phi = shoulder(alpha) + .009
        yield cos(phi) * sin(alpha), sin(phi), cos(phi) * cos(alpha)


def front(x, y, rise):
    z = sqrt(1 - x * x - y * y)
    return tuple(c * (1 + rise) for c in (x, y, z))


def sample(path, t):
    cursor = t * (len(path) - 1)
    i = min(int(cursor), len(path) - 2)
    return tuple(a + (b - a) * (cursor - i) for a, b in zip(path[i], path[i + 1]))


class Pattern:
    def __init__(self, emit, label):
        self.emit = emit
        self.label = label
        self.panels = {}

    def mesh(self, cloth, across, down, surface, wrap=False):
        points, faces, weave = self.panels.setdefault(cloth, ([], [], []))
        start = len(points)
        width = across if wrap else across + 1
        for row in range(down + 1):
            for col in range(width):
                points.append(surface(col / across, row / down))
                weave.append((col / across, row / down))
        for row in range(down):
            for col in range(across):
                a = start + width * row + col
                b = start + width * row + (col + 1) % width
                faces.append((a, b, b + width, a + width))

    def finish(self):
        for cloth, (points, faces, weave) in self.panels.items():
            self.emit(self.label + '_' + cloth, cloth, points, faces, weave)

    def shell(self):
        # The collar seam returns into the mannequin rather than ending
        # on an open horizontal edge. A pair of shallow darts shapes the front.
        def drape(u, v):
            angle = tau * u
            neckline = shoulder(angle)
            step = round(v * 27)
            if step < 4:
                offset, ease = [(-.004, -.028), (.009, .008), (.007, .023), (-.01, .032)][step]
                latitude = neckline + offset
            else:
                t = (step - 3) / 24
                latitude = (neckline - .01) * (1 - t) - pi * t * .5
                fold = 4 * sin(angle) + .45 * sin(2 * latitude)
                darts = exp(-105 * (abs(sin(angle)) - .68 - .13 * t) ** 2)
                ease = .028 + (.011 * sin(fold * 3) - .009 * darts) * sin(t * pi)
            ease += .016 * sin(angle) ** 4 * exp(-12 * (latitude - neckline) ** 2)
            radius = (1 + ease) * cos(latitude)
            return radius * sin(angle), (1 + ease) * sin(latitude), radius * cos(angle)
        self.mesh('Shell', 88, 27, drape, True)

    def panel(self, cloth, left, right, rise, puff=.008, side=1, across=6, down=12):
        def surface(u, v):
            a, b = sample(left, v), sample(right, v)
            x, y = (s + u * (t - s) for s, t in zip(a, b))
            edge = min(u, v, 1 - u, 1 - v)
            height = rise + puff * sin(pi * u) * (.55 + .45 * sin(pi * v))
            height -= min(.008, puff) * exp(-edge * 29)
            return front(side * x, y, height)
        self.mesh(cloth, across, down, surface)

    def stud(self, x, y, radius, cloth, rise):
        def dome(u, v):
            theta = u * tau
            radial, lift = [(1, -.007), (1, .003), (.82, .012), (.65, .006), (.01, .009)][round(v * 4)]
            return front(x + radius * radial * cos(theta), y + radius * radial * sin(theta), rise + lift)
        self.mesh(cloth, 16, 4, dome, True)

    def shirt(self):
        self.panel('Poplin', [(-.345, -.300), (-.22, -.528), (-.016, -.78)],
                   [(.345, -.300), (.22, -.528), (.016, -.78)], .043, .01, across=14)
        for side in (-1, 1):
            self.panel('Fold', [(.012, -.335), (.136, -.462), (.177, -.503)],
                       [(.332, -.302), (.215, -.459), (.181, -.505)], .056, .005, side)
            self.panel('Collar', [(.036, -.326), (.115, -.418), (.168, -.478)],
                       [(.332, -.296), (.226, -.447), (.174, -.479)], .071, .016, side)
        for y in (-.58, -.668):
            self.stud(0, y, .021, 'Onyx', .064)

    def oxford(self):
        # The opening ends inside the peaks. Turn both tails down under the
        # lapels and follow the rolled neckline instead of cutting straight.
        def bib(u, v):
            half_width, y = sample([(.282, -.354), (.213, -.500), (.121, -.631), (.022, -.719)], v)
            x = (2 * u - 1) * half_width
            y += .18 * x * x * (1 - v)
            tuck = max(0., (v - .88) / .12)
            return front(x, y, .044 + .006 * sin(pi * u) - .035 * tuck)
        self.mesh('Oxford', 20, 21, bib)
        for side in (-1, 1):
            self.panel('Fold', [(.038, -.362), (.108, -.449), (.155, -.490)],
                       [(.258, -.344), (.216, -.430), (.165, -.492)], .057, .005, side)
            self.panel('Collar', [(.035, -.352), (.097, -.418), (.149, -.468)],
                       [(.256, -.337), (.207, -.414), (.162, -.475)], .069, .010, side)
        self.panel('Wine', [(-.033, -.412), (-.061, -.585), (-.053, -.642), (0, -.690)],
                   [(.033, -.412), (.061, -.585), (.053, -.642), (0, -.690)], .065, .010)
        self.panel('Wine', [(-.076, -.358), (-.065, -.394), (-.032, -.429)],
                   [(.076, -.358), (.065, -.394), (.032, -.429)], .087, .011, down=6)
        self.panel('Gold', [(-.047, -.527), (-.047, -.541)],
                   [(.047, -.520), (.047, -.534)], .083, .003, down=2)

    def butterfly(self):
        # Two pleats meeting under the central knot, with rolled outer tips.
        for side in (-1, 1):
            def wing(u, v):
                t = 2 * v - 1
                x = .02 + .195 * u - .019 * t * t * u ** 4
                y = -.423 + (.035 + .054 * u ** .7) * t + .009 * u
                fold = .021 * cos(2 * pi * t + .36) * (1 - u)
                puff = .033 * sin(u * pi) + .011 * cos(t * pi)
                return front(side * x, y, .129 + fold + puff)
            self.mesh('Silk', 10, 12, wing)
        self.panel('Knot', [(-.037, -.369), (-.053, -.42), (-.043, -.473)],
                   [(.037, -.369), (.053, -.42), (.043, -.473)], .179, .017, down=8)

    def pocket(self, cloth, x, y):
        self.panel('Collar', [(x + .025, y + .048), (x + .014, y)],
                   [(x + .203, y + .081), (x + .21, y + .029)], .059, .005, down=3)
        self.panel(cloth, [(x, y + .009), (x, y - .025)],
                   [(x + .224, y + .046), (x + .224, y + .012)], .075, .008, down=4)

    def shawl(self, cloth, broad=False):
        for side in (-1, 1):
            def roll(u, v):
                bow = sin(v * pi)
                x = .283 * (1 - v) + .037 * bow
                x += u * (.181 * (1 - v) + (.226 if broad else .154) * bow)
                y = -.283 - .49 * v - .019 * u + .07 * bow * u
                piping = .013 * exp(-340 * (u - .85) ** 2) - .009 * exp(-480 * (u - .75) ** 2)
                fold = .027 * sin(pi * u) + piping - .008 * cos(tau * v)
                return front(side * x, y, .075 + fold)
            self.mesh(cloth, 18, 19, roll)

    def peaks(self):
        for side in (-1, 1):
            self.panel('Flannel', [(.285, -.293), (.235, -.399), (.181, -.523)],
                       [(.444, -.247), (.535, -.33), (.37, -.43)], .064, .018, side)
            self.panel('Serge', [(.247, -.382), (.187, -.50), (.096, -.631), (.004, -.741)],
                       [(.618, -.199), (.493, -.449), (.24, -.621), (.012, -.757)],
                       .078, .021, side, across=9, down=15)
            for x, y in ((.319, -.64), (.248, -.743)):
                self.stud(side * x, y, .033, 'Gold', .049)

    def knit(self):
        # The folded roll-neck has its own rib direction and a raised lip.
        self.panel('Rib', [(-.302, -.285), (-.242, -.57), (-.008, -.80)],
                   [(.302, -.285), (.242, -.57), (.008, -.80)], .045, .008, across=24)
        def band(u, v):
            x = (u - .5) * .571
            y = -.285 - .13 * v + .321 * x ** 2
            rise = .061 + .013 * sin(pi * v) + .007 * cos(tau * v * 1.4)
            return front(x, y, rise)
        self.mesh('Rib', 28, 8, band)
        self.shawl('Cashmere', True)
        self.stud(.104, -.767, .030, 'Horn', .049)
        self.panel('Gold', [(.436, -.388), (.391, -.474)],
                   [(.448, -.389), (.402, -.475)], .121, .003, across=2, down=3)
        self.stud(.444, -.391, .027, 'Gold', .125)


def patterns(emit):
    block = Pattern(emit, 'Block')
    block.shell()
    block.finish()
    dinner = Pattern(emit, 'Velvet')
    dinner.shirt()
    dinner.shawl('Satin')
    dinner.butterfly()
    dinner.pocket('Emerald', .477, -.514)
    dinner.finish()
    blazer = Pattern(emit, 'Naval')
    blazer.oxford()
    blazer.peaks()
    blazer.pocket('Flannel', .478, -.503)
    blazer.finish()
    coat = Pattern(emit, 'Camel')
    coat.knit()
    coat.finish()

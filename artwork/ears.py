"""Soft pinnae. The cross-section goes all the way around the rolled rim.
The first UV coordinate describes the profile, the second is a skin weight.
Both are authored on the mesh so the pinna can flex without moving its foot.
"""

from math import cos, sin, tau


def triangle(samples):
    # Right ear in local space, with the socket at the origin.
    arcs = [
        ((-.264, .135), (-.235, .442), (.056, .758), (.221, .836)),
        ((.221, .836), (.344, .887), (.363, .800), (.363, .648)),
        ((.363, .648), (.368, .368), (.323, .101), (.169, .035)),
        ((.169, .035), (-.021, -.049), (-.266, -.006), (-.264, .135)),
    ]
    for arc in arcs:
        for i in range(samples):
            t = i / samples
            u = 1 - t
            weights = (u ** 3, 3 * t * u * u, 3 * t * t * u, t ** 3)
            yield tuple(sum(p[axis] * w for p, w in zip(arc, weights)) for axis in (0, 1))


def ears(emit):
    for kitten in (True, False):
        count = 40
        outline = list(triangle(count // 4)) if kitten else [
            (.31 * cos(tau * i / count), .35 - .36 * sin(tau * i / count))
            for i in range(count)
        ]
        center = (.102, .438) if kitten else (0, .35)
        # From the back of the bowl to the pink well. A single welded
        # surface replaces separate discs for the shell, rim and lining.
        profile = [
            (0, -.188, .0), (.42, -.177, .0), (.75, -.136, .0),
            (.9, -.086, .02), (.975, -.028, .07), (1, .031, .11),
            (.984, .092, .18), (.935, .145, .24), (.867, .177, .30),
            (.788, .19, .37), (.714, .187, .44), (.658, .169, .51),
            (.607, .139, .60), (.54, .109, .68), (.446, .091, .75),
            (.31, .088, .82), (.167, .096, .9), (0, .109, 1),
        ]
        verts, uvs, faces = [], [], []
        previous = []
        for ratio, z, band in profile:
            ring = []
            for x, y in (outline if ratio else [center]):
                px = center[0] + (x - center[0]) * ratio
                py = center[1] + (y - center[1]) * ratio
                # A shallow cup curves in toward the face at its outer edge.
                pz = z + .19 * px - .16 * (py - .4) ** 2
                ring.append(len(verts))
                verts.append((px, py, pz))
                weight = max(0, min(1, (py - .245) / .60))
                uvs.append((band, weight * weight * (3 - 2 * weight)))
            if previous:
                for i in range(count):
                    j = (i + 1) % count
                    if len(previous) == 1:
                        faces.append((previous[0], ring[i], ring[j]))
                    elif len(ring) == 1:
                        faces.append((previous[i], ring[0], previous[j]))
                    else:
                        faces.append((previous[i], ring[i], ring[j], previous[j]))
            previous = ring
        emit('Pinna' if kitten else 'RoundEar', 'Suede', verts, faces, uvs)

"""Rebuild Ava's wardrobe in Blender 5 and export its small, offline GLB."""

import sys
from math import radians
from pathlib import Path

import bmesh
import bpy
from mathutils import Vector

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from ears import ears
from patterns import collar_anchors, patterns


# sRGB swatches are converted to linear once. The glTF carries the same dyes
# as the editable dress forms, including the lining and hardware.
SWATCHES = {
    'Suede': 'C38BF6', 'Shell': '143D35', 'Emerald': '27544A',
    'Satin': '2A3B39', 'Silk': '16161D', 'Knot': '303039', 'Onyx': '201D24',
    'Poplin': 'E9E6DE', 'Collar': 'FFFCF5', 'Gold': 'E3AC58',
    'Serge': '30476A', 'Flannel': '253952', 'Marine': '162A4B', 'Wine': '902844',
    'Rib': '2B2525', 'Horn': '472E25', 'Cashmere': 'DFAC77', 'Twill': 'AD7145',
    'Porcelain': 'BDC6D1', 'Oxford': 'D0E0EF', 'Fold': 'AFA69D',
}
materials = {}
objects = {}


def linear(rgb):
    return [((value / 255 + .055) / 1.055) ** 2.4 for value in bytes.fromhex(rgb)] + [1]


def material(name):
    if name not in materials:
        m = bpy.data.materials.new(name)
        m.diffuse_color = linear(SWATCHES[name])
        m.metallic = .72 if name == 'Gold' else 0
        m.roughness = .28 if name in ('Gold', 'Horn', 'Satin', 'Silk') else .71
        shader = m.node_tree.nodes.get('Principled BSDF')
        shader.inputs['Base Color'].default_value = m.diffuse_color
        shader.inputs['Metallic'].default_value = m.metallic
        shader.inputs['Roughness'].default_value = m.roughness
        materials[name] = m
    return materials[name]


def emit(label, cloth, vertices, faces, weights):
    data = bpy.data.meshes.new(label)
    data.from_pydata([(x, -z, y) for x, y, z in vertices], [], faces)
    data.update()
    bm = bmesh.new()
    bm.from_mesh(data)
    # Preserve the pinna weights and panel coordinates on face corners.
    pinna = cloth == 'Suede'
    uv = bm.loops.layers.uv.new('Flex' if pinna else 'Grain')
    for face in bm.faces:
        for loop in face.loops:
            u, v = weights[loop.vert.index]
            loop[uv].uv = (u, 1 - v)
    if pinna:
        bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
        assert all(e.is_manifold for e in bm.edges)
        assert bm.calc_volume() > .001
    else:
        bmesh.ops.remove_doubles(bm, verts=list(bm.verts), dist=.00001)
        bm.normal_update()
        for face in bm.faces:
            if face.normal.dot(face.calc_center_median()) < 0:
                face.normal_flip()
    for face in bm.faces:
        face.smooth = True
    bm.to_mesh(data)
    bm.free()
    data.update()
    assert not data.validate(verbose=True), label
    data.materials.append(material(cloth))
    obj = bpy.data.objects.new(label, data)
    bpy.context.scene.collection.objects.link(obj)
    objects[label] = obj


def dress_forms():
    # Keep one shared block in the GLB and show all three finished samples
    # side by side in the working scene, without exporting the mannequins.
    for i, (style, fabric) in enumerate([('Velvet', 'Shell'), ('Naval', 'Marine'), ('Camel', 'Twill')]):
        x = (i - 1) * 2.55
        collection = bpy.data.collections.new(style)
        bpy.context.scene.collection.children.link(collection)
        body = objects['Block_Shell']
        if i:
            body = body.copy()
            body.data = body.data.copy()
            body.data.materials[0] = material(fabric)
        pieces = [body] + [o for k, o in objects.items() if k.startswith(style + '_')]
        bpy.ops.mesh.primitive_uv_sphere_add(segments=72, ring_count=48)
        form = bpy.context.object
        form.name = style + ' dress form'
        form.data.materials.append(material('Porcelain'))
        for p in form.data.polygons:
            p.use_smooth = True
        pieces.append(form)
        for obj in pieces:
            for old in list(obj.users_collection):
                old.objects.unlink(obj)
            collection.objects.link(obj)
            obj.location.x = x
    for i, label in enumerate(('Pinna', 'RoundEar')):
        obj = objects[label]
        obj.location = (-1.1 + 1.9 * i, 0, 1.45)
        other = obj.copy()
        bpy.context.scene.collection.objects.link(other)
        other.location.x += .87
        other.rotation_euler.z = radians(64)
    for name, dye in materials.items():
        # Add a microscopic warp/weft bump for close-up inspection in Blender.
        if name in ('Porcelain', 'Gold', 'Onyx', 'Horn'):
            continue
        tree = dye.node_tree
        source = tree.nodes.new('ShaderNodeTexNoise')
        source.inputs['Scale'].default_value = 183
        source.location = (-700, -250)
        bump = tree.nodes.new('ShaderNodeBump')
        bump.location = (-410, -225)
        bump.inputs['Strength'].default_value = .18
        bump.inputs['Distance'].default_value = .015
        tree.links.new(source.outputs['Fac'], bump.inputs['Height'])
        tree.links.new(bump.outputs['Normal'], tree.nodes['Principled BSDF'].inputs['Normal'])
    scene = bpy.context.scene
    bpy.ops.object.camera_add(location=(0, -11, 1.4))
    scene.camera = bpy.context.object
    scene.camera.rotation_euler = (Vector((0, 0, .66)) - scene.camera.location).to_track_quat('-Z', 'Y').to_euler()
    scene.camera.data.type = 'ORTHO'
    scene.camera.data.ortho_scale = 8.15
    for location, power in [((-4, -5, 6), 920), ((4, -4, 1), 390), ((0, 3, 5), 1130)]:
        bpy.ops.object.light_add(type='AREA', location=location)
        light = bpy.context.object
        light.rotation_euler = (-light.location).to_track_quat('-Z', 'Y').to_euler()
        light.data.energy = power
        light.data.shape = 'DISK'
        light.data.size = 4
    scene.render.resolution_x = 1600
    scene.render.resolution_y = 840
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 12
    scene.render.film_transparent = True
    for area in bpy.context.screen.areas:
        if area.type == 'VIEW_3D':
            space = area.spaces.active
            space.region_3d.view_perspective = 'CAMERA'
            space.overlay.show_overlays = False
            space.shading.color_type = 'MATERIAL'
    bpy.ops.object.select_all(action='DESELECT')


def build():
    if not bpy.app.background:
        raise RuntimeError('Run in a new background Blender process with --factory-startup.')
    bpy.ops.wm.read_factory_settings(use_empty=True)
    ears(emit)
    patterns(emit)
    objects['Block_Shell']['neckline'] = [v for point in collar_anchors() for v in point]
    result = bpy.ops.export_scene.gltf(
        filepath=str(HERE.parent / 'assets' / 'tailoring.glb'), export_format='GLB',
        export_animations=False, export_normals=False, export_texcoords=True,
        export_extras=True, export_yup=True, export_materials='EXPORT',
    )
    assert 'FINISHED' in result
    print('Ava tailoring:', len(objects), 'pieces,', sum(len(o.data.vertices) for o in objects.values()), 'vertices')
    dress_forms()
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(HERE / 'Ava-Tailoring.blend'), compress=True)


if __name__ == '__main__':
    build()

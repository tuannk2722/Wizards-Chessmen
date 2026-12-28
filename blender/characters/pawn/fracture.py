"""Closed cells, cut in millimetres. Layer 0 is the first to break."""

import bmesh
import bpy
from mathutils import Vector


def split(mesh, point, axis):
    origin, normal = Vector(point), Vector(axis).normalized()
    halves = []
    for sign in (1, -1):
        bm = mesh.copy()
        bmesh.ops.bisect_plane(
            bm,
            geom=[*bm.verts, *bm.edges, *bm.faces],
            plane_co=origin,
            plane_no=normal * sign,
            dist=1e-6,
            clear_outer=True,
        )
        rim = [e for e in bm.edges if e.is_boundary]
        if not rim:
            raise ValueError("Empty fracture")
        for face in bmesh.ops.holes_fill(bm, edges=rim)["faces"]:
            face.material_index = 1
            face.smooth = False
        bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
        if any(not e.is_manifold for e in bm.edges):
            raise ValueError("Open shard")
        halves.append(bm)
    mesh.free()
    return halves


def pieces(obj, height):
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bmesh.ops.scale(bm, vec=(1000,) * 3, verts=list(bm.verts))
    volume = bm.calc_volume()
    low, top = split(bm, (0, 0, height * 0.68), (0.21, -0.17, 1))
    foot, body = split(low, (0, 0, height * 0.33), (-0.17, 0.23, 1))
    total = 0
    for i, slab in enumerate([top, body, foot]):
        origin = (1 - i, i - 1, height * (5 - 2 * i) / 6)
        left, right = split(slab, origin, (1, 0.32 * (-1) ** i, 0.13))
        for j, half in enumerate([left, right]):
            for k, part in enumerate(
                split(half, origin, (-0.23 * (-1) ** i, 1, 0.22 * (-1) ** j))
            ):
                bmesh.ops.triangulate(part, faces=list(part.faces))
                part.normal_update()
                total += part.calc_volume()
                # Split UVs at the fresh rock, leaving interpolated skin UVs intact.
                uv = part.loops.layers.uv.verify()
                for f in part.faces:
                    if f.material_index:
                        a, b = sorted(range(3), key=lambda n: abs(f.normal[n]))[:2]
                        for loop in f.loops:
                            p = loop.vert.co
                            loop[uv].uv = (0.5 + p[a] / 200, 0.5 + p[b] / 200)
                name = f"Chip_{i}{j}{k}"
                mesh = bpy.data.meshes.new(name)
                center = sum((v.co for v in part.verts), Vector()) / len(part.verts)
                for v in part.verts:
                    v.co = (v.co - center) * 0.001
                part.to_mesh(mesh)
                part.free()
                chip = bpy.data.objects.new(name, mesh)
                bpy.context.scene.collection.objects.link(chip)
                chip.location = center * 0.001
                for mat in obj.data.materials:
                    mesh.materials.append(mat)
                yield chip
    if abs(total - volume) > volume * 1e-5:
        raise ValueError((total, volume))
    print("Volume mm3", volume, total, flush=True)


def material(name, rgb, rough):
    mat = bpy.data.materials.new(name)
    shader = mat.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (*rgb, 1)
    shader.inputs["Roughness"].default_value = rough
    return mat


def fracture(obj, dest, export):
    fresh = material("Fresh", (0.99, 0.83, 0.62), 0.94)
    obj.data.materials.append(fresh)
    chips = list(pieces(obj, obj.dimensions.z * 1000))
    export(dest / "chips.glb", chips)
    # A plain gauge for other contact heights, never resize the pawn.
    bpy.ops.mesh.primitive_cube_add(size=1)
    block = bpy.context.object
    block.name = "Gauge"
    block.dimensions = (0.028, 0.022, 0.059)
    block.location.z = 0.0295
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    block.data.materials.append(material("Stone", (0.38, 0.33, 0.26), 0.78))
    block.data.materials.append(fresh)
    for chip in chips:
        chip.name = "Rock" + chip.name
    fragments = list(pieces(block, 59))
    export(dest / "gauge.glb", [block, *fragments])

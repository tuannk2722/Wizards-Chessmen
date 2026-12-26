"""Transfer the supplied equine actions in anatomical space, in millimetres."""

import itertools
from math import atan2, degrees, pi, sin

import bpy
import numpy as np
from characters.knight.lance import turn, weights
from characters.knight.proportions import ramp
from characters.knight.rig import BODY, ROOT, legs
from mathutils import Quaternion, Vector
from pipeline.geometry.inspect_mesh import positions
from pipeline.sources import verify

SOURCE = "8b40c54a8d692fac70c62854c2d6048daa2ab28a134318f6569fba749c71c73a"
CLIPS = {
    "K01_Paw_Ground": ("Paw_Ground", 0, 48),
    "K02_Rear": ("Rear", 1, 88),
    "K03_Fence_Jump": ("Fence_Jump", 0, 84),
    "K04_Kick": ("Kick", 1, 39),
    "K05_Rear": ("Rear", 1, 88),
    "Mane_Toss": ("Mane_Toss", 0, 66),
}
TURN = 54
V = Vector
ZERO = V((0, 0, 0))


def reference(path):
    verify(path, SOURCE)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.fps = 30
    bpy.ops.import_scene.gltf(filepath=str(path), bone_heuristic="BLENDER")
    rig = scene.objects["Armature"]
    if len(rig.data.bones) != 56 or len(bpy.data.actions) != 22:
        raise ValueError("Unexpected horse rig")
    rig.animation_data.use_nla = False
    rest = {b.name: b.head_local.copy() for b in rig.data.bones}
    samples = {}
    for name, start, end in [*dict.fromkeys(CLIPS.values()), ("Turn_Left", 1, 140)]:
        action = bpy.data.actions[name]
        if tuple(action.frame_range) != (start, end):
            raise ValueError(name)
        rig.animation_data.action = action
        for frame in range(start, end + 1):
            scene.frame_set(frame)
            points = {b.name: b.head.copy() for b in rig.pose.bones}
            delta = {
                b.name: (b.matrix @ b.bone.matrix_local.inverted()).to_quaternion()
                for b in rig.pose.bones
            }
            samples[name, frame] = (points, delta)
    return rest, samples


def smooth(t, a, b):
    u = min(1, max(0, (t - a) / (b - a)))
    return u * u * (3 - 2 * u)


def pulse(t, a, b, c):
    return smooth(t, a, b) * smooth(t, c, b)


def prepare(rig):
    """Keep the mounted IK controls. Articulate the lock and the poll."""
    horse = bpy.data.objects["horse"]
    bpy.context.view_layer.objects.active = rig
    rig.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    bones = rig.data.edit_bones
    neck = bones["HorseNeck"]
    neck.head = V((-1.3, -9.8, 38)) * 0.001
    neck.tail = V((-1.3, -14, 46)) * 0.001
    poll = bones.new("Poll")
    poll.head = neck.tail
    poll.tail = V((-1.3, -20, 52)) * 0.001
    poll.parent = neck
    head = bones["HorseHead"]
    head.head = poll.tail
    head.parent = poll
    tail = bones["Tail"]
    tail.head = V((-1.3, 22.5, 30)) * 0.001
    tail.tail = V((-0.4, 24.7, 22)) * 0.001
    for name, point in [("TailMid", (-1, 25, 16)), ("TailTip", (-1.9, 26, 10.8))]:
        child = bones.new(name)
        child.head = tail.tail
        child.tail = V(point) * 0.001
        child.parent = tail
        tail = child
    bpy.ops.object.mode_set(mode="OBJECT")
    for n in ("Poll", "TailMid", "TailTip"):
        rig.data.collections["Mount"].assign(rig.data.bones[n])
    p = positions(horse).astype(float) * 1000
    x, y, z = p.T
    # Preserve the original topology-derived separation of tail and hind legs.
    tail_index = horse.vertex_groups["Tail"].index
    hair = np.array(
        [
            next((g.weight for g in v.groups if g.group == tail_index), 0)
            for v in horse.data.vertices
        ]
    )
    sel = np.flatnonzero(hair > 0)
    mid = hair * ramp(z, 25, 19)
    tip = mid * ramp(z, 19, 13)
    weights(
        horse,
        sel,
        {
            n: w[sel]
            for n, w in {
                BODY: 1 - hair,
                "Tail": hair - mid,
                "TailMid": mid - tip,
                "TailTip": tip,
            }.items()
        },
    )
    # Bridle and carved muzzle turn together, taper towards the chest.
    sel = np.flatnonzero((y < 0) & (z > 30))
    y, z = y[sel], z[sel]
    neck = ramp(-y, 4, 13) * ramp(z - 0.65 * (y + 10), 33, 45)
    poll = neck * ramp(-y + 0.35 * (z - 46), 11, 19)
    head = poll * ramp(-y - 0.28 * (z - 50), 16, 22)
    weights(
        horse,
        sel,
        {
            BODY: 1 - neck,
            "HorseNeck": neck - poll,
            "Poll": poll - head,
            "HorseHead": head,
        },
    )
    # Localize the four roots above the belly and below the rigid caparison.
    for key, *_, bend in legs():
        side = (x + 1.3) * (1 if key.endswith("L") else -1)
        region = (side > 0) & (p[:, 1] * bend > 0) & (p[:, 2] < 28) & (hair == 0)
        sel = np.flatnonzero(region)
        h = p[sel, 2]
        width = np.abs(p[sel, 1] - (-11.5 if bend < 0 else 18.4))
        socket = ramp(width, 7, 3.4) * ramp(side[sel], 0, 2.2)
        socket = 1 - (1 - socket) * ramp(h, 13, 17)
        limb = ramp(h, 27, 17) * socket
        lower = limb * ramp(h, 19, 12)
        hoof = lower * ramp(h, 9, 4)
        weights(
            horse,
            sel,
            {
                BODY: 1 - limb,
                "Upper" + key: limb - lower,
                "Lower" + key: lower - hoof,
                "Hoof" + key: hoof,
            },
        )
    soles = {}
    for key, *_, bend in legs():
        mask = (
            ((x + 1.3) * (1 if key.endswith("L") else -1) > 0)
            & (p[:, 1] * bend > 0)
            & (p[:, 2] < 4)
        )
        soles[key] = p[mask]
    return soles


def orientation(points, rest, a, b):
    return (rest[b] - rest[a]).rotation_difference(points[b] - points[a])


# Right-hand horse in Video Project 2, target F0 corresponds to video F10.
# Estimate heading from the changing overlap of chest and rump. Motion
# speeds up across the rear view, then slows while the forefeet brace.
def pivot(t):
    angle = 40 * smooth(t, 0, 18) + 96 * smooth(t, 9, 44) + 44 * smooth(t, 33, TURN)
    arc = sin(pi * angle / 180)
    return -angle, V((4.5 * arc, -5.0 * arc**2, 0))


# Swing start, landing, and time at the centre of the following stance.
# The outside hind steps wide first. Its partner passes under the rump.
STEPS = {
    "Hind_L": [(2, 9, 13), (15, 22, 26), (28, 35, 39), (42, 49, TURN)],
    "Hind_R": [(7, 14, 15), (21, 28, 29), (35, 42, 44), (47, 53, TURN)],
    "Fore_R": [(7, 15, 20), (23, 30, 36), (38, 46, TURN)],
    "Fore_L": [(14, 21, 24), (31, 38, 40), (46, 53, TURN)],
}


def step(t, limb, foot, landing):
    # Interpolate each footprint on the board, then return to rig space.
    yaw, travel = pivot(t)
    start, a = foot, 0
    fore = limb.startswith("Fore")
    for takeoff, touch, centre in STEPS[limb]:
        b, place = pivot(centre)
        width = 1.7 if fore else 1.6
        stance = foot + V((width if limb.endswith("L") else -width, 0, 0))
        end = place + turn(0, 0, b) @ (landing if centre == TURN else stance)
        if t <= touch:
            u = smooth(t, takeoff, touch)
            air = sin(pi * u)
            swing = turn(0, 0, a + u * (b - a) - yaw)
            local = turn(0, 0, -yaw) @ (start.lerp(end, u) - travel)
            local.y += air * (-1.8 if fore else (2 if limb.endswith("R") else -1))
            return local, swing, air * (5.5 if fore else 6)
        start, a = end, b
    # Hold the final footprint in world space until the body catches up.
    return turn(0, 0, -yaw) @ (start - travel), turn(0, 0, a - yaw), 0


def plant(samples, loop):
    """Anchor each uninterrupted stance, easing the offset in free flight."""
    offsets = {}
    for limb, series in samples.items():
        frames = sorted(series)
        first = frames[0]
        for grounded, run in itertools.groupby(
            frames, lambda t, track=series: track[t][1] <= 0.015
        ):
            if not grounded:
                continue
            times = list(run)
            anchor = series[times[len(times) // 2]][0]
            for t in times:
                offsets[limb, t] = anchor - series[t][0]
        # Contact straddling a loop boundary is one stance. Reuse the
        # opening anchor for the closing run, including its approach.
        if loop and (limb, first) in offsets:
            anchor = series[first][0] + offsets[limb, first]
            for t in reversed(frames):
                if (limb, t) not in offsets:
                    break
                offsets[limb, t] = anchor - series[t][0]
        for t in frames:
            if (limb, t) in offsets:
                continue
            delta = V((0, 0, 0))
            for side in (-1, 1):
                for d in range(1, 5):
                    other = t + side * d
                    if other < first or other > frames[-1]:
                        break
                    if series[other][1] <= 0.015:
                        delta += offsets[limb, other] * smooth(d, 5, 0)
                        break
            offsets[limb, t] = delta
    return offsets


def brace_cues(clip, t):
    # Relative to the saddle. Preserve a little shoulder lag as the horse rises.
    def brace(a, b, c, d):
        return smooth(t, a, b) * smooth(t, d, c)

    if clip in ("K02_Rear", "K05_Rear"):
        squeeze = brace(6, 20, 42, 70)
        fold = (
            12 * pulse(t, 6, 17, 29)
            + 22 * pulse(t, 14, 29, 50)
            + 4 * pulse(t, 33, 42, 53)
        )
        if clip == "K05_Rear":
            squeeze += (1 - squeeze) * brace(40, 48, 56, 70)
            fold += 6 * pulse(t, 40, 48, 54)
        return squeeze, fold, brace(9, 24, 41, 59)
    if clip == "K03_Fence_Jump":
        return (
            brace(5, 19, 34, 55),
            10 * pulse(t, 4, 14, 23)
            + 17 * pulse(t, 13, 21, 30)
            + 4 * pulse(t, 30, 37, 44),
            brace(9, 20, 29, 43),
        )
    if clip == "K04_Kick":
        return (
            brace(0, 15, 32, 55) * 0.83 + brace(35, 55, 72, 89),
            9 * pulse(t, 0, 14, 39)
            + 7 * pulse(t, 32, 48, 65)
            + 12 * pulse(t, 48, 62, 75),
            brace(3, 17, 32, 49) * 0.65 + brace(46, 61, 68, 80),
        )
    return 0, 0, 0


def solve(rig, source, soles, clip, t, samples_out=None, planted=None):
    rest, samples = source
    name, start, end = CLIPS[clip]
    kick = name == "Kick"
    f = t + start - (TURN if kick else 0)
    turning = kick and f < 1
    strike = clip == "K05_Rear"
    jump = name == "Fence_Jump"
    yaw, travel = pivot(t) if kick else (0, ZERO)
    if jump:
        travel = V((0, -60 * smooth(f, 25, 38), 0))
    if turning:
        # Turn_Left contains sideways stepping but no accumulated world yaw.
        # Extract weight transfer, tail and gaze in its bent local frame.
        src = 34 + 95 * t / TURN
        p0, d0 = samples["Turn_Left", int(src)]
        p1, d1 = samples["Turn_Left", int(src) + 1]
        alpha = src - int(src)
        p = {k: v.lerp(p1[k], alpha) for k, v in p0.items()}
        d = {k: v.slerp(d1[k], alpha) for k, v in d0.items()}
        w = smooth(t, 0, 10) * smooth(t, TURN, TURN - 12)
        neutral, nd = samples["Kick", 1]
        yaw0 = atan2((p["spine_4"] - p["hips"]).x, -(p["spine_4"] - p["hips"]).y)
        local = turn(0, 0, -degrees(yaw0))
        p = {
            k: neutral[k].lerp(p["hips"] + local @ (v - p["hips"]), w)
            for k, v in p.items()
        }
        d = {k: nd[k].slerp(local @ q, w) for k, q in d.items()}
    else:
        p, d = samples[name, f]
    bones = rig.data.bones

    def origin(n):
        return bones[n].head_local * 1000

    pose = {}

    def key(n, q, loc=ZERO):
        local = bones[n].matrix_local.to_quaternion()
        pose[n] = (local.inverted() @ q @ local, local.inverted() @ loc * 0.001)

    key(ROOT, turn(0, 0, yaw), travel)
    body = orientation(p, rest, "hips", "spine_4")
    pitch = degrees(body.to_euler().x)
    hip = V((-1.3, 16, 35))
    shift = (p["hips"] - rest["hips"]) * 26
    if turning:
        shift.x += 1.1 * (
            pulse(t, 1, 9, 18) - pulse(t, 18, 26, 35) + pulse(t, 35, 43, 53)
        )
        shift.z -= 1.5 * pulse(t, 38, 48, TURN)
    if strike:
        shift.y -= 5.8 * pulse(f, 47, 55, 74)
        shift.z -= 1.3 * pulse(f, 61, 66, 73)

    def mount(pt):
        return hip + shift + body @ (pt - hip)

    key(BODY, body, mount(origin(BODY)) - origin(BODY))
    neck = orientation(p, rest, "spine_4", "spine_6")
    poll = orientation(p, rest, "spine_5", "head")
    head = d["head"]
    if turning:
        gaze = -19 * pulse(t, 0, 10, 32) + 10 * pulse(t, 22, 34, 52)
        neck = turn(0, 0, 0.36 * gaze) @ body.slerp(neck, 0.21)
        poll = turn(0, 0, 0.75 * gaze) @ body.slerp(poll, 0.21)
        head = turn(0, 0, gaze) @ body.slerp(head, 0.21)
    key("HorseNeck", body.inverted() @ neck)
    key("Poll", neck.inverted() @ poll)
    key("HorseHead", poll.inverted() @ head)
    previous = body
    for n, a, b in [
        ("Tail", "tail_1", "tail_2"),
        ("TailMid", "tail_2", "tail_3"),
        ("TailTip", "tail_3", "tail_leaf"),
    ]:
        direction = (p[b] - p[a]).normalized()
        # The reference bind tail is horizontal. The carving already hangs.
        q = V((0, 0, -1)).rotation_difference(direction)
        # Follow the combed-down root of the carving, leave room for the kick.
        q = Quaternion().slerp(q, {"Tail": 0.38, "TailMid": 0.79, "TailTip": 1}[n])
        if turning:
            lag = {"Tail": 0, "TailMid": 3, "TailTip": 5}[n]
            recoil = pulse(t, 28 + lag, 40 + lag, TURN)
            # The tail trails the turning rump before crossing the centreline.
            sweep = smooth(t, 0, 12 + lag) * smooth(t, 37 + lag, 20 + lag)
            base = q.slerp(Quaternion(), 0.9 * smooth(t, 0, 11) * smooth(t, TURN, 42))
            q = turn(35 * sweep + 24 * recoil, 78 * sweep - 21 * recoil) @ base
        if kick and not turning:
            q = turn(71 * pulse(f, 11, 21, 29)) @ q
        if jump:
            q = turn(25 * pulse(f, 24, 35, 45)) @ q
        key(n, previous.inverted() @ q)
        previous = q

    for limb, *_, bend in legs():
        side = limb[-1].lower()
        fore = bend < 0
        prefix = "front_leg_" if fore else "back_leg_"
        leaf = prefix + "leaf_" + side
        ankle = prefix + ("ankle_" if fore else "foot_") + side
        upper = "Upper" + limb
        base = origin(upper)
        foot = origin("Hoof" + limb)
        offset = p[leaf] - rest[leaf]
        lift = max(0, offset.z - 0.012) * 24
        hoof = orientation(p, rest, ankle, leaf)
        goal = foot + V((offset.x * 20, offset.y * 22, 0))
        if turning:
            if samples_out is not None:
                continue
            first = samples["Kick", 1][0][leaf] - rest[leaf]
            landing = foot + V((first.x * 20, first.y * 22, 0)) + planted[limb, TURN]
            goal, hoof, lift = step(t, limb, foot, landing)
        else:
            if kick and fore:
                # Stagger the final fore step and brace before both hocks fire.
                start_step = 1 if side == "l" else 7
                lift = 6 * pulse(f, start_step, start_step + 3, start_step + 6)
                hoof = turn(18 * pulse(f, start_step, start_step + 2, start_step + 6))
            hoof = Quaternion().slerp(hoof, smooth(lift, 0, 3))
            raised = smooth(lift, 0, 5)
            joint = p[ankle] - rest[ankle]
            if fore and not kick:
                goal.y += raised * 15 * (joint.y - offset.y)
                lift += raised * (joint.z - offset.z) * 14
            elif kick and not fore:
                # Scale extension using the common thrust of the two hocks.
                other = "back_leg_leaf_" + ("r" if side == "l" else "l")
                thrust = 0.5 * (offset.y + p[other].y - rest[other].y)
                goal.y += 12 * max(0, thrust)
                lift *= 0.83
                # The video shows a tucked pair, then extension and a
                # short suspension. Keep a slight lead on the near hock.
                beat = f - (0.65 if side == "r" else 0)
                extend = smooth(beat, 15, 21) * smooth(beat, 31, 22)
                blend = smooth(f, 11, 16) * smooth(f, 30, 24)
                target = 14 + 26 * extend + 5 * smooth(beat, 22, 30)
                goal.y += (target - goal.y) * blend
                lift += (8 + 14 * extend - lift) * blend
                hoof = hoof.slerp(turn(42 * extend), blend)
            if strike and fore:
                # Tuck both knees, drive the soles out together, sweep
                # down through the target, then fold to receive the load.
                beat = f - (0.45 if side == "r" else 0)
                gather = smooth(f, 41, 48) * smooth(f, 64, 57)
                hit = smooth(beat, 49, 54) * smooth(beat, 63, 55)
                down = smooth(beat, 54, 64)
                goal.y += (-11 - 24.5 * hit - goal.y) * gather
                lift += (25 - 1.5 * hit - 25 * down - lift) * gather
                lift *= 1 - smooth(f, 61, 64) * smooth(f, 70, 67)
                hoof = hoof.slerp(turn(26 - 91 * hit), gather)
        # Outside the turn the local axes are fixed during each stance.
        # Travel is held through push-off and completed before landing.
        if not turning and not (name == "Paw_Ground" and limb == "Fore_L"):
            if samples_out is not None:
                samples_out.setdefault(limb, {})[t] = (goal.copy(), lift)
                continue
            goal += planted[limb, t]
        # Roll over the actual sole, including the toe at full extension.
        floor = (soles[limb] - np.array(foot)) @ np.array(hoof.to_matrix()[2])
        goal.z = lift - floor.min()
        socket = mount(base)
        # Keep the thick shank clear of the belly at maximum flexion.
        span = goal - socket
        if span.length < 13:
            drop = max(0, 13**2 - span.x**2 - span.y**2) ** 0.5
            goal.z = socket.z - drop
        direction = goal - socket
        reach = (bones[upper].length + bones["Lower" + limb].length) * 1000
        # Let the shoulder or stifle follow the step before the IK straightens.
        excess = max(0, direction.length - reach + 0.32)
        socket += direction.normalized() * excess
        key(upper, Quaternion(), body.inverted() @ (socket - mount(base)))
        pole = "CTRL_Pole" + limb
        target = "CTRL_Foot" + limb
        axis = (goal - socket).normalized()
        normal = axis.cross(V((1, 0, 0))) * (-bend)
        key(pole, Quaternion(), socket + normal * 20 - origin(pole))
        key(target, hoof, goal - foot)

    if samples_out is not None:
        return

    # Counterbalance from the saddle. Grip, boots and belt remain attached.
    load = sin(pi * t / (end - start + (TURN if kick else 0))) ** 2
    look = degrees(head.to_euler().z)
    wind = pulse(t, 0, 17, TURN) if turning else 0
    lean = -pitch * 0.48 + 4 * load
    twist = look * 0.09
    bank = nod = follow = 0
    if name == "Rear":
        # Video of the mounted rear. The shoulders hang back at the apex,
        # get ahead of the descending saddle, then rebound after contact.
        lean += (
            6 * pulse(t, 9, 18, 26)
            - 6 * pulse(t, 19, 31, 43)
            + 19 * pulse(t, 32, 51, 65)
            + 16 * pulse(t, 56, 66, 74)
            - 5 * pulse(t, 68, 74, 83)
        )
        nod = (
            9 * pulse(t, 37, 55, 72)
            + 10 * pulse(t, 55, 66, 74)
            - 4 * pulse(t, 69, 76, 85)
        )
        follow = 5 * pulse(t, 47, 58, 68)
        if strike:
            lean += -9 * pulse(t, 42, 49, 54) + 11 * pulse(t, 51, 57, 63)
            follow += 4 * pulse(t, 51, 56, 63)
    if jump:
        lean += (
            4 * pulse(f, 8, 15, 21)
            + 25 * pulse(f, 19, 29, 39)
            - 8 * pulse(f, 32, 38, 42)
            + 11 * pulse(f, 38, 43, 49)
            - 6 * pulse(f, 44, 51, 59)
        )
        nod = 6 * pulse(f, 19, 30, 38) + 8 * pulse(f, 39, 45, 51)
        follow = 6 * pulse(f, 23, 30, 41)
    if kick:
        bank = -5 * pulse(t, 0, 18, 37) + 4 * pulse(t, 27, 39, 53)
        twist += -5 * pulse(t, 0, 12, 29) + 4 * pulse(t, 23, 34, 53)
        lean += (
            5 * pulse(t, 3, 21, 41)
            - 6 * pulse(t, 35, 47, 56)
            - 5 * pulse(f, 0, 8, 15)
            + 13 * pulse(f, 10, 22, 30)
            - 7 * pulse(f, 25, 31, 39)
        )
        nod = 6 * pulse(f, 16, 24, 32)
    key("Spine", turn(lean * 0.56, bank * 0.55, twist * 0.4))
    key("Chest", turn(lean * 0.44, bank * 0.45, twist * 0.6))
    key("Neck", turn(-lean * 0.22 + nod * 0.4, -bank * 0.5, look * 0.1))
    key(
        "Head", turn(-lean * 0.3 - pitch * 0.28 + nod * 0.6, 0, look * 0.24 - wind * 16)
    )
    # Carry the butt outside the skirt when looking into the turn.
    key("UpperArm_R", turn(0, 7 * wind, -twist * wind))
    key("Forearm_R", turn(-lean * 0.67 - 4 * load - follow))
    key("Hand_R", turn(-lean * 0.38 + load * 2 + follow, 0, load * 1.5 + 4 * wind))
    key("UpperArm_L", turn(-lean * 0.4 - load * 2))
    key("Forearm_L", turn(-lean * 0.13 + load * 2 - follow * 0.5))
    key("Hand_L", Quaternion())

    # Brace before the impulse. Let the shield and forearms trail the torso.
    tuck, bend, chin = brace_cues(clip, t)
    curl = brace_cues(clip, t - 1.5)[0]
    if tuck == bend == chin == curl == 0:
        return pose

    def get(n):
        local = bones[n].matrix_local.to_quaternion()
        return local @ pose[n][0] @ local.inverted()

    spine, chest = get("Spine"), get("Chest")
    key("Spine", spine @ turn(bend * 0.58))
    key("Chest", chest @ turn(bend * 0.42))
    key("Neck", get("Neck") @ turn(4 * chin - 0.26 * bend))
    key("Head", get("Head") @ turn(3 * chin - 0.36 * bend))
    # Work in the parent's anatomical frame. Preserve wrist orientation
    # separately so an elbow adjustment cannot lever the butt through the skirt.
    high = smooth(degrees((get("Spine") @ get("Chest")).to_euler().x), 18, 38)
    release = 4 * pulse(t, 60, 74, 87) if kick else 0
    for side, s in (("L", 1), ("R", -1)):
        arm, elbow, wrist = [n + "_" + side for n in ("UpperArm", "Forearm", "Hand")]
        upper = get(arm)
        fore = upper @ get(elbow)
        hand = fore @ get(wrist)
        w = brace_cues(clip, t - 0.85)[0] if side == "L" else tuck
        new_upper = (
            turn(-7 * w - 0.18 * bend, s * (18 if side == "L" else 21) * w) @ upper
        )
        new_fore = (
            turn(
                -0.72 * bend - (11 if side == "L" else 17 + 17 * high) * curl,
                0,
                s * (9 if side == "L" else 17) * w,
            )
            @ fore
        )
        new_hand = (
            new_fore @ fore.inverted() @ hand
            if side == "L"
            else turn(
                -0.88 * bend - (7 + 10 * high) * curl,
                (12 - 2 * high - release) * w,
                (11 - high - release) * w,
            )
            @ hand
        )
        key(arm, new_upper)
        key(elbow, new_upper.inverted() @ new_fore)
        key(wrist, new_fore.inverted() @ new_hand)
    return pose


def animate(rig, source, soles):
    rig.animation_data_create()
    scene = bpy.context.scene
    scene.render.fps = 30
    scene.frame_start = 0
    for clip, (name, start, end) in CLIPS.items():
        last = end - start + (TURN if name == "Kick" else 0)
        targets = {}
        for t in range(last + 1):
            solve(rig, source, soles, clip, t, samples_out=targets)
        planted = plant(targets, name == "Rear")
        frames = [
            solve(rig, source, soles, clip, t, planted=planted) for t in range(last + 1)
        ]
        # Rear has a small residual head offset between its two rest keys.
        # Duplicate the opening control pose at the cycle boundary.
        if name == "Rear":
            frames[-1] = {
                n: (q.copy(), loc.copy()) for n, (q, loc) in frames[0].items()
            }
        action = bpy.data.actions.new(clip)
        action.use_fake_user = True
        slot = action.slots.new("OBJECT", rig.name)
        strip = action.layers.new("Mounted").strips.new(type="KEYFRAME")
        bag = strip.channelbag(slot, ensure=True)
        for n in frames[0]:
            rotations, locations = zip(*(frame[n] for frame in frames))
            for a, b in itertools.pairwise(rotations):
                b.make_compatible(a)
            for prop, values in [
                ("rotation_quaternion", rotations),
                ("location", locations),
            ]:
                for i, axis in enumerate(zip(*values)):
                    curve = bag.fcurves.new(
                        rig.pose.bones[n].path_from_id(prop), index=i, group_name=n
                    )
                    curve.keyframe_points.add(len(axis))
                    curve.keyframe_points.foreach_set(
                        "co",
                        np.column_stack((np.arange(len(axis)), axis))
                        .astype(np.float32)
                        .ravel(),
                    )
                    curve.update()
        rig.animation_data.action = action
        scene.frame_end = last
    rig.animation_data.action = bpy.data.actions["K01_Paw_Ground"]
    scene.frame_end = 48
    scene.frame_set(0)

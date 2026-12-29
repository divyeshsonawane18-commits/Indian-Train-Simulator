"""Original RailPilot Mumbai suburban detail assets. Run Blender -b -t 4 -P this file."""
import bpy, json, math
from pathlib import Path
from mathutils import Vector
root=Path(__file__).resolve().parents[2]
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(use_global=False)
materials={}
def material(color):
    if color not in materials:
        m=bpy.data.materials.new(color); m.diffuse_color=tuple(((int(color[i:i+2],16)/255+.055)/1.055)**2.4 if int(color[i:i+2],16)/255>.04045 else int(color[i:i+2],16)/255/12.92 for i in (0,2,4))+(1,)
        materials[color]=m
    return materials[color]
def vec(p): return Vector((p[0],-p[2],p[1]))
collection=None
def obj(name, color):
    o=bpy.context.object; o.name=name; o.data.materials.append(material(color))
    for c in list(o.users_collection): c.objects.unlink(o)
    collection.objects.link(o); return o
def box(name,p,size,c,bevel=0):
    bpy.ops.mesh.primitive_cube_add(size=1,location=vec(p)); o=obj(name,c); o.dimensions=(size[0],size[2],size[1])
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    if bevel:
        mod=o.modifiers.new('Rounded manufacturing edges','BEVEL'); mod.width=bevel; mod.segments=1
    return o
def rod(name,a,b,r,c,n=6):
    d=vec(b)-vec(a); bpy.ops.mesh.primitive_cylinder_add(vertices=n,radius=r,depth=d.length,location=(vec(a)+vec(b))/2)
    o=obj(name,c); o.rotation_euler=d.to_track_quat('Z','Y').to_euler(); return o
def beam(name,a,b,w,c):
    d=vec(b)-vec(a); bpy.ops.mesh.primitive_cube_add(size=1,location=(vec(a)+vec(b))/2)
    o=obj(name,c); o.dimensions=(w,w,d.length); o.rotation_euler=d.to_track_quat('Z','Y').to_euler(); return o
def begin(name):
    global collection
    collection=bpy.data.collections.new(name); bpy.context.scene.collection.children.link(collection)
steel='9a9c97'; dark='343b40'; grime='66615a'; cream='ddd2bc'
def coach(cab):
    begin('emuCab' if cab else 'emuCoach')
    for side in [-1,1]:
        x=side*1.64
        box('Rain gutter',(side*1.53,3.73,11.2),(.08,.087,20.4),steel,.012)
        for z in [2.55,8.02,13.94,19.85]:
            box('Underframe equipment case',(side*1.19,.9,z),(.57,.52,1.03),grime,.04)
            for j in range(4): box('Ventilation rib',(side*1.49,.75+j*.095,z),(.02,.039,.83),dark)
        for a,b in [(6.16,9.94),(12.07,15.95),(18.08,21.05)]:
            rod('Traction air pipe',(side*1.45,.83,a),(side*1.45,.83,b),.035,steel)
    for z in [3.35,7.35,15.1,18.65]:
        for side in [-1,1]:
            box('Roof ventilation casing',(side*.78,4.16,z),(.91,.20,.77),grime,.035)
            for j in range(5): box('Raised roof louvre',(side*.78,4.28,z-.27+j*.135),(.8,.045,.051),steel,.008)
    if cab:
        for side in [-1,1]:
            # Wiper pivots and arms sit outboard of the raked windscreen, not over lamps.
            rod('Wiper arm',(side*.68,2.55,.43),(side*.58,3.14,.64),.022,dark)
            rod('Wiper blade',(side*.38,3.13,.64),(side*.83,3.29,.70),.018,dark)
            rod('Cab grab iron',(side*1.24,1.67,.24),(side*1.24,2.20,.37),.032,steel)
            box('Coupler bracket',(side*.60,1.01,.14),(.25,.21,.25),dark,.028)
        box('Central coupler guard',(0,.89,.08),(.51,.21,.26),dark,.03)
coach(True); coach(False)
profiles={'MMCT':('6a7478','c5ab83','artdeco'),'DDR':('59696b','c8bb9d','industrial'),'BA':('783f2b','c9a77f','heritage'),'ADH':('536d7c','b3bcbc','modern'),'BVI':('516b67','c3baa3','industrial'),'VR':('526169','b9c2bb','modern'),'default':('6f7471','c6b8a1','industrial')}
for code,(metal,wall,style) in profiles.items():
    begin('truss'+code)
    # normalized span: x -0.5..0.5; local vertical 0..1.
    beam('Bottom chord',(-.48,.13,0),(.48,.13,0),.025,metal)
    for s in [-1,1]:
        beam('Top chord',(0,.78,0),(s*.48,.45,0),.025,metal)
        for x in [.16,.32,.48]:
            top=.78-x*.6875
            beam('Vertical web',(s*x,.13,0),(s*x,top,0),.013,metal)
        for x in [0,.16,.32]:
            beam('Diagonal lattice',(s*x,.78-x*.6875,0),(s*(x+.16),.13,0),.013,metal)
    box('Central gusset',(0,.44,0),(.035,.24,.08),metal,.006)
    begin('facade'+code)
    # Platform-facing face, x positive, station longitudinal z.
    for s in [-1,1]:
        box('Window jamb',(.07,0,s*1.10),(.18,3.25,.16),wall,.022)
    box('Sill',(.14,-1.58,0),(.29,.16,2.38),wall,.02)
    box('Header',(.10,1.58,0),(.23,.17,2.38),wall,.02)
    for z in [-.69,0,.69]:
        box('Mullion',(.15,0,z),(.07,3.04,.055),metal,.008)
    box('Transom',(.15,.60,0),(.08,.065,2.12),metal)
    if style in ('artdeco','heritage'):
        for z in [-1.03,1.03]:
            box('Pilaster',(.17,0,z),(.22,3.25,.12),wall,.02)
        for i in range(5):
            box('Decorative header',(.18,1.67+i*.055,0),(.15,.045,2.24-i*.18),metal)
    elif style=='modern':
        box('Upper sunshade',(.30,1.71,0),(.66,.085,2.5),metal,.012)
def export():
    out={}
    deps=bpy.context.evaluated_depsgraph_get()
    for c in bpy.data.collections:
        if not c.objects: continue
        p=[]; rgb=[]; ix=[]; mapping={}
        for o in c.objects:
            e=o.evaluated_get(deps); m=e.to_mesh(); m.calc_loop_triangles()
            color=o.data.materials[0].name
            for tri in m.loop_triangles:
                for v in tri.vertices:
                    q=e.matrix_world@m.vertices[v].co; xyz=tuple(round(k,4) for k in (q.x,q.z,-q.y)); key=(xyz,color)
                    if key not in mapping:
                        mapping[key]=len(p)//3; p.extend(xyz); rgb.append(int(color,16))
                    ix.append(mapping[key])
            e.to_mesh_clear()
        out[c.name]={'p':p,'c':rgb,'i':ix}
    (root/'dist'/'blender-mumbai-data.js').write_text('/* Generated from assets/blender/generate.py via Blender. Original geometry. */\nwindow.BlenderMumbaiData='+json.dumps(out,separators=(',',':'))+';\n')
    print({k:(len(v['p'])//3,len(v['i'])//3) for k,v in out.items()})
export()
bpy.ops.wm.save_as_mainfile(filepath=str(root/'assets'/'blender'/'mumbai-realism.blend'))

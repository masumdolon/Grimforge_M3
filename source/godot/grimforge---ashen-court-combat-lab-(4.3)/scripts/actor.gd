extends Node3D
## Display rig only. All collision, timing, and resources live in lab.gd.
var hp: float = 100.0
var facing: Vector3 = Vector3.FORWARD
var action: Dictionary = {}
var stun: float = 0.0
var rest: float = 0.0
var parried: float = 0.0
var sequence: int = 0
var walking: float = 0.0
var gait: float = 0.0
var rig: Node3D
var torso: Node3D
var head: Node3D
var shoulders: Array[Node3D] = []
var elbows: Array[Node3D] = []
var thighs: Array[Node3D] = []
var shins: Array[Node3D] = []
var feet: Array[Node3D] = []
var sword: Node3D
var tell: MeshInstance3D
var health_bar: Label3D
var player_unit: bool = false
var asset_prefix: String

func part(parent: Node3D, asset: String, at: Vector3) -> Node3D:
	var pivot = Node3D.new()
	parent.add_child(pivot)
	pivot.position = at
	var packed = load("res://assets/" + asset + ".glb") as PackedScene
	if packed != null:
		pivot.add_child(packed.instantiate())
	else:
		push_error("Missing mesh: " + asset)
	return pivot

func setup(is_player: bool) -> void:
	player_unit = is_player
	hp = 3.0 if is_player else 100.0
	asset_prefix = "warden" if is_player else "hollow"
	rig = Node3D.new()
	add_child(rig)
	torso = part(rig, asset_prefix + "_torso", Vector3(0, 0.96, 0))
	head = part(torso, asset_prefix + "_head", Vector3(0, 0.64, 0))
	for side in [-1.0, 1.0]:
		var shoulder = part(torso, asset_prefix + "_upperarm", Vector3(side * 0.32, 0.49, 0))
		var elbow = part(shoulder, asset_prefix + "_forearm", Vector3(0, -0.32, 0))
		shoulders.append(shoulder)
		elbows.append(elbow)
		thighs.append(part(rig, asset_prefix + "_thigh", Vector3.ZERO))
		shins.append(part(rig, asset_prefix + "_shin", Vector3.ZERO))
		feet.append(part(rig, asset_prefix + "_boot", Vector3.ZERO))
	sword = part(elbows[1], "sword", Vector3(0, -0.35, 0.015))
	tell = MeshInstance3D.new()
	rig.add_child(tell)
	tell.mesh = sector_mesh()
	tell.position.y = 0.045
	var mat = StandardMaterial3D.new()
	mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	mat.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
	mat.cull_mode = BaseMaterial3D.CULL_DISABLED
	mat.albedo_color = Color(1.0, 0.32, 0.16, 0.22)
	tell.material_override = mat
	tell.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	tell.hide()
	if not player_unit:
		health_bar = Label3D.new()
		add_child(health_bar)
		health_bar.position.y = 2.15
		health_bar.billboard = BaseMaterial3D.BILLBOARD_ENABLED
		health_bar.font_size = 28
		health_bar.pixel_size = 0.006
		health_bar.modulate = Color("e1b6a1")
		health_bar.outline_size = 5
	pose(0.0, false, true)

func sector_mesh() -> ImmediateMesh:
	var mesh = ImmediateMesh.new()
	mesh.surface_begin(Mesh.PRIMITIVE_TRIANGLES)
	for i in range(22):
		var a = lerpf(-1.03, 1.03, float(i) / 22.0)
		var b = lerpf(-1.03, 1.03, float(i + 1) / 22.0)
		mesh.surface_add_vertex(Vector3.ZERO)
		mesh.surface_add_vertex(Vector3(sin(a), 0, cos(a)))
		mesh.surface_add_vertex(Vector3(sin(b), 0, cos(b)))
	mesh.surface_end()
	return mesh

func leg(index: int, hip: Vector3, ankle: Vector3) -> void:
	# Analytic two-bone solution, with knee bending forward and boot held upright.
	var delta = ankle - hip
	var d = clampf(delta.length(), 0.06, 0.789)
	var axis = delta.normalized()
	var bend = Vector3(0, 0, 1) - axis * axis.dot(Vector3(0, 0, 1))
	bend = bend.normalized()
	var upper = 0.40
	var lower = 0.39
	var along = (upper * upper - lower * lower + d * d) / (2.0 * d)
	var knee = hip + axis * along + bend * sqrt(maxf(0.0, upper * upper - along * along))
	var end = hip + axis * d
	thighs[index].position = hip
	thighs[index].basis = Basis(Quaternion(Vector3.DOWN, (knee - hip).normalized()))
	shins[index].position = knee
	shins[index].basis = Basis(Quaternion(Vector3.DOWN, (end - knee).normalized()))
	feet[index].position = end

func pose(dt: float, guarding: bool, telegraphs: bool) -> void:
	if rig == null:
		return
	if hp <= 0:
		rig.rotation = Vector3(0, atan2(facing.x, facing.z), -1.35)
		rig.position.y = 0.12
		tell.hide()
		if health_bar != null:
			health_bar.hide()
		return
	rig.rotation = Vector3(0, atan2(facing.x, facing.z), 0)
	rig.position = Vector3.ZERO
	gait += dt * (9.5 if walking > 0.05 else 0.0)
	var moving = minf(walking / 3.8, 1.0)
	var bob = 0.016 * sin(gait * 2.0) * moving
	var crouch = 0.0
	var twist = 0.08 * sin(gait) * moving
	var lean = -0.09 * moving
	var swing = 0.0
	var thrust = 0.0
	var phase = 0.0
	var kind = str(action.get("kind", ""))
	if not action.is_empty():
		var t = float(action.get("t", 0.0))
		var duration = float(action.get("duration", 0.7))
		var wind = float(action.get("wind", 0.25))
		phase = clampf(t / maxf(duration, 0.01), 0, 1)
		if kind == "dodge":
			crouch = -0.27 * sin(phase * PI)
			lean = -0.52 * sin(phase * PI)
		else:
			if t < wind:
				swing = -smoothstep(0.0, wind, t)
			elif t < wind + 0.12:
				swing = lerpf(-1, 1, smoothstep(wind, wind + 0.12, t))
			else:
				swing = 1.0 - smoothstep(wind + 0.12, maxf(wind + 0.13, duration), t)
			if kind == "special" or kind == "riposte":
				thrust = sin(phase * PI)
				swing *= 0.25
			twist = 0.72 * swing
			lean = -0.18 * swing - 0.21 * thrust
			crouch = -0.09 * sin(phase * PI)
	if guarding:
		crouch = -0.07
		lean = -0.09
	if stun > 0.0:
		lean += 0.18 * minf(stun, 1.0)
	torso.position = Vector3(0, 0.96 + bob + crouch, 0)
	torso.rotation = Vector3(lean, twist, 0.02 * swing)
	head.rotation.y = -twist * 0.42
	for i in range(2):
		var side = -1.0 if i == 0 else 1.0
		var cycle = gait + float(i) * PI
		var step = sin(cycle) * 0.29 * moving
		var lift = maxf(0.0, cos(cycle)) * 0.12 * moving
		if not action.is_empty() and kind != "dodge":
			step = side * 0.13 - side * 0.10 * sin(phase * PI)
			lift = 0.0
		var hip = Vector3(side * 0.15, 0.86 + crouch + bob, 0)
		var ankle = Vector3(side * 0.18, 0.065 + lift, step)
		leg(i, hip, ankle)
		shoulders[i].rotation = Vector3(-0.18 + 0.22 * sin(cycle) * moving, 0, side * 0.16)
		elbows[i].rotation = Vector3(-0.40, 0, 0)
	# Righthand sword stays attached to the fist through all phases.
	shoulders[1].rotation = Vector3(-0.32 - 0.56 * swing - 0.78 * thrust, -0.92 * swing, 0.36 + 0.30 * absf(swing))
	elbows[1].rotation = Vector3(-0.65 + 0.25 * swing + 0.40 * thrust, 0, -0.15)
	sword.rotation = Vector3(1.28 - 0.28 * thrust, 0, 0.22 - 0.42 * swing)
	shoulders[0].rotation.x -= 0.24 * swing + 0.4 * thrust
	if guarding:
		shoulders[1].rotation = Vector3(-0.85, -0.52, 0.20)
		elbows[1].rotation = Vector3(-0.8, 0.0, -0.20)
		sword.rotation = Vector3(0.28, 0, 0.75)
		shoulders[0].rotation.x = -0.65
	var warning = not player_unit and telegraphs and kind == "enemy" and float(action.get("t", 0.0)) < float(action.get("next", 0.0))
	tell.visible = warning
	if warning:
		var reach = float(action.get("reach", 1.6))
		tell.scale = Vector3(reach, 1, reach)
	if health_bar != null:
		health_bar.text = "%d" % int(ceil(hp))
		health_bar.modulate = Color("ffe1a0") if parried > 0 else Color("e1b6a1")

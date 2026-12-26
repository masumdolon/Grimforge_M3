extends Node3D
## Original Ashen Court architecture. Decorative pieces are outside combat bounds.
var cache: Dictionary = {}
var lamps: Array[OmniLight3D] = []
var environment: WorldEnvironment
var key: DirectionalLight3D
func asset(name: String, at: Vector3, yaw: float = 0, size: Vector3 = Vector3.ONE) -> Node3D:
	if not cache.has(name):
		cache[name] = load("res://assets/" + name + ".glb")
	var scene = cache[name] as PackedScene
	var node = scene.instantiate() as Node3D
	add_child(node)
	node.position = at
	node.rotation.y = yaw
	node.scale = size
	return node
func solid_box(at: Vector3, size: Vector3, color: Color) -> void:
	var node = MeshInstance3D.new()
	var mesh = BoxMesh.new()
	mesh.size = size
	node.mesh = mesh
	var mat = StandardMaterial3D.new()
	mat.albedo_color = color
	mat.roughness = 1.0
	node.material_override = mat
	add_child(node)
	node.position = at
func setup() -> void:
	var rng = RandomNumberGenerator.new()
	rng.seed = 33
	environment = WorldEnvironment.new()
	var env = Environment.new()
	env.background_mode = Environment.BG_COLOR
	env.background_color = Color("11191f")
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color("94aabf")
	env.ambient_light_energy = 0.65
	env.reflected_light_source = Environment.REFLECTED_SOURCE_DISABLED
	environment.environment = env
	add_child(environment)
	key = DirectionalLight3D.new()
	add_child(key)
	key.rotation_degrees = Vector3(-52, -36, 0)
	key.light_color = Color("ffd9ad")
	key.light_energy = 1.1
	key.shadow_enabled = true
	key.directional_shadow_max_distance = 25.0
	var fill = DirectionalLight3D.new()
	add_child(fill)
	fill.rotation_degrees = Vector3(-24, 145, 0)
	fill.light_color = Color("88b3d6")
	fill.light_energy = 0.55
	solid_box(Vector3(0, -0.43, 0), Vector3(12.4, 0.65, 10.4), Color("283134"))
	for x in range(6):
		for z in range(5):
			asset("tile_" + str(rng.randi_range(0, 5)), Vector3(float(x)*2-5, 0, float(z)*2-4), PI*0.5*rng.randi_range(0,3))
	# A broken colonnade and raised gate framing the back, unobstructed combat floor.
	for x in [-5.7, -2.0, 2.0, 5.7]:
		asset("pillar", Vector3(x,0,-4.95), 0)
	for x in [-4.0,4.0]:
		asset("arch", Vector3(x,3.03,-4.94), 0, Vector3(1.17,1,1))
	asset("arch", Vector3(0,3.03,-4.94),0,Vector3(1.28,1.17,1))
	for x in [-5.0,-3.0,3.0,5.0]:
		asset("wall",Vector3(x,0,-5.05))
	for z in [-3.8,-1.8,0.2,2.2]:
		asset("wall",Vector3(-6.0,0,z),PI*0.5,Vector3(1,0.72,1))
	for z in [-3.8,-1.8]:
		asset("wall",Vector3(6.0,0,z),PI*0.5,Vector3(1,0.65,1))
	for x in [-5.3,5.3]:
		for z in [-3.7,3.8]:
			asset("rubble",Vector3(x,0,z),rng.randf()*PI)
			asset("lantern",Vector3(x,0,z))
			var lamp = OmniLight3D.new()
			add_child(lamp)
			lamp.position = Vector3(x,0.85,z)
			lamp.light_color = Color("ffac58")
			lamp.light_energy = 1.5
			lamp.omni_range = 5.8
			lamp.shadow_enabled = false
			lamps.append(lamp)
	for i in range(3):
		solid_box(Vector3(0,0.11+0.17*i,-5.2-0.27*i),Vector3(3.6,0.2,0.58),Color("545d5b"))
func set_low(low: bool) -> void:
	key.shadow_enabled = not low
	for i in range(lamps.size()):
		lamps[i].visible = not low or i < 2

extends SceneTree
## Run locally: godot --headless --path . --script res://tests/smoke.gd
var failures: int = 0
func check(ok: bool, label: String) -> void:
	print(("PASS " if ok else "FAIL ")+label)
	if not ok: failures += 1
func _initialize() -> void:
	call_deferred("run_checks")
func run_checks() -> void:
	var lab = load("res://main.tscn").instantiate()
	root.add_child(lab)
	lab.set_physics_process(false)
	await process_frame
	for n in range(1,6):
		lab.tuning.count = n
		lab.restart()
		check(lab.enemies.size()==n,"encounter count %d"%n)
	lab.tuning.count=1
	lab.restart()
	var e = lab.enemies[0]
	lab.player.position=Vector2(0,455)
	e.position=Vector2(60,455)
	lab.player.facing=Vector2.RIGHT
	check(lab.in_range(lab.player,e,78.0,1.15),"forward target in range")
	lab.player.facing=Vector2.LEFT
	check(not lab.in_range(lab.player,e,78.0,1.15),"rear target out of range")
	lab.player.facing=Vector2.RIGHT
	lab.begin_attack(false)
	check(lab.player.action.kind=="light" and absf(lab.stamina-200.0/3.0)<0.01,"light cost and action")
	lab.begin_dodge(Vector2.LEFT)
	check(lab.player.action.kind=="light","committed attack cannot dodge cancel")
	lab.player.action.clear()
	lab.stamina=100
	lab.guarding=true
	lab.parry_timer=0.2
	lab.receive_hit(e)
	check(lab.parries==1 and lab.player.hp==3 and e.parried>0,"fresh parry")
	lab.guarding=false
	lab.begin_attack(false)
	check(lab.player.action.kind=="riposte" and lab.invul>0,"invulnerable riposte")
	lab.restart()
	lab.special_ready=false
	lab.charge=2
	lab.hurt_enemy(lab.enemies[0],100.0)
	check(lab.special_ready,"special recharges after third defeat")
	lab.restart()
	var enemy = lab.enemies[0]
	for i in range(3):
		lab.invul=0
		lab.receive_hit(enemy)
	check(lab.player.hp==0,"three unblocked hits defeat player")
	lab.restart()
	check(is_instance_valid(lab.camera) and is_instance_valid(lab.zoom_slider),"camera and zoom controls exist")
	# New side-scroller behavior: actual GDScript checks to run on installed Godot.
	lab.tuning.count=5
	lab.restart()
	check(lab.on_ground(),"player starts grounded")
	var same_floor: bool = true
	for foe in lab.enemies:
		same_floor = same_floor and is_equal_approx(foe.position.y,lab.GROUND_Y)
	check(same_floor,"all five opponents share one ground line")
	check(InputMap.has_action("jump") and not InputMap.has_action("move_up") and not InputMap.has_action("move_down"),"jump mapping replaces depth axes")
	lab.tuning.jump_height=130.0
	check(lab.begin_jump(),"grounded jump begins")
	check(not lab.begin_jump(),"no double jump")
	var apex: float = lab.player.position.y
	for i in range(180):
		lab.gravity_step(1.0/120.0)
		apex=minf(apex,lab.player.position.y)
	check(absf(lab.GROUND_Y-apex-130.0)<0.1,"jump reaches configured height")
	check(lab.on_ground() and is_zero_approx(lab.player.vertical_velocity),"lands exactly on ground")
	lab.restart()
	lab.begin_attack(false)
	check(not lab.begin_jump(),"jump cannot cancel a committed attack")
	lab.restart()
	lab.tuning.dodge_distance=170.0
	lab.begin_dodge(Vector2.RIGHT)
	lab.tuning.dodge_distance=250.0
	for i in range(60): lab.dodge_step(lab.player.action,1.0/120.0)
	check(absf(lab.player.position.x-170.0)<0.01,"default dodge travels exactly 170 px despite slider change mid-action")
	check(is_equal_approx(lab.player.position.y,lab.GROUND_Y),"dodge never moves vertically")
	lab.restart()
	lab.begin_dodge(Vector2.LEFT)
	for i in range(60): lab.dodge_step(lab.player.action,1.0/120.0)
	check(absf(lab.player.position.x+250.0)<0.01,"next dodge uses edited distance and left direction")
	lab.restart()
	var foe = lab.enemies[0]
	foe.position=Vector2(60,lab.GROUND_Y)
	lab.player.facing=Vector2.RIGHT
	lab.player.position.y=lab.GROUND_Y-130.0
	lab.player.vertical_velocity=0.0
	check(not lab.in_range(lab.player,foe,78.0,1.15),"high jump outside vertical strike reach")
	check(not lab.in_range(foe,lab.player,78.0,1.15),"high jump outside enemy strike reach")
	lab.begin_dodge(Vector2.RIGHT)
	check(lab.player.action.is_empty(),"no ground dodge in midair")
	lab.enemy_step(1.0/120.0)
	lab.constrain()
	check(is_equal_approx(foe.position.y,lab.GROUND_Y),"enemy cannot chase upward")
	check(is_equal_approx(lab.player.position.y,lab.GROUND_Y-130.0),"collision does not alter jump height")
	print("Failures: %d"%failures)
	quit(1 if failures else 0)

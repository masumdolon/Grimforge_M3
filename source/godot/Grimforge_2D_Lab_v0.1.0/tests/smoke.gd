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
	print("Failures: %d"%failures)
	quit(1 if failures else 0)

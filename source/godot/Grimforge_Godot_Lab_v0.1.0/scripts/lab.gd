extends Node3D
## Standalone experimental medium-sword laboratory, not a port of all browser systems.
const Actor = preload("res://scripts/actor.gd")
const Arena = preload("res://scripts/arena.gd")
var player: Actor
var enemies: Array[Actor] = []
var arena: Arena
var camera: Camera3D
var hud: Label
var message: Label
var stamina_meter: ProgressBar
var status_line: String = "Ready"
var notice: float = 0
var tuning: Dictionary = {"count":1.0,"slots":0.0,"wind":0.25,"active":0.10,"recover":0.33,"damage":34.0,"reach":39.0/24.0,"cost":100.0/3.0,"speed":91.0/24.0,"enemy_wind":0.65,"enemy_speed":52.0/24.0,"rest":1.6,"parry":0.20,"regen":38.0,"zoom":12.6}
var stamina: float = 100.0
var stamina_delay: float = 0.0
var parry_timer: float = 0.0
var parry_cd: float = 0.0
var invul: float = 0.0
var special_ready: bool = true
var charge: int = 0
var riposte: Actor = null
var gap: float = 0.0
var sim_time: float = 0.0
var paused_lab: bool = false
var guarding: bool = false
var god: bool = false
var infinite: bool = false
var passive: bool = false
var telegraphs: bool = true
var strikes: int = 0
var hits: int = 0
var blocks: int = 0
var parries: int = 0
var dodges: int = 0
var damage_taken: int = 0
var kills: int = 0
var peak_slots: int = 0
var feedback: float = 0.0
var panel: PanelContainer
var camera_goal: Vector3 = Vector3(8,12,15)

func _ready() -> void:
	add_key("move_up", KEY_W); add_key("move_down", KEY_S); add_key("move_left", KEY_A); add_key("move_right", KEY_D)
	add_key("dodge", KEY_SPACE); add_key("special", KEY_F); add_key("restart", KEY_R); add_key("lab_pause", KEY_P); add_key("lab_pause", KEY_ESCAPE)
	add_mouse("light", MOUSE_BUTTON_LEFT); add_mouse("guard", MOUSE_BUTTON_RIGHT)
	arena = Arena.new(); add_child(arena); arena.setup()
	camera = Camera3D.new(); add_child(camera)
	camera.projection = Camera3D.PROJECTION_ORTHOGONAL
	camera.size = float(tuning.zoom)
	camera.position = camera_goal
	camera.look_at(Vector3(0,0.25,0), Vector3.UP)
	camera.h_offset = 1.8
	camera.current = true
	make_ui()
	restart()

func add_key(name: String, key: Key) -> void:
	if not InputMap.has_action(name): InputMap.add_action(name)
	var event = InputEventKey.new(); event.physical_keycode = key
	InputMap.action_add_event(name,event)
func add_mouse(name: String, button: MouseButton) -> void:
	if not InputMap.has_action(name): InputMap.add_action(name)
	var event = InputEventMouseButton.new(); event.button_index = button
	InputMap.action_add_event(name,event)
func restart() -> void:
	if is_instance_valid(player): player.queue_free()
	for e in enemies: e.queue_free()
	enemies.clear()
	player = Actor.new(); add_child(player); player.setup(true)
	player.position = Vector3(0,0,1.65); player.facing = Vector3.FORWARD
	for i in range(int(tuning.count)):
		var e = Actor.new(); add_child(e); e.setup(false)
		var theta = (float(i)-(float(tuning.count)-1)/2.0)*0.62
		e.position = Vector3(sin(theta)*3.25,0,1.65-cos(theta)*4.0)
		e.facing = (player.position-e.position).normalized()
		e.rest = 0.3+0.35*i; e.sequence = i
		enemies.append(e)
	stamina = 100; stamina_delay = 0; parry_timer = 0; parry_cd = 0; invul = 0
	special_ready = true; charge = 0; riposte = null; gap = 0; sim_time = 0
	strikes = 0; hits = 0; blocks = 0; parries = 0; dodges = 0; damage_taken = 0; kills = 0; peak_slots = 0
	paused_lab = false; guarding = false; status_line = "Ready"; notice = 2.0
func announce(s: String) -> void:
	status_line = s; notice = 1.4
func spend(value: float) -> bool:
	if not infinite and stamina+0.001 < value:
		announce("Not enough stamina"); return false
	if not infinite: stamina = maxf(0,stamina-value)
	stamina_delay = 0.35
	return true
func motion() -> Vector3:
	var input = Input.get_vector("move_left","move_right","move_up","move_down")
	var right = camera.global_basis.x; right.y = 0; right = right.normalized()
	var forward = -camera.global_basis.z; forward.y = 0; forward = forward.normalized()
	return (right*input.x-forward*input.y).limit_length(1.0)
func begin_attack(special: bool) -> void:
	if not player.action.is_empty() or player.stun > 0 or guarding: return
	if not special and is_instance_valid(riposte) and riposte.hp > 0 and riposte.parried > 0 and player.position.distance_to(riposte.position) < 80.0/24.0:
		if not spend(10): return
		player.facing = (riposte.position-player.position).normalized()
		player.action = {"kind":"riposte","t":0.0,"wind":0.38,"active":0.10,"duration":1.08,"damage":100.0,"reach":80.0/24.0,"target":riposte,"hit":[]}
		invul = 1.08; riposte.stun = 1.25; riposte.action.clear(); riposte.parried = 0; riposte = null
		strikes += 1; announce("RIPOSTE"); return
	if special and not special_ready:
		announce("Special recharges after 3 defeats"); return
	if not spend(40.0 if special else float(tuning.cost)): return
	var wind = 0.32 if special else float(tuning.wind)
	var active = 0.10 if special else float(tuning.active)
	player.action = {"kind":"special" if special else "light","t":0.0,"wind":wind,"active":active,"duration":0.86 if special else wind+active+float(tuning.recover),"damage":68.0 if special else float(tuning.damage),"reach":57.0/24.0 if special else float(tuning.reach),"hit":[]}
	parry_timer = 0; strikes += 1
	if special: special_ready = false; charge = 0; announce("Piercing thrust")
func begin_dodge(dir: Vector3) -> void:
	if not player.action.is_empty() or player.stun > 0 or not spend(15): return
	if dir.length() > 0.01: player.facing = dir.normalized()
	player.action = {"kind":"dodge","t":0.0,"wind":0.0,"duration":0.44}; parry_timer = 0; guarding = false; dodges += 1
func in_range(attacker: Actor, target: Actor, reach: float, arc: float) -> bool:
	var d = target.position-attacker.position; d.y = 0
	return d.length() <= reach+7.0/24.0 and (d.length() < 0.001 or attacker.facing.dot(d.normalized()) >= cos(arc))
func hurt_enemy(e: Actor, amount: float) -> void:
	if e.hp <= 0: return
	e.hp = maxf(0,e.hp-amount); hits += 1; feedback = 0.045
	if e.hp <= 0:
		e.action.clear(); kills += 1
		if not special_ready:
			charge += 1
			if charge >= 3: special_ready = true; charge = 0; announce("SPECIAL READY")
	else: announce("Hit  %d" % int(amount))
func receive_hit(e: Actor) -> void:
	if invul > 0 or player.hp <= 0 or god: return
	if player.action.get("kind", "") == "dodge" and float(player.action.t) >= 0.055 and float(player.action.t) <= 0.35: return
	var front = player.facing.dot((e.position-player.position).normalized()) >= cos(1.24)
	if guarding and front:
		if parry_timer > 0:
			e.parried = 2.0; e.stun = 2.0; e.action.clear(); riposte = e; stamina = minf(100,stamina+12); parries += 1; feedback = 0.075; announce("PARRY  /  LMB to finish"); return
		if infinite or stamina >= 18:
			spend(18); blocks += 1; announce("BLOCK"); return
		stamina = 0; player.stun = 0.65; guarding = false; parry_timer = 0; announce("Guard broken")
	player.hp = maxf(0,player.hp-1); invul = 0.32; damage_taken += 1; feedback = 0.045
	if player.hp > 0: announce("Wounded")
func player_step(dt: float) -> void:
	var dir = motion()
	player.walking = 0.0
	player.stun = maxf(0,player.stun-dt); invul = maxf(0,invul-dt); parry_timer = maxf(0,parry_timer-dt); parry_cd = maxf(0,parry_cd-dt); stamina_delay = maxf(0,stamina_delay-dt)
	var mouse_world = not panel.get_global_rect().has_point(get_viewport().get_mouse_position())
	guarding = mouse_world and Input.is_action_pressed("guard") and player.action.is_empty() and player.stun <= 0 and stamina > 0
	if guarding and Input.is_action_just_pressed("guard") and parry_cd <= 0:
		parry_timer = float(tuning.parry); parry_cd = 0.56
	if mouse_world and Input.is_action_just_pressed("light"): begin_attack(false)
	if Input.is_action_just_pressed("special"): begin_attack(true)
	if Input.is_action_just_pressed("dodge"): begin_dodge(dir)
	if player.action.is_empty() and player.stun <= 0:
		if dir.length() > 0.01:
			player.facing = dir.normalized(); var speed = 44.0/24.0 if guarding else float(tuning.speed)
			player.position += dir*speed*dt; player.walking = speed*dir.length()
		if not guarding and stamina_delay <= 0: stamina = minf(100,stamina+float(tuning.regen)*dt)
	elif not player.action.is_empty():
		var a = player.action; a.t = float(a.t)+dt
		if a.kind == "dodge":
			player.position += player.facing*6.0*sin(clampf(float(a.t)/0.44,0,1)*PI)*dt
		else:
			if a.t >= float(a.wind)-0.025 and a.t <= float(a.wind)+0.075:
				player.position += player.facing*(83.0/24.0 if a.kind == "special" else 35.0/24.0)*dt
			if a.t >= a.wind and a.t <= a.wind+a.active+dt:
				for e in enemies:
					if e.hp <= 0 or e in a.hit: continue
					if a.kind == "riposte" and e != a.target: continue
					if in_range(player,e,float(a.reach),0.32 if a.kind == "special" else 1.15) or a.kind == "riposte":
						a.hit.append(e); hurt_enemy(e,float(a.damage))
		if a.t >= a.duration: player.action.clear(); stamina_delay = 0.35
func enemy_step(dt: float) -> void:
	var active_count = 0
	for e in enemies:
		if e.hp > 0 and not e.action.is_empty(): active_count += 1
	var limit = int(tuning.slots)
	if limit == 0: limit = 1 if enemies.size() <= 2 else (2 if enemies.size() <= 5 else 3)
	gap = maxf(0,gap-dt)
	for e in enemies:
		e.walking = 0.0
		if e.hp <= 0: continue
		e.stun = maxf(0,e.stun-dt); e.parried = maxf(0,e.parried-dt); e.rest = maxf(0,e.rest-dt)
		if e.stun > 0: continue
		var delta = player.position-e.position; delta.y = 0
		var distance = delta.length(); var toward = delta.normalized()
		if not e.action.is_empty():
			var a = e.action; a.t = float(a.t)+dt
			if a.t < float(a.wind)-0.24: e.facing = toward
			if a.t >= a.next and int(a.remaining) > 0:
				if in_range(e,player,float(a.reach),1.03): receive_hit(e)
				if e.action.is_empty(): active_count -= 1; continue
				a.remaining = int(a.remaining)-1; a.next = float(a.next)+0.48
			if a.t >= a.duration: e.action.clear(); e.rest = float(tuning.rest); active_count -= 1
			continue
		if passive: continue
		e.facing = toward
		var can_attack = active_count < limit and gap <= 0 and e.rest <= 0
		var reach = 39.0/24.0
		var target_dist = reach*0.84 if can_attack else 2.8
		if distance > target_dist+0.12:
			var vel = toward*float(tuning.enemy_speed)*(1.0 if can_attack else 0.67)
			e.position += vel*dt; e.walking = vel.length()
		elif distance < target_dist-0.28:
			e.position -= toward*dt*1.1; e.walking = 1.1
		if can_attack and distance <= reach+0.12:
			var wind = float(tuning.enemy_wind); var count = 1 if e.sequence%4 == 0 else (2 if e.sequence%4 == 1 else (3 if e.sequence%4 == 2 else 1))
			e.sequence += 1; e.action = {"kind":"enemy","t":0.0,"wind":wind,"next":wind,"remaining":count,"duration":wind+float(count-1)*0.48+0.42,"reach":reach}
			active_count += 1; gap = 0.32
	peak_slots = maxi(peak_slots,active_count)
func constrain() -> void:
	var all: Array[Actor] = [player]
	for e in enemies:
		if e.hp > 0: all.append(e)
	for i in range(all.size()):
		for j in range(i+1,all.size()):
			var a = all[i]; var b = all[j]; var delta = b.position-a.position; delta.y = 0
			var d = delta.length()
			if d < 0.59:
				var normal = delta.normalized() if d > 0.001 else Vector3.RIGHT
				var push = normal*(0.59-d)*0.5; a.position -= push; b.position += push
	for a in all:
		a.position = Vector3(clampf(a.position.x,-4.85,4.85),0,clampf(a.position.z,-3.8,3.8))
func _physics_process(dt: float) -> void:
	if not is_instance_valid(player): return
	if Input.is_action_just_pressed("restart"): restart(); return
	if Input.is_action_just_pressed("lab_pause"): paused_lab = not paused_lab
	if not paused_lab and player.hp > 0 and kills < enemies.size():
		if feedback > 0:
			feedback = maxf(0,feedback-dt)
		else:
			sim_time += dt; notice = maxf(0,notice-dt); player_step(dt); enemy_step(dt); constrain()
		player.pose(dt,guarding,telegraphs)
		for e in enemies: e.pose(dt,false,telegraphs)
	else:
		player.pose(0,guarding,telegraphs)
		for e in enemies: e.pose(0,false,telegraphs)
	camera.size = float(tuning.zoom)
	stamina_meter.value = stamina
	var state = "PAUSED" if paused_lab else ("DEFEATED  /  R to retry" if player.hp <= 0 else ("COURT CLEARED  /  R to retry" if kills == enemies.size() else (status_line if notice > 0 else "")))
	message.text = state
	hud.text = "VITALITY  %d / 3     SPECIAL  %s\nDefeated %d / %d   |   %.1f s\nAttacks %d  ·  Hits %d  ·  Parries %d\nBlocks %d  ·  Dodges %d  ·  Damage %d\nPeak simultaneous attackers: %d" % [int(player.hp),"READY" if special_ready else "%d/3"%charge,kills,enemies.size(),sim_time,strikes,hits,parries,blocks,dodges,damage_taken,peak_slots]
func text(parent: Control, value: String, size: int = 14, color: Color = Color("d5d9d3")) -> Label:
	var label = Label.new(); label.text = value; label.add_theme_font_size_override("font_size",size); label.add_theme_color_override("font_color",color); parent.add_child(label); return label
func slider(parent: Control, key: String, label: String, lo: float, hi: float, step: float) -> void:
	var line = HBoxContainer.new(); parent.add_child(line)
	var title = text(line,label,12); title.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	var value = text(line,"%.2f"%float(tuning[key]),12,Color("e3bc81"))
	var s = HSlider.new(); s.min_value=lo; s.max_value=hi; s.step=step; s.value=float(tuning[key]); s.focus_mode=Control.FOCUS_NONE; parent.add_child(s)
	s.value_changed.connect(func(v: float): tuning[key]=v; value.text="%.2f"%v)
func toggle(parent: Control, label: String, checked: bool, callback: Callable) -> void:
	var c = CheckButton.new(); c.text = label; c.button_pressed = checked; c.focus_mode = Control.FOCUS_NONE; c.toggled.connect(callback); parent.add_child(c)
func make_ui() -> void:
	var canvas = CanvasLayer.new(); add_child(canvas)
	var left = MarginContainer.new(); canvas.add_child(left); left.position=Vector2(18,12); left.mouse_filter=Control.MOUSE_FILTER_IGNORE
	var info = VBoxContainer.new(); left.add_child(info); info.mouse_filter=Control.MOUSE_FILTER_IGNORE
	text(info,"GRIMFORGE  /  ASHEN COURT",23,Color("e6cb9b")); text(info,"NATIVE COMBAT LAB  ·  MEDIUM SWORD  ·  v0.1.0",12,Color("9fb2b5"))
	hud = text(info,"",13); stamina_meter=ProgressBar.new(); stamina_meter.custom_minimum_size=Vector2(300,9); stamina_meter.show_percentage=false; stamina_meter.max_value=100; stamina_meter.value=100; info.add_child(stamina_meter)
	message = text(info,"Ready",17,Color("ffcb87")); message.add_theme_color_override("font_shadow_color",Color.BLACK)
	var bottom = Label.new(); canvas.add_child(bottom); bottom.set_anchors_and_offsets_preset(Control.PRESET_BOTTOM_LEFT); bottom.position=Vector2(18,get_viewport().get_visible_rect().size.y-37); bottom.text="WASD Move / face    LMB Strike    RMB Guard / parry    SPACE Dodge    F Special    R Reset    P Pause"; bottom.add_theme_font_size_override("font_size",12); bottom.add_theme_color_override("font_color",Color("c8ccc7")); bottom.mouse_filter=Control.MOUSE_FILTER_IGNORE
	panel=PanelContainer.new(); canvas.add_child(panel); panel.set_anchors_and_offsets_preset(Control.PRESET_RIGHT_WIDE); panel.offset_left=-275; panel.offset_right=-8; panel.offset_top=8; panel.offset_bottom=-8
	var skin=StyleBoxFlat.new(); skin.bg_color=Color("182127f2"); skin.border_color=Color("586566"); skin.set_border_width_all(1); skin.set_corner_radius_all(6); skin.content_margin_left=12; skin.content_margin_right=12; skin.content_margin_top=10; skin.content_margin_bottom=10; panel.add_theme_stylebox_override("panel",skin)
	var scroll=ScrollContainer.new(); panel.add_child(scroll); scroll.horizontal_scroll_mode=ScrollContainer.SCROLL_MODE_DISABLED
	var content=VBoxContainer.new(); content.size_flags_horizontal=Control.SIZE_EXPAND_FILL; scroll.add_child(content); content.add_theme_constant_override("separation",5)
	text(content,"ENCOUNTER SETUP",17,Color("e6cb9b"))
	var choice=OptionButton.new(); choice.focus_mode=Control.FOCUS_NONE; content.add_child(choice)
	for i in range(1,6): choice.add_item("1 vs %d"%i,i)
	choice.item_selected.connect(func(index: int): tuning.count=float(index+1); restart())
	var restart_button=Button.new(); restart_button.text="START / RESET ENCOUNTER"; restart_button.focus_mode=Control.FOCUS_NONE; content.add_child(restart_button); restart_button.pressed.connect(restart)
	slider(content,"slots","Attack slots (0 = auto)",0,5,1)
	text(content,"PLAYER / TIMING",15,Color("e6cb9b"))
	slider(content,"wind","Anticipation (s)",0.10,0.65,0.01); slider(content,"active","Contact (s)",0.05,0.25,0.01); slider(content,"recover","Recovery (s)",0.12,0.75,0.01); slider(content,"damage","Damage",10,100,1); slider(content,"reach","Reach (m)",0.8,3.0,0.05); slider(content,"cost","Stamina cost",10,60,0.5); slider(content,"speed","Move speed",2,6,0.1); slider(content,"parry","Parry window (s)",0.08,0.35,0.01); slider(content,"regen","Stamina / second",15,70,1)
	text(content,"ENEMY / PRESSURE",15,Color("e6cb9b")); slider(content,"enemy_wind","Telegraph (s)",0.30,1.2,0.02); slider(content,"enemy_speed","Approach speed",1,4,0.1); slider(content,"rest","Combo rest (s)",0.4,3,0.05)
	text(content,"DISPLAY / PRACTICE",15,Color("e6cb9b")); slider(content,"zoom","Camera width",8,17,0.2)
	toggle(content,"Enemy telegraphs",true,func(v: bool): telegraphs=v); toggle(content,"Low graphics (no shadows)",false,func(v: bool): arena.set_low(v)); toggle(content,"Invulnerable",false,func(v: bool): god=v); toggle(content,"Infinite stamina",false,func(v: bool): infinite=v); toggle(content,"Passive enemies",false,func(v: bool): passive=v)
	var save=Button.new(); save.text="SAVE TUNING + SESSION"; save.focus_mode=Control.FOCUS_NONE; content.add_child(save); save.pressed.connect(save_report)
	text(content,"Changes apply to future actions.\nReset the encounter to retest.",11,Color("9fb2b5"))
func save_report() -> void:
	var file=FileAccess.open("user://grimforge_lab_session.json",FileAccess.WRITE)
	if file == null: announce("Save failed"); return
	file.store_string(JSON.stringify({"version":"0.1.0","tuning":tuning,"results":{"seconds":sim_time,"strikes":strikes,"hits":hits,"parries":parries,"blocks":blocks,"dodges":dodges,"damage_taken":damage_taken,"kills":kills,"peak_attackers":peak_slots}},"  "))
	announce("Saved session to user data folder")

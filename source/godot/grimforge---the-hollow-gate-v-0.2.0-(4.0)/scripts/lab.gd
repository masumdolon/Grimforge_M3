extends Node2D
## True side-scrolling medium-sword laboratory. X = movement; Y = gravity/jump only.
const GROUND_Y: float = 455.0
const GRAVITY: float = 1500.0
const VERTICAL_REACH: float = 64.0
const BODY_HEIGHT: float = 118.0
const DODGE_DURATION: float = 0.44
const Actor = preload("res://scripts/actor.gd")
var player: Actor
var enemies: Array[Actor] = []
var camera: Camera2D
var hud: Label
var message: Label
var stamina_meter: ProgressBar
var status_line: String = "Ready"
var notice: float = 0
var tuning: Dictionary = {"count":1.0,"slots":0.0,"wind":0.25,"active":0.10,"recover":0.33,"damage":34.0,"reach":78.0,"cost":100.0/3.0,"speed":182.0,"enemy_wind":0.65,"enemy_speed":104.0,"rest":1.6,"parry":0.20,"regen":38.0,"zoom":1.0,"dodge_distance":170.0,"jump_height":130.0}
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
var camera_pan: Vector2 = Vector2.ZERO
var low: bool = false
var follow_camera: bool = true
var actors: Node2D
var zoom_slider: HSlider

func _ready() -> void:
	add_key("move_left", KEY_A); add_key("move_right", KEY_D)
	add_key("move_left", KEY_LEFT); add_key("move_right", KEY_RIGHT)
	add_key("jump", KEY_W); add_key("jump", KEY_UP)
	add_key("dodge", KEY_SPACE); add_key("special", KEY_F); add_key("restart", KEY_R); add_key("lab_pause", KEY_P); add_key("lab_pause", KEY_ESCAPE)
	add_mouse("light", MOUSE_BUTTON_LEFT); add_mouse("guard", MOUSE_BUTTON_RIGHT)
	RenderingServer.set_default_clear_color(Color("17242a"))
	var backdrop = Sprite2D.new()
	backdrop.texture = preload("res://assets/cathedral.png")
	backdrop.centered = false
	backdrop.position = Vector2(-1600,-45)
	add_child(backdrop)
	actors = Node2D.new()
	actors.y_sort_enabled = false
	add_child(actors)
	camera = Camera2D.new()
	add_child(camera)
	camera.enabled = true
	camera.position = Vector2(190,275)
	make_ui()
	restart()
	paused_lab = true

func add_key(name: String, key: Key) -> void:
	if not InputMap.has_action(name): InputMap.add_action(name)
	var event = InputEventKey.new(); event.physical_keycode = key
	InputMap.action_add_event(name,event)
func add_mouse(name: String, button: MouseButton) -> void:
	if not InputMap.has_action(name): InputMap.add_action(name)
	var event = InputEventMouseButton.new(); event.button_index = button
	InputMap.action_add_event(name,event)
func restart() -> void:
	if is_instance_valid(player): player.hide(); player.queue_free()
	for e in enemies: e.hide(); e.queue_free()
	enemies.clear()
	player = Actor.new(); actors.add_child(player); player.setup(true)
	player.position = Vector2(0,GROUND_Y); player.facing = Vector2.RIGHT
	player.floor_y = GROUND_Y; player.z_index = 1
	for i in range(int(tuning.count)):
		var e = Actor.new(); actors.add_child(e); e.setup(false)
		e.position = Vector2(205.0+floorf(float(i)*0.5)*105.0 if i%2==0 else -205.0-floorf(float(i)*0.5)*105.0,GROUND_Y)
		e.floor_y = GROUND_Y
		e.facing = Vector2.RIGHT if player.position.x >= e.position.x else Vector2.LEFT
		e.rest = 0.3+0.35*i; e.sequence = i
		enemies.append(e)
	stamina = 100; stamina_delay = 0; parry_timer = 0; parry_cd = 0; invul = 0
	special_ready = true; charge = 0; riposte = null; gap = 0; sim_time = 0
	strikes = 0; hits = 0; blocks = 0; parries = 0; dodges = 0; damage_taken = 0; kills = 0; peak_slots = 0
	paused_lab = false; guarding = false; status_line = "Ready"; notice = 2.0
	feedback = 0.0; camera_pan = Vector2.ZERO; camera.position = Vector2(190.0/float(tuning.zoom),275)
func announce(s: String) -> void:
	status_line = s; notice = 1.4
func spend(value: float) -> bool:
	if not infinite and stamina+0.001 < value:
		announce("Not enough stamina"); return false
	if not infinite: stamina = maxf(0,stamina-value)
	stamina_delay = 0.35
	return true
func motion() -> Vector2:
	return Vector2(Input.get_axis("move_left","move_right"),0.0)
func on_ground() -> bool:
	return player.position.y >= GROUND_Y-0.01 and player.vertical_velocity >= 0.0
func begin_jump() -> bool:
	if not on_ground() or not player.action.is_empty() or player.stun > 0.0 or guarding:
		return false
	player.vertical_velocity = -sqrt(2.0*GRAVITY*float(tuning.jump_height))
	return true
func gravity_step(dt: float) -> void:
	if on_ground():
		player.position.y = GROUND_Y
		player.vertical_velocity = 0.0
		return
	player.position.y += player.vertical_velocity*dt+0.5*GRAVITY*dt*dt
	player.vertical_velocity += GRAVITY*dt
	if player.position.y >= GROUND_Y:
		player.position.y = GROUND_Y
		player.vertical_velocity = 0.0
func dodge_progress(t: float, duration: float) -> float:
	return 0.5-0.5*cos(PI*clampf(t/duration,0.0,1.0))
func dodge_step(a: Dictionary, dt: float) -> void:
	var old_t: float = float(a.t)
	a.t = minf(old_t+dt,float(a.duration))
	var fraction: float = dodge_progress(float(a.t),float(a.duration))-dodge_progress(old_t,float(a.duration))
	player.position.x += float(a.dir_x)*float(a.distance)*fraction
func begin_attack(special: bool) -> void:
	if not player.action.is_empty() or player.stun > 0 or guarding: return
	if not special and is_instance_valid(riposte) and riposte.hp > 0 and riposte.parried > 0 and on_ground() and absf(player.position.x-riposte.position.x) < 160.0:
		if not spend(10): return
		player.facing = Vector2.RIGHT if riposte.position.x >= player.position.x else Vector2.LEFT
		player.action = {"kind":"riposte","t":0.0,"wind":0.38,"active":0.10,"duration":1.08,"damage":100.0,"reach":160.0,"target":riposte,"hit":[]}
		invul = 1.08; riposte.stun = 1.25; riposte.action.clear(); riposte.parried = 0; riposte = null
		strikes += 1; announce("RIPOSTE"); return
	if special and not special_ready:
		announce("Special recharges after 3 defeats"); return
	if not spend(40.0 if special else float(tuning.cost)): return
	var wind = 0.32 if special else float(tuning.wind)
	var active = 0.10 if special else float(tuning.active)
	player.action = {"kind":"special" if special else "light","t":0.0,"wind":wind,"active":active,"duration":0.86 if special else wind+active+float(tuning.recover),"damage":68.0 if special else float(tuning.damage),"reach":114.0 if special else float(tuning.reach),"hit":[]}
	parry_timer = 0; strikes += 1
	if special: special_ready = false; charge = 0; announce("Piercing thrust")
func begin_dodge(dir: Vector2) -> void:
	if not on_ground() or not player.action.is_empty() or player.stun > 0 or not spend(15): return
	var dx: float = signf(dir.x) if absf(dir.x) > 0.01 else player.facing.x
	player.facing = Vector2(dx,0.0)
	# Snapshot distance at action start; editing the slider affects the next dodge.
	player.action = {"kind":"dodge","t":0.0,"wind":0.0,"duration":DODGE_DURATION,"dir_x":dx,"distance":float(tuning.dodge_distance)}
	parry_timer = 0; guarding = false; dodges += 1
func in_range(attacker: Actor, target: Actor, reach: float, _arc: float) -> bool:
	var d: Vector2 = target.position-attacker.position
	return absf(d.y) <= VERTICAL_REACH and absf(d.x) <= reach+14.0 and d.x*attacker.facing.x >= -0.001
func hurt_enemy(e: Actor, amount: float) -> void:
	if e.hp <= 0: return
	e.hp = maxf(0,e.hp-amount); e.flash=0.16; hits += 1; feedback = 0.045
	if e.hp <= 0:
		e.action.clear(); kills += 1
		if not special_ready:
			charge += 1
			if charge >= 3: special_ready = true; charge = 0; announce("SPECIAL READY")
	else: announce("Hit  %d" % int(amount))
func receive_hit(e: Actor) -> void:
	if invul > 0 or player.hp <= 0 or god: return
	if player.action.get("kind", "") == "dodge" and float(player.action.t) >= 0.055 and float(player.action.t) <= 0.35: return
	var front: bool = (e.position.x-player.position.x)*player.facing.x >= -0.001
	if guarding and front:
		if parry_timer > 0:
			e.parried = 2.0; e.stun = 2.0; e.action.clear(); riposte = e; stamina = minf(100,stamina+12); parries += 1; feedback = 0.075; announce("PARRY  /  LMB to finish"); return
		if infinite or stamina >= 18:
			spend(18); blocks += 1; announce("BLOCK"); return
		stamina = 0; player.stun = 0.65; guarding = false; parry_timer = 0; announce("Guard broken")
	player.hp = maxf(0,player.hp-1); player.flash=0.18; invul = 0.32; damage_taken += 1; feedback = 0.045
	if player.hp > 0: announce("Wounded")
func player_step(dt: float) -> void:
	var dir: Vector2 = motion()
	player.walking = 0.0
	player.stun = maxf(0,player.stun-dt); invul = maxf(0,invul-dt); parry_timer = maxf(0,parry_timer-dt); parry_cd = maxf(0,parry_cd-dt); stamina_delay = maxf(0,stamina_delay-dt)
	var mouse_world = not panel.get_global_rect().has_point(get_viewport().get_mouse_position()) and not Input.is_mouse_button_pressed(MOUSE_BUTTON_MIDDLE)
	guarding = mouse_world and Input.is_action_pressed("guard") and player.action.is_empty() and player.stun <= 0 and stamina > 0
	if guarding and Input.is_action_just_pressed("guard") and parry_cd <= 0:
		parry_timer = float(tuning.parry); parry_cd = 0.56
	if mouse_world and Input.is_action_just_pressed("light"): begin_attack(false)
	if Input.is_action_just_pressed("special"): begin_attack(true)
	if Input.is_action_just_pressed("dodge"): begin_dodge(dir)
	if Input.is_action_just_pressed("jump"): begin_jump()
	if player.action.is_empty() and player.stun <= 0:
		if dir.length() > 0.01:
			if absf(dir.x) > 0.01: player.facing = Vector2(signf(dir.x),0.0)
			var speed: float = 88.0 if guarding else float(tuning.speed)
			player.position += dir*speed*dt; player.walking = speed*dir.length()
		if not guarding and stamina_delay <= 0: stamina = minf(100,stamina+float(tuning.regen)*dt)
	elif not player.action.is_empty():
		var a: Dictionary = player.action
		if a.kind == "dodge":
			dodge_step(a,dt)
		else:
			a.t = float(a.t)+dt
			if a.t >= float(a.wind)-0.025 and a.t <= float(a.wind)+0.075:
				player.position += player.facing*(166.0 if a.kind == "special" else 70.0)*dt
			if a.t >= a.wind and a.t <= a.wind+a.active+dt:
				for e in enemies:
					if e.hp <= 0 or e in a.hit: continue
					if a.kind == "riposte" and e != a.target: continue
					if in_range(player,e,float(a.reach),0.32 if a.kind == "special" else 1.15) or a.kind == "riposte":
						a.hit.append(e); hurt_enemy(e,float(a.damage))
		if a.t >= a.duration: player.action.clear(); stamina_delay = 0.35
	gravity_step(dt)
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
		var delta = player.position-e.position
		var distance: float = absf(delta.x)
		var toward: Vector2 = Vector2.RIGHT if delta.x >= 0.0 else Vector2.LEFT
		if not e.action.is_empty():
			var a = e.action; a.t = float(a.t)+dt
			if a.t < float(a.wind)-0.24: e.facing = Vector2.RIGHT if toward.x >= 0.0 else Vector2.LEFT
			if a.t >= a.next and int(a.remaining) > 0:
				if in_range(e,player,float(a.reach),1.03): receive_hit(e)
				if e.action.is_empty(): active_count -= 1; continue
				a.last_contact = float(a.next); a.remaining = int(a.remaining)-1; a.next = float(a.next)+0.48
			if a.t >= a.duration: e.action.clear(); e.rest = float(tuning.rest); active_count -= 1
			continue
		if passive: continue
		e.facing = Vector2.RIGHT if toward.x >= 0.0 else Vector2.LEFT
		var can_attack = active_count < limit and gap <= 0 and e.rest <= 0
		var reach = 78.0
		var target_dist = reach*0.84 if can_attack else 134.0
		if distance > target_dist+6.0:
			var vel = toward*float(tuning.enemy_speed)*(1.0 if can_attack else 0.67)
			e.position += vel*dt; e.walking = vel.length()
		elif distance < target_dist-13.0:
			e.position -= toward*dt*52.0; e.walking = 52.0
		if can_attack and distance <= reach+6.0 and absf(delta.y) <= VERTICAL_REACH:
			var wind = float(tuning.enemy_wind); var count = 1 if e.sequence%4 == 0 else (2 if e.sequence%4 == 1 else (3 if e.sequence%4 == 2 else 1))
			e.sequence += 1; e.action = {"kind":"enemy","t":0.0,"wind":wind,"next":wind,"remaining":count,"duration":wind+float(count-1)*0.48+0.42,"reach":reach}
			active_count += 1; gap = 0.32
	peak_slots = maxi(peak_slots,active_count)
func constrain() -> void:
	var all: Array[Actor] = [player]
	for e in enemies:
		if e.hp > 0: all.append(e)
	# Bodies only separate horizontally; a sufficiently high jump can cross an enemy.
	# A grounded dodge can pass enemies without shoving them out of position.
	for i in range(all.size()):
		for j in range(i+1,all.size()):
			var a: Actor = all[i]; var b: Actor = all[j]
			if absf(a.position.y-b.position.y) >= BODY_HEIGHT: continue
			if a.action.get("kind", "") == "dodge" or b.action.get("kind", "") == "dodge": continue
			var dx: float = b.position.x-a.position.x
			if absf(dx) < 28.0:
				var direction: float = 1.0 if dx >= 0.0 else -1.0
				var push: float = (28.0-absf(dx))*0.5*direction
				a.position.x -= push; b.position.x += push
	for a in all:
		a.position.x = clampf(a.position.x,-1320.0,1320.0)
		if a != player: a.position.y = GROUND_Y
		else: a.position.y = minf(a.position.y,GROUND_Y)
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
		if not paused_lab and not on_ground(): gravity_step(dt)
		player.pose(0,guarding,telegraphs)
		for e in enemies: e.pose(0,false,telegraphs)
	var z: float = float(tuning.zoom)
	camera.zoom = Vector2(z,z)
	if follow_camera:
		var target: Vector2 = Vector2(player.position.x+150.0/z,GROUND_Y-145.0 if z > 1.3 else 275.0)+camera_pan
		camera.position = camera.position.lerp(target,minf(1.0,dt*8.0))
	player.sync_visual(low)
	for e in enemies: e.sync_visual(low)
	stamina_meter.value = stamina
	var state = "PAUSED  /  P to begin" if paused_lab else ("DEFEATED  /  R to retry" if player.hp <= 0 else ("COURT CLEARED  /  R to retry" if kills == enemies.size() else (status_line if notice > 0 else "")))
	message.text = state
	hud.text = "VITALITY  %d / 3     SPECIAL  %s\nDefeated %d / %d   |   %.1f s\nAttacks %d  ·  Hits %d  ·  Parries %d\nBlocks %d  ·  Dodges %d  ·  Damage %d\nPeak simultaneous attackers: %d" % [int(player.hp),"READY" if special_ready else "%d/3"%charge,kills,enemies.size(),sim_time,strikes,hits,parries,blocks,dodges,damage_taken,peak_slots]
func text(parent: Control, value: String, size: int = 14, color: Color = Color("d5d9d3")) -> Label:
	var label = Label.new(); label.mouse_filter=Control.MOUSE_FILTER_IGNORE; label.text = value; label.add_theme_font_size_override("font_size",size); label.add_theme_color_override("font_color",color); parent.add_child(label); return label
func slider(parent: Control, key: String, label: String, lo: float, hi: float, step: float) -> void:
	var line = HBoxContainer.new(); parent.add_child(line)
	var title = text(line,label,12); title.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	var value = text(line,"%.2f"%float(tuning[key]),12,Color("e3bc81"))
	var s = HSlider.new(); s.min_value=lo; s.max_value=hi; s.step=step; s.value=float(tuning[key]); s.focus_mode=Control.FOCUS_NONE; s.custom_minimum_size=Vector2(76,0); parent.add_child(s)
	s.value_changed.connect(func(v: float): tuning[key]=v; value.text="%.2f"%v)
	if key == "zoom": zoom_slider=s
func toggle(parent: Control, label: String, checked: bool, callback: Callable) -> void:
	var c = CheckButton.new(); c.text = label; c.button_pressed = checked; c.focus_mode = Control.FOCUS_NONE; c.toggled.connect(callback); parent.add_child(c)
func make_ui() -> void:
	var canvas = CanvasLayer.new(); add_child(canvas)
	var left = MarginContainer.new(); canvas.add_child(left); left.position=Vector2(18,12); left.mouse_filter=Control.MOUSE_FILTER_IGNORE
	var info = VBoxContainer.new(); left.add_child(info); info.mouse_filter=Control.MOUSE_FILTER_IGNORE
	text(info,"GRIMFORGE  /  THE HOLLOW GATE",23,Color("e6cb9b")); text(info,"2D COMBAT LAB  ·  MEDIUM SWORD  ·  v0.2.0",12,Color("9fb2b5"))
	hud = text(info,"",13); stamina_meter=ProgressBar.new(); stamina_meter.custom_minimum_size=Vector2(300,9); stamina_meter.show_percentage=false; stamina_meter.max_value=100; stamina_meter.value=100; info.add_child(stamina_meter); stamina_meter.mouse_filter=Control.MOUSE_FILTER_IGNORE
	message = text(info,"Ready",17,Color("ffcb87")); message.add_theme_color_override("font_shadow_color",Color.BLACK)
	var bottom = Label.new(); canvas.add_child(bottom); bottom.set_anchors_and_offsets_preset(Control.PRESET_BOTTOM_LEFT); bottom.position=Vector2(18,get_viewport().get_visible_rect().size.y-37); bottom.text="A/D Move  W Jump  LMB Strike  RMB Guard  SPACE Dodge  F Special  R Reset  P Pause"; bottom.add_theme_font_size_override("font_size",12); bottom.add_theme_color_override("font_color",Color("c8ccc7")); bottom.mouse_filter=Control.MOUSE_FILTER_IGNORE
	panel=PanelContainer.new(); canvas.add_child(panel); panel.set_anchors_and_offsets_preset(Control.PRESET_RIGHT_WIDE); panel.offset_left=-275; panel.offset_right=-8; panel.offset_top=8; panel.offset_bottom=-8
	var skin=StyleBoxFlat.new(); skin.bg_color=Color("182127f2"); skin.border_color=Color("586566"); skin.set_border_width_all(1); skin.set_corner_radius_all(6); skin.content_margin_left=12; skin.content_margin_right=12; skin.content_margin_top=10; skin.content_margin_bottom=10; panel.add_theme_stylebox_override("panel",skin)
	var scroll=ScrollContainer.new(); panel.add_child(scroll); scroll.horizontal_scroll_mode=ScrollContainer.SCROLL_MODE_DISABLED
	var content=VBoxContainer.new(); content.size_flags_horizontal=Control.SIZE_EXPAND_FILL; scroll.add_child(content); content.add_theme_constant_override("separation",5)
	text(content,"ENCOUNTER SETUP",17,Color("e6cb9b"))
	text(content,"Starts paused for art inspection.",11,Color("9fb2b5"))
	var choice=OptionButton.new(); choice.focus_mode=Control.FOCUS_NONE; content.add_child(choice)
	for i in range(1,6): choice.add_item("1 vs %d"%i,i)
	choice.item_selected.connect(func(index: int): tuning.count=float(index+1); restart())
	var restart_button=Button.new(); restart_button.text="START / RESET ENCOUNTER"; restart_button.focus_mode=Control.FOCUS_NONE; content.add_child(restart_button); restart_button.pressed.connect(restart)
	slider(content,"slots","Attack slots (0 auto)",0,5,1)
	text(content,"PLAYER / TIMING",15,Color("e6cb9b"))
	slider(content,"wind","Anticipation (s)",0.10,0.65,0.01); slider(content,"active","Contact (s)",0.05,0.25,0.01); slider(content,"recover","Recovery (s)",0.12,0.75,0.01); slider(content,"damage","Damage",10,100,1); slider(content,"reach","Reach (px)",40,144,2); slider(content,"cost","Stamina cost",10,60,0.01); slider(content,"speed","Move speed",100,290,5); slider(content,"dodge_distance","Dodge dist. (px)",60,320,5); slider(content,"jump_height","Jump height (px)",80,180,5); slider(content,"parry","Parry window (s)",0.08,0.35,0.01); slider(content,"regen","Stamina / second",15,70,1)
	text(content,"ENEMY / PRESSURE",15,Color("e6cb9b")); slider(content,"enemy_wind","Telegraph (s)",0.30,1.2,0.02); slider(content,"enemy_speed","Approach speed",48,192,4); slider(content,"rest","Combo rest (s)",0.4,3,0.05)
	text(content,"DISPLAY / PRACTICE",15,Color("e6cb9b")); slider(content,"zoom","Camera zoom",0.65,2.2,0.05)
	text(content,"Wheel: zoom  ·  MMB drag: pan\nHome: center camera",12,Color("9fb2b5"))
	toggle(content,"Follow player",true,func(v: bool): follow_camera=v)
	toggle(content,"Enemy telegraphs",true,func(v: bool): telegraphs=v); toggle(content,"Low graphics (no slash trails)",false,func(v: bool): low=v); toggle(content,"Invulnerable",false,func(v: bool): god=v); toggle(content,"Infinite stamina",false,func(v: bool): infinite=v); toggle(content,"Passive enemies",false,func(v: bool): passive=v)
	var save=Button.new(); save.text="SAVE TUNING + SESSION"; save.focus_mode=Control.FOCUS_NONE; content.add_child(save); save.pressed.connect(save_report)
	text(content,"Changes apply to future actions.\nReset the encounter to retest.",11,Color("9fb2b5"))
func save_report() -> void:
	var file=FileAccess.open("user://grimforge_2d_lab_session.json",FileAccess.WRITE)
	if file == null: announce("Save failed"); return
	file.store_string(JSON.stringify({"version":"0.2.0","tuning":tuning,"results":{"seconds":sim_time,"strikes":strikes,"hits":hits,"parries":parries,"blocks":blocks,"dodges":dodges,"damage_taken":damage_taken,"kills":kills,"peak_attackers":peak_slots}},"  "))
	announce("Saved session to user data folder")

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventMouseButton:
		if event.button_index == MOUSE_BUTTON_WHEEL_UP and event.pressed:
			zoom_slider.value = clampf(float(tuning.zoom)+0.10,0.65,2.2)
		elif event.button_index == MOUSE_BUTTON_WHEEL_DOWN and event.pressed:
			zoom_slider.value = clampf(float(tuning.zoom)-0.10,0.65,2.2)
	if event is InputEventMouseMotion and Input.is_mouse_button_pressed(MOUSE_BUTTON_MIDDLE):
		var shift: Vector2 = -event.relative/float(tuning.zoom)
		camera_pan += shift
		camera.position += shift
	if event is InputEventKey and event.pressed and not event.echo and event.keycode == KEY_HOME:
		camera_pan = Vector2.ZERO
		camera.position = Vector2(player.position.x+150.0/float(tuning.zoom),GROUND_Y-145.0 if float(tuning.zoom)>1.3 else 275.0)

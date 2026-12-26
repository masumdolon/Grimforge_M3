extends Node2D
## Visual-only articulated illustrated rig. Simulation owns position, action and damage.
var hp: float = 100.0
var facing: Vector2 = Vector2.RIGHT
var action: Dictionary = {}
var stun: float = 0.0
var parried: float = 0.0
var rest: float = 0.0
var sequence: int = 0
var walking: float = 0.0
var flash: float = 0.0
var is_player: bool = false
var parts: Dictionary = {}
var phase: float = 0.0
var guarding: bool = false
var telegraph: bool = true
var previous_x: float = 0.0
var foot_init: bool = false
var sign_x: float = 1.0
var low: bool = false
var floor_y: float = 455.0
var vertical_velocity: float = 0.0
func setup(hero: bool) -> void:
	is_player = hero
	hp = 3.0 if hero else 100.0
	var prefix: String = "warden" if hero else "hollow"
	for part in ["torso", "head", "upperarm", "forearm", "thigh", "shin", "boot", "cloak"]:
		parts[part] = load("res://assets/%s_%s.png" % [prefix,part])
	parts["sword"] = preload("res://assets/sword.png")
func pose(dt: float, guard: bool, show_telegraph: bool) -> void:
	guarding = guard
	telegraph = show_telegraph
	flash = maxf(0.0,flash-dt)
	if absf(facing.x) > 0.15: sign_x = signf(facing.x)
	if not foot_init:
		previous_x = position.x
		foot_init = true
	if walking > 0.0:
		phase = fposmod(phase+absf(position.x-previous_x)*TAU/72.0,TAU)
		
	previous_x = position.x
	queue_redraw()
func sync_visual(low_mode: bool) -> void:
	low = low_mode
	transform = Transform2D(Vector2(sign_x,0.0),Vector2(0.0,1.0),position)
func step_foot(cycle: float) -> Vector2:
	var u: float = fposmod(cycle,1.0)
	if u < 0.5:
		return Vector2(18.0-72.0*u,0.0)
	return Vector2(-18.0+72.0*(u-0.5),-sin((u-0.5)*TAU)*11.0)
func sprite(part: String, p: Vector2, pivot: Vector2, angle: float = 0.0, tint: Color = Color.WHITE) -> void:
	draw_set_transform(p,angle,Vector2.ONE)
	var tex: Texture2D = parts[part]
	draw_texture_rect(tex,Rect2(-pivot,tex.get_size()*0.5),false,tint)
	draw_set_transform(Vector2.ZERO)
func limb(part: String, start: Vector2, end: Vector2, tint: Color) -> void:
	var angle: float = Vector2.DOWN.angle_to(end-start)
	sprite(part,start,Vector2(20,7),angle,tint)
func joint(a: Vector2, b: Vector2, l1: float, l2: float, bend: float) -> Vector2:
	var v: Vector2 = b-a
	var d: float = clampf(v.length(),absf(l1-l2)+0.1,l1+l2-0.1)
	var u: Vector2 = v.normalized() if v.length() > 0.001 else Vector2.DOWN
	var along: float = (l1*l1-l2*l2+d*d)/(2.0*d)
	return a+u*along+Vector2(-u.y,u.x)*sqrt(maxf(0.0,l1*l1-along*along))*bend
func leg(hip: Vector2, ankle: Vector2, tint: Color) -> void:
	var knee: Vector2 = joint(hip,ankle,36,36,-1)
	limb("thigh",hip,knee,tint)
	limb("shin",knee,ankle,tint)
	sprite("boot",ankle,Vector2(17,16),0,tint)
func arm(shoulder: Vector2, hand: Vector2, tint: Color) -> void:
	var elbow: Vector2 = joint(shoulder,hand,30,29,1)
	limb("upperarm",shoulder,elbow,tint)
	limb("forearm",elbow,hand,tint)
func _draw() -> void:
	if parts.is_empty(): return
	var dead: bool = hp <= 0
	var kind: String = str(action.get("kind",""))
	var t: float = float(action.get("t",0.0))
	var wind: float = float(action.get("wind",0.25))
	var duration: float = float(action.get("duration",0.68))
	var active: float = float(action.get("active",0.1))
	if kind == "enemy":
		# Re-anticipate each combo contact, not just the first.
		var contact: float = float(action.get("next",wind))
		var last: float = float(action.get("last_contact",-10.0))
		if t < last+0.10:
			wind = last
		elif int(action.get("remaining",0)) > 0:
			wind = contact
		else:
			wind = last
	var attack: bool = kind in ["light","special","riposte","enemy"]
	var pre: float = smoothstep(maxf(0.0,wind-0.28) if kind == "enemy" else 0.0,maxf(0.01,wind),t) if attack and t < wind else 0.0
	var follow: float = 0.0
	if attack and t >= wind:
		follow = 1.0-smoothstep(wind+active,maxf(wind+active+0.01,duration),t)
	var dodge: float = sin(clampf(t/maxf(duration,0.01),0.0,1.0)*PI) if kind == "dodge" else 0.0
	var airborne: bool = position.y < floor_y-0.5
	var pace: float = 1.0 if walking > 0.0 and not airborne else 0.0
	var step_a: Vector2 = step_foot(phase/TAU)
	var step_b: Vector2 = step_foot(phase/TAU+0.5)
	var crouch: float = pre*7.0+follow*6.0+dodge*24.0+(7.0 if guarding else 0.0)
	var lean: float = -pre*12.0+follow*16.0+dodge*24.0+pace*7.0+(5.0 if airborne else 0.0)-8.0*clampf(flash/0.16,0.0,1.0)
	var hip: Vector2 = Vector2(lean*0.45,-78+crouch+absf(sin(phase))*2.0*pace)
	var shoulder: Vector2 = hip+Vector2(lean*0.48,-48)
	var front: Vector2 = Vector2(step_a.x+8.0,-12+step_a.y)
	var back: Vector2 = Vector2(step_b.x-8.0,-12+step_b.y)
	if pace == 0.0:
		front = Vector2(17+follow*14.0,-12)
		back = Vector2(-18-pre*10.0,-12)
	if airborne:
		var rise: float = clampf(-vertical_velocity/600.0,-1.0,1.0)
		front = Vector2(22.0+rise*5.0,-31.0-14.0*maxf(rise,0.0))
		back = Vector2(-25.0,-19.0-18.0*maxf(rise,0.0))
	# Keep feet within leg reach.
	front = hip+(front-hip).limit_length(70.5)
	back = hip+(back-hip).limit_length(70.5)
	var sword_angle: float = -0.72
	var hand: Vector2 = shoulder+Vector2(29,36)
	if attack:
		if t < wind:
			sword_angle = lerpf(-0.72,-2.70,pre)
			hand = shoulder+Vector2(lerpf(29,-20,pre),lerpf(36,-12,pre))
		else:
			var strike: float = smoothstep(wind,wind+active,t)
			if kind in ["special","riposte"]:
				sword_angle = lerpf(-0.10,0.05,strike)
				hand = shoulder+Vector2(18+38*follow,21)
			else:
				sword_angle = lerpf(-2.70,0.85,strike)
				sword_angle = lerpf(-0.72,sword_angle,follow)
				hand = shoulder+Vector2(29+26*follow,36-16*follow)
	elif guarding:
		sword_angle = -1.25; hand = shoulder+Vector2(30,10)
	elif dodge > 0.0:
		sword_angle = 0.40; hand = shoulder+Vector2(-10,32)
	var tint: Color = Color(1.15,0.78,0.62) if flash > 0.0 else Color.WHITE
	var far: Color = tint*Color(0.58,0.66,0.65,1)
	# Shadow remains on the ground, regardless of body pose.
	draw_set_transform(Vector2(0,floor_y-position.y-1.0),0,Vector2(1.0,0.20))
	draw_circle(Vector2.ZERO,28.0,Color(0.02,0.035,0.04,0.42/(1.0+maxf(0.0,floor_y-position.y)/100.0)))
	draw_set_transform(Vector2.ZERO)
	# Actor transform mirrors local right-facing art.
	if dead:
		draw_set_transform(Vector2(0,-10),-1.43,Vector2(0.78,0.78))
		draw_texture_rect(parts["torso"],Rect2(Vector2(-32,-70),Vector2(64,76)),false,Color(0.45,0.46,0.45))
		draw_texture_rect(parts["head"],Rect2(Vector2(-27,-105),Vector2(64,49)),false,Color(0.45,0.46,0.45))
		draw_set_transform(Vector2.ZERO)
		return
	if not low and attack and t >= wind and t < wind+active+0.04:
		var arc: PackedVector2Array = PackedVector2Array()
		for i in range(15):
			var a: float = lerpf(-2.2,0.75,float(i)/14.0)
			arc.append(shoulder+Vector2.from_angle(a)*112.0)
		draw_polyline(arc,Color(0.92,0.72,0.45,0.43),3.0,true)
	sprite("cloak",shoulder+Vector2(-14,0),Vector2(38,10),-lean*0.014+sin(phase)*0.025,far)
	leg(hip+Vector2(-9,0),back,far)
	arm(shoulder+Vector2(-10,5),shoulder+Vector2(9,39),far)
	leg(hip+Vector2(8,0),front,tint)
	sprite("torso",hip,Vector2(32,65),lean*0.006,tint)
	sprite("head",shoulder+Vector2(lean*0.14,-19),Vector2(31,37),lean*0.004,tint)
	var arm_origin: Vector2 = shoulder+Vector2(10,4)
	hand = arm_origin+(hand-arm_origin).limit_length(58.5)
	arm(arm_origin,hand,tint)
	sprite("sword",hand,Vector2(17,16),sword_angle,tint)
	if not is_player:
		draw_rect(Rect2(-28,-160,56,4),Color(0.03,0.05,0.06,0.9))
		draw_rect(Rect2(-28,-160,56*hp/100.0,4),Color("b47660"))
		if telegraph and attack and t < wind:
			draw_arc(Vector2(0,-168),7,-PI,PI,20,Color("f6bc74"),2,true)
		if parried > 0.0: draw_circle(Vector2(0,-174),4,Color("efd39a"))
	if stun > 0.0: draw_arc(Vector2(0,-157),15,PI,TAU,16,Color("e9c78a"),2,true)

/* Original FORGE calisthenics catalog and local generator. No third-party program data. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.CaliEngine=api;})(typeof globalThis!=='undefined'?globalThis:this,()=>{
'use strict';
const rows=[
 ['Wall push-up','chest',['triceps','front-delts'],'floor',0,'push','reps',10,'Use a solid wall; lower with control.',['wrist','shoulder']],
 ['Knee push-up','chest',['triceps','front-delts'],'floor',0,'push','reps',8,'Keep shoulders and hips moving together.',['wrist','shoulder']],
 ['Push-up','chest',['triceps','front-delts'],'floor',1,'push','reps',8,'Brace the trunk and control the lowering phase.',['wrist','shoulder']],
 ['Close-grip push-up','triceps',['chest','front-delts'],'floor',2,'push','reps',6,'Keep elbows comfortable and wrists supported.',['wrist','elbow','shoulder']],
 ['Pike push-up','front-delts',['triceps'],'floor',2,'push','reps',6,'Keep the movement slow; stop before shoulder discomfort.',['wrist','shoulder']],
 ['Prone Y raise','rear-delts',['traps'],'floor',0,'pull','reps',10,'Lift the arms gently without arching the lower back.',['shoulder']],
 ['Prone reverse fly','rear-delts',['traps'],'floor',0,'pull','reps',10,'Keep the neck neutral and lift within a comfortable range.',['shoulder']],
 ['Prone lat sweep','lats',['rear-delts'],'floor',1,'pull','reps',10,'Sweep arms alongside the body slowly without shrugging.',['shoulder']],
 ['Supported scapular pull','lats',['traps'],'bar',0,'pull','reps',6,'Use a stable rated bar and foot support; move through the shoulder blades.',['shoulder','elbow']],
 ['Assisted pull-up','lats',['biceps'],'bar',1,'pull','reps',5,'Use foot assistance or a suitable band; lower under control.',['shoulder','elbow']],
 ['Pull-up','lats',['biceps','forearms'],'bar',2,'pull','reps',5,'Use a secure bar; avoid swinging or rushing the descent.',['shoulder','elbow']],
 ['Chin-up','biceps',['lats','forearms'],'bar',2,'pull','reps',5,'Use a comfortable grip and avoid momentum.',['shoulder','elbow','wrist']],
 ['Ring row','lats',['biceps','rear-delts'],'rings',1,'pull','reps',8,'Set rings at a suitable height; adjust difficulty with foot position.',['shoulder','elbow']],
 ['Ring push-up','chest',['triceps','front-delts'],'rings',2,'push','reps',6,'Use securely anchored rings and maintain a stable trunk.',['wrist','shoulder']],
 ['Bodyweight squat','quads',['glutes','hamstrings'],'floor',0,'legs','reps',12,'Descend in a comfortable range with feet planted.',['knee','hip']],
 ['Reverse lunge','quads',['glutes'],'floor',1,'legs','reps',8,'Alternate sides and keep balance.',['knee','hip']],
 ['Split squat','quads',['glutes'],'floor',1,'legs','reps',8,'Use a stable stance; record total controlled repetitions.',['knee','hip']],
 ['Glute bridge','glutes',['hamstrings'],'floor',0,'legs','reps',12,'Press through the feet and avoid excessive back arch.',['hip','lower-back']],
 ['Single-leg bridge','glutes',['hamstrings'],'floor',2,'legs','reps',8,'Keep hips level; record total repetitions.',['hip','lower-back']],
 ['Heel raise','calves',[],'floor',0,'legs','reps',15,'Rise and lower slowly; use a stable support as needed.',[]],
 ['Dead bug','abs',['lower-back'],'floor',0,'core','reps',8,'Alternate limbs with a controlled trunk position.',['lower-back']],
 ['Forearm plank','abs',['front-delts'],'floor',0,'core','hold',20,'Stop before the lower back sags; breathe normally.',['shoulder','lower-back']],
 ['Side plank','abs',['side-delts'],'floor',1,'core','hold',15,'Use knee support if needed. Log the hold on one side.',['shoulder','lower-back']],
 ['Hollow tuck hold','abs',[],'floor',1,'core','hold',15,'Keep a comfortable tucked posture and breathe.',['lower-back']],
 ['Hollow body hold','abs',[],'floor',2,'core','hold',15,'Use a manageable lever and stop before losing control.',['lower-back']],
 ['Bird dog','lower-back',['glutes','abs'],'floor',0,'core','reps',8,'Alternate limbs without rotating the trunk.',['lower-back','wrist']],
 ['Supported hang','forearms',['lats'],'bar',0,'pull','hold',15,'Grip a rated bar with feet supported as needed.',['shoulder','elbow']],
 ['Tuck knee raise','abs',['forearms'],'bar',1,'core','reps',6,'Start from a stable hang; avoid swinging.',['shoulder','lower-back']],
 ['Hanging leg raise','abs',['forearms'],'bar',2,'core','reps',5,'Use only the controlled range you can manage.',['shoulder','lower-back']],
 ['Parallel bar support','triceps',['front-delts'],'parallel',1,'push','hold',15,'Use firmly anchored bars, with feet supported if needed.',['shoulder','wrist','elbow']],
 ['Assisted dip','triceps',['chest'],'parallel',1,'push','reps',6,'Use foot support and a comfortable shoulder range.',['shoulder','elbow']],
 ['Parallel bar dip','triceps',['chest'],'parallel',2,'push','reps',5,'Control the descent and keep the range comfortable.',['shoulder','elbow']],
 ['Seated tuck lift','abs',['triceps'],'parallel',1,'core','hold',10,'Use supports with feet close to the ground.',['wrist','shoulder']],
 ['Tuck L-sit','abs',['triceps'],'parallel',2,'core','hold',10,'Keep a manageable tuck; stop when support becomes unstable.',['wrist','shoulder']],
 ['L-sit','abs',['triceps'],'parallel',2,'core','hold',8,'Advanced goal; work within a controlled supported range.',['wrist','shoulder']],
 ['Easy marching','quads',['calves'],'floor',0,'warmup','timed',30,'March comfortably and gradually increase your range.',[]],
 ['Arm circles','front-delts',['rear-delts'],'floor',0,'warmup','timed',20,'Use small comfortable circles; slowly change direction.',['shoulder']],
 ['Ankle rocks','calves',[],'floor',0,'warmup','timed',25,'Gently shift forward and back using a stable support.',[]],
 ['Hip hinge rehearsal','hamstrings',['glutes'],'floor',0,'warmup','timed',25,'Practice a gentle unloaded hip hinge.',['hip','lower-back']],
 ['Easy squat rehearsal','quads',['glutes'],'floor',0,'warmup','timed',25,'Use a comfortable depth and slow pace.',['knee','hip']],
 ['Shoulder blade glide','traps',['rear-delts'],'floor',0,'warmup','timed',20,'Move shoulder blades gently without forcing range.',['shoulder']],
 ['Calf stretch','calves',[],'floor',0,'mobility','hold',25,'Use a stable wall; gentle stretch only, then switch sides.',[]],
 ['Seated hamstring stretch','hamstrings',[],'floor',0,'mobility','hold',25,'Keep the stretch gentle with a soft knee; do not force range.',['lower-back','hip']],
 ['Half-kneeling hip stretch','glutes',['quads'],'floor',0,'mobility','hold',25,'Use padding and a gentle comfortable position; switch sides.',['knee','hip']],
 ['Standing chest stretch','chest',['front-delts'],'floor',0,'mobility','hold',20,'Use a gentle wall-supported stretch and avoid shoulder pain.',['shoulder']],
 ['Gentle upper-back reach','traps',['lats'],'floor',0,'mobility','hold',20,'Reach comfortably and breathe normally.',['shoulder','lower-back']],
 ['Controlled step jacks','quads',['calves','side-delts'],'floor',0,'interval','timed',30,'Step side to side at a manageable pace.',['knee','shoulder']],
 ['Standing alternating knee lift','abs',['quads'],'floor',0,'interval','timed',30,'Alternate knees at a comfortable pace without rushing.',['hip','knee']],
 ['Timed bodyweight squat','quads',['glutes'],'floor',1,'interval','timed',25,'Prioritize controlled repetitions rather than speed.',['knee','hip']],
 ['Elevated mountain climber','abs',['front-delts','quads'],'floor',1,'interval','timed',20,'Use a secure fixed wall or surface, moving one knee at a time.',['wrist','shoulder','hip']],
 ['Shadow boxing footwork','side-delts',['abs','calves'],'floor',1,'interval','timed',30,'Keep the pace moderate and your stance stable.',['shoulder','knee']],
 ['Timed plank shoulder taps','abs',['front-delts'],'floor',2,'interval','timed',20,'Move slowly; use knee support as needed.',['shoulder','wrist','lower-back']],
 ['Incline push-up','chest',['triceps','front-delts'],'floor',0,'push','reps',10,'Hands on a stable bench or table; keep the body in one straight line.',['wrist','shoulder']],
 ['Decline push-up','chest',['front-delts','triceps'],'floor',2,'push','reps',6,'Feet on a stable raised surface; keep the neck neutral.',['shoulder','wrist']],
 ['Diamond push-up','triceps',['chest'],'floor',2,'push','reps',5,'Hands close under the chest; keep elbows tracking back.',['wrist','elbow']],
 ['Archer push-up','chest',['triceps'],'floor',2,'push','reps',4,'Shift weight toward one side while the other arm stays straight.',['wrist','shoulder','elbow']],
 ['Hindu push-up','chest',['front-delts','triceps'],'floor',2,'push','reps',6,'Flow from downward dog to cobra in one controlled arc.',['wrist','shoulder','lower-back']],
 ['Bench dip','triceps',['chest'],'floor',0,'push','reps',8,'Use a sturdy chair or bench; keep elbows pointing back and shoulders down.',['shoulder','elbow']],
 ['Inverted row','lats',['biceps','rear-delts'],'bar',1,'pull','reps',8,'Use a sturdy table or low bar; keep the body straight and pull the chest up.',['shoulder','elbow','lower-back']],
 ['Negative pull-up','lats',['biceps'],'bar',1,'pull','reps',4,'Step or jump to the top, then lower for three to five seconds.',['shoulder','elbow']],
 ['Nordic hamstring curl','hamstrings',['glutes'],'floor',2,'legs','reps',5,'Anchor the feet; lower slowly and catch yourself with the hands.',['knee','lower-back']],
 ['Glute kickback','glutes',['hamstrings'],'floor',0,'legs','reps',12,'Keep hips square; press the heel back without arching the lower back.',['hip','lower-back']],
 ['Superman hold','lower-back',['glutes'],'floor',0,'core','hold',20,'Lift arms and legs gently; keep the neck relaxed.',['lower-back']],
 ['Pistol squat progression','quads',['glutes'],'floor',2,'legs','reps',4,'Use a box or support for balance; lower only to a depth you control.',['knee','hip']],
 ['Jump squat','quads',['glutes','calves'],'floor',1,'interval','timed',25,'Land softly with knees tracking over the toes.',['knee','hip']],
 ['Burpee','quads',['chest','abs'],'floor',1,'interval','timed',30,'Step or jump back at a steady pace; keep the trunk braced.',['wrist','shoulder','knee']],
 ['Jumping jacks','side-delts',['calves','quads'],'floor',0,'interval','timed',30,'Land softly and keep arms moving at a manageable pace.',['shoulder','knee']],
 ['Bear crawl','abs',['front-delts','quads'],'floor',2,'interval','timed',20,'Knees hover just above the floor; keep the hips low and level.',['wrist','shoulder','knee']],
 ['Plank jacks','abs',['side-delts','calves'],'floor',1,'interval','timed',20,'Keep hips low and move the feet in and out together.',['wrist','shoulder','lower-back']],
 ['Hollow rock','abs',[],'floor',2,'core','reps',10,'Rock gently while pressing the lower back into the floor.',['lower-back']],
 ['Ab wheel rollout','abs',['lats','front-delts'],'floor',2,'core','reps',6,'Use a towel on the floor or a wheel; roll out only as far as you can control.',['shoulder','lower-back','wrist']],
 ['Side lunge','quads',['glutes'],'floor',1,'legs','reps',8,'Step wide and keep the opposite leg straight.',['knee','hip']],
 ['Step-up','quads',['glutes'],'floor',0,'legs','reps',10,'Use a stable step and push through the whole foot.',['knee','hip']],
 ['Wall sit','quads',['calves'],'floor',0,'legs','hold',30,'Keep knees over the ankles and your back against the wall.',['knee']],
 ['Single-leg heel raise','calves',[],'floor',1,'legs','reps',12,'Hold a support for balance; lower slowly.',[]],
 ['Cat-cow','lower-back',[],'floor',0,'mobility','timed',25,'Move slowly and breathe with each change of direction.',['lower-back']],
 ['Inchworm','hamstrings',['abs','front-delts'],'floor',1,'warmup','reps',6,'Walk the hands out to a plank, then walk the feet back in.',['wrist','shoulder','lower-back']],
 ['Wrist mobility rocks','forearms',[],'floor',0,'warmup','timed',20,'Rock forward and back gently on the hands; stop at any pain.',['wrist']],
 ['Doorway pec stretch','chest',['front-delts'],'floor',0,'mobility','hold',25,'Use a gentle doorway stretch and avoid shoulder pain.',['shoulder']],
 ['Thoracic rotation','lats',['traps'],'floor',0,'mobility','timed',25,'Rotate the upper back gently while the hips stay still.',['shoulder','lower-back']],
 ['Dumbbell goblet squat','quads',['glutes'],'dumbbells',0,'legs','reps',10,'Hold one dumbbell at the chest and keep the torso tall.',['knee','hip']],
 ['Dumbbell Romanian deadlift','hamstrings',['glutes','lower-back'],'dumbbells',1,'legs','reps',10,'Hinge at the hips with soft knees and a flat back.',['lower-back']],
 ['Dumbbell lunge','quads',['glutes'],'dumbbells',1,'legs','reps',8,'Step forward and keep the front knee over the ankle.',['knee']],
 ['Dumbbell bent-over row','lats',['biceps','rear-delts'],'dumbbells',0,'pull','reps',10,'Brace the trunk and pull the elbows toward the hips.',['lower-back','shoulder']],
 ['Dumbbell curl','biceps',['forearms'],'dumbbells',0,'pull','reps',10,'Keep elbows still and control the lowering phase.',['elbow']],
 ['Dumbbell shoulder press','front-delts',['side-delts','triceps'],'dumbbells',1,'push','reps',8,'Press overhead without arching the lower back.',['shoulder']],
 ['Dumbbell floor press','chest',['triceps','front-delts'],'dumbbells',0,'push','reps',8,'Lower until the upper arms touch the floor.',['shoulder']],
 ['Dumbbell overhead triceps extension','triceps',[],'dumbbells',0,'push','reps',10,'Keep elbows close to the head and move only the forearms.',['elbow','shoulder']],
 ['Dumbbell farmer carry','forearms',['traps','abs'],'dumbbells',0,'core','timed',30,'Walk tall with the weights at your sides.',['shoulder','lower-back']],
 ['Kettlebell swing','glutes',['hamstrings','lower-back'],'kettlebell',1,'interval','timed',30,'Hinge and snap the hips; keep the arms relaxed.',['lower-back','shoulder']],
 ['Kettlebell Turkish get-up','front-delts',['abs','glutes'],'kettlebell',2,'core','reps',3,'Move slowly and keep the weight locked overhead.',['shoulder','wrist']],
 ['Band pull-apart','rear-delts',['traps'],'bands',0,'pull','reps',15,'Pull the band apart at chest height.',['shoulder']],
 ['Band face pull','rear-delts',['traps'],'bands',0,'pull','reps',12,'Pull toward the face and keep the elbows high.',['shoulder']],
 ['Band row','lats',['biceps','rear-delts'],'bands',0,'pull','reps',12,'Keep the chest tall and the lower back neutral.',['lower-back']],
 ['Band chest press','chest',['triceps'],'bands',0,'push','reps',12,'Anchor the band behind you at chest height.',['shoulder']],
 ['Band lateral walk','glutes',['side-delts'],'bands',0,'legs','reps',12,'Keep the knees soft and step sideways slowly.',['knee','hip']],
 ['Band hip thrust','glutes',['hamstrings'],'bands',0,'legs','reps',12,'Keep ribs down and drive through the heels.',['lower-back']],
 ['Bench step-down','quads',['glutes'],'bench',0,'legs','reps',8,'Lower with control and keep the knee over the toes.',['knee']],
 ['Bench Bulgarian split squat','quads',['glutes'],'bench',2,'legs','reps',6,'Rear foot on the bench; keep the front knee over the ankle.',['knee','hip']],
 ['Bench hip thrust','glutes',['hamstrings'],'bench',0,'legs','reps',12,'Keep the shoulders on the bench and drive through the heels.',['lower-back']],
 ['Box jump','quads',['glutes','calves'],'box',1,'interval','timed',25,'Land softly with both feet and step back down.',['knee']],
 ['Jump rope','calves',['quads'],'jump-rope',0,'interval','timed',30,'Stay on the balls of the feet and keep the turns small.',['ankle','knee']],
 ['Skater jump','quads',['glutes'],'floor',1,'interval','timed',25,'Land softly on one leg and glide side to side.',['knee']],
 ['Glute bridge march','glutes',['hamstrings'],'floor',0,'legs','reps',12,'Lift and lower one knee at a time while the hips stay level.',['lower-back']],
 ['Suspension row','lats',['biceps','rear-delts'],'suspension',0,'pull','reps',10,'Lean back with straight arms and pull the chest toward the handles.',['lower-back','shoulder']],
 ['Suspension push-up','chest',['triceps','front-delts'],'suspension',1,'push','reps',8,'Keep the hands steady in the straps and the body in one line.',['wrist','shoulder']],
 ['Suspension hamstring curl','hamstrings',['glutes'],'suspension',1,'legs','reps',8,'Lift the hips and curl the heels toward you without sagging.',['lower-back','knee']],
 ['Suspension plank','abs',['front-delts'],'suspension',1,'core','hold',30,'Hold a straight line with the feet in the straps.',['wrist','shoulder']],
 ['Medicine ball slam','lats',['abs','front-delts'],'medball',1,'interval','timed',30,'Lift overhead and slam the ball down with a braced trunk.',['shoulder','lower-back']],
 ['Medicine ball russian twist','abs',['abs'],'medball',0,'core','reps',16,'Rotate the trunk and touch the ball beside each hip.',['lower-back']],
 ['Medicine ball chest pass','chest',['triceps'],'medball',0,'push','reps',12,'Push the ball away from the chest and catch it back with control.',['shoulder']],
 ['Medicine ball squat to press','quads',['front-delts','glutes'],'medball',1,'legs','reps',10,'Squat, stand, and press the ball overhead in one smooth motion.',['knee','shoulder']],
 ['Foam roll calves','calves',[],'roller',0,'mobility','timed',45,'Roll slowly and pause on tender spots; breathe through it.',[]],
 ['Foam roll back','lats',['traps'],'roller',0,'mobility','timed',60,'Roll the upper and mid back; keep the lower back relaxed.',['lower-back']],
 ['Foam roll quads','quads',[],'roller',0,'mobility','timed',45,'Support your weight on the forearms and roll slowly.',['knee']],
 ['Foam roll glutes','glutes',[],'roller',0,'mobility','timed',45,'Sit on the roller and shift weight side to side.',['hip']],
 ['Ankle weight leg raise','abs',['quads'],'ankle',0,'core','reps',12,'Lift the straight legs to hip height and lower with control.',['lower-back']],
 ['Ankle weight hip abduction','glutes',['side-delts'],'ankle',0,'legs','reps',12,'Lift one straight leg out to the side without leaning.',['hip']],
 ['Ankle weight donkey kick','glutes',['hamstrings'],'ankle',0,'legs','reps',12,'Kick the heel up with a neutral spine and no arching.',['lower-back']],
 ['Ankle weight marching','quads',['calves'],'ankle',0,'warmup','timed',45,'March tall and keep the pace easy.',[]],

 ['Barbell back squat','quads',['glutes','lower-back'],'barbell',1,'legs','reps',6,'Brace before each rep and keep the bar over mid-foot.',['knee','lower-back']],
 ['Barbell Romanian deadlift','hamstrings',['glutes','lower-back'],'barbell',1,'legs','reps',8,'Hinge at the hips with a flat back and the bar close to the legs.',['lower-back']],
 ['Barbell bench press','chest',['triceps','front-delts'],'barbell',1,'push','reps',6,'Lower to mid-chest with the wrists stacked over the elbows.',['shoulder','wrist']],
 ['Barbell bent-over row','lats',['biceps','rear-delts'],'barbell',1,'pull','reps',8,'Brace the trunk and pull the bar toward the lower ribs.',['lower-back','shoulder']],
 ['Rack pull-up','lats',['biceps','rear-delts'],'rack',1,'pull','reps',6,'Grip the rack bar and pull the chest toward it with control.',['shoulder','elbow']],
 ['Rack split squat','quads',['glutes'],'rack',1,'legs','reps',8,'Hold the rack for balance and keep the front knee over the ankle.',['knee']],
 ['Cable row','lats',['biceps','rear-delts'],'cable',0,'pull','reps',10,'Sit tall and pull the handle to the navel without leaning back.',['lower-back']],
 ['Cable face pull','rear-delts',['traps','rotator-cuff'],'cable',0,'pull','reps',12,'Pull the rope toward the forehead with elbows high.',['shoulder']],
 ['Cable tricep pushdown','triceps',[],'cable',0,'push','reps',12,'Keep elbows pinned to the sides and extend fully.',['elbow']],
 ['Cable pallof press','abs',['obliques'],'cable',0,'core','reps',10,'Press the handle out and resist the rotation for each rep.',['lower-back']],
 ['Cable woodchop','obliques',['abs','glutes'],'cable',1,'core','reps',10,'Rotate through the hips and keep the arms long.',['lower-back','shoulder']],
 ['Incline treadmill walk','calves',['glutes','hamstrings'],'cardio',0,'interval','timed',180,'Walk at a steady pace with the incline set so you can talk.',['knee']],
 ['Bike intervals','quads',['glutes','calves'],'cardio',0,'interval','timed',60,'Pedal hard for the work interval, then spin easy to recover.',['knee']],
 ['Rower intervals','lats',['quads','biceps'],'cardio',1,'interval','timed',60,'Drive with the legs first, then lean back and pull.',['lower-back']],
 ['Stair climber intervals','glutes',['quads','calves'],'cardio',1,'interval','timed',60,'Climb with full steps and hold the rails lightly.',['knee']],
 ['Kneeling ab wheel rollout','abs',['lats','front-delts'],'abwheel',0,'core','reps',6,'Start on the knees and roll out only as far as the trunk stays braced.',['shoulder','lower-back','wrist']],
 ['Ab wheel pike','abs',['lats','front-delts'],'abwheel',2,'core','reps',6,'Roll out from a standing start, then pike the hips up with control.',['shoulder','lower-back','wrist']],
 ['Hyperextension','glutes',['hamstrings','lower-back'],'hyper',0,'legs','reps',12,'Hinge from the hips and raise the torso to a straight line only.',['lower-back']],
 ['Reverse hyperextension','glutes',['hamstrings','lower-back'],'hyper',1,'legs','reps',12,'Lift the legs with a controlled swing and avoid jerking the spine.',['lower-back','hip']],

].map(([name,m,sec,equipment,level,category,mode,target,cue,tags])=>({id:'cali-'+name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/-$/,''),name,m,sec,equipment,level,category,mode,target,cue,tags,eq:'bodyweight',c:true,labOnly:true}));
const byId=id=>rows.find(x=>x.id===id);
const levels=['Foundation','Intermediate','Advanced'];
const equip={floor:'Floor / wall',bar:'Pull-up bar',rings:'Rings',parallel:'Dip bars',dumbbells:'Dumbbells',kettlebell:'Kettlebell',bands:'Resistance bands',bench:'Sturdy bench or chair',box:'Step or box','jump-rope':'Jump rope',suspension:'Suspension trainer',medball:'Medicine ball',roller:'Foam roller',ankle:'Ankle weights',barbell:'Barbell and plates',rack:'Power rack or squat stand',cable:'Cable station or functional trainer',cardio:'Treadmill, bike, rower or stair climber',abwheel:'Ab wheel',hyper:'Back extension bench'};
const unit=(id)=>byId(id)?.mode!=='reps'?'sec':'reps';
function allowed(e,opts){return e.level<=opts.level&&opts.equipment.includes(e.equipment)&&!e.tags.some(t=>(opts.inj||[]).includes(t))&&![e.m,...e.sec].some(m=>(opts.exclude||[]).includes(m));}
function step(id,sets,target,rest){const e=byId(id);if(!e)throw Error('Unknown exercise');return {id,sets:Number(sets),target:Number(target),rest:Number(rest)};}
function validStep(s){return s&&!!byId(s.id)&&Number.isInteger(s.sets)&&s.sets>=1&&s.sets<=6&&Number.isInteger(s.target)&&s.target>=1&&s.target<=(byId(s.id).mode!=='reps'?180:60)&&Number.isInteger(s.rest)&&s.rest>=15&&s.rest<=300;}
function minutes(items){return Math.ceil(items.reduce((sum,s)=>sum+s.sets*((byId(s.id)?.mode!=='reps'?s.target:s.target*3)+s.rest),0)/60);}
function generate(opts){
 const {level,focus,duration,equipment}=opts;if(!Number.isInteger(level)||level<0||level>2||!['full','push','pull','legs','core','interval','warmup','mobility'].includes(focus)||!Number.isInteger(duration)||duration<5||duration>60||!Array.isArray(equipment))throw Error('Invalid training preferences');
 const pool=rows.filter(e=>allowed(e,opts));const cats=focus==='full'?['push','pull','legs','core']: [focus];let items=[],remaining=duration*60;
 const count=level===0?2:level===1?3:3,rest=level===0?60:level===1?60:75;
 const score=e=>e.level*2+((opts.favorites||[]).includes(e.id)?4:0)+Math.max(0,(opts.readiness?.[e.m]??1))*3;
 for(let round=0;round<3;round++){for(const cat of cats){
  const e=pool.filter(x=>x.category===cat&&!items.some(s=>s.id===x.id)).sort((a,b)=>score(b)-score(a)||a.name.localeCompare(b.name))[0];if(!e)continue;
  const cost=(e.mode!=='reps'?e.target:e.target*3)+rest;let sets=Math.min(count,Math.floor(remaining/cost));if(sets<1)continue;
  items.push(step(e.id,sets,e.target,rest));remaining-=sets*cost;if(items.length>=8)break;
 }if(remaining<60||items.length>=8)break;}
 return {name:levels[level]+' '+(focus==='full'?'full body':focus)+' session',items};
}
const routine=(name,level,description,spec)=>({name,level,description,items:spec.map(([n,sets,target,rest])=>step(rows.find(e=>e.name===n).id,sets,target,rest))});
const programs=[
 routine('Foundation reset',0,'Floor-only controlled full-body basics.',[['Wall push-up',2,10,60],['Prone Y raise',2,8,60],['Bodyweight squat',2,10,60],['Dead bug',2,8,45]]),
 routine('Core control',0,'Low-equipment trunk control and isometric work.',[['Dead bug',2,8,45],['Forearm plank',2,20,60],['Bird dog',2,8,45],['Glute bridge',2,12,45]]),
 routine('Push strength',1,'Upper-body push work with dip-bar support.',[['Push-up',3,8,60],['Assisted dip',2,6,75],['Parallel bar support',2,15,60]]),
 routine('Bar fundamentals',1,'Grip and back development using a rated bar.',[['Supported hang',2,15,60],['Supported scapular pull',2,6,60],['Assisted pull-up',3,5,90],['Tuck knee raise',2,6,60]]),
 routine('Leg engine',1,'Unweighted leg strength and balance.',[['Bodyweight squat',3,12,60],['Reverse lunge',2,8,60],['Glute bridge',3,12,60],['Heel raise',2,15,45]]),
 routine('Ring control',2,'Controlled ring push and pull work.',[['Ring row',3,8,75],['Ring push-up',3,6,75],['Hollow body hold',2,15,60]]),
 routine('Vertical power',2,'Advanced pull and push strength, no momentum work.',[['Pull-up',3,5,90],['Pike push-up',3,6,75],['Parallel bar dip',3,5,90]]),
 routine('L-sit foundations',2,'Supported core compression and hold practice.',[['Seated tuck lift',2,10,60],['Tuck L-sit',3,10,60],['Hollow body hold',2,15,60]]),
 routine('Warm-up sequence',0,'Easy dynamic movement before training.',[['Easy marching',1,30,15],['Arm circles',1,20,15],['Ankle rocks',1,25,15],['Hip hinge rehearsal',1,25,15],['Easy squat rehearsal',1,25,15]]),
 routine('Mobility wind-down',0,'Gentle stretches and comfortable breathing.',[['Calf stretch',2,25,15],['Seated hamstring stretch',2,25,15],['Half-kneeling hip stretch',2,25,15],['Standing chest stretch',2,20,15]]),
 routine('Timed conditioning circuit',0,'Manageable work intervals followed by recovery.',[['Controlled step jacks',3,30,30],['Standing alternating knee lift',3,30,30],['Easy marching',2,30,30]]),
 routine('Timed bodyweight circuit',1,'Controlled alternating work and recovery intervals.',[['Easy marching',1,30,15],['Timed bodyweight squat',3,25,45],['Elevated mountain climber',3,20,45],['Shadow boxing footwork',3,30,45],['Gentle upper-back reach',1,20,15]]),
 routine('Incline strength starter',0,'Beginner push and core using bench support.',[['Incline push-up',3,10,60],['Bench dip',2,8,60],['Dead bug',2,8,45]]),
 routine('Glute activation',0,'Gentle glute and posterior-chain work on the floor.',[['Glute bridge',2,12,45],['Glute kickback',2,12,45],['Superman hold',2,20,45],['Wall sit',2,30,60]]),
 routine('Balance and stability',0,'Single-leg control and trunk stability.',[['Single-leg heel raise',2,10,60],['Step-up',2,10,60],['Side plank',2,10,45]]),
 routine('Full mobility flow',0,'Gentle daily mobility for the whole body.',[['Cat-cow',2,25,15],['Thoracic rotation',2,25,15],['Doorway pec stretch',2,25,15],['Wrist mobility rocks',1,20,15]]),
 routine('Morning warm-up plus',0,'Extended warm-up before any session.',[['Jumping jacks',1,30,15],['Inchworm',1,6,30],['Wrist mobility rocks',1,20,15],['Easy marching',1,30,15]]),
 routine('Floor HIIT starter',0,'Low-impact intervals with recovery between rounds.',[['Jumping jacks',3,30,30],['Plank jacks',3,20,30],['Standing alternating knee lift',3,30,30]]),
 routine('Incline and decline push',1,'Push-up variations across angles.',[['Decline push-up',3,6,60],['Incline push-up',3,10,60],['Diamond push-up',2,5,75]]),
 routine('Row and hang',1,'Pulling strength and grip using a bar.',[['Inverted row',3,8,75],['Negative pull-up',2,4,90],['Supported hang',2,15,60]]),
 routine('Posterior chain builder',1,'Hips, hamstrings and lower back.',[['Glute bridge',3,12,60],['Nordic hamstring curl',2,5,90],['Superman hold',2,20,45]]),
 routine('Single-leg strength',1,'Unilateral leg strength and balance.',[['Step-up',3,10,60],['Side lunge',3,8,60],['Single-leg heel raise',3,12,45]]),
 routine('Core circuit plus',1,'Trunk control with timed holds and bird dogs.',[['Hollow rock',3,10,45],['Bird dog',2,8,45],['Side plank',2,15,45],['Plank jacks',2,20,45]]),
 routine('Bear and burpee circuit',1,'Full-body intervals with floor movement.',[['Burpee',3,30,45],['Bear crawl',3,20,45],['Jumping jacks',2,30,30]]),
 routine('Plyometric starter',1,'Low-volume jumping with soft landings.',[['Jump squat',3,25,60],['Jumping jacks',2,30,30],['Burpee',2,30,60]]),
 routine('Full-body circuit',1,'A balanced circuit covering legs, arms and core.',[['Burpee',3,30,45],['Jump squat',3,25,45],['Plank jacks',3,20,30],['Hollow rock',2,10,30]]),
 routine('Lower-body endurance',1,'Sustained leg work for muscular endurance.',[['Wall sit',3,45,60],['Reverse lunge',3,10,60],['Side lunge',2,8,60]]),
 routine('Pistol and pull prep',2,'Progressions toward single-leg squats and pull-ups.',[['Pistol squat progression',3,4,90],['Pull-up',3,5,90],['Archer push-up',2,4,75]]),
 routine('Hindu flow strength',2,'Flowing push work with pike and hollow holds.',[['Hindu push-up',3,6,75],['Pike push-up',3,6,75],['Hollow body hold',2,15,60]]),
 routine('Nordic and core',2,'Eccentric hamstring and advanced core work.',[['Nordic hamstring curl',3,5,90],['Ab wheel rollout',3,6,75],['Hanging leg raise',2,5,90]]),
 routine('Advanced push-pull',2,'Upper-body strength with pulls and dips.',[['Diamond push-up',3,5,75],['Chin-up',3,5,90],['Ring row',3,8,75],['Parallel bar dip',3,5,90]]),
 routine('Strength endurance',2,'High-rep advanced push, legs and conditioning.',[['Archer push-up',3,4,75],['Jump squat',3,25,60],['Bear crawl',3,20,60]]),
 routine('Full-body conditioning',2,'Hard intervals across the whole body.',[['Burpee',4,30,30],['Bear crawl',3,25,30],['Jump squat',3,30,30],['Plank jacks',3,25,30]]),
 routine('Advanced leg power',2,'Jumping and single-leg strength together.',[['Pistol squat progression',3,4,90],['Jump squat',4,25,60],['Nordic hamstring curl',3,4,90]]),
 routine('Dumbbell beginner',0,'Gentle dumbbell strength for the whole body.',[['Dumbbell goblet squat',2,10,60],['Dumbbell floor press',2,8,60],['Dumbbell bent-over row',2,10,60]]),
 routine('Dumbbell full body',1,'Strength basics with one pair of dumbbells.',[['Dumbbell goblet squat',3,10,60],['Dumbbell Romanian deadlift',3,10,75],['Dumbbell shoulder press',3,8,75],['Dumbbell bent-over row',3,10,75]]),
 routine('Band pull and press',0,'Resistance band upper body with no bar needed.',[['Band pull-apart',3,15,45],['Band face pull',3,12,45],['Band row',3,12,60],['Band chest press',2,12,60]]),
 routine('Band glute activation',0,'Band and floor work for hips and glutes.',[['Band lateral walk',2,12,45],['Glute bridge march',2,12,45],['Band hip thrust',2,12,60]]),
 routine('Kettlebell conditioning',1,'Kettlebell and dumbbell conditioning.',[['Kettlebell swing',4,30,45],['Kettlebell Turkish get-up',2,3,90],['Dumbbell farmer carry',3,30,45]]),
 routine('Bench leg strength',1,'Single-leg strength with a sturdy bench or chair.',[['Bench step-down',3,8,60],['Bench hip thrust',3,12,75],['Bench Bulgarian split squat',2,6,90]]),
 routine('Box and rope intervals',1,'Plyometric intervals with a step or box and a jump rope.',[['Box jump',3,25,60],['Skater jump',3,25,45],['Jump rope',2,30,45]]),
 routine('Suspension full body',1,'Bodyweight pulls, pushes and core work with suspension straps.',[['Suspension row',3,10,60],['Suspension push-up',3,8,60],['Suspension hamstring curl',2,8,60],['Suspension plank',2,30,45]]),
 routine('Medicine ball power',1,'Short intervals and throws with a medicine ball.',[['Medicine ball slam',4,30,45],['Medicine ball chest pass',3,12,45],['Medicine ball squat to press',3,10,60],['Medicine ball russian twist',2,16,30]]),
 routine('Foam roll recovery',0,'Easy self-massage for calves, back, quads and glutes.',[['Foam roll calves',1,45,15],['Foam roll back',1,60,15],['Foam roll quads',1,45,15],['Foam roll glutes',1,45,15]]),
 routine('Ankle weight legs',0,'Light added-load leg and glute work.',[['Ankle weight hip abduction',2,12,45],['Ankle weight donkey kick',2,12,45],['Ankle weight leg raise',2,12,45]]),
 routine('Push strength A',1,'Heavier push work with dips and a plank finisher.',[['Diamond push-up',3,5,75],['Pike push-up',3,6,75],['Bench dip',3,8,60],['Forearm plank',2,20,60]]),
 routine('Push strength B',1,'Angled push-ups and a hold for shoulder control.',[['Incline push-up',3,10,60],['Archer push-up',2,4,75],['Hindu push-up',2,6,75]]),
 routine('Pull strength A',1,'Rows, negatives and rear-shoulder work.',[['Inverted row',3,8,75],['Negative pull-up',3,4,90],['Prone Y raise',2,10,45]]),
 routine('Pull strength B',2,'Pull-up progression with ring rows.',[['Pull-up',4,5,90],['Chin-up',3,5,90],['Ring row',3,8,75]]),
 routine('Leg strength A',1,'Split squats and bridges for lower-body strength.',[['Split squat',3,8,60],['Glute bridge',3,12,45],['Single-leg heel raise',3,12,45]]),
 routine('Leg strength B',2,'Single-leg and hamstring strength.',[['Pistol squat progression',3,4,90],['Nordic hamstring curl',3,5,90],['Side lunge',3,8,60]]),
 routine('Core strength',1,'Trunk strength through holds and controlled raises.',[['Hollow body hold',3,20,45],['Ab wheel rollout',3,6,75],['Hanging leg raise',2,5,90]]),
 routine('Conditioning intervals A',1,'Work-to-rest intervals for conditioning.',[['Burpee',4,30,30],['Jump squat',3,25,45],['Jumping jacks',3,30,30]]),
 routine('Conditioning intervals B',2,'Harder floor intervals for conditioning.',[['Bear crawl',4,25,30],['Plank jacks',3,25,30],['Skater jump',3,25,45]]),
 routine('Daily mobility 10',0,'A short daily session for hips, back and shoulders.',[['Cat-cow',1,25,15],['Thoracic rotation',1,25,15],['Half-kneeling hip stretch',1,25,15],['Seated hamstring stretch',1,25,15],['Doorway pec stretch',1,25,15]]),
 routine('Beginner full-body A',0,'Gentle full-body strength for a first month.',[['Wall push-up',2,10,60],['Glute bridge',2,12,60],['Dead bug',2,8,45],['Bodyweight squat',2,10,60]]),
 routine('Beginner full-body B',0,'Second beginner session with knee push-ups and step-ups.',[['Knee push-up',2,8,60],['Step-up',2,10,60],['Prone Y raise',2,10,45],['Side plank',2,15,45]]),
 routine('Ten-minute express',0,'A quick full-body session for a short window.',[['Wall push-up',2,10,45],['Bodyweight squat',2,10,45],['Dead bug',2,8,30],['Glute bridge',2,12,30],['Jumping jacks',1,30,30]]),
 routine('Twenty-minute full body',0,'Three rounds of basics with short rests.',[['Knee push-up',3,8,60],['Bodyweight squat',3,10,60],['Glute bridge',3,12,45],['Dead bug',3,8,45],['Forearm plank',3,20,45]]),
 routine('Thirty-minute full body',1,'Push, pull, legs and core in one session.',[['Push-up',3,8,60],['Split squat',3,8,60],['Inverted row',3,8,60],['Glute bridge',3,12,45],['Forearm plank',3,30,45],['Burpee',4,30,30],['Bodyweight squat',3,12,60]]),
 routine('Forty-minute strength',1,'Higher volume strength work with a conditioning finish.',[['Push-up',4,8,60],['Inverted row',4,8,60],['Split squat',4,8,60],['Glute bridge',3,12,45],['Forearm plank',3,30,45],['Burpee',4,30,30],['Bodyweight squat',4,12,60],['Side plank',2,20,30],['Dead bug',3,8,45]]),
 routine('Fifty-minute advanced',2,'Heavy pulling and pushing with core and conditioning.',[['Pull-up',4,5,90],['Pike push-up',4,6,60],['Diamond push-up',4,6,60],['Split squat',3,10,60],['Nordic hamstring curl',3,5,90],['Hanging leg raise',3,5,90],['Hollow body hold',3,20,45],['Ab wheel rollout',3,6,60],['Burpee',4,30,30],['Jump squat',4,25,45]]),
 routine('Sixty-minute complete',2,'The full advanced session for a long training block.',[['Pull-up',5,5,90],['Pike push-up',5,6,60],['Diamond push-up',4,6,60],['Split squat',4,10,60],['Nordic hamstring curl',4,5,90],['Hanging leg raise',3,5,90],['Hollow body hold',4,20,45],['Ab wheel rollout',4,6,60],['Burpee',5,30,30],['Jump squat',4,25,45],['Side plank',2,20,30]])
];
const skills=[
 {name:'Push-up',ids:['Wall push-up','Knee push-up','Push-up','Close-grip push-up'],goals:[12,10,12,8]},
 {name:'Pull-up',ids:['Supported scapular pull','Assisted pull-up','Pull-up','Chin-up'],goals:[10,8,8,8]},
 {name:'Dip',ids:['Parallel bar support','Assisted dip','Parallel bar dip'],goals:[25,8,8]},
 {name:'L-sit',ids:['Forearm plank','Hollow tuck hold','Seated tuck lift','Tuck L-sit','L-sit'],goals:[30,25,15,20,15]},
 {name:'Single-leg control',ids:['Bodyweight squat','Reverse lunge','Split squat','Single-leg bridge'],goals:[15,12,12,12]}
].map(g=>({...g,ids:g.ids.map(n=>rows.find(e=>e.name===n).id)}));
function stats(sessions){
 const best={},exercises={},muscles={},days={},seen=new Set();let count=0,sets=0,reps=0,seconds=0,warmSeconds=0,mobilitySeconds=0;
 for(const s of sessions||[]){if(!s||s.source!=='calisthenics'||seen.has(s.id))continue;seen.add(s.id);let worked=false;
 for(const it of s.items||[]){const e=byId(it.exId);if(!e)continue;for(const r of it.rows||[]){if(!['work','warm'].includes(r.type)||r.done===false)continue;const n=e.mode!=='reps'?r.seconds:r.reps;if(!Number.isInteger(n)||n<=0)continue;worked=true;if(e.category==='warmup'){warmSeconds+=n;continue;}if(e.category==='mobility'){mobilitySeconds+=n;continue;}sets++;if(e.mode!=='reps')seconds+=n;else reps+=n;best[e.id]=Math.max(best[e.id]||0,n);exercises[e.id]=(exercises[e.id]||0)+1;muscles[e.m]=(muscles[e.m]||0)+1;}}
 if(worked){count++;const date=new Date(s.startedAt);if(!isNaN(date))days[dateKey(date)]=(days[dateKey(date)]||0)+1;}}
 return {count,sets,reps,seconds,warmSeconds,mobilitySeconds,best,exercises,muscles,days};
}
const dateKey=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const text=v=>typeof v==='string'&&v.length>0&&v.length<=100;
const validRoutine=r=>r&&text(r.name)&&Array.isArray(r.items)&&r.items.length>0&&r.items.length<=20&&r.items.every(validStep);
const defaults=()=>({version:1,routines:[],schedule:[],active:null,favorites:[]});
function validData(data){
 const dt=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&!isNaN(Date.parse(v));
 return data&&data.version===1&&Array.isArray(data.routines)&&data.routines.length<=100&&data.routines.every(r=>r&&text(r.id)&&validRoutine(r))&&new Set(data.routines.map(r=>r.id)).size===data.routines.length&&Array.isArray(data.schedule)&&data.schedule.length<=365&&data.schedule.every(r=>r&&text(r.id)&&dt(r.date)&&validRoutine(r)&&(r.coachFocus===undefined||['push','pull','legs','core','full','interval','mobility'].includes(r.coachFocus)))&&new Set(data.schedule.map(r=>r.id)).size===data.schedule.length&&Array.isArray(data.favorites)&&data.favorites.every(id=>!!byId(id))&&(data.active===null||validActive(data.active));
}
function validActive(a){
 if(!a||!text(a.id)||!validRoutine(a)||!Number.isFinite(a.startedAt)||a.startedAt<=0||!Array.isArray(a.records)||a.records.length>120)return false;
 const validPosition=r=>r&&Number.isInteger(r.index)&&r.index>=0&&r.index<a.items.length&&Number.isInteger(r.set)&&r.set>=0&&r.set<a.items[r.index].sets;
 const skipped=a.skipped===undefined?[]:a.skipped;if(!Array.isArray(skipped)||skipped.length>120||!skipped.every(validPosition))return false;
 if(!a.records.every(r=>validPosition(r)&&Number.isInteger(r.value)&&r.value>0&&r.value<=(byId(a.items[r.index].id).mode!=='reps'?180:60)&&['easy','ideal','hard'].includes(r.effort)&&Number.isFinite(r.ts)))return false;
 const positions=[...a.records,...skipped].map(r=>r.index+':'+r.set);if(new Set(positions).size!==positions.length)return false;
 if(a.clock!==undefined&&!validClock(a))return false;
 return true;
}
function nextSet(a){const done=new Set([...a.records,...(a.skipped||[])].map(r=>r.index+':'+r.set));for(let index=0;index<a.items.length;index++)for(let set=0;set<a.items[index].sets;set++)if(!done.has(index+':'+set))return {index,set,...a.items[index]};return null;}
function validClock(a){const c=a.clock,n=nextSet(a),key=n?n.index+':'+n.set:'';return c&&c.activeId===a.id&&c.key===key&&['ready','prep','hold','rest','reps','done'].includes(c.phase)&&Number.isSafeInteger(c.end)&&c.end>=0&&c.end<=8640000000000000&&Number.isInteger(c.paused)&&c.paused>=0&&c.paused<=300&&(['prep','hold','rest'].includes(c.phase)?c.end>0:c.end===0&&c.paused===0)&&(!n?c.phase==='ready':true);}
function session(a,gymId,now=Date.now()){
 if(!validActive(a))throw Error('Invalid guided session');
 const items=a.items.map((s,index)=>{const e=byId(s.id);return {exId:e.id,name:e.name,m:e.m,sec:e.sec,rows:a.records.filter(r=>r.index===index).map(r=>({type:['warmup','mobility'].includes(e.category)?'warm':'work',w:0,reps:e.mode!=='reps'?1:r.value,...(e.mode!=='reps'?{seconds:r.value}:{}),effort:r.effort,ts:r.ts,done:true}))};}).filter(it=>it.rows.length);
 return {source:'calisthenics',complete:nextSet(a)===null&&!(a.skipped||[]).length,plannedSets:a.items.reduce((n,s)=>n+s.sets,0),completedSets:a.records.length,...((a.skipped||[]).length?{skippedSets:a.skipped.length}:{}),id:a.id,date:a.startedAt,startedAt:a.startedAt,endedAt:now,dayName:a.name,gymId,deload:false,light:false,items};
}
const media={
 'cali-timed-bodyweight-squat':['timed-squat.mp4'],
 'cali-controlled-step-jacks':['step-jacks.mp4'],
 'cali-jumping-jacks':['jumping-jacks.mp4'],
 'cali-easy-marching':['easy-marching.mp4'],
 'cali-plank-jacks':['plank-jacks.mp4'],
 'cali-forearm-plank':['forearm-plank.mp4'],
 'cali-calf-stretch':['calf-stretch.mp4'],
 'cali-hip-hinge-rehearsal':['hip-hinge.mp4'],
 'cali-push-up':['pushup-real.mp4','man-pushup-real.mp4','man-pushup-v2-real.mp4'],
 'cali-timed-plank-shoulder-taps':['plank-real.mp4'],
 'cali-heel-raise':['calf-real.mp4'],
 'cali-arm-circles':['arms-real.mp4'],
 'cali-elevated-mountain-climber':['climbers-real.mp4','woman-climbers-real.mp4'],
 'cali-standing-alternating-knee-lift':['highknees-real.mp4','woman-highknees-real.mp4','woman-highknees-v2-real.mp4'],
 'cali-reverse-lunge':['lunges-real.mp4','couple-lunges-real.mp4'],
 'cali-jump-squat':['jumpsquat-real.mp4','woman-jumpsquat-real.mp4','woman-jumpsquat-v2-real.mp4'],
 'cali-burpee':['burpee-real.mp4','man-burpee-real.mp4'],
 'cali-wall-push-up':['wall-pushup-real.mp4'],
 'cali-knee-push-up':['knee-pushup-real.mp4'],
 'cali-incline-push-up':['incline-pushup-real.mp4'],
 'cali-decline-push-up':['decline-pushup-real.mp4'],
 'cali-close-grip-push-up':['close-grip-pushup-real.mp4'],
 'cali-pike-push-up':['pike-pushup-real.mp4'],
 'cali-ring-push-up':['ring-pushup-real.mp4'],
 'cali-diamond-push-up':['diamond-pushup-real.mp4'],
 'cali-archer-push-up':['archer-pushup-real.mp4'],
 'cali-hindu-push-up':['hindu-pushup-real.mp4'],
 'cali-bench-dip':['bench-dip-real.mp4'],
 'cali-assisted-dip':['assisted-dip-real.mp4'],
 'cali-parallel-bar-dip':['parallel-bar-dip-real.mp4'],
 'cali-parallel-bar-support':['parallel-bar-support-real.mp4'],
 'cali-prone-y-raise':['prone-y-raise-real.mp4'],
 'cali-prone-reverse-fly':['prone-reverse-fly-real.mp4'],
 'cali-prone-lat-sweep':['prone-lat-sweep-real.mp4'],
 'cali-supported-scapular-pull':['supported-scapular-pull-real.mp4'],
 'cali-assisted-pull-up':['assisted-pullup-real.mp4'],
 'cali-pull-up':['pullup-real.mp4'],
 'cali-chin-up':['chinup-real.mp4'],
 'cali-ring-row':['ring-row-real.mp4'],
 'cali-supported-hang':['supported-hang-real.mp4'],
 'cali-inverted-row':['inverted-row-real.mp4'],
 'cali-negative-pull-up':['negative-pullup-real.mp4'],
 'cali-bodyweight-squat':['bodyweight-squat-real.mp4'],
 'cali-split-squat':['split-squat-real.mp4'],
 'cali-glute-bridge':['glute-bridge-real.mp4'],
 'cali-single-leg-bridge':['single-leg-bridge-real.mp4'],
 'cali-nordic-hamstring-curl':['nordic-hamstring-real.mp4'],
 'cali-glute-kickback':['glute-kickback-real.mp4'],
 'cali-pistol-squat-progression':['pistol-progression-real.mp4'],
 'cali-side-lunge':['side-lunge-real.mp4'],
 'cali-step-up':['step-up-real.mp4'],
 'cali-wall-sit':['wall-sit-real.mp4'],
 'cali-single-leg-heel-raise':['single-leg-heel-raise-real.mp4'],
 'cali-box-jump':['boxjump-real.mp4'],
 'cali-skater-jump':['skater-real.mp4','man-skater-real.mp4']
};
const videos=id=>(media[id]||[]).slice();
const goals={strength:{label:'Build strength',cycle:['push','legs','pull','core']},conditioning:{label:'Conditioning',cycle:['interval','full','interval','core']},mobility:{label:'Mobility and recovery',cycle:['mobility','warmup','mobility','full']},general:{label:'General fitness',cycle:['full','interval','full','mobility']}};
const focusName={push:'Push',pull:'Pull',legs:'Legs',core:'Core',full:'Full body',interval:'Intervals',warmup:'Warm-up',mobility:'Mobility'};
const dayPatterns={1:[0],2:[0,3],3:[0,2,4],4:[0,1,3,5],5:[0,1,2,4,5]};
function plan(opts){
 const {goal,level,days,weeks,start,equipment,duration=30}=opts;
 if(!goals[goal]||!Number.isInteger(level)||level<0||level>2||!dayPatterns[days]||![1,2,4].includes(weeks)||!/^\d{4}-\d{2}-\d{2}$/.test(start)||!Array.isArray(equipment)||!Number.isInteger(duration)||duration<5||duration>60)throw Error('Invalid program settings');
 const base=new Date(start+'T12:00:00');if(isNaN(base))throw Error('Invalid start date');
 const cycle=goals[goal].cycle,out=[];
 for(let w=0;w<weeks;w++){
  dayPatterns[days].forEach((offset,i)=>{
   const focus=cycle[(w*days+i)%cycle.length];
   const r=generate({level,focus,duration,equipment});
   if(!r.items.length)return;
   const date=dateKey(new Date(base.getFullYear(),base.getMonth(),base.getDate()+7*w+offset));
   const items=r.items.map(s=>{const e=byId(s.id),bump=w*(e.mode==='reps'?1:5),cap=e.mode==='reps'?60:180;return {...s,target:Math.min(cap,s.target+bump)};});
   out.push({id:'plan-'+date+'-'+out.length,date,name:goals[goal].label+' · '+focusName[focus]+' · week '+(w+1),items});
  });
 }
 return out;
}
return {goals,plan,exercises:rows,byId,levels,equip,allowed,generate,programs,skills,stats,validData,validActive,validClock,validRoutine,validStep,defaults,nextSet,session,step,minutes,unit,dateKey,videos};
});

export function pedestrianStep(distance:number,length:number,waitAt:number,triggered:boolean,speed:number,dt:number) {
  return Math.min(length,triggered?length:waitAt,distance+Math.max(0,speed*dt));
}
export function pedestrianTrigger(previous:boolean,range:number,threshold:number) {
  return previous || threshold===0 || range<=threshold;
}

export type Crossing = {id:string; kind:string; points:[number,number][]};
export type WalkerStatus = {waiting:boolean; crossing:boolean; visible:boolean};
export type PedSample = {x:number;z:number;yaw:number;seconds:number;reset:number;speedMps?:number;braking?:boolean};
export const pedestrianFault = {code:'PEDESTRIAN_PRIORITY',severity:'serious',en:'Give way to pedestrians. Stop before the zebra crossing.',de:'Gewähre Fußgängern Vorrang. Halte vor dem Zebrastreifen.'} as const;
export type PedState = {seen:number|null; reaction:number|null; fault:boolean};
export const initialPed = ():PedState => ({seen:null,reaction:null,fault:false});
// The final walking segment spans the road. Project the vehicle front onto its normal.
export function pedestrianFaultStep(state:PedState,p:PedSample,q:PedSample,route:Crossing,status:WalkerStatus):PedState {
  const dt=q.seconds-p.seconds;
  if(p.reset!==q.reset)return initialPed();
  if(dt<=0||dt>.25||Math.hypot(q.x-p.x,q.z-p.z)>15)return state;
  const a=route.points.at(-2)!,b=route.points.at(-1)!;
  const len=Math.hypot(b[0]-a[0],b[1]-a[1]);if(!len)return state;
  const tx=(b[0]-a[0])/len,tz=(b[1]-a[1])/len;
  const project=(s:PedSample)=>{const x=s.x-1.96*Math.sin(s.yaw)-a[0],z=s.z-1.96*Math.cos(s.yaw)-a[1];return {along:x*tx+z*tz,normal:-x*tz+z*tx};};
  const u=project(p),v=project(q);
  const hazard=status.waiting||status.crossing;
  const facing=Math.abs(Math.sin(q.yaw)*(-tz)+Math.cos(q.yaw)*tx)>.7;
  const approaching=facing&&Math.abs(v.normal)<Math.abs(u.normal)+.01&&v.along>=0&&v.along<=len;
  const next={...state};
  if(hazard&&status.visible&&approaching&&Math.abs(v.normal)<=30&&next.seen===null)next.seen=q.seconds;
  if(next.seen!==null&&next.reaction===null&&q.braking)next.reaction=Math.max(0,q.seconds-next.seen);
  // 1.5 m upstream of crossing centre is a provisional near-edge estimate.
  const side=Math.sign(u.normal),before=side*u.normal-1.5,after=side*v.normal-1.5;
  if(hazard&&approaching&&before>0&&after<=0){const t=before/(before-after),along=u.along+t*(v.along-u.along);if(along>=0&&along<=len)next.fault=true;}
  return next;
}

export type WalkTiming = {period:number;redStart:number;redDuration:number};
// The red interval may wrap across the start of the signal clock.
export function signalWalk(seconds:number,length:number,timing:WalkTiming) {
  const cycle=Math.floor((seconds-timing.redStart)/timing.period);
  const elapsed=seconds-timing.redStart-cycle*timing.period;
  const reverse=cycle%2!==0;
  const progress=Math.max(0,Math.min(length,(elapsed-.85)*1.4));
  return {reverse,distance:reverse?length-progress:progress,
    crossing:progress>0 && progress<length};
}

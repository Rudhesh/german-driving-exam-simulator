import { signalState, type SignalPlan } from '../maps/signalPlan.ts';
export type Gate = {junction:string; road:string; group:string; a:number[]; b:number[]; outward:number};
export type Sample = {x:number; z:number; yaw:number; seconds:number; reset:number; speedMps?:number;braking?:boolean};
export const redLightFault={code:'RED_LIGHT',severity:'serious',en:'You crossed the stop line on red. Stop before the line.',de:'Du hast die Haltlinie bei Rot überfahren. Halte vor der Linie.'} as const;
// Front centre of the existing 3.92 m chassis collider, local forward is -Z.
const front=(s:Sample)=>[s.x-1.96*Math.sin(s.yaw),s.z-1.96*Math.cos(s.yaw)];
export function redCrossings(previous:Sample,current:Sample,gates:Gate[],plans:Record<string,SignalPlan>):Gate[]{
  const dt=current.seconds-previous.seconds;
  if(previous.reset!==current.reset||dt<=0||dt>.25||Math.hypot(current.x-previous.x,current.z-previous.z)>15)return [];
  const p=front(previous),q=front(current);
  return gates.filter(g=>{
    const ox=Math.sin(g.outward),oz=Math.cos(g.outward);
    // Reject opposite-direction traffic and backing across the line.
    if(Math.sin(current.yaw)*ox+Math.cos(current.yaw)*oz<.5)return false;
    const dx=g.b[0]-g.a[0],dz=g.b[1]-g.a[1],length=Math.hypot(dx,dz);
    if(!length||!plans[g.junction])return false;
    let nx=-dz/length,nz=dx/length;if(nx*ox+nz*oz<0){nx=-nx;nz=-nz;}
    const distance=(v:number[])=>(v[0]-g.a[0])*nx+(v[1]-g.a[1])*nz;
    const before=distance(p),after=distance(q);
    if(before<=0||after>0)return false;
    const t=before/(before-after),x=p[0]+t*(q[0]-p[0]),z=p[1]+t*(q[1]-p[1]);
    const lateral=((x-g.a[0])*dx+(z-g.a[1])*dz)/(length*length);
    if(lateral<0||lateral>1)return false;
    const phase=signalState(plans[g.junction],g.group,Math.floor(previous.seconds+t*dt));
    return phase==='red'||phase==='redAmber';
  });
}

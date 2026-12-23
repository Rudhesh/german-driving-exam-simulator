import type { Gate, Sample } from './redLight.ts';
export const stopFault={code:'STOP_SIGN',severity:'serious',en:'You crossed the stop line without stopping. Stop completely before the line.',de:'Du hast die Haltlinie ohne anzuhalten überfahren. Halte vollständig vor der Linie.'} as const;
export type StopState = { stopped: boolean; still: number };
export const initialStop = ():StopState => ({stopped:false,still:0});
// Simulation thresholds, not statutory distances or a mandatory waiting time.
export function stopStep(state:StopState,p:Sample,q:Sample,g:Gate,speedMps:number):{state:StopState;fault:boolean}{
  const dt=q.seconds-p.seconds;
  const clear=()=>({state:initialStop(),fault:false});
  if(p.reset!==q.reset||dt<=0||dt>.25||Math.hypot(q.x-p.x,q.z-p.z)>15)return clear();
  const ox=Math.sin(g.outward),oz=Math.cos(g.outward);
  if(Math.sin(q.yaw)*ox+Math.cos(q.yaw)*oz<.5)return clear();
  const dx=g.b[0]-g.a[0],dz=g.b[1]-g.a[1],l=Math.hypot(dx,dz);
  if(!l)return clear();
  let nx=-dz/l,nz=dx/l;if(nx*ox+nz*oz<0){nx=-nx;nz=-nz;}
  const point=(s:Sample)=>{const x=s.x-1.96*Math.sin(s.yaw)-g.a[0],z=s.z-1.96*Math.cos(s.yaw)-g.a[1];return {d:x*nx+z*nz,u:(x*dx+z*dz)/l};};
  const a=point(p),b=point(q);
  if(a.d>0&&b.d<=0){const t=a.d/(a.d-b.d),u=a.u+t*(b.u-a.u);return {state:initialStop(),fault:u>=0&&u<=l&&!state.stopped};}
  if(b.d<0||b.d>3||b.u<0||b.u>l)return clear();
  const still=speedMps<=.05&&Math.hypot(q.x-p.x,q.z-p.z)/dt<=.05?state.still+dt:0;
  return {state:{still,stopped:state.stopped||still>=.15},fault:false};
}

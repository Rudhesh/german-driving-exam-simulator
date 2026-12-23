import { minimumCyclistGap } from './cyclists.ts';
import type { Sample } from './redLight.ts';
export type CyclistSnapshot = {x:number;z:number;yaw:number;speedMps:number;outsideTown:boolean};
export type CyclistFaultCode = 'CYCLIST_GAP'|'CYCLIST_FOLLOW';
export const cyclistFaults = {
 CYCLIST_GAP:{code:'CYCLIST_GAP',severity:'serious',en:'You passed too close to the cyclist. Leave more space.',de:'Du hast zu knapp überholt. Halte mehr Seitenabstand.'},
 CYCLIST_FOLLOW:{code:'CYCLIST_FOLLOW',severity:'minor',en:'You followed the cyclist too closely. Increase your distance.',de:'Du bist zu dicht aufgefahren. Vergrößere den Abstand.'},
} as const;
export const initialCyclistFault = () => ({approached:false,passed:false,minGap:Infinity,followSeconds:0,followLatched:false});
export type CyclistFaultState=ReturnType<typeof initialCyclistFault>;
export function cyclistFaultStep(state:CyclistFaultState,previous:Sample,current:Sample,bike:CyclistSnapshot):{state:CyclistFaultState;faults:CyclistFaultCode[]} {
 const dt=current.seconds-previous.seconds;
 const empty=()=>({state:initialCyclistFault(),faults:[]});
 if(current.reset!==previous.reset||dt<=0||dt>.25||Math.hypot(current.x-previous.x,current.z-previous.z)>15)return empty();
 const dx=current.x-bike.x,dz=current.z-bike.z;
 const along=-dx*Math.sin(bike.yaw)-dz*Math.cos(bike.yaw);
 const side=Math.abs(dx*Math.cos(bike.yaw)-dz*Math.sin(bike.yaw));
 const angle=current.yaw-bike.yaw, alignment=Math.cos(angle);
 if(alignment<.9||Math.abs(along)>35||side>8)return empty();
 const speed=current.speedMps??0;
 const forward=-(current.x-previous.x)*Math.sin(bike.yaw)-(current.z-previous.z)*Math.cos(bike.yaw);
 const halfWidth=.86*Math.abs(alignment)+1.96*Math.abs(Math.sin(angle));
 const halfLength=1.96*Math.abs(alignment)+.86*Math.abs(Math.sin(angle));
 const gap=side-halfWidth-.35;
 const next={...state};const faults:CyclistFaultCode[]=[];
 if(along < -halfLength-.9){next.approached=true;next.passed=false;next.minGap=Infinity;}
 if(next.approached&&!next.passed&&Math.abs(along)<=halfLength+.9&&forward>0)next.minGap=Math.min(next.minGap,gap);
 if(next.approached&&!next.passed&&along>halfLength+.9){next.passed=true;if(next.minGap<minimumCyclistGap(bike.outsideTown))faults.push('CYCLIST_GAP');}
 // Practice heuristic, not a statutory numerical following-distance rule.
 const following=along<0&&side<1.2&&speed>2&&forward>0&&-along-halfLength-.9<Math.max(3,speed*1.5);
 next.followSeconds=following?next.followSeconds+dt:0;
 if(!following)next.followLatched=false;
 if(next.followSeconds>=1&&!next.followLatched){next.followLatched=true;faults.push('CYCLIST_FOLLOW');}
 return {state:next,faults};
}

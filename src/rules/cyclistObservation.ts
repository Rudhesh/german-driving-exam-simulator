import type { Sample } from './redLight.ts';
import type { CyclistSnapshot } from './cyclistFault.ts';
import { checks, lifetime, type History } from '../vehicle/observation.ts';
export type ObservationFault = 'CYCLIST_LOOK'|'CYCLIST_SIGNAL'|'CYCLIST_TURN_CONFLICT';
export const observationFaults = {
 CYCLIST_LOOK:{severity:'minor',en:'Check mirrors and blind spot before moving sideways.',de:'Prüfe Spiegel und Schulterblick vor dem Ausscheren.'},
 CYCLIST_SIGNAL:{severity:'minor',en:'Signal before moving sideways near a cyclist.',de:'Blinke rechtzeitig vor dem Ausscheren.'},
 CYCLIST_TURN_CONFLICT:{severity:'serious',en:'Do not turn across a cyclist’s path. Give way.',de:'Kreuze nicht den Fahrweg des Radfahrers. Gewähre Vorrang.'},
} as const;
export const initialObservation=()=>({latched:false});
export function cyclistObservationStep(state:ReturnType<typeof initialObservation>,p:Sample,c:Sample,bike:CyclistSnapshot,history:History,now:number,signal:'left'|'right'|null){
 const faults:ObservationFault[]=[];const dt=c.seconds-p.seconds;
 if(c.reset!==p.reset||dt<=0||dt>.25||Math.hypot(c.x-p.x,c.z-p.z)>15)return {state:initialObservation(),faults};
 const dx=c.x-bike.x,dz=c.z-bike.z;
 const along=-dx*Math.sin(bike.yaw)-dz*Math.cos(bike.yaw);
 const side=dx*Math.cos(bike.yaw)-dz*Math.sin(bike.yaw);
 if(along < -25||along>8||Math.abs(side)>7)return {state:initialObservation(),faults};
 const lateral=((c.x-p.x)*Math.cos(bike.yaw)-(c.z-p.z)*Math.sin(bike.yaw))/dt;
 const heading=Math.sin(c.yaw-bike.yaw);
 const movingLeft=along< -2&&lateral<-.35&&heading>.08;
 const turningRight=along>=-5&&side<0&&lateral>.35&&heading<-.12;
 if(state.latched||(!movingLeft&&!turningRight)||Math.cos(c.yaw-bike.yaw)<.5||(c.speedMps??0)<1)return {state,faults};
 const direction=movingLeft?'left':'right';
 if(checks[direction].some(k=>history[k]===undefined||now-history[k]!<0||now-history[k]!>lifetime(k)))faults.push('CYCLIST_LOOK');
 if(signal!==direction)faults.push('CYCLIST_SIGNAL');
 if(turningRight&&Math.abs(side)<3&&along<5)faults.push('CYCLIST_TURN_CONFLICT');
 return {state:{latched:true},faults};
}

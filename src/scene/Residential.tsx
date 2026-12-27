import district from '@/maps/data/residential.json'
import {RigidBody,CuboidCollider} from '@react-three/rapier'
import {Model} from './Models'
import {Batch,Painted,type GroupData} from './FahrstadtEnvironment'

const batches=new Map<string,GroupData>()
function build(){
 for(const [x,z,f,style,seed] of district.plots){
 const h=style%3===0?3.2:5.7,w=style%2?12:9
 function part(color:string,u:number,y:number,v:number,a:number,b:number,c:number,shape:GroupData['shape']='box',texture?:string){
 const k=[shape,color,texture].join()
 if(!batches.has(k)) batches.set(k,{color,shape,texture,items:[]})
 batches.get(k)!.items.push([x+u,y,z+f*v,a,b,c])
 }
 const trim='#fff7e2', dark='#33465a', hedge='#4d813e',brick='#ab5540'
 part(['#f8eaca',brick,'#eed0a6','#faf5e8','#ab604e','#f2d89e','#c37958'][style],-1,h/2,15,w,h,9)
 part(['#c26144','#6c7278','#99533f'][seed%3],-1,h+1.6,15,w+1,3.2,10,style===3?'roof':'gable',seed%3?'slate':'roof')
 part(brick,-3,h+2.7,15,.68,2,.75)
 for(const u of [-4,2])for(let y=1.6;y<h;y+=2.7){
 for(const v of [10.47,19.53]){
 part(trim,u,y,v,1.95,1.65,.12)
 for(const t of [-.46,.46])part(dark,u+t,y,v+(v<15?-.08:.08),.81,1.42,.09)
 }
 }
 part(trim,-1,1.2,10.43,1.6,2.4,.15)
 part(dark,-1,1.1,10.32,1.32,2.2,.12)
 part(dark,-1,2.52,10,2.2,.15,1.3)
 part('#c8bfb0',-1,.035,7.6,1.6,.07,5.7)
 part('#dfd7c6',7.5,1.35,18.5,4,2.7,6)
 part(dark,7.5,2.8,18.5,4.3,.24,6.3)
 part('#87949c',7.5,1.14,15.46,3.35,2.28,.1)
 part('#b5b2ab',7.5,.04,12,4,.08,7)
 part('#85ac54',0,.008,16,24,.015,22)
 part(hedge,-7,.45,5.55,9,.9,.65)
 part(hedge,3,.43,5.55,4,.86,.65)
 part('#966b43',-12,.52,16,.14,1.04,21)
 part(hedge,0,.7,26,24,1.4,.8)
 part('#644630',-9,1.6,11,.4,3.2,.4,'trunk')
 part(seed%2?'#679946':'#83ad53',-9,4,11,4,4.8,4,'crown')
 part(dark,.45,.65,6,.45,1.3,.38)
 part('#415144',5, .56,14,.62,1.12,.65)
 for(let i=0;i<6;i++)part(['#fdcc48','#df5983','#f8eaca'][seed%3],-6+i*.6,.43,7.1,.68,.7,.65,'crown')
 if(style%2){part(dark,-10,2.3,5.2,.13,4.6,.13);part(trim,-10,4.6,5.2,.48,.42,.48)}
 }
}
build()
export function Residential({physics}:{physics:boolean}){
 return <>
 {[...batches].map(([key,b])=>b.texture?<Painted key={key} {...b}/>:<Batch key={key} {...b}/>)}
 {district.plots.map(([x,z,d,,s],i)=>s%4===0?<group key={i} position={[x+7.5,.62,z+d*11]}><Model name="NormalCar1"/></group>:null)}
 {physics&&<RigidBody type="fixed" colliders={false}>{district.plots.map(([x,z,d,s],i)=><CuboidCollider key={i} position={[x-1,1.5,z+d*15]} args={[s%2?6:4.5,1.5,4.5]}/>)}</RigidBody>}
 <group position={[855,0,654]}>
 <mesh position={[0,.03,0]}><boxGeometry args={[15,.05,12]}/><meshStandardMaterial color="#ebca86"/></mesh>
 {[-2,2].map(x=><mesh key={x} position={[x,1.5,0]}><boxGeometry args={[.18,3,.18]}/><meshStandardMaterial color="#ba5041"/></mesh>)}
 <mesh position={[0,3,0]}><boxGeometry args={[4.2,.24,.22]}/><meshStandardMaterial color="#385983"/></mesh>
 {[-.5,.5].map(x=><mesh key={x} position={[x,1.85,0]}><boxGeometry args={[.04,2.3,.04]}/></mesh>)}
 <mesh position={[0,.7,0]}><boxGeometry args={[1.2,.12,.55]}/><meshStandardMaterial color="#db653a"/></mesh>
 </group>
 </>
}

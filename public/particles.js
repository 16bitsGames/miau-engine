import * as T from 'three';

export const particlePresets = {
  sparks:{color:'#ffae52',rate:25,lifetime:1,size:.15,speed:3,spread:1.7,gravity:-4,offset:1.4},
  smoke:{color:'#abb4c5',rate:16,lifetime:2.5,size:.55,speed:1.2,spread:.65,gravity:0,offset:1.4},
  glow:{color:'#75f5e3',rate:18,lifetime:1.7,size:.22,speed:1.05,spread:1.3,gravity:0,offset:1.4}
};
export const defaultParticles=Object.freeze(particlePresets.sparks);
const capacity=240;

export function createParticles(scene){
  const emitters=new Map();
  const origin=new T.Vector3(),bufferSize=new T.Vector2();

  function remove(mesh){
    const emitter=emitters.get(mesh);
    if(!emitter)return;
    emitter.points.removeFromParent();
    emitter.points.geometry.dispose();
    emitter.points.material.dispose();
    emitters.delete(mesh);
  }

  function set(mesh,config){
    if(!config){remove(mesh);return;}
    let emitter=emitters.get(mesh);
    if(!emitter){
      const geometry=new T.BufferGeometry();
      geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(capacity*3),3).setUsage(T.DynamicDrawUsage));
      geometry.setAttribute('life',new T.BufferAttribute(new Float32Array(capacity),1).setUsage(T.DynamicDrawUsage));
      geometry.setDrawRange(0,0);
      const material=new T.ShaderMaterial({
        transparent:true,depthWrite:false,
        uniforms:{tint:{value:new T.Color()},diameter:{value:0},height:{value:0}},
        vertexShader:`
          attribute float life;
          uniform float diameter;
          uniform float height;
          varying float remaining;
          void main(){
            vec4 view=modelViewMatrix*vec4(position,1.0);
            gl_Position=projectionMatrix*view;
            float depth=projectionMatrix[3][3]==1.0 ? 1.0 : max(0.01,-view.z);
            gl_PointSize=clamp(diameter*projectionMatrix[1][1]*height/(2.0*depth),1.0,96.0);
            remaining=life;
          }
        `,
        fragmentShader:`
          uniform vec3 tint;
          varying float remaining;
          void main(){
            float edge=length(gl_PointCoord-vec2(.5));
            gl_FragColor=vec4(tint,(1.0-smoothstep(.16,.5,edge))*remaining);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }
        `
      });
      const points=new T.Points(geometry,material);
      points.frustumCulled=false;
      points.visible=false;
      points.onBeforeRender=renderer=>{
        material.uniforms.height.value=renderer.getDrawingBufferSize(bufferSize).y;
      };
      scene.add(points);
      emitter={points,particles:[],credit:1};
      emitters.set(mesh,emitter);
    }
    emitter.config=config;
    emitter.points.material.uniforms.tint.value.set(config.color);
    emitter.points.material.uniforms.diameter.value=config.size;
    resetEmitter(emitter);
  }

  function resetEmitter(emitter){
    emitter.particles.length=0;
    emitter.credit=1;
    emitter.points.geometry.setDrawRange(0,0);
    emitter.points.visible=false;
  }

  // A burst lives in world space, independently of its source mesh.
  function burst(position,config,count){
    const source=new T.Object3D();
    source.position.copy(position);
    set(source,{...config,offset:0,rate:0});
    const emitter=emitters.get(source);
    emitter.once=true;
    emitter.credit=count;
    emitter.points.name='particle-burst';
  }

  function update(dt,visible){
    for(const [mesh,emitter] of emitters){
      const {config,points,particles}=emitter;
      if(!emitter.once && (!mesh.visible || !visible(mesh))){
        if(points.visible)resetEmitter(emitter);
        continue;
      }
      points.visible=true;
      for(let index=particles.length-1;index>=0;index--){
        const p=particles[index];
        p.age+=dt;
        if(p.age>=config.lifetime){
          particles[index]=particles.at(-1);
          particles.pop();
          continue;
        }
        p.x+=p.vx*dt;
        p.y+=(p.vy+config.gravity*dt/2)*dt;
        p.z+=p.vz*dt;
        p.vy+=config.gravity*dt;
      }
      emitter.credit+=config.rate*dt;
      const count=Math.min(Math.floor(emitter.credit),capacity-particles.length);
      emitter.credit%=1;
      if(count>0){
        origin.set(0,config.offset,0);
        mesh.localToWorld(origin);
        for(let i=0;i<count;i++){
          const direction=Math.random()*Math.PI*2;
          const spread=Math.sqrt(Math.random())*config.spread;
          particles.push({x:origin.x,y:origin.y,z:origin.z,vx:Math.cos(direction)*spread,
            vy:config.speed*(.75+Math.random()*.5),vz:Math.sin(direction)*spread,age:0});
        }
      }
      if(emitter.once && !particles.length){remove(mesh);continue;}
      const {position,life}=points.geometry.attributes;
      particles.forEach((p,index)=>{
        position.setXYZ(index,p.x,p.y,p.z);
        life.setX(index,1-p.age/config.lifetime);
      });
      position.needsUpdate=true;
      life.needsUpdate=true;
      points.geometry.setDrawRange(0,particles.length);
    }
  }

  function reset(){
    for(const [mesh,emitter] of emitters){
      if(emitter.once)remove(mesh);
      else resetEmitter(emitter);
    }
  }
  return {set,remove,update,reset,burst};
}

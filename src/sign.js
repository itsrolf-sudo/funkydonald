import * as T from "three";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";
import {height, rng} from "./land.js";
import {treeShadowMaterial} from "./light.js";

const boardWidth = 2.12, boardBase = 1.30, panelHeight = 1.16;
const layers = [0, .16, .35, .63, 1];
const signScale = 0.64;
const signX = 2.45, signZ = -6.15;
const random = rng(28614);

function plank(row, segments) {
  const positions=[], uvs=[], indices=[];
  // A bevelled cross-section with open checks along the waney edges.
  const ring=[[0,.80],[.035,1],[.30,1],[.64,1],[.96,1],[1,.79],[1,-.77],[.95,-1],[.48,-1],[.04,-1],[0,-.76],[0,.80]];
  const edge=(x,k)=>.016*Math.sin(x*4+k*1.3)+.009*Math.sin(x*13-k)+.035*x;
  for(let i=0;i<=segments;i++) {
    const t=i/segments, x=(t-.5)*boardWidth;
    for(let k=0;k<ring.length;k++) {
      const [v,z]=ring[k];
      const end=Math.pow(Math.abs(2*t-1),14);
      const px=x-Math.sign(x)*end*(.015+.039*Math.sin(row*3+v*11)+.092*Math.pow(Math.abs(2*v-1),4));
      const lo=layers[row]*panelHeight+edge(x,row);
      const hi=layers[row+1]*panelHeight+edge(x,row+1)-.009;
      const py=T.MathUtils.lerp(lo,hi,v);
      const ridge=.006*Math.sin(t*23+v*18+row)+.004*Math.cos(t*8+v*39);
      positions.push(px,boardBase+py,.206+row*.004+(.083+ridge)*z);
      uvs.push(.5+px/boardWidth,z>0 ? .50+.50*py/panelHeight : .04+.36*py/panelHeight);
      if(i && k) {
        const d=i*ring.length+k,a=d-ring.length-1;
        indices.push(a,a+ring.length,d,a,d,a+1);
      }
    }
  }
  for(let k=1;k<ring.length-2;k++){
    const end=segments*ring.length;
    indices.push(0,k,k+1,end,end+k+1,end+k);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
  g.setIndex(indices);g.computeVertexNormals();return g;
}

export async function swampSign(scene,instrument,texLoad,colliders) {
  const [map,normalMap,surface]=await Promise.all(['timber.jpg','normal.jpg','surface.jpg'].map((name,i)=>texLoad('swamp-sign/'+name,i===0)));
  for(const tex of [map,normalMap,surface])tex.anisotropy=8;
  const wood=instrument(new T.MeshStandardMaterial({map,normalMap,roughnessMap:surface,aoMap:surface,displacementMap:surface,displacementScale:.014,displacementBias:-.007,side:T.DoubleSide}));
  const setupWood = wood.onBeforeCompile;
  wood.onBeforeCompile = (shader,renderer) => {
    setupWood(shader,renderer);
    shader.vertexShader = shader.vertexShader.replace("#include <displacementmap_vertex>",
      T.ShaderChunk.displacementmap_vertex.replace("vDisplacementMapUv ).x", "vDisplacementMapUv ).b"));
  };
  wood.customProgramCacheKey = () => "swamp-sign-timber";
  const detail=instrument(new T.MeshStandardMaterial({vertexColors:true,roughness:.83}));
  const metal=instrument(new T.MeshStandardMaterial({vertexColors:true,metalness:.52,roughness:.74}));
  const foliage=instrument(new T.MeshStandardMaterial({vertexColors:true,roughness:.93,side:T.DoubleSide}),'leaf');
  const lod=new T.LOD();lod.scale.setScalar(signScale);lod.position.set(signX,height(signX,signZ),signZ);scene.add(lod);
  function level(near){
    const group=new T.Group(), buckets=new Map();
    function add(g,mat,x=0,y=0,z=0,scale=[1,1,1],color=null,rotation=0){
      g=g.index?g.toNonIndexed():g;
      g.scale(...scale);g.rotateZ(rotation);g.translate(x,y,z);
      if(color!==null){
        const c=new T.Color(color),colors=[];
        for(let i=0;i<g.attributes.position.count;i++){
          const tint=.80+.24*random();
          const p=g.attributes.position;
          const rust=mat===metal ? .5+.5*Math.sin(p.getX(i)*174+Math.cos(p.getY(i)*126)*2.7) : 0;
          colors.push(c.r*tint*(1+.38*rust),c.g*tint*(1+.13*rust),c.b*tint*(1-.33*rust));
        }
        g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
      }
      if(!buckets.has(mat))buckets.set(mat,[]);buckets.get(mat).push(g);
    }
    for(let i=0;i<4;i++)add(plank(i,near?42:10),wood);
    const sides=near?32:12;
    const post=new T.CylinderGeometry(.175,.195,3.07,sides,near?17:5);
    const pos=post.attributes.position,uv=post.attributes.uv;
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),a=Math.atan2(z,x);
      const flute=1+.064*Math.sin(a*7+y*.35)-.19*Math.pow(.5+.5*Math.cos(a*9+.4*y),8);
      pos.setXYZ(i,x*flute+.015*Math.sin(y*3),y+(y>1.52?.039*Math.cos(a*7):0),z*flute);
      uv.setXY(i,(y+1.54)*.32,.04+.39*uv.getX(i));
    }
    post.computeVertexNormals();add(post,wood,0,1.49,0);
    for(const y of [boardBase+.10,boardBase+panelHeight-.09]){
      const washer=new T.CylinderGeometry(.050,.052,.012,near?18:8);washer.rotateX(Math.PI/2);add(washer,metal,0,y,.307,[1,1,1],0x6f452e);
      const head=new T.SphereGeometry(.039,near?20:8,near?12:6);add(head,metal,0,y,.318,[1,1,.76],0x80533d);
    }
    for(const [cx,cy,cz,width] of [[-.49,2.45,.24,.21],[.70,2.47,.23,.23],[.98,1.98,.24,.12],[.45,1.32,.24,.22],[-.64,1.30,.22,.16],[0,.06,.02,.40]]){
      for(let i=0;i<(near?48:9);i++){
        const dx=(random()+random()-1)*width,z=cz+(random()-.5)*.14;
        add(new T.IcosahedronGeometry(1,0),foliage,cx+dx,cy+.017*random(),z,[.035+random()*.045,.026+random()*.025,.047],random()>.4?0x787727:0x566021);
        if(cy>.2 && near){
          const length=(.055+random()*.21)*(.32+.68*Math.cos(dx/width*3.3)**2);
          add(new T.ConeGeometry(.004+random()*.006,length,4),foliage,cx+dx,cy-length/2,.299+random()*.018,[1,1,1],0x677329,Math.PI+(random()-.5)*.19);
        }
      }
    }
    for(let i=0;i<(near?38:12);i++){
      const a=random()*6.28,r=.12+random()*.23,x=Math.cos(a)*r,z=Math.sin(a)*r,y=(height(signX+x*signScale,signZ+z*signScale)-lod.position.y)/signScale;
      if(i%4===0)add(new T.IcosahedronGeometry(1,near?1:0),detail,x,y+.014,z,[.10+random()*.054,.07,.089],0x78715a,a);
      const blade=new T.ConeGeometry(.019,.18+random()*.17,3);
      add(blade,foliage,x,y+.10,z,[1,1,.5],0x65742e,Math.cos(a)*.50);
    }
    for(const [mat,geos] of buckets){
      const mesh=new T.Mesh(mergeGeometries(geos),mat);
      mesh.castShadow=mesh.receiveShadow=true;
      if(mat===foliage)mesh.customDepthMaterial=treeShadowMaterial('leaf');
      group.add(mesh);
    }
    return group;
  }
  lod.addLevel(level(true),0);lod.addLevel(level(false),22*signScale,.1);
  colliders.push({x:signX,z:signZ,y:lod.position.y-.04*signScale,h:3.08*signScale,r:.19*signScale});
  for(let i=-6;i<=6;i++)colliders.push({x:signX+i*.16*signScale,z:signZ+.20*signScale,y:lod.position.y+boardBase*signScale,h:panelHeight*signScale,r:.11*signScale,signBoard:true});
}

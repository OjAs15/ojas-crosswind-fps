import {movement} from "./physics.js";import {surfaces,surround,clouds} from "./atmosphere.js";
import * as T from "three";
import { region } from "./terrain.js";
import { navigation } from "./navigation.js";
export const V = T.Vector3;
export function light(s) {
  s.add(new T.HemisphereLight(0xd3e7fc, 0x988379, 1.43));
  let sun = new T.DirectionalLight(0xffd096, 3.15);
  sun.position.set(25, 22, -29);
  s.add(sun);
  return sun;
}
export async function arena(s) {
  s.background = new T.Color(0xb9d3de);
  s.fog = new T.FogExp2(0xb8ada0, .023);
  const sky = new T.Mesh(
    new T.SphereGeometry(115, 32, 16),
    new T.ShaderMaterial({
      uniforms:{mist:{value:clouds()}},side: T.BackSide,
      depthWrite: false,
      vertexShader:
        "varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `uniform sampler2D mist; varying vec3 v;void main(){
 vec3 d=normalize(v);float h=clamp(d.y,0.,1.);
 vec3 col=mix(vec3(1.,.68,.43),vec3(.065,.195,.31),pow(h,.48));
 float sun=max(0.,dot(d,normalize(vec3(.6,.53,-.7))));
 vec2 uv=d.xz/(h+.13)*.24;
 float cloud=texture2D(mist,uv).r;
 col=mix(col,vec3(.83,.73,.67),smoothstep(.36,.68,cloud)*smoothstep(.03,.32,h));
 gl_FragColor=vec4(col+vec3(1.,.78,.55)*(.45*pow(sun,28.)+2.*pow(sun,1200.)),1.);
 #include <colorspace_fragment>
 }`,
    }),
  );
  s.add(sky);
  const sun = light(s);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {
    left: -38,
    right: 38,
    top: 38,
    bottom: -38,
    near: 0.1,
    far: 105,
  });
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.normalBias = 0.02;
  const [buf, nav, upper] = await Promise.all(
    ["village", "nav", "upper"].map(async (n) =>
      (await fetch("./" + n + ".bin")).arrayBuffer(),
    ),
  );
  const { groups, bvh } = region(buf);
  const palette = [
    0x965f40, 0, 0x825139, 0x3e7070, 0xad8458, 0x657777, 0x765039, 0x4a3830,
    0xa57b50, 0xc8a479, 0xc59366, 0xb59a71, 0x718150, 0x64412b, 0x906744,
  ];
  const mats=[0,1,2].map(surfaces)
  surround(s)
  const ceiling=new Float32Array(256*256).fill(-5)
  const cell=(x,z)=>Math.floor(x*4+128)+256*Math.floor(z*4+128)
  for(const [,t] of groups)for(let i=0;i<t.length;i+=3){
    let j=cell(t[i],t[i+2]);ceiling[j]=Math.max(ceiling[j],t[i+1])
  }
  for (const [k, t] of groups) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.BufferAttribute(t, 3));
    g.computeVertexNormals();
    const base = new T.Color(
      palette[k] ??
        ({
          26: 0x8a4432,
          27: 0x986947,
          33: 0x567544,
          34: 0x385d38,
          35: 0x627f45,
          37: 0x933b2d,
          38: 0xba6033,
          46: 0x9d956e,
          49: 0x416062,
        }[k] ||
          0x574b3f),
    );
    const colors = new Float32Array(t.length);
    for (let i = 0; i < t.length; i += 9) {
      let f =
        0.9 +
        0.13 * Math.sin(Math.floor((t[i] + t[i + 3] + t[i + 6]) * 1.8) + k);
      if (k === 9 || k === 3) {
        base.set(t[i + 2] > 0 ? 0x4d8580 : 0xb65032);
      }
      for (let j = i; j < i + 9; j += 3) {
        colors[j] = base.r * f;
        colors[j + 1] = base.g * f;
        colors[j + 2] = base.b * f;
      }
    }
    g.setAttribute("color", new T.BufferAttribute(colors, 3));
    const uv=new Float32Array(t.length/3*2),n=g.attributes.normal.array
    const type=[5,26,49,52].includes(k)?1:[11,12,46].includes(k)?2:0
    for(let i=0,j=0;i<t.length;i+=3){
      const flat=Math.abs(n[i+1])>.65,side=Math.abs(n[i])>Math.abs(n[i+2])
      uv[j++]=t[i+(side&&!flat?2:0)]/2.4
      uv[j++]=t[i+(flat?2:1)]/2.4
      const id=cell(t[i],t[i+2])
      let ao=1
      for(let d of [2,-2,512,-512])if(ceiling[id+d]>t[i+1]+.24)ao-=.085
      for(let c=i;c<i+3;c++)colors[c]*=ao
    }
    g.setAttribute('uv',new T.BufferAttribute(uv,2))
    const mesh = new T.Mesh(g, mats[type]);
    mesh.castShadow = mesh.receiveShadow = true;
    s.add(mesh);
  }
  return {
    step:await movement(groups),
    ...navigation(new Float32Array(nav), new Float32Array(upper)),
    wall: (ray) => bvh.raycastFirst(ray, T.DoubleSide)?.distance ?? Infinity,
  };
}

import * as T from "three";
import { MeshBVH } from "three-mesh-bvh";
export function region(buf) {
  const groups = [],
    view = new DataView(buf);
  for (let o = 0; o < buf.byteLength;) {
    const k = view.getUint32(o, true),
      n = view.getUint32(o + 4, true);
    o += 8;
    const scale=view.getFloat32(o,true);o+=4;groups.push([k,Float32Array.from(new Int16Array(buf,o,n),v=>v*scale)]);
    o += n * 2;
  }
  const solids = groups.filter(
    ([k]) =>
      k < 15 ||
      [26, 27, 30, 44, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56].includes(k),
  );
  const a = new Float32Array(solids.reduce((s, [k, t]) => s + t.length, 0));
  let i = 0;
  for (let [, t] of solids) {
    a.set(t, i);
    i += t.length;
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.BufferAttribute(a, 3));
  return { groups, bvh: new MeshBVH(geo) };
}

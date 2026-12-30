import * as T from "three";
// Original 16px materials. Atlas rows are selected by block and face.
function atlas() {
  let c = document.createElement("canvas");
  c.width = c.height = 256;
  let ctx = c.getContext("2d"),
    seed = 14,
    rand = () =>
      (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const palette = {
    1: "96928c",
    2: "88c64e",
    3: "986745",
    4: "99958c",
    5: "cf9c5f",
    6: "648f32",
    8: "357fd6",
    9: "357fd6",
    10: "ff7300",
    11: "ff6300",
    12: "f7dfa1",
    13: "998f89",
    17: "74502f",
    18: "58982f",
    20: "cee7f1",
    24: "e5cb91",
    26: "cc413a",
    27: "c99937",
    31: "74aa33",
    32: "8f713c",
    35: "f2efe9",
    37: "ffd838",
    38: "ef3824",
    39: "965f45",
    40: "cc3333",
    41: "ffdf50",
    43: "c3bfba",
    44: "c3bfba",
    45: "b45742",
    48: "708451",
    49: "302746",
    50: "ffbb37",
    53: "bb854c",
    54: "b57d31",
    58: "a36b39",
    59: "ccbd36",
    60: "754d2e",
    61: "717171",
    62: "888888",
    63: "b4864c",
    64: "ab793e",
    65: "b27b46",
    66: "aa9570",
    67: "94918c",
    78: "f2faff",
    79: "8dc8fa",
    81: "649933",
    82: "afb2c5",
    83: "8cc149",
    85: "ab7542",
    86: "e6892c",
    96: "a17243",
    100: "8acf50",
    101: "bd905b",
    102: "896343",
    103: "416f38",
    104: "68a334",
    105: "c2392b",
  };
  for (let i = 0; i < 128; i++) {
    const ox = (i % 16) * 16,
      oy = (i >> 4) * 16;
    for (let x = 0; x < 16; x++) {
      const edge = 3 + Math.floor(rand() * 3);
      for (let y = 0; y < 16; y++) {
        let color = palette[i] || "898682",
          k = 1 + (rand() - 0.5) * 0.19;
        if (i === 2) color = y < edge ? "83be47" : "956543";
        if (i === 4 || i === 48 || i === 67) {
          let u = (x + Math.floor(y / 4) * 3) % 6;
          if (y % 4 === 0 || !u) k *= 0.57;
          else if (y % 4 === 1) k *= 1.12;
        }
        if ([5, 53, 85, 96].includes(i))
          k *=
            y % 4 === 3
              ? 0.62
              : (x + Math.floor(y / 4) * 8) % 16 === 0
                ? 0.67
                : 1;
        if (i === 45 && (!((x + (y >> 2) * 4) % 8) || y % 4 === 3))
          color = "dcbba2";
        if (i === 17 || i === 81) k *= 0.85 + 0.2 * Math.sin(x * 4);
        if (i === 101)
          k *=
            Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5)) % 2 < 1 ? 0.78 : 1;
        if ([18, 103, 104].includes(i)) k *= rand() < 0.27 ? 0.64 : 1.05;
        if (i === 8 || i === 9) {
          k = 1 + 0.055 * Math.sin(y * 2 + Math.floor(x / 5) + rand());
          if (rand() < 0.025) k = 1.2;
        }
        if (
          i === 20 &&
          x * y &&
          x < 15 &&
          y < 15 &&
          ((x + y) % 9 !== 1 || rand() < 0.6)
        )
          continue;
        if (i === 50 && y > 3) color = "975c32";
        if (i === 54 && (y === 5 || !x || x === 15)) k *= 0.5;
        if (i === 44 || i === 43) if (y % 8 === 7) k *= 0.72;
        if ([6, 31, 32, 37, 38, 39, 40, 59, 83].includes(i)) {
          if (i === 37 || i === 38) {
            if (y > 6) {
              if (x < 7 || x > 8) continue;
              color = "659133";
            } else if (Math.abs(x - 8) > 3) continue;
          } else if (y < 2 + 5 * Math.sin(x * 4) + rand() * 3) continue;
        }
        let n = parseInt(color, 16);
        ctx.fillStyle =
          "rgb(" +
          [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(v * k)) +
          ")";
        ctx.fillRect(ox + x, oy + y, 1, 1);
      }
    }
  }
  let t = new T.CanvasTexture(c);
  t.flipY = false;
  t.magFilter = T.NearestFilter;
  t.minFilter = T.NearestMipmapLinearFilter;
  return t;
}
export const material = new T.ShaderMaterial({
  uniforms: {
    tex: { value: atlas() },
    fog: { value: new T.Vector3() },
    range: { value: 185 },
    night: { value: 0 },
  },
  side: T.DoubleSide,
  vertexShader: `
 attribute vec4 origin,info,dim;
 varying vec2 v;varying vec3 lit; varying float dist;
 uniform float night;
 void main(){
 float f=origin.w;
 vec2 p=position.xy;
 vec3 s=dim.xyz/16.;
 vec3 off=vec3(p.x,1.,p.y);
 if(f==1.)off=vec3(1.,1.-p.y,p.x);
 if(f==2.)off=vec3(p.x,1.-p.y,1.);
 if(f==3.)off=vec3(0.,1.-p.y,p.x);
 if(f==4.)off=vec3(p.x,1.-p.y,0.);
 if(f==5.)off.y=0.;
 if(f>=6.)off=vec3(p.x,1.-p.y,f==6.?p.x:1.-p.x);
 vec3 loc=origin.xyz+off*s+vec3((1.-s.x)*.5,mod(dim.w,16.)/16.,(1.-s.z)*.5);
 if(dim.w>=32.){
 loc.y+=.5-mod(dim.w,16.)/16.;
 loc.x+=dim.w==32.?.25:dim.w==33.?-.25:0.;
 loc.z+=dim.w==34.?.25:dim.w==35.?-.25:0.;
 }else if(dim.w>=16.){if(s.x==1.)loc.x+=.5;else loc.z+=.5;}
 vec4 mv=modelViewMatrix*vec4(loc,1.);
 dist=length(mv.xyz);
 gl_Position=projectionMatrix*mv;
 v=(vec2(mod(info.x,16.),floor(info.x/16.))+(.025+.95*p))/16.;
 float face=f==0.?1.06:f==1.?.70:f==2.?.83:f==3.?1.:f==5.?.48:.92;
 vec3 day=vec3(1.04,1.,.95)*(.39+.64*info.y/15.);
 vec3 moon=vec3(.23,.33,.58)*(.4+.6*info.y/15.);
 vec3 lamp=vec3(1.24,.91,.51)*pow(info.z/15.,2.);
 lit=face*max(mix(day,moon,night),lamp*(.79+.21*night))*(1.-info.w/255.);
 }`,
  fragmentShader: `
 uniform sampler2D tex; uniform vec3 fog;uniform float range;
 varying vec2 v;varying vec3 lit; varying float dist;
 void main(){
 vec4 a=texture2D(tex,v);if(a.a<.38)discard;
 gl_FragColor=vec4(mix(a.rgb*lit,fog,smoothstep(range*.34,range,dist)*.99),1.);
 }`,
});
export function tile(buf, x, z) {
  let n = buf.length / 7,
    arr = new Uint8Array(n * 12 * 12),
    i = 0,
    heights = new Uint8Array(4096);
  function face(a, b, c, f, t, l, w, h, d, y, r) {
    arr[i++] = a;
    arr[i++] = b;
    arr[i++] = c;
    arr[i++] = f;
    arr[i++] = t;
    arr[i++] = l & 15;
    arr[i++] = l >> 4;
    arr[i++] = r;
    arr[i++] = w;
    arr[i++] = h;
    arr[i++] = d;
    arr[i++] = y;
  }
  const posts = new Set();
  for (let j = 0; j < n; j++)
    if (buf[3 * n + j] === 85)
      posts.add(buf[j] * 16384 + buf[n + j] * 128 + buf[2 * n + j]);
  for (let j = 0; j < n; j++) {
    let a = buf[j],
      c = buf[n + j],
      b = buf[2 * n + j],
      id = buf[3 * n + j],
      mask = buf[4 * n + j],
      l = buf[5 * n + j],
      m = buf[6 * n + j];
    let w = 16,
      h = 16,
      d = 16,
      y = 0,
      r = (a * 13 + c * 29 + b * 3) % 13;
    if ([6, 31, 32, 37, 38, 39, 40, 59, 83].includes(id)) {
      for (let f = 6; f <= 7; f++) face(a, b, c, f, id, l, 14, 14, 14, 0, 0);
      continue;
    }
    heights[a * 64 + c] = Math.max(heights[a * 64 + c], b + 1);
    if (id === 50 || id === 76) {
      w = d = 2;
      h = 10;
      l = 255;
      mask = 63;
    }
    if (id === 44 || id === 26) h = 8;
    if (id === 78 || id === 66 || id === 27 || id === 96) h = 2;
    if (id === 85) {
      w = d = 5;
      mask = 63;
      let pos = a * 16384 + c * 128 + b;
      for (let axis of [0, 1])
        if (posts.has(pos + (axis ? 128 : 16384))) {
          for (let v of [5, 11])
            for (let f = 0; f < 6; f++)
              face(
                a,
                b,
                c,
                f,
                85,
                l,
                axis ? 3 : 16,
                3,
                axis ? 16 : 3,
                v + 16,
                r,
              );
        }
    }
    if (id === 64 || id === 65 || id === 68) {
      if (m % 2) w = 3;
      else d = 3;
    }
    if (id === 8 || id === 9) h = 15;
    if (id === 35 && m === 14) id = 105;
    if (id === 44 && m === 2) id = 5;
    else if (id === 44 && m === 3) id = 4;
    if (id === 18) id = m % 4 === 1 ? 103 : m % 4 === 2 ? 104 : 18;
    if (id === 53 || id === 67) {
      h = 8;
      mask = 63;
      for (let f = 0; f < 5; f++)
        face(
          a,
          b,
          c,
          f,
          id,
          l,
          m < 2 ? 8 : 16,
          8,
          m < 2 ? 16 : 8,
          32 + (m & 3),
          r,
        );
    }
    for (let f = 0; f < 6; f++)
      if ((mask >> f) & 1) {
        let t =
          id === 2
            ? f === 0
              ? 100
              : f === 5
                ? 3
                : 2
            : id === 17 && f === 0
              ? 101
              : id;
        face(a, b, c, f, t, l, w, h, d, y, r);
      }
  }
  let g = new T.InstancedBufferGeometry();
  g.setAttribute(
    "position",
    new T.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0], 3),
  );
  g.setIndex([0, 1, 2, 0, 2, 3]);
  let data = new T.InstancedInterleavedBuffer(arr.slice(0, i), 12);
  ["origin", "info", "dim"].forEach((s, j) =>
    g.setAttribute(s, new T.InterleavedBufferAttribute(data, 4, j * 4)),
  );
  g.instanceCount = i / 12;
  g.boundingSphere = new T.Sphere(new T.Vector3(32, 72, 32), 87);
  let mesh = new T.Mesh(g, material);
  mesh.position.set(x, 0, z);
  mesh.userData.heights = heights;
  return mesh;
}

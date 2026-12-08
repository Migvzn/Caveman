/* Planète Sillage : les projets en orbite.

   D'après le composant « Asteroid Belt Planet » publié sur 21st.dev (React + three.js), porté sans
   React pour Obsidian. Une planète pâle et cratérisée, un anneau incliné de pierres qui tournent
   (les pierres du dedans plus vite, comme le veut Kepler), de la poussière, un voile, des étoiles,
   le tout imprimé en trame monochrome.

   Ce qui change par rapport à l'original : les plus grosses pierres sont les éléments des projets
   (notes et tâches), une par élément, rangées par projet dans l'anneau. Elles seules s'attrapent.
   Un clic sur l'une la sort de l'anneau et l'amène devant la planète, où on peut la tourner ; la
   lâcher en la traînant la lance, comme dans l'original. Le reste du décor ne s'attrape pas.

   mountPlanet(root, options) installe le canevas dans root et rend un petit pilote :
   setElements(liste), inspect(id | 'planet' | null), destroy(). */

import * as THREE from 'three';

/* ==================================================================== réglages */

var P = {
  ink: '#f2f0ea',
  background: '#000000',
  center: [0.6, 0.5],
  size: 0.94,
  craters: 1,
  relief: 1,
  maria: 0.6,
  spin: 1,
  lightAngle: 140,
  lightFront: 0.22,
  beltInner: 1.22,
  beltOuter: 2.45,
  thickness: 0.13,
  tilt: 22,
  roll: 30,
  rocks: 4200,
  dust: 1,
  haze: 1,
  beltShadow: 0.85,
  speed: 1,
  stipple: 'dither',
  stippleSize: 1,
  levels: 4,
  stars: 1,
  grain: 1,
  exposure: 1,
  seed: 7
};
var STIPPLES = ['dither', 'halftone', 'none'];

/* ==================================================================== calcul */

function hexToRgb(hex) {
  var h = String(hex).trim().replace(/^#/, '');
  if (/^[0-9a-f]{3}$/i.test(h)) h = h.replace(/./g, function (c) { return c + c; });
  if (!/^[0-9a-f]{6}$/i.test(h)) return [0, 0, 0];
  var n = parseInt(h, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

/* Rapproche current de target sans jamais dépasser, quelle que soit la cadence */
function approach(current, target, dt, rate) {
  var k = 1 - Math.exp(-Math.max(dt, 0) * rate);
  return current + (target - current) * k;
}

function pointerToParallax(x, y, rect) {
  var clamp = function (v) { return Math.max(-1, Math.min(1, v)); };
  var w = Math.max(rect.width, 1), h = Math.max(rect.height, 1);
  return [clamp(((x - rect.left) / w) * 2 - 1), clamp(1 - ((y - rect.top) / h) * 2)];
}

/* La lente dérive qui remplace le pointeur quand personne n'y touche */
function idleDrift(t) {
  return [0.35 * Math.sin(t * 0.11) + 0.12 * Math.sin(t * 0.27 + 1.7), 0.25 * Math.sin(t * 0.15 + 0.6)];
}

/* Générateur aléatoire à graine (mulberry32) : une graine donne toujours le même anneau */
function rng(seed) {
  var a = Math.floor(seed * 9973 + 0x9e3779b9) >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    var t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

var ORBIT_K = 0.24;

/* Densité de l'anneau selon le rayon, de 0 à 1 : bords doux et deux légères lacunes (même courbe que le shader) */
function beltDensity(r, inner, outer) {
  var t = (r - inner) / Math.max(outer - inner, 1e-3);
  if (t < 0 || t > 1) return 0;
  var ss = function (a, b, x) { var u = Math.max(0, Math.min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
  var e = ss(0, 0.12, t) * (1 - ss(0.72, 1, t));
  e *= 1 - 0.45 * Math.exp(-Math.pow((t - 0.38) / 0.035, 2));
  e *= 1 - 0.3 * Math.exp(-Math.pow((t - 0.63) / 0.02, 2));
  return e;
}

/* Loi de puissance tronquée : beaucoup de petites pierres, quelques grosses */
function rockSize(u, min, max, slope) {
  slope = slope || 1.55;
  var k = 1 - Math.pow(max / min, -slope);
  return min * Math.pow(1 - u * k, -1 / slope);
}

/* Distance de la caméra pour que le diamètre de l'anneau couvre `size` du plus petit côté */
function cameraDistance(width, height, size, outer, fovDeg) {
  var w = Math.max(width, 1), h = Math.max(height, 1);
  var tan = Math.tan((fovDeg * Math.PI) / 360);
  return (outer * h) / (tan * Math.max(size, 0.05) * Math.min(w, h));
}

/* Place de la planète : les cadres en hauteur la ramènent au milieu, l'anneau ne sort jamais sur les côtés */
function frameCenter(center, width, height, size) {
  var w = Math.max(width, 1), h = Math.max(height, 1);
  var pull = Math.max(0, Math.min(1, (w / h - 0.75) / 0.6));
  var x = 0.5 + (center[0] - 0.5) * pull;
  var half = (size * Math.min(w, h) * 0.5) / w;
  if (half < 0.5) x = Math.max(half, Math.min(1 - half, x));
  else x = 0.5;
  return [x, center[1]];
}

/* Un pas de glisser dans le vide : horizontal lance l'anneau, vertical l'ouvre ou le referme */
var FLING_MAX = 60;
var TILT_SWING = 16;
function dragStep(dx, dy, fling, tiltOffset) {
  var f = Number.isFinite(dx) ? fling + dx * 0.35 : fling;
  var t = Number.isFinite(dy) ? tiltOffset + dy * 0.09 : tiltOffset;
  return [Math.max(-FLING_MAX, Math.min(FLING_MAX, f)), Math.max(-TILT_SWING, Math.min(TILT_SWING, t))];
}

/* ==================================================================== pierres */

function icosphere(detail) {
  var t = (1 + Math.sqrt(5)) / 2;
  var verts = [
    [-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0],
    [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t],
    [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]
  ].map(function (v) { var l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l]; });
  var faces = [
    [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
    [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
    [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
    [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]
  ];
  for (var d = 0; d < detail; d++) {
    var cache = new Map();
    var mid = function (a, b) {
      var key = a < b ? a + '_' + b : b + '_' + a;
      var hit = cache.get(key);
      if (hit !== undefined) return hit;
      var x = (verts[a][0] + verts[b][0]) / 2, y = (verts[a][1] + verts[b][1]) / 2, z = (verts[a][2] + verts[b][2]) / 2;
      var l = Math.hypot(x, y, z);
      verts.push([x / l, y / l, z / l]);
      cache.set(key, verts.length - 1);
      return verts.length - 1;
    };
    var next = [];
    faces.forEach(function (f) {
      var ab = mid(f[0], f[1]), bc = mid(f[1], f[2]), ca = mid(f[2], f[0]);
      next.push([f[0], ab, ca], [f[1], bc, ab], [f[2], ca, bc], [ab, bc, ca]);
    });
    faces = next;
  }
  return { verts: verts, faces: faces };
}

function valueNoise3(seed) {
  var h = function (x, y, z) {
    var n = (x * 374761393 + y * 668265263 + z * 1274126177 + seed * 69069) | 0;
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  };
  var s = function (u) { return u * u * (3 - 2 * u); };
  var l = function (a, b, k) { return a + (b - a) * k; };
  return function (x, y, z) {
    var X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z);
    var u = s(x - X), v = s(y - Y), w = s(z - Z);
    return l(
      l(l(h(X, Y, Z), h(X + 1, Y, Z), u), l(h(X, Y + 1, Z), h(X + 1, Y + 1, Z), u), v),
      l(l(h(X, Y, Z + 1), h(X + 1, Y, Z + 1), u), l(h(X, Y + 1, Z + 1), h(X + 1, Y + 1, Z + 1), u), v),
      w
    );
  };
}

/* Une icosphère déformée par du bruit puis taillée par des plans : jamais une boule */
function rockGeometry(detail, shapeSeed) {
  var ico = icosphere(detail);
  var noise = valueNoise3(shapeSeed * 131 + 17);
  var rand = rng(shapeSeed * 7.31 + 3);
  var planes = [];
  var chips = 4 + Math.floor(rand() * 4);
  for (var i = 0; i < chips; i++) {
    var z = rand() * 2 - 1, a = rand() * Math.PI * 2, r = Math.sqrt(1 - z * z);
    planes.push([r * Math.cos(a), r * Math.sin(a), z, 0.62 + rand() * 0.28]);
  }
  var pos = new Float32Array(ico.verts.length * 3);
  ico.verts.forEach(function (v, i) {
    var x = v[0], y = v[1], z = v[2];
    var f = function (k, o) { return noise(x * k + o, y * k + o * 1.7, z * k - o); };
    var d = 1 + 0.42 * (f(1.1, 3) - 0.5) + 0.2 * (f(2.6, 9) - 0.5) + 0.08 * (f(6, 21) - 0.5);
    var px = x * d, py = y * d, pz = z * d;
    planes.forEach(function (pl) {
      var s = px * pl[0] + py * pl[1] + pz * pl[2];
      if (s > pl[3]) {
        var k = (s - pl[3]) * 0.92;
        px -= pl[0] * k; py -= pl[1] * k; pz -= pl[2] * k;
      }
    });
    pos[i * 3] = px; pos[i * 3 + 1] = py; pos[i * 3 + 2] = pz;
  });
  var g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setIndex([].concat.apply([], ico.faces));
  g.computeVertexNormals();
  return g;
}

/* ==================================================================== shaders (unités : rayons de planète) */

var COMMON = [
  'uniform vec3 uLight;',
  'uniform float uIn;',
  'uniform float uOut;',
  'float hash13(vec3 p3) {',
  '  p3 = fract(p3 * 0.1031);',
  '  p3 += dot(p3, p3.zyx + 31.32);',
  '  return fract((p3.x + p3.y) * p3.z);',
  '}',
  'float noise3(vec3 p) {',
  '  vec3 i = floor(p), f = fract(p);',
  '  vec3 u = f * f * (3.0 - 2.0 * f);',
  '  float a = mix(mix(hash13(i), hash13(i + vec3(1, 0, 0)), u.x), mix(hash13(i + vec3(0, 1, 0)), hash13(i + vec3(1, 1, 0)), u.x), u.y);',
  '  float b = mix(mix(hash13(i + vec3(0, 0, 1)), hash13(i + vec3(1, 0, 1)), u.x), mix(hash13(i + vec3(0, 1, 1)), hash13(i + vec3(1, 1, 1)), u.x), u.y);',
  '  return mix(a, b, u.z);',
  '}',
  'float beltDensity(float r) {',
  '  float t = (r - uIn) / (uOut - uIn);',
  '  if (t < 0.0 || t > 1.0) return 0.0;',
  '  float e = smoothstep(0.0, 0.12, t) * (1.0 - smoothstep(0.72, 1.0, t));',
  '  e *= 1.0 - 0.45 * exp(-pow((t - 0.38) / 0.035, 2.0));',
  '  e *= 1.0 - 0.3 * exp(-pow((t - 0.63) / 0.02, 2.0));',
  '  return e;',
  '}',
  'float planetShadow(vec3 p) {',
  '  float b = dot(p, uLight);',
  '  if (b > 0.0) return 1.0;',
  '  float d = sqrt(max(dot(p, p) - b * b, 0.0));',
  '  return smoothstep(0.96, 1.04, d);',
  '}',
  ''
].join('\n');

var ROCK_VERT = [
  'attribute vec4 aOrbit;',
  'attribute vec4 aSpin;',
  'attribute vec4 aShape;',
  'uniform float uTime;',
  'uniform float uOmega;',
  'varying vec3 vWorld;',
  'varying vec3 vNormal;',
  'varying vec3 vLocal;',
  'varying float vTone;',
  'varying float vSize;',
  'mat3 axisAngle(vec3 a, float t) {',
  '  float c = cos(t), s = sin(t), k = 1.0 - c;',
  '  return mat3(',
  '    c + a.x * a.x * k, a.y * a.x * k + a.z * s, a.z * a.x * k - a.y * s,',
  '    a.x * a.y * k - a.z * s, c + a.y * a.y * k, a.z * a.y * k + a.x * s,',
  '    a.x * a.z * k + a.y * s, a.y * a.z * k - a.x * s, c + a.z * a.z * k);',
  '}',
  'void main() {',
  '  float r = aOrbit.x;',
  '  float ang = aOrbit.y + uTime * uOmega * pow(r, -1.5);',
  '  vec3 c = vec3(cos(ang) * r, aOrbit.z, -sin(ang) * r);',
  '  mat3 R = axisAngle(normalize(aSpin.xyz), aSpin.w * uTime + aOrbit.y * 7.0);',
  '  vec3 lp = R * (position * aShape.xyz) * aOrbit.w;',
  '  vec3 ln = normalize(R * (normal / aShape.xyz));',
  '  vec4 world = modelMatrix * vec4(c + lp, 1.0);',
  '  vWorld = world.xyz;',
  '  vNormal = normalize(mat3(modelMatrix) * ln);',
  '  vLocal = position * aShape.xyz * 2.2 + aOrbit.y * 13.0;',
  '  vTone = aShape.w;',
  '  vSize = aOrbit.w;',
  '  gl_Position = projectionMatrix * viewMatrix * world;',
  '}'
].join('\n');

/* Ton au-delà de 1 : une pierre-élément, qui garde une faible lueur même côté nuit */
var ROCK_FRAG = [
  'varying vec3 vWorld;',
  'varying vec3 vNormal;',
  'varying vec3 vLocal;',
  'varying float vTone;',
  'varying float vSize;',
  'void main() {',
  '  vec3 n = normalize(vNormal);',
  '  float h = (noise3(vLocal * 3.0) * 0.6 + noise3(vLocal * 8.0) * 0.4) * vSize * 0.14;',
  '  vec3 dpx = dFdx(vWorld), dpy = dFdy(vWorld);',
  '  vec3 r1 = cross(dpy, n), r2 = cross(n, dpx);',
  '  float det = dot(dpx, r1);',
  '  vec3 grad = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2);',
  '  n = normalize(abs(det) * n - grad);',
  '  float ndl = dot(n, uLight);',
  '  float sun = planetShadow(vWorld);',
  '  float lit = max(ndl, 0.0) * sun;',
  '  vec3 toPlanet = normalize(-vWorld);',
  '  float shine = max(dot(n, toPlanet), 0.0) * max(dot(-toPlanet, uLight), 0.0) * 0.06;',
  '  float tone = min(vTone, 1.0);',
  '  float glow = smoothstep(1.02, 1.2, vTone) * (0.05 + 0.05 * max(dot(n, normalize(cameraPosition - vWorld)), 0.0));',
  '  float lum = tone * (1.7 * lit + 0.02 + shine) + glow;',
  '  gl_FragColor = vec4(vec3(lum), 1.0);',
  '}'
].join('\n');

var PLANET_VERT = [
  'varying vec3 vObj;',
  'varying vec3 vWorld;',
  'void main() {',
  '  vObj = position;',
  '  vec4 w = modelMatrix * vec4(position, 1.0);',
  '  vWorld = w.xyz;',
  '  gl_Position = projectionMatrix * viewMatrix * w;',
  '}'
].join('\n');

var PLANET_FRAG = [
  'uniform sampler2D uSurf;',
  'uniform vec3 uBeltN;',
  'uniform float uRelief;',
  'uniform float uBeltShadow;',
  'uniform mat3 uRot;',
  'varying vec3 vObj;',
  'varying vec3 vWorld;',
  'const float PI = 3.14159265;',
  'vec4 surf(vec3 d) {',
  '  vec2 uv = vec2(atan(d.z, d.x) / (2.0 * PI) + 0.5, asin(clamp(d.y, -1.0, 1.0)) / PI + 0.5);',
  '  return texture2D(uSurf, uv);',
  '}',
  'void main() {',
  '  vec3 d = normalize(vObj);',
  '  vec3 a = abs(d.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);',
  '  vec3 t1 = normalize(cross(a, d));',
  '  vec3 t2 = cross(d, t1);',
  '  float e = 0.0024;',
  '  vec4 s0 = surf(d);',
  '  float h1 = surf(normalize(d + t1 * e)).r;',
  '  float h2 = surf(normalize(d + t2 * e)).r;',
  '  vec3 g = ((h1 - s0.r) * t1 + (h2 - s0.r) * t2) / e;',
  '  mat3 M = uRot;',
  '  vec3 n = normalize(M * normalize(d - uRelief * g));',
  '  vec3 ng = normalize(M * d);',
  '  vec3 V = normalize(cameraPosition - vWorld);',
  '  float cosi = max(dot(n, uLight), 0.0);',
  '  float cosg = dot(ng, uLight);',
  '  cosi *= smoothstep(-0.06, 0.16, cosg);',
  '  float coso = max(dot(ng, V), 0.0);',
  '  float ls = 2.0 * cosi / (cosi + coso + 0.05);',
  '  float lit = mix(cosi, 0.5 * ls, 0.3);',
  '  float shade = 1.0;',
  '  float den = dot(uLight, uBeltN);',
  '  if (abs(den) > 1e-3) {',
  '    float t = -dot(vWorld, uBeltN) / den;',
  '    if (t > 0.0) {',
  '      vec3 q = vWorld + uLight * t;',
  '      float rr = length(q);',
  '      float grit = 0.55 + 0.45 * noise3(q * 9.0);',
  '      shade = 1.0 - uBeltShadow * beltDensity(rr) * grit;',
  '    }',
  '  }',
  '  float albedo = s0.g;',
  '  float lum = albedo * (1.45 * lit * shade + 0.012);',
  '  gl_FragColor = vec4(vec3(lum), 1.0);',
  '}'
].join('\n');

/* Cuit une fois : relief (r) et albédo (g) sur une carte équirectangulaire */
var BAKE_FRAG = [
  'uniform vec2 uSize;',
  'uniform float uSeed;',
  'uniform float uCraters;',
  'uniform float uMaria;',
  'const float PI = 3.14159265;',
  'vec4 hash43(vec3 p) {',
  '  vec4 p4 = fract(vec4(p.xyzx) * vec4(0.1031, 0.1030, 0.0973, 0.1099));',
  '  p4 += dot(p4, p4.wzxy + 33.33);',
  '  return fract((p4.xxyz + p4.yzzw) * p4.zywx);',
  '}',
  'float smin(float a, float b, float k) { float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0); return mix(b, a, h) - k * h * (1.0 - h); }',
  'float smax(float a, float b, float k) { return -smin(-a, -b, k); }',
  'float craterLayer(vec3 p, float scale, float dens, float seed) {',
  '  vec3 g = p * scale + seed;',
  '  vec3 i = floor(g), f = g - i;',
  '  float h = 0.0;',
  '  for (int z = -1; z <= 1; z++)',
  '  for (int y = -1; y <= 1; y++)',
  '  for (int x = -1; x <= 1; x++) {',
  '    vec3 o = vec3(float(x), float(y), float(z));',
  '    vec4 rnd = hash43(i + o + seed * 1.37);',
  '    if (rnd.w > dens) continue;',
  '    float rad = 0.16 + 0.3 * fract(rnd.w * 91.7 + rnd.x * 3.1);',
  '    vec3 c = o + 0.15 + rnd.xyz * 0.7;',
  '    float q = length(f - c) / rad;',
  '    if (q > 1.9) continue;',
  '    float cav = q * q - 1.0;',
  '    float rimX = min(q - 1.75, 0.0);',
  '    float age = fract(rnd.x * 17.3 + rnd.y * 5.1);',
  '    float rim = (0.18 + 0.3 * age) * rimX * rimX;',
  '    float s = smax(cav, -0.3 - 0.2 * age, 0.3);',
  '    s = smin(s, rim, 0.32);',
  '    h += s * rad * (0.35 + 0.65 * age);',
  '  }',
  '  return h / scale;',
  '}',
  'float fbm(vec3 p) {',
  '  float s = 0.0, a = 0.5;',
  '  for (int i = 0; i < 5; i++) { s += a * noise3(p); p = p * 2.03 + 11.7; a *= 0.5; }',
  '  return s;',
  '}',
  'void main() {',
  '  vec2 uv = gl_FragCoord.xy / uSize;',
  '  float lon = (uv.x - 0.5) * 2.0 * PI;',
  '  float lat = (uv.y - 0.5) * PI;',
  '  vec3 d = vec3(cos(lat) * cos(lon), sin(lat), cos(lat) * sin(lon));',
  '  vec3 p = d + uSeed * 0.731;',
  '  float mare = smoothstep(0.47, 0.6, fbm(p * 1.4 + 3.0)) * uMaria;',
  '  float ridge = 1.0 - abs(fbm(p * 2.2 + 7.0) * 2.0 - 1.0);',
  '  float terrain = (fbm(p * 4.0) - 0.5) * 0.07 + ridge * ridge * 0.035 + (fbm(p * 16.0) - 0.5) * 0.012;',
  '  float k = uCraters;',
  '  float cr = craterLayer(d, 2.6, 0.22 * k, uSeed) * 1.3',
  '           + craterLayer(d, 6.0, 0.36 * k, uSeed + 7.0)',
  '           + craterLayer(d, 13.0, 0.45 * k, uSeed + 13.0)',
  '           + craterLayer(d, 29.0, 0.5 * k, uSeed + 29.0) * 0.9;',
  '  float h = terrain * (1.0 - 0.7 * mare) + cr * (1.0 - 0.45 * mare) * 0.5;',
  '  float albedo = 0.86 - 0.32 * mare + 0.1 * (fbm(p * 9.0) - 0.5) + 0.6 * clamp(-cr, 0.0, 0.05);',
  '  gl_FragColor = vec4(h, clamp(albedo, 0.2, 1.0), 0.0, 1.0);',
  '}'
].join('\n');

var DUST_VERT = [
  'attribute vec4 aOrbit;',
  'attribute float aTone;',
  'uniform float uTime;',
  'uniform float uOmega;',
  'uniform float uPx;',
  'varying float vLum;',
  'void main() {',
  '  float r = aOrbit.x;',
  '  float ang = aOrbit.y + uTime * uOmega * pow(r, -1.5);',
  '  vec4 world = modelMatrix * vec4(cos(ang) * r, aOrbit.z, -sin(ang) * r, 1.0);',
  '  vec4 mv = viewMatrix * world;',
  '  float px = aOrbit.w * uPx / -mv.z;',
  '  vLum = aTone * planetShadow(world.xyz) * min(px * px, 1.0);',
  '  gl_PointSize = max(px, 1.0);',
  '  gl_Position = projectionMatrix * mv;',
  '}'
].join('\n');

var DUST_FRAG = [
  'varying float vLum;',
  'void main() {',
  '  vec2 c = gl_PointCoord - 0.5;',
  '  float a = smoothstep(0.5, 0.2, length(c));',
  '  gl_FragColor = vec4(vec3(vLum * a), 1.0);',
  '}'
].join('\n');

var HAZE_VERT = [
  'varying vec3 vLocal;',
  'varying vec3 vWorld;',
  'void main() {',
  '  vLocal = position;',
  '  vec4 w = modelMatrix * vec4(position, 1.0);',
  '  vWorld = w.xyz;',
  '  gl_Position = projectionMatrix * viewMatrix * w;',
  '}'
].join('\n');

var HAZE_FRAG = [
  'uniform float uTime;',
  'uniform float uOmega;',
  'uniform float uHaze;',
  'uniform float uLayer;',
  'varying vec3 vLocal;',
  'varying vec3 vWorld;',
  'void main() {',
  '  float r = length(vLocal.xz);',
  '  float ang = atan(-vLocal.z, vLocal.x) - uTime * uOmega * 0.3;',
  '  vec3 q = vec3(cos(ang) * r, sin(ang) * r, uLayer) * 2.2;',
  '  float n = noise3(q) * 0.6 + noise3(q * 2.7 + 5.0) * 0.4;',
  '  float d = beltDensity(r) * smoothstep(0.22, 0.85, n);',
  '  float lum = d * uHaze * 0.13 * (0.12 + 0.88 * planetShadow(vWorld));',
  '  gl_FragColor = vec4(vec3(lum), 1.0);',
  '}'
].join('\n');

/* Une pierre sortie de l'anneau, ou un éclat de texte : même rendu, placée par une matrice d'instance */
var DEBRIS_VERT = [
  'attribute vec4 aShape;',
  'attribute vec2 aPh;',
  'varying vec3 vWorld;',
  'varying vec3 vNormal;',
  'varying vec3 vLocal;',
  'varying float vTone;',
  'varying float vSize;',
  'void main() {',
  '  mat4 M = modelMatrix * instanceMatrix;',
  '  vec4 world = M * vec4(position, 1.0);',
  '  vWorld = world.xyz;',
  '  vNormal = normalize(transpose(inverse(mat3(M))) * normal);',
  '  vLocal = position * aShape.xyz * 2.2 + aPh.x * 13.0;',
  '  vTone = aShape.w;',
  '  vSize = aPh.y;',
  '  gl_Position = projectionMatrix * viewMatrix * world;',
  '}'
].join('\n');

var SHARD_VERT = [
  'attribute float aSize;',
  'attribute float aTone;',
  'uniform float uPx;',
  'varying float vLum;',
  'void main() {',
  '  vec4 mv = viewMatrix * vec4(position, 1.0);',
  '  float px = aSize * uPx / -mv.z;',
  '  vLum = aTone * planetShadow(position) * min(px * px, 1.0) * 1.3;',
  '  gl_PointSize = max(px, 1.0);',
  '  gl_Position = projectionMatrix * mv;',
  '}'
].join('\n');

var STAR_VERT = [
  'attribute vec2 aStar;',
  'uniform float uDpr;',
  'varying float vLum;',
  'void main() {',
  '  vLum = aStar.y;',
  '  gl_PointSize = aStar.x * uDpr;',
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
  '}'
].join('\n');

var STAR_FRAG = [
  'varying float vLum;',
  'void main() {',
  '  float a = smoothstep(0.5, 0.1, length(gl_PointCoord - 0.5));',
  '  gl_FragColor = vec4(vec3(vLum * a), 1.0);',
  '}'
].join('\n');

var POST_VERT = 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }';

var POST_FRAG = [
  'uniform sampler2D uScene;',
  'uniform vec2 uRes;',
  'uniform float uCell;',
  'uniform float uMode;',
  'uniform float uLevels;',
  'uniform float uExposure;',
  'uniform float uGrain;',
  'uniform vec3 uInk;',
  'uniform vec3 uBg;',
  'float hash12(vec2 p) {',
  '  vec3 p3 = fract(vec3(p.xyx) * 0.1031);',
  '  p3 += dot(p3, p3.yzx + 33.33);',
  '  return fract((p3.x + p3.y) * p3.z);',
  '}',
  'float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }',
  'float tone(vec2 uv) {',
  '  float x = texture2D(uScene, uv).r;',
  '  float l = 1.0 - exp(-x * uExposure * 2.6);',
  '  return pow(clamp(l, 0.0, 1.0), 1.2);',
  '}',
  'void main() {',
  '  vec2 fc = gl_FragCoord.xy;',
  '  float v;',
  '  if (uMode < 0.5) {',
  '    vec2 cell = floor(fc / uCell);',
  '    float L = tone((cell + 0.5) * uCell / uRes);',
  '    L += uGrain * 0.012 * step(0.985, hash12(cell + 3.1));',
  '    float thr = mix(ign(cell), hash12(cell), 0.45);',
  '    float n = uLevels - 1.0;',
  '    v = clamp(floor(L * n + thr) / n, 0.0, 1.0);',
  '  } else if (uMode < 1.5) {',
  '    float p = uCell * 2.4;',
  '    mat2 R = mat2(0.7071, 0.7071, -0.7071, 0.7071);',
  '    vec2 g = R * fc / p;',
  '    vec2 id = floor(g) + 0.5;',
  '    vec2 ctr = transpose(R) * (id * p);',
  '    float L = tone(ctr / uRes);',
  '    float rad = sqrt(L) * 0.72;',
  '    float dist = length(g - id);',
  '    float aa = 0.7 / p;',
  '    v = smoothstep(rad + aa, rad - aa, dist);',
  '  } else {',
  '    float L = tone(fc / uRes);',
  '    v = clamp(L + uGrain * 0.03 * (hash12(fc) - 0.5), 0.0, 1.0);',
  '  }',
  '  gl_FragColor = vec4(mix(uBg, uInk, v), 1.0);',
  '}'
].join('\n');

/* Ce qui, sous le pointeur, n'est pas du décor : les contrôles de la vue */
var UI = 'a,button,input,textarea,select,label,summary,[role=button],[contenteditable],.pl-ui';

/* Les pixels encrés du texte d'un élément, en points CSS relatifs à origin : chaque caractère est
   dessiné dans un canevas hors écran à sa place, espacement et retours à la ligne compris. */
function glyphPoints(node, origin, budget) {
  var box = node.getBoundingClientRect();
  var W = Math.ceil(box.width) + 4, H = Math.ceil(box.height) + 4;
  var out = [];
  if (W < 3 || H < 3) return out;
  var c = document.createElement('canvas');
  c.width = W; c.height = H;
  var g = c.getContext('2d', { willReadFrequently: true });
  if (!g) return out;
  g.fillStyle = '#fff';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  var walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
  var range = document.createRange();
  for (var n = walker.nextNode(); n; n = walker.nextNode()) {
    var text = n.textContent || '';
    var host = n.parentElement;
    if (!host) continue;
    var cs = getComputedStyle(host);
    g.font = cs.font || cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
    for (var i = 0; i < text.length; i++) {
      if (!text[i].trim()) continue;
      range.setStart(n, i);
      range.setEnd(n, i + 1);
      var b = range.getBoundingClientRect();
      if (!b.width) continue;
      g.fillText(text[i], b.left - box.left + b.width / 2 + 2, b.top - box.top + b.height / 2 + 2);
    }
  }
  var d = g.getImageData(0, 0, W, H).data;
  var ink = 0;
  for (var k = 3; k < d.length; k += 4) if (d[k] > 110) ink++;
  var stepPx = Math.max(1.5, Math.sqrt(ink / budget));
  for (var y = 0; y < H; y += stepPx) {
    for (var x = 0; x < W; x += stepPx) {
      var jx = x + Math.random() * stepPx * 0.8, jy = y + Math.random() * stepPx * 0.8;
      if (d[(Math.min(H - 1, Math.floor(jy)) * W + Math.min(W - 1, Math.floor(jx))) * 4 + 3] > 110) {
        out.push(box.left - origin.left + jx - 2, box.top - origin.top + jy - 2);
      }
    }
  }
  return out;
}

var FOV = 28;
var BAKE_W = 1536;
var BAKE_H = 768;

/* ==================================================================== scène */

/* elements : [{ id, band: [t0, t1] (0 = bord intérieur de l'anneau, 1 = bord extérieur), bandKey, size, tone }]
   view : { size, cx, cy }, le cadrage du moment, que le pilote fait glisser. */
function buildScene(renderer, elements, view) {
  var disposables = [];
  var keep = function (x) { disposables.push(x); return x; };
  var rand = rng(P.seed);
  var gauss = function () {
    var u = Math.max(rand(), 1e-6);
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rand());
  };

  var shared = {
    uLight: { value: new THREE.Vector3(-0.6, 0.55, 0.6).normalize() },
    uIn: { value: P.beltInner },
    uOut: { value: P.beltOuter },
    uTime: { value: 0 },
    uOmega: { value: ORBIT_K }
  };
  var material = function (vertexShader, fragmentShader, extra, opts) {
    return keep(new THREE.ShaderMaterial(Object.assign({
      uniforms: Object.assign({}, shared, extra),
      vertexShader: COMMON + vertexShader,
      fragmentShader: COMMON + fragmentShader
    }, opts || {})));
  };

  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 400);
  var rendered = false;

  /* ---- surface de la planète, cuite une fois ---- */
  var bakeTarget = keep(new THREE.WebGLRenderTarget(BAKE_W, BAKE_H, {
    type: THREE.HalfFloatType,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    wrapS: THREE.RepeatWrapping,
    wrapT: THREE.ClampToEdgeWrapping,
    generateMipmaps: false,
    depthBuffer: false
  }));
  var quadGeo = keep(new THREE.BufferGeometry());
  quadGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  var orthoCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  (function () {
    var bakeMat = new THREE.ShaderMaterial({
      uniforms: {
        uSize: { value: new THREE.Vector2(BAKE_W, BAKE_H) },
        uSeed: { value: (P.seed % 97) * 1.618 },
        uCraters: { value: P.craters },
        uMaria: { value: P.maria },
        uIn: { value: 0 },
        uOut: { value: 1 },
        uLight: { value: new THREE.Vector3() }
      },
      vertexShader: POST_VERT,
      fragmentShader: COMMON + BAKE_FRAG
    });
    var bakeScene = new THREE.Scene();
    var tri = new THREE.Mesh(quadGeo, bakeMat);
    tri.frustumCulled = false;
    bakeScene.add(tri);
    renderer.setRenderTarget(bakeTarget);
    renderer.render(bakeScene, orthoCam);
    renderer.setRenderTarget(null);
    bakeMat.dispose();
  })();

  var planetMat = material(PLANET_VERT, PLANET_FRAG, {
    uSurf: { value: bakeTarget.texture },
    uBeltN: { value: new THREE.Vector3(0, 1, 0) },
    uRelief: { value: P.relief },
    uBeltShadow: { value: P.beltShadow },
    uRot: { value: new THREE.Matrix3() }
  });
  var planetGeo = keep(new THREE.SphereGeometry(1, 192, 128));
  var axis = new THREE.Group();
  axis.rotation.set(-0.25, 0, 0.38);
  var planet = new THREE.Mesh(planetGeo, planetMat);
  axis.add(planet);
  scene.add(axis);

  var belt = new THREE.Group();
  scene.add(belt);

  /* ---- pierres de décor : elles ne s'attrapent pas, et restent plus petites que les éléments ---- */
  var rocks = [];
  var clumps = [];
  for (var ci = 0; ci < 26; ci++) {
    var cr = 0;
    for (var ck = 0; ck < 40; ck++) {
      cr = P.beltInner + rand() * (P.beltOuter - P.beltInner);
      if (rand() < beltDensity(cr, P.beltInner, P.beltOuter)) break;
    }
    clumps.push({ r: cr, ph: rand() * Math.PI * 2 });
  }
  for (var ri = 0; ri < P.rocks; ri++) {
    var r = 0, ph = rand() * Math.PI * 2;
    if (rand() < 0.3) {
      var cl = clumps[Math.floor(rand() * clumps.length)];
      r = cl.r + gauss() * 0.08;
      ph = cl.ph + gauss() * 0.22;
    } else {
      for (var rk = 0; rk < 40; rk++) {
        r = P.beltInner + rand() * (P.beltOuter - P.beltInner);
        if (rand() < beltDensity(r, P.beltInner, P.beltOuter)) break;
      }
    }
    var tt = (r - P.beltInner) / (P.beltOuter - P.beltInner);
    var s = rockSize(rand(), 0.006, 0.05);
    var y = gauss() * P.thickness * (0.55 + 0.8 * tt) * (s > 0.035 ? 0.5 : 1);
    rocks.push({ r: r, ph: ph, y: y, s: s });
  }
  var SHAPES = 6;
  var classes = [
    { detail: 1, test: function (v) { return v < 0.016; } },
    { detail: 2, test: function (v) { return v >= 0.016 && v < 0.035; } },
    { detail: 3, test: function (v) { return v >= 0.035; } }
  ];
  var rockMat = material(ROCK_VERT, ROCK_FRAG, {});
  var baseGeos = [];

  /* Un lot de pierres instanciées, toutes sur une même forme de base */
  function rockBatch(base, list, spinScale) {
    var g = keep(new THREE.InstancedBufferGeometry());
    g.index = base.index;
    g.setAttribute('position', base.getAttribute('position'));
    g.setAttribute('normal', base.getAttribute('normal'));
    var orbit = new Float32Array(list.length * 4);
    var spin = new Float32Array(list.length * 4);
    var form = new Float32Array(list.length * 4);
    list.forEach(function (k, i) {
      orbit.set([k.r, k.ph, k.y, k.s], i * 4);
      var z = rand() * 2 - 1, a = rand() * Math.PI * 2, q = Math.sqrt(1 - z * z);
      var rate = (0.15 + rand() * 0.9) * spinScale * (k.s > 0.035 ? 0.35 : 1) * (rand() < 0.5 ? -1 : 1);
      spin.set([q * Math.cos(a), q * Math.sin(a), z, rate], i * 4);
      var flat = 0.55 + rand() * 0.45;
      form.set([1 + rand() * 0.6, flat, 0.75 + rand() * 0.35, k.tone != null ? k.tone : 0.5 + rand() * 0.45], i * 4);
    });
    var orbitAttr = new THREE.InstancedBufferAttribute(orbit, 4);
    var formAttr = new THREE.InstancedBufferAttribute(form, 4);
    g.setAttribute('aOrbit', orbitAttr);
    g.setAttribute('aSpin', new THREE.InstancedBufferAttribute(spin, 4));
    g.setAttribute('aShape', formAttr);
    g.instanceCount = list.length;
    var mesh = new THREE.Mesh(g, rockMat);
    mesh.frustumCulled = false;
    belt.add(mesh);
    return { orbitAttr: orbitAttr, formAttr: formAttr, orbit: orbit, spin: spin, form: form };
  }

  classes.forEach(function (cls) {
    var members = rocks.filter(function (k) { return cls.test(k.s); });
    for (var shape = 0; shape < SHAPES; shape++) {
      var list = members.filter(function (_, i) { return i % SHAPES === shape; });
      if (!list.length) continue;
      var base = keep(rockGeometry(cls.detail, P.seed * 10 + shape));
      if (cls.detail === 1) baseGeos.push(base);
      rockBatch(base, list, 1);
    }
  });

  /* ---- pierres-éléments : une par élément, réparties par bande, régulièrement autour de l'anneau ---- */
  var pickables = [];
  var byId = new Map();
  var bandTotal = {}, bandSeen = {};
  elements.forEach(function (e) { bandTotal[e.bandKey] = (bandTotal[e.bandKey] || 0) + 1; });
  var eRocks = elements.map(function (e, j) {
    var n = bandTotal[e.bandKey];
    var k = (bandSeen[e.bandKey] = (bandSeen[e.bandKey] || 0) + 1);
    var t = e.band[0] + rand() * (e.band[1] - e.band[0]);
    var step = (Math.PI * 2) / n;
    return {
      id: e.id,
      r: P.beltInner + t * (P.beltOuter - P.beltInner),
      ph: k * step + (rand() - 0.5) * step * 0.6 + e.bandKey.length * 0.9,
      y: gauss() * P.thickness * 0.3,
      s: e.size,
      tone: e.tone
    };
  });
  for (var es = 0; es < SHAPES; es++) {
    var elist = eRocks.filter(function (_, i) { return i % SHAPES === es; });
    if (!elist.length) continue;
    var ebase = keep(rockGeometry(3, P.seed * 10 + 50 + es));
    var bt = rockBatch(ebase, elist, 0.45);
    elist.forEach(function (k, i) {
      var pk = {
        id: k.id, attr: bt.orbitAttr, shapeAttr: bt.formAttr, i: i,
        r: k.r, ph: k.ph, y: k.y, s: k.s,
        form: Array.from(bt.form.subarray(i * 4, i * 4 + 4)),
        spin: Array.from(bt.spin.subarray(i * 4, i * 4 + 4)),
        base: ebase
      };
      pickables.push(pk);
      byId.set(k.id, pk);
    });
  }

  var pxU = { value: 500 };

  /* ---- poussière ---- */
  var dustCount = Math.round(42000 * P.dust);
  if (dustCount > 0) {
    var dOrbit = new Float32Array(dustCount * 4);
    var dTone = new Float32Array(dustCount);
    for (var di = 0; di < dustCount; di++) {
      var dr = 0;
      for (var dk = 0; dk < 40; dk++) {
        dr = P.beltInner * 0.97 + rand() * (P.beltOuter * 1.06 - P.beltInner * 0.97);
        if (rand() < Math.max(beltDensity(dr, P.beltInner, P.beltOuter), 0.04)) break;
      }
      var dt0 = (dr - P.beltInner) / (P.beltOuter - P.beltInner);
      dOrbit.set([dr, rand() * Math.PI * 2, gauss() * P.thickness * (0.7 + 0.9 * dt0), 0.003 + rand() * rand() * 0.012], di * 4);
      dTone[di] = 0.35 + rand() * 0.65;
    }
    var dg = keep(new THREE.BufferGeometry());
    dg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(dustCount * 3), 3));
    dg.setAttribute('aOrbit', new THREE.BufferAttribute(dOrbit, 4));
    dg.setAttribute('aTone', new THREE.BufferAttribute(dTone, 1));
    var dm = material(DUST_VERT, DUST_FRAG, { uPx: pxU }, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    var dpts = new THREE.Points(dg, dm);
    dpts.frustumCulled = false;
    belt.add(dpts);
  }

  /* ---- voile : trois feuilles fines à travers l'anneau ---- */
  var hazeGeo = keep(new THREE.RingGeometry(P.beltInner * 0.95, P.beltOuter * 1.04, 256, 16));
  hazeGeo.rotateX(-Math.PI / 2);
  var hazeMats = [];
  [-0.55, 0, 0.55].forEach(function (k, i) {
    var m = material(HAZE_VERT, HAZE_FRAG, { uHaze: { value: 1 }, uLayer: { value: i * 3.7 } }, {
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide
    });
    hazeMats.push(m);
    var mesh = new THREE.Mesh(hazeGeo, m);
    mesh.position.y = k * P.thickness;
    belt.add(mesh);
  });

  /* ---- étoiles ---- */
  var starCount = Math.round(700 * P.stars);
  var starMat = null;
  if (starCount > 0) {
    var spos = new Float32Array(starCount * 3);
    var sst = new Float32Array(starCount * 2);
    for (var si = 0; si < starCount; si++) {
      var sz = rand() * 2 - 1, sa = rand() * Math.PI * 2, sq = Math.sqrt(1 - sz * sz);
      spos.set([sq * Math.cos(sa) * 150, sz * 150, sq * Math.sin(sa) * 150], si * 3);
      var sb = Math.pow(rand(), 3);
      sst.set([1 + sb * 1.6, 0.12 + 0.75 * sb], si * 2);
    }
    var sg = keep(new THREE.BufferGeometry());
    sg.setAttribute('position', new THREE.BufferAttribute(spos, 3));
    sg.setAttribute('aStar', new THREE.BufferAttribute(sst, 2));
    starMat = material(STAR_VERT, STAR_FRAG, { uDpr: { value: 1 } }, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    var stp = new THREE.Points(sg, starMat);
    stp.frustumCulled = false;
    scene.add(stp);
  }

  /* ---- impression (passe finale) ---- */
  var sceneTarget = keep(new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }));
  var postMat = keep(new THREE.ShaderMaterial({
    uniforms: {
      uScene: { value: sceneTarget.texture },
      uRes: { value: new THREE.Vector2(1, 1) },
      uCell: { value: 2 },
      uMode: { value: 0 },
      uLevels: { value: 4 },
      uExposure: { value: 1 },
      uGrain: { value: 1 },
      uInk: { value: new THREE.Vector3() },
      uBg: { value: new THREE.Vector3() }
    },
    vertexShader: POST_VERT,
    fragmentShader: POST_FRAG,
    depthTest: false,
    depthWrite: false
  }));
  var postScene = new THREE.Scene();
  var postTri = new THREE.Mesh(quadGeo, postMat);
  postTri.frustumCulled = false;
  postScene.add(postTri);

  var beltN = new THREE.Vector3();

  /* ---- géométrie écran ---- */
  var debrisMat = material(DEBRIS_VERT, ROCK_FRAG, {});
  var tmpM = new THREE.Matrix4();
  var tmpV = new THREE.Vector3();
  var tmpW = new THREE.Vector3();
  var tmpS = new THREE.Vector3();
  var tmpQ = new THREE.Quaternion();
  var fwd = new THREE.Vector3();
  var origin = new THREE.Vector3();
  var tanHalf = Math.tan((FOV * Math.PI) / 360);
  var omega = function (rr) { return ORBIT_K * Math.pow(rr, -1.5); };

  var orbitPoint = function (rr, phase, yy, t, out) {
    var a = phase + t * omega(rr);
    return out.set(Math.cos(a) * rr, yy, -Math.sin(a) * rr).applyMatrix4(belt.matrixWorld);
  };
  /* Point du monde sous un point CSS, sur le plan qui passe par `through` face à la caméra */
  var planeHit = function (x, y, w, h, through, out) {
    camera.getWorldDirection(fwd);
    out.set((x / w) * 2 - 1, 1 - (y / h) * 2, 0.5).unproject(camera).sub(camera.position).normalize();
    var den = out.dot(fwd);
    var t = Math.abs(den) < 1e-6 ? 0 : tmpV.copy(through).sub(camera.position).dot(fwd) / den;
    return out.multiplyScalar(t).add(camera.position);
  };
  /* Point du monde → pixels CSS, et pixels par unité à sa profondeur */
  var toScreen = function (p, w, h) {
    camera.getWorldDirection(fwd);
    var depth = tmpV.copy(p).sub(camera.position).dot(fwd);
    tmpV.copy(p).project(camera);
    return { x: ((tmpV.x + 1) / 2) * w, y: ((1 - tmpV.y) / 2) * h, ppu: h / (2 * Math.max(depth, 1e-3) * tanHalf), front: depth > 0 };
  };
  var hiddenByPlanet = function (p, sz) {
    var d = tmpV.copy(p).sub(camera.position);
    var len = d.length();
    d.divideScalar(len);
    var b = camera.position.dot(d);
    var disc = b * b - (camera.position.lengthSq() - 1);
    if (disc < 0) return false;
    return -b - Math.sqrt(disc) < len - sz;
  };
  /* L'orientation que le vertex shader donne à une pierre à l'instant t, dans le monde */
  var beltPose = function (k, t, out) {
    tmpW.set(k.spin[0], k.spin[1], k.spin[2]).normalize();
    return out.setFromAxisAngle(tmpW, -(k.spin[3] * t + k.ph * 7)).premultiply(belt.quaternion);
  };

  /* ---- la pierre sortie de l'anneau (une à la fois) ---- */
  var free = null;
  var regrow = [];

  var dropMesh = function () {
    scene.remove(free.mesh);
    free.mesh.dispose();
    free.geo.dispose();
  };
  /* La pierre disparaît et repousse à sa place dans l'anneau */
  var retire = function () {
    if (!free) return;
    dropMesh();
    regrow.push({ pick: free.pick, t: 0 });
    free = null;
  };
  /* La pierre a rejoint sa place : elle redevient une pierre de l'anneau, sans repousse */
  var land = function () {
    if (!free) return;
    dropMesh();
    free.pick.attr.setW(free.pick.i, free.pick.s);
    free.pick.attr.needsUpdate = true;
    free = null;
  };

  var lift = function (k, x, y, w, h) {
    var t = shared.uTime.value;
    var pos = orbitPoint(k.r, k.ph, k.y, t, new THREE.Vector3());
    var quat = beltPose(k, t, new THREE.Quaternion());
    var geo = new THREE.BufferGeometry();
    geo.setIndex(k.base.index);
    geo.setAttribute('position', k.base.getAttribute('position'));
    geo.setAttribute('normal', k.base.getAttribute('normal'));
    geo.setAttribute('aShape', new THREE.InstancedBufferAttribute(new Float32Array(k.form), 4));
    geo.setAttribute('aPh', new THREE.InstancedBufferAttribute(new Float32Array([k.ph, k.s]), 2));
    var mesh = new THREE.InstancedMesh(geo, debrisMat, 1);
    mesh.frustumCulled = false;
    var scale = new THREE.Vector3(k.form[0], k.form[1], k.form[2]).multiplyScalar(k.s);
    mesh.setMatrixAt(0, tmpM.compose(pos, quat, scale));
    scene.add(mesh);
    k.attr.setW(k.i, 0);
    k.attr.needsUpdate = true;
    var offset = new THREE.Vector3();
    if (x != null) offset.copy(pos).sub(planeHit(x, y, w, h, pos, new THREE.Vector3()));
    free = {
      pick: k, mesh: mesh, geo: geo, pos: pos,
      vel: new THREE.Vector3(), quat: quat, scale: scale,
      axis: new THREE.Vector3(k.spin[0], k.spin[1], k.spin[2]).normalize().applyQuaternion(belt.quaternion),
      rate: k.spin[3] * 2.5,
      held: true, inspect: false, homing: false, homeT: 0, age: 0, zoom: 1,
      goal: pos.clone(), offset: offset
    };
  };

  /* La pierre-élément la plus proche d'un point CSS, visible et dans l'anneau */
  var find = function (x, y, w, h) {
    if (!rendered) return null;
    var t = shared.uTime.value;
    var best = null, bestScore = Infinity, at = new THREE.Vector3();
    pickables.forEach(function (k) {
      if (k.attr.getW(k.i) < k.s * 0.99) return;
      orbitPoint(k.r, k.ph, k.y, t, at);
      var c = toScreen(at, w, h);
      if (!c.front) return;
      var rpx = k.s * 1.3 * c.ppu;
      var d = Math.hypot(c.x - x, c.y - y);
      if (d > Math.max(rpx * 1.5, 16)) return;
      if (hiddenByPlanet(at, k.s)) return;
      var score = d / Math.max(rpx, 4) - k.s * 4;
      if (score < bestScore) { bestScore = score; best = { pick: k, id: k.id, x: c.x, y: c.y, r: rpx }; }
    });
    return best;
  };

  var freeInfo = function (w, h) {
    if (!free || free.homing || !rendered) return null;
    var c = toScreen(free.pos, w, h);
    if (!c.front) return null;
    return { id: free.pick.id, x: c.x, y: c.y, r: free.pick.s * 1.25 * free.zoom * c.ppu };
  };
  var overFree = function (x, y, w, h) {
    var f = freeInfo(w, h);
    return !!f && Math.hypot(f.x - x, f.y - y) < Math.max(f.r * 1.2, 14);
  };
  var planetInfo = function (w, h) {
    if (!rendered) return null;
    var c = toScreen(origin, w, h);
    return { id: 'planet', x: c.x, y: c.y, r: c.ppu };
  };
  var planetAt = function (x, y, w, h) {
    var c = planetInfo(w, h);
    return !!c && Math.hypot(c.x - x, c.y - y) < c.r * 0.98;
  };
  /* Ce qu'il y a sous le pointeur : la pierre sortie, une pierre de l'anneau, ou la planète */
  var hover = function (x, y, w, h) {
    if (overFree(x, y, w, h)) return freeInfo(w, h);
    var f = find(x, y, w, h);
    if (f) return f;
    if (planetAt(x, y, w, h)) return planetInfo(w, h);
    return null;
  };

  var grab = function (x, y, w, h) {
    if (free && !free.homing && overFree(x, y, w, h)) {
      free.held = true;
      free.offset.copy(free.pos).sub(planeHit(x, y, w, h, free.pos, new THREE.Vector3()));
      free.goal.copy(free.pos);
      free.vel.set(0, 0, 0);
      return free.pick.id;
    }
    var hit = find(x, y, w, h);
    if (!hit) return null;
    if (free) { if (free.homing) land(); else retire(); }
    lift(hit.pick, x, y, w, h);
    return hit.id;
  };

  var drag = function (x, y, w, h, dt) {
    if (!free || !free.held || free.inspect) return;
    var before = free.goal.clone();
    planeHit(x, y, w, h, free.pos, free.goal).add(free.offset);
    if (dt > 1e-4) free.vel.lerp(before.sub(free.goal).multiplyScalar(-1 / dt), 0.45);
  };

  var release = function () {
    if (!free || !free.held || free.inspect) return;
    free.held = false;
    free.age = 0;
    if (free.vel.length() > 30) free.vel.setLength(30);
  };

  /* Sort une pierre par son élément, sans pointeur (clic dans la liste, lien dans une note) */
  var liftById = function (id) {
    var k = byId.get(id);
    if (!k || !rendered) return false;
    if (free && free.pick === k) { free.homing = false; return true; }
    if (free) { if (free.homing) land(); else retire(); }
    for (var i = regrow.length - 1; i >= 0; i--) if (regrow[i].pick === k) regrow.splice(i, 1);
    k.attr.setW(k.i, k.s);
    lift(k, null);
    return true;
  };

  var setInspect = function (on) {
    if (!free) return;
    free.inspect = on;
    free.held = true;
    free.homing = false;
    free.vel.set(0, 0, 0);
  };

  /* Renvoie la pierre à sa place dans l'anneau, en vol */
  var home = function () {
    if (!free || free.homing) return;
    free.inspect = false;
    free.held = false;
    free.homing = true;
    free.homeT = 0;
  };

  /* Tourne la pierre examinée avec le pointeur */
  var turn = function (dx, dy) {
    if (!free) return;
    var e = camera.matrixWorld.elements;
    free.quat.premultiply(tmpQ.setFromAxisAngle(tmpV.set(e[4], e[5], e[6]).normalize(), dx * 0.012));
    free.quat.premultiply(tmpQ.setFromAxisAngle(tmpV.set(e[0], e[1], e[2]).normalize(), dy * 0.012));
  };

  var retone = function (id, tone) {
    var k = byId.get(id);
    if (!k || k.form[3] === tone) return;
    k.form[3] = tone;
    k.shapeAttr.setW(k.i, tone);
    k.shapeAttr.needsUpdate = true;
    if (free && free.pick === k) {
      var a = free.geo.getAttribute('aShape');
      a.setW(0, tone);
      a.needsUpdate = true;
    }
  };

  /* ---- éclats : grains et petites pierres qui rejoignent l'anneau ---- */
  var CAP = 12000;
  var sPos = new Float32Array(CAP * 3);
  var sVel = new Float32Array(CAP * 3);
  var sSize = new Float32Array(CAP);
  var sTone = new Float32Array(CAP);
  var sAge = new Float32Array(CAP);
  var sOrbit = new Float32Array(CAP * 3);
  var sHead = 0, sUsed = 0;
  var shardGeo = keep(new THREE.BufferGeometry());
  var sPosAttr = new THREE.BufferAttribute(sPos, 3).setUsage(THREE.DynamicDrawUsage);
  var sSizeAttr = new THREE.BufferAttribute(sSize, 1).setUsage(THREE.DynamicDrawUsage);
  var sToneAttr = new THREE.BufferAttribute(sTone, 1).setUsage(THREE.DynamicDrawUsage);
  shardGeo.setAttribute('position', sPosAttr);
  shardGeo.setAttribute('aSize', sSizeAttr);
  shardGeo.setAttribute('aTone', sToneAttr);
  shardGeo.setDrawRange(0, 0);
  var shardMat = material(SHARD_VERT, DUST_FRAG, { uPx: pxU }, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  var shardPts = new THREE.Points(shardGeo, shardMat);
  shardPts.frustumCulled = false;
  scene.add(shardPts);

  var CHUNKS = 160;
  var chunkBase = baseGeos[0] || keep(rockGeometry(1, P.seed * 10));
  var chunkGeo = keep(new THREE.BufferGeometry());
  chunkGeo.setIndex(chunkBase.index);
  chunkGeo.setAttribute('position', chunkBase.getAttribute('position'));
  chunkGeo.setAttribute('normal', chunkBase.getAttribute('normal'));
  var cForm = new Float32Array(CHUNKS * 4);
  var cPh = new Float32Array(CHUNKS * 2);
  for (var cc = 0; cc < CHUNKS; cc++) {
    cForm.set([1 + rand() * 0.6, 0.55 + rand() * 0.45, 0.75 + rand() * 0.35, 0.6 + rand() * 0.4], cc * 4);
    cPh.set([rand() * 9, 0.02], cc * 2);
  }
  chunkGeo.setAttribute('aShape', new THREE.InstancedBufferAttribute(cForm, 4));
  var cPhAttr = new THREE.InstancedBufferAttribute(cPh, 2);
  chunkGeo.setAttribute('aPh', cPhAttr);
  var chunks = keep(new THREE.InstancedMesh(chunkGeo, debrisMat, CHUNKS));
  chunks.frustumCulled = false;
  chunks.count = 0;
  scene.add(chunks);
  var cState = [];
  for (var cs = 0; cs < CHUNKS; cs++) cState.push({ slot: -1, q: new THREE.Quaternion(), axis: new THREE.Vector3(0, 1, 0), rate: 0, s: 0.02 });
  var cHead = 0;

  var goal = new THREE.Vector3();
  var inv = new THREE.Matrix4();
  var burstWorld = function (pts, from, push) {
    var t = shared.uTime.value;
    inv.copy(belt.matrixWorld).invert();
    var n = pts.length / 3;
    var chunkEvery = Math.max(18, Math.floor(n / 50));
    for (var j = 0; j < n; j++) {
      var i = sHead;
      sHead = (sHead + 1) % CAP;
      sUsed = Math.min(CAP, sUsed + 1);
      var x = pts[j * 3], y = pts[j * 3 + 1], z = pts[j * 3 + 2];
      sPos[i * 3] = x; sPos[i * 3 + 1] = y; sPos[i * 3 + 2] = z;
      tmpV.set(x - from.x, y - from.y, z - from.z);
      var dist = tmpV.length();
      tmpV.normalize();
      var sp = (0.35 + rand() * 1.1) * Math.exp(-dist * 0.45) + 0.12;
      sVel[i * 3] = tmpV.x * sp + push.x * 0.22 + (rand() - 0.5) * 0.2;
      sVel[i * 3 + 1] = tmpV.y * sp + push.y * 0.22 + (rand() - 0.5) * 0.2;
      sVel[i * 3 + 2] = tmpV.z * sp + push.z * 0.22 + (rand() - 0.5) * 0.2;
      sSize[i] = 0.004 + rand() * rand() * 0.016;
      sTone[i] = 0.55 + rand() * 0.45;
      sAge[i] = 0;
      tmpW.set(x, y, z).applyMatrix4(inv);
      var r0 = P.beltInner;
      for (var k = 0; k < 30; k++) {
        r0 = P.beltInner + rand() * (P.beltOuter - P.beltInner);
        if (rand() < beltDensity(r0, P.beltInner, P.beltOuter)) break;
      }
      sOrbit[i * 3] = r0;
      sOrbit[i * 3 + 1] = Math.atan2(-tmpW.z, tmpW.x) - t * omega(r0) + gauss() * 0.12;
      sOrbit[i * 3 + 2] = gauss() * P.thickness * 0.8;
      if (j % chunkEvery === chunkEvery - 1) {
        cState.forEach(function (other) { if (other.slot === i) other.slot = -1; });
        var c = cState[cHead];
        c.slot = i;
        c.s = 0.008 + rand() * 0.02;
        c.axis.set(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize();
        c.rate = (rand() - 0.5) * 6;
        c.q.setFromAxisAngle(c.axis, rand() * 6);
        cPh[cHead * 2 + 1] = c.s;
        sSize[i] = 0;
        cHead = (cHead + 1) % CHUNKS;
        chunks.count = Math.min(CHUNKS, chunks.count + 1);
      }
    }
    cPhAttr.needsUpdate = true;
    sSizeAttr.needsUpdate = true;
    sToneAttr.needsUpdate = true;
    shardGeo.setDrawRange(0, sUsed);
  };

  var burstScreen = function (pts, hitX, hitY, w, h) {
    var from = planeHit(hitX, hitY, w, h, new THREE.Vector3(), new THREE.Vector3());
    var world = [];
    var o = new THREE.Vector3();
    for (var i = 0; i < pts.length; i += 2) {
      planeHit(pts[i], pts[i + 1], w, h, from, o);
      world.push(o.x, o.y, o.z);
    }
    burstWorld(world, from, free ? free.vel.clone() : new THREE.Vector3());
  };

  var homeGoal = new THREE.Vector3();
  var homeQ = new THREE.Quaternion();

  /* at : [x, y, rayon] de la pierre examinée, en fractions du cadre */
  var step = function (dt, w, h, at) {
    var t = shared.uTime.value;
    if (free) {
      var k = free.pick;
      free.age += dt;
      var zoomGoal = 1;
      if (free.inspect) {
        free.quat.premultiply(tmpQ.setFromAxisAngle(free.axis, 0.3 * dt));
        camera.getWorldDirection(fwd);
        var depth = camera.position.length() * 0.42;
        tmpV.set(at[0] * 2 - 1, 1 - at[1] * 2, 0.5).unproject(camera).sub(camera.position).normalize();
        var den = Math.max(tmpV.dot(fwd), 1e-3);
        goal.copy(tmpV).multiplyScalar(depth / den).add(camera.position);
        free.pos.lerp(goal, 1 - Math.exp(-dt * 4.5));
        var ppu = h / (2 * depth * tanHalf);
        zoomGoal = (at[2] * Math.min(w, h)) / (k.s * 1.25 * ppu);
      } else if (free.homing) {
        free.homeT += dt;
        orbitPoint(k.r, k.ph, k.y, t, homeGoal);
        free.pos.lerp(homeGoal, 1 - Math.exp(-dt * (3 + free.homeT * 4)));
        free.quat.slerp(beltPose(k, t, homeQ), 1 - Math.exp(-dt * 3));
        if ((free.pos.distanceTo(homeGoal) < Math.max(k.s * 0.6, 0.03) && free.zoom < 1.03) || free.homeT > 3) {
          land();
          k = null;
        }
      } else {
        free.quat.premultiply(tmpQ.setFromAxisAngle(free.axis, free.rate * dt));
        if (free.held) {
          free.pos.lerp(free.goal, 1 - Math.exp(-dt * 22));
        } else {
          /* Une légère attraction vers la planète courbe les lancers lents */
          var r2 = Math.max(free.pos.lengthSq(), 0.3);
          free.vel.addScaledVector(free.pos, (-1.2 / (r2 * Math.sqrt(r2))) * dt);
          free.pos.addScaledVector(free.vel, dt);
          var sc = toScreen(free.pos, w, h);
          var out = !sc.front || sc.x < -200 || sc.y < -200 || sc.x > w + 200 || sc.y > h + 200;
          if (free.pos.length() < 1 + k.s * 0.6) {
            /* Dans la planète : elle s'effrite, et les grains rejoignent l'anneau */
            var pts = [];
            for (var i = 0; i < 260; i++) {
              tmpW.set(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize().multiplyScalar(k.s * 1.4 * rand());
              pts.push(free.pos.x + tmpW.x, free.pos.y + tmpW.y, free.pos.z + tmpW.z);
            }
            var bounce = free.vel.clone().reflect(free.pos.clone().normalize()).multiplyScalar(0.3);
            burstWorld(pts, free.pos.clone().multiplyScalar(0.98), bounce);
            retire();
            k = null;
          } else if (out || free.age > 16) {
            retire();
            k = null;
          }
        }
      }
      if (free) {
        free.zoom = approach(free.zoom, zoomGoal, dt, free.inspect ? 3.2 : 5);
        var aPh = free.geo.getAttribute('aPh');
        aPh.setY(0, free.pick.s * free.zoom);
        aPh.needsUpdate = true;
      }
    }
    for (var gi = regrow.length - 1; gi >= 0; gi--) {
      var g = regrow[gi];
      g.t += dt;
      var u = Math.max(0, Math.min(1, (g.t - 0.6) / 1.4));
      g.pick.attr.setW(g.pick.i, g.pick.s * u * u * (3 - 2 * u));
      g.pick.attr.needsUpdate = true;
      if (u >= 1) regrow.splice(gi, 1);
    }
    if (!sUsed) return;
    for (var si2 = 0; si2 < sUsed; si2++) {
      var o = si2 * 3;
      orbitPoint(sOrbit[o], sOrbit[o + 1], sOrbit[o + 2], t, goal);
      var age = (sAge[si2] += dt);
      if (age > 30) {
        sPos[o] = goal.x; sPos[o + 1] = goal.y; sPos[o + 2] = goal.z;
        continue;
      }
      var uu = Math.max(0, Math.min(1, (age - 0.4) / 4));
      var kk = uu * uu * 0.55;
      var damp = 0.5 + 1.0 * uu;
      sVel[o] += ((goal.x - sPos[o]) * kk - sVel[o] * damp) * dt;
      sVel[o + 1] += ((goal.y - sPos[o + 1]) * kk - sVel[o + 1] * damp) * dt;
      sVel[o + 2] += ((goal.z - sPos[o + 2]) * kk - sVel[o + 2] * damp) * dt;
      sPos[o] += sVel[o] * dt;
      sPos[o + 1] += sVel[o + 1] * dt;
      sPos[o + 2] += sVel[o + 2] * dt;
    }
    sPosAttr.needsUpdate = true;
    for (var c2 = 0; c2 < chunks.count; c2++) {
      var st = cState[c2];
      if (st.slot < 0) { chunks.setMatrixAt(c2, tmpM.makeScale(0, 0, 0)); continue; }
      st.q.premultiply(tmpQ.setFromAxisAngle(st.axis, st.rate * dt * Math.max(0.15, 1 - sAge[st.slot] / 10)));
      tmpV.set(sPos[st.slot * 3], sPos[st.slot * 3 + 1], sPos[st.slot * 3 + 2]);
      tmpW.set(cForm[c2 * 4], cForm[c2 * 4 + 1], cForm[c2 * 4 + 2]).multiplyScalar(st.s);
      chunks.setMatrixAt(c2, tmpM.compose(tmpV, st.q, tmpW));
    }
    chunks.instanceMatrix.needsUpdate = true;
  };

  /* La pierre lancée, en cercle CSS, pour casser le texte qu'elle touche */
  var rockCircle = function (w, h) {
    if (!free || free.inspect || free.homing) return null;
    var c = toScreen(free.pos, w, h);
    if (!c.front) return null;
    return { x: c.x, y: c.y, r: free.pick.s * 1.25 * c.ppu };
  };

  var render = function (o) {
    var sceneScale = (Math.min(o.dpr, 1.5) / o.dpr) * o.quality;
    var sw = Math.max(1, Math.round(o.width * sceneScale));
    var sh = Math.max(1, Math.round(o.height * sceneScale));
    if (sceneTarget.width !== sw || sceneTarget.height !== sh) sceneTarget.setSize(sw, sh);

    var la = (P.lightAngle * Math.PI) / 180;
    shared.uLight.value.set(Math.cos(la) * 0.9, Math.sin(la) * 0.9, P.lightFront).normalize();
    shared.uTime.value = o.time;
    shared.uOmega.value = ORBIT_K;

    var tilt = Math.max(2, Math.min(80, P.tilt + o.tiltOffset));
    belt.rotation.set((tilt * Math.PI) / 180, 0, (P.roll * Math.PI) / 180, 'ZXY');
    belt.updateMatrixWorld();
    beltN.set(0, 1, 0).applyQuaternion(belt.quaternion);
    planetMat.uniforms.uBeltN.value.copy(beltN);
    planet.rotation.y = o.time * 0.018 * P.spin;
    planet.updateMatrixWorld(true);
    planetMat.uniforms.uRot.value.setFromMatrix4(planet.matrixWorld);
    hazeMats.forEach(function (m) { m.uniforms.uHaze.value = P.haze; });
    if (starMat) starMat.uniforms.uDpr.value = o.dpr * sceneScale;
    pxU.value = sh / (2 * Math.tan((FOV * Math.PI) / 360));
    if (free) {
      tmpS.copy(free.scale).multiplyScalar(free.zoom);
      free.mesh.setMatrixAt(0, tmpM.compose(free.pos, free.quat, tmpS));
      free.mesh.instanceMatrix.needsUpdate = true;
    }

    /* Caméra : cadre l'anneau, penche avec le pointeur, décale l'objectif pour placer la planète */
    var dist = cameraDistance(o.width, o.height, view.size, P.beltOuter, FOV);
    var yaw = o.par[0] * 0.13, pitch = o.par[1] * 0.08;
    camera.position.set(Math.sin(yaw) * Math.cos(pitch) * dist, Math.sin(pitch) * dist, Math.cos(yaw) * Math.cos(pitch) * dist);
    camera.lookAt(0, 0, 0);
    camera.aspect = o.width / o.height;
    camera.updateProjectionMatrix();
    var fc = frameCenter([view.cx, view.cy], o.width, o.height, view.size);
    camera.projectionMatrix.elements[8] = -(fc[0] - 0.5) * 2;
    camera.projectionMatrix.elements[9] = -(0.5 - fc[1]) * 2;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    camera.updateMatrixWorld();

    renderer.setRenderTarget(sceneTarget);
    renderer.setClearColor(0x000000, 1);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);

    var u = postMat.uniforms;
    u.uRes.value.set(o.width, o.height);
    u.uCell.value = Math.max(1, Math.round(P.stippleSize * o.dpr));
    u.uMode.value = STIPPLES.indexOf(P.stipple);
    u.uLevels.value = P.levels;
    u.uExposure.value = P.exposure;
    u.uGrain.value = P.grain;
    var ink = hexToRgb(P.ink), bg = hexToRgb(P.background);
    u.uInk.value.set(ink[0], ink[1], ink[2]);
    u.uBg.value.set(bg[0], bg[1], bg[2]);
    renderer.render(postScene, orthoCam);
    rendered = true;
  };

  return {
    render: render, step: step, grab: grab, drag: drag, release: release, turn: turn,
    liftById: liftById, setInspect: setInspect, home: home, retone: retone,
    hover: hover, freeInfo: freeInfo, overFree: overFree, planetAt: planetAt,
    rockCircle: rockCircle, burstScreen: burstScreen,
    has: function (id) { return byId.has(id); },
    isFree: function (id) { return !!free && !free.homing && free.pick.id === id; },
    dispose: function () {
      if (free) dropMesh();
      free = null;
      disposables.forEach(function (d) { d.dispose(); });
    }
  };
}

/* ==================================================================== pilote */

/* options : { reduced, onFrame(hover, specimen), onPick(id), onFail(error) }
   onFrame reçoit à chaque image ce qui est sous le pointeur et la pierre examinée ({ id, x, y, r } ou null). */
export function mountPlanet(root, options) {
  var opts = options || {};
  var still = !!opts.reduced;
  var canvas = document.createElement('canvas');
  canvas.className = 'slp-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  root.insertBefore(canvas, root.firstChild);

  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
  } catch (e) {
    canvas.remove();
    if (opts.onFail) opts.onFail(e);
    return { failed: true, setElements: function () {}, inspect: function () {}, destroy: function () {} };
  }
  renderer.setPixelRatio(1);
  renderer.autoClear = true;

  var elements = [];
  var elementsKey = '';
  var view = { size: P.size, cx: P.center[0], cy: P.center[1] };
  var built = buildScene(renderer, elements, view);

  var quality = 1, width = 1, height = 1, dpr = 1, cssW = 1, cssH = 1;
  var resize = function () {
    cssW = Math.max(1, canvas.clientWidth);
    cssH = Math.max(1, canvas.clientHeight);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = Math.max(1, Math.floor(cssW * dpr));
    height = Math.max(1, Math.floor(cssH * dpr));
    renderer.setSize(width, height, false);
  };
  resize();

  var time = 18, clock = 0;
  var par = [0, 0], target = null, lastPointer = -Infinity;
  var fling = 0, tiltOffset = 0;
  var drag = null;
  var inspecting = null;
  var px = 0, py = 0, inside = false;
  var broken = new Map();
  var raf = 0, last = performance.now();
  var slowFrames = 0, sampled = 0;
  var destroyed = false;

  /* Cadrage : la planète glisse à gauche quand le panneau s'ouvre, et la pierre examinée vient devant */
  var layout = function () {
    if (!inspecting) return { size: P.size, cx: P.center[0], cy: P.center[1], at: [0.5, 0.5, 0.1] };
    if (cssW < 720) return { size: 0.6, cx: 0.5, cy: 0.24, at: [0.5, 0.17, 0.085] };
    return { size: 0.66, cx: 0.29, cy: 0.58, at: [0.29, 0.34, 0.1] };
  };
  var snapLayout = function () {
    var L = layout();
    view.size = L.size; view.cx = L.cx; view.cy = L.cy;
  };

  var draw = function () {
    built.render({ time: time, width: width, height: height, dpr: dpr, par: par, quality: quality, tiltOffset: tiltOffset });
  };

  var report = function () {
    var hv = null;
    if (drag && drag.mode === 'rock') hv = built.freeInfo(cssW, cssH);
    else if (inside && !drag) hv = built.hover(px, py, cssW, cssH);
    var spec = inspecting && inspecting !== 'planet' ? built.freeInfo(cssW, cssH) : null;
    if (opts.onFrame) opts.onFrame(hv, spec);
    root.style.cursor = drag && drag.mode !== 'still' ? 'grabbing' : hv ? 'pointer' : still ? '' : 'grab';
  };

  var observer = new ResizeObserver(function () {
    resize();
    if (still) { draw(); report(); }
  });
  observer.observe(canvas);

  var local = function (e) {
    var r = root.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  var onUi = function (e) {
    var t = e.target;
    return !!(t && t.closest && t !== canvas && t.closest(UI));
  };
  var pick = function (id) { if (id && opts.onPick) opts.onPick(id); };

  var onMove = function (e) {
    var p = local(e);
    px = p[0]; py = p[1];
    if (drag && e.pointerId === drag.id) {
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      drag.moved += Math.abs(dx) + Math.abs(dy);
      if (drag.mode === 'rock') {
        var now = performance.now();
        built.drag(px, py, cssW, cssH, (now - drag.t) / 1000);
        drag.t = now;
      } else if (drag.mode === 'turn') {
        built.turn(dx, dy);
      } else if (drag.mode !== 'still') {
        var s = dragStep(dx, dy, fling, tiltOffset);
        fling = s[0]; tiltOffset = s[1];
      }
      drag.x = e.clientX;
      drag.y = e.clientY;
    }
    inside = !onUi(e);
    if (!inside) { if (still) report(); return; }
    target = pointerToParallax(e.clientX, e.clientY, root.getBoundingClientRect());
    lastPointer = clock;
    if (still) report();
  };
  var onLeave = function () {
    inside = false;
    if (!drag) target = null;
    if (still) report();
  };
  var onDown = function (e) {
    if (e.button > 0 || onUi(e)) return;
    e.preventDefault();
    var p = local(e);
    px = p[0]; py = p[1];
    var now = performance.now();
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, t: now, t0: now, moved: 0, mode: 'belt', hit: null };
    if (still) {
      var h0 = built.hover(px, py, cssW, cssH);
      drag.mode = 'still';
      drag.hit = h0 && h0.id;
    } else if (inspecting && built.overFree(px, py, cssW, cssH)) {
      drag.mode = 'turn';
    } else if (inspecting) {
      var h1 = built.hover(px, py, cssW, cssH);
      drag.hit = h1 && h1.id;
    } else {
      var g = built.grab(px, py, cssW, cssH);
      if (g) { drag.mode = 'rock'; drag.hit = g; }
      else if (built.planetAt(px, py, cssW, cssH)) drag.hit = 'planet';
    }
    try { root.setPointerCapture(e.pointerId); } catch (err) { /* pointeur déjà parti */ }
    report();
  };
  var onUp = function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var d = drag;
    drag = null;
    var quick = d.moved < 7 && performance.now() - d.t0 < 500;
    if (d.mode === 'rock') {
      if (quick) pick(d.hit);
      else built.release();
    } else if (d.mode !== 'turn' && quick) {
      pick(d.hit);
    }
    try { if (root.hasPointerCapture(e.pointerId)) root.releasePointerCapture(e.pointerId); } catch (err) { /* déjà relâché */ }
    report();
  };
  root.addEventListener('pointermove', onMove);
  root.addEventListener('pointerleave', onLeave);
  root.addEventListener('pointerdown', onDown);
  root.addEventListener('pointerup', onUp);
  root.addEventListener('pointercancel', onUp);

  /* Perte du contexte WebGL : tout se reconstruit au retour */
  var onLost = function (e) { e.preventDefault(); cancelAnimationFrame(raf); raf = 0; };
  var rebuild = function () {
    if (destroyed) return;
    built.dispose();
    built = buildScene(renderer, elements, view);
    draw();
    if (inspecting && inspecting !== 'planet' && !still) {
      built.liftById(inspecting);
      built.setInspect(true);
    }
    report();
    wake();
  };
  canvas.addEventListener('webglcontextlost', onLost);
  canvas.addEventListener('webglcontextrestored', rebuild);

  /* Le GPU ne travaille que si la vue est à l'écran et la fenêtre visible */
  var onScreen = true;
  var running = function () { return onScreen && !document.hidden && !still && !destroyed; };
  var wake = function () {
    if (running() && !raf) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
  };
  var io = new IntersectionObserver(function (entries) {
    onScreen = entries[0].isIntersecting;
    if (onScreen && still) { resize(); draw(); report(); }
    wake();
  });
  io.observe(root);
  var onVisibility = function () {
    if (document.hidden) { cancelAnimationFrame(raf); raf = 0; }
    else wake();
  };
  document.addEventListener('visibilitychange', onVisibility);

  var frame = function (now) {
    raf = 0;
    if (!running()) return;
    var raw = now - last;
    var dt = Math.min(raw / 1000, 0.05);
    last = now;
    clock += dt;
    time += dt * (P.speed + fling);
    fling = approach(fling, 0, dt, drag ? 0.6 : 0.8);
    if (!drag) tiltOffset = approach(tiltOffset, 0, dt, 0.9);
    var L = layout();
    view.size = approach(view.size, L.size, dt, 2.2);
    view.cx = approach(view.cx, L.cx, dt, 2.2);
    view.cy = approach(view.cy, L.cy, dt, 2.2);
    built.step(dt, cssW, cssH, L.at);

    var hit = built.rockCircle(cssW, cssH);
    if (hit) {
      var r = root.getBoundingClientRect();
      root.querySelectorAll('[data-shatter]').forEach(function (node) {
        if (broken.has(node)) return;
        var b = node.getBoundingClientRect();
        var nx = Math.max(b.left - r.left, Math.min(hit.x, b.right - r.left));
        var ny = Math.max(b.top - r.top, Math.min(hit.y, b.bottom - r.top));
        if (Math.hypot(nx - hit.x, ny - hit.y) > hit.r) return;
        built.burstScreen(glyphPoints(node, r, 4500), hit.x, hit.y, cssW, cssH);
        node.style.visibility = 'hidden';
        broken.set(node, clock);
      });
    }
    broken.forEach(function (at, node) {
      if (clock - at < 9) return;
      broken.delete(node);
      node.style.visibility = '';
      if (node.animate) node.animate([{ opacity: 0, filter: 'blur(6px)' }, { opacity: 1, filter: 'blur(0px)' }], { duration: 1400, easing: 'ease-out' });
    });

    var idle = clock - lastPointer > 4;
    var aim = target && !idle && !inspecting ? target : inspecting ? [0, 0] : idleDrift(clock);
    par = [approach(par[0], aim[0], dt, 1.8), approach(par[1], aim[1], dt, 1.8)];

    /* Résolution adaptative : une série d'images trop longues baisse la définition de la scène */
    if (sampled < 300 && raw < 250) {
      sampled++;
      if (raw > 26) slowFrames++;
      if (sampled % 60 === 0) {
        if (slowFrames > 30 && quality > 0.55) quality *= 0.8;
        slowFrames = 0;
      }
    }

    draw();
    report();
    raf = requestAnimationFrame(frame);
  };

  draw();
  report();
  wake();

  return {
    failed: false,
    /* Nouvelle liste d'éléments : l'anneau se reconstruit si la liste change, sinon seuls les tons changent */
    setElements: function (list) {
      var key = list.map(function (e) { return e.id + '@' + e.bandKey + '@' + e.size; }).join('|');
      elements = list;
      if (key !== elementsKey) {
        elementsKey = key;
        rebuild();
      } else {
        list.forEach(function (e) { built.retone(e.id, e.tone); });
        if (still) { draw(); report(); }
      }
    },
    /* id d'un élément : sa pierre sort et vient devant ; 'planet' : le panneau s'ouvre sans pierre ; null : tout revient */
    inspect: function (id) {
      inspecting = id || null;
      if (still) {
        snapLayout();
        draw();
        report();
        return;
      }
      if (!inspecting || inspecting === 'planet') built.home();
      else if (built.liftById(inspecting)) built.setInspect(true);
      wake();
    },
    destroy: function () {
      destroyed = true;
      cancelAnimationFrame(raf);
      observer.disconnect();
      io.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      root.removeEventListener('pointermove', onMove);
      root.removeEventListener('pointerleave', onLeave);
      root.removeEventListener('pointerdown', onDown);
      root.removeEventListener('pointerup', onUp);
      root.removeEventListener('pointercancel', onUp);
      root.style.cursor = '';
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', rebuild);
      broken.forEach(function (_, node) { node.style.visibility = ''; });
      built.dispose();
      renderer.dispose();
      if (renderer.forceContextLoss) renderer.forceContextLoss();
      canvas.remove();
    }
  };
}

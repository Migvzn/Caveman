/* Sillage (plugin « axon ») : l'accueil d'Obsidian façon page AXON. Les projets du coffre et la semaine du
   planning flottent sur le nuage de particules de axon/index.html. build.py assemble ce fichier avec
   three.js (licence MIT) dans main.js, qui définit THREE avant ce code. */
'use strict';

var obsidian = require('obsidian');

var VIEW_TYPE = 'axon-hub';
var STATUTS = [
  { key: 'actif', label: 'Actifs' },
  { key: 'en pause', label: 'En pause' },
  { key: 'idée', label: 'Idées' },
  { key: 'archivé', label: 'Archivés' }
];
var MATCAP = 'data:image/png;base64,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';

/* ==================================================================== nuage de particules */

function createAxon(host, pointerTarget) {
  var doc = host.ownerDocument;
  var win = doc.defaultView || window;
  var canvas = doc.createElement('canvas');
  canvas.className = 'axon-canvas';
  host.appendChild(canvas);

  var DPR = Math.min(win.devicePixelRatio || 1, 2);
  var W = Math.max(host.clientWidth, 1);
  var H = Math.max(host.clientHeight, 1);

  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
  } catch (e) {
    console.warn('AXON : WebGL indisponible, le nuage reste éteint.', e);
    canvas.remove();
    return { destroy: function () {} };
  }
  renderer.setPixelRatio(DPR);
  renderer.setSize(W, H, false);
  renderer.setClearColor(0x000000, 1);

  var isWebGL2 = renderer.capabilities.isWebGL2;
  var ext = renderer.extensions;
  var floatRenderable = isWebGL2 ? ext.has('EXT_color_buffer_float')
                                 : (ext.has('OES_texture_float') && ext.has('WEBGL_color_buffer_float'));
  var SIM_TYPE = floatRenderable ? THREE.FloatType : THREE.HalfFloatType;
  var FLUID_TYPE = THREE.HalfFloatType;

  var disposables = [];
  function keep(x) { disposables.push(x); return x; }

  /* ------------------------------------------------------------ passes plein écran */
  var fsCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  var fsScene = new THREE.Scene();
  var fsQuad = new THREE.Mesh(keep(new THREE.PlaneGeometry(2, 2)));
  fsQuad.frustumCulled = false;
  fsScene.add(fsQuad);

  function runPass(material, target) {
    fsQuad.material = material;
    renderer.setRenderTarget(target);
    renderer.render(fsScene, fsCamera);
  }

  var BASIC_VERT = [
    'varying vec2 vUv;',
    'void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }'
  ].join('\n');

  var NEIGHBOUR_VERT = [
    'uniform vec2 texelSize;',
    'varying vec2 vUv; varying vec2 vL; varying vec2 vR; varying vec2 vT; varying vec2 vB;',
    'void main() {',
    '  vUv = uv;',
    '  vL = vUv - vec2(texelSize.x, 0.0); vR = vUv + vec2(texelSize.x, 0.0);',
    '  vT = vUv + vec2(0.0, texelSize.y); vB = vUv - vec2(0.0, texelSize.y);',
    '  gl_Position = vec4(position.xy, 0.0, 1.0);',
    '}'
  ].join('\n');

  function passMaterial(fragmentShader, uniforms, vertexShader) {
    return keep(new THREE.ShaderMaterial({
      uniforms: uniforms,
      vertexShader: vertexShader || BASIC_VERT,
      fragmentShader: fragmentShader,
      depthTest: false,
      depthWrite: false
    }));
  }

  function makeTarget(w, h, type, filter) {
    return keep(new THREE.WebGLRenderTarget(w, h, {
      type: type,
      format: THREE.RGBAFormat,
      minFilter: filter,
      magFilter: filter,
      wrapS: THREE.ClampToEdgeWrapping,
      wrapT: THREE.ClampToEdgeWrapping,
      depthBuffer: false,
      stencilBuffer: false
    }));
  }

  function makeDouble(w, h, type, filter) {
    var d = { read: makeTarget(w, h, type, filter), write: makeTarget(w, h, type, filter) };
    d.swap = function () { var t = d.read; d.read = d.write; d.write = t; };
    return d;
  }

  function clearTarget(t) { renderer.setRenderTarget(t); renderer.clear(); }

  /* ------------------------------------------------------------ simulation de fluide */
  var FLUID = {
    SIM: 256,
    DYE: 512,
    VELOCITY_DISSIPATION: 0.98,
    DENSITY_DISSIPATION: 0.97,
    PRESSURE_DISSIPATION: 0.95,
    PRESSURE_ITERATIONS: 5,
    CURL: 30,
    DT: 1 / 60
  };
  var simTexel = new THREE.Vector2(1 / FLUID.SIM, 1 / FLUID.SIM);

  var velocity = makeDouble(FLUID.SIM, FLUID.SIM, FLUID_TYPE, THREE.LinearFilter);
  var dye = makeDouble(FLUID.DYE, FLUID.DYE, FLUID_TYPE, THREE.LinearFilter);
  var pressure = makeDouble(FLUID.SIM, FLUID.SIM, FLUID_TYPE, THREE.NearestFilter);
  var divergenceRT = makeTarget(FLUID.SIM, FLUID.SIM, FLUID_TYPE, THREE.NearestFilter);
  var curlRT = makeTarget(FLUID.SIM, FLUID.SIM, FLUID_TYPE, THREE.NearestFilter);
  var maskRT = makeTarget(W, H, THREE.UnsignedByteType, THREE.LinearFilter);
  [velocity.read, velocity.write, dye.read, dye.write, pressure.read, pressure.write, divergenceRT, curlRT, maskRT].forEach(clearTarget);

  var splatMat = passMaterial([
    'uniform sampler2D uTarget;',
    'uniform float aspectRatio;',
    'uniform vec3 color;',
    'uniform vec2 pointA;',
    'uniform vec2 pointB;',
    'uniform float radius;',
    'uniform float useMax;',
    'varying vec2 vUv;',
    'void main() {',
    '  vec2 p = vUv - pointA;',
    '  vec2 ba = pointB - pointA;',
    '  p.x *= aspectRatio; ba.x *= aspectRatio;',
    '  float h = clamp(dot(p, ba) / max(dot(ba, ba), 1e-8), 0.0, 1.0);',
    '  vec2 d = p - ba * h;',
    '  vec3 splat = exp(-dot(d, d) / max(radius * radius, 1e-6)) * color;',
    '  vec3 base = texture2D(uTarget, vUv).xyz;',
    '  gl_FragColor = vec4(mix(base + splat, max(base, splat), useMax), 1.0);',
    '}'
  ].join('\n'), {
    uTarget: { value: null }, aspectRatio: { value: 1 }, color: { value: new THREE.Vector3() },
    pointA: { value: new THREE.Vector2() }, pointB: { value: new THREE.Vector2() }, radius: { value: 0.01 }, useMax: { value: 0 }
  });

  var curlMat = passMaterial([
    'uniform sampler2D uVelocity;',
    'varying vec2 vUv; varying vec2 vL; varying vec2 vR; varying vec2 vT; varying vec2 vB;',
    'void main() {',
    '  float L = texture2D(uVelocity, vL).y;',
    '  float R = texture2D(uVelocity, vR).y;',
    '  float T = texture2D(uVelocity, vT).x;',
    '  float B = texture2D(uVelocity, vB).x;',
    '  gl_FragColor = vec4(0.5 * (R - L - T + B), 0.0, 0.0, 1.0);',
    '}'
  ].join('\n'), { uVelocity: { value: null }, texelSize: { value: simTexel } }, NEIGHBOUR_VERT);

  var vorticityMat = passMaterial([
    'uniform sampler2D uVelocity;',
    'uniform sampler2D uCurl;',
    'uniform float curl;',
    'uniform float dt;',
    'varying vec2 vUv; varying vec2 vL; varying vec2 vR; varying vec2 vT; varying vec2 vB;',
    'void main() {',
    '  float L = texture2D(uCurl, vL).x;',
    '  float R = texture2D(uCurl, vR).x;',
    '  float T = texture2D(uCurl, vT).x;',
    '  float B = texture2D(uCurl, vB).x;',
    '  float C = texture2D(uCurl, vUv).x;',
    '  vec2 force = 0.5 * vec2(abs(T) - abs(B), abs(R) - abs(L));',
    '  force /= length(force) + 0.0001;',
    '  force *= curl * C;',
    '  force.y *= -1.0;',
    '  vec2 vel = texture2D(uVelocity, vUv).xy;',
    '  gl_FragColor = vec4(vel + force * dt, 0.0, 1.0);',
    '}'
  ].join('\n'), {
    uVelocity: { value: null }, uCurl: { value: null }, curl: { value: FLUID.CURL },
    dt: { value: FLUID.DT }, texelSize: { value: simTexel }
  }, NEIGHBOUR_VERT);

  var divergenceMat = passMaterial([
    'uniform sampler2D uVelocity;',
    'varying vec2 vUv; varying vec2 vL; varying vec2 vR; varying vec2 vT; varying vec2 vB;',
    'void main() {',
    '  float L = texture2D(uVelocity, vL).x;',
    '  float R = texture2D(uVelocity, vR).x;',
    '  float T = texture2D(uVelocity, vT).y;',
    '  float B = texture2D(uVelocity, vB).y;',
    '  vec2 C = texture2D(uVelocity, vUv).xy;',
    '  if (vL.x < 0.0) { L = -C.x; }',
    '  if (vR.x > 1.0) { R = -C.x; }',
    '  if (vT.y > 1.0) { T = -C.y; }',
    '  if (vB.y < 0.0) { B = -C.y; }',
    '  gl_FragColor = vec4(0.5 * (R - L + T - B), 0.0, 0.0, 1.0);',
    '}'
  ].join('\n'), { uVelocity: { value: null }, texelSize: { value: simTexel } }, NEIGHBOUR_VERT);

  var clearMat = passMaterial([
    'uniform sampler2D uTexture;',
    'uniform float value;',
    'varying vec2 vUv;',
    'void main() { gl_FragColor = value * texture2D(uTexture, vUv); }'
  ].join('\n'), { uTexture: { value: null }, value: { value: FLUID.PRESSURE_DISSIPATION } });

  var pressureMat = passMaterial([
    'uniform sampler2D uPressure;',
    'uniform sampler2D uDivergence;',
    'varying vec2 vUv; varying vec2 vL; varying vec2 vR; varying vec2 vT; varying vec2 vB;',
    'void main() {',
    '  float L = texture2D(uPressure, vL).x;',
    '  float R = texture2D(uPressure, vR).x;',
    '  float T = texture2D(uPressure, vT).x;',
    '  float B = texture2D(uPressure, vB).x;',
    '  float divergence = texture2D(uDivergence, vUv).x;',
    '  gl_FragColor = vec4((L + R + B + T - divergence) * 0.25, 0.0, 0.0, 1.0);',
    '}'
  ].join('\n'), { uPressure: { value: null }, uDivergence: { value: null }, texelSize: { value: simTexel } }, NEIGHBOUR_VERT);

  var gradientMat = passMaterial([
    'uniform sampler2D uPressure;',
    'uniform sampler2D uVelocity;',
    'varying vec2 vUv; varying vec2 vL; varying vec2 vR; varying vec2 vT; varying vec2 vB;',
    'void main() {',
    '  float L = texture2D(uPressure, vL).x;',
    '  float R = texture2D(uPressure, vR).x;',
    '  float T = texture2D(uPressure, vT).x;',
    '  float B = texture2D(uPressure, vB).x;',
    '  vec2 vel = texture2D(uVelocity, vUv).xy - vec2(R - L, T - B);',
    '  gl_FragColor = vec4(vel, 0.0, 1.0);',
    '}'
  ].join('\n'), { uPressure: { value: null }, uVelocity: { value: null }, texelSize: { value: simTexel } }, NEIGHBOUR_VERT);

  var advectionMat = passMaterial([
    'uniform sampler2D uVelocity;',
    'uniform sampler2D uSource;',
    'uniform vec2 velTexel;',
    'uniform float dt;',
    'uniform float dissipation;',
    'varying vec2 vUv;',
    'void main() {',
    '  vec2 coord = vUv - dt * texture2D(uVelocity, vUv).xy * velTexel;',
    '  gl_FragColor = dissipation * texture2D(uSource, coord);',
    '  gl_FragColor.a = 1.0;',
    '}'
  ].join('\n'), {
    uVelocity: { value: null }, uSource: { value: null }, velTexel: { value: simTexel },
    dt: { value: FLUID.DT }, dissipation: { value: 1 }
  });

  var displayMat = passMaterial([
    'uniform sampler2D uTexture;',
    'varying vec2 vUv;',
    'void main() {',
    '  vec3 c = texture2D(uTexture, vUv).rgb;',
    '  gl_FragColor = vec4(c, max(c.r, max(c.g, c.b)));',
    '}'
  ].join('\n'), { uTexture: { value: null } });

  function splat(target, a, b, color, radius, useMax) {
    splatMat.uniforms.uTarget.value = target.read.texture;
    splatMat.uniforms.aspectRatio.value = W / H;
    splatMat.uniforms.pointA.value.copy(a);
    splatMat.uniforms.pointB.value.copy(b);
    splatMat.uniforms.color.value.copy(color);
    splatMat.uniforms.radius.value = radius;
    splatMat.uniforms.useMax.value = useMax ? 1 : 0;
    runPass(splatMat, target.write);
    target.swap();
  }

  function fluidStep() {
    curlMat.uniforms.uVelocity.value = velocity.read.texture;
    runPass(curlMat, curlRT);

    vorticityMat.uniforms.uVelocity.value = velocity.read.texture;
    vorticityMat.uniforms.uCurl.value = curlRT.texture;
    runPass(vorticityMat, velocity.write);
    velocity.swap();

    divergenceMat.uniforms.uVelocity.value = velocity.read.texture;
    runPass(divergenceMat, divergenceRT);

    clearMat.uniforms.uTexture.value = pressure.read.texture;
    runPass(clearMat, pressure.write);
    pressure.swap();

    pressureMat.uniforms.uDivergence.value = divergenceRT.texture;
    for (var i = 0; i < FLUID.PRESSURE_ITERATIONS; i++) {
      pressureMat.uniforms.uPressure.value = pressure.read.texture;
      runPass(pressureMat, pressure.write);
      pressure.swap();
    }

    gradientMat.uniforms.uPressure.value = pressure.read.texture;
    gradientMat.uniforms.uVelocity.value = velocity.read.texture;
    runPass(gradientMat, velocity.write);
    velocity.swap();

    advectionMat.uniforms.uVelocity.value = velocity.read.texture;
    advectionMat.uniforms.uSource.value = velocity.read.texture;
    advectionMat.uniforms.dissipation.value = FLUID.VELOCITY_DISSIPATION;
    runPass(advectionMat, velocity.write);
    velocity.swap();

    advectionMat.uniforms.uVelocity.value = velocity.read.texture;
    advectionMat.uniforms.uSource.value = dye.read.texture;
    advectionMat.uniforms.dissipation.value = FLUID.DENSITY_DISSIPATION;
    runPass(advectionMat, dye.write);
    dye.swap();

    displayMat.uniforms.uTexture.value = dye.read.texture;
    runPass(displayMat, maskRT);
  }

  /* ------------------------------------------------------------ curseur */
  var mouse = new THREE.Vector2(W / 2, H / 2);
  var lastFrameMouse = mouse.clone();
  var lastSplatTime = 0;
  var uvA = new THREE.Vector2(), uvB = new THREE.Vector2();
  var velColor = new THREE.Vector3(), white = new THREE.Vector3(1, 1, 1);

  function onPointerMove(e) {
    var r = host.getBoundingClientRect();
    mouse.set(e.clientX - r.left, e.clientY - r.top);
  }
  pointerTarget.addEventListener('pointermove', onPointerMove);

  var SPLAT_FALLOFF = 0.25;
  function clampMap(v, a, b, c, d) { var t = Math.min(Math.max((v - a) / (b - a), 0), 1); return c + (d - c) * t; }

  function fluidInput(now) {
    var dx = mouse.x - lastFrameMouse.x;
    var dy = mouse.y - lastFrameMouse.y;
    var len = Math.sqrt(dx * dx + dy * dy);
    if (len > 0.01) {
      var radius = clampMap(len, 0, 5, 0, 60) * 0.6;
      var mult = clampMap(len, 0, 15, 0, 10);
      var from = (now - lastSplatTime > 50) ? mouse : lastFrameMouse;
      uvA.set(from.x / W, 1 - from.y / H);
      uvB.set(mouse.x / W, 1 - mouse.y / H);
      velColor.set(dx * mult, -dy * mult, 1);
      var r = radius / 200 * SPLAT_FALLOFF;
      splat(velocity, uvA, uvB, velColor, r, false);
      splat(dye, uvA, uvB, white, r, true);
      lastSplatTime = now;
    }
    lastFrameMouse.copy(mouse);
  }

  /* ------------------------------------------------------------ particules : données */
  var SIZE = 512;
  var COUNT = SIZE * SIZE;
  var originData = new Float32Array(COUNT * 4);
  var randomData = new Float32Array(COUNT * 4);
  var uvData = new Float32Array(COUNT * 3);
  for (var i = 0; i < COUNT; i++) {
    originData[i * 4] = Math.random() * 2 - 1;
    originData[i * 4 + 1] = Math.random() * 2 - 1;
    originData[i * 4 + 2] = Math.random() * 2 - 1;
    originData[i * 4 + 3] = 1;
    randomData[i * 4] = Math.random();
    randomData[i * 4 + 1] = Math.random();
    randomData[i * 4 + 2] = Math.random();
    randomData[i * 4 + 3] = Math.random();
    uvData[i * 3] = ((i % SIZE) + 0.5) / SIZE;
    uvData[i * 3 + 1] = (Math.floor(i / SIZE) + 0.5) / SIZE;
    uvData[i * 3 + 2] = 0;
  }
  function dataTexture(data) {
    var t = new THREE.DataTexture(data, SIZE, SIZE, THREE.RGBAFormat, THREE.FloatType);
    t.minFilter = THREE.NearestFilter;
    t.magFilter = THREE.NearestFilter;
    t.needsUpdate = true;
    return keep(t);
  }
  var originTex = dataTexture(originData);
  var randomTex = dataTexture(randomData);
  var positions = makeDouble(SIZE, SIZE, SIM_TYPE, THREE.NearestFilter);
  var firstFrame = true;

  /* ------------------------------------------------------------ particules : simulation */
  var SHAPE_GLSL = [
    'vec3 rotateByQuat(vec3 v, vec4 q) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }',
    '',
    'float sdfShape(vec3 p) {',
    '  float r0 = length(p);',
    '  if (r0 > 0.8) return r0 - 0.7;',
    '  p.z = sqrt(p.z * p.z + 0.0215) - sqrt(0.012);',
    '  p = rotateByQuat(p, vec4(0.5, 0.5, 0.5, 0.5));',
    '  float a = atan(p.y, p.x);',
    '  float R = 0.205 + 0.026 * sin(3.0 * a + 0.6) + 0.012 * sin(5.0 * a - 1.2);',
    '  vec2 q = vec2(length(p.xy) - R, p.z - 0.03 * sin(2.0 * a + 0.4));',
    '  float tw = 0.5 * a + 0.35 * sin(2.0 * a);',
    '  float c = cos(tw), s = sin(tw);',
    '  q = vec2(c * q.x - s * q.y, s * q.x + c * q.y);',
    '  float th = 0.072 + 0.02 * sin(2.0 * a + 1.0) + 0.012 * sin(4.0 * a);',
    '  float d = length(q * vec2(1.0, 1.55)) - th;',
    '  return d * 0.6;',
    '}',
    '',
    'vec3 sdfNormal(vec3 p) {',
    '  const float e = 0.001;',
    '  vec3 n = vec3(',
    '    sdfShape(p + vec3(e, 0.0, 0.0)) - sdfShape(p - vec3(e, 0.0, 0.0)),',
    '    sdfShape(p + vec3(0.0, e, 0.0)) - sdfShape(p - vec3(0.0, e, 0.0)),',
    '    sdfShape(p + vec3(0.0, 0.0, e)) - sdfShape(p - vec3(0.0, 0.0, e)));',
    '  return n / max(length(n), 1e-6);',
    '}',
    '',
    'vec3 curlNoise(vec3 p) {',
    '  p *= 12.0;',
    '  float x = p.x, y = p.y, z = p.z;',
    '  float dF3dy = 1.5 * cos(1.1 * x + 1.5 * y) + 0.95 * cos(1.9 * y - 0.8 * x);',
    '  float dF2dz = 1.7 * cos(1.7 * z + 0.9 * x) - 0.65 * cos(2.3 * x - 1.3 * z);',
    '  float dF1dz = 0.7 * cos(1.3 * y + 0.7 * z) + 1.05 * cos(2.1 * z - 1.1 * y);',
    '  float dF3dx = 1.1 * cos(1.1 * x + 1.5 * y) - 0.4 * cos(1.9 * y - 0.8 * x);',
    '  float dF2dx = 0.9 * cos(1.7 * z + 0.9 * x) + 1.15 * cos(2.3 * x - 1.3 * z);',
    '  float dF1dy = 1.3 * cos(1.3 * y + 0.7 * z) - 0.55 * cos(2.1 * z - 1.1 * y);',
    '  vec3 c = vec3(dF3dy - dF2dz, dF1dz - dF3dx, dF2dx - dF1dy);',
    '  return c / max(length(c), 1e-6);',
    '}'
  ].join('\n');

  var simMat = passMaterial([
    'uniform sampler2D tPos;',
    'uniform sampler2D tOrigin;',
    'uniform sampler2D tFluidVel;',
    'uniform sampler2D tFluidDen;',
    'uniform float time;',
    'uniform float HZ;',
    'uniform float uCurlNoiseScale;',
    'uniform float uCurlTimeScale;',
    'uniform float uCurlNoiseSpeed;',
    'uniform float uMouseStrength;',
    'uniform mat4 uProjection;',
    'uniform mat4 uModel;',
    'uniform mat3 uNormal;',
    'varying vec2 vUv;',
    SHAPE_GLSL,
    'void main() {',
    '  vec3 pos = texture2D(tPos, vUv).xyz;',
    '  vec3 origin = texture2D(tOrigin, vUv).xyz;',
    '  if (length(pos) > 0.7) pos /= 2.0;',
    '  pos += curlNoise(pos * 0.1 * uCurlNoiseScale + time * 0.1 * uCurlTimeScale) * uCurlNoiseSpeed * 0.0002 * HZ;',
    '  vec3 gradient = sdfNormal(pos);',
    '  float sdf = sdfShape(pos);',
    '  pos += cross(normalize(pos + 1e-6), gradient) * 0.0005;',
    '  pos += -gradient * sdf * 0.5;',
    '  pos += (origin - pos) * 0.0002 * HZ;',
    '  vec4 clip = uProjection * uModel * vec4(pos, 1.0);',
    '  vec2 screenUV = clip.xy / clip.w * 0.5 + 0.5;',
    '  vec3 flow = uNormal * vec3(texture2D(tFluidVel, screenUV).xy, 0.0);',
    '  float density = min(texture2D(tFluidDen, screenUV).r, 1.0);',
    '  pos += flow * 0.0001 * HZ * uMouseStrength * density;',
    '  gl_FragColor = vec4(pos, 1.0);',
    '}'
  ].join('\n'), {
    tPos: { value: null },
    tOrigin: { value: originTex },
    tFluidVel: { value: null },
    tFluidDen: { value: null },
    time: { value: 0 },
    HZ: { value: 1 },
    uCurlNoiseScale: { value: 1 },
    uCurlTimeScale: { value: 0.5 },
    uCurlNoiseSpeed: { value: 1 },
    uMouseStrength: { value: 0.4 },
    uProjection: { value: new THREE.Matrix4() },
    uModel: { value: new THREE.Matrix4() },
    uNormal: { value: new THREE.Matrix3() }
  });

  /* ------------------------------------------------------------ particules : rendu */
  var matcapTex = keep(new THREE.TextureLoader().load(MATCAP));

  var geometry = keep(new THREE.BufferGeometry());
  geometry.setAttribute('position', new THREE.BufferAttribute(uvData, 3));
  geometry.setAttribute('random', new THREE.BufferAttribute(randomData, 4));

  var pointsMat = keep(new THREE.ShaderMaterial({
    uniforms: {
      tPos: { value: originTex },
      tMatcap: { value: matcapTex },
      time: { value: 0 },
      uDPR: { value: DPR },
      uFit: { value: 1 }
    },
    vertexShader: [
      'uniform sampler2D tPos;',
      'uniform float uDPR;',
      'uniform float uFit;',
      'attribute vec4 random;',
      'varying vec4 vRandom;',
      'varying float vScale;',
      'void main() {',
      '  vec3 pos = texture2D(tPos, position.xy).xyz;',
      '  pos *= mix(1.0, 1.5, pow(random.y, 150.0));',
      '  vec4 mv = modelViewMatrix * vec4(pos, 1.0);',
      // uFit : recul de la caméra dans un panneau étroit. La taille est calculée à la distance du
      // cadrage d'origine puis réduite d'autant, pour que l'anneau rapetisse sans s'empâter.
      '  float dist = length(mv.xyz) / uFit;',
      '  vScale = smoothstep(3.0, 15.0, dist) * mix(0.5, 1.0, random.z);',
      '  gl_PointSize = 0.04 * uDPR * 2.0 * vScale * (1000.0 / dist) / uFit;',
      '  gl_Position = projectionMatrix * mv;',
      '  vRandom = random;',
      '}'
    ].join('\n'),
    fragmentShader: [
      'uniform sampler2D tMatcap;',
      'uniform float time;',
      'varying vec4 vRandom;',
      'varying float vScale;',
      'float softLight(float a, float b) { return b < 0.5 ? 2.0 * a * b + a * a * (1.0 - 2.0 * b) : sqrt(a) * (2.0 * b - 1.0) + 2.0 * a * (1.0 - b); }',
      'float overlay(float a, float b) { return a < 0.5 ? 2.0 * a * b : 1.0 - 2.0 * (1.0 - a) * (1.0 - b); }',
      'vec3 softLight(vec3 a, vec3 b) { return vec3(softLight(a.r, b.r), softLight(a.g, b.g), softLight(a.b, b.b)); }',
      'vec3 overlay(vec3 a, vec3 b) { return vec3(overlay(a.r, b.r), overlay(a.g, b.g), overlay(a.b, b.b)); }',
      'void main() {',
      '  vec2 c = gl_PointCoord * 2.0 - 1.0;',
      '  if (dot(c, c) > 1.0) discard;',
      '  if (vScale < 0.1) discard;',
      '  vec3 col = mix(vec3(mix(0.0, 0.2, vRandom.x)), vec3(0.6, 0.45, 1.0), pow(vRandom.z, 100.0));',
      '  col *= 0.5 + (0.4 + sin(time * 4.0 + vRandom.y * 20.0)) * pow(vRandom.z, 10.0) * 2.5;',
      '  col = max(col, 0.0);',
      '  float ang = sin(time + vRandom.z * 20.0) * 0.5 + 1.0;',
      '  float ca = cos(ang), sa = sin(ang);',
      '  vec2 m = gl_PointCoord - 0.5;',
      '  m = vec2(ca * m.x - sa * m.y, sa * m.x + ca * m.y) + 0.5;',
      '  vec3 mc = texture2D(tMatcap, m).rgb;',
      '  col = mix(col, softLight(col, mc), 0.8);',
      '  col = mix(col, overlay(col, mc), 0.2);',
      '  gl_FragColor = vec4(col, 1.0);',
      '}'
    ].join('\n'),
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthTest: true,
    depthWrite: false
  }));

  var points = new THREE.Points(geometry, pointsMat);
  points.frustumCulled = false;

  /* ------------------------------------------------------------ scène, caméra */
  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(30, W / H, 0.1, 1000);
  var camBase = new THREE.Vector3();
  // Panneau large : le cadrage de la page AXON. Panneau étroit ou en hauteur : la caméra recule
  // pour que l'anneau tienne en largeur.
  function frameCamera() {
    var fit = Math.max(1, 1.5 / (W / H));
    camBase.set(-1.17 * fit, 0, 6 * fit);
    pointsMat.uniforms.uFit.value = fit;
  }
  frameCamera();
  var camTarget = new THREE.Vector3();
  camera.position.copy(camBase);
  camera.lookAt(0, 0, 0);

  var group = new THREE.Group();
  var deg = THREE.MathUtils.degToRad;
  group.position.set(0.343, 0.16, -1);
  group.rotation.set(deg(-28.4), deg(390), deg(4.92));
  group.scale.set(5, 5, 6);
  group.add(points);
  scene.add(group);

  /* ------------------------------------------------------------ taille du panneau */
  function resize() {
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
    maskRT.setSize(W, H);
    frameCamera();
  }
  var ro = new win.ResizeObserver(function () {
    var w = host.clientWidth, h = host.clientHeight;
    if (w > 0 && h > 0 && (w !== W || h !== H)) { W = w; H = h; resize(); }
  });
  ro.observe(host);

  /* ------------------------------------------------------------ pause hors de vue */
  // Le nuage s'arrête quand l'onglet est caché ou la fenêtre masquée (le navigateur suspend alors
  // requestAnimationFrame) ; il continue quand Obsidian est visible sans avoir le focus.
  var inView = true;
  var io = new win.IntersectionObserver(function (entries) {
    inView = entries[entries.length - 1].isIntersecting;
  });
  io.observe(host);

  /* ------------------------------------------------------------ boucle */
  var alive = true;
  var raf = 0;
  var lastTime = performance.now();
  var t = 0;

  function frame(now) {
    if (!alive) return;
    raf = win.requestAnimationFrame(frame);
    var dt = Math.min(Math.max((now - lastTime) / 1000, 0), 1 / 20);
    lastTime = now;
    if (!inView || doc.hidden || host.clientWidth === 0) return;
    t += dt;

    camTarget.set(
      camBase.x + (mouse.x / W * 2 - 1) * -1,
      camBase.y + (mouse.y / H * 2 - 1) * 2,
      camBase.z
    );
    camera.position.lerp(camTarget, 0.05);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    group.updateMatrixWorld();

    fluidInput(now);
    fluidStep();

    var u = simMat.uniforms;
    u.tPos.value = firstFrame ? originTex : positions.read.texture;
    u.tFluidVel.value = velocity.read.texture;
    u.tFluidDen.value = maskRT.texture;
    u.time.value = t;
    u.HZ.value = dt * 60;
    u.uProjection.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    u.uModel.value.copy(group.matrixWorld);
    u.uNormal.value.setFromMatrix4(camera.matrixWorld);
    runPass(simMat, positions.write);
    positions.swap();
    firstFrame = false;

    pointsMat.uniforms.tPos.value = positions.read.texture;
    pointsMat.uniforms.time.value = t;
    renderer.setRenderTarget(null);
    renderer.render(scene, camera);
  }
  raf = win.requestAnimationFrame(frame);

  return {
    destroy: function () {
      alive = false;
      win.cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      pointerTarget.removeEventListener('pointermove', onPointerMove);
      disposables.forEach(function (d) { d.dispose(); });
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    }
  };
}

/* ==================================================================== données du coffre */

var PLANNING = '05 Pilotage/Planning.md';
var CAHIER = '05 Pilotage/Cahier des charges.md';
var EMILE = '05 Pilotage/Cahier des charges — Emile.md';
var MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];

function norm(s) { return String(s == null ? '' : s).trim().toLowerCase(); }
function slug(s) { return norm(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-'); }
function pad2(n) { return n < 10 ? '0' + n : String(n); }
function asList(v) {
  if (v == null) return [];
  if (Array.isArray(v)) return v.map(String);
  return String(v).split(/[,\s]+/).filter(Boolean);
}
function statutRank(s) {
  for (var i = 0; i < STATUTS.length; i++) if (STATUTS[i].key === s) return i;
  return STATUTS.length;
}
function isTemplate(file) { return file.path.indexOf('90 Modèles/') === 0; }

function collect(app) {
  var files = app.vault.getMarkdownFiles();
  var projects = [];
  files.forEach(function (f) {
    if (isTemplate(f)) return;
    var cache = app.metadataCache.getFileCache(f);
    var fm = cache && cache.frontmatter;
    if (!fm || norm(fm.type) !== 'projet') return;
    projects.push({
      file: f,
      name: f.basename,
      statut: norm(fm.statut) || 'idée',
      domaine: fm.domaine ? String(fm.domaine) : '',
      next: fm.prochaine_etape ? String(fm.prochaine_etape) : '',
      last: fm.derniere_activite ? String(fm.derniere_activite).slice(0, 10) : '',
      tags: asList(fm.tags).map(function (t) { return norm(t).replace(/^#/, ''); })
                           .filter(function (t) { return t && t !== 'projet'; }),
      cover: fm.couverture || fm.cover || fm.image || fm.banner || null
    });
  });
  projects.sort(function (a, b) {
    return statutRank(a.statut) - statutRank(b.statut)
      || (a.last < b.last ? 1 : a.last > b.last ? -1 : 0)
      || a.name.localeCompare(b.name, 'fr');
  });
  var recent = files.filter(function (f) { return !isTemplate(f); })
                    .sort(function (a, b) { return b.stat.mtime - a.stat.mtime; })
                    .slice(0, 3);
  return { notes: files.length, projects: projects, recent: recent };
}

/* Planning : une section par semaine, « ## AAAA-MM-JJ → AAAA-MM-JJ », puis des tâches
   « - [ ] Ce qu'il faut faire — [[Projet]] ». */
function isoDate(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
function addDays(iso, n) { var d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return isoDate(d); }
function frDate(iso) { var d = new Date(iso + 'T12:00:00'); return d.getDate() + ' ' + MOIS[d.getMonth()]; }

function parsePlanning(text) {
  var weeks = [];
  var cur = null;
  var link = /\[\[([^\]|#]+)(?:#[^\]|]*)?(?:\|([^\]]+))?\]\]/g;
  text.split('\n').forEach(function (line, i) {
    var h = /^##\s+(.*)$/.exec(line);
    if (h) {
      var dates = h[1].match(/\d{4}-\d{2}-\d{2}/g) || [];
      var after = h[1].split('·').slice(1).join('·').trim();
      cur = { title: h[1].trim(), name: after, line: i, start: dates[0] || null, end: dates[1] || (dates[0] ? addDays(dates[0], 6) : null), tasks: [] };
      weeks.push(cur);
      return;
    }
    var t = /^\s*[-*]\s+\[([ xX])\]\s+(.*)$/.exec(line);
    if (!t || !cur) return;
    var projects = [], names = [];
    var m;
    link.lastIndex = 0;
    while ((m = link.exec(t[2]))) {
      projects.push(m[1].trim().split('/').pop());
      names.push((m[2] || m[1]).trim().split('/').pop());
    }
    var label = t[2].replace(/\s*[—–-]\s*(\[\[[^\]]+\]\][\s,·]*)+$/, '')
                    .replace(link, function (all, target, alias) { return alias || target.split('/').pop(); })
                    .replace(/`/g, '').trim();
    cur.tasks.push({ line: i, raw: line, done: t[1] !== ' ', label: label, projects: projects, names: names });
  });
  return weeks;
}

/* Semaine de référence : celle qui contient aujourd'hui, sinon la prochaine, sinon la dernière */
function weekIndex(weeks, t) {
  var i;
  for (i = 0; i < weeks.length; i++) if (weeks[i].start <= t && t <= weeks[i].end) return i;
  for (i = 0; i < weeks.length; i++) if (weeks[i].start > t) return i;
  return weeks.length - 1;
}

/* Ajoute une ligne à la fin d'une semaine du planning, repérée par sa date de début ; null si elle n'existe plus */
function insertInWeek(text, start, line) {
  var w = parsePlanning(text).filter(function (x) { return x.start === start; })[0];
  if (!w) return null;
  var lines = text.split('\n');
  var at = w.tasks.length ? w.tasks[w.tasks.length - 1].line + 1 : w.line + 1;
  lines.splice(at, 0, line);
  return lines.join('\n');
}

/* Retire la ligne d'une tâche, à sa place attendue ou, si le fichier a bougé, là où elle se trouve */
function removeTask(text, task) {
  var lines = text.split('\n');
  var i = lines[task.line] === task.raw ? task.line : lines.indexOf(task.raw);
  if (i < 0) return null;
  lines.splice(i, 1);
  return lines.join('\n');
}

var JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
function range(w) {
  var a = new Date(w.start + 'T12:00:00'), b = new Date(w.end + 'T12:00:00');
  return a.getMonth() === b.getMonth()
    ? a.getDate() + ' → ' + b.getDate() + ' ' + MOIS[b.getMonth()]
    : a.getDate() + ' ' + MOIS[a.getMonth()] + ' → ' + b.getDate() + ' ' + MOIS[b.getMonth()];
}

function ago(ms) {
  var s = Math.max(0, (Date.now() - ms) / 1000);
  if (s < 60) return "à l'instant";
  if (s < 3600) return 'il y a ' + Math.round(s / 60) + ' min';
  if (s < 86400) return 'il y a ' + Math.round(s / 3600) + ' h';
  if (s < 86400 * 30) return 'il y a ' + Math.round(s / 86400) + ' j';
  return new Date(ms).toISOString().slice(0, 10);
}

/* ==================================================================== interface */

function el(tag, cls, text) {
  var e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

function action(node, fn) {
  node.setAttribute('role', 'button');
  node.tabIndex = 0;
  node.addEventListener('click', fn);
  node.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(e); }
  });
  return node;
}

/* Le signe de Sillage : un cercle et une comète qui laisse sa traînée */
function mark() {
  var NS = 'http://www.w3.org/2000/svg';
  var svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 40 40');
  svg.setAttribute('aria-hidden', 'true');
  function add(tag, attrs) {
    var n = document.createElementNS(NS, tag);
    Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    svg.appendChild(n);
  }
  add('circle', { cx: '20', cy: '20', r: '18.5', fill: 'none', stroke: '#fff', 'stroke-width': '1.2' });
  add('path', { d: 'M8.5 29.5 C 13 21, 20.5 15, 30 12.2', fill: 'none', stroke: '#fff', 'stroke-width': '1.4', 'stroke-linecap': 'round' });
  add('path', { d: 'M11 32.5 C 16.5 25.5, 23 21, 30.5 18.5', fill: 'none', stroke: '#fff', 'stroke-opacity': '0.45', 'stroke-width': '1', 'stroke-linecap': 'round' });
  add('circle', { cx: '30.4', cy: '12.1', r: '2.6', fill: '#fff' });
  return svg;
}

/* Les méthodes et champs propres à la vue commencent par « ax » : Obsidian appelle lui-même des méthodes
   de View (open, close, ...), et une méthode du même nom ici les remplacerait. */
var EMILE_KEY = '__emile';

function meter(done, total, label) {
  var m = el('div', 'axon-meter');
  var fill = el('span');
  fill.style.width = (total ? Math.round(done / total * 100) : 0) + '%';
  m.appendChild(fill);
  m.setAttribute('role', 'progressbar');
  m.setAttribute('aria-valuemin', '0');
  m.setAttribute('aria-valuemax', String(total));
  m.setAttribute('aria-valuenow', String(done));
  m.setAttribute('aria-label', label);
  m.title = label;
  return m;
}

/* Repère d'état : une pastille et un texte, jamais la couleur seule */
function alertMark(text) {
  var a = el('span', 'axon-alert');
  a.appendChild(el('span', 'axon-alert-icon', '!'));
  a.appendChild(el('span', null, text));
  return a;
}

function plural(n, one, many) { return n + ' ' + (n > 1 ? many : one); }

class AxonView extends obsidian.ItemView {
  constructor(leaf) {
    super(leaf);
    this.axEngine = null;
    this.axData = null;
    this.axPlanning = [];
    this.axWeekSel = null;
    this.axDraft = { text: '', project: '' };
    this.axFocusAdd = false;
    this.axRefresh = obsidian.debounce(this.axRender.bind(this), 400, true);
  }

  getViewType() { return VIEW_TYPE; }
  getDisplayText() { return 'Sillage'; }
  getIcon() { return 'sparkles'; }

  async onOpen() {
    var root = this.contentEl;
    while (root.firstChild) root.removeChild(root.firstChild);
    root.classList.add('axon-root');

    this.axHub = el('div', 'axon-hub');
    this.axStage = el('div', 'axon-stage');
    this.axDash = el('div', 'axon-dash');
    this.axHub.appendChild(this.axStage);
    this.axHub.appendChild(this.axDash);
    root.appendChild(this.axHub);

    this.axRender();
    this.axEngine = createAxon(this.axStage, this.axHub);

    this.registerEvent(this.app.metadataCache.on('changed', this.axRefresh));
    this.registerEvent(this.app.metadataCache.on('resolved', this.axRefresh));
    this.registerEvent(this.app.vault.on('rename', this.axRefresh));
    this.registerEvent(this.app.vault.on('delete', this.axRefresh));
  }

  async onClose() {
    if (this.axRefresh.cancel) this.axRefresh.cancel();
    if (this.axEngine) { this.axEngine.destroy(); this.axEngine = null; }
    this.axHub = null;
  }

  axOpen(path) { this.app.workspace.openLinkText(path, '', 'tab'); }
  axRun(id) { this.app.commands.executeCommandById(id); }
  axExists(path) { return !!this.app.vault.getAbstractFileByPath(path); }
  axOpenWeek(w) {
    this.app.workspace.openLinkText(w ? PLANNING.replace(/\.md$/, '') + '#' + w.title : PLANNING, '', 'tab');
  }

  /* Relit le coffre et le planning, puis redessine */
  axRender() {
    if (!this.axHub) return;
    var self = this;
    this.axData = collect(this.app);
    var pf = this.app.vault.getAbstractFileByPath(PLANNING);
    if (pf && pf.stat) {
      this.app.vault.cachedRead(pf).then(function (text) {
        self.axPlanning = parsePlanning(text);
        if (self.axHub) self.axPaint();
      }, function () { self.axPlanning = []; });
    } else {
      this.axPlanning = [];
    }
    this.axPaint();
  }

  /* Toute modification du planning passe par ici : fn reçoit le texte et rend le nouveau texte,
     ou null si la ligne visée n'existe plus (le fichier reste alors tel quel). */
  axEdit(fn) {
    var pf = this.app.vault.getAbstractFileByPath(PLANNING);
    if (!pf) { new obsidian.Notice('Pas de planning : ' + PLANNING); return Promise.resolve(false); }
    var failed = false;
    return this.app.vault.process(pf, function (data) {
      var out = fn(data);
      if (out == null) { failed = true; return data; }
      return out;
    }).then(function () { return !failed; });
  }

  axToggle(task) {
    var self = this;
    this.axEdit(function (data) {
      var lines = data.split('\n');
      var i = lines[task.line] === task.raw ? task.line : lines.indexOf(task.raw);
      if (i < 0) return null;
      lines[i] = lines[i].replace(/\[([ xX])\]/, function (m, c) { return c === ' ' ? '[x]' : '[ ]'; });
      return lines.join('\n');
    }).then(function () { self.axRender(); });
  }

  axMove(task, start) {
    var self = this;
    this.axEdit(function (data) {
      var rest = removeTask(data, task);
      return rest == null ? null : insertInWeek(rest, start, task.raw);
    }).then(function (ok) {
      if (!ok) new obsidian.Notice('Tâche introuvable dans le planning : il a changé entre-temps.');
      self.axRender();
    });
  }

  axAdd(start) {
    var text = this.axDraft.text.replace(/\s+/g, ' ').replace(/^[-*+]\s*(\[[ xX]\]\s*)?/, '').trim();
    if (!text) { if (this.axInput) this.axInput.focus(); return; }
    var proj = this.axDraft.project;
    var link = proj === EMILE_KEY ? ' — [[Cahier des charges — Emile|Emile]]' : proj ? ' — [[' + proj + ']]' : '';
    var line = '- [ ] ' + text + link;
    var self = this;
    this.axEdit(function (data) { return insertInWeek(data, start, line); }).then(function (ok) {
      if (ok) self.axDraft.text = '';
      else new obsidian.Notice('Cette semaine n\'est plus dans le planning.');
      self.axFocusAdd = true;
      self.axRender();
    });
  }

  axPaint() {
    var self = this;
    var d = this.axData;
    var weeks = (this.axPlanning || []).filter(function (w) { return w.start; });
    var today = isoDate(new Date());
    var cur = weekIndex(weeks, today);
    var sel = cur;
    for (var k = 0; k < weeks.length; k++) if (weeks[k].start === this.axWeekSel) sel = k;
    var curWeek = cur >= 0 ? weeks[cur] : null;
    var week = sel >= 0 ? weeks[sel] : null;
    var hasPlanning = this.axExists(PLANNING);
    var isNow = function (w) { return w.start <= today && today <= w.end; };

    /* chiffres : retards, reste à faire, avancement et prochaine tâche de chaque projet */
    var late = [], ahead = 0, lastEnd = null, prog = {};
    weeks.forEach(function (w) {
      if (!lastEnd || w.end > lastEnd) lastEnd = w.end;
      w.tasks.forEach(function (t) {
        t.week = w;
        if (!t.done && w.end < today) late.push(t);
        else if (!t.done) ahead++;
        t.projects.forEach(function (name) {
          var p = prog[name] || (prog[name] = { done: 0, total: 0, next: null });
          p.total++;
          if (t.done) p.done++;
          else if (!p.next && w.end >= today) p.next = t;
        });
      });
    });
    late.forEach(function (t) { t.projects.forEach(function (name) { if (!prog[name].next) prog[name].next = t; }); });

    var dash = this.axDash;
    var scroll = dash.scrollTop;
    var hadFocus = !!this.axInput && document.activeElement === this.axInput;
    dash.textContent = '';
    this.axInput = null;

    /* ---------------------------------------------------------- en-tête */
    var head = el('header', 'axon-head');
    var brand = el('div', 'axon-brand');
    var names = el('div');
    names.appendChild(el('div', 'axon-brand-name', 'Sillage'));
    names.appendChild(el('div', 'axon-brand-sub', 'carnet de projets'));
    brand.appendChild(mark());
    brand.appendChild(names);
    head.appendChild(brand);
    var now = new Date();
    var date = el('div', 'axon-date');
    date.appendChild(el('div', 'axon-date-day', cap(JOURS[now.getDay()]) + ' ' + now.getDate() + ' ' + MOIS[now.getMonth()]));
    if (curWeek) date.appendChild(el('div', 'axon-date-week', (curWeek.name ? curWeek.name + ' · ' : '') + range(curWeek)));
    head.appendChild(date);
    dash.appendChild(head);

    /* ---------------------------------------------------------- chiffres clés */
    var kpis = el('div', 'axon-kpis');
    function kpi(label, value, sub, cls) {
      var t = el('div', 'axon-kpi' + (cls ? ' ' + cls : ''));
      t.appendChild(el('div', 'axon-kpi-label', label));
      t.appendChild(el('div', 'axon-kpi-value', value));
      var s = el('div', 'axon-kpi-sub');
      if (typeof sub === 'string') s.textContent = sub; else s.appendChild(sub);
      t.appendChild(s);
      kpis.appendChild(t);
      return t;
    }
    if (curWeek) {
      var cOpen = curWeek.tasks.filter(function (t) { return !t.done; }).length;
      var cDone = curWeek.tasks.length - cOpen;
      var when = isNow(curWeek) ? 'cette semaine' : 'semaine du ' + frDate(curWeek.start);
      kpi('À faire', pad2(cOpen), when);
      var tDone = kpi('Faites', pad2(cDone), 'sur ' + curWeek.tasks.length + ' · ' + (curWeek.tasks.length ? Math.round(cDone / curWeek.tasks.length * 100) : 0) + ' %');
      tDone.appendChild(meter(cDone, curWeek.tasks.length, cDone + ' faite(s) sur ' + curWeek.tasks.length + ' ' + when));
      kpi('En retard', pad2(late.length), late.length ? alertMark('à rattraper') : 'rien en retard', late.length ? 'is-alert' : null);
      kpi('Au planning', pad2(ahead), lastEnd ? 'jusqu\'au ' + frDate(lastEnd) : '');
    } else {
      var msg = hasPlanning ? 'aucune semaine datée' : 'pas encore de planning';
      ['À faire', 'Faites', 'En retard', 'Au planning'].forEach(function (l) { kpi(l, '—', msg); });
    }
    dash.appendChild(kpis);

    var grid = el('div', 'axon-grid');
    var main = el('div', 'axon-col is-main');
    var side = el('div', 'axon-col is-side');
    grid.appendChild(main);
    grid.appendChild(side);
    dash.appendChild(grid);

    function panel(parent, cls, title, meta) {
      var p = el('section', 'axon-panel ' + cls);
      var h = el('div', 'axon-panel-head');
      h.appendChild(el('h2', 'axon-panel-title', title));
      if (meta) {
        var m = el('div', 'axon-panel-meta');
        if (typeof meta === 'string') m.textContent = meta; else m.appendChild(meta);
        h.appendChild(m);
      }
      p.appendChild(h);
      parent.appendChild(p);
      return p;
    }
    function button(text, title, fn, cls) {
      var b = el('span', 'axon-btn' + (cls ? ' ' + cls : ''), text);
      b.title = title;
      action(b, function (e) { e.stopPropagation(); fn(); });
      return b;
    }
    function taskRow(t, extra) {
      var li = el('li', 'axon-task' + (t.done ? ' is-done' : ''));
      var box = el('span', 'axon-box');
      action(box, function (e) { e.stopPropagation(); self.axToggle(t); });
      box.setAttribute('role', 'checkbox');
      box.setAttribute('aria-checked', t.done ? 'true' : 'false');
      box.title = t.done ? 'Décocher' : 'Cocher';
      var txt = el('span', 'axon-task-text');
      if (t.names.length) txt.appendChild(el('span', 'axon-task-project', t.names[0]));
      txt.appendChild(el('span', 'axon-task-label', t.label));
      txt.title = 'Voir dans le planning';
      action(txt, function () { self.axOpenWeek(t.week); });
      li.appendChild(box);
      li.appendChild(txt);
      if (extra) li.appendChild(extra);
      return li;
    }

    /* ---------------------------------------------------------- en retard */
    if (late.length) {
      var lp = panel(main, 'is-late', 'En retard', alertMark(plural(late.length, 'tâche', 'tâches')));
      var lul = el('ul', 'axon-tasks');
      late.forEach(function (t) {
        var extra = el('span', 'axon-task-side');
        extra.appendChild(el('span', 'axon-task-when', 'semaine du ' + frDate(t.week.start)));
        if (curWeek && curWeek.end >= today) {
          extra.appendChild(button('→ cette semaine', 'Reporter cette tâche à la semaine en cours', function () { self.axMove(t, curWeek.start); }));
        }
        lul.appendChild(taskRow(t, extra));
      });
      lp.appendChild(lul);
    }

    /* ---------------------------------------------------------- semaine affichée */
    var nav = el('span', 'axon-nav');
    if (week) {
      if (sel !== cur) nav.appendChild(button('aujourd\'hui', 'Revenir à la semaine en cours', function () { self.axWeekSel = null; self.axPaint(); }, 'is-text'));
      var prev = button('‹', 'Semaine précédente', function () { self.axWeekSel = weeks[sel - 1].start; self.axPaint(); });
      var next = button('›', 'Semaine suivante', function () { self.axWeekSel = weeks[sel + 1].start; self.axPaint(); });
      if (sel <= 0) prev.classList.add('is-off');
      if (sel >= weeks.length - 1) next.classList.add('is-off');
      nav.appendChild(prev);
      nav.appendChild(next);
    }
    var title = !week ? 'Cette semaine'
      : isNow(week) ? 'Cette semaine'
      : week.end < today ? 'Semaine passée' : 'Semaine à venir';
    var wp = panel(main, 'is-week', title, week ? nav : null);
    if (week) {
      var wDone = week.tasks.filter(function (t) { return t.done; }).length;
      var sub = el('div', 'axon-panel-sub');
      sub.appendChild(el('span', null, (week.name ? week.name + ' · ' : '') + range(week)));
      sub.appendChild(el('span', 'axon-figure', wDone + ' / ' + week.tasks.length));
      wp.appendChild(sub);
      wp.appendChild(meter(wDone, week.tasks.length, wDone + ' faite(s) sur ' + week.tasks.length));
      var wul = el('ul', 'axon-tasks');
      week.tasks.forEach(function (t) { wul.appendChild(taskRow(t)); });
      wp.appendChild(wul);
      if (!week.tasks.length) wp.appendChild(el('p', 'axon-empty', 'Rien de prévu cette semaine.'));
      else if (wDone === week.tasks.length) wp.appendChild(el('p', 'axon-empty', 'Tout est fait.'));

      /* ajout d'une tâche dans la semaine affichée */
      var form = el('form', 'axon-add');
      var input = el('input', 'axon-add-text');
      input.type = 'text';
      input.placeholder = 'Nouvelle tâche…';
      input.value = this.axDraft.text;
      input.setAttribute('aria-label', 'Nouvelle tâche pour la semaine du ' + frDate(week.start));
      input.addEventListener('input', function () { self.axDraft.text = input.value; });
      var select = el('select', 'axon-add-project');
      select.setAttribute('aria-label', 'Projet de la tâche');
      var opts = [['', 'Sans projet']];
      d.projects.forEach(function (p) { if (p.statut !== 'archivé') opts.push([p.name, p.name]); });
      if (this.axExists(EMILE)) opts.push([EMILE_KEY, 'Emile']);
      opts.forEach(function (o) {
        var opt = el('option', null, o[1]);
        opt.value = o[0];
        select.appendChild(opt);
      });
      select.value = this.axDraft.project;
      if (select.value !== this.axDraft.project) { select.value = ''; this.axDraft.project = ''; }
      select.addEventListener('change', function () { self.axDraft.project = select.value; });
      var add = el('button', 'axon-add-btn', 'Ajouter');
      add.type = 'submit';
      form.appendChild(input);
      form.appendChild(select);
      form.appendChild(add);
      var start = week.start;
      form.addEventListener('submit', function (e) { e.preventDefault(); self.axAdd(start); });
      wp.appendChild(form);
      this.axInput = input;
    } else {
      wp.appendChild(el('p', 'axon-empty', hasPlanning
        ? 'Le planning n\'a pas de semaine datée. Titre attendu : ## AAAA-MM-JJ → AAAA-MM-JJ'
        : 'Pas encore de planning : crée ' + PLANNING + '.'));
    }

    /* ---------------------------------------------------------- projets */
    var actifs = d.projects.filter(function (p) { return p.statut === 'actif'; }).length;
    var pause = d.projects.filter(function (p) { return p.statut === 'en pause'; }).length;
    var pp = panel(side, 'is-projects', 'Projets', actifs + ' actifs · ' + pause + ' en pause');
    var shown = d.projects.filter(function (p) { return p.statut !== 'archivé'; });
    shown.forEach(function (p) {
      var g = prog[p.name];
      var row = el('div', 'axon-row');
      var top = el('div', 'axon-row-head');
      var nm = el('span', 'axon-row-name');
      nm.appendChild(el('span', 'axon-dot is-' + slug(p.statut)));
      nm.appendChild(el('span', null, p.name));
      top.appendChild(nm);
      top.appendChild(el('span', 'axon-figure', g ? g.done + ' / ' + g.total : '—'));
      row.appendChild(top);
      if (g) row.appendChild(meter(g.done, g.total, p.name + ' : ' + g.done + ' tâche(s) faite(s) sur ' + g.total));
      var nextText = g && g.next ? g.next.label : (p.next || '');
      if (nextText) row.appendChild(el('div', 'axon-row-next', 'Prochaine : ' + nextText));
      row.title = 'Ouvrir ' + p.name + ' (' + p.statut + ')';
      action(row, function () { self.axOpen(p.file.path); });
      pp.appendChild(row);
    });
    if (!shown.length) pp.appendChild(el('p', 'axon-empty', 'Aucun projet. Une note devient un projet avec la propriété type: projet.'));
    var archived = d.projects.length - shown.length;
    if (archived) pp.appendChild(el('p', 'axon-foot', plural(archived, 'projet archivé', 'projets archivés') + ', non affichés'));

    /* ---------------------------------------------------------- planning, semaine par semaine */
    if (weeks.length) {
      var openLink = button('ouvrir', 'Ouvrir le planning', function () { self.axOpenWeek(null); }, 'is-text');
      var plp = panel(side, 'is-weeks', 'Planning', openLink);
      weeks.forEach(function (w, i) {
        var wd = w.tasks.filter(function (t) { return t.done; }).length;
        var row = el('div', 'axon-row' + (i === sel ? ' is-selected' : ''));
        var top = el('div', 'axon-row-head');
        var nm = el('span', 'axon-row-name');
        nm.appendChild(el('span', null, range(w)));
        if (isNow(w)) nm.appendChild(el('span', 'axon-now', 'en cours'));
        top.appendChild(nm);
        var lateHere = w.end < today ? w.tasks.length - wd : 0;
        var fig = el('span', 'axon-figure', wd + ' / ' + w.tasks.length);
        if (lateHere) { top.appendChild(alertMark(lateHere + ' en retard')); }
        top.appendChild(fig);
        row.appendChild(top);
        row.appendChild(meter(wd, w.tasks.length, range(w) + ' : ' + wd + ' faite(s) sur ' + w.tasks.length));
        row.title = 'Afficher cette semaine';
        action(row, function () { self.axWeekSel = w.start; self.axPaint(); });
        plp.appendChild(row);
      });
    }

    /* ---------------------------------------------------------- accès et notes récentes */
    var ap = panel(side, 'is-links', 'Accès');
    var links = el('div', 'axon-links');
    function link(text, fn) {
      var a = el('a', 'axon-link', text);
      action(a, fn);
      links.appendChild(a);
    }
    if (this.axExists(CAHIER)) link('Cahier des charges', function () { self.axOpen(CAHIER); });
    if (hasPlanning) link('Planning', function () { self.axOpenWeek(null); });
    if (this.axExists(EMILE)) link('Emile', function () { self.axOpen(EMILE); });
    link('Graphe', function () { self.axRun('graph:open'); });
    if (this.axExists('Carte des projets.canvas')) link('Carte des projets', function () { self.axOpen('Carte des projets.canvas'); });
    if (this.axExists('Accueil.md')) link('Accueil', function () { self.axOpen('Accueil.md'); });
    link('Note du jour', function () { self.axRun('daily-notes'); });
    ap.appendChild(links);
    if (d.recent.length) {
      ap.appendChild(el('div', 'axon-subhead', 'Récent'));
      d.recent.forEach(function (file) {
        var r = el('div', 'axon-recent');
        r.appendChild(el('span', 'axon-recent-name', file.basename));
        r.appendChild(el('span', 'axon-recent-when', ago(file.stat.mtime)));
        action(r, function () { self.axOpen(file.path); });
        ap.appendChild(r);
      });
    }

    dash.scrollTop = scroll;
    if (this.axInput && (hadFocus || this.axFocusAdd)) {
      this.axInput.focus({ preventScroll: true });
      var n = this.axInput.value.length;
      this.axInput.setSelectionRange(n, n);
    }
    this.axFocusAdd = false;
  }
}

/* ==================================================================== plugin */

class AxonPlugin extends obsidian.Plugin {
  async onload() {
    var self = this;
    this.registerView(VIEW_TYPE, function (leaf) { return new AxonView(leaf); });
    this.addRibbonIcon('sparkles', 'Ouvrir Sillage', function () { self.activate(); });
    this.addCommand({ id: 'ouvrir', name: 'Ouvrir Sillage', callback: function () { self.activate(); } });

    /* Au tout premier lancement, Sillage s'ouvre de lui-même ; ensuite Obsidian le garde
       dans la disposition des onglets comme n'importe quel onglet. */
    this.app.workspace.onLayoutReady(async function () {
      var data = (await self.loadData()) || {};
      if (!data.installe) {
        await self.activate();
        data.installe = true;
        await self.saveData(data);
      }
    });
  }

  async activate() {
    var ws = this.app.workspace;
    var leaf = ws.getLeavesOfType(VIEW_TYPE)[0];
    if (!leaf) {
      leaf = ws.getLeaf('tab');
      await leaf.setViewState({ type: VIEW_TYPE, active: true });
    }
    await ws.revealLeaf(leaf);
  }
}

module.exports = AxonPlugin;

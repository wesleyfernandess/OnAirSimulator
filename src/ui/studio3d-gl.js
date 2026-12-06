// Caminho WebGL2 do estúdio 3D (experimental). Sem dependências, sem CDN, sem
// build: compatível com CSP `script-src 'self'`. Nada de DOM na importação.
//
// Pipeline: as malhas compostas de studio3d.js (as MESMAS usadas pelo caminho
// Canvas2D) são "assadas" em dois lotes de vértices em coordenadas de mundo:
//   - estático (sala, painéis acústicos, porta, zonas) — enviado uma vez;
//   - dinâmico (equipamentos, cabos, sombras de contato) — reenviado só quando
//     o viewmodel muda (pose, energia, sinal, seleção), nunca por quadro.
// Cada quadro custa ~3 draw calls. O sombreamento reproduz no shader o mesmo
// modelo do caminho Canvas2D (key + fill + Blinn-Phong por rugosidade +
// atenuação metálica + emissivo), com normal plana por triângulo.
//
// Formato do vértice (FLOATS por vértice):
//   pos3 | normal3 | cor3 | emissivo3 | rough,metal | centroide3,flag | uv2
export const FLOATS = 20;
export const WALL_PARTS = Object.freeze(['parede', 'absorvedor', 'difusor', 'bass-trap', 'moldura']);
const WALLISH = new Set(WALL_PARTS);

const VS = `#version 300 es
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNor;
layout(location=2) in vec3 aCol;
layout(location=3) in vec3 aEmi;
layout(location=4) in vec2 aMat;
layout(location=5) in vec4 aCut;
layout(location=6) in vec2 aUv;
uniform mat4 uVP;
uniform vec3 uCut;      // câmera fora da sala em +z, +x, -x
uniform vec2 uHalf;     // meia largura / meia profundidade da sala
out vec3 vPos; out vec3 vNor; out vec3 vCol; out vec3 vEmi; out vec2 vMat; out vec2 vUv;
void main(){
  bool cut = aCut.w > 0.5 && aCut.w < 1.5 && (
    (uCut.x > 0.5 && aCut.z > uHalf.y - 0.30) ||
    (uCut.y > 0.5 && aCut.x > uHalf.x - 0.30) ||
    (uCut.z > 0.5 && aCut.x < -uHalf.x + 0.30));
  vPos = aPos; vNor = aNor; vCol = aCol; vEmi = aEmi; vMat = aMat; vUv = aUv;
  gl_Position = cut ? vec4(2.0, 2.0, 2.0, 1.0) : uVP * vec4(aPos, 1.0);
}`;

const FS = `#version 300 es
precision highp float;
in vec3 vPos; in vec3 vNor; in vec3 vCol; in vec3 vEmi; in vec2 vMat; in vec2 vUv;
uniform vec3 uEye; uniform vec3 uKey; uniform vec3 uFill;
uniform vec4 uKeyPt;    // xyz = posição light-key-01, w = ligada (0/1)
uniform vec4 uFillPt;   // xyz = posição light-fill-01, w = ligada (0/1)
uniform vec2 uHalf;     // meia largura / meia profundidade da sala
uniform float uAmb; uniform float uBoost; uniform float uShadow; uniform float uOnAir;
out vec4 outColor;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

vec3 filmic(vec3 x) {
  return (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14);
}

void main(){
  if (uShadow > 0.5) {
    float r = length(vUv);
    float a = 0.50 * (1.0 - smoothstep(0.08, 1.0, r));
    outColor = vec4(0.0, 0.0, 0.0, a);
    return;
  }
  vec3 n = normalize(vNor);
  if (!gl_FrontFacing) n = -n;
  vec3 v = normalize(uEye - vPos);
  vec3 col = vCol;
  vec3 emi = vEmi;
  float rough = vMat.x, metal = vMat.y;
  float surf = vUv.x;

  // Texturas procedurais em espaço de mundo (zero bytes externos)
  if (surf > 0.5 && surf < 1.5) {
    // Piso de madeira em tábuas corridas com veio sutil e verniz acetinado
    float plank = floor(vPos.x * 5.5);
    float rowOff = hash21(vec2(plank, 1.7)) * 1.6;
    float jointX = smoothstep(0.02, 0.06, fract(vPos.x * 5.5)) * smoothstep(0.02, 0.06, 1.0 - fract(vPos.x * 5.5));
    float jointZ = smoothstep(0.01, 0.03, fract((vPos.z + rowOff) * 0.85));
    float grain = 0.93 + 0.10 * sin(vPos.z * 18.0 + hash21(vec2(plank, 3.1)) * 12.0);
    float tone = 0.88 + 0.22 * hash21(vec2(plank, floor((vPos.z + rowOff) * 0.85)));
    col *= grain * tone * mix(0.62, 1.0, jointX * jointZ);
    rough = mix(0.65, 0.38, jointX);
  } else if (surf > 1.5 && surf < 2.5) {
    // Painel acústico com ranhuras paralelas de espuma/tecido
    float rib = 0.88 + 0.14 * sin((vPos.x + vPos.z) * 52.0 + vPos.y * 16.0);
    col *= rib;
  } else if (surf > 2.5 && surf < 3.5) {
    // Parede fosca com micro-variação arquitetural
    float wallTex = 0.96 + 0.05 * sin(vPos.x * 9.0) * cos(vPos.y * 7.0);
    col *= wallTex;
  } else if (surf > 4.5 && surf < 5.5) {
    // Placa luminosa ON AIR na parede do estúdio (controlada por graph.js)
    emi = mix(vec3(0.14, 0.03, 0.03), vec3(1.15, 0.14, 0.12), uOnAir);
  }

  // Oclusão ambiente aproximada (contato com o piso e cantos das paredes)
  float floorAo = mix(0.76, 1.0, smoothstep(0.0, 0.42, vPos.y));
  float cornerDist = min(abs(uHalf.x - abs(vPos.x)), abs(uHalf.y - abs(vPos.z)));
  float wallAo = mix(0.84, 1.0, smoothstep(0.0, 0.55, cornerDist));
  float ao = mix(1.0, floorAo * wallAo, step(0.5, surf));

  // Iluminação direcional base (key + fill) + 2 luzes pontuais físicas do estúdio
  float nd = max(0.0, dot(n, uKey));
  float nf = max(0.0, dot(n, uFill));
  vec3 lightCol = vec3(uAmb * ao)
    + nd * vec3(0.54, 0.52, 0.49) * mix(0.55, 1.0, uKeyPt.w)
    + nf * vec3(0.24, 0.28, 0.34) * mix(0.55, 1.0, uFillPt.w);

  // Luz pontual Key (5600K)
  vec3 kVec = uKeyPt.xyz - vPos;
  float kDist = length(kVec);
  vec3 kDir = kVec / max(kDist, 0.001);
  float kAtt = uKeyPt.w / (1.0 + 0.16 * kDist * kDist);
  float kDiff = max(0.0, dot(n, kDir)) * kAtt;
  lightCol += kDiff * vec3(0.95, 0.92, 0.86);

  // Luz pontual Fill (4300K)
  vec3 fVec = uFillPt.xyz - vPos;
  float fDist = length(fVec);
  vec3 fDir = fVec / max(fDist, 0.001);
  float fAtt = uFillPt.w / (1.0 + 0.20 * fDist * fDist);
  float fDiff = max(0.0, dot(n, fDir)) * fAtt;
  lightCol += fDiff * vec3(0.72, 0.80, 0.92);

  vec3 h = normalize(uKey + v);
  float spec = pow(max(0.0, dot(n, h)), 8.0 + (1.0 - rough) * 80.0);
  float fres = pow(1.0 - max(0.0, dot(n, v)), 4.5);
  vec3 body = col * lightCol * (1.0 - metal * 0.40) * uBoost;
  vec3 refl = (col * 0.65 + 0.35) * spec * (0.14 + metal * 0.60) * mix(0.5, 1.0, uKeyPt.w);
  vec3 linear = body + refl + emi + fres * vec3(0.05, 0.07, 0.09);
  vec3 mapped = mix(clamp(linear, 0.0, 1.0), filmic(linear * 1.12), 0.55);
  outColor = vec4(clamp(mapped, 0.0, 1.0), 1.0);
}`;

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const nrm = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };

/**
 * Lote de vértices crescente. `addMesh` aplica a transformação de mundo e o
 * resolvedor de material (o mesmo do Canvas2D) e grava normal plana por face.
 */
export function createBatch(initialTriangles = 1024) {
  let data = new Float32Array(initialTriangles * 3 * FLOATS);
  let count = 0; // vértices
  const ensure = (verts) => {
    if ((count + verts) * FLOATS <= data.length) return;
    let size = data.length * 2;
    while (size < (count + verts) * FLOATS) size *= 2;
    const next = new Float32Array(size); next.set(data); data = next;
  };
  const push = (p, n, mat, cut, flag, uv) => {
    const o = count * FLOATS;
    data[o] = p[0]; data[o + 1] = p[1]; data[o + 2] = p[2];
    data[o + 3] = n[0]; data[o + 4] = n[1]; data[o + 5] = n[2];
    data[o + 6] = mat.color[0]; data[o + 7] = mat.color[1]; data[o + 8] = mat.color[2];
    data[o + 9] = mat.emissive[0] * mat.glow; data[o + 10] = mat.emissive[1] * mat.glow; data[o + 11] = mat.emissive[2] * mat.glow;
    data[o + 12] = mat.roughness; data[o + 13] = mat.metalness;
    data[o + 14] = cut[0]; data[o + 15] = cut[1]; data[o + 16] = cut[2]; data[o + 17] = flag;
    data[o + 18] = uv ? uv[0] : 0; data[o + 19] = uv ? uv[1] : 0;
    count++;
  };
  return {
    get count() { return count; },
    get triangles() { return count / 3; },
    data: () => data.subarray(0, count * FLOATS),
    addMesh(mesh, world, resolve, tint = null) {
      if (!mesh || !mesh.faces.length) return 0;
      ensure(mesh.faces.length * 3);
      const wv = mesh.verts.map((v) => world(v));
      for (const face of mesh.faces) {
        const [i0, i1, i2] = face.i;
        const a = wv[i0], b = wv[i1], c = wv[i2];
        const n = nrm(crs(sub(b, a), sub(c, a)));
        let mat = resolve ? resolve(face) : face.mat;
        if (tint) mat = tint(mat, face);
        const cen = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3];
        const flag = WALLISH.has(face.part) ? 1 : 0;
        const surf = face.part === 'piso' ? 1
          : (face.part === 'absorvedor' || face.part === 'bass-trap' ? 2
            : (face.part === 'parede' ? 3
              : (face.part === 'onair-placa' ? 5 : 0)));
        const uv = [surf, 0];
        push(a, n, mat, cen, flag, uv); push(b, n, mat, cen, flag, uv); push(c, n, mat, cen, flag, uv);
      }
      return mesh.faces.length;
    },
    /** Disco de sombra de contato no piso (2 triângulos, uv radial). */
    addShadow(x, z, radius, y = 0.006) {
      ensure(6);
      const up = [0, 1, 0], none = { color: [0, 0, 0], emissive: [0, 0, 0], glow: 0, roughness: 1, metalness: 0 };
      const P = (u, v) => [x + u * radius, y, z + v * radius];
      const cut = [x, y, z];
      const quad = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]];
      for (const [u, v] of quad) push(P(u, v), up, none, cut, 2, [u, v]);
    },
    reset() { count = 0; }
  };
}

/** Matrizes de câmera idênticas à projeção CPU de studio3d.js (focal = h/2 / tan(fov/2)). */
export function cameraBasis(cam) {
  const eye = [
    cam.target.x + cam.dist * Math.sin(cam.yaw) * Math.cos(cam.pitch),
    cam.target.y + cam.dist * Math.sin(cam.pitch),
    cam.target.z + cam.dist * Math.cos(cam.yaw) * Math.cos(cam.pitch)
  ];
  const forward = nrm([cam.target.x - eye[0], cam.target.y - eye[1], cam.target.z - eye[2]]);
  let right = nrm(crs(forward, [0, 1, 0]));
  if (!Number.isFinite(right[0])) right = [1, 0, 0];
  const up = nrm(crs(right, forward));
  return { eye, forward, right, up };
}

export function viewProjection(cam, w, h, near = 0.06, far = 80) {
  const { eye, forward: f, right: r, up: u } = cameraBasis(cam);
  const d = (a) => a[0] * eye[0] + a[1] * eye[1] + a[2] * eye[2];
  // view (column-major): linhas = right, up, -forward
  const V = new Float32Array([
    r[0], u[0], -f[0], 0,
    r[1], u[1], -f[1], 0,
    r[2], u[2], -f[2], 0,
    -d(r), -d(u), d(f), 1
  ]);
  const t = 1 / Math.tan(((cam.fov || 50) * Math.PI) / 360);
  const aspect = w / Math.max(1, h), nf = 1 / (near - far);
  const P = new Float32Array([t / aspect, 0, 0, 0, 0, t, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0]);
  const O = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let rr = 0; rr < 4; rr++) {
    O[rr + c * 4] = P[rr] * V[c * 4] + P[rr + 4] * V[c * 4 + 1] + P[rr + 8] * V[c * 4 + 2] + P[rr + 12] * V[c * 4 + 3];
  }
  return { vp: O, eye };
}

/** Projeta um ponto de mundo para pixels CSS usando a matriz GL (para testes de paridade). */
export function projectWithMatrix(vp, p, w, h) {
  const x = vp[0] * p[0] + vp[4] * p[1] + vp[8] * p[2] + vp[12];
  const y = vp[1] * p[0] + vp[5] * p[1] + vp[9] * p[2] + vp[13];
  const cw = vp[3] * p[0] + vp[7] * p[1] + vp[11] * p[2] + vp[15];
  if (cw <= 0) return null;
  return { x: (x / cw * 0.5 + 0.5) * w, y: (1 - (y / cw * 0.5 + 0.5)) * h };
}

/** Cria o renderizador ou devolve null (sem WebGL2, shader falhou, etc.). */
export function createStudioGl(canvas) {
  let gl = null;
  try { gl = canvas.getContext('webgl2', { antialias: true, alpha: false, depth: true, powerPreference: 'default' }); } catch { gl = null; }
  if (!gl) return null;
  const compile = (type, src) => {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src); gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) { gl.deleteShader(sh); return null; }
    return sh;
  };
  const vs = compile(gl.VERTEX_SHADER, VS), fs = compile(gl.FRAGMENT_SHADER, FS);
  if (!vs || !fs) return null;
  const prog = gl.createProgram();
  gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  const U = Object.fromEntries(['uVP', 'uCut', 'uHalf', 'uEye', 'uKey', 'uFill', 'uKeyPt', 'uFillPt', 'uAmb', 'uBoost', 'uShadow', 'uOnAir']
    .map((n) => [n, gl.getUniformLocation(prog, n)]));
  const makeVao = () => {
    const vao = gl.createVertexArray(), buf = gl.createBuffer();
    gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    const S = FLOATS * 4;
    const attr = (loc, size, off) => { gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, S, off * 4); };
    attr(0, 3, 0); attr(1, 3, 3); attr(2, 3, 6); attr(3, 3, 9); attr(4, 2, 12); attr(5, 4, 14); attr(6, 2, 18);
    gl.bindVertexArray(null);
    return { vao, buf, count: 0 };
  };
  const stat = makeVao(), dyn = makeVao(), shadow = makeVao();
  const upload = (slot, data, usage) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, slot.buf);
    gl.bufferData(gl.ARRAY_BUFFER, data, usage);
    slot.count = data.length / FLOATS;
  };
  const info = (() => {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    return {
      vendor: ext ? gl.getParameter(ext.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR),
      renderer: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
      version: gl.getParameter(gl.VERSION)
    };
  })();
  let lost = false;
  canvas.addEventListener?.('webglcontextlost', (e) => { e.preventDefault?.(); lost = true; });

  return {
    gl, info,
    get lost() { return lost || gl.isContextLost(); },
    uploadStatic: (data) => upload(stat, data, gl.STATIC_DRAW),
    uploadDynamic: (data) => upload(dyn, data, gl.DYNAMIC_DRAW),
    uploadShadows: (data) => upload(shadow, data, gl.DYNAMIC_DRAW),
    /** Desenha um quadro; devolve o nº real de draw calls emitidas. */
    draw({ cam, w, h, dpr, room, inspect, cut, key, fill, keyLight = null, fillLight = null, onAir = false, clear = [0.06, 0.08, 0.11] }) {
      const pw = Math.round(w * dpr), ph = Math.round(h * dpr);
      if (canvas.width !== pw || canvas.height !== ph) { canvas.width = pw; canvas.height = ph; }
      gl.viewport(0, 0, pw, ph);
      gl.clearColor(clear[0], clear[1], clear[2], 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true);
      gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND);
      gl.useProgram(prog);
      const { vp, eye } = viewProjection(cam, w, h);
      gl.uniformMatrix4fv(U.uVP, false, vp);
      gl.uniform3f(U.uCut, cut.z ? 1 : 0, cut.xp ? 1 : 0, cut.xn ? 1 : 0);
      gl.uniform2f(U.uHalf, room.width / 2, room.depth / 2);
      gl.uniform3fv(U.uEye, eye); gl.uniform3fv(U.uKey, key); gl.uniform3fv(U.uFill, fill);
      const kp = keyLight?.pos || [-1.62, 1.95, -1.26];
      const fp = fillLight?.pos || [1.62, 1.88, -0.96];
      gl.uniform4f(U.uKeyPt, kp[0], kp[1], kp[2], keyLight ? (keyLight.on ? 1 : 0) : 1);
      gl.uniform4f(U.uFillPt, fp[0], fp[1], fp[2], fillLight ? (fillLight.on ? 1 : 0) : 1);
      gl.uniform1f(U.uOnAir, onAir ? 1 : 0);
      gl.uniform1f(U.uAmb, inspect ? 0.76 : 0.44); gl.uniform1f(U.uBoost, inspect ? 1.50 : 1.18);
      gl.uniform1f(U.uShadow, 0);
      let calls = 0;
      // Lado iluminado: a normal plana segue o enrolamento; o caminho Canvas2D
      // não faz culling, então desenhamos as duas faces também aqui.
      if (!inspect && stat.count) { gl.bindVertexArray(stat.vao); gl.drawArrays(gl.TRIANGLES, 0, stat.count); calls++; }
      if (dyn.count) { gl.bindVertexArray(dyn.vao); gl.drawArrays(gl.TRIANGLES, 0, dyn.count); calls++; }
      if (shadow.count) {
        gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
        gl.uniform1f(U.uShadow, 1);
        gl.bindVertexArray(shadow.vao); gl.drawArrays(gl.TRIANGLES, 0, shadow.count); calls++;
        gl.depthMask(true); gl.disable(gl.BLEND);
      }
      gl.bindVertexArray(null);
      return calls;
    },
    dispose() {
      for (const s of [stat, dyn, shadow]) { gl.deleteBuffer(s.buf); gl.deleteVertexArray(s.vao); }
      gl.deleteProgram(prog);
    }
  };
}

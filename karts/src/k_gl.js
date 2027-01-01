// ===== motor WebGL propio: mallas con color por vertice, luz solar + cielo, niebla, instancias y particulas =====
const VS_MAIN = `
attribute vec3 aP; attribute vec3 aN; attribute vec4 aC;
#ifdef INST
attribute vec4 aI; uniform mat4 uIR;
#endif
uniform mat4 uVP, uM; uniform vec3 uSun, uSunC, uSky, uGnd, uCam; uniform vec4 uTint; uniform float uFogD, uSpec, uFogH;
varying vec3 vC; varying float vF;
void main(){
#ifdef INST
  vec4 wp = vec4((uIR*vec4(aP,1.0)).xyz*aI.w + aI.xyz, 1.0); vec3 n = (uIR*vec4(aN,0.0)).xyz;
#else
  vec4 wp = uM*vec4(aP,1.0); vec3 n = normalize((uM*vec4(aN,0.0)).xyz);
#endif
  gl_Position = uVP*wp;
  vec3 col = aC.rgb*uTint.rgb;
  float dif = max(dot(n,uSun),0.0);
  vec3 hemi = mix(uGnd, uSky, n.y*0.5+0.5);
  vec3 v = normalize(uCam-wp.xyz);
  float sp = pow(max(dot(reflect(-uSun,n),v),0.0),18.0)*uSpec;
  float rim = pow(1.0-max(dot(n,v),0.0),3.0)*0.18;
  vec3 lc = col*(hemi + uSunC*dif) + (sp + rim*uSpec)*uSunC;
  vC = mix(col, lc, aC.a);
  float d = length(wp.xyz-uCam);
  float f = d*uFogD; vF = exp(-f*f);
  vF = mix(vF, 1.0, clamp((wp.y-uFogH)*0.004,0.0,0.6)*step(0.0001,uFogD));
}`;
const FS_MAIN = `precision mediump float;
varying vec3 vC; varying float vF; uniform vec3 uFog; uniform float uA;
void main(){ gl_FragColor = vec4(mix(uFog, vC, vF), uA); }`;
const VS_PTS = `attribute vec3 aP; attribute vec4 aC; attribute float aS;
uniform mat4 uVP; uniform float uPS; varying vec4 vC;
void main(){ gl_Position = uVP*vec4(aP,1.0); gl_PointSize = clamp(aS*uPS/gl_Position.w, 1.0, 200.0); vC = aC; vC.a *= clamp((gl_Position.w-1.2)/3.5, 0.0, 1.0); }`;
const FS_PTS = `precision mediump float; varying vec4 vC;
void main(){ vec2 p = gl_PointCoord-0.5; float d = dot(p,p)*4.0; if(d>1.0) discard; gl_FragColor = vec4(vC.rgb, vC.a*(1.0-d*d)); }`;

const R = {
  gl: null, cv: null, gl2: false, inst: null, u32: false, dpr: 1, scale: 1, W: 1, H: 1,
  VP: M4.id(), V: M4.id(), P: M4.id(), cam: [0, 0, 0], fovy: 1.2,
  env: { sun: [0.4, 0.8, 0.3], sunC: [1, 0.95, 0.85], sky: [0.55, 0.65, 0.8], gnd: [0.35, 0.3, 0.25], fog: [0.7, 0.8, 0.9], fogD: 0.004, fogH: 0 },
  draws: 0,
  init(cv) {
    this.cv = cv;
    const opt = { antialias: true, alpha: false, depth: true, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: false };
    let gl = cv.getContext('webgl2', opt);
    if (gl) this.gl2 = true; else gl = cv.getContext('webgl', opt) || cv.getContext('experimental-webgl', opt);
    if (!gl) return false;
    this.gl = gl;
    if (!this.gl2) {
      this.inst = gl.getExtension('ANGLE_instanced_arrays');
      this.u32 = !!gl.getExtension('OES_element_index_uint');
    } else this.u32 = true;
    this.pMain = this.prog(VS_MAIN, FS_MAIN, '');
    this.pInst = this.prog(VS_MAIN, FS_MAIN, '#define INST\n');
    this.pPts = this.prog(VS_PTS, FS_PTS, '');
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK);
    this.ptsBuf = gl.createBuffer(); this.ptsData = new Float32Array(8 * 4000);
    this.instBuf = gl.createBuffer();
    this.white = [1, 1, 1, 1];
    return true;
  },
  prog(vs, fs, def) {
    const gl = this.gl;
    const mk = (t, s) => { const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh); if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(sh)); return sh; };
    const p = gl.createProgram(); gl.attachShader(p, mk(gl.VERTEX_SHADER, def + vs)); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) console.error(gl.getProgramInfoLog(p));
    const info = { p, a: {}, u: {} };
    const na = gl.getProgramParameter(p, gl.ACTIVE_ATTRIBUTES); for (let i = 0; i < na; i++) { const a = gl.getActiveAttrib(p, i); info.a[a.name] = gl.getAttribLocation(p, a.name); }
    const nu = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < nu; i++) { const u = gl.getActiveUniform(p, i); info.u[u.name] = gl.getUniformLocation(p, u.name); }
    return info;
  },
  resize(force) {
    const w = window.innerWidth, h = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2) * this.scale;
    const W = Math.max(1, Math.round(w * dpr)), H = Math.max(1, Math.round(h * dpr));
    if (force || W !== this.cv.width || H !== this.cv.height) { this.cv.width = W; this.cv.height = H; }
    this.W = W; this.H = H; this.dpr = dpr; this.cssW = w; this.cssH = h;
  },
  // crea malla GPU a partir de un MB (constructor de geometria)
  mesh(mb) {
    const gl = this.gl, n = mb.vc; if (!n) return null;
    const buf = new ArrayBuffer(n * 28), f = new Float32Array(buf), u8 = new Uint8Array(buf);
    const P = mb.p, N = mb.n, Cc = mb.c;
    let minx = 1e9, miny = 1e9, minz = 1e9, maxx = -1e9, maxy = -1e9, maxz = -1e9;
    for (let i = 0; i < n; i++) {
      const o = i * 7; const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2];
      f[o] = x; f[o + 1] = y; f[o + 2] = z; f[o + 3] = N[i * 3]; f[o + 4] = N[i * 3 + 1]; f[o + 5] = N[i * 3 + 2];
      const b = o * 4 + 24; u8[b] = Cc[i * 4]; u8[b + 1] = Cc[i * 4 + 1]; u8[b + 2] = Cc[i * 4 + 2]; u8[b + 3] = Cc[i * 4 + 3];
      if (x < minx) minx = x; if (x > maxx) maxx = x; if (y < miny) miny = y; if (y > maxy) maxy = y; if (z < minz) minz = z; if (z > maxz) maxz = z;
    }
    const vbo = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferData(gl.ARRAY_BUFFER, buf, gl.STATIC_DRAW);
    const big = n > 65535;
    const idx = big ? new Uint32Array(mb.i) : new Uint16Array(mb.i);
    const ibo = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
    const cx = (minx + maxx) / 2, cy = (miny + maxy) / 2, cz = (minz + maxz) / 2;
    return { vbo, ibo, count: idx.length, type: big ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, c: [cx, cy, cz], r: Math.hypot(maxx - cx, maxy - cy, maxz - cz), alpha: mb.alpha || 0 };
  },
  free(m) { if (!m) return; this.gl.deleteBuffer(m.vbo); this.gl.deleteBuffer(m.ibo); },
  setCamera(ex, ey, ez, tx, ty, tz, fovy, near, far, rollX) {
    const asp = this.W / this.H; this.fovy = fovy; this._prog = null;
    M4.persp(this.P, fovy, asp, near || 0.3, far || 1200);
    M4.lookAt(this.V, ex, ey, ez, tx, ty, tz, rollX || 0, 1, 0);
    M4.mul(this.VP, this.P, this.V); this.cam[0] = ex; this.cam[1] = ey; this.cam[2] = ez;
    // planos del frustum
    const m = this.VP, pl = this.planes || (this.planes = [new Float32Array(4), new Float32Array(4), new Float32Array(4), new Float32Array(4), new Float32Array(4), new Float32Array(4)]);
    const set = (p, a, b, c, d) => { const l = Math.hypot(a, b, c); p[0] = a / l; p[1] = b / l; p[2] = c / l; p[3] = d / l; };
    set(pl[0], m[3] + m[0], m[7] + m[4], m[11] + m[8], m[15] + m[12]);
    set(pl[1], m[3] - m[0], m[7] - m[4], m[11] - m[8], m[15] - m[12]);
    set(pl[2], m[3] + m[1], m[7] + m[5], m[11] + m[9], m[15] + m[13]);
    set(pl[3], m[3] - m[1], m[7] - m[5], m[11] - m[9], m[15] - m[13]);
    set(pl[4], m[3] + m[2], m[7] + m[6], m[11] + m[10], m[15] + m[14]);
    set(pl[5], m[3] - m[2], m[7] - m[6], m[11] - m[10], m[15] - m[14]);
  },
  visible(x, y, z, r) {
    const pl = this.planes; for (let i = 0; i < 6; i++) { const p = pl[i]; if (p[0] * x + p[1] * y + p[2] * z + p[3] < -r) return false; } return true;
  },
  begin(clear) {
    const gl = this.gl; gl.viewport(0, 0, this.W, this.H);
    const f = clear || this.env.fog; gl.clearColor(f[0], f[1], f[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    this.draws = 0; this._prog = null;
  },
  use(pi) {
    const gl = this.gl; if (this._prog === pi) return; this._prog = pi; gl.useProgram(pi.p);
    const u = pi.u, e = this.env;
    if (u.uVP) gl.uniformMatrix4fv(u.uVP, false, this.VP);
    if (u.uSun) gl.uniform3fv(u.uSun, e.sun); if (u.uSunC) gl.uniform3fv(u.uSunC, e.sunC);
    if (u.uSky) gl.uniform3fv(u.uSky, e.sky); if (u.uGnd) gl.uniform3fv(u.uGnd, e.gnd);
    if (u.uFog) gl.uniform3fv(u.uFog, e.fog); if (u.uCam) gl.uniform3fv(u.uCam, this.cam);
    if (u.uFogH) gl.uniform1f(u.uFogH, e.fogH);
    if (u.uPS) gl.uniform1f(u.uPS, this.H / (2 * Math.tan(this.fovy / 2)));
  },
  bindMesh(pi, m) {
    const gl = this.gl, a = pi.a;
    gl.bindBuffer(gl.ARRAY_BUFFER, m.vbo);
    gl.enableVertexAttribArray(a.aP); gl.vertexAttribPointer(a.aP, 3, gl.FLOAT, false, 28, 0);
    gl.enableVertexAttribArray(a.aN); gl.vertexAttribPointer(a.aN, 3, gl.FLOAT, false, 28, 12);
    gl.enableVertexAttribArray(a.aC); gl.vertexAttribPointer(a.aC, 4, gl.UNSIGNED_BYTE, true, 28, 24);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.ibo);
  },
  // o: {tint:[r,g,b,a], spec, fog:false, alpha, add, noDepthWrite}
  draw(m, M, o) {
    if (!m) return; const gl = this.gl; o = o || {};
    const pi = this.pMain; this.use(pi); const u = pi.u;
    gl.uniformMatrix4fv(u.uM, false, M || this._I || (this._I = M4.id()));
    gl.uniform4fv(u.uTint, o.tint || this.white);
    gl.uniform1f(u.uSpec, o.spec || 0);
    gl.uniform1f(u.uFogD, o.fog === false ? 0 : this.env.fogD);
    const a = o.alpha !== undefined ? o.alpha : 1; gl.uniform1f(u.uA, a);
    const blend = a < 1 || o.add || m.alpha;
    if (blend) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, o.add ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA); if (o.noDepthWrite !== false) gl.depthMask(false); }
    if (o.noCull) gl.disable(gl.CULL_FACE);
    if (o.noDepth) gl.disable(gl.DEPTH_TEST);
    if (o.offset) { gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-1, -o.offset); }
    this.bindMesh(pi, m);
    gl.drawElements(gl.TRIANGLES, m.count, m.type, 0); this.draws++;
    if (blend) { gl.disable(gl.BLEND); gl.depthMask(true); }
    if (o.noCull) gl.enable(gl.CULL_FACE);
    if (o.noDepth) gl.enable(gl.DEPTH_TEST);
    if (o.offset) gl.disable(gl.POLYGON_OFFSET_FILL);
  },
  // dibuja muchas copias de una malla: inst = Float32Array [x,y,z,s,...], n copias, rot = mat4 comun
  drawInst(m, inst, n, rot, o) {
    if (!m || !n) return; const gl = this.gl; o = o || {};
    const pi = this.pInst; this.use(pi); const u = pi.u;
    gl.uniformMatrix4fv(u.uIR, false, rot || this._I || (this._I = M4.id()));
    gl.uniform4fv(u.uTint, o.tint || this.white); gl.uniform1f(u.uSpec, o.spec || 0);
    gl.uniform1f(u.uFogD, this.env.fogD); gl.uniform1f(u.uA, o.alpha !== undefined ? o.alpha : 1);
    const blend = o.alpha !== undefined && o.alpha < 1;
    if (blend) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, o.add ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); }
    this.bindMesh(pi, m);
    const loc = pi.a.aI;
    if (this.gl2 || this.inst) {
      gl.bindBuffer(gl.ARRAY_BUFFER, this.instBuf); gl.bufferData(gl.ARRAY_BUFFER, inst.subarray(0, n * 4), gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 4, gl.FLOAT, false, 16, 0);
      if (this.gl2) { gl.vertexAttribDivisor(loc, 1); gl.drawElementsInstanced(gl.TRIANGLES, m.count, m.type, 0, n); gl.vertexAttribDivisor(loc, 0); }
      else { this.inst.vertexAttribDivisorANGLE(loc, 1); this.inst.drawElementsInstancedANGLE(gl.TRIANGLES, m.count, m.type, 0, n); this.inst.vertexAttribDivisorANGLE(loc, 0); }
      gl.disableVertexAttribArray(loc);
    } else {
      gl.disableVertexAttribArray(loc);
      for (let i = 0; i < n; i++) { gl.vertexAttrib4f(loc, inst[i * 4], inst[i * 4 + 1], inst[i * 4 + 2], inst[i * 4 + 3]); gl.drawElements(gl.TRIANGLES, m.count, m.type, 0); }
    }
    this.draws++;
    if (blend) { gl.disable(gl.BLEND); gl.depthMask(true); }
  },
  // particulas: arr de {x,y,z,s,r,g,b,a}; add = aditivo
  points(list, n, add) {
    if (!n) return; const gl = this.gl; const pi = this.pPts; this.use(pi);
    const d = this.ptsData; n = Math.min(n, 4000);
    for (let i = 0; i < n; i++) { const p = list[i], o = i * 8; d[o] = p.x; d[o + 1] = p.y; d[o + 2] = p.z; d[o + 3] = p.cr; d[o + 4] = p.cg; d[o + 5] = p.cb; d[o + 6] = p.ca; d[o + 7] = p.cs; }
    gl.bindBuffer(gl.ARRAY_BUFFER, this.ptsBuf); gl.bufferData(gl.ARRAY_BUFFER, d.subarray(0, n * 8), gl.DYNAMIC_DRAW);
    const a = pi.a;
    gl.enableVertexAttribArray(a.aP); gl.vertexAttribPointer(a.aP, 3, gl.FLOAT, false, 32, 0);
    gl.enableVertexAttribArray(a.aC); gl.vertexAttribPointer(a.aC, 4, gl.FLOAT, false, 32, 12);
    gl.enableVertexAttribArray(a.aS); gl.vertexAttribPointer(a.aS, 1, gl.FLOAT, false, 32, 28);
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, add ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    gl.drawArrays(gl.POINTS, 0, n); this.draws++;
    gl.disable(gl.BLEND); gl.depthMask(true);
    gl.disableVertexAttribArray(a.aS);
  },
  // captura el lienzo (para retratos)
  snapshot(w, h) {
    const gl = this.gl; const px = new Uint8Array(w * h * 4);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); const id = x.createImageData(w, h);
    for (let y = 0; y < h; y++) id.data.set(px.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
    x.putImageData(id, 0, 0); return c;
  }
};

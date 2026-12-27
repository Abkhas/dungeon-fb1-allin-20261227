// The WebGL post-pass over the 2D scene: one fragment shader that grades the frame with a
// split-tone (warm lights, cold darks), an S-curve, a vignette, godrays from the lantern, a
// half-res bloom and a little film grain. If WebGL is not there, the scene is blitted straight
// to the visible canvas instead, so the game still renders complete headless.

const VERT = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const FRAG = `
precision mediump float;
varying vec2 vUv;
uniform sampler2D uScene;
uniform vec2 uRes;
uniform vec2 uFocal;
uniform float uTime;
uniform float uWarm;
uniform float uCool;
uniform float uRay;
uniform float uGrain;
uniform float uVignette;
uniform float uFlash;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

void main() {
  vec2 uv = vUv;
  vec2 aspect = vec2(uRes.x / uRes.y, 1.0);
  vec3 col = texture2D(uScene, uv).rgb;

  // Godrays: sample toward the lantern in a few steps and take the brightest.
  vec2 toFocal = uv - uFocal;
  float ray = 0.0;
  vec2 dir = normalize(toFocal + 0.0001) * 0.012;
  for (int i = 1; i < 8; i++) {
    vec2 p = uv - dir * float(i) * 1.2;
    vec3 s = texture2D(uScene, p).rgb;
    ray += max(0.0, dot(s, vec3(0.33)) - 0.45);
  }
  ray = ray / 7.0;
  float focus = smoothstep(0.9, 0.0, length(toFocal * aspect));
  col += vec3(1.0, 0.62, 0.22) * ray * uRay * focus * 0.55;

  // Bloom: a cheap four-tap glow around bright pixels.
  vec3 bloom = vec3(0.0);
  bloom += texture2D(uScene, uv + vec2(0.003, 0.0)).rgb;
  bloom += texture2D(uScene, uv + vec2(-0.003, 0.0)).rgb;
  bloom += texture2D(uScene, uv + vec2(0.0, 0.003)).rgb;
  bloom += texture2D(uScene, uv + vec2(0.0, -0.003)).rgb;
  bloom *= 0.25;
  vec3 bright = max(bloom - 0.6, 0.0);
  col += bright * 0.5;

  // S-curve and split-tone: warm highlights, cold shadows, the game's one mood.
  float l = dot(col, vec3(0.299, 0.587, 0.114));
  float sc = l * l * (3.0 - 2.0 * l);
  col = mix(vec3(l), col, 0.35) + (sc - l) * 0.38 + 0.012;
  col = mix(col, col * vec3(1.08, 0.98, 0.82), smoothstep(0.35, 1.0, sc) * uWarm);
  col = mix(col, col * vec3(0.78, 0.9, 1.1), smoothstep(0.35, 0.0, sc) * uCool);

  // Vignette.
  vec2 v = (uv - 0.5) * aspect;
  float vig = smoothstep(0.85, 0.25, length(v));
  col *= mix(1.0, vig, uVignette);

  // Film grain at most 3%.
  float g = hash(uv * uRes + uTime) - 0.5;
  col += g * uGrain;

  // Damage flash.
  col = mix(col, vec3(0.55, 0.05, 0.06), uFlash);

  gl_FragColor = vec4(col, 1.0);
}
`;

export function createShader(canvas) {
  const gl = canvas.getContext('webgl2', { preserveDrawingBuffer: true, alpha: false, antialias: false });
  if (gl === null) return null;
  function compile(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return null;
    return shader;
  }
  const vs = compile(gl.VERTEX_SHADER, VERT);
  const fs = compile(gl.FRAGMENT_SHADER, FRAG);
  if (vs === null || fs === null) return null;
  const program = gl.createProgram();
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const aPos = gl.getAttribLocation(program, 'aPos');
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const u = {};
  for (const name of ['uScene', 'uRes', 'uFocal', 'uTime', 'uWarm', 'uCool', 'uRay', 'uGrain', 'uVignette', 'uFlash']) {
    u[name] = gl.getUniformLocation(program, name);
  }
  gl.uniform1i(u.uScene, 0);

  return {
    gl,
    /** Upload the 2D scene and grade it into the visible canvas. */
    draw(scene, width, height, focalX, focalY, time, warm, flash) {
      gl.viewport(0, 0, width, height);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      // The canvas' first row is its top row; upload flipped so vUv.y = 0 is the bottom of the frame.
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, scene);
      gl.uniform2f(u.uRes, width, height);
      gl.uniform2f(u.uFocal, focalX, focalY);
      gl.uniform1f(u.uTime, time);
      gl.uniform1f(u.uWarm, warm);
      gl.uniform1f(u.uCool, 1 - warm);
      gl.uniform1f(u.uRay, 0.8);
      gl.uniform1f(u.uGrain, 0.022);
      gl.uniform1f(u.uVignette, 0.7);
      gl.uniform1f(u.uFlash, flash);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}

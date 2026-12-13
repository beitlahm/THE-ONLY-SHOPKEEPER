import * as THREE from 'three';

/**
 * Renders a 3D scene at a low internal resolution, then blows it up with hard
 * (nearest) pixels. A post pass adds pixel-art touches: dark outlines on silhouettes,
 * a light colour posterize with ordered dithering, and a soft vignette.
 *
 * Tweak the look with PIXEL_SETTINGS below.
 */
export const PIXEL_SETTINGS = {
  width: 384, // internal resolution (16:9)
  height: 216,
  outline: 0.55, // 0 = no outlines, 1 = black outlines
  outlineDepth: 0.06, // how big a depth jump counts as an edge (in metres, relative)
  levels: 14, // colour steps per channel (lower = more retro)
  dither: 0.35, // ordered dither strength
  vignette: 0.45,
};

const vert = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const frag = /* glsl */ `
  #include <packing>
  uniform sampler2D tColor;
  uniform sampler2D tDepth;
  uniform vec2 res;
  uniform float near;
  uniform float far;
  uniform float outline;
  uniform float outlineDepth;
  uniform float levels;
  uniform float dither;
  uniform float vignette;
  varying vec2 vUv;

  float depthAt(vec2 uv) {
    float d = texture2D(tDepth, uv).x;
    float viewZ = perspectiveDepthToViewZ(d, near, far);
    return -viewZ;
  }

  float bayer4(vec2 p) {
    int x = int(mod(p.x, 4.0));
    int y = int(mod(p.y, 4.0));
    int i = x + y * 4;
    float m[16];
    m[0]=0.0; m[1]=8.0; m[2]=2.0; m[3]=10.0;
    m[4]=12.0; m[5]=4.0; m[6]=14.0; m[7]=6.0;
    m[8]=3.0; m[9]=11.0; m[10]=1.0; m[11]=9.0;
    m[12]=15.0; m[13]=7.0; m[14]=13.0; m[15]=5.0;
    for (int k = 0; k < 16; k++) { if (k == i) return m[k] / 16.0 - 0.5; }
    return 0.0;
  }

  void main() {
    // Snap to the centre of the low-res pixel so the upscale stays crisp.
    vec2 px = floor(vUv * res);
    vec2 uv = (px + 0.5) / res;
    vec2 texel = 1.0 / res;
    vec3 col = texture2D(tColor, uv).rgb;

    // Silhouette outline: this pixel is in front of a neighbour by a clear margin.
    float d = depthAt(uv);
    float dMax = max(max(depthAt(uv + vec2(texel.x, 0.0)), depthAt(uv - vec2(texel.x, 0.0))),
                     max(depthAt(uv + vec2(0.0, texel.y)), depthAt(uv - vec2(0.0, texel.y))));
    float edge = step(outlineDepth * d + 0.02, dMax - d);
    col = mix(col, col * 0.25, edge * outline);

    // Vignette.
    vec2 c = uv - 0.5;
    col *= 1.0 - vignette * dot(c, c) * 1.6;

    // The scene is rendered in linear light; convert to screen (sRGB) before posterizing.
    col = pow(max(col, vec3(0.0)), vec3(1.0 / 2.2));

    // Ordered dither + posterize.
    col += bayer4(px) * dither / levels;
    col = floor(col * levels + 0.5) / levels;

    gl_FragColor = vec4(col, 1.0);
  }
`;

export class PixelRenderer {
  readonly renderer: THREE.WebGLRenderer;
  private target: THREE.WebGLRenderTarget;
  private post: THREE.ShaderMaterial;
  private postScene = new THREE.Scene();
  private postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  constructor(parent: HTMLElement) {
    const { width: w, height: h } = PIXEL_SETTINGS;
    this.renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(1);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.info.autoReset = false; // count the whole frame (shadows + scene + post) in renderer.info
    parent.appendChild(this.renderer.domElement);
    this.renderer.domElement.style.imageRendering = 'pixelated';

    this.target = new THREE.WebGLRenderTarget(w, h, {
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      depthTexture: new THREE.DepthTexture(w, h),
      type: THREE.HalfFloatType, // keeps dark colours smooth before we posterize them
    });

    this.post = new THREE.ShaderMaterial({
      vertexShader: vert,
      fragmentShader: frag,
      uniforms: {
        tColor: { value: this.target.texture },
        tDepth: { value: this.target.depthTexture },
        res: { value: new THREE.Vector2(w, h) },
        near: { value: 0.1 },
        far: { value: 50 },
        outline: { value: PIXEL_SETTINGS.outline },
        outlineDepth: { value: PIXEL_SETTINGS.outlineDepth },
        levels: { value: PIXEL_SETTINGS.levels },
        dither: { value: PIXEL_SETTINGS.dither },
        vignette: { value: PIXEL_SETTINGS.vignette },
      },
      depthTest: false,
      depthWrite: false,
    });
    this.postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.post));
  }

  /** Size the canvas to the biggest whole-number multiple of the internal resolution that fits. */
  fit(maxW: number, maxH: number): { width: number; height: number } {
    const { width: w, height: h } = PIXEL_SETTINGS;
    const s = Math.min(maxW / w, maxH / h);
    const k = s >= 1 ? Math.floor(s) : s;
    const cw = Math.round(w * k), ch = Math.round(h * k);
    this.renderer.setSize(cw, ch, true);
    return { width: cw, height: ch };
  }

  /**
   * Render a scene with the pixel look into a canvas instead of the screen (used for the
   * shop's item icons). Same size as the game view.
   */
  snapshot(scene: THREE.Scene, camera: THREE.PerspectiveCamera): HTMLCanvasElement {
    const { width: w, height: h } = PIXEL_SETTINGS;
    const rt = new THREE.WebGLRenderTarget(w, h);
    const vignette = this.post.uniforms.vignette.value;
    this.post.uniforms.vignette.value = 0;
    this.post.uniforms.near.value = camera.near;
    this.post.uniforms.far.value = camera.far;
    this.renderer.setRenderTarget(this.target);
    this.renderer.render(scene, camera);
    this.renderer.setRenderTarget(rt);
    this.renderer.render(this.postScene, this.postCam);
    const buf = new Uint8Array(w * h * 4);
    this.renderer.readRenderTargetPixels(rt, 0, 0, w, h, buf);
    this.renderer.setRenderTarget(null);
    this.post.uniforms.vignette.value = vignette;
    rt.dispose();
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    const ctx = cv.getContext('2d')!;
    const img = ctx.createImageData(w, h);
    for (let y = 0; y < h; y++) img.data.set(buf.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4); // flip
    ctx.putImageData(img, 0, 0);
    return cv;
  }

  render(scene: THREE.Scene, camera: THREE.PerspectiveCamera) {
    this.renderer.info.reset();
    this.post.uniforms.near.value = camera.near;
    this.post.uniforms.far.value = camera.far;
    this.renderer.setRenderTarget(this.target);
    this.renderer.render(scene, camera);
    this.renderer.setRenderTarget(null);
    this.renderer.render(this.postScene, this.postCam);
  }
}

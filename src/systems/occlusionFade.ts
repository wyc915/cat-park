import * as THREE from 'three'

/**
 * 前景淡出：比玩家更靠近鏡頭、又比貓咪高的部分（屋頂、樹冠）用網點方式變半透明，
 * 不會擋住畫面。用網點（dither）而非真正透明，所以不需要排序，也不影響陰影。
 */
export const fadeUniforms = {
  uFadeOn: { value: 0 },
  uFadePlayer: { value: new THREE.Vector3() },
  uFadeCam: { value: new THREE.Vector3() },
}

const VERT_HEAD = 'varying vec3 vFadeWorld;\n'
const FRAG_HEAD = `
varying vec3 vFadeWorld;
uniform float uFadeOn;
uniform vec3 uFadePlayer;
uniform vec3 uFadeCam;
float fadeBayer(vec2 p) {
  vec2 q = mod(floor(p), 4.0);
  float i = q.x + q.y * 4.0;
  // 4x4 Bayer 矩陣
  float m[16] = float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
  for (int k = 0; k < 16; k++) if (float(k) == i) return (m[k] + 0.5) / 16.0;
  return 0.5;
}
`
const FRAG_BODY = `
if (uFadeOn > 0.5) {
  vec3 toP = uFadePlayer - uFadeCam;
  float tP = length(toP);
  vec3 dir = toP / tP;
  float t = dot(vFadeWorld - uFadeCam, dir);
  // 在玩家前方（靠鏡頭）越多越透明；高度 1.1 以下（地面、貓咪高度）不處理
  float front = smoothstep(1.5, 5.0, tP - t);
  float high = smoothstep(1.0, 1.6, vFadeWorld.y);
  // 只淡出擋在貓咪視線附近的東西（離鏡頭→玩家連線太遠的不用淡出）
  float perp = length((vFadeWorld - uFadeCam) - dir * t);
  float near = 1.0 - smoothstep(1.02, 1.86, perp);
  float a = front * high * near * 0.75;
  if (a > fadeBayer(gl_FragCoord.xy)) discard;
}
`

export function applyOcclusionFade(mat: THREE.Material) {
  if (mat.userData.fadePatched) return
  mat.userData.fadePatched = true
  const prev = mat.onBeforeCompile
  mat.onBeforeCompile = (shader, renderer) => {
    prev?.call(mat, shader, renderer)
    Object.assign(shader.uniforms, fadeUniforms)
    shader.vertexShader = VERT_HEAD + shader.vertexShader.replace(
      '#include <project_vertex>',
      '#include <project_vertex>\nvFadeWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;',
    )
    shader.fragmentShader = FRAG_HEAD + shader.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n' + FRAG_BODY)
  }
  const key = mat.customProgramCacheKey?.bind(mat)
  mat.customProgramCacheKey = () => (key ? key() : '') + '|fade'
  mat.needsUpdate = true
}

import * as THREE from "three";

// Keep façades in the voxel draw call. World coordinates line up adjacent
// chunks, and derivative filtering fades the smallest details at atlas scale.
export function cityMaterial(night: { value: number }) {
  const material = new THREE.MeshLambertMaterial({ vertexColors: true });
  material.onBeforeCompile = shader => {
    shader.uniforms.uNight = night;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>
        attribute vec3 aGlow;
        varying vec3 vGlow, vCity;`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>
        vGlow = aGlow;
        vCity = (modelMatrix * vec4(transformed, 1.0)).xyz;`);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>
        uniform float uNight;
        varying vec3 vGlow, vCity;`)
      .replace("#include <color_fragment>", `#include <color_fragment>
        vec2 bay = vec2((vCity.x + vCity.z) / 3.2, (vCity.y - 1.6) / 3.1);
        vec2 span = max(fwidth(bay), vec2(.002));
        float clarity = 1. - smoothstep(.16, .60, max(span.x, span.y));
        if (vCity.y > 1.61 && vGlow.r > .01) {
          vec2 offset = abs(fract(bay) - .5);
          vec2 edge = 1. - smoothstep(vec2(.29,.26)-span, vec2(.29,.26)+span, offset);
          float glass = edge.x * edge.y;
          float tint = fract(sin(dot(floor(bay), vec2(3.83,87.4))) * 1278.5);
          vec3 pane = mix(vec3(.015,.044,.07), vec3(.16,.33,.41), fract(bay.y)*(.45+.55*tint));
          float frame = 1. - smoothstep(.01,.01+span.x,offset.x);
          diffuseColor.rgb *= mix(.64, 1., smoothstep(1.6,4.6,vCity.y));
          diffuseColor.rgb = mix(diffuseColor.rgb, pane + .19*frame, clarity * glass);
          totalEmissiveRadiance += vGlow * uNight * mix(.10, glass*(1.-frame)*(.32+tint), clarity);
        } else if (vCity.y < 1.61) {
          diffuseColor.rgb *= .95 + .1*fract(dot(floor(vCity.xz / 4.), vec2(.34,.71)));
          totalEmissiveRadiance += vGlow * uNight;
        }`);
  };
  return material;
}

// The sun follows the player. Avoid re-rendering the whole city into the
// shadow map on every frame, especially while new chunks are streaming.
export function shadowUpdates(renderer: THREE.WebGLRenderer, sun: THREE.DirectionalLight) {
  renderer.shadowMap.autoUpdate = false;
  const previous = new THREE.Vector3(Infinity, 0, 0);
  let last = -Infinity;
  let dirty = true;
  return (now: number, changed: boolean) => {
    dirty ||= changed;
    if (now - last < 240 || (!dirty && previous.distanceToSquared(sun.position) < 18 ** 2)) return;
    previous.copy(sun.position);
    renderer.shadowMap.needsUpdate = true;
    last = now;
    dirty = false;
  };
}

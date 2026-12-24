 // Temporarily cut a view corridor through opaque foreground surfaces.
 // Material changes are shared by merged meshes, so only obstructing fragments disappear.
export function createDroneVisibility(scene, THREE) {
  const uniforms = {
    droneViewEnabled: { value: 0 },
    droneViewEye: { value: new THREE.Vector3() },
    droneViewFocus: { value: new THREE.Vector3() },
    droneViewRadius: { value: 2 }
  };
  const patched = new WeakSet();
  function prepare() {
    scene.traverse(object => {
      if (!object.isMesh) return;
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      for (const material of materials) {
        if (!material || patched.has(material) || material.transparent ||
          !(material.isMeshStandardMaterial || material.isMeshBasicMaterial ||
            material.isMeshPhongMaterial || material.isMeshLambertMaterial)) continue;
        const previous = material.onBeforeCompile;
        const cacheKey = material.customProgramCacheKey();
        material.onBeforeCompile = function(shader, renderer) {
          previous.call(this, shader, renderer);
          Object.assign(shader.uniforms, uniforms);
          shader.vertexShader = shader.vertexShader
            .replace('#include <common>', '#include <common>\nvarying vec3 vDroneWorld;')
            .replace('#include <project_vertex>', `#include <project_vertex>
              vec4 droneWorld = vec4(transformed, 1.0);
              #ifdef USE_BATCHING
                droneWorld = batchingMatrix * droneWorld;
              #endif
              #ifdef USE_INSTANCING
                droneWorld = instanceMatrix * droneWorld;
              #endif
              vDroneWorld = (modelMatrix * droneWorld).xyz;`);
          shader.fragmentShader = shader.fragmentShader
            .replace('#include <common>', `#include <common>
              varying vec3 vDroneWorld;
              uniform float droneViewEnabled;
              uniform vec3 droneViewEye;
              uniform vec3 droneViewFocus;
              uniform float droneViewRadius;`)
            .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
              if (droneViewEnabled > 0.5) {
                vec3 axis = droneViewFocus - droneViewEye;
                float dist = length(axis);
                if (dist > 0.1) {
                  vec3 dir = axis / dist;
                  vec3 rel = vDroneWorld - droneViewEye;
                  float depth = dot(rel, dir);
                  float margin = min(dist * 0.65, max(1.0, droneViewRadius * 0.65));
                  float radius = mix(0.25, droneViewRadius, clamp(depth / dist, 0.0, 1.0));
                  if (depth > 0.0 && depth < dist - margin &&
                      vDroneWorld.y > droneViewFocus.y - max(1.6, droneViewRadius * 0.65) &&
                      length(rel - dir * depth) < radius) discard;
                }
              }`);
        };
        material.customProgramCacheKey = () => cacheKey + '|drone-view-v1';
        material.needsUpdate = true;
        patched.add(material);
      }
    });
  }
  return {
    start() { prepare(); uniforms.droneViewEnabled.value = 1; },
    update(eye, focus, radius) {
      uniforms.droneViewEye.value.copy(eye);
      uniforms.droneViewFocus.value.copy(focus);
      uniforms.droneViewRadius.value = radius;
    },
    stop() { uniforms.droneViewEnabled.value = 0; }
  };
}

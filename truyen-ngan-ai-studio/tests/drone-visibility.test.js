const test = require('node:test');
const assert = require('node:assert/strict');

test('foreground corridor is enabled only during a flight', async () => {
  const { createDroneVisibility } = await import('../public/drone-visibility.mjs');
  class Vector3 {
    constructor(x = 0, y = 0, z = 0) { Object.assign(this, { x, y, z }); }
    copy(v) { Object.assign(this, v); return this; }
  }
  const material = {
    isMeshStandardMaterial: true,
    onBeforeCompile() {},
    customProgramCacheKey() { return 'original'; }
  };
  const scene = { traverse(fn) { fn({ isMesh: true, material }); } };
  const visibility = createDroneVisibility(scene, { Vector3 });
  visibility.start();
  const shader = {
    uniforms: {},
    vertexShader: '#include <common>\n#include <project_vertex>',
    fragmentShader: '#include <common>\n#include <clipping_planes_fragment>'
  };
  material.onBeforeCompile(shader, null);
  assert.match(shader.vertexShader, /vDroneWorld/);
  assert.match(shader.fragmentShader, /discard/);
  assert.equal(shader.uniforms.droneViewEnabled.value, 1);
  visibility.update(new Vector3(1, 2, 3), new Vector3(4, 5, 6), 3);
  assert.equal(shader.uniforms.droneViewEye.value.x, 1);
  assert.equal(shader.uniforms.droneViewRadius.value, 3);
  visibility.stop();
  assert.equal(shader.uniforms.droneViewEnabled.value, 0);
  visibility.start();
  assert.equal(shader.uniforms.droneViewEnabled.value, 1);
});

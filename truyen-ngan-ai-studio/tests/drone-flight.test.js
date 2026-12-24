const test = require('node:test');
const assert = require('node:assert/strict');

test('drone route closes and covers all three floors', async () => {
  const { DRONE_WAYPOINTS, DRONE_DURATION } = await import('../public/drone-flight.mjs');
  assert.ok(DRONE_DURATION > 0);
  assert.deepEqual(DRONE_WAYPOINTS[0].position, DRONE_WAYPOINTS.at(-1).position);
  assert.deepEqual(DRONE_WAYPOINTS[0].target, DRONE_WAYPOINTS.at(-1).target);
  for (const floor of ['floor1', 'floor2', 'floor3', 'all']) {
    assert.ok(DRONE_WAYPOINTS.some(point => point.floor === floor));
  }
  for (const point of DRONE_WAYPOINTS) {
    assert.equal(point.position.length, 3);
    assert.equal(point.target.length, 3);
    assert.ok([...point.position, ...point.target].every(Number.isFinite));
    assert.ok(point.position[1] > point.target[1], `Camera must look down toward ${point.label}`);
    assert.ok(point.radius > 0 && Number.isFinite(point.radius));
    assert.ok(Math.hypot(...point.position.map((v, i) => v - point.target[i])) > 2);
  }
});

test('flight progress is bounded', async () => {
  const { DRONE_DURATION, droneProgress } = await import('../public/drone-flight.mjs');
  assert.equal(droneProgress(-1), 0);
  assert.equal(droneProgress(DRONE_DURATION / 2), 0.5);
  assert.equal(droneProgress(DRONE_DURATION + 1), 1);
});

test('two-minute vlog includes opening and closing fades', async () => {
  const { DRONE_DURATION, droneProgress, droneTitleFrame } = await import('../public/drone-flight.mjs');
  assert.equal(DRONE_DURATION, 120);
  assert.equal(droneProgress(1), 0);
  assert.equal(droneProgress(119), 1);
  assert.equal(droneTitleFrame(0).blackOpacity, 1);
  assert.equal(droneTitleFrame(3).titleOpacity, 1);
  assert.equal(droneTitleFrame(60).titleOpacity, 0);
  assert.equal(droneTitleFrame(117).titleOpacity, 1);
  assert.equal(droneTitleFrame(120).blackOpacity, 1);
  assert.ok(droneTitleFrame(1).blackOpacity > 0 && droneTitleFrame(1).blackOpacity < 1);
  assert.ok(droneTitleFrame(119).blackOpacity > 0 && droneTitleFrame(119).blackOpacity < 1);
});

test('every waypoint has a non-empty scene label', async () => {
  const { DRONE_WAYPOINTS } = await import('../public/drone-flight.mjs');
  for (const point of DRONE_WAYPOINTS) {
    assert.ok(typeof point.label === 'string' && point.label.trim().length > 0);
  }
});

test('no waypoint position falls inside the restroom zone (must be skipped)', async () => {
  const { DRONE_WAYPOINTS, isInRestroomZone } = await import('../public/drone-flight.mjs');
  for (const point of DRONE_WAYPOINTS) {
    assert.ok(!isInRestroomZone(point.position), `Waypoint ${point.label} is inside restroom zone: ${JSON.stringify(point.position)}`);
  }
});

test('drone route includes elevator waypoints (elevator zone at z = HQ_OZ - 3.6 = -10.6)', async () => {
  const { DRONE_WAYPOINTS } = await import('../public/drone-flight.mjs');
  const hasElevator = DRONE_WAYPOINTS.some(p =>
    p.position[2] >= -11.5 && p.position[2] <= -9.5 &&
    p.position[0] >= 16 && p.position[0] <= 23
  );
  assert.ok(hasElevator, 'Expected at least one waypoint aimed at the elevator zone');
});

test('drone covers metro station zone (z around 37.5)', async () => {
  const { DRONE_WAYPOINTS } = await import('../public/drone-flight.mjs');
  const hasMetro = DRONE_WAYPOINTS.some(p =>
    p.position[2] >= 30 && p.position[2] <= 45 &&
    Math.abs(p.position[0]) <= 25
  );
  assert.ok(hasMetro, 'Expected at least one waypoint covering the metro station');
});

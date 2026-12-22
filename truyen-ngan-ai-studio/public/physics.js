import * as THREE from 'three';

/**
 * Trường gió khí động học 3D thay đổi theo không gian, độ cao và thời gian.
 */
export class WindField {
  constructor() {
    this.baseDir = new THREE.Vector2(0.92, 0.38).normalize();
    this.gustImpulse = 0;
    this.gustTimer = 0;
    this._sampleOut = { vx: 0, vy: 0, vz: 0 };
  }

  /** Tạo một đợt gió giật mạnh tạm thời trong vài giây. */
  triggerGust(strength = 8.5, duration = 4.0) {
    this.gustImpulse = Math.max(this.gustImpulse, strength);
    this.gustTimer = Math.max(this.gustTimer, duration);
  }

  /** Cập nhật suy giảm xung lực gió giật theo thời gian thực. */
  step(dt) {
    if (this.gustTimer > 0) {
      this.gustTimer = Math.max(0, this.gustTimer - dt);
      if (this.gustTimer === 0) this.gustImpulse = 0;
    } else if (this.gustImpulse > 0) {
      this.gustImpulse *= Math.exp(-2.2 * dt);
      if (this.gustImpulse < 0.05) this.gustImpulse = 0;
    }
  }

  /** Lấy vector vận tốc gió (m/s) tại tọa độ (x, y, z) ở thời điểm t (tái sử dụng out tránh cấp phát). */
  sample(x, y, z, t, windMix = 0.15, out = this._sampleOut) {
    const yClamped = y > 0 ? y : 0;
    const hf = yClamped * 0.12;
    const heightFactor = 0.65 + (hf > 1.6 ? 1.6 : hf);
    const wave =
      Math.sin(t * 1.45 - x * 0.07 + z * 0.04) * 0.55 +
      Math.cos(t * 2.35 + x * 0.03 - z * 0.09) * 0.3;
    const gust = this.gustTimer > 0 ? this.gustImpulse : 0;
    const baseSpeed = (1.1 + windMix * 6.8 + gust) * heightFactor;
    const rawSpeed = baseSpeed * (1 + wave * 0.42);
    const speed = rawSpeed > 0.2 ? rawSpeed : 0.2;
    const swirl = Math.sin(t * 1.9 + z * 0.12) * (0.25 + windMix * 0.5);
    out.vx = this.baseDir.x * speed - this.baseDir.y * swirl;
    out.vy = Math.sin(t * 2.8 + x * 0.15) * (0.12 + windMix * 0.35);
    out.vz = this.baseDir.y * speed + this.baseDir.x * swirl;
    return out;
  }
}

/**
 * Bộ giải lò xo - giảm chấn bậc 2 (F = k*(target - x) - c*v) cho chuyển động cơ khí mượt thực tế.
 */
export class SpringDamper {
  constructor({ stiffness = 54, damping = 9.5, mass = 1.0, value = 0, target = 0 } = {}) {
    this.stiffness = stiffness;
    this.damping = damping;
    this.mass = mass;
    this.value = value;
    this.target = target;
    this.velocity = 0;
  }

  setTarget(t) {
    this.target = t;
  }

  impulse(dv) {
    this.velocity += dv;
  }

  step(dt) {
    const steps = dt > 0.02 ? 2 : 1;
    const h = dt / steps;
    for (let i = 0; i < steps; i++) {
      const force = this.stiffness * (this.target - this.value) - this.damping * this.velocity;
      const accel = force / this.mass;
      this.velocity += accel * h;
      this.value += this.velocity * h;
    }
    return this.value;
  }
}

/**
 * Thực thể vật rắn (Rigid Body) hỗ trợ trọng lực, ma sát, nảy đàn hồi, lực cản gió & lực đẩy Ác-si-mét.
 */
export class RigidBody {
  constructor({
    id,
    mesh,
    shape = 'sphere',
    radius = 0.4,
    halfExtents = null,
    mass = 1.8,
    restitution = 0.68,
    friction = 0.45,
    linearDrag = 0.18,
    angularDrag = 0.32,
    buoyancy = 2.1,
    windArea = 0.35,
    position = new THREE.Vector3(0, 2, 0),
    velocity = new THREE.Vector3()
  }) {
    this.id = id;
    this.mesh = mesh;
    this.shape = shape;
    this.radius = radius;
    this.halfExtents = halfExtents || new THREE.Vector3(radius, radius, radius);
    this.mass = Math.max(0.05, mass);
    this.invMass = 1 / this.mass;
    this.restitution = restitution;
    this.friction = friction;
    this.linearDrag = linearDrag;
    this.angularDrag = angularDrag;
    this.buoyancy = buoyancy;
    this.windArea = windArea;
    this.position = position.clone();
    this.velocity = velocity.clone();
    this.angularVelocity = new THREE.Vector3();
    this.inWater = false;
    this.onGround = false;
    this.wasSubmerged = false;
    this.mesh.position.copy(this.position);
  }

  /** Tác động xung lực tức thời (kg·m/s) và tùy chọn xoáy góc lên vật thể. */
  applyImpulse(ix, iy, iz, spinX = 0, spinY = 0, spinZ = 0) {
    this.velocity.x += ix * this.invMass;
    this.velocity.y += iy * this.invMass;
    this.velocity.z += iz * this.invMass;
    this.angularVelocity.x += spinX;
    this.angularVelocity.y += spinY;
    this.angularVelocity.z += spinZ;
    this.onGround = false;
  }
}

const _tmpAxis = new THREE.Vector3();
const _tmpQuat = new THREE.Quaternion();

/**
 * Thế giới vật lý 3D thời gian thực: va chạm AABB/Trụ/Vật-Vật, nổi trên mặt nước,
 * trường gió, lò xo giảm chấn xe cộ/công trình và đạn đạo hạt.
 */
export class PhysicsWorld {
  constructor({ gravity = -9.81, substeps = 2 } = {}) {
    this.gravity = gravity;
    this.substeps = substeps;
    this.wind = new WindField();
    this._windSample = { vx: 0, vy: 0, vz: 0 };
    this.bodies = [];
    this.staticBoxes = [];
    this.staticCylinders = [];
    this.waterZones = [];
    this.kinematicActors = [];
    this.onWaterImpact = null;
    this.contactCount = 0;
  }

  addStaticBox(minX, maxX, minY, maxY, minZ, maxZ, tag = 'wall') {
    this.staticBoxes.push({ minX, maxX, minY, maxY, minZ, maxZ, tag });
  }

  addStaticCylinder(x, z, minY, maxY, radius, tag = 'pillar') {
    this.staticCylinders.push({ x, z, minY, maxY, radius, tag });
  }

  addWaterZone(minX, maxX, minZ, maxZ, surfaceY = 0.14, depth = 0.65) {
    this.waterZones.push({ minX, maxX, minZ, maxZ, surfaceY, depth });
  }

  addBody(body) {
    this.bodies.push(body);
    return body;
  }

  /** Cập nhật một bước mô phỏng vật lý hoàn chỉnh (đã chia bước con để ổn định). */
  step(dt, t, windMix = 0.15) {
    this.wind.step(dt);
    this.contactCount = 0;
    const h = dt / this.substeps;

    for (let s = 0; s < this.substeps; s++) {
      this._stepBodies(h, t, windMix);
      this._resolveBodyCollisions();
    }

    const bodies = this.bodies;
    const nBodies = bodies.length;
    for (let i = 0; i < nBodies; i++) {
      const b = bodies[i];
      b.mesh.position.copy(b.position);
      const av = b.angularVelocity;
      const angSq = av.x * av.x + av.y * av.y + av.z * av.z;
      if (angSq > 4e-6) {
        const angSpeed = Math.sqrt(angSq);
        const invAng = 1 / angSpeed;
        _tmpAxis.set(av.x * invAng, av.y * invAng, av.z * invAng);
        _tmpQuat.setFromAxisAngle(_tmpAxis, angSpeed * dt);
        b.mesh.quaternion.premultiply(_tmpQuat).normalize();
      }
    }
  }

  _stepBodies(h, t, windMix) {
    const bodies = this.bodies;
    const nBodies = bodies.length;
    const staticBoxes = this.staticBoxes;
    const nBoxes = staticBoxes.length;
    const staticCylinders = this.staticCylinders;
    const nCyls = staticCylinders.length;
    const waterZones = this.waterZones;
    const nWater = waterZones.length;
    const kinematicActors = this.kinematicActors;
    const nKin = kinematicActors.length;
    const g = this.gravity;
    const gAbs = g < 0 ? -g : g;
    const gustActive = this.wind.gustTimer > 0 && this.wind.gustImpulse > 0.05;
    const calmWind = windMix < 0.3 && !gustActive;

    for (let i = 0; i < nBodies; i++) {
      const b = bodies[i];
      const halfY = b.shape === 'sphere' ? b.radius : b.halfExtents.y;
      const rXZ = b.shape === 'sphere'
        ? b.radius
        : (b.halfExtents.x > b.halfExtents.z ? b.halfExtents.x : b.halfExtents.z);

      const vel = b.velocity;
      const av = b.angularVelocity;
      const speedSq = vel.x * vel.x + vel.y * vel.y + vel.z * vel.z;
      const angSq = av.x * av.x + av.y * av.y + av.z * av.z;

      // Bỏ qua tích phân nặng cho vật rắn đã đứng yên trên mặt đất khi gió nhẹ, nhưng vẫn kiểm tra đá bóng từ nhân sự
      if (b.onGround && !b.inWater && speedSq < 1e-4 && angSq < 1e-4 && calmWind) {
        if (nKin > 0) {
          for (let ki = 0; ki < nKin; ki++) {
            const act = kinematicActors[ki];
            const dy = b.position.y - act.y;
            if (dy > 2.0 || dy < -2.0) continue;
            const minDist = rXZ + act.radius;
            const dx = b.position.x - act.x;
            if (dx >= minDist || dx <= -minDist) continue;
            const dz = b.position.z - act.z;
            if (dz >= minDist || dz <= -minDist) continue;
            const distSq = dx * dx + dz * dz;
            if (distSq < minDist * minDist && distSq > 1e-5) {
              this.contactCount++;
              const dist = Math.sqrt(distSq);
              const invD = 1 / dist;
              const nx = dx * invD;
              const nz = dz * invD;
              b.position.x += nx * (minDist - dist);
              b.position.z += nz * (minDist - dist);
              const kickRaw = 2.2 + act.speed * 0.9;
              const kickPower = kickRaw < 7.5 ? kickRaw : 7.5;
              vel.x = nx * kickPower + act.vx * 0.5;
              const jumpY = 1.4 + Math.random() * 1.1;
              if (vel.y < jumpY) vel.y = jumpY;
              vel.z = nz * kickPower + act.vz * 0.5;
              b.onGround = false;
            }
          }
        }
        continue;
      }

      // 1. Trọng lực & lực cản khí động học theo trường gió
      const w = this.wind.sample(b.position.x, b.position.y, b.position.z, t, windMix, this._windSample);
      const relVx = w.vx - vel.x;
      const relVz = w.vz - vel.z;
      const windForceScale = 0.28 * b.windArea;

      let fy = g * b.mass;
      let fx = relVx * (relVx < 0 ? -relVx : relVx) * windForceScale;
      let fz = relVz * (relVz < 0 ? -relVz : relVz) * windForceScale;

      // 2. Kiểm tra vùng nước & tính lực đẩy Ác-si-mét + sóng nhấp nhô
      let water = null;
      const px0 = b.position.x;
      const pz0 = b.position.z;
      for (let wi = 0; wi < nWater; wi++) {
        const wz = waterZones[wi];
        if (px0 >= wz.minX && px0 <= wz.maxX && pz0 >= wz.minZ && pz0 <= wz.maxZ) {
          water = wz;
          break;
        }
      }

      const bottomY = b.position.y - halfY;
      b.inWater = false;
      if (water && bottomY < water.surfaceY) {
        b.inWater = true;
        const rawSub = (water.surfaceY - bottomY) / (halfY * 2);
        const submerged = rawSub <= 0 ? 0 : (rawSub >= 1 ? 1 : rawSub);
        const waveBoost = Math.sin(t * 2.8 + px0 * 1.4 + pz0) * 0.4;
        fy += gAbs * b.mass * b.buoyancy * submerged + waveBoost;
        // Lực cản chất lỏng nhớt
        const dragBase = b.mass * submerged;
        fx -= vel.x * 4.2 * dragBase;
        fy -= vel.y * 5.2 * dragBase;
        fz -= vel.z * 4.2 * dragBase;
        const waterAngDamp = 1 - 3.0 * h;
        av.multiplyScalar(waterAngDamp > 0 ? waterAngDamp : 0);

        if (!b.wasSubmerged && vel.y < -1.1 && this.onWaterImpact) {
          this.onWaterImpact(px0, water.surfaceY + 0.02, pz0, -vel.y);
        }
        b.wasSubmerged = true;
      } else {
        b.wasSubmerged = false;
      }

      // 3. Tích phân Semi-Implicit Euler
      const invMassH = b.invMass * h;
      vel.x += fx * invMassH;
      vel.y += fy * invMassH;
      vel.z += fz * invMassH;

      const airDamp = Math.exp(-b.linearDrag * h);
      vel.multiplyScalar(airDamp);
      av.multiplyScalar(Math.exp(-b.angularDrag * h));

      b.position.x += vel.x * h;
      b.position.y += vel.y * h;
      b.position.z += vel.z * h;

      // 4. Va chạm mặt đất / đáy hồ
      const floorY = water ? water.surfaceY - water.depth : 0;
      b.onGround = false;
      if (b.position.y - halfY < floorY) {
        b.position.y = floorY + halfY;
        if (vel.y < -0.55) {
          vel.y = -vel.y * (water ? 0.25 : b.restitution);
        } else {
          vel.y = 0;
          b.onGround = true;
        }
        const groundFric = Math.exp(-b.friction * (water ? 6 : 4.5) * h);
        vel.x *= groundFric;
        vel.z *= groundFric;
        // Lăn khớp vận tốc tiếp xúc (v = ω × r)
        if (b.shape === 'sphere') {
          const invR = 1 / b.radius;
          av.x = vel.z * invR;
          av.z = -vel.x * invR;
        }
      }

      // 5. Va chạm hộp vật cản tĩnh (Tòa nhà, Chốt bảo vệ, Gazebo, Tường rào)
      const rXZSq = rXZ * rXZ;
      for (let bi = 0; bi < nBoxes; bi++) {
        const box = staticBoxes[bi];
        if (b.position.y + halfY <= box.minY || b.position.y - halfY >= box.maxY) continue;
        if (b.position.x + rXZ <= box.minX || b.position.x - rXZ >= box.maxX ||
            b.position.z + rXZ <= box.minZ || b.position.z - rXZ >= box.maxZ) continue;
        const cx = b.position.x < box.minX ? box.minX : (b.position.x > box.maxX ? box.maxX : b.position.x);
        const cz = b.position.z < box.minZ ? box.minZ : (b.position.z > box.maxZ ? box.maxZ : b.position.z);
        const dx = b.position.x - cx;
        const dz = b.position.z - cz;
        const distSq = dx * dx + dz * dz;
        if (distSq < rXZSq) {
          this.contactCount++;
          let nx = 0, nz = 0, pen = 0;
          if (distSq > 1e-6) {
            const dist = Math.sqrt(distSq);
            const invD = 1 / dist;
            nx = dx * invD;
            nz = dz * invD;
            pen = rXZ - dist;
          } else {
            const left = Math.abs(b.position.x - box.minX);
            const right = Math.abs(box.maxX - b.position.x);
            const front = Math.abs(box.maxZ - b.position.z);
            const back = Math.abs(b.position.z - box.minZ);
            const minSide = Math.min(left, right, front, back);
            if (minSide === left) { nx = -1; pen = left + rXZ; }
            else if (minSide === right) { nx = 1; pen = right + rXZ; }
            else if (minSide === back) { nz = -1; pen = back + rXZ; }
            else { nz = 1; pen = front + rXZ; }
          }
          b.position.x += nx * pen;
          b.position.z += nz * pen;
          const vn = vel.x * nx + vel.z * nz;
          if (vn < 0) {
            const j = -(1 + b.restitution) * vn;
            vel.x += nx * j;
            vel.z += nz * j;
            av.y += (nx * vel.z - nz * vel.x) * 0.4;
          }
        }
      }

      // 6. Va chạm trụ tròn (Thân cây, Cột cờ, Cột V sảnh đón)
      for (let ci = 0; ci < nCyls; ci++) {
        const cyl = staticCylinders[ci];
        if (b.position.y + halfY <= cyl.minY || b.position.y - halfY >= cyl.maxY) continue;
        const minDist = rXZ + cyl.radius;
        const dx = b.position.x - cyl.x;
        if (dx >= minDist || dx <= -minDist) continue;
        const dz = b.position.z - cyl.z;
        if (dz >= minDist || dz <= -minDist) continue;
        const distSq = dx * dx + dz * dz;
        if (distSq < minDist * minDist && distSq > 1e-6) {
          this.contactCount++;
          const dist = Math.sqrt(distSq);
          const invD = 1 / dist;
          const nx = dx * invD;
          const nz = dz * invD;
          const pen = minDist - dist;
          b.position.x += nx * pen;
          b.position.z += nz * pen;
          const vn = vel.x * nx + vel.z * nz;
          if (vn < 0) {
            const j = -(1 + b.restitution) * vn;
            vel.x += nx * j;
            vel.z += nz * j;
          }
        }
      }

      // 7. Va chạm nhẹ & đá bóng bởi nhân sự đang đi bộ hoặc xe cộ di chuyển
      for (let ki = 0; ki < nKin; ki++) {
        const act = kinematicActors[ki];
        const dy = b.position.y - act.y;
        if (dy > 2.0 || dy < -2.0) continue;
        const minDist = rXZ + act.radius;
        const dx = b.position.x - act.x;
        if (dx >= minDist || dx <= -minDist) continue;
        const dz = b.position.z - act.z;
        if (dz >= minDist || dz <= -minDist) continue;
        const distSq = dx * dx + dz * dz;
        if (distSq < minDist * minDist && distSq > 1e-5) {
          this.contactCount++;
          const dist = Math.sqrt(distSq);
          const invD = 1 / dist;
          const nx = dx * invD;
          const nz = dz * invD;
          b.position.x += nx * (minDist - dist);
          b.position.z += nz * (minDist - dist);
          const kickRaw = 2.2 + act.speed * 0.9;
          const kickPower = kickRaw < 7.5 ? kickRaw : 7.5;
          vel.x = nx * kickPower + act.vx * 0.5;
          const jumpY = 1.4 + Math.random() * 1.1;
          if (vel.y < jumpY) vel.y = jumpY;
          vel.z = nz * kickPower + act.vz * 0.5;
          b.onGround = false;
        }
      }

      // 8. Giới hạn ranh giới khuôn viên (trừ cổng chính mở rộng x = -6.8..6.8)
      if (b.position.x - rXZ < -39.4) { b.position.x = -39.4 + rXZ; vel.x = Math.abs(vel.x) * b.restitution; }
      if (b.position.x + rXZ > 39.4) { b.position.x = 39.4 - rXZ; vel.x = -Math.abs(vel.x) * b.restitution; }
      if (b.position.z - rXZ < -29.4) { b.position.z = -29.4 + rXZ; vel.z = Math.abs(vel.z) * b.restitution; }
      if (b.position.z + rXZ > 23.4 && (b.position.x > 6.6 || b.position.x < -6.6)) {
        b.position.z = 23.4 - rXZ;
        vel.z = -Math.abs(vel.z) * b.restitution;
      } else if (b.position.z + rXZ > 36.0) {
        b.position.z = 36.0 - rXZ;
        vel.z = -Math.abs(vel.z) * b.restitution;
      }
    }
  }

  _resolveBodyCollisions() {
    const bodies = this.bodies;
    const n = bodies.length;
    for (let i = 0; i < n; i++) {
      const a = bodies[i];
      for (let j = i + 1; j < n; j++) {
        const b = bodies[j];
        const rSum = a.radius + b.radius;
        const dx = b.position.x - a.position.x;
        if (dx >= rSum || dx <= -rSum) continue;
        const dz = b.position.z - a.position.z;
        if (dz >= rSum || dz <= -rSum) continue;
        const dy = b.position.y - a.position.y;
        if (dy >= rSum || dy <= -rSum) continue;
        const distSq = dx * dx + dy * dy + dz * dz;
        if (distSq >= rSum * rSum || distSq < 1e-6) continue;

        this.contactCount++;
        const dist = Math.sqrt(distSq);
        const invD = 1 / dist;
        const nx = dx * invD;
        const ny = dy * invD;
        const nz = dz * invD;
        const pen = rSum - dist;
        const totalInvMass = a.invMass + b.invMass;
        const corr = pen / totalInvMass;

        a.position.x -= nx * corr * a.invMass;
        a.position.y -= ny * corr * a.invMass;
        a.position.z -= nz * corr * a.invMass;
        b.position.x += nx * corr * b.invMass;
        b.position.y += ny * corr * b.invMass;
        b.position.z += nz * corr * b.invMass;

        const rvx = b.velocity.x - a.velocity.x;
        const rvy = b.velocity.y - a.velocity.y;
        const rvz = b.velocity.z - a.velocity.z;
        const velAlongNormal = rvx * nx + rvy * ny + rvz * nz;
        if (velAlongNormal > 0) continue;

        const e = a.restitution < b.restitution ? a.restitution : b.restitution;
        const jImp = -(1 + e) * velAlongNormal / totalInvMass;
        a.velocity.x -= jImp * a.invMass * nx;
        a.velocity.y -= jImp * a.invMass * ny;
        a.velocity.z -= jImp * a.invMass * nz;
        b.velocity.x += jImp * b.invMass * nx;
        b.velocity.y += jImp * b.invMass * ny;
        b.velocity.z += jImp * b.invMass * nz;
        a.onGround = false;
        b.onGround = false;
      }
    }
  }
}

/**
 * Bộ giải hệ thống giảm xóc lò xo - giảm chấn cho khung gầm xe (chúi mũi khi phanh, nhún khi tăng tốc).
 */
export class VehicleSuspension {
  constructor() {
    this.pitchSpring = new SpringDamper({ stiffness: 62, damping: 9.2, mass: 1.0 });
    this.heaveSpring = new SpringDamper({ stiffness: 95, damping: 12.0, mass: 1.0 });
    this.prevSpeed = 0;
    this._out = { pitch: 0, heave: 0 };
  }

  step(curSpeed, isMoving, phase, dt) {
    const invDt = dt > 0.008 ? (1 / dt) : 125;
    const accel = (curSpeed - this.prevSpeed) * invDt;
    this.prevSpeed = curSpeed;
    // Phanh gấp làm chúi đầu xe về trước; tăng tốc làm ngẩng nhẹ
    let targetPitch = -accel * 0.0045;
    if (targetPitch < -0.055) targetPitch = -0.055;
    else if (targetPitch > 0.045) targetPitch = 0.045;
    let roadBump = 0;
    if (isMoving) {
      const spdFactor = curSpeed * 0.16666667;
      roadBump = Math.sin(phase * 2.2) * 0.012 * (spdFactor < 1 ? spdFactor : 1);
    }
    this.pitchSpring.target = targetPitch;
    this.heaveSpring.target = roadBump;
    this._out.pitch = this.pitchSpring.step(dt);
    this._out.heave = this.heaveSpring.step(dt);
    return this._out;
  }
}

let _lastTreeT = -1;
let _sinT21 = 0;
let _cosT21 = 1;

/**
 * Bộ giải dao động lò xo góc cho tán cây phản hồi trực tiếp theo mô-men gió.
 */
export class TreeCanopyPhysics {
  constructor(mesh, phase = 0) {
    this.mesh = mesh;
    this.phase = phase;
    this._sinPhase = Math.sin(phase);
    this._cosPhase = Math.cos(phase);
    this.sx = new SpringDamper({ stiffness: 18, damping: 2.8, mass: 1.0 });
    this.sz = new SpringDamper({ stiffness: 16, damping: 2.6, mass: 1.0 });
  }

  step(windVec, t, dt) {
    if (t !== _lastTreeT) {
      _lastTreeT = t;
      const a = t * 2.1;
      _sinT21 = Math.sin(a);
      _cosT21 = Math.cos(a);
    }
    const turb = (_sinT21 * this._cosPhase + _cosT21 * this._sinPhase) * 0.35 + 0.65;
    let tz = windVec.vx * 0.012 * turb;
    if (tz < -0.22) tz = -0.22;
    else if (tz > 0.22) tz = 0.22;
    let tx = windVec.vz * 0.01 * turb;
    if (tx < -0.18) tx = -0.18;
    else if (tx > 0.18) tx = 0.18;
    this.sz.target = tz;
    this.sx.target = tx;
    this.mesh.rotation.z = this.sz.step(dt);
    this.mesh.rotation.x = this.sx.step(dt);
  }
}

/**
 * Hệ thống hạt nước phun đạn đạo thực (trọng lực -9.81 m/s² + lực cản gió) và kích hoạt vòng sóng nước.
 */
export class BallisticFountain {
  constructor(drops, surfaceY = 0.08, onSplash = null) {
    this.drops = drops;
    this.surfaceY = surfaceY;
    this.onSplash = onSplash;
  }

  resetDrop(d) {
    d.x = d.ox;
    d.y = 0.24;
    d.z = d.oz;
    const hScale = 1.5 + Math.random() * 0.45;
    d.vxCur = d.vx * hScale;
    d.vyCur = 4.6 + Math.random() * 1.1;
    d.vzCur = d.vz * hScale;
  }

  step(dt, windVec, gravity = -9.81) {
    const drops = this.drops;
    const len = drops.length;
    const windDragDt = 0.65 * dt;
    const gravDt = gravity * dt;
    const wx = windVec.vx;
    const wz = windVec.vz;
    const surfaceY = this.surfaceY;
    const onSplash = this.onSplash;

    for (let i = 0; i < len; i++) {
      const d = drops[i];
      if (d.delay > 0) {
        d.delay -= dt;
        if (d.mesh.visible) d.mesh.visible = false;
        continue;
      }
      if (!d.mesh.visible) d.mesh.visible = true;
      d.vxCur += (wx - d.vxCur) * windDragDt;
      d.vzCur += (wz - d.vzCur) * windDragDt;
      d.vyCur += gravDt;

      d.x += d.vxCur * dt;
      d.y += d.vyCur * dt;
      d.z += d.vzCur * dt;

      if (d.y <= surfaceY) {
        if (onSplash && Math.random() < 0.35) {
          onSplash(d.x, surfaceY, d.z, d.vyCur < 0 ? -d.vyCur : d.vyCur);
        }
        this.resetDrop(d);
      }
      d.mesh.position.set(d.x, d.y, d.z);
    }
  }
}

import { droneTitleFrame } from './drone-flight.mjs';

// Draw titles into WebGL so the canvas recording includes them.
export function createDroneTitles(THREE) {
  const overlay = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 2);
  camera.position.z = 1;
  const black = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, depthTest: false, depthWrite: false, toneMapped: false })
  );
  black.renderOrder = 0;
  overlay.add(black);

  function makeTitle(eyebrow, title, subtitle) {
    const canvas = document.createElement('canvas');
    canvas.width = 1600;
    canvas.height = 900;
    const ctx = canvas.getContext('2d');
    const shade = ctx.createRadialGradient(800, 450, 70, 800, 450, 720);
    shade.addColorStop(0, 'rgba(5, 15, 28, 0.7)');
    shade.addColorStop(0.55, 'rgba(5, 15, 28, 0.38)');
    shade.addColorStop(1, 'rgba(5, 15, 28, 0)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, 1600, 900);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#7dd3fc';
    ctx.font = '600 24px "Segoe UI", sans-serif';
    ctx.fillText(eyebrow, 800, 350);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 68px "Segoe UI", sans-serif';
    ctx.fillText(title, 800, 435, 1350);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '400 30px "Segoe UI", sans-serif';
    ctx.fillText(subtitle, 800, 510, 1300);
    ctx.fillStyle = '#7dd3fc';
    ctx.fillRect(740, 560, 120, 3);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }
  const titles = {
    intro: makeTitle('DRONE VLOG · 3D', 'Truyện Ngắn AI Studio', 'Hành trình khám phá không gian 3D'),
    outro: makeTitle('DRONE VLOG · 3D', 'Cảm ơn đã theo dõi', 'Truyện Ngắn AI Studio')
  };
  const title = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.MeshBasicMaterial({ transparent: true, depthTest: false, depthWrite: false, toneMapped: false })
  );
  title.renderOrder = 1;
  overlay.add(title);
  let phase = null;
  return {
    render(renderer, elapsed) {
      const frame = droneTitleFrame(elapsed);
      if (frame.blackOpacity <= 0 && frame.titleOpacity <= 0) return;
      const size = renderer.getSize(new THREE.Vector2());
      const aspect = size.x / Math.max(1, size.y);
      const titleAspect = 16 / 9;
      title.scale.set(Math.min(1, titleAspect / aspect), Math.min(1, aspect / titleAspect), 1);
      black.material.opacity = frame.blackOpacity;
      black.visible = frame.blackOpacity > 0;
      title.visible = frame.titleOpacity > 0;
      title.material.opacity = frame.titleOpacity;
      if (frame.phase && phase !== frame.phase) {
        phase = frame.phase;
        title.material.map = titles[phase];
        title.material.needsUpdate = true;
      }
      const autoClear = renderer.autoClear;
      renderer.autoClear = false;
      try { renderer.render(overlay, camera); }
      finally { renderer.autoClear = autoClear; }
    }
  };
}

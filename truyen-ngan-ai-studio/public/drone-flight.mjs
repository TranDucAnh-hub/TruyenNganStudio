 // Cinematic review route. Coordinates are in the scene's world space.
export const DRONE_DURATION = 120;
export const DRONE_INTRO_SECONDS = 6;
export const DRONE_OUTRO_SECONDS = 6;
export const DRONE_WAYPOINTS = [
  { position: [62, 36, 64], target: [3, 3, 5], floor: 'all', radius: 5, label: 'Toàn cảnh dự án' },
  { position: [8, 7, 48], target: [0, 2, 30], floor: 'all', radius: 3, label: 'Đường phố và cổng công ty' },
  { position: [2, 5, 46], target: [0, 2, 37.5], floor: 'all', radius: 2.5, label: 'Ga tàu Văn Khê' },
  { position: [-25, 5, 43], target: [-14, 2, 38], floor: 'all', radius: 2, label: 'Cầu thang phía Tây ga' },
  { position: [25, 5, 43], target: [14, 2, 38], floor: 'all', radius: 2, label: 'Sân chờ phía Đông ga' },
  { position: [-10, 5, 35], target: [0, 2, 24], floor: 'all', radius: 2.5, label: 'Cổng chính công ty' },
  { position: [0, 3, 18], target: [0, 1.6, 3.5], floor: 'floor1', radius: 2, label: 'Sảnh Welcome tầng 1' },
  { position: [5, 5, -29], target: [0, 0.7, -32], floor: 'all', radius: 2, label: 'Hồ koi và sân vườn' },
  { position: [-20, 4, -29], target: [-10, 1.5, -29], floor: 'all', radius: 2, label: 'Giàn hoa Pergola và vườn Thiền' },
  { position: [57, 5, -26], target: [48, 2, -29], floor: 'all', radius: 2.5, label: 'Nhà xe thông minh' },
  { position: [58, 5, -17], target: [50, 1.8, -24], floor: 'all', radius: 2, label: 'Bãi xe và bảo vệ' },
  { position: [16, 3.5, -13], target: [20, 2, -10.6], floor: 'floor1', radius: 1.4, label: 'Giếng thang máy' },
  { position: [17, 7.2, -10.8], target: [21, 6, -10.6], floor: 'floor2', radius: 1.3, label: 'Hai buồng thang máy' },
  { position: [8, 3.1, 12], target: [0, 1.6, 1], floor: 'floor1', radius: 2, label: 'Không gian làm việc tầng 1' },
  { position: [-24, 7.4, -1], target: [-34.5, 6, -7], floor: 'floor2', radius: 2.2, label: 'Hội trường và hành lang cánh Tây' },
  { position: [-29, 11.5, -2], target: [-16, 10, -7], floor: 'floor3', radius: 2.5, label: 'Phòng họp và phòng ban tầng 3' },
  { position: [10, 16, 20], target: [0, 6, 0], floor: 'all', radius: 4, label: 'Mặt tiền trụ sở ba tầng' },
  { position: [0, 9, -25], target: [0, 5, -17.45], floor: 'all', radius: 3, label: 'Mặt sau trụ sở' },
  { position: [-43, 7, -17], target: [-30, 3, -7], floor: 'all', radius: 2.5, label: 'Văn phòng cánh Tây' },
  { position: [0, 6, 23], target: [0, 1.5, 12], floor: 'all', radius: 2.5, label: 'Kết nối ga và trụ sở' },
  { position: [38, 20, 42], target: [12, 3, 18], floor: 'all', radius: 4, label: 'Toàn cảnh sân từ phía Đông Bắc' },
  { position: [62, 36, 64], target: [3, 3, 5], floor: 'all', radius: 5, label: 'Kết thúc vòng bay' }
];

export function droneProgress(elapsedSeconds) {
  // Hold the opening and closing views briefly while the titles appear.
  return Math.max(0, Math.min(1, (elapsedSeconds - 2) / (DRONE_DURATION - 4)));
}

function smoothStep(start, end, value) {
  const t = Math.max(0, Math.min(1, (value - start) / (end - start)));
  return t * t * (3 - 2 * t);
}

export function droneTitleFrame(elapsedSeconds) {
  const t = Math.max(0, Math.min(DRONE_DURATION, elapsedSeconds));
  const intro = 1 - smoothStep(0, 2.5, t);
  const outro = smoothStep(DRONE_DURATION - 2.5, DRONE_DURATION, t);
  const phase = t < DRONE_INTRO_SECONDS ? 'intro' :
    t >= DRONE_DURATION - DRONE_OUTRO_SECONDS ? 'outro' : null;
  const phaseTime = phase === 'intro' ? t : t - (DRONE_DURATION - DRONE_OUTRO_SECONDS);
  const titleOpacity = phase ? smoothStep(0.6, 2, phaseTime) * (1 - smoothStep(3.8, 5.8, phaseTime)) : 0;
  return { blackOpacity: Math.max(intro, outro), titleOpacity, phase };
}

export function droneLabelAt(progress) {
  const lastIndex = DRONE_WAYPOINTS.length - 1;
  const idx = Math.min(Math.floor(Math.max(0, progress) * lastIndex), lastIndex);
  return DRONE_WAYPOINTS[idx]?.label || '';
}

// Positions inside the restroom footprint are avoided by the authored route.
export function isInRestroomZone(pos) {
  if (!Array.isArray(pos) || pos.length < 3) return false;
  const [x, , z] = pos;
  return x >= 17.45 && x <= 27.65 && z >= -4.8 && z <= 3.55;
}

export function droneFocusRadius(progress) {
  const count = DRONE_WAYPOINTS.length - 1;
  const t = Math.max(0, Math.min(1, progress)) * count;
  const i = Math.min(Math.floor(t), count - 1);
  const f = t - i;
  const smooth = f * f * (3 - 2 * f);
  return DRONE_WAYPOINTS[i].radius * (1 - smooth) + DRONE_WAYPOINTS[i + 1].radius * smooth;
}

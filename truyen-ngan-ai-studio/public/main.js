import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { DRONE_DURATION, DRONE_WAYPOINTS, droneProgress, droneLabelAt, droneFocusRadius } from './drone-flight.mjs';
import { createDroneVisibility } from './drone-visibility.mjs';
import { createDroneTitles } from './drone-titles.mjs';
import {
  PhysicsWorld, RigidBody, SpringDamper,
  VehicleSuspension, TreeCanopyPhysics, BallisticFountain
} from './physics.js';
import {
  generateSuspensefulStory,
  renderAI2DStoryFrame,
  drawSceneTransition,
  renderTransitionOverlay,
  STORY_SHOT_TYPES,
  ANIME_TRANSITIONS,
  STORY_EMOTIONS,
  STORY_ACTIONS,
  CAMERA_MOVES,
  loadPersistedStoriesState,
  savePersistedStoriesState,
  publishStoryToOfficialDB,
  fetchOfficialDatabase,
  exportStoryDraftToPdf
} from './story-engine.js';

// =========================================================================
// 1. CẤU TRÚC 3 TẦNG MỞ RỘNG (HQ DỜI LÙI SÂN BẮC HQ_OZ = -7m, CÁNH ĐÔNG MỞ RỘNG CHỨA 2 THANG MÁY + CẦU THANG ĐÔI + WC NAM/NỮ)
// =========================================================================
const HQ_OZ = -7.0;
const FLOOR2_Y = 4.6;
const FLOOR3_Y = 8.4;
const GATE_X = 0;
const GATE_Z = 24.0;
const LOBBY_X = 0;
const LOBBY_Z = 10.6 + HQ_OZ;
const ELEV1_X = 18.7;
const ELEV2_X = 21.1;
const ELEV_X = 19.9;
const ELEV_Z = HQ_OZ - 3.6;
const ELEV_WAIT_X = 19.9;
const ELEV_WAIT_Z = HQ_OZ - 1.1;
const STAIR_X = 24.9;
const HQ_EAST_WALL_X = 27.55;
const REAR_GARAGE_ENTRY_X = 29.5;
const GARAGE_GATE_X = 55.0;
const CAR_GATE_Z = -32.0;
const MOTO_GATE_Z = -22.5;
const GARAGE_BOOTH_X = 52.4;
const GARAGE_BOOTH_Z = -26.25;

function isNorthRoom(room) {
  return (room.z - HQ_OZ) < 0;
}

function getFloorY(floor) {
  if (floor === 3) return FLOOR3_Y;
  if (floor === 2) return FLOOR2_Y;
  return 0;
}

// 7 vị trí bàn chuẩn cho mỗi phòng làm việc: Slot 0 = Trưởng phòng, Slot 1..6 = 6 nhân viên
function getRoomDeskSlots(room) {
  const isNorth = isNorthRoom(room);
  const headZ = isNorth ? -2.45 : 2.45;
  const row1Z = isNorth ? -0.35 : 0.35;
  const row2Z = isNorth ? 1.65 : -1.65;
  return [
    { dx: 0,    dz: headZ, isHead: true },
    { dx: -3.2, dz: row1Z },
    { dx: 0,    dz: row1Z },
    { dx: 3.2,  dz: row1Z },
    { dx: -3.2, dz: row2Z },
    { dx: 0,    dz: row2Z },
    { dx: 3.2,  dz: row2Z }
  ];
}

const STANDARD_7_DESK_ROOMS = new Set([
  'writing', 'reception', 'media', 'tech', 'server',
  'idea', 'editor', 'hr', 'finance',
  'creative_lab', 'marketing', 'training'
]);

const ROOMS = [
  // TẦNG 1 (y = 0) – Tường khép kín khít chuẩn 11.2m x 8.0m
  { id: 'writing',      name: 'T1: Phòng Sáng tác & Chấp bút',    floor: 1, x: -11.2, z: 6.2,  w: 11.2, d: 8.0, color: 0xccfbf1, accent: 0x0d9488 },
  { id: 'media',        name: 'T1: Phòng Media & Phát hành',      floor: 1, x: 11.2,  z: 6.2,  w: 11.2, d: 8.0, color: 0xfef2f2, accent: 0xe11d48 },
  { id: 'tech',         name: 'T1: Phòng Kỹ thuật & QA',          floor: 1, x: -11.2, z: -6.2, w: 11.2, d: 8.0, color: 0xe0e7ff, accent: 0x2563eb },
  { id: 'reception',    name: 'T1: Sảnh Lễ tân & Độc giả',        floor: 1, x: 0,     z: -6.2, w: 11.2, d: 8.0, color: 0xe0f2fe, accent: 0x0ea5e9 },
  { id: 'pantry',       name: 'T1: Khu Pantry & Lounge',          floor: 1, x: 11.2,  z: -6.2, w: 11.2, d: 8.0, color: 0xdcfce7, accent: 0x16a34a },

  // TẦNG 2 (y = 4.6)
  { id: 'ceo',          name: 'T2: Phòng TGĐ Trần Đức Anh',       floor: 2, x: -11.2, z: -6.2, w: 11.2, d: 8.0, color: 0xfef3c7, accent: 0xf59e0b },
  { id: 'deputy',       name: 'T2: Phòng Phó TGĐ Vũ Tuấn Minh',   floor: 2, x: 0,     z: -6.2, w: 11.2, d: 8.0, color: 0xe0e7ff, accent: 0x6366f1 },
  { id: 'idea',         name: 'T2: Phòng Ý tưởng & Kịch bản',     floor: 2, x: 11.2,  z: -6.2, w: 11.2, d: 8.0, color: 0xfce7f3, accent: 0xec4899 },
  { id: 'editor',       name: 'T2: Phòng Biên tập & Hiệu đính',   floor: 2, x: -11.2, z: 6.2,  w: 11.2, d: 8.0, color: 0xdbeafe, accent: 0x0284c7 },
  { id: 'hr',           name: 'T2: Phòng Nhân sự & Tuyển dụng',   floor: 2, x: 0,     z: 6.2,  w: 11.2, d: 8.0, color: 0xf3e8ff, accent: 0x9333ea },
  { id: 'finance',      name: 'T2: Phòng Tài chính – Nhuận bút',  floor: 2, x: 11.2,  z: 6.2,  w: 11.2, d: 8.0, color: 0xffedd5, accent: 0xea580c },

  // TẦNG 3 MỞ RỘNG (y = 8.4) – Phủ kín cả 2 góc Nam-Tây & Nam-Đông
  { id: 'creative_lab',    name: 'T3: Phòng Nghiên cứu AI & Kịch bản', floor: 3, x: -11.2, z: -6.2, w: 11.2, d: 8.0, color: 0xe0e7ff, accent: 0x4f46e5 },
  { id: 'marketing',       name: 'T3: Phòng Marketing & Tăng trưởng',  floor: 3, x: 0,     z: -6.2, w: 11.2, d: 8.0, color: 0xfef3c7, accent: 0xd97706 },
  { id: 'training',        name: 'T3: Phòng Đào tạo & Phát triển',     floor: 3, x: 11.2,  z: -6.2, w: 11.2, d: 8.0, color: 0xdcfce7, accent: 0x059669 },
  { id: 'studio_audio',    name: 'T3: Studio Thu âm & Lồng tiếng AI',  floor: 3, x: -11.2, z: 6.2,  w: 11.2, d: 8.0, color: 0xfae8ff, accent: 0xc026d3 },
  { id: 'server',          name: 'T3: Phòng Máy chủ & Lưu trữ Cloud',  floor: 3, x: 0,     z: 6.2,  w: 11.2, d: 8.0, color: 0x1e293b, accent: 0x06b6d4 },
  { id: 'archive_library', name: 'T3: Thư viện Kịch bản & Tư liệu',    floor: 3, x: 11.2,  z: 6.2,  w: 11.2, d: 8.0, color: 0xecfdf5, accent: 0x10b981 },

  // NHÀ BẢO VỆ ĐẶT GẦN CỔNG CHÍNH BÊN TRÁI (x = -11.8, z = 20.2), CỬA MỞ SANG ĐÔNG HƯỚNG RA CỔNG
  { id: 'security',        name: 'Cổng: Nhà Bảo vệ – An ninh CCTV',    floor: 1, x: -11.8, z: 20.2, w: 5.6,  d: 3.8, color: 0x334155, accent: 0x38bdf8 },
  // BAN BẢO VỆ NHÀ XE ĐẶT TẠI LỐI VÀO NHÀ ĐỂ XE PHÍA SAU CÔNG TY (giữa Cổng Ô tô & Cổng Xe máy)
  { id: 'garage_security', name: 'Nhà xe: Ban Bảo vệ Nhà xe (Sau CTy)', floor: 1, x: GARAGE_BOOTH_X, z: GARAGE_BOOTH_Z, w: 3.2, d: 3.0, color: 0x334155, accent: 0x38bdf8 }
];

// Áp dụng vị trí quy hoạch mới cho toàn bộ 3 tầng Tòa nhà Trụ sở Chính (dịch về phía Bắc HQ_OZ = -7m)
ROOMS.forEach(r => { if (r.id !== 'security' && r.id !== 'garage_security') r.z += HQ_OZ; });

const roomMap = Object.fromEntries(ROOMS.map(r => [r.id, r]));

// 32 NHÂN SỰ BAN ĐẦU (MỖI PHÒNG CÓ TRƯỞNG PHÒNG RIÊNG + 7 BÀN LÀM VIỆC SẴN SÀNG TUYỂN THÊM)
const EMPLOYEES = [
  // TẦNG 2
  { id: 1,  name: 'Trần Đức Anh',       gender: 'Nam', room: 'ceo',          role: 'Tổng Giám đốc (CEO)',           isHead: true,  dx: 0,    dz: -0.7, shirt: 0x0f172a, tie: true,     skills: ['Phê duyệt Xuất bản MXH', 'Chiến lược Nội dung', 'Điều hành Toàn hệ thống', 'Quyền Kỷ luật Tối cao'] },
  { id: 2,  name: 'Vũ Tuấn Minh',       gender: 'Nam', room: 'deputy',       role: 'Phó Tổng Giám đốc (Kiểm duyệt)',isHead: true,  dx: 0,    dz: -0.7, shirt: 0x1e3a8a, tie: true,     skills: ['Kiểm duyệt Bản thảo', 'Điều phối Liên phòng', 'Giám sát Tiến độ SLA', 'Trình duyệt CEO'] },
  { id: 10, name: 'Đào Anh Tuấn',       gender: 'Nam', room: 'idea',         role: 'Trưởng phòng Ý tưởng',          isHead: true,  deskSlot: 0, shirt: 0xdb2777, tie: true, skills: ['Quản lý & Đôn đốc Phòng', 'Bắt Trend MXH', 'Báo cáo Cấp trên'] },
  { id: 12, name: 'Phạm Khánh Linh',    gender: 'Nữ',  room: 'idea',         role: 'Xây dựng Cốt truyện',           deskSlot: 1, shirt: 0xf472b6,                skills: ['Thiết kế Cao trào', 'Viết Cú Twist', 'Lập Đề cương Outline'] },
  { id: 11, name: 'Nguyễn Ngọc Vương',  gender: 'Nam', room: 'idea',         role: 'Hồ sơ Nhân vật',                deskSlot: 2, shirt: 0xbe185d,                skills: ['Tâm lý Nhân vật', 'Thiết kế Bối cảnh', 'Logic Thời gian'] },
  { id: 19, name: 'Đặng Trịnh Hải Nam', gender: 'Nam', room: 'editor',       role: 'Trưởng phòng Biên tập',         isHead: true,  deskSlot: 0, shirt: 0x0369a1, tie: true, skills: ['Quản lý & Đôn đốc Biên tập', 'Tối ưu Hook 3 giây', 'Báo cáo Cấp trên'] },
  { id: 20, name: 'Nguyễn Trung Kiên',  gender: 'Nam', room: 'editor',       role: 'Soát lỗi & KPI Nội dung',       deskSlot: 1, shirt: 0x0284c7,                skills: ['Soát Chính tả', 'Chấm điểm Chất lượng', 'Báo cáo KPI'] },
  { id: 24, name: 'Vũ Hải Yến',         gender: 'Nữ',  room: 'hr',           role: 'Trưởng phòng Nhân sự & CV',     isHead: true,  deskSlot: 0, shirt: 0x7e22ce, tie: true, skills: ['Xét duyệt CV Tự động', 'Đôn đốc Kỷ luật SLA', 'Báo cáo Nhân sự'] },
  { id: 25, name: 'Đỗ Mai Anh',         gender: 'Nữ',  room: 'hr',           role: 'Điều phối Hỗ trợ Chéo',         deskSlot: 1, shirt: 0xa855f7,                skills: ['Điều phối Hỗ trợ Chéo', 'Chấm công Ca làm', 'Phúc lợi'] },
  { id: 26, name: 'Bùi Lan Hương',      gender: 'Nữ',  room: 'finance',      role: 'Trưởng phòng Tài chính',        isHead: true,  deskSlot: 0, shirt: 0xc2410c, tie: true, skills: ['Quản lý Nhuận bút', 'Thu phí Hầm xe B1', 'Báo cáo Doanh thu'] },

  // TẦNG 1
  { id: 5,  name: 'Nguyễn Minh Ngọc',   gender: 'Nữ',  room: 'reception',    role: 'Trưởng phòng Lễ tân',           isHead: true,  deskSlot: 0, shirt: 0x0284c7, headset: true, skills: ['Quản lý Sảnh & Độc giả', 'Đón tiếp Đối tác', 'Báo cáo Cấp trên'] },
  { id: 6,  name: 'Trần Thu Hà',        gender: 'Nữ',  room: 'reception',    role: 'Lễ tân & Lịch họp',             deskSlot: 1, shirt: 0x0ea5e9, headset: true, skills: ['Sắp xếp Lịch duyệt', 'Hỗ trợ Tác giả khách', 'Chăm sóc Sảnh'] },
  { id: 7,  name: 'Thân Thành Đạt',     gender: 'Nam', room: 'writing',      role: 'Trưởng phòng Sáng tác',         isHead: true,  deskSlot: 0, shirt: 0x0d9488, tie: true, skills: ['Quản lý & Đôn đốc Tác giả', 'Kiểm soát Văn phong', 'Báo cáo Bản thảo'] },
  { id: 8,  name: 'Phạm Đức Việt',      gender: 'Nam', room: 'writing',      role: 'Tác giả Chấp bút AI',           deskSlot: 1, shirt: 0x14b8a6,                skills: ['Viết Bản thảo Chi tiết', 'Mở rộng Tình tiết AI', 'Kể chuyện Dẫn dắt'] },
  { id: 9,  name: 'Lê Phương Thảo',     gender: 'Nữ',  room: 'writing',      role: 'Lời thoại & Cảm xúc',           deskSlot: 2, shirt: 0x2dd4bf,                skills: ['Trau chuốt Lời thoại', 'Tối ưu Nhịp cảm xúc', 'Kịch bản Đọc'] },
  { id: 21, name: 'Đoàn Long An',       gender: 'Nam', room: 'media',        role: 'Trưởng phòng Media MXH',        isHead: true,  deskSlot: 0, shirt: 0xbe123c, tie: true, skills: ['Đôn đốc Dựng phim MXH', 'Quản lý Lịch đăng', 'Báo cáo Hiệu suất'] },
  { id: 22, name: 'Phan Bá Định',       gender: 'Nam', room: 'media',        role: 'Minh họa & Dựng Video',         deskSlot: 1, shirt: 0xe11d48,                skills: ['Vẽ Ảnh bìa Truyện', 'Dựng Video TikTok 9:16', 'Video Kể chuyện 16:9'] },
  { id: 23, name: 'Hoàng Thanh Trúc',   gender: 'Nữ',  room: 'media',        role: 'Lồng tiếng AI & Âm thanh',      deskSlot: 2, shirt: 0xfb7185, headset: true, skills: ['Giọng đọc AI Truyền cảm', 'Ghép Nhạc nền', 'Phụ đề Tự động'] },
  { id: 13, name: 'Lê Hải Anh',         gender: 'Nam', room: 'tech',         role: 'Trưởng phòng Kỹ thuật AI',      isHead: true,  deskSlot: 0, shirt: 0x1d4ed8, tie: true, skills: ['Quản trị Công cụ AI', 'Đôn đốc QA & Tự động hóa', 'Báo cáo Hệ thống'] },
  { id: 14, name: 'Nguyễn Đức Anh',     gender: 'Nam', room: 'tech',         role: 'Kỹ sư Tự động hóa',             deskSlot: 1, shirt: 0x2563eb,                skills: ['Tự động Gửi Tài liệu', 'Bot Cảnh báo Tiến độ', 'API Đa nền tảng'] },
  { id: 15, name: 'Tạ Quang Sơn',       gender: 'Nam', room: 'tech',         role: 'QA & Quét Đạo văn',             deskSlot: 2, shirt: 0x3b82f6,                skills: ['Quét Đạo văn 0%', 'Kiểm tra Bản quyền MXH', 'Cấp dấu QA Pass'] },
  { id: 16, name: 'Hoàng Việt Anh',     gender: 'Nam', room: 'server',       role: 'Trưởng phòng Máy chủ Cloud',    isHead: true,  deskSlot: 0, shirt: 0x0891b2, tie: true, skills: ['Quản lý Hạ tầng Server', 'Đồng bộ Bản thảo Cloud', 'Báo cáo Uptime'] },
  { id: 17, name: 'Nguyễn Văn Đức',     gender: 'Nam', room: 'server',       role: 'Vận hành Server 24/7',          deskSlot: 1, shirt: 0x06b6d4,                skills: ['Sao lưu Tự động 24/7', 'Tối ưu Tốc độ Kho', 'Giám sát Rack'] },
  { id: 18, name: 'Trần Văn Thành',     gender: 'Nam', room: 'server',       role: 'Bảo mật Bản thảo Mật',          deskSlot: 2, shirt: 0x155e75,                skills: ['Chống Lộ Bản thảo', 'Phân quyền Mã CEO', 'An ninh Mạng'] },

  // TẦNG 3 MỞ RỘNG (Mỗi phòng có Trưởng phòng + Nhân sự nòng cốt)
  { id: 27, name: 'Nguyễn Minh Quân',   gender: 'Nam', room: 'creative_lab', role: 'Trưởng phòng R&D Kịch bản AI',  isHead: true,  deskSlot: 0, shirt: 0x4f46e5, tie: true, skills: ['Nghiên cứu Prompt Truyện', 'Đôn đốc Lab AI', 'Báo cáo Cấp trên'] },
  { id: 28, name: 'Trịnh Bảo Ngọc',     gender: 'Nữ',  room: 'creative_lab', role: 'Chuyên viên Dựng Bối cảnh 3D',  deskSlot: 1, shirt: 0x6366f1,                skills: ['Thiết kế Bối cảnh 3D', 'Đồng bộ Kịch bản', 'Cảnh quay Điện ảnh'] },
  { id: 29, name: 'Lê Hoàng Phúc',      gender: 'Nam', room: 'marketing',    role: 'Trưởng phòng Marketing',        isHead: true,  deskSlot: 0, shirt: 0xd97706, tie: true, skills: ['Chiến lược Tăng trưởng', 'Đôn đốc Viral MXH', 'Báo cáo KPI Marketing'] },
  { id: 30, name: 'Phạm Quỳnh Anh',     gender: 'Nữ',  room: 'marketing',    role: 'Chuyên viên Truyền thông',      deskSlot: 1, shirt: 0xf59e0b,                skills: ['Seeding Cộng đồng', 'Tối ưu SEO Truyện', 'Phân tích Độc giả'] },
  { id: 31, name: 'Đinh Gia Huy',       gender: 'Nam', room: 'training',     role: 'Trưởng phòng Đào tạo',          isHead: true,  deskSlot: 0, shirt: 0x059669, tie: true, skills: ['Đào tạo Nhân sự Mới', 'Đánh giá Năng lực', 'Báo cáo Đào tạo'] },
  { id: 32, name: 'Ngô Thảo Vy',        gender: 'Nữ',  room: 'training',     role: 'Chuyên viên Onboarding',        deskSlot: 1, shirt: 0x10b981,                skills: ['Hướng dẫn Quy trình', 'Kèm cặp Tác giả mới', 'Tài liệu Nội bộ'] },

  // TẦNG 1 — Bổ sung đủ nhân sự lấp đầy 7 bàn mỗi phòng
  { id: 33, name: 'Lê Minh Khôi',        gender: 'Nam', room: 'writing',      role: 'Tác giả Tâm lý – Giả tưởng',    deskSlot: 3, shirt: 0x0f766e, skills: ['Viết Kịch bản Dài', 'Chuyển thể Ngôn ngữ Điện ảnh'] },
  { id: 34, name: 'Đặng Ngọc Diệp',      gender: 'Nữ',  room: 'writing',      role: 'Tác giả Ngôn tình – Gia đình',  deskSlot: 4, shirt: 0x14b8a6, skills: ['Xây dựng Cảm xúc', 'Lời thoại Sâu sắc'] },
  { id: 35, name: 'Bùi Gia Hân',         gender: 'Nữ',  room: 'writing',      role: 'Tác giả Trinh thám – Bí ẩn',    deskSlot: 5, shirt: 0x0d9488, skills: ['Cài cắm Manh mối', 'Nhịp truyện Kịch tính'] },
  { id: 36, name: 'Vũ Quang Minh',       gender: 'Nam', room: 'writing',      role: 'Chuyên viên Biên kịch Phân cảnh',deskSlot: 6, shirt: 0x115e59, skills: ['Phân cảnh Chuyển tiếp', 'Hook Giữ chân Người xem'] },
  { id: 37, name: 'Trần Ngọc Hân',       gender: 'Nữ',  room: 'reception',    role: 'Chuyên viên Phản hồi Độc giả',  deskSlot: 2, shirt: 0x38bdf8, headset: true, skills: ['Tổng hợp Comment MXH', 'Gợi ý Đề tài Hot'] },
  { id: 38, name: 'Lê Bảo Vy',           gender: 'Nữ',  room: 'reception',    role: 'Điều phối Đối tác Xuất bản',    deskSlot: 3, shirt: 0x0284c7, skills: ['Tiếp đón Khách mời', 'Lịch họp Hội trường'] },
  { id: 39, name: 'Phạm Minh Hiếu',      gender: 'Nam', room: 'reception',    role: 'Hỗ trợ Truyền thông Sảnh',      deskSlot: 4, shirt: 0x0369a1, skills: ['Trưng bày Ấn phẩm', 'Hướng dẫn Khách tham quan'] },
  { id: 40, name: 'Nguyễn Tuấn Tú',      gender: 'Nam', room: 'media',        role: 'Đạo diễn Chuyển động 2D Anime', deskSlot: 3, shirt: 0xe11d48, skills: ['Chuyển cảnh Động 2D', 'Đạo diễn Góc máy'] },
  { id: 41, name: 'Phạm Bảo Trâm',       gender: 'Nữ',  room: 'media',        role: 'Họa sĩ Bối cảnh Anime có màu',  deskSlot: 4, shirt: 0xf43f5e, skills: ['Minh họa Nền 2D', 'Phối màu Điện ảnh'] },
  { id: 42, name: 'Trần Gia Bảo',        gender: 'Nam', room: 'media',        role: 'Kỹ thuật viên Dựng MP4 & FX',   deskSlot: 5, shirt: 0xbe123c, skills: ['Hậu kỳ Hiệu ứng Manga', 'Xuất bản Video Chuẩn'] },
  { id: 43, name: 'Đặng Khánh Huyền',    gender: 'Nữ',  room: 'media',        role: 'Biên tập Nhịp Giọng Đọc AI',    deskSlot: 6, shirt: 0xfb7185, headset: true, skills: ['Điều tiết Nhịp cảm xúc', 'Phụ đề Karaoke'] },
  { id: 44, name: 'Võ Minh Trí',         gender: 'Nam', room: 'tech',         role: 'Kiểm thử Chất lượng Xuất bản',  deskSlot: 3, shirt: 0x1d4ed8, skills: ['Kiểm định Âm hình', 'Giám sát Pipeline'] },
  { id: 45, name: 'Lê Anh Khoa',         gender: 'Nam', room: 'tech',         role: 'Kỹ sư Tích hợp TTS & Audio',    deskSlot: 4, shirt: 0x2563eb, skills: ['Tối ưu Chất giọng Việt', 'Khử nhiễu Hậu kỳ'] },
  { id: 46, name: 'Nguyễn Thị Hồng',     gender: 'Nữ',  room: 'tech',         role: 'Chuyên viên Kiểm duyệt Ngôn từ',deskSlot: 5, shirt: 0x3b82f6, skills: ['Rà soát Tiêu chuẩn Cộng đồng', 'QA Ngữ cảnh'] },
  { id: 47, name: 'Phan Đức Mạnh',       gender: 'Nam', room: 'tech',         role: 'Kỹ sư Hệ thống AI Studio',      deskSlot: 6, shirt: 0x1e40af, skills: ['Bảo trì Tự động hóa', 'Giám sát Hệ thống'] },

  // TẦNG 2 — Bổ sung đủ đội ngũ Ý tưởng, Biên tập, Nhân sự & Tài chính
  { id: 48, name: 'Trần Bảo Châu',       gender: 'Nữ',  room: 'idea',         role: 'Nghiên cứu Độc giả Trẻ',        deskSlot: 3, shirt: 0xec4899, skills: ['Phân tích Trend Ngắn hạn', 'Tìm Ý tưởng Độc bản'] },
  { id: 49, name: 'Nguyễn Hoàng Long',   gender: 'Nam', room: 'idea',         role: 'Kiến trúc sư Thế giới Truyện',  deskSlot: 4, shirt: 0xdb2777, skills: ['Thiết kế Bối cảnh', 'Đối chiếu Ngách Nội dung'] },
  { id: 50, name: 'Phạm Nhật Minh',      gender: 'Nam', room: 'idea',         role: 'Chuyên viên Cấu trúc Chương',   deskSlot: 5, shirt: 0xbe185d, skills: ['Chia Hồi Cao trào', 'Gắn kết Thể loại'] },
  { id: 51, name: 'Đỗ Thùy Dương',       gender: 'Nữ',  room: 'idea',         role: 'Biên kịch Ý tưởng Đời thường',  deskSlot: 6, shirt: 0xf472b6, skills: ['Khai thác Chiều sâu Tâm lý', 'Thông điệp Nhân văn'] },
  { id: 52, name: 'Lê Thảo Nhi',         gender: 'Nữ',  room: 'editor',       role: 'Biên tập Văn phong & Ngữ nghĩa',deskSlot: 2, shirt: 0x0ea5e9, skills: ['Chuẩn hóa Thể loại', 'Tinh chỉnh Câu chữ'] },
  { id: 53, name: 'Phan Quốc Khánh',     gender: 'Nam', room: 'editor',       role: 'Biên tập Nhịp giữ chân Khán giả',deskSlot: 3, shirt: 0x0284c7, skills: ['Cắt gọt Dư thừa', 'Tăng Sức hút 5s đầu'] },
  { id: 54, name: 'Trịnh Minh Anh',      gender: 'Nữ',  room: 'editor',       role: 'Hiệu đính Logic & Nhân vật',     deskSlot: 4, shirt: 0x38bdf8, skills: ['Đối chiếu Tuyến Nhân vật', 'Kiểm tra Mạch truyện'] },
  { id: 55, name: 'Hoàng Hải Đăng',      gender: 'Nam', room: 'editor',       role: 'Biên tập Lời thoại Diễn cảm',   deskSlot: 5, shirt: 0x0369a1, skills: ['Nhịp ngắt Giọng đọc', 'Chuyển ngữ Cảm xúc'] },
  { id: 56, name: 'Vũ Mai Phương',       gender: 'Nữ',  room: 'editor',       role: 'Kiểm định Nguyên bản & SEO',    deskSlot: 6, shirt: 0x7dd3fc, skills: ['Tiêu đề Hấp dẫn', 'Tóm tắt Cốt lõi'] },
  { id: 57, name: 'Nguyễn Thị Linh',     gender: 'Nữ',  room: 'hr',           role: 'Chuyên viên Tuyển dụng CV AI',  deskSlot: 2, shirt: 0x9333ea, skills: ['Sàng lọc Hồ sơ', 'Đánh giá Phù hợp'] },
  { id: 58, name: 'Trần Anh Tuấn',       gender: 'Nam', room: 'hr',           role: 'Giám sát Kỷ luật & SLA',        deskSlot: 3, shirt: 0x7e22ce, skills: ['Theo dõi Tiến độ Phòng ban', 'Báo cáo Chuyên cần'] },
  { id: 59, name: 'Bùi Thu Trang',       gender: 'Nữ',  room: 'hr',           role: 'Chuyên viên Văn hóa Nội bộ',    deskSlot: 4, shirt: 0xc084fc, skills: ['Phúc lợi Nhân viên', 'Tổ chức Hội trường'] },
  { id: 60, name: 'Lê Minh Hiếu',        gender: 'Nam', room: 'finance',      role: 'Kế toán Doanh thu Nền tảng',    deskSlot: 1, shirt: 0xea580c, skills: ['Đối soát RPM MXH', 'Báo cáo Zalo 17:30'] },
  { id: 61, name: 'Phạm Ngọc Ánh',       gender: 'Nữ',  room: 'finance',      role: 'Kế toán Nhuận bút Ê-kíp',       deskSlot: 2, shirt: 0xf97316, skills: ['Chi trả Tác giả 25%', 'Quyết toán Tháng'] },
  { id: 62, name: 'Nguyễn Đức Thịnh',    gender: 'Nam', room: 'finance',      role: 'Kiểm soát Ngân sách & Tài sản', deskSlot: 3, shirt: 0xc2410c, skills: ['Quản lý Hạ tầng', 'Tối ưu Chi phí Studio'] },

  // TẦNG 3 — Lấp đầy phòng Lab AI, Marketing & Đào tạo
  { id: 63, name: 'Hoàng Gia Khánh',     gender: 'Nam', room: 'creative_lab', role: 'Kỹ sư Hình ảnh 2D Anime',       deskSlot: 2, shirt: 0x6366f1, skills: ['Tạo hình Nhân vật 2D', 'Phong cách Manga Có màu'] },
  { id: 64, name: 'Vũ Ngọc Mai',         gender: 'Nữ',  room: 'creative_lab', role: 'Nghiên cứu Giọng đọc Biểu cảm', deskSlot: 3, shirt: 0x818cf8, skills: ['Ngữ điệu Truyền cảm', 'Nhịp thoại Đời thực'] },
  { id: 65, name: 'Đặng Quốc Cường',     gender: 'Nam', room: 'creative_lab', role: 'Chuyên viên Kịch bản Đa thể loại',deskSlot: 4, shirt: 0x4338ca, skills: ['Phân bổ Ngách Chuyện', 'Cao trào Ngắn'] },
  { id: 66, name: 'Lê Bảo Trân',         gender: 'Nữ',  room: 'marketing',    role: 'Chuyên viên TikTok & Reels',    deskSlot: 2, shirt: 0xf59e0b, skills: ['Tối ưu Tỉ lệ Giữ chân', 'Thuật toán Viral'] },
  { id: 67, name: 'Nguyễn Tiến Dũng',    gender: 'Nam', room: 'marketing',    role: 'Quản trị Kênh YouTube Shorts',  deskSlot: 3, shirt: 0xd97706, skills: ['Phân tích Lưu lượng', 'Thumbnail & Hook'] },
  { id: 68, name: 'Phạm Thanh Tâm',      gender: 'Nữ',  room: 'training',     role: 'Chuyên viên Đào tạo Văn phong', deskSlot: 2, shirt: 0x10b981, skills: ['Chuẩn hóa Thể loại Truyện', 'Kèm cặp Tác giả'] },

  // BẢO VỆ: 1 NGƯỜI TRỰC PHÒNG BẢO VỆ (GIÁM SÁT CỬA TỰ ĐỘNG & CCTV), 1 NGƯỜI TUẦN TRA & 1 BẢO VỆ NHÀ XE PHÍA SAU
  { id: 3,  name: 'Huỳnh Tuấn Anh',     gender: 'Nam', room: 'security',        role: 'Trưởng Bảo vệ (Điều hành Cửa & CCTV)', isHead: true, dx: -1.1, dz: 0, shirt: 0x0369a1, cap: true, skills: ['Điều hành Cửa Tự động', 'Giám sát Camera CCTV 24/7', 'Kiểm soát An ninh Tổng thể', 'Báo cáo An ninh'] },
  { id: 4,  name: 'Nguyễn Đức Kiên',    gender: 'Nam', room: 'security',        role: 'Bảo vệ Tuần tra & Khuôn viên',         dx: 1.2,  dz: 0, shirt: 0x0369a1, cap: true, skills: ['Tuần tra Quanh công ty', 'Bảo vệ Sân sau & Hồ Koi', 'Kiểm tra Hàng rào', 'Hướng dẫn Khách'] },
  { id: 69, name: 'Trần Quốc Bảo',      gender: 'Nam', room: 'garage_security', role: 'Ban Bảo vệ Nhà xe (Cổng Ô tô / Xe máy)', dx: 0, dz: 0, shirt: 0x0369a1, cap: true, skills: ['Kiểm soát Cổng Ô tô & Xe máy', 'Vận hành Barie Nhà xe Sau', 'Quẹt thẻ Xe Nhân viên', 'Camera Bãi xe Sau'] }
];

// Ánh xạ tọa độ dx, dz từ deskSlot cho các phòng chuẩn 7 bàn
EMPLOYEES.forEach(e => {
  const rm = roomMap[e.room];
  if (rm && e.deskSlot !== undefined && STANDARD_7_DESK_ROOMS.has(e.room)) {
    const slots = getRoomDeskSlots(rm);
    const sl = slots[e.deskSlot] || slots[0];
    e.dx = sl.dx;
    e.dz = sl.dz;
  }
});

EMPLOYEES.forEach(e => {
  e.status = 'working';
  e.kpiScore = 100;
  e.violations = 0;
});

// =========================================================================
// 2. DỮ LIỆU KỊCH BẢN TRUYỆN NGẮN & KHUNG XỬ PHẠT 5 CẤP ĐỘ
// =========================================================================
const WORKFLOW_STAGES = [
  { step: 0, room: 'idea',    empId: 10, label: '1. Ý tưởng',       owner: 'Đào Anh Tuấn',       doc: 'Outline_v1.docx' },
  { step: 1, room: 'writing', empId: 7,  label: '2. Sáng tác',      owner: 'Thân Thành Đạt',     doc: 'Draft_v1.docx' },
  { step: 2, room: 'editor',  empId: 19, label: '3. Biên tập/QA',   owner: 'Đặng Trịnh Hải Nam', doc: 'FinalScript_QA.docx' },
  { step: 3, room: 'media',   empId: 21, label: '4. Media Video',   owner: 'Đoàn Long Anh',      doc: 'Media_Package.zip' },
  { step: 4, room: 'deputy',  empId: 2,  label: '5. Phó TGĐ Duyệt', owner: 'Vũ Tuấn Minh',       doc: 'PhieuKiemDuyet.pdf' },
  { step: 5, room: 'ceo',     empId: 1,  label: '6. CEO Xuất bản',  owner: 'Trần Đức Anh',       doc: 'LenhXuatBan.pdf' }
];

const SOCIAL_PLATFORMS = ['Facebook', 'TikTok', 'YouTube', 'Instagram Reels', 'Threads', 'Spotify Podcast'];

const PENALTY_RULES = {
  1: { name: 'Cấp 1 – Nhắc nhở nội bộ',                 kpiCut: 5,   status: 'working',   action: 'Trừ 5 điểm KPI, ghi nhận nhắc nhở vào hồ sơ.' },
  2: { name: 'Cấp 2 – Cảnh cáo & Trừ 20% nhuận bút',    kpiCut: 15,  status: 'warned',    action: 'Trừ 15 điểm KPI, khấu trừ 20% nhuận bút dự án hiện tại.' },
  3: { name: 'Cấp 3 – Cắt 50% thưởng & Cắm cờ cảnh báo', kpiCut: 30,  status: 'warned',    action: 'Trừ 30 điểm KPI, cắt 50% thưởng tháng, buộc sửa lỗi ngay.' },
  4: { name: 'Cấp 4 – Đình chỉ tạm thời & Hạ bậc',      kpiCut: 50,  status: 'suspended', action: 'Trừ 50 điểm KPI, đình chỉ 7 ngày, cắt 100% nhuận bút.' },
  5: { name: 'Cấp 5 – Sa thải & Khóa quyền hệ thống',   kpiCut: 100, status: 'fired',     action: 'KPI về 0, sa thải vĩnh viễn và thu hồi toàn bộ quyền truy cập.' }
};

const STATUS_META = {
  working:   { label: 'Đang làm việc', color: 0x22c55e },
  break:     { label: 'Đang nghỉ',     color: 0xf59e0b },
  warned:    { label: 'Bị cảnh cáo',   color: 0xf97316 },
  suspended: { label: 'Đình chỉ',      color: 0xef4444 },
  fired:     { label: 'Đã sa thải',    color: 0xa855f7 }
};

let storyCounter = 10;
const _initNow = Date.now();
const STORIES = [
  {
    id: 'TN-2026-08',
    title: 'Chuyến tàu cuối cùng lúc 0 giờ',
    genre: 'Tâm lý – Giả tưởng',
    stage: 4,
    status: 'in_progress',
    createdAt: _initNow - 180000,
    stageStartedAt: _initNow - 3000,
    publishedPlatforms: [],
    history: [
      '08:30 – Đào Anh Tuấn chốt đề tài & bàn giao Outline_v1.docx sang Phòng Sáng tác.',
      '11:30 – Thân Thành Đạt & Phạm Đức Việt hoàn tất Draft_v1.docx.',
      '14:15 – Tạ Quang Sơn quét Đạo văn 0% (QA PASS); Đặng Trịnh Hải Nam chấm 9.2/10.',
      '15:20 – Phan Bá Định & Hoàng Thanh Trúc hoàn thành Ảnh bìa + Video 90s gửi Vũ Tuấn Minh.'
    ]
  },
  {
    id: 'TN-2026-09',
    title: 'Người gác đèn phố cổ',
    genre: 'Trinh thám – Bí ẩn',
    stage: 0,
    status: 'in_progress',
    createdAt: _initNow - 45000,
    stageStartedAt: _initNow,
    publishedPlatforms: [],
    history: [
      '09:15 – Khởi tạo dự án từ ý kiến độc giả do Nguyễn Minh Ngọc tổng hợp. Đang lên đề cương tại Phòng Ý tưởng.'
    ]
  }
];

const penaltiesLog = [];
const reportsLog = [];

function nowTime() {
  return new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function lerpAngle(a, b, t) {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}

// =========================================================================
// 3. KHỞI TẠO THREE.JS TỐI TÂN (PBR ENVIRONMENT, SKY SHADER, ÁNH SÁNG ĐA LỚP)
// =========================================================================
const scene = new THREE.Scene();
const dayFogColor = new THREE.Color(0xbae6fd);
const nightFogColor = new THREE.Color(0x070d1c);
scene.fog = new THREE.FogExp2(dayFogColor.getHex(), 0.0028);

const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.2, 540);
camera.position.set(18, 22, 32);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.needsUpdate = true;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.88;
document.body.appendChild(renderer.domElement);

// Tối ưu 60FPS cho máy cấu hình thấp: render trực tiếp HDR 1-pass dịu mắt, giảm lóe sáng
const composer = null;
const bloomPass = null;

// Environment Map PBR cân bằng tương phản dịu mắt giúp khối 3D rõ nét
const pmremGenerator = new THREE.PMREMGenerator(renderer);
const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
scene.environment = envRT.texture;
scene.environmentIntensity = 0.52;
pmremGenerator.dispose();

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.055;
controls.maxPolarAngle = Math.PI / 2 - 0.03;
controls.minDistance = 4;
controls.maxDistance = 210;
controls.target.set(0, 2.2, 2);

// Hủy chuyển động camera tự động ngay khi người dùng tự kéo chuột
let camGoalPos = null;
let camGoalTarget = null;
controls.addEventListener('start', () => {
  if (droneFlight.active) stopDroneFlight();
  camGoalPos = null;
  camGoalTarget = null;
});

renderer.domElement.addEventListener('pointerdown', () => {
  if (droneFlight.active) stopDroneFlight();
  camGoalPos = null;
  camGoalTarget = null;
});
function moveCameraSmooth(posArr, targetArr) {
  if (droneFlight.active) stopDroneFlight();
  camGoalPos = new THREE.Vector3(...posArr);
  camGoalTarget = new THREE.Vector3(...targetArr);
}

// Đường bay khép kín qua ga, hội trường, trụ sở và nhà xe.
const dronePoints = DRONE_WAYPOINTS.slice(0, -1);
const dronePositionCurve = new THREE.CatmullRomCurve3(dronePoints.map(p => new THREE.Vector3(...p.position)), true);
const droneTargetCurve = new THREE.CatmullRomCurve3(dronePoints.map(p => new THREE.Vector3(...p.target)), true);
const droneFlight = { active: false, startedAt: 0, recorder: null, elapsed: 0, complete: false };
const droneVisibility = createDroneVisibility(scene, THREE);
let droneTitles = null;

function updateDroneUI(message = '') {
  if (message && droneFlight.lastMessage === message) return;
  droneFlight.lastMessage = message;
  const button = document.getElementById('droneBtn');
  const hud = document.getElementById('droneHud');
  if (button) {
    button.classList.toggle('active', droneFlight.active);
    button.textContent = droneFlight.active ? '■ Dừng drone' : '🚁 Drone vlog';
  }
  if (hud) {
    hud.hidden = !droneFlight.active;
    if (message) hud.textContent = message;
  }
}

// Ẩn / hiện toàn bộ thanh công cụ và nút bấm giao diện khi quay drone vlog
const UI_HIDDEN_IDS = [
  'studioHeader', 'headerShell', 'topbar', 'camDock', 'droneHud',
  'transferPanel', 'ceoOverlay', 'cctvPanel'
];

function hideStudioUI() {
  UI_HIDDEN_IDS.forEach(id => {
    const el = document.getElementById(id);
    if (el) el.classList.add('ui-hidden');
  });
}

function showStudioUI() {
  UI_HIDDEN_IDS.forEach(id => {
    const el = document.getElementById(id);
    if (el) el.classList.remove('ui-hidden');
  });
}

function startDroneFlight() {
  if (droneFlight.active) return;
  activeCCTVCamId = null;
  document.getElementById('cctvHud')?.classList.remove('is-active');
  setFloorCutaway('all');
  camGoalPos = camGoalTarget = null;
  controls.enabled = false;
  droneFlight.active = true;
  droneFlight.elapsed = 0;
  droneFlight.complete = false;
  droneVisibility.start();
  if (!droneTitles) droneTitles = createDroneTitles(THREE);
  hideStudioUI();
  camera.position.copy(dronePositionCurve.getPoint(0));
  controls.target.copy(droneTargetCurve.getPoint(0));
  camera.lookAt(controls.target);
  droneVisibility.update(camera.position, controls.target, droneFocusRadius(0));
  // Prepare a black opening frame before capturing the canvas.
  renderer.render(scene, camera);
  droneTitles.render(renderer, 0);
  droneFlight.startedAt = performance.now();
  let stream;
  try {
    if (!renderer.domElement.captureStream || !window.MediaRecorder) throw new Error('unsupported');
    stream = renderer.domElement.captureStream(60);
    const mimeType = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm', 'video/mp4']
      .find(type => MediaRecorder.isTypeSupported(type));
    const recorder = new MediaRecorder(stream, { ...(mimeType ? { mimeType } : {}), videoBitsPerSecond: 15000000 });
    const chunks = [];
    recorder.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
    recorder.onstop = () => {
      stream.getTracks().forEach(track => track.stop());
      if (!chunks.length) { showToast('Không có dữ liệu video drone.'); return; }
      const type = recorder.mimeType || chunks[0].type || 'video/webm';
      const url = URL.createObjectURL(new Blob(chunks, { type }));
      const link = document.createElement('a');
      link.href = url;
      link.download = `Drone-Vlog-${new Date().toISOString().replace(/[:.]/g, '-')}.${type.includes('mp4') ? 'mp4' : 'webm'}`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      showToast('Đã tạo video drone để tải xuống.');
    };
    recorder.onerror = () => {
      showToast('Có lỗi khi ghi video drone.');
      if (droneFlight.recorder === recorder) stopDroneFlight();
    };
    recorder.start(1000);
    droneFlight.recorder = recorder;
  } catch {
    stream?.getTracks().forEach(track => track.stop());
    droneFlight.recorder = null;
    showToast('Trình duyệt không hỗ trợ ghi video 3D. Drone vẫn sẽ bay.');
  }
  updateDroneUI(droneFlight.recorder ? '● DRONE REC' : 'DRONE');
}

function stopDroneFlight() {
  if (!droneFlight.active) return;
  droneFlight.active = false;
  droneVisibility.stop();
  renderer.shadowMap.needsUpdate = true;
  controls.enabled = true;
  setFloorCutaway('all');
  const recorder = droneFlight.recorder;
  droneFlight.recorder = null;
  if (recorder && recorder.state !== 'inactive') recorder.stop();
  showStudioUI();
  updateDroneUI();
}

window.toggleDroneFlight = () => droneFlight.active ? stopDroneFlight() : startDroneFlight();

// Nhấn Esc để khôi phục giao diện điều khiển (và dừng drone nếu đang bay)
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    showStudioUI();
    if (droneFlight.active) stopDroneFlight();
  }
});

function updateDroneFlight() {
  if (!droneFlight.active) return;
  const elapsed = (performance.now() - droneFlight.startedAt) / 1000;
  droneFlight.elapsed = Math.min(DRONE_DURATION, elapsed);
  const progress = droneProgress(elapsed);
  const segment = Math.floor(progress * dronePoints.length);
  let floor = 'all';
  for (let i = Math.min(segment, dronePoints.length - 1); i >= 0; i--) {
    if (dronePoints[i].floor) { floor = dronePoints[i].floor; break; }
  }
  if (floorViewMode !== floor) setFloorCutaway(floor);
  camera.position.copy(dronePositionCurve.getPoint(progress));
  controls.target.copy(droneTargetCurve.getPoint(progress));
  camera.lookAt(controls.target);
  droneVisibility.update(camera.position, controls.target, droneFocusRadius(progress));
  const remaining = Math.max(0, Math.ceil(DRONE_DURATION - elapsed));
  const label = droneLabelAt(progress);
  updateDroneUI(`${droneFlight.recorder ? '● REC' : 'DRONE'} • ${label}${label ? ' • ' : ''}${remaining}s`);
  if (elapsed >= DRONE_DURATION) droneFlight.complete = true;
}

// =========================================================================
// INTRO DOANH NGHIỆP TÀI CHÍNH: CÂY ĐÈN BÀN 3D TƯƠNG TÁC KÉO DÂY BẬT SÁNG
// =========================================================================
let floorViewMode = 'all'; // 'all' | 'floor1' | 'floor2' | 'floor3' | 'basement'
let showFloor2 = true;
const dissolveLayers = {};

const MAX_CORD_PULL_PX = 115; // Độ giãn tối đa (px) để bật sáng đèn
const magicIntroState = {
  active: true,
  lit: false,
  pullPx: 0,
  targetPullPx: 0,
  burstAt: 0,
  rafId: 0,
  particles: [],
  lamp3d: null
};

function playMagicLampSound() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx) {
      const ctx = new AudioCtx();
      const now = ctx.currentTime;
      // Tiếng tách công tắc cơ học + hợp âm doanh nghiệp sang trọng
      [440, 554.37, 659.25, 880, 1108.73].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = i % 2 === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(freq, now + i * 0.065);
        gain.gain.setValueAtTime(0.001, now + i * 0.065);
        gain.gain.linearRampToValueAtTime(0.055, now + i * 0.065 + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + i * 0.065 + 1.1);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.065);
        osc.stop(now + i * 0.065 + 1.15);
      });
      setTimeout(() => ctx.close().catch(() => {}), 1800);
    }
  } catch {}

  try {
    const voice = new Audio('/audio/intro_studio.mp3');
    voice.volume = 0.85;
    voice.play().catch(() => {});
  } catch {}
}

// Dựng mô hình cây đèn bàn tài chính 3D (Banker's Lamp) bằng Three.js thật
function initMagicLamp3D() {
  const canvas = document.getElementById('magicLamp3DCanvas');
  const stage = document.getElementById('magicLampStage');
  if (!canvas || !stage) return null;

  const w = Math.max(260, stage.clientWidth || 420);
  const h = Math.max(240, stage.clientHeight || 400);

  const lScene = new THREE.Scene();
  const lCam = new THREE.PerspectiveCamera(34, w / h, 0.1, 40);
  lCam.position.set(0.0, 2.35, 6.2);
  lCam.lookAt(0, 1.35, 0);

  const lRenderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  lRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  lRenderer.setSize(w, h, false);
  lRenderer.toneMapping = THREE.ACESFilmicToneMapping;
  lRenderer.toneMappingExposure = 1.18;

  // Hệ ánh sáng studio tài chính (ánh sáng xanh navy lạnh + viền vàng champagne)
  const ambient = new THREE.AmbientLight(0x94a3b8, 0.55);
  lScene.add(ambient);
  const keyLight = new THREE.DirectionalLight(0xfff4d6, 1.35);
  keyLight.position.set(3.5, 5.0, 4.5);
  lScene.add(keyLight);
  const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.85);
  rimLight.position.set(-4.0, 3.0, -3.0);
  lScene.add(rimLight);
  const bulbPoint = new THREE.PointLight(0xffd97d, 0.65, 9.0, 1.6);
  bulbPoint.position.set(0, 2.05, 0.35);
  lScene.add(bulbPoint);

  const lampRoot = new THREE.Group();
  lScene.add(lampRoot);

  // Vật liệu PBR cao cấp: Đồng vàng chải xước, Đá marble đen-xanh, Kính chao xanh ngọc lục bảo
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.24, metalness: 0.88 });
  const goldBrightMat = new THREE.MeshStandardMaterial({ color: 0xf5d67b, roughness: 0.18, metalness: 0.92, emissive: 0x3b2a06, emissiveIntensity: 0.15 });
  const marbleMat = new THREE.MeshStandardMaterial({ color: 0x0b1628, roughness: 0.18, metalness: 0.25 });
  const emeraldGlassMat = new THREE.MeshStandardMaterial({
    color: 0x065f46, roughness: 0.18, metalness: 0.15,
    emissive: 0x064e3b, emissiveIntensity: 0.22,
    side: THREE.DoubleSide
  });
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff8dc, roughness: 0.12, metalness: 0.05,
    emissive: 0xfbbf24, emissiveIntensity: 0.45
  });
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xffe8a3, transparent: true, opacity: 0.07,
    side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending
  });

  // 1. Đế đèn đá marble nặng + vòng nẹp đồng vàng nhiều bậc
  const basePlate = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 1.12, 0.18, 48), marbleMat);
  basePlate.position.y = 0.09;
  lampRoot.add(basePlate);

  const baseGoldTrim = new THREE.Mesh(new THREE.TorusGeometry(1.03, 0.032, 16, 48), goldBrightMat);
  baseGoldTrim.rotation.x = Math.PI / 2;
  baseGoldTrim.position.y = 0.175;
  lampRoot.add(baseGoldTrim);

  const baseStep = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.86, 0.16, 40), goldMat);
  baseStep.position.y = 0.26;
  lampRoot.add(baseStep);

  // Vòng trang trí đế phát sáng nhẹ khi kéo dây
  const baseGlowRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.26, 0.016, 12, 64),
    new THREE.MeshBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.35 })
  );
  baseGlowRing.rotation.x = Math.PI / 2;
  baseGlowRing.position.y = 0.02;
  lampRoot.add(baseGlowRing);

  // 2. Thân trụ đồng vàng + khớp cầu cổ điển uốn cong sang trọng
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.09, 1.55, 24), goldMat);
  stem.position.set(0, 1.1, -0.18);
  lampRoot.add(stem);

  [0.52, 1.05, 1.62, 1.88].forEach((jy, ji) => {
    const collar = new THREE.Mesh(new THREE.TorusGeometry(ji === 0 ? 0.11 : 0.088, 0.025, 12, 24), goldBrightMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, jy, -0.18);
    lampRoot.add(collar);
  });

  // Tay cong vươn từ thân đèn ra chao đèn phía trước
  const armCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 1.86, -0.18),
    new THREE.Vector3(0, 2.52, -0.16),
    new THREE.Vector3(0, 2.66, 0.18),
    new THREE.Vector3(0, 2.48, 0.34)
  ]);
  const armMesh = new THREE.Mesh(new THREE.TubeGeometry(armCurve, 28, 0.052, 16, false), goldMat);
  lampRoot.add(armMesh);

  // 3. Chao đèn Banker's Lamp xanh ngọc lục bảo + viền đồng vàng sắc nét
  const shadeGroup = new THREE.Group();
  shadeGroup.position.set(0, 2.26, 0.34);
  const shadeCone = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 1.18, 0.56, 48, 1, true), emeraldGlassMat);
  shadeGroup.add(shadeCone);

  const shadeCap = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.47, 0.1, 36), goldBrightMat);
  shadeCap.position.y = 0.28;
  shadeGroup.add(shadeCap);

  const shadeRimTop = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.026, 12, 48), goldBrightMat);
  shadeRimTop.rotation.x = Math.PI / 2;
  shadeRimTop.position.y = 0.27;
  shadeGroup.add(shadeRimTop);

  const shadeRimBot = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.032, 14, 56), goldBrightMat);
  shadeRimBot.rotation.x = Math.PI / 2;
  shadeRimBot.position.y = -0.28;
  shadeGroup.add(shadeRimBot);
  lampRoot.add(shadeGroup);

  // Bóng đèn Edison phát sáng ấm áp bên trong chao đèn
  const bulbMesh = new THREE.Mesh(new THREE.SphereGeometry(0.24, 24, 20), bulbMat);
  bulbMesh.position.set(0, 1.98, 0.34);
  lampRoot.add(bulbMesh);

  // Chùm sáng hình nón chiếu từ chao đèn xuống đế đá
  const lightCone = new THREE.Mesh(new THREE.ConeGeometry(1.95, 2.25, 48, 1, true), beamMat);
  lightCone.position.set(0, 1.0, 0.34);
  lampRoot.add(lightCone);

  // 4. DÂY KÉO CÔNG TẮC 3D ĐÀN HỒI + QUẢ NẶNG KIM CƯƠNG VÀNG (tương tác nhấn giữ kéo xuống!)
  const cordAnchorY = 1.98;
  const cordBaseLen = 0.86;
  const cordGeo = new THREE.CylinderGeometry(0.014, 0.014, 1, 12);
  const cordLineMesh = new THREE.Mesh(cordGeo, goldBrightMat);
  cordLineMesh.position.set(0.32, cordAnchorY - cordBaseLen * 0.5, 0.42);
  cordLineMesh.scale.y = cordBaseLen;
  lampRoot.add(cordLineMesh);

  const cordHandleGroup = new THREE.Group();
  cordHandleGroup.position.set(0.32, cordAnchorY - cordBaseLen, 0.42);
  // Quả nắm công tắc cắt kim cương vàng đồng
  const tasselBody = new THREE.Mesh(new THREE.OctahedronGeometry(0.135, 0), goldBrightMat);
  tasselBody.scale.set(0.88, 1.35, 0.88);
  cordHandleGroup.add(tasselBody);
  const tasselRing = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.015, 10, 20), goldMat);
  tasselRing.position.y = 0.16;
  cordHandleGroup.add(tasselRing);
  // Vòng sáng dẫn hướng kéo dây
  const tasselHalo = new THREE.Mesh(
    new THREE.TorusGeometry(0.22, 0.012, 10, 32),
    new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.55 })
  );
  cordHandleGroup.add(tasselHalo);
  // Vùng bắt chuột (hitbox) rộng để dễ nhấn giữ kéo dây
  const hitbox = new THREE.Mesh(
    new THREE.SphereGeometry(0.46, 12, 12),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  cordHandleGroup.add(hitbox);
  lampRoot.add(cordHandleGroup);

  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();

  const updateCord3D = (pullRatio, isLit, nowSec) => {
    const stretch = pullRatio * 0.92; // Kéo giãn tối đa thêm 0.92 đơn vị 3D
    const curLen = cordBaseLen + stretch;
    cordLineMesh.scale.y = curLen;
    cordLineMesh.position.y = cordAnchorY - curLen * 0.5;
    cordHandleGroup.position.y = cordAnchorY - curLen;
    tasselHalo.rotation.y = nowSec * 1.8;
    const pulse = 1 + Math.sin(nowSec * 3.8) * 0.12 + pullRatio * 0.35;
    tasselHalo.scale.setScalar(isLit ? 1.8 : pulse);
    tasselHalo.material.opacity = isLit ? 0 : (0.38 + pullRatio * 0.55);

    // Chao đèn & bóng đèn sáng dần theo lực kéo, bừng sáng mạnh khi bật ON
    if (isLit) {
      bulbMat.emissiveIntensity += (3.8 - bulbMat.emissiveIntensity) * 0.22;
      bulbPoint.intensity += (5.8 - bulbPoint.intensity) * 0.18;
      emeraldGlassMat.emissiveIntensity += (1.15 - emeraldGlassMat.emissiveIntensity) * 0.18;
      beamMat.opacity += (0.38 - beamMat.opacity) * 0.18;
      lampRoot.scale.lerp(new THREE.Vector3(1.06, 1.06, 1.06), 0.1);
    } else {
      bulbMat.emissiveIntensity = 0.45 + pullRatio * 1.45;
      bulbPoint.intensity = 0.65 + pullRatio * 2.2;
      emeraldGlassMat.emissiveIntensity = 0.22 + pullRatio * 0.45;
      beamMat.opacity = 0.06 + pullRatio * 0.14;
      lampRoot.scale.lerp(new THREE.Vector3(1 + pullRatio * 0.025, 1 + pullRatio * 0.025, 1 + pullRatio * 0.025), 0.2);
    }
    baseGlowRing.material.opacity = isLit ? 0.92 : (0.28 + pullRatio * 0.5);
    lampRoot.rotation.y = Math.sin(nowSec * 0.65) * 0.14 + pullRatio * 0.08;
    lampRoot.rotation.x = -0.04 + pullRatio * 0.04;
  };

  const hitTestCord = (clientX, clientY) => {
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return false;
    pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointerNdc, lCam);
    return raycaster.intersectObjects([hitbox, cordLineMesh, tasselBody], false).length > 0;
  };

  const resize = () => {
    const nw = Math.max(260, stage.clientWidth || 420);
    const nh = Math.max(240, stage.clientHeight || 400);
    lCam.aspect = nw / nh;
    lCam.updateProjectionMatrix();
    lRenderer.setSize(nw, nh, false);
  };

  const dispose = () => {
    window.removeEventListener('resize', resize);
    lScene.traverse(obj => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        if (Array.isArray(obj.material)) obj.material.forEach(m => m.dispose());
        else obj.material.dispose();
      }
    });
    lRenderer.dispose();
  };

  window.addEventListener('resize', resize);
  return {
    scene: lScene,
    camera: lCam,
    renderer: lRenderer,
    updateCord3D,
    hitTestCord,
    dispose
  };
}

function updateMagicLampCordVisual(px) {
  const clamped = Math.max(0, Math.min(MAX_CORD_PULL_PX, px));
  const pct = Math.round((clamped / MAX_CORD_PULL_PX) * 100);
  const fill = document.getElementById('lampPullProgressFill');
  const pctEl = document.getElementById('lampPullPct');
  const hint = document.getElementById('lampPullHint');
  if (fill) fill.style.width = `${magicIntroState.lit ? 100 : pct}%`;
  if (pctEl) pctEl.innerText = `${magicIntroState.lit ? 100 : pct}%`;
  if (hint) {
    hint.innerText = magicIntroState.lit
      ? 'Đã bật sáng — Đang trình làng Trụ sở 3D...'
      : pct >= 75
        ? 'Sắp đạt mức tối đa — Kéo thêm chút nữa!'
        : 'Nhấn giữ & kéo dây đèn xuống tối đa để bật sáng';
  }
}

function renderMagicIntroLoop() {
  const overlay = document.getElementById('magicIntroOverlay');
  const cv = document.getElementById('magicIntroCanvas');
  if (!overlay || !cv || !magicIntroState.active || overlay.classList.contains('is-hidden')) {
    magicIntroState.rafId = 0;
    if (cv && (cv.width > 0 || cv.height > 0)) {
      cv.width = 0;
      cv.height = 0;
    }
    return;
  }
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = window.innerWidth;
  const h = window.innerHeight;
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(h * dpr);
  }
  const ctx = cv.getContext('2d');
  const nowSec = performance.now() * 0.001;
  ctx.save();
  ctx.scale(dpr, dpr);

  ctx.clearRect(0, 0, w, h);

  // Đàn hồi dây kéo 3D
  magicIntroState.pullPx += (magicIntroState.targetPullPx - magicIntroState.pullPx) * 0.26;
  updateMagicLampCordVisual(magicIntroState.pullPx);
  const pullRatio = Math.max(0, Math.min(1, magicIntroState.pullPx / MAX_CORD_PULL_PX));

  if (magicIntroState.lamp3d) {
    magicIntroState.lamp3d.updateCord3D(pullRatio, magicIntroState.lit, nowSec);
    magicIntroState.lamp3d.renderer.render(magicIntroState.lamp3d.scene, magicIntroState.lamp3d.camera);
  }

  // Hạt bụi vàng champagne lơ lửng tinh tế
  if (magicIntroState.particles.length === 0) {
    for (let i = 0; i < 42; i++) {
      magicIntroState.particles.push({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.22,
        vy: -0.14 - Math.random() * 0.28,
        r: 0.9 + Math.random() * 1.9,
        col: i % 4 === 0 ? '#34d399' : (i % 2 === 0 ? '#f3d27a' : '#fef9c3'),
        alpha: 0.18 + Math.random() * 0.42,
        isBurst: false
      });
    }
  }
  for (let i = magicIntroState.particles.length - 1; i >= 0; i--) {
    const p = magicIntroState.particles[i];
    p.x += p.vx;
    p.y += p.vy;
    if (p.isBurst) {
      p.vx *= 1.02;
      p.vy *= 1.02;
      p.alpha *= 0.982;
      if (p.alpha < 0.03) {
        magicIntroState.particles.splice(i, 1);
        continue;
      }
    } else {
      if (p.y < -12) { p.y = h + 10; p.x = Math.random() * w; }
      if (p.x < -12) p.x = w + 10;
      if (p.x > w + 12) p.x = -10;
    }
    ctx.globalAlpha = p.alpha;
    ctx.fillStyle = p.col;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Hiệu ứng quầng sáng vàng champagne bùng mở khi bật công tắc đèn
  if (magicIntroState.lit && magicIntroState.burstAt > 0) {
    const age = (performance.now() - magicIntroState.burstAt) / 1000;
    const cx = w * 0.5;
    const cy = h * 0.48;
    const portalRadius = Math.pow(age, 1.45) * Math.max(w, h) * 0.92;
    const g = ctx.createRadialGradient(cx, cy, Math.max(1, portalRadius * 0.1), cx, cy, Math.max(12, portalRadius));
    g.addColorStop(0, 'rgba(255, 252, 235, 0.88)');
    g.addColorStop(0.4, 'rgba(243, 210, 122, 0.45)');
    g.addColorStop(0.75, 'rgba(16, 185, 129, 0.18)');
    g.addColorStop(1, 'rgba(7, 19, 36, 0)');
    ctx.globalAlpha = Math.max(0, 1 - age * 0.58);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, Math.max(12, portalRadius), 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
  magicIntroState.rafId = requestAnimationFrame(renderMagicIntroLoop);
}

window.triggerMagicLampTransition = (instant = false) => {
  const overlay = document.getElementById('magicIntroOverlay');
  if (!overlay || overlay.classList.contains('is-hidden')) return;
  if (magicIntroState.lit && !instant) return;

  magicIntroState.lit = true;
  magicIntroState.targetPullPx = 0;
  updateMagicLampCordVisual(MAX_CORD_PULL_PX);

  const finishHide = () => {
    overlay.classList.add('is-hidden');
    overlay.classList.remove('is-exiting', 'is-lighting');
    magicIntroState.active = false;
    if (magicIntroState.rafId) {
      cancelAnimationFrame(magicIntroState.rafId);
      magicIntroState.rafId = 0;
    }
    if (magicIntroState.lamp3d) {
      magicIntroState.lamp3d.dispose();
      magicIntroState.lamp3d = null;
    }
    const cv = document.getElementById('magicIntroCanvas');
    if (cv) { cv.width = 0; cv.height = 0; }
  };

  if (instant) {
    overlay.classList.add('is-exiting');
    if (typeof setFloorCutaway === 'function') setFloorCutaway('all');
    camera.position.set(34, 30, 56);
    controls.target.set(0, 5.5, -2);
    setTimeout(finishHide, 550);
    return;
  }

  overlay.classList.add('is-lighting');
  playMagicLampSound();
  magicIntroState.burstAt = performance.now();

  const w = window.innerWidth;
  const h = window.innerHeight;
  for (let i = 0; i < 120; i++) {
    const ang = Math.random() * Math.PI * 2;
    const spd = 1.6 + Math.random() * 6.2;
    magicIntroState.particles.push({
      x: w * 0.5 + (Math.random() - 0.5) * 60,
      y: h * 0.48 + (Math.random() - 0.5) * 40,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 0.8,
      r: 1.6 + Math.random() * 3.4,
      col: i % 3 === 0 ? '#fef08a' : i % 3 === 1 ? '#34d399' : '#ffffff',
      alpha: 0.95,
      isBurst: true
    });
  }

  // Camera lao mượt từ trên cao vào trình làng toàn cảnh Trụ sở công ty 3D
  if (typeof setFloorCutaway === 'function') setFloorCutaway('all');
  camera.position.set(0, 74, 128);
  controls.target.set(0, 6, 0);
  setTimeout(() => {
    moveCameraSmooth([34, 36, 56], [0, 3.5, -2]);
    overlay.classList.add('is-exiting');
  }, 1050);
  setTimeout(finishHide, 2050);
};

window.replayMagicIntro = () => {
  const overlay = document.getElementById('magicIntroOverlay');
  if (!overlay) return;
  magicIntroState.active = true;
  magicIntroState.lit = false;
  magicIntroState.pullPx = 0;
  magicIntroState.targetPullPx = 0;
  magicIntroState.burstAt = 0;
  overlay.classList.remove('is-hidden', 'is-exiting', 'is-lighting');
  if (!magicIntroState.lamp3d) {
    magicIntroState.lamp3d = initMagicLamp3D();
  }
  updateMagicLampCordVisual(0);
  if (!magicIntroState.rafId) renderMagicIntroLoop();
};

(function initMagicLampIntro() {
  const stage = document.getElementById('magicLampStage');
  if (!stage) return;

  magicIntroState.lamp3d = initMagicLamp3D();
  let dragging = false;
  let startY = 0;

  const isHit = (e) => {
    if (!magicIntroState.lamp3d) return false;
    return magicIntroState.lamp3d.hitTestCord(e.clientX, e.clientY);
  };

  stage.addEventListener('pointermove', (e) => {
    if (dragging || magicIntroState.lit) return;
    stage.classList.toggle('is-over-cord', isHit(e));
  });

  stage.addEventListener('pointerdown', (e) => {
    if (magicIntroState.lit) return;
    if (!isHit(e)) return;
    dragging = true;
    startY = e.clientY;
    stage.classList.add('is-dragging');
    try { stage.setPointerCapture(e.pointerId); } catch {}
    e.preventDefault();
    e.stopPropagation();
  });

  window.addEventListener('pointermove', (e) => {
    if (!dragging || magicIntroState.lit) return;
    const dy = Math.max(0, Math.min(MAX_CORD_PULL_PX, e.clientY - startY));
    magicIntroState.targetPullPx = dy;
    // Khi kéo đạt độ giãn tối đa -> bật sáng đèn 3D & trình làng mô hình công ty 3D!
    if (dy >= MAX_CORD_PULL_PX - 3) {
      dragging = false;
      stage.classList.remove('is-dragging', 'is-over-cord');
      window.triggerMagicLampTransition(false);
    }
  });

  const releaseCord = () => {
    if (!dragging) return;
    dragging = false;
    stage.classList.remove('is-dragging');
    // Chưa đạt độ giãn tối đa -> dây đàn hồi bật ngược về vị trí ban đầu
    if (!magicIntroState.lit) {
      magicIntroState.targetPullPx = 0;
    }
  };

  window.addEventListener('pointerup', releaseCord);
  window.addEventListener('pointercancel', releaseCord);

  if (!magicIntroState.rafId) renderMagicIntroLoop();


})();

// Bầu trời Atmospheric Gradient Shader + Quầng tán xạ Mặt trời + Sao đêm
const skyUniforms = {
  uTopColor: { value: new THREE.Color(0x0284c7) },
  uHorizonColor: { value: new THREE.Color(0xdbeafe) },
  uBottomColor: { value: new THREE.Color(0x86efac) },
  uSunDir: { value: new THREE.Vector3(0.4, 0.7, -0.2).normalize() },
  uNightMix: { value: 0 },
  uRainMix: { value: 0 }
};
const skyGeo = new THREE.SphereGeometry(260, 36, 28);
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide,
  depthWrite: false,
  uniforms: skyUniforms,
  vertexShader: `
    varying vec3 vWorldPos;
    void main() {
      vec4 wp = modelMatrix * vec4(position, 1.0);
      vWorldPos = wp.xyz;
      gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `,
  fragmentShader: `
    uniform vec3 uTopColor;
    uniform vec3 uHorizonColor;
    uniform vec3 uBottomColor;
    uniform vec3 uSunDir;
    uniform float uNightMix;
    uniform float uRainMix;
    varying vec3 vWorldPos;
    void main() {
      vec3 dir = normalize(vWorldPos);
      float h = dir.y;
      vec3 col = mix(uHorizonColor, uTopColor, pow(max(h, 0.0), 0.52));
      col = mix(col, uBottomColor, smoothstep(0.0, -0.25, h));
      float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
      float dayClear = (1.0 - uNightMix) * (1.0 - uRainMix * 0.8);
      vec3 sunHalo = vec3(1.0, 0.88, 0.58) * (pow(sunDot, 36.0) * 0.24 + pow(sunDot, 5.0) * 0.06) * dayClear;
      col += sunHalo;
      gl_FragColor = vec4(col, 1.0);
    }
  `
});
scene.add(new THREE.Mesh(skyGeo, skyMat));

// Sao trời (hiện vào ban đêm)
const starCount = 360;
const starPositions = new Float32Array(starCount * 3);
for (let i = 0; i < starCount; i++) {
  const theta = Math.random() * Math.PI * 2;
  const phi = Math.random() * Math.PI * 0.44;
  const r = 245;
  starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
  starPositions[i * 3 + 1] = r * Math.cos(phi) + 4;
  starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
}
const starGeo = new THREE.BufferGeometry();
starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
const starMat = new THREE.PointsMaterial({ color: 0xf8fafc, size: 0.75, transparent: true, opacity: 0, fog: false });
const stars = new THREE.Points(starGeo, starMat);
scene.add(stars);

// Mặt trời & Mặt trăng quay theo chu kỳ Ngày / Đêm
const sunOrbGroup = new THREE.Group();
const sunMesh = new THREE.Mesh(
  new THREE.SphereGeometry(6.2, 20, 20),
  new THREE.MeshBasicMaterial({ color: 0xfef08a, fog: false })
);
const sunGlow = new THREE.Mesh(
  new THREE.SphereGeometry(9.5, 20, 20),
  new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.14, fog: false, depthWrite: false })
);
sunOrbGroup.add(sunMesh, sunGlow);
scene.add(sunOrbGroup);

const moonOrbGroup = new THREE.Group();
const moonMesh = new THREE.Mesh(
  new THREE.SphereGeometry(4.6, 20, 20),
  new THREE.MeshBasicMaterial({ color: 0xd8e0ea, fog: false })
);
const moonGlow = new THREE.Mesh(
  new THREE.SphereGeometry(7.2, 20, 20),
  new THREE.MeshBasicMaterial({ color: 0x93c5fd, transparent: true, opacity: 0.12, fog: false, depthWrite: false })
);
moonOrbGroup.add(moonMesh, moonGlow);
scene.add(moonOrbGroup);

// =========================================================================
// 3B. HỆ THỐNG THỜI TIẾT TỰ ĐỘNG (NẮNG - GIÓ - MƯA - TUYẾT) & VẬT LÝ HẠT
// =========================================================================
const WEATHER_MAP = {
  sunny: { id: 'sunny', label: 'Nắng đẹp',  icon: '☀️' },
  windy: { id: 'windy', label: 'Gió lớn',   icon: '💨' },
  rain:  { id: 'rain',  label: 'Mưa rào',   icon: '🌧️' },
  snow:  { id: 'snow',  label: 'Tuyết rơi', icon: '❄️' }
};

let simDayCount = 1;       // Đếm số ngày mô phỏng
let prevSimHour = 8.5;
let weatherMode = 'auto';  // 'auto' (theo quy luật giờ) hoặc 'sunny'|'windy'|'rain'|'snow'
let rainMix = 0, snowMix = 0, windMix = 0;
let currentWeather = WEATHER_MAP.sunny;

function getNaturalWeather(hour, day) {
  // Quy luật thời tiết theo giờ trong ngày & chu kỳ ngày:
  // Ngày chẵn (day % 2 === 0): Chiều nổi gió -> Mưa rào chiều -> Tối quang mây
  // Ngày chia hết cho 4: Đêm khuya (0h-5h) có tuyết nhẹ
  if (hour >= 6.0 && hour < 14.0) return WEATHER_MAP.sunny;          // Sáng - Trưa: Nắng đẹp
  if (hour >= 14.0 && hour < 16.0) return WEATHER_MAP.windy;         // Đầu chiều: Gió chuyển mùa
  if (hour >= 16.0 && hour < 18.0) {                                 // Chiều muộn: Mưa rào (2 ngày 1 lần)
    return (day % 2 === 0) ? WEATHER_MAP.rain : WEATHER_MAP.sunny;
  }
  if (hour >= 0.0 && hour < 5.0 && day % 4 === 0) {                  // Đêm khuya mùa đông: Tuyết
    return WEATHER_MAP.snow;
  }
  return WEATHER_MAP.sunny;                                          // Tối & Đêm bình thường: Quang đãng
}

// Cho phép bấm trực tiếp vào thanh trạng thái thời tiết trên header để đổi chế độ khi cần demo
window.cycleWeatherMode = () => {
  const modes = ['auto', 'sunny', 'windy', 'rain', 'snow'];
  const idx = (modes.indexOf(weatherMode) + 1) % modes.length;
  weatherMode = modes[idx];
  if (weatherMode === 'auto') {
    currentWeather = getNaturalWeather(simHour, simDayCount);
  } else {
    currentWeather = WEATHER_MAP[weatherMode];
  }
  addLog(`${currentWeather.icon} Chế độ thời tiết: <b>${weatherMode === 'auto' ? 'Tự động theo giờ' : currentWeather.label}</b>.`);
};

// Hệ thống Hạt Mưa (1.400 giọt rơi xiên theo gió + trọng lực)
const RAIN_COUNT = 1400;
const rainPos = new Float32Array(RAIN_COUNT * 3);
const rainVel = new Float32Array(RAIN_COUNT);
for (let i = 0; i < RAIN_COUNT; i++) {
  rainPos[i * 3] = (Math.random() - 0.5) * 160;
  rainPos[i * 3 + 1] = Math.random() * 56;
  rainPos[i * 3 + 2] = (Math.random() - 0.5) * 150;
  rainVel[i] = 26 + Math.random() * 10;
}
const rainGeo = new THREE.BufferGeometry();
rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
const rainMat = new THREE.PointsMaterial({ color: 0xbae6fd, size: 0.34, transparent: true, opacity: 0, depthWrite: false });
const rainPoints = new THREE.Points(rainGeo, rainMat);
scene.add(rainPoints);

// Vũng nước đọng trên mặt đường khi trời mưa (dùng chung 1 material tối ưu GPU)
const rainPuddles = [];
const puddleGeo = new THREE.CircleGeometry(1, 18);
const sharedPuddleMat = new THREE.MeshStandardMaterial({
  color: 0x1e293b, roughness: 0.06, metalness: 0.38,
  transparent: true, opacity: 0, depthWrite: false
});
const PUDDLE_SPOTS = [
  [-18, 28, 2.3], [14, 29, 2.7], [-6, 33, 2.1], [24, 34, 2.5],
  [-32, 31, 2.2], [35, 29, 2.4], [-22, 18, 1.8], [21, 19, 1.9],
  [-45, 32, 2.6], [4, 26, 1.7]
];
PUDDLE_SPOTS.forEach(([px, pz, pr]) => {
  const pMesh = new THREE.Mesh(puddleGeo, sharedPuddleMat);
  pMesh.rotation.x = -Math.PI / 2;
  pMesh.position.set(px, 0.024, pz);
  pMesh.scale.set(0.1, 0.1, 1);
  pMesh.visible = false;
  scene.add(pMesh);
  rainPuddles.push({ mesh: pMesh, mat: sharedPuddleMat, x: px, z: pz, maxR: pr });
});

// Vòng nước bắn & sóng lan tỏa khi giọt mưa va chạm mặt đường / vũng nước
const splashPool = [];
const splashGeo = new THREE.RingGeometry(0.06, 0.13, 14);
for (let i = 0; i < 56; i++) {
  const sm = new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false });
  const mesh = new THREE.Mesh(splashGeo, sm);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set((Math.random() - 0.5) * 85, 0.035, (Math.random() - 0.5) * 75);
  mesh.visible = false;
  scene.add(mesh);
  splashPool.push({ mesh, mat: sm, life: Math.random(), onPuddle: false, maxScale: 2.2 });
}

// Mảnh vỡ vật lý khi xe cộ va chạm
const carDebris = [];
const debrisGeo = new THREE.BoxGeometry(0.16, 0.1, 0.22);
function spawnCarDebris(x, z, colorHex = 0x94a3b8) {
  for (let i = 0; i < 10; i++) {
    const dm = new THREE.MeshStandardMaterial({ color: i % 3 === 0 ? 0xfacc15 : colorHex, roughness: 0.4, metalness: 0.5 });
    const dMesh = new THREE.Mesh(debrisGeo, dm);
    dMesh.position.set(x + (Math.random() - 0.5) * 0.8, 0.55 + Math.random() * 0.5, z + (Math.random() - 0.5) * 0.8);
    scene.add(dMesh);
    carDebris.push({
      mesh: dMesh, mat: dm,
      vx: (Math.random() - 0.5) * 7.5,
      vy: 2.8 + Math.random() * 4.5,
      vz: (Math.random() - 0.5) * 7.5,
      rx: (Math.random() - 0.5) * 10,
      rz: (Math.random() - 0.5) * 10,
      life: 2.4
    });
  }
}

// =========================================================================
// =========================================================================
// HỆ THỐNG ÂM THANH THỜI TIẾT THUẦN KHIẾT (CHỈ MƯA, GIÓ, SẤM CHỚP — LOẠI BỎ ÂM THANH MÔI TRƯỜNG KHÁC)
// =========================================================================
const CitySound = (() => {
  let ctx = null;
  let enabled = true;
  let started = false;
  let masterGain = null;
  let rainLowGain = null;
  let rainHighGain = null;
  let windGain = null;
  let windFilter = null;
  let pinkNoiseBuf = null;
  let whiteNoiseBuf = null;
  let lastRainDropAt = 0;
  let lastThunderAt = 0;

  function init() {
    if (started) {
      if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      ctx = new AC();
      masterGain = ctx.createGain();
      masterGain.gain.value = enabled ? 0.40 : 0;
      masterGain.connect(ctx.destination);

      const bufSize = ctx.sampleRate * 2;
      pinkNoiseBuf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      whiteNoiseBuf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const pData = pinkNoiseBuf.getChannelData(0);
      const wData = whiteNoiseBuf.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0;
      for (let i = 0; i < bufSize; i++) {
        const white = Math.random() * 2 - 1;
        wData[i] = white * 0.65;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        pData[i] = (b0 + b1 + b2 + b3 + b4 + b5 + white * 0.5362) * 0.08;
      }

      // 1. Mưa rào 2 lớp (nền trầm + hạt mưa rơi)
      const rainLowSrc = ctx.createBufferSource();
      rainLowSrc.buffer = pinkNoiseBuf;
      rainLowSrc.loop = true;
      const rainLowF = ctx.createBiquadFilter();
      rainLowF.type = 'lowpass';
      rainLowF.frequency.value = 680;
      rainLowGain = ctx.createGain();
      rainLowGain.gain.value = 0;
      rainLowSrc.connect(rainLowF);
      rainLowF.connect(rainLowGain);
      rainLowGain.connect(masterGain);
      rainLowSrc.start();

      const rainHighSrc = ctx.createBufferSource();
      rainHighSrc.buffer = whiteNoiseBuf;
      rainHighSrc.loop = true;
      const rainHighF = ctx.createBiquadFilter();
      rainHighF.type = 'bandpass';
      rainHighF.frequency.value = 2600;
      rainHighF.Q.value = 0.9;
      rainHighGain = ctx.createGain();
      rainHighGain.gain.value = 0;
      rainHighSrc.connect(rainHighF);
      rainHighF.connect(rainHighGain);
      rainHighGain.connect(masterGain);
      rainHighSrc.start();

      // 2. Tiếng gió thời tiết
      const windSrc = ctx.createBufferSource();
      windSrc.buffer = pinkNoiseBuf;
      windSrc.loop = true;
      windFilter = ctx.createBiquadFilter();
      windFilter.type = 'bandpass';
      windFilter.frequency.value = 320;
      windFilter.Q.value = 2.2;
      windGain = ctx.createGain();
      windGain.gain.value = 0;
      windSrc.connect(windFilter);
      windFilter.connect(windGain);
      windGain.connect(masterGain);
      windSrc.start();

      started = true;
    } catch {}
  }

  function updateAmbient(rainMix, windMix, snowMix) {
    if (!started || !ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const isSunnyCalm = rainMix < 0.06 && snowMix < 0.06 && windMix < 0.12;
    if (rainLowGain) rainLowGain.gain.setTargetAtTime(isSunnyCalm ? 0 : rainMix * 0.28, now, 0.25);
    if (rainHighGain) rainHighGain.gain.setTargetAtTime(isSunnyCalm ? 0 : rainMix * 0.07, now, 0.25);
    if (windGain) {
      const wVol = isSunnyCalm ? 0 : (windMix * 0.055 + rainMix * 0.024 + snowMix * 0.02);
      windGain.gain.setTargetAtTime(wVol, now, 0.35);
      if (windFilter && !isSunnyCalm) {
        windFilter.frequency.setTargetAtTime(260 + Math.sin(now * 0.7) * 95 + windMix * 160, now, 0.3);
      }
    }
  }

  function playRainDrop(onPuddle) {
    if (!enabled || !started || !ctx || ctx.state !== 'running') return;
    const tMs = performance.now();
    if (tMs - lastRainDropAt < (onPuddle ? 95 : 65)) return;
    lastRainDropAt = tMs;
    const now = ctx.currentTime;
    if (onPuddle) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const f0 = 380 + Math.random() * 190;
      osc.frequency.setValueAtTime(f0, now);
      osc.frequency.exponentialRampToValueAtTime(f0 * 2.15, now + 0.065);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.036, now + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 0.075);
      osc.connect(g); g.connect(masterGain);
      osc.start(now); osc.stop(now + 0.08);
    } else if (whiteNoiseBuf) {
      const src = ctx.createBufferSource();
      src.buffer = whiteNoiseBuf;
      const f = ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = 3200 + Math.random() * 1600;
      f.Q.value = 2.4;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.022, now);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 0.018);
      src.connect(f); f.connect(g); g.connect(masterGain);
      src.start(now, Math.random() * 1.4, 0.022);
    }
  }

  function playThunder() {
    if (!enabled || !started || !ctx || ctx.state !== 'running' || !pinkNoiseBuf) return;
    const tMs = performance.now();
    if (tMs - lastThunderAt < 8500) return;
    lastThunderAt = tMs;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = pinkNoiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(220, now);
    f.frequency.exponentialRampToValueAtTime(55, now + 2.1);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.42, now + 0.09);
    g.gain.exponentialRampToValueAtTime(0.001, now + 2.2);
    src.connect(f); f.connect(g); g.connect(masterGain);
    src.start(now, 0, 2.3);
  }

  function toggle() {
    init();
    enabled = !enabled;
    if (masterGain && ctx) {
      masterGain.gain.setTargetAtTime(enabled ? 0.40 : 0, ctx.currentTime, 0.08);
    }
    return enabled;
  }

  return { init, toggle, updateAmbient, playRainDrop, playThunder };
})();

['click', 'keydown'].forEach(ev => {
  window.addEventListener(ev, () => CitySound.init(), { once: true });
});

window.toggleCitySound = () => {
  const on = CitySound.toggle();
  const btn = document.getElementById('soundBtn');
  if (btn) {
    btn.innerText = on ? '🔊 Âm thanh: BẬT' : '🔇 Âm thanh: TẮT';
    btn.classList.toggle('active', on);
  }
};

// Hệ thống Hạt Tuyết (1.000 bông tuyết lượn theo gió)
const SNOW_COUNT = 1000;
const snowPos = new Float32Array(SNOW_COUNT * 3);
const snowSpeeds = new Float32Array(SNOW_COUNT);
for (let i = 0; i < SNOW_COUNT; i++) {
  snowPos[i * 3] = (Math.random() - 0.5) * 165;
  snowPos[i * 3 + 1] = Math.random() * 54;
  snowPos[i * 3 + 2] = (Math.random() - 0.5) * 155;
  snowSpeeds[i] = 3.0 + Math.random() * 2.2;
}
const snowGeo = new THREE.BufferGeometry();
snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
const snowMat = new THREE.PointsMaterial({ color: 0xffffff, size: 0.42, transparent: true, opacity: 0, depthWrite: false });
const snowPoints = new THREE.Points(snowGeo, snowMat);
scene.add(snowPoints);

// Lá cây bay trong gió
const windLeaves = [];
const leafParticleGeo = new THREE.PlaneGeometry(0.22, 0.14);
const leafParticleMat = new THREE.MeshBasicMaterial({ color: 0x4ade80, side: THREE.DoubleSide, transparent: true, opacity: 0 });
for (let i = 0; i < 36; i++) {
  const lm = new THREE.Mesh(leafParticleGeo, leafParticleMat);
  lm.position.set((Math.random() - 0.5) * 90, 1 + Math.random() * 14, (Math.random() - 0.5) * 80);
  scene.add(lm);
  windLeaves.push({ mesh: lm, phase: Math.random() * 6.28, speed: 6 + Math.random() * 5 });
}

const _mergeTmpMat4 = new THREE.Matrix4();
const _mergeRootInv = new THREE.Matrix4();
const _mergePivotOffset = new THREE.Matrix4();

function mergeStaticGroupByMaterial(rootGroup, { pivotY = 0, freeze = true } = {}) {
  rootGroup.updateMatrixWorld(true);
  _mergeRootInv.copy(rootGroup.matrixWorld).invert();
  if (pivotY !== 0) {
    _mergePivotOffset.makeTranslation(0, -pivotY, 0);
  }

  const buckets = new Map();
  const candidateGroups = new Set();

  function visit(node) {
    if (node !== rootGroup && node.userData && node.userData.noMerge) return;
    if (node.isMesh && node.geometry && node.material && !Array.isArray(node.material)) {
      const geo = node.geometry;
      if (geo.attributes && geo.attributes.position) {
        const hasIndex = geo.index ? 1 : 0;
        const attrNames = Object.keys(geo.attributes).sort().join(',');
        const mat = node.material;
        const key = `${mat.uuid}|${node.castShadow ? 1 : 0}|${node.receiveShadow ? 1 : 0}|${node.renderOrder || 0}|${hasIndex}|${attrNames}`;
        let bucket = buckets.get(key);
        if (!bucket) {
          bucket = {
            mat,
            castShadow: node.castShadow,
            receiveShadow: node.receiveShadow,
            renderOrder: node.renderOrder || 0,
            geos: [],
            nodes: []
          };
          buckets.set(key, bucket);
        }
        const cloned = geo.clone();
        _mergeTmpMat4.multiplyMatrices(_mergeRootInv, node.matrixWorld);
        if (pivotY !== 0) {
          _mergeTmpMat4.premultiply(_mergePivotOffset);
        }
        cloned.applyMatrix4(_mergeTmpMat4);
        bucket.geos.push(cloned);
        bucket.nodes.push(node);
        if (node.parent && node.parent !== rootGroup) {
          candidateGroups.add(node.parent);
        }
      }
    }
    const children = node.children;
    for (let i = 0; i < children.length; i++) {
      visit(children[i]);
    }
  }

  visit(rootGroup);

  buckets.forEach(bucket => {
    if (bucket.geos.length <= 1) {
      for (let i = 0; i < bucket.geos.length; i++) bucket.geos[i].dispose();
      return;
    }
    const finalGeo = mergeGeometries(bucket.geos, false);
    for (let i = 0; i < bucket.geos.length; i++) bucket.geos[i].dispose();
    if (!finalGeo) return;

    for (let i = 0; i < bucket.nodes.length; i++) {
      const m = bucket.nodes[i];
      if (m.parent) m.parent.remove(m);
    }

    const mesh = new THREE.Mesh(finalGeo, bucket.mat);
    mesh.castShadow = bucket.castShadow;
    mesh.receiveShadow = bucket.receiveShadow;
    mesh.renderOrder = bucket.renderOrder;
    if (pivotY !== 0) mesh.position.y = pivotY;
    if (freeze) {
      mesh.matrixAutoUpdate = false;
      mesh.updateMatrix();
    }
    rootGroup.add(mesh);
  });

  candidateGroups.forEach(grp => {
    let cur = grp;
    while (cur && cur !== rootGroup && cur.children.length === 0 && !(cur.userData && cur.userData.noMerge)) {
      const p = cur.parent;
      if (p) p.remove(cur);
      cur = p;
    }
  });
}

const _vcWhite = new THREE.Color(0xffffff);
function mergeMeshesWithVertexColors(rootGroup, targetMat, { freeze = false } = {}) {
  rootGroup.updateMatrixWorld(true);
  _mergeRootInv.copy(rootGroup.matrixWorld).invert();
  const geos = [];
  const nodes = [];
  const candidateGroups = new Set();

  function visit(node) {
    if (node !== rootGroup && node.userData && node.userData.noMerge) return;
    if (node.isMesh && node.geometry && node.geometry.attributes && node.geometry.attributes.position) {
      let g = node.geometry.index ? node.geometry.toNonIndexed() : node.geometry.clone();
      _mergeTmpMat4.multiplyMatrices(_mergeRootInv, node.matrixWorld);
      g.applyMatrix4(_mergeTmpMat4);
      if (g.attributes.uv) g.deleteAttribute('uv');
      if (!g.attributes.normal) g.computeVertexNormals();
      const count = g.attributes.position.count;
      const col = (node.material && !Array.isArray(node.material) && node.material.color) ? node.material.color : _vcWhite;
      const cols = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        cols[i * 3] = col.r;
        cols[i * 3 + 1] = col.g;
        cols[i * 3 + 2] = col.b;
      }
      g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
      geos.push(g);
      nodes.push(node);
      if (node.parent && node.parent !== rootGroup) candidateGroups.add(node.parent);
    }
    const children = node.children;
    for (let i = 0; i < children.length; i++) visit(children[i]);
  }

  visit(rootGroup);
  if (geos.length === 0) return;

  let merged;
  if (geos.length === 1) {
    merged = geos[0];
  } else {
    merged = mergeGeometries(geos, false);
    for (let i = 0; i < geos.length; i++) geos[i].dispose();
    if (!merged) return;
  }

  for (let i = 0; i < nodes.length; i++) {
    if (nodes[i].parent) nodes[i].parent.remove(nodes[i]);
  }
  candidateGroups.forEach(grp => {
    let cur = grp;
    while (cur && cur !== rootGroup && cur.children.length === 0 && !(cur.userData && cur.userData.noMerge)) {
      const p = cur.parent;
      if (p) p.remove(cur);
      cur = p;
    }
  });

  const mesh = new THREE.Mesh(merged, targetMat);
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  if (freeze) {
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
  }
  rootGroup.add(mesh);
  return mesh;
}

const _lambertMatCache = new Map();
function getCachedLambertMat(color) {
  let m = _lambertMatCache.get(color);
  if (!m) {
    m = new THREE.MeshLambertMaterial({ color });
    _lambertMatCache.set(color, m);
  }
  return m;
}
const _vendorMatCache = new Map();
function getCachedStandardMat(color, roughness = 0.55, metalness = 0.0) {
  const key = `${color}|${roughness}|${metalness}`;
  let m = _vendorMatCache.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, roughness, metalness });
    _vendorMatCache.set(key, m);
  }
  return m;
}
const _agentLambertMat = new THREE.MeshLambertMaterial({ vertexColors: true });

// Hệ thống Mây tầng rất cao (y = 52..72) gom thành 2 InstancedMesh (2 draw calls thay cho 42 draw calls)
const clouds = [];
const cloudDayColor = new THREE.Color(0xdbe4ef);
const cloudStormColor = new THREE.Color(0x94a3b8);
const cloudNightColor = new THREE.Color(0x334155);
const cloudDawnColor = new THREE.Color(0xfed7aa);
const cloudCumulusMat = new THREE.MeshLambertMaterial({ color: 0xdbe4ef, transparent: true, opacity: 0.86, depthWrite: false });
const cloudHighMat = new THREE.MeshLambertMaterial({ color: 0xcfdbe8, transparent: true, opacity: 0.64, depthWrite: false });
const cloudPuffGeoA = new THREE.SphereGeometry(1, 7, 5);
const cloudPuffGeoB = new THREE.IcosahedronGeometry(1, 0);

function buildCloudTemplateGeo(puffsCount, flatY) {
  const parts = [];
  for (let j = 0; j < puffsCount; j++) {
    const raw = j % 2 === 0 ? cloudPuffGeoA : cloudPuffGeoB;
    const g = raw.index ? raw.toNonIndexed() : raw.clone();
    if (g.attributes.uv) g.deleteAttribute('uv');
    const tNorm = puffsCount > 1 ? (j / (puffsCount - 1) - 0.5) * 2 : 0;
    const radius = 1.3 + (j % 3) * 0.36;
    const archY = (1 - tNorm * tNorm * 0.72) * (0.42 + (j % 2) * 0.42);
    _mergeTmpMat4.compose(
      new THREE.Vector3(tNorm * 3.0 + Math.sin(j * 1.7) * 0.5, archY, Math.cos(j * 2.1) * 0.9),
      new THREE.Quaternion(),
      new THREE.Vector3(radius * 1.32, radius * flatY, radius * 0.92)
    );
    g.applyMatrix4(_mergeTmpMat4);
    parts.push(g);
  }
  const merged = mergeGeometries(parts, false);
  parts.forEach(p => p.dispose());
  return merged;
}

const _cloudCumulusTemplate = buildCloudTemplateGeo(7, 0.58);
const _cloudHighTemplate = buildCloudTemplateGeo(5, 0.4);
const _cloudDummyObj = new THREE.Object3D();
const CLOUD_CUMULUS_COUNT = 28;
const CLOUD_HIGH_COUNT = 14;
const cloudCumulusInst = new THREE.InstancedMesh(_cloudCumulusTemplate, cloudCumulusMat, CLOUD_CUMULUS_COUNT);
const cloudHighInst = new THREE.InstancedMesh(_cloudHighTemplate, cloudHighMat, CLOUD_HIGH_COUNT);
cloudCumulusInst.frustumCulled = false;
cloudHighInst.frustumCulled = false;
scene.add(cloudCumulusInst, cloudHighInst);

{
  let cumIdx = 0;
  let highIdx = 0;
  for (let i = 0; i < 42; i++) {
    const isHighLayer = i % 3 === 2;
    const instMesh = isHighLayer ? cloudHighInst : cloudCumulusInst;
    const idx = isHighLayer ? highIdx++ : cumIdx++;
    const cloudScale = isHighLayer ? (1.75 + (i % 3) * 0.52) : (1.2 + (i % 4) * 0.36);
    const px = -175 + ((i * 41) % 350);
    const pz = -155 + ((i * 57) % 310);
    const py = isHighLayer ? (64 + (i % 4) * 2.5) : (52 + (i % 5) * 2.2);
    const rotY = (i * 0.85) % (Math.PI * 2);
    _cloudDummyObj.position.set(px, py, pz);
    _cloudDummyObj.rotation.set(0, rotY, 0);
    _cloudDummyObj.scale.setScalar(cloudScale);
    _cloudDummyObj.updateMatrix();
    instMesh.setMatrixAt(idx, _cloudDummyObj.matrix);
    clouds.push({
      instMesh,
      idx,
      x: px,
      y: py,
      z: pz,
      rotY,
      scale: cloudScale,
      baseY: py,
      speed: (isHighLayer ? 1.05 : 0.72) + (i % 5) * 0.2,
      altFactor: isHighLayer ? 0.26 : 0.18,
      phase: i * 0.73
    });
  }
  cloudCumulusInst.instanceMatrix.needsUpdate = true;
  cloudHighInst.instanceMatrix.needsUpdate = true;
}

// Hệ thống Ánh sáng Ngày / Đêm giảm lóe sáng, tương phản dịu mắt & Đổ bóng tối ưu 60FPS
const hemiLight = new THREE.HemisphereLight(0xdcecf7, 0x1e293b, 0.52);
scene.add(hemiLight);

const sun = new THREE.DirectionalLight(0xfff3d6, 1.44);
sun.position.set(34, 48, 34);
sun.castShadow = true;
sun.shadow.mapSize.set(512, 512);
sun.shadow.camera.near = 6;
sun.shadow.camera.far = 148;
sun.shadow.camera.left = -44; sun.shadow.camera.right = 44;
sun.shadow.camera.top = 44; sun.shadow.camera.bottom = -44;
sun.shadow.bias = -0.00045;
sun.shadow.normalBias = 0.035;
scene.add(sun);

const fillLight = new THREE.DirectionalLight(0xbae6fd, 0.22);
fillLight.position.set(-28, 22, -24);
scene.add(fillLight);

// Đèn nội thất & đèn ngoại thất kích hoạt khi chuyển sang Đêm
const interiorLights = [];
const nightEmissiveMats = [];
const nightGlowMeshes = [];

function registerFloorPointLight(parent, x, y, z, color = 0xfff3d6, distance = 26) {
  const pl = new THREE.PointLight(color, 0, distance, 1.4);
  pl.position.set(x, y, z);
  pl.visible = false;
  parent.add(pl);
  interiorLights.push(pl);
  return pl;
}

// Texture procedural 512x512 sắc nét
function makePatternTexture(type, repeatX = 1, repeatY = 1) {
  const cv = document.createElement('canvas');
  cv.width = 512; cv.height = 512;
  const c = cv.getContext('2d');
  if (type === 'grass') {
    c.fillStyle = '#2cb67d';
    c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = i % 3 === 0 ? '#10b981' : i % 3 === 1 ? '#34d399' : '#059669';
      c.fillRect(Math.random() * 512, Math.random() * 512, 3, 8);
    }
  } else if (type === 'granite') {
    // Đá hoa cương (Polished Granite Tiles) vân tinh thể sang trọng
    c.fillStyle = '#bcc6d4';
    c.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 128) {
      for (let x = 0; x < 512; x += 128) {
        c.fillStyle = ((x + y) / 128) % 2 === 0 ? '#cdd6e3' : '#b8c3d1';
        c.fillRect(x + 2, y + 2, 124, 124);
      }
    }
    for (let i = 0; i < 3200; i++) {
      const gx = Math.random() * 512;
      const gy = Math.random() * 512;
      c.fillStyle = i % 4 === 0 ? 'rgba(255,255,255,0.34)' : (i % 4 === 1 ? 'rgba(51,65,85,0.20)' : (i % 4 === 2 ? 'rgba(148,163,184,0.25)' : 'rgba(15,23,42,0.14)'));
      c.fillRect(gx, gy, 2 + (i % 2), 2);
    }
    c.strokeStyle = '#64748b';
    c.lineWidth = 3;
    for (let i = 0; i <= 512; i += 128) {
      c.beginPath(); c.moveTo(i, 0); c.lineTo(i, 512); c.stroke();
      c.beginPath(); c.moveTo(0, i); c.lineTo(512, i); c.stroke();
    }
  } else if (type === 'tile') {
    c.fillStyle = '#c5cdd8';
    c.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 128) {
      for (let x = 0; x < 512; x += 128) {
        c.fillStyle = ((x + y) / 128) % 2 === 0 ? '#d2d9e3' : '#c7cfd9';
        c.fillRect(x + 3, y + 3, 122, 122);
      }
    }
    c.strokeStyle = '#94a3b8';
    c.lineWidth = 4;
    for (let i = 0; i <= 512; i += 128) {
      c.beginPath(); c.moveTo(i, 0); c.lineTo(i, 512); c.stroke();
      c.beginPath(); c.moveTo(0, i); c.lineTo(512, i); c.stroke();
    }
  } else if (type === 'asphalt') {
    c.fillStyle = '#273244';
    c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 4000; i++) {
      c.fillStyle = i % 2 === 0 ? '#1e293b' : '#3b4a62';
      c.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
    }
  } else if (type === 'wood') {
    c.fillStyle = '#9a4d12';
    c.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 12) {
      c.fillStyle = y % 24 === 0 ? '#7c3a0b' : '#b45309';
      c.fillRect(0, y, 512, 5);
    }
  } else if (type === 'pc_ui') {
    c.fillStyle = '#020617'; c.fillRect(0, 0, 512, 512);
    c.fillStyle = '#0369a1'; c.fillRect(0, 0, 512, 46);
    c.fillStyle = '#38bdf8'; c.fillRect(18, 14, 140, 18);
    c.fillStyle = '#0f172a'; c.fillRect(18, 66, 150, 420);
    c.fillStyle = '#1e293b'; c.fillRect(184, 66, 310, 210);
    c.fillStyle = '#0f172a'; c.fillRect(184, 294, 310, 192);
    for (let row = 0; row < 8; row++) {
      c.fillStyle = row % 3 === 0 ? '#38bdf8' : '#475569';
      c.fillRect(32, 86 + row * 42, 95 + (row % 2) * 24, 14);
    }
    c.fillStyle = '#4ade80'; c.fillRect(204, 90, 160, 18);
    c.fillStyle = '#fbbf24'; c.fillRect(204, 126, 220, 14);
    c.fillStyle = '#94a3b8'; c.fillRect(204, 156, 260, 12);
    c.fillStyle = '#64748b'; c.fillRect(204, 182, 210, 12);
    c.fillStyle = '#a855f7'; c.fillRect(204, 320, 180, 16);
    c.fillStyle = '#38bdf8'; c.fillRect(204, 352, 240, 14);
  } else if (type === 'brick_wall') {
    c.fillStyle = '#b45309';
    c.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 32) {
      const offset = (y / 32) % 2 === 0 ? 0 : 32;
      for (let x = -32; x < 512; x += 64) {
        c.fillStyle = ((x + y) % 96 === 0) ? '#9a3412' : '#c2410c';
        c.fillRect(x + offset + 3, y + 3, 58, 26);
      }
    }
  } else if (type === 'stucco') {
    c.fillStyle = '#f5f0e6';
    c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 3200; i++) {
      c.fillStyle = i % 2 === 0 ? 'rgba(148,163,184,0.14)' : 'rgba(255,255,255,0.28)';
      c.fillRect(Math.random() * 512, Math.random() * 512, 4, 4);
    }
  } else if (type === 'roof_clay') {
    c.fillStyle = '#991b1b';
    c.fillRect(0, 0, 512, 512);
    for (let x = 0; x < 512; x += 24) {
      c.fillStyle = '#7f1d1d';
      c.fillRect(x, 0, 5, 512);
      c.fillStyle = '#dc2626';
      c.fillRect(x + 8, 0, 4, 512);
    }
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

const floor1Group = new THREE.Group();
const floor1StructGroup = new THREE.Group();
const floor2Group = new THREE.Group();
const floor3Group = new THREE.Group();
const roofGroup = new THREE.Group();
const parkingGroup = new THREE.Group();
scene.add(floor1Group, floor1StructGroup, floor2Group, floor3Group, roofGroup, parkingGroup);

// Tạo bản đồ Normal nước gợn sóng tuần hoàn & Bóng tiếp xúc mềm cho đồ họa PBR
function makeWaterNormalTexture(repeatX = 4, repeatY = 3) {
  const size = 256;
  const cv = document.createElement('canvas');
  cv.width = size; cv.height = size;
  const c = cv.getContext('2d');
  const img = c.createImageData(size, size);
  const d = img.data;
  for (let y = 0; y < size; y++) {
    const v = (y / size) * Math.PI * 2;
    for (let x = 0; x < size; x++) {
      const u = (x / size) * Math.PI * 2;
      const dx = Math.cos(u * 3 + v * 2) * 0.42 + Math.cos(u * 5 - v * 3) * 0.25 + Math.cos(u * 7 + v * 4) * 0.14;
      const dy = Math.sin(u * 2 - v * 4) * 0.42 + Math.sin(u * 4 + v * 5) * 0.25 + Math.cos(u * 3 - v * 7) * 0.14;
      const idx = (y * size + x) * 4;
      d[idx] = Math.round(128 + dx * 52);
      d[idx + 1] = Math.round(128 + dy * 52);
      d[idx + 2] = 248;
      d[idx + 3] = 255;
    }
  }
  c.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  return tex;
}

function makeSoftShadowTexture() {
  const cv = document.createElement('canvas');
  cv.width = 128; cv.height = 128;
  const c = cv.getContext('2d');
  const g = c.createRadialGradient(64, 64, 10, 64, 64, 62);
  g.addColorStop(0, 'rgba(2, 6, 23, 0.52)');
  g.addColorStop(0.55, 'rgba(2, 6, 23, 0.22)');
  g.addColorStop(1, 'rgba(2, 6, 23, 0)');
  c.fillStyle = g;
  c.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(cv);
}

const waterNormalTex = makeWaterNormalTexture(4, 2);
const canalWaterNormalTex = makeWaterNormalTexture(28, 2);
const softShadowTex = makeSoftShadowTexture();

// Texture nút gạch Lego / Roblox Studio (studs nổi 3D giả lập sắc nét, 0 tải mạng)
function makeRobloxStudTexture(baseHex, studHex, shadowHex, repeatX = 16, repeatY = 16, cols = 4, rows = 4) {
  const size = 256;
  const cv = document.createElement('canvas');
  cv.width = size; cv.height = size;
  const c = cv.getContext('2d');
  c.fillStyle = baseHex;
  c.fillRect(0, 0, size, size);
  const cw = size / cols;
  const ch = size / rows;
  const r = Math.min(cw, ch) * 0.28;
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const cx = (col + 0.5) * cw;
      const cy = (row + 0.5) * ch;
      // Đường ron gạch vuông Roblox nhẹ
      c.strokeStyle = 'rgba(0,0,0,0.08)';
      c.lineWidth = 2;
      c.strokeRect(col * cw + 1, row * ch + 1, cw - 2, ch - 2);
      // Bóng đổ nút stud
      c.fillStyle = shadowHex;
      c.beginPath();
      c.arc(cx + 2, cy + 2.5, r, 0, Math.PI * 2);
      c.fill();
      // Thân nút stud
      c.fillStyle = studHex;
      c.beginPath();
      c.arc(cx, cy, r, 0, Math.PI * 2);
      c.fill();
      // Điểm sáng trên mặt nút stud
      c.fillStyle = 'rgba(255,255,255,0.28)';
      c.beginPath();
      c.arc(cx - r * 0.22, cy - r * 0.22, r * 0.36, 0, Math.PI * 2);
      c.fill();
    }
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

const M = {
  grass: new THREE.MeshStandardMaterial({ map: makeRobloxStudTexture('#22a745', '#2dc653', '#167a31', 26, 20, 4, 4), roughness: 0.42, metalness: 0.04 }),
  pave: new THREE.MeshStandardMaterial({ map: makeRobloxStudTexture('#cbd5e1', '#e2e8f0', '#94a3b8', 18, 12, 4, 4), roughness: 0.38, metalness: 0.06 }),
  granite: new THREE.MeshStandardMaterial({ map: makeRobloxStudTexture('#b8c4d4', '#d1dbe6', '#8a98ab', 18, 12, 4, 4), roughness: 0.28, metalness: 0.1 }),
  inox: new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.88, roughness: 0.16 }),
  asphalt: new THREE.MeshStandardMaterial({ map: makeRobloxStudTexture('#334155', '#3f4f66', '#1e293b', 22, 5, 4, 4), roughness: 0.58, metalness: 0.05 }),
  slab: new THREE.MeshStandardMaterial({ map: makeRobloxStudTexture('#d4dde8', '#e8eef5', '#9aa7b8', 12, 8, 4, 4), roughness: 0.36, metalness: 0.06 }),
  brick: new THREE.MeshStandardMaterial({ map: makeRobloxStudTexture('#c25d36', '#d8724a', '#8c3b1e', 4, 3, 4, 4), roughness: 0.42, metalness: 0.04 }),
  stucco: new THREE.MeshStandardMaterial({ map: makeRobloxStudTexture('#f1eadc', '#fcf8f0', '#cfc4b0', 4, 3, 4, 4), roughness: 0.4, metalness: 0.03 }),
  roofClay: new THREE.MeshStandardMaterial({ map: makeRobloxStudTexture('#dc2626', '#ef4444', '#991b1b', 5, 3, 4, 4), roughness: 0.38, metalness: 0.05 }),
  fenceWall: new THREE.MeshStandardMaterial({ color: 0xd1dbe6, roughness: 0.4, metalness: 0.05 }),
  fenceCap: new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.42, metalness: 0.15 }),
  iron: new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.5, roughness: 0.36 }),
  chrome: new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.72, roughness: 0.24 }),
  glass: new THREE.MeshStandardMaterial({
    color: 0x7dd3fc, transparent: true, opacity: 0.32,
    roughness: 0.1, metalness: 0.16
  }),
  desk: new THREE.MeshStandardMaterial({ color: 0xd5dce5, roughness: 0.38, metalness: 0.05 }),
  wood: new THREE.MeshStandardMaterial({ map: makePatternTexture('wood', 2, 2), roughness: 0.4, metalness: 0.05 }),
  chair: new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.42, metalness: 0.05 }),
  pcBody: new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.28, metalness: 0.5 }),
  pcScreenTex: makePatternTexture('pc_ui', 1, 1),
  folder: new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35, metalness: 0.05 }),
  trunk: new THREE.MeshStandardMaterial({ color: 0x6b3f1d, roughness: 0.48, metalness: 0.03 }),
  leaf1: new THREE.MeshStandardMaterial({ map: makeRobloxStudTexture('#16a34a', '#22c55e', '#117a37', 2, 2, 2, 2), roughness: 0.38, metalness: 0.04 }),
  leaf2: new THREE.MeshStandardMaterial({ map: makeRobloxStudTexture('#22c55e', '#4ade80', '#16a34a', 2, 2, 2, 2), roughness: 0.36, metalness: 0.04 }),
  leaf3: new THREE.MeshStandardMaterial({ map: makeRobloxStudTexture('#4ade80', '#86efac', '#22c55e', 2, 2, 2, 2), roughness: 0.34, metalness: 0.04 }),
  flower: new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.35, metalness: 0.04 }),
  water: new THREE.MeshStandardMaterial({
    color: 0x0284c7, roughness: 0.08, metalness: 0.25,
    normalMap: waterNormalTex, normalScale: new THREE.Vector2(0.42, 0.42),
    transparent: true, opacity: 0.88
  }),
  roadLine: new THREE.MeshBasicMaterial({ color: 0xfde047 }),
  whiteLine: new THREE.MeshBasicMaterial({ color: 0xd8e0ea }),
  headlight: new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xfde047, emissiveIntensity: 0.4 }),
  taillight: new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.45 }),
  lampGlow: new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xfde68a, emissiveIntensity: 0.12 }),
  ceilingLed: new THREE.MeshStandardMaterial({ color: 0xdbeafe, emissive: 0x93c5fd, emissiveIntensity: 0.18 })
};
nightEmissiveMats.push(
  { mat: M.lampGlow, day: 0.12, night: 1.55 },
  { mat: M.ceilingLed, day: 0.18, night: 1.85 },
  { mat: M.headlight, day: 0.3, night: 1.5 },
  { mat: M.taillight, day: 0.3, night: 1.4 }
);

// Bộ nhớ đệm Hình học dùng chung (Giảm >80% RAM & tối ưu tốc độ dựng cảnh)
const _boxGeoCache = new Map();
const _cylGeoCache = new Map();
const _sphereGeoCache = new Map();
const _roundedBoxGeoCache = new Map();
const _torusGeoCache = new Map();
function getCachedBoxGeo(w, h, d) {
  const key = `${Number(w).toFixed(3)}|${Number(h).toFixed(3)}|${Number(d).toFixed(3)}`;
  let geo = _boxGeoCache.get(key);
  if (!geo) {
    geo = new THREE.BoxGeometry(w, h, d);
    _boxGeoCache.set(key, geo);
  }
  return geo;
}
function getCachedRoundedBoxGeo(w, h, d, radius = 0.03, bevelSize = 0.014) {
  const r = Math.min(radius, w * 0.4, d * 0.4);
  const b = Math.min(bevelSize, h * 0.35, r * 0.8);
  const key = `${Number(w).toFixed(3)}|${Number(h).toFixed(3)}|${Number(d).toFixed(3)}|${Number(r).toFixed(3)}|${Number(b).toFixed(3)}`;
  let geo = _roundedBoxGeoCache.get(key);
  if (!geo) {
    const iw = Math.max(0.01, w - 2 * b);
    const id = Math.max(0.01, d - 2 * b);
    const ih = Math.max(0.005, h - 2 * b);
    const ir = Math.max(0.002, Math.min(r, iw * 0.45, id * 0.45));
    const hw = iw / 2, hd = id / 2;
    const shape = new THREE.Shape();
    shape.moveTo(-hw + ir, -hd);
    shape.lineTo(hw - ir, -hd);
    shape.quadraticCurveTo(hw, -hd, hw, -hd + ir);
    shape.lineTo(hw, hd - ir);
    shape.quadraticCurveTo(hw, hd, hw - ir, hd);
    shape.lineTo(-hw + ir, hd);
    shape.quadraticCurveTo(-hw, hd, -hw, hd - ir);
    shape.lineTo(-hw, -hd + ir);
    shape.quadraticCurveTo(-hw, -hd, -hw + ir, -hd);
    geo = new THREE.ExtrudeGeometry(shape, {
      depth: ih,
      bevelEnabled: b > 0.001,
      bevelThickness: b,
      bevelSize: b,
      bevelSegments: 2,
      curveSegments: 4
    });
    geo.rotateX(Math.PI / 2);
    geo.center();
    _roundedBoxGeoCache.set(key, geo);
  }
  return geo;
}
function getCachedTorusGeo(r, tube, rSeg = 8, tSeg = 18) {
  const key = `${Number(r).toFixed(3)}|${Number(tube).toFixed(3)}|${rSeg}|${tSeg}`;
  let geo = _torusGeoCache.get(key);
  if (!geo) {
    geo = new THREE.TorusGeometry(r, tube, rSeg, tSeg);
    _torusGeoCache.set(key, geo);
  }
  return geo;
}
function getCachedCylGeo(rt, rb, h, seg = 12) {
  const key = `${Number(rt).toFixed(3)}|${Number(rb).toFixed(3)}|${Number(h).toFixed(3)}|${seg}`;
  let geo = _cylGeoCache.get(key);
  if (!geo) {
    geo = new THREE.CylinderGeometry(rt, rb, h, seg);
    _cylGeoCache.set(key, geo);
  }
  return geo;
}
function getCachedSphereGeo(r, wSeg = 12, hSeg = 9) {
  const key = `${Number(r).toFixed(3)}|${wSeg}|${hSeg}`;
  let geo = _sphereGeoCache.get(key);
  if (!geo) {
    geo = new THREE.SphereGeometry(r, wSeg, hSeg);
    _sphereGeoCache.set(key, geo);
  }
  return geo;
}

const CAMPUS_PROP_OBSTACLES = [];
function registerCampusObstacle(minX, maxX, minZ, maxZ, floor = 1, label = 'prop') {
  CAMPUS_PROP_OBSTACLES.push({ floor, minX, maxX, minZ, maxZ, label });
}

function addBox(parent, w, h, d, mat, x, y, z, shadow = false) {
  const m = new THREE.Mesh(getCachedBoxGeo(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = shadow;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

function addRoundedBox(parent, w, h, d, mat, x, y, z, shadow = false, radius = 0.03, bevel = 0.012) {
  const m = new THREE.Mesh(getCachedRoundedBoxGeo(w, h, d, radius, bevel), mat);
  m.position.set(x, y, z);
  m.castShadow = shadow;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

function addCyl(parent, rt, rb, h, mat, x, y, z, shadow = false, rotX = 0) {
  const m = new THREE.Mesh(getCachedCylGeo(rt, rb, h, 12), mat);
  m.position.set(x, y, z);
  if (rotX) m.rotation.x = rotX;
  m.castShadow = shadow;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

const ledMarqueeBoards = [];

function makeSign(text, bg = '#0f172a', fg = '#e0f2fe', w = 4.6, h = 0.65, opts = {}) {
  const grp = new THREE.Group();
  grp.userData.noMerge = true;

  const depth = opts.depth || 0.16;
  const rimHex = opts.rimColor || fg || '#38bdf8';
  const chassisMat = getCachedStandardMat(0x0f172a, 0.35, 0.72);
  const rimMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(rimHex) });

  // Khung hộp 3D có chiều sâu & viền LED phát sáng xung quanh
  const housing = new THREE.Mesh(getCachedBoxGeo(w + 0.16, h + 0.14, depth), chassisMat);
  housing.castShadow = false;
  housing.receiveShadow = true;
  grp.add(housing);

  const railT = 0.045;
  const railZ = depth * 0.5 + 0.01;
  const topRail = new THREE.Mesh(getCachedBoxGeo(w + 0.18, railT, 0.04), rimMat);
  topRail.position.set(0, h / 2 + 0.05, railZ);
  const botRail = new THREE.Mesh(getCachedBoxGeo(w + 0.18, railT, 0.04), rimMat);
  botRail.position.set(0, -h / 2 - 0.05, railZ);
  const leftRail = new THREE.Mesh(getCachedBoxGeo(railT, h + 0.14, 0.04), rimMat);
  leftRail.position.set(-w / 2 - 0.06, 0, railZ);
  const rightRail = new THREE.Mesh(getCachedBoxGeo(railT, h + 0.14, 0.04), rimMat);
  rightRail.position.set(w / 2 + 0.06, 0, railZ);
  grp.add(topRail, botRail, leftRail, rightRail);

  const cv = document.createElement('canvas');
  cv.width = 1024; cv.height = 128;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;

  const screenMat = new THREE.MeshBasicMaterial({ map: tex, transparent: true });
  const screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), screenMat);
  screenMesh.position.z = depth * 0.5 + 0.012;
  grp.add(screenMesh);

  if (opts.doubleSided) {
    const backScreen = new THREE.Mesh(new THREE.PlaneGeometry(w, h), screenMat);
    backScreen.position.z = -(depth * 0.5 + 0.012);
    backScreen.rotation.y = Math.PI;
    grp.add(backScreen);
  }

  function renderLedCanvas(str) {
    const c = cv.getContext('2d');
    c.clearRect(0, 0, 1024, 128);
    c.fillStyle = bg === '#0f172a' ? '#040916' : bg;
    c.fillRect(0, 0, 1024, 128);

    // Lưới điểm LED ma trận điện tử
    c.fillStyle = 'rgba(255,255,255,0.06)';
    for (let gy = 8; gy < 128; gy += 12) {
      c.fillRect(0, gy, 1024, 2);
    }
    for (let gx = 0; gx < 1024; gx += 16) {
      c.fillRect(gx, 0, 2, 128);
    }

    const displayStr = `  ★  ${String(str || '').trim()}  ★  `;
    const maxTextW = 970;
    let fontSize = 44;
    c.font = `bold ${fontSize}px Segoe UI, sans-serif`;
    while (c.measureText(displayStr).width > maxTextW && fontSize > 22) {
      fontSize -= 2;
      c.font = `bold ${fontSize}px Segoe UI, sans-serif`;
    }

    c.save();
    c.shadowColor = fg;
    c.shadowBlur = 14;
    c.fillStyle = fg;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(displayStr, 512, 65, maxTextW);
    c.restore();

    tex.needsUpdate = true;
  }

  renderLedCanvas(text);
  const speed = opts.scrollSpeed !== undefined ? opts.scrollSpeed : 0.14;
  ledMarqueeBoards.push({
    tex,
    rimMat,
    baseRimColor: new THREE.Color(rimHex),
    speed,
    phase: ledMarqueeBoards.length * 0.7
  });

  grp.userData.setText = renderLedCanvas;
  grp.userData.screenMesh = screenMesh;
  return grp;
}
// =========================================================================
// 4. KHUÔN VIÊN MỞ RỘNG (109m x 66m, x: -54..55, z: -42..24), SÀN LÁT GẠCH HOA CƯƠNG & HỒ KOI BẮC
// =========================================================================
// Nền khuôn viên lát gạch hoa cương bóng toàn bộ các vùng trống mở rộng (109.4m x 66.4m)
addBox(floor1Group, 109.4, 0.16, 66.4, M.granite, 0.5, -0.14, -9.0);
// Bồn cỏ cảnh quan viền đá gọn đẹp ở hai cánh Tây Bắc & Đông Nam (giữ không gian lát đá hoa cương thông thoáng)
addBox(floor1Group, 26.0, 0.15, 16.0, M.grass, -36.5, -0.11, -29.0);
addBox(floor1Group, 20.0, 0.15, 12.0, M.grass, -38.0, -0.11, 14.0);
addBox(floor1Group, 20.0, 0.15, 10.0, M.grass, 39.5, -0.11, 17.0);
// Trục đường chính & quảng trường sảnh đón uy nghi nối thẳng Cổng chính (z=24) -> Sảnh Lễ tân (z=3.6)
addBox(floor1Group, 14.2, 0.15, 22.8, M.granite, 0, -0.09, 13.8);
// Đường dạo Đông-Tây nối liền Pergola Cánh Tây (x=-38) -> Đài phun/Tượng sách -> Quảng trường Hoa Cương Cánh Đông
addBox(floor1Group, 82.0, 0.14, 5.2, M.granite, 1.5, -0.095, 11.2);
// Lối đá nối thẳng từ Đại lộ sảnh tới Nhà Bảo vệ (x = -9.0, z = 20.2) & dạo bộ sân sau (Hồ Koi, Gazebo, Vườn Thiền, Nhà xe Sau)
addBox(floor1Group, 4.4, 0.14, 9.6, M.granite, -7.8, -0.09, 16.5);
addBox(floor1Group, 46.0, 0.14, 3.2, M.granite, 0.5, -0.095, -24.0);
[-21.5, 28.6].forEach(px => addBox(floor1Group, 3.2, 0.14, 21.0, M.granite, px, -0.095, -16.5));

function buildPerimeterWall(x1, z1, x2, z2) {
  const len = Math.hypot(x2 - x1, z2 - z1);
  const mx = (x1 + x2) / 2, mz = (z1 + z2) / 2;
  const isHoriz = Math.abs(x2 - x1) > Math.abs(z2 - z1);
  addBox(floor1Group, isHoriz ? len : 0.35, 0.9, isHoriz ? 0.35 : len, M.fenceWall, mx, 0.45, mz, true);
  addBox(floor1Group, isHoriz ? len : 0.45, 0.12, isHoriz ? 0.45 : len, M.fenceCap, mx, 0.95, mz);
  addBox(floor1Group, isHoriz ? len : 0.08, 0.08, isHoriz ? 0.08 : len, M.iron, mx, 1.75, mz);
  const steps = Math.max(1, Math.floor(len / 5));
  for (let i = 0; i <= steps; i++) {
    const px = x1 + (x2 - x1) * (i / steps);
    const pz = z1 + (z2 - z1) * (i / steps);
    addBox(floor1Group, 0.55, 1.95, 0.55, M.fenceWall, px, 0.975, pz, true);
    addBox(floor1Group, 0.65, 0.14, 0.65, M.fenceCap, px, 2.0, pz);
  }
}
buildPerimeterWall(-54, -42, 55, -42);
buildPerimeterWall(-54, -42, -54, 24);
// Tường bao Đông chia khúc chừa 2 cổng riêng biệt tại Nhà xe phía sau: Cổng Ô tô (z: -35.5..-28.5) & Cổng Xe máy (z: -24.5..-20.5)
buildPerimeterWall(55, -42, 55, -35.5);
buildPerimeterWall(55, -28.5, 55, -24.5);
buildPerimeterWall(55, -20.5, 55, 24);
// Tường bao Nam: đóng kín hoàn toàn hai bên Cổng chính (bãi xe đã dời ra phía sau công ty)
buildPerimeterWall(-54, 24, -7.2, 24);
buildPerimeterWall(7.2, 24, 55, 24);

// Cổng chính hiện đại rộng 14.4m thẳng trục Sảnh Lễ tân (hoàn toàn không có vật cản)
addBox(floor1Group, 1.1, 4.1, 1.1, M.fenceWall, -7.2, 2.05, 24.0, true);
addBox(floor1Group, 1.1, 4.1, 1.1, M.fenceWall, 7.2, 2.05, 24.0, true);
addBox(floor1Group, 16.4, 0.65, 1.5, M.iron, 0, 4.25, 24.0, true);
addBox(floor1Group, 15.8, 0.1, 1.1, M.lampGlow, 0, 3.9, 24.0);
const gateBanner = makeSign('CỔNG CHÍNH – TẬP ĐOÀN TRUYỆN NGẮN AI 3D', '#0f172a', '#fbbf24', 13.0, 0.9);
gateBanner.position.set(0, 4.25, 24.8);
gateBanner.userData.noMerge = true;
floor1Group.add(gateBanner);

window.applyGateTitle = () => {
  const newText = document.getElementById('gateTitleInput')?.value.trim();
  if (!newText) return;
  if (gateBanner.userData && typeof gateBanner.userData.setText === 'function') {
    gateBanner.userData.setText(newText);
  }
  showToast('🏛️ Đã cập nhật biển hiệu LED 3D Cổng chính trên mô hình!');
};

// Cổng trượt tự động 2 cánh phủ kín toàn bộ lối vào (từ x = -6.65 đến +6.65)
const gateLeftLeaf = new THREE.Group();
const gateRightLeaf = new THREE.Group();
const gateFrameMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.72, roughness: 0.28 });
const gateBarMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.8, roughness: 0.25 });
const gateLedMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 1.1 });

function buildSlidingGateLeaf(leafGroup, width) {
  // Khung trên, dưới & 2 đầu cánh cổng
  addBox(leafGroup, width, 0.14, 0.14, gateFrameMat, 0, 1.85, 0, true);
  addBox(leafGroup, width, 0.16, 0.16, gateFrameMat, 0, 0.15, 0, true);
  addBox(leafGroup, 0.16, 1.85, 0.16, gateFrameMat, -width / 2 + 0.08, 1.0, 0, true);
  addBox(leafGroup, 0.16, 1.85, 0.16, gateFrameMat, width / 2 - 0.08, 1.0, 0, true);
  // Các song đứng hiện đại
  const barCount = 11;
  for (let i = 1; i < barCount; i++) {
    const bx = -width / 2 + (width / barCount) * i;
    addBox(leafGroup, 0.07, 1.65, 0.07, gateBarMat, bx, 1.0, 0, true);
  }
  // Đèn LED báo trạng thái đóng (đỏ) / mở (xanh) trên đỉnh cổng
  addBox(leafGroup, 0.35, 0.12, 0.18, gateLedMat, 0, 1.98, 0);
}

buildSlidingGateLeaf(gateLeftLeaf, 6.65);
buildSlidingGateLeaf(gateRightLeaf, 6.65);
gateLeftLeaf.position.set(-3.325, 0, 23.45);
gateRightLeaf.position.set(3.325, 0, 23.45);
gateLeftLeaf.userData.noMerge = true;
gateRightLeaf.userData.noMerge = true;
floor1Group.add(gateLeftLeaf, gateRightLeaf);
let lastGateOpenState = null;

// Hồ cảnh quan sân sau mở rộng phía Bắc HQ (16m x 6.6m, z = -29.0), cầu vòm gỗ & Chòi nghỉ Gazebo
const KOI_POND_Z = -29.0;
const waterGeo = new THREE.PlaneGeometry(16.0, 6.6, 24, 14);
waterGeo.rotateX(-Math.PI / 2);
const waterBaseY = Float32Array.from(waterGeo.attributes.position.array);
const waterMesh = new THREE.Mesh(waterGeo, M.water);
waterMesh.position.set(0, 0.06, KOI_POND_Z);
waterMesh.receiveShadow = true;
waterMesh.userData.noMerge = true;
floor1Group.add(waterMesh);

addBox(floor1Group, 16.6, 0.32, 0.35, M.fenceCap, 0, 0.08, KOI_POND_Z + 3.4);
addBox(floor1Group, 16.6, 0.32, 0.35, M.fenceCap, 0, 0.08, KOI_POND_Z - 3.4);
addBox(floor1Group, 0.35, 0.32, 7.1, M.fenceCap, -8.15, 0.08, KOI_POND_Z);
addBox(floor1Group, 0.35, 0.32, 7.1, M.fenceCap, 8.15, 0.08, KOI_POND_Z);
addBox(floor1Group, 2.4, 0.18, 7.4, M.wood, 0, 0.24, KOI_POND_Z, true);
[-11.2, 11.2].forEach(bx => {
  addBox(floor1Group, 2.6, 0.45, 0.65, M.wood, bx, 0.22, KOI_POND_Z + 3.0, true);
  addBox(floor1Group, 2.6, 0.52, 0.1, M.wood, bx, 0.66, KOI_POND_Z + 2.7);
});

// Chòi nghỉ Gazebo sân sau bên cạnh hồ (x = -16.5, z = -29.0) — nâng cấp bậc thềm, lan can gỗ & mái chóp có chóp đồng
addRoundedBox(floor1Group, 4.7, 0.14, 4.7, M.fenceCap, -16.5, 0.06, KOI_POND_Z, false, 0.05, 0.015);
addRoundedBox(floor1Group, 4.3, 0.16, 4.3, M.wood, -16.5, 0.18, KOI_POND_Z, true, 0.04, 0.012);
[[-18.3, KOI_POND_Z - 1.8], [-14.7, KOI_POND_Z - 1.8], [-18.3, KOI_POND_Z + 1.8], [-14.7, KOI_POND_Z + 1.8]].forEach(([gx, gz]) => {
  addCyl(floor1Group, 0.12, 0.15, 0.24, M.fenceCap, gx, 0.3, gz, false);
  addCyl(floor1Group, 0.085, 0.095, 2.75, M.iron, gx, 1.5, gz, true);
});
// Lan can gỗ xung quanh chòi nghỉ (chừa mặt phía hồ)
addRoundedBox(floor1Group, 3.6, 0.08, 0.12, M.wood, -16.5, 0.95, KOI_POND_Z - 1.8, false, 0.02, 0.008);
addRoundedBox(floor1Group, 0.12, 0.08, 3.6, M.wood, -18.3, 0.95, KOI_POND_Z, false, 0.02, 0.008);
// Bàn trà nhỏ & ghế ngồi trong chòi
addCyl(floor1Group, 0.45, 0.45, 0.06, M.wood, -16.5, 0.72, KOI_POND_Z, true);
addCyl(floor1Group, 0.06, 0.16, 0.48, M.iron, -16.5, 0.46, KOI_POND_Z, false);
addRoundedBox(floor1Group, 3.85, 0.14, 3.85, M.iron, -16.5, 2.86, KOI_POND_Z, true, 0.03, 0.01);
const gazeboRoof = new THREE.Mesh(new THREE.ConeGeometry(3.6, 1.35, 4), M.roofClay);
gazeboRoof.position.set(-16.5, 3.55, KOI_POND_Z);
gazeboRoof.rotation.y = Math.PI / 4;
gazeboRoof.castShadow = true;
floor1Group.add(gazeboRoof);
const gazeboFinial = new THREE.Mesh(getCachedSphereGeo(0.14, 10, 8), M.chrome);
gazeboFinial.position.set(-16.5, 4.26, KOI_POND_Z);
floor1Group.add(gazeboFinial);

// Hạt nước phun đài phun sân sau
const fountainDrops = [];
const dropGeo = new THREE.SphereGeometry(0.055, 6, 6);
const dropMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.85 });
[-4.6, 4.6].forEach(fx => {
  addBox(floor1Group, 0.32, 0.22, 0.32, M.chrome, fx, 0.11, KOI_POND_Z);
  for (let i = 0; i < 12; i++) {
    const drop = new THREE.Mesh(dropGeo, dropMat);
    drop.userData.noMerge = true;
    const angle = (i / 12) * Math.PI * 2;
    floor1Group.add(drop);
    fountainDrops.push({
      mesh: drop,
      ox: fx,
      oz: KOI_POND_Z,
      vx: Math.cos(angle) * 0.52,
      vz: Math.sin(angle) * 0.52,
      phase: (i / 12) + (fx > 0 ? 0.5 : 0)
    });
  }
});

// 6 Cá Koi bơi trong hồ mở rộng
const koiFish = [];
const koiColors = [0xf97316, 0xfef2f2, 0xfbbf24];
for (let i = 0; i < 6; i++) {
  const fg = new THREE.Group();
  fg.userData.noMerge = true;
  const body = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 10, 8),
    new THREE.MeshStandardMaterial({ color: koiColors[i % koiColors.length], roughness: 0.3 })
  );
  body.scale.set(0.7, 0.65, 2.1);
  fg.add(body);
  const tail = new THREE.Mesh(
    new THREE.ConeGeometry(0.1, 0.22, 4),
    new THREE.MeshStandardMaterial({ color: 0xfef2f2, roughness: 0.4 })
  );
  tail.rotation.x = Math.PI / 2;
  tail.position.z = -0.32;
  fg.add(tail);
  floor1Group.add(fg);
  koiFish.push({
    group: fg,
    tail,
    cx: (i % 2 === 0 ? -4.0 : 4.0),
    cz: KOI_POND_Z,
    rx: 2.0 + (i % 2) * 0.55,
    rz: 1.9,
    speed: 0.5 + i * 0.1,
    phase: i * 1.1
  });
}

// Đèn sân vườn quanh hồ
[[-8.6, KOI_POND_Z + 3.5], [8.6, KOI_POND_Z + 3.5], [-8.6, KOI_POND_Z - 3.5], [8.6, KOI_POND_Z - 3.5]].forEach(([lx, lz]) => {
  addBox(floor1Group, 0.14, 0.7, 0.14, M.iron, lx, 0.35, lz);
  addBox(floor1Group, 0.24, 0.18, 0.24, M.lampGlow, lx, 0.78, lz);
});

// Cây xanh khối vuông phong cách Lego / Roblox Studio: thân lớn chắc khỏe, tán lá khối vuông dày & tươi sáng hơn
const treeCrowns = [];
const treeBarkMat = new THREE.MeshStandardMaterial({ map: makeRobloxStudTexture('#6b3f1d', '#854d27', '#4a2b13', 2, 3, 2, 2), roughness: 0.48, metalness: 0.03 });
const treeBlossomGoldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.36, metalness: 0.04 });
const treeSoftShadowMat = new THREE.MeshBasicMaterial({ map: softShadowTex, transparent: true, opacity: 0.58, depthWrite: false });
const treeShadowPlaneGeo = new THREE.PlaneGeometry(4.4, 4.4);

function buildBotanicalCrown(parent, scale, primaryMat, secondaryMat, accentMat, isAnimated = false) {
  const crown = new THREE.Group();
  if (isAnimated) crown.userData.noMerge = true;
  crown.position.set(0, 2.35 * scale, 0);
  // Tán lá xếp tầng khối vuông dày dặn kiểu Lego / Roblox Studio
  const blocks = [
    // Tầng đáy rộng & dày
    [0, 0.38, 0, 2.65, 1.05, 2.65, primaryMat],
    [-1.15, 0.25, 0.72, 1.35, 0.92, 1.35, secondaryMat],
    [1.18, 0.32, -0.68, 1.4, 0.95, 1.4, secondaryMat],
    [0.24, 0.28, 1.22, 1.32, 0.88, 1.22, accentMat],
    [-0.78, 0.36, -1.08, 1.38, 0.92, 1.32, primaryMat],
    // Tầng giữa dày tươi
    [0, 1.18, 0, 2.25, 0.98, 2.25, secondaryMat],
    [-0.86, 1.12, -0.42, 1.25, 0.86, 1.25, accentMat],
    [0.88, 1.08, 0.52, 1.28, 0.84, 1.28, primaryMat],
    // Tầng đỉnh vuông gọn
    [0, 1.92, 0, 1.55, 0.82, 1.55, accentMat],
    [0.12, 2.48, -0.06, 0.96, 0.56, 0.96, accentMat]
  ];
  blocks.forEach(([px, py, pz, bw, bh, bd, mat], bi) => {
    const m = new THREE.Mesh(getCachedBoxGeo(bw * scale, bh * scale, bd * scale), mat);
    m.position.set(px * scale, py * scale, pz * scale);
    m.castShadow = isAnimated && bi === 0;
    m.receiveShadow = true;
    crown.add(m);
  });
  if (isAnimated) mergeStaticGroupByMaterial(crown, { freeze: false });
  parent.add(crown);
  return crown;
}

function addDetailedTree(x, z, scale = 1, hasFlowers = false) {
  const g = new THREE.Group();
  // Bồn đá khối vuông Lego 2 tầng + đất + rễ vuông lớn
  addBox(g, 2.05 * scale, 0.2, 2.05 * scale, M.fenceCap, 0, 0.1, 0, false);
  addBox(g, 1.75 * scale, 0.24, 1.75 * scale, M.fenceWall, 0, 0.14, 0, false);
  addBox(g, 1.52 * scale, 0.28, 1.52 * scale, M.trunk, 0, 0.16, 0, false);

  // Thân cây vuông lớn chắc khỏe (kích thước lớn hơn hẳn cây cũ)
  const rootFlare = new THREE.Mesh(getCachedBoxGeo(0.95 * scale, 0.42 * scale, 0.95 * scale), treeBarkMat);
  rootFlare.position.y = 0.36 * scale;
  g.add(rootFlare);

  const trunkMain = new THREE.Mesh(getCachedBoxGeo(0.68 * scale, 2.45 * scale, 0.68 * scale), treeBarkMat);
  trunkMain.position.y = 1.48 * scale;
  trunkMain.castShadow = true;
  trunkMain.receiveShadow = true;
  g.add(trunkMain);

  // 4 cành khối vuông vươn ra đỡ tán lá rộng
  [
    [0.52, 2.05, 0.18, 0.72, 0.28, 0.28],
    [-0.52, 2.08, -0.18, 0.72, 0.28, 0.28],
    [0.14, 2.12, 0.52, 0.28, 0.28, 0.72],
    [-0.14, 2.0, -0.52, 0.28, 0.28, 0.72]
  ].forEach(([bx, by, bz, bw, bh, bd]) => {
    const limb = new THREE.Mesh(getCachedBoxGeo(bw * scale, bh * scale, bd * scale), treeBarkMat);
    limb.position.set(bx * scale, by * scale, bz * scale);
    limb.castShadow = true;
    g.add(limb);
  });

  const crown = buildBotanicalCrown(g, scale, M.leaf1, M.leaf2, hasFlowers ? treeBlossomGoldMat : M.leaf3, true);
  treeCrowns.push({ mesh: crown, phase: x * 0.4 + z * 0.3 });

  if (hasFlowers) {
    [[-0.58, 0.58], [0.58, 0.58], [-0.58, -0.58], [0.58, -0.58]].forEach(([fx, fz]) => {
      addBox(g, 0.42 * scale, 0.30 * scale, 0.42 * scale, M.leaf2, fx * scale, 0.34 * scale, fz * scale, false);
      addBox(g, 0.22 * scale, 0.22 * scale, 0.22 * scale, M.flower, fx * scale, 0.52 * scale, fz * scale, false);
    });
  }

  const tShadow = new THREE.Mesh(treeShadowPlaneGeo, treeSoftShadowMat);
  tShadow.rotation.x = -Math.PI / 2;
  tShadow.position.y = 0.025;
  tShadow.scale.setScalar(scale);
  g.add(tShadow);

  g.position.set(x, 0, z);
  floor1Group.add(g);
  registerCampusObstacle(x - 0.95 * scale, x + 0.95 * scale, z - 0.95 * scale, z + 0.95 * scale, 1, 'tree');
}

// Đăng ký hồ cá Koi vào danh sách vật cản không thể đi xuyên
registerCampusObstacle(-8.4, 8.4, KOI_POND_Z - 3.6, KOI_POND_Z + 3.6, 1, 'koi_pond');

[-42, -32, -22, 16, 26].forEach(tx => addDetailedTree(tx, -38.8, 1.15, true));
[-49, -27].forEach(tx => addDetailedTree(tx, -39.5, 1.25, false));
// Cây xanh sân trước đặt hẳn sang 2 bên cánh, giữ lối cổng - sảnh và quảng trường hoa cương thông thoáng 100%
[-44, -30, -21, 17.5, 24.5, 34.5, 45.5].forEach(tx => addDetailedTree(tx, 19.8, 1.0, true));
[-51.2].forEach(tx => { for (let tz = -30; tz <= 16; tz += 11.0) addDetailedTree(tx, tz, 1.08, false); });
[52.5].forEach(tx => { for (let tz = -12; tz <= 16; tz += 12.0) addDetailedTree(tx, tz, 1.04, true); });

// Trang trí sân công ty đầy sức sống: Đài phun nước sách vàng, Giàn hoa Pergola đọc sách, Vườn Thiền & Trụ đèn cảnh quan
(function buildCourtyardLandscaping() {
  const stonePlazaMat = getCachedLambertMat(0xc2cbd6);
  const graniteMat = getCachedLambertMat(0x475569);
  const goldAccentMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.28, metalness: 0.72 });
  const zenGravelMat = getCachedLambertMat(0xc8d0dc);
  const hedgeMat = getCachedLambertMat(0x166534);

  // 1. Thảm cỏ + Giàn hoa gỗ Pergola đọc sách Cánh Tây (x = -35.0, z = 10.5) kết nối trực tiếp trục đá z=11.2
  addBox(floor1Group, 13.0, 0.14, 18.0, M.grass, -35.0, -0.1, 10.5);
  addBox(floor1Group, 3.2, 0.15, 18.0, M.pave, -35.0, -0.09, 10.5);
  addRoundedBox(floor1Group, 6.4, 0.18, 5.4, stonePlazaMat, -35.0, 0.04, 10.5, true, 0.08, 0.02);
  [[-37.6, 8.3], [-32.4, 8.3], [-37.6, 12.7], [-32.4, 12.7]].forEach(([px, pz]) => {
    addRoundedBox(floor1Group, 0.34, 0.24, 0.34, graniteMat, px, 0.22, pz, false, 0.03, 0.01);
    addRoundedBox(floor1Group, 0.22, 2.86, 0.22, M.wood, px, 1.54, pz, true, 0.02, 0.008);
  });
  [-37.6, -32.4].forEach(px => {
    addRoundedBox(floor1Group, 0.24, 0.18, 4.9, M.wood, px, 2.94, 10.5, true, 0.02, 0.008);
  });
  for (let bz = 8.4; bz <= 12.6; bz += 0.6) {
    addRoundedBox(floor1Group, 5.9, 0.11, 0.14, M.wood, -35.0, 3.04, bz, true, 0.02, 0.006);
  }
  // Dây leo hoa trên mái Pergola
  [[-36.8, 9.1], [-33.2, 9.5], [-36.2, 11.9], [-33.8, 11.6]].forEach(([vx, vz]) => {
    const vine = new THREE.Mesh(getCachedSphereGeo(0.32, 8, 6), M.leaf2);
    vine.scale.set(1.4, 0.55, 1.2);
    vine.position.set(vx, 3.12, vz);
    floor1Group.add(vine);
  });
  addRoundedBox(floor1Group, 1.85, 0.08, 1.12, M.wood, -35.0, 0.76, 10.5, true, 0.04, 0.012);
  [-35.75, -34.25].forEach(lx => addCyl(floor1Group, 0.04, 0.05, 0.68, M.iron, lx, 0.42, 10.5, false));
  [-36.55, -33.45].forEach(bx => {
    addRoundedBox(floor1Group, 0.56, 0.07, 1.85, M.wood, bx, 0.48, 10.5, true, 0.03, 0.01);
    [-9.75, -11.25].forEach(lz => addCyl(floor1Group, 0.035, 0.04, 0.38, M.iron, bx, 0.28, -lz, false));
  });
  registerCampusObstacle(-38.1, -31.9, 7.9, 13.1, 1, 'west_pergola');

  // 2. Đài phun nước Biểu tượng 2 tầng Sân trước bên Tây (x = -14.5, z = 14.8)
  addRoundedBox(floor1Group, 5.4, 0.16, 5.4, stonePlazaMat, -14.5, 0.05, 14.8, true, 0.12, 0.02);
  addCyl(floor1Group, 2.02, 2.18, 0.48, graniteMat, -14.5, 0.32, 14.8, true);
  addCyl(floor1Group, 1.82, 1.82, 0.12, M.water, -14.5, 0.52, 14.8, false);
  const fRimLower = new THREE.Mesh(getCachedTorusGeo(2.04, 0.11, 8, 24), stonePlazaMat);
  fRimLower.rotation.x = Math.PI / 2;
  fRimLower.position.set(-14.5, 0.56, 14.8);
  floor1Group.add(fRimLower);
  addCyl(floor1Group, 0.3, 0.44, 1.05, stonePlazaMat, -14.5, 0.92, 14.8, true);
  addCyl(floor1Group, 0.95, 0.32, 0.26, stonePlazaMat, -14.5, 1.38, 14.8, true);
  addCyl(floor1Group, 0.84, 0.84, 0.06, M.water, -14.5, 1.49, 14.8, false);
  addCyl(floor1Group, 0.14, 0.2, 0.58, graniteMat, -14.5, 1.72, 14.8, true);
  const fRing = new THREE.Mesh(getCachedSphereGeo(0.24, 12, 9), goldAccentMat);
  fRing.position.set(-14.5, 2.1, 14.8);
  floor1Group.add(fRing);
  registerCampusObstacle(-17.1, -11.9, 12.2, 17.4, 1, 'fountain');

  // 3. Tượng đài Quyển Sách Vàng sáng tạo bên Đông Sảnh (x = 14.5, z = 14.8) — đế giật cấp & trang sách cong
  addRoundedBox(floor1Group, 5.4, 0.16, 5.4, stonePlazaMat, 14.5, 0.05, 14.8, true, 0.12, 0.02);
  addRoundedBox(floor1Group, 2.35, 0.32, 2.35, graniteMat, 14.5, 0.26, 14.8, true, 0.06, 0.015);
  addRoundedBox(floor1Group, 1.75, 0.34, 1.75, stonePlazaMat, 14.5, 0.58, 14.8, true, 0.05, 0.012);
  addRoundedBox(floor1Group, 1.25, 0.88, 1.25, graniteMat, 14.5, 1.15, 14.8, true, 0.04, 0.012);
  addCyl(floor1Group, 0.08, 0.08, 1.05, goldAccentMat, 14.5, 1.72, 14.8, true, Math.PI / 2);
  const bookLeft = addRoundedBox(floor1Group, 0.78, 0.09, 1.04, goldAccentMat, 14.18, 1.78, 14.8, true, 0.03, 0.01);
  bookLeft.rotation.z = 0.32;
  const bookRight = addRoundedBox(floor1Group, 0.78, 0.09, 1.04, goldAccentMat, 14.82, 1.78, 14.8, true, 0.03, 0.01);
  bookRight.rotation.z = -0.32;
  addRoundedBox(floor1Group, 0.68, 0.05, 0.96, stonePlazaMat, 14.21, 1.84, 14.8, false, 0.02, 0.008).rotation.z = 0.32;
  addRoundedBox(floor1Group, 0.68, 0.05, 0.96, stonePlazaMat, 14.79, 1.84, 14.8, false, 0.02, 0.008).rotation.z = -0.32;
  registerCampusObstacle(11.9, 17.1, 12.2, 17.4, 1, 'book_monument');

  // 4. Bồn hoa cảnh quan + Ghế nan gỗ tựa lưng + Trụ đèn cảnh quan dọc Đại lộ Sảnh chính (x = ±7.8)
  [-7.8, 7.8].forEach(bx => {
    [7.2, 11.4, 15.8, 20.4].forEach(bz => {
      addCyl(floor1Group, 0.14, 0.18, 0.12, M.fenceCap, bx, 0.06, bz, false);
      addCyl(floor1Group, 0.11, 0.13, 0.78, M.iron, bx, 0.45, bz, true);
      addCyl(floor1Group, 0.14, 0.14, 0.2, M.lampGlow, bx, 0.92, bz, false);
      addCyl(floor1Group, 0.18, 0.14, 0.07, M.iron, bx, 1.04, bz, false);
      registerCampusObstacle(bx - 0.3, bx + 0.3, bz - 0.3, bz + 0.3, 1, 'bollard');
    });
    // Khóm cây cảnh viền đá & ghế nan gỗ ngoài trời có tay vịn sắt
    const hx = bx + (bx < 0 ? -1.4 : 1.4);
    addRoundedBox(floor1Group, 1.24, 0.22, 3.32, M.fenceCap, hx, 0.11, 8.6, false, 0.04, 0.01);
    addRoundedBox(floor1Group, 1.06, 0.52, 3.12, hedgeMat, hx, 0.36, 8.6, true, 0.14, 0.04);
    // Ghế công viên nan gỗ
    addRoundedBox(floor1Group, 0.56, 0.07, 2.24, M.wood, hx, 0.44, 19.6, true, 0.02, 0.008);
    addRoundedBox(floor1Group, 0.07, 0.42, 2.24, M.wood, hx + (bx < 0 ? -0.24 : 0.24), 0.68, 19.6, true, 0.02, 0.008);
    [18.7, 20.5].forEach(lz => {
      addBox(floor1Group, 0.52, 0.42, 0.07, M.iron, hx, 0.22, lz);
      addBox(floor1Group, 0.56, 0.06, 0.07, M.iron, hx, 0.58, lz);
    });
    registerCampusObstacle(bx + (bx < 0 ? -2.0 : 0.8), bx + (bx < 0 ? -0.8 : 2.0), 7.0, 10.2, 1, 'hedge');
    registerCampusObstacle(bx + (bx < 0 ? -1.9 : 0.9), bx + (bx < 0 ? -0.9 : 1.9), 18.4, 20.8, 1, 'bench');
  });

  // 5. Vườn Thiền Đá Trắng xám & Đèn đá Nhật Tōrō phía Đông Bắc (x = 18.8, z = -29.0) + nối lối dạo sân sau
  addBox(floor1Group, 3.2, 0.15, 3.8, M.granite, -16.5, -0.09, -25.6);
  addBox(floor1Group, 3.2, 0.15, 3.8, M.granite, 18.8, -0.09, -25.6);
  addBox(floor1Group, 7.2, 0.14, 6.2, zenGravelMat, 18.8, 0.04, KOI_POND_Z, true);
  [[17.2, -28.0, 0.62], [19.8, -30.2, 0.48], [20.5, -27.4, 0.38]].forEach(([rx, rz, rr]) => {
    const rock = new THREE.Mesh(getCachedSphereGeo(rr, 8, 6), graniteMat);
    rock.scale.set(1.3, 0.68, 1.0);
    rock.position.set(rx, rr * 0.45, rz);
    rock.castShadow = true;
    floor1Group.add(rock);
  });
  addBox(floor1Group, 0.42, 0.95, 0.42, stonePlazaMat, 16.0, 0.52, KOI_POND_Z + 2.2, true);
  addBox(floor1Group, 0.62, 0.18, 0.62, M.lampGlow, 16.0, 1.08, KOI_POND_Z + 2.2, false);
  registerCampusObstacle(15.2, 22.4, KOI_POND_Z - 3.1, KOI_POND_Z + 3.1, 1, 'zen_garden');

  // 6. Quảng trường Hoa Cương & Vườn Café Sáng tạo Cánh Đông (x = 34..50, z = -10..18 — thế chỗ bãi xe cũ)
  addRoundedBox(floor1Group, 16.4, 0.12, 20.0, M.granite, 41.0, -0.02, 4.0, false, 0.12, 0.02);
  addRoundedBox(floor1Group, 6.8, 0.16, 6.8, stonePlazaMat, 41.0, 0.04, 4.0, true, 0.14, 0.02);
  // 2 cụm bàn café dù che ngoài trời cho nhân viên sáng tạo nghỉ ngơi
  [[37.0, 10.5], [45.0, 10.5], [41.0, -3.5]].forEach(([cx, cz]) => {
    addCyl(floor1Group, 0.68, 0.68, 0.06, M.wood, cx, 0.76, cz, true);
    addCyl(floor1Group, 0.06, 0.08, 0.74, M.iron, cx, 0.37, cz, false);
    addCyl(floor1Group, 0.035, 0.04, 2.45, M.chrome, cx, 1.98, cz, false);
    const umbrellaCanopy = new THREE.Mesh(new THREE.ConeGeometry(1.45, 0.42, 8), M.roofClay);
    umbrellaCanopy.position.set(cx, 3.05, cz);
    umbrellaCanopy.castShadow = true;
    floor1Group.add(umbrellaCanopy);
    [-0.95, 0.95].forEach(ox => {
      addRoundedBox(floor1Group, 0.46, 0.44, 0.46, M.chair, cx + ox, 0.24, cz, true, 0.04, 0.01);
    });
    registerCampusObstacle(cx - 1.25, cx + 1.25, cz - 0.9, cz + 0.9, 1, 'east_cafe_table');
  });
  // Bồn hoa cảnh quan & dải đèn trang trí Cánh Đông
  [34.2, 47.8].forEach(hx => {
    addRoundedBox(floor1Group, 1.3, 0.26, 4.6, M.fenceCap, hx, 0.13, 4.0, false, 0.05, 0.01);
    addRoundedBox(floor1Group, 1.05, 0.56, 4.2, hedgeMat, hx, 0.42, 4.0, true, 0.15, 0.04);
    registerCampusObstacle(hx - 0.75, hx + 0.75, 1.7, 6.3, 1, 'east_hedge');
  });
  // Đài điêu khắc bút lông & bảng chữ sáng tạo giữa Quảng trường Cánh Đông
  addRoundedBox(floor1Group, 2.2, 0.34, 2.2, graniteMat, 41.0, 0.25, 4.0, true, 0.06, 0.015);
  addCyl(floor1Group, 0.16, 0.32, 1.8, goldAccentMat, 41.0, 1.25, 4.0, true);
  const eastArtOrb = new THREE.Mesh(getCachedSphereGeo(0.42, 12, 10), goldAccentMat);
  eastArtOrb.position.set(41.0, 2.35, 4.0);
  floor1Group.add(eastArtOrb);
  registerCampusObstacle(39.6, 42.4, 2.6, 5.4, 1, 'east_sculpture');
})();

// Khởi tạo GLTFLoader + DRACOLoader trước khi tải các mô hình .glb
const dracoLoader = new DRACOLoader();
dracoLoader.setDecoderPath('https://unpkg.com/three@0.160.0/examples/jsm/libs/draco/');
const gltfLoader = new GLTFLoader();
gltfLoader.setDRACOLoader(dracoLoader);

// Tải sẵn mô hình xe .glb một lần duy nhất và tự chuẩn hóa kích thước
let carGlbTemplate = null;
const pendingCarHolders = [];


gltfLoader.load(
  '/models/car.glb',
  (gltf) => {
    const raw = gltf.scene;
    const box = new THREE.Box3().setFromObject(raw);
    const size = new THREE.Vector3();
    box.getSize(size);
    const maxHoriz = Math.max(size.x, size.z) || 1;
    const scale = 3.8 / maxHoriz;
    raw.scale.setScalar(scale);

    raw.updateMatrixWorld(true);
    const scaledBox = new THREE.Box3().setFromObject(raw);
    const center = new THREE.Vector3();
    scaledBox.getCenter(center);
    raw.position.set(-center.x, -scaledBox.min.y, -center.z);

    const wrapper = new THREE.Group();
    wrapper.add(raw);
    // Nếu xe bị quay ngang so với làn đường, đổi Math.PI / 2 thành 0 hoặc -Math.PI / 2
    wrapper.rotation.y = Math.PI / 2;

    wrapper.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = false;
        child.receiveShadow = true;
      }
    });
    mergeStaticGroupByMaterial(wrapper, { freeze: false });

    carGlbTemplate = wrapper;
    pendingCarHolders.forEach(attachFn => attachFn());
    pendingCarHolders.length = 0;
  },
  undefined,
  (err) => console.warn('Không tải được /models/car.glb:', err)
);

const _detailCarShadowGeo = new THREE.PlaneGeometry(4.6, 2.42);
const _detailCarShadowMat = new THREE.MeshBasicMaterial({ map: softShadowTex, transparent: true, opacity: 0.75, depthWrite: false });
const _detailCarTruckShadowGeo = new THREE.PlaneGeometry(5.7, 2.75);

function createDetailedCar(color, isTruck = false, isMoving = false) {
  const g = new THREE.Group();
  const l = isTruck ? 4.8 : 3.7, w = isTruck ? 2.05 : 1.72;

  const attachModel = () => {
    if (!carGlbTemplate) return;
    const model = carGlbTemplate.clone();
    if (isTruck) model.scale.set(1.22, 1.25, 1.15);
    g.add(model);
  };

  if (carGlbTemplate) {
    attachModel();
  } else {
    pendingCarHolders.push(attachModel);
  }

  const carShadow = new THREE.Mesh(
    isTruck ? _detailCarTruckShadowGeo : _detailCarShadowGeo,
    _detailCarShadowMat
  );
  carShadow.rotation.x = -Math.PI / 2;
  carShadow.position.y = 0.025;
  g.add(carShadow);

  if (isMoving) {
    [-w * 0.32, w * 0.32].forEach(lz => {
      const beam = new THREE.Mesh(
        new THREE.ConeGeometry(0.65, 3.6, 12, 1, true),
        new THREE.MeshBasicMaterial({ color: 0xfef9c3, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })
      );
      beam.rotation.z = Math.PI / 2;
      beam.position.set(l / 2 + 1.6, 0.55, lz);
      g.add(beam);
      nightGlowMeshes.push(beam);
    });
  }

  // Cánh cửa ô tô bên ghế lái có thể đóng/mở thật khi nhân viên lên xuống xe
  const doorPivot = new THREE.Group();
  doorPivot.position.set(0.45, 0.62, w * 0.49);
  const doorPanelMat = getCachedLambertMat(color || 0x2563eb);
  const doorLower = new THREE.Mesh(getCachedBoxGeo(0.92, 0.46, 0.06), doorPanelMat);
  doorLower.position.set(-0.46, 0, 0);
  const doorWindow = new THREE.Mesh(getCachedBoxGeo(0.76, 0.28, 0.04), M.glass);
  doorWindow.position.set(-0.48, 0.34, 0);
  const doorHandle = new THREE.Mesh(getCachedBoxGeo(0.14, 0.04, 0.09), M.chrome);
  doorHandle.position.set(-0.76, 0.08, 0.02);
  doorPivot.add(doorLower, doorWindow, doorHandle);
  g.add(doorPivot);

  g.rotation.order = 'YXZ';
  g.userData.wheels = [];
  g.userData.doorPivot = doorPivot;
  g.userData.susp = new VehicleSuspension();
  return g;
}

// Khu ghế thư giãn ngoài trời đặt gọn ở sân vườn Nam-Tây
[-25.0].forEach(px => {
  [8.0, 14.0].forEach(pz => {
    addBox(floor1Group, 1.6, 0.42, 0.65, M.wood, px, 0.22, pz, true);
  });
});

// =========================================================================
// 4B. THÀNH PHỐ HÀ NỘI THU GỌN TỐI ƯU TÀI NGUYÊN, ĐƯỜNG & LỀ ĐƯỜNG MỞ RỘNG + TÀU ĐIỆN TRÊN CAO
// =========================================================================
const cityGroup = new THREE.Group();
scene.add(cityGroup);

// Nền cỏ thành phố thu gọn 236 x 226 (giảm diện tích thừa, mở rộng trục đường lớn)
const cityGrassGroundMat = new THREE.MeshLambertMaterial({ map: makePatternTexture('grass', 34, 32) });
addBox(cityGroup, 236, 0.2, 226, cityGrassGroundMat, 0, -0.25, 19);

// Lưới đường phố Quận Hà Đông – Phố Xốm (tái hiện theo bản đồ Google Maps: QL6 Quang Trung, Lê Trọng Tấn, Phố Xốm QL21B, Tố Hữu)
const CITY_H_ROADS = [
  { z: -51.0, w: 12.0, name: 'Đường Tố Hữu (KĐT Văn Khê – Hà Đông)' },
  { z: 37.5,  w: 18.0, name: 'Đường Quang Trung (QL6 • Tuyến Metro 2A Cát Linh – Hà Đông)' },
  { z: 80.0,  w: 12.0, name: 'Đường Phú Lương – Trinh Lương (Khu Phố Xốm)' }
];
const CITY_V_ROADS = [
  { x: -64.0, w: 14.0, name: 'Đường Lê Trọng Tấn (KĐT Dương Nội – Văn Phú)' },
  { x: 64.0,  w: 14.0, name: 'Phố Xốm (Quốc lộ 21B – Phú Lãm – Ngã ba Ba La)' }
];
const CANAL_Z = 100.5;
const CANAL_HALF_W = 6.8;

function isClearOfRoadsAndCampus(x, z, w, d, margin = 2.4) {
  const minX = x - w * 0.5 - margin;
  const maxX = x + w * 0.5 + margin;
  const minZ = z - d * 0.5 - margin;
  const maxZ = z + d * 0.5 + margin;
  if (maxX > -55.5 && minX < 56.5 && maxZ > -43.5 && minZ < 25.5) return false;
  for (const r of CITY_H_ROADS) {
    if (maxZ > r.z - r.w * 0.5 && minZ < r.z + r.w * 0.5) return false;
  }
  for (const r of CITY_V_ROADS) {
    if (maxX > r.x - r.w * 0.5 && minX < r.x + r.w * 0.5) return false;
  }
  if (maxZ > CANAL_Z - CANAL_HALF_W && minZ < CANAL_Z + CANAL_HALF_W) return false;
  return true;
}

// Mở rộng lề đường lát đá quanh khuôn viên công ty & dọc đại lộ Duy Tân 18m
addBox(cityGroup, 118, 0.16, 4.5, M.pave, 0, -0.07, 26.25);
addBox(cityGroup, 4.0, 0.16, 70, M.pave, -56.0, -0.07, -9.0);
addBox(cityGroup, 2.2, 0.16, 70, M.pave, 56.0, -0.07, -9.0);
addBox(cityGroup, 118, 0.16, 4.2, M.pave, 0, -0.07, -43.6);
addBox(cityGroup, 232, 0.16, 4.6, M.pave, 0, -0.07, 48.8);
// Nền nối cửa nhà xe chỉ dừng đúng mép vỉa hè Đông (x = 57.5), KHÔNG thò ra lòng đường chính Phố Xốm (x = 57.5..70.5)
addBox(cityGroup, 2.8, 0.14, 6.2, M.asphalt, 56.1, -0.06, CAR_GATE_Z);
addBox(cityGroup, 2.8, 0.14, 3.8, M.asphalt, 56.1, -0.06, MOTO_GATE_Z);

// Đường nhựa Asphalt mở rộng & Dải phân cách trung tâm Đại lộ Duy Tân (z = 37.5, rộng 18m)
const cityAsphalt = new THREE.MeshLambertMaterial({ map: makePatternTexture('asphalt', 48, 6) });
const cityAsphaltV = new THREE.MeshLambertMaterial({ map: makePatternTexture('asphalt', 5, 48) });

CITY_H_ROADS.forEach(r => {
  addBox(cityGroup, 232, 0.15, r.w, cityAsphalt, 0, -0.1, r.z);
  if (r.z === 37.5) {
    // Dải phân cách giữa đại lộ rộng 1.6m nâng hệ trụ cầu cạn đường sắt trên cao
    [-90, -32, 32, 90].forEach(mx => {
      addBox(cityGroup, 44, 0.24, 1.5, M.fenceCap, mx, -0.02, 37.5);
    });
  } else {
    addBox(cityGroup, 232, 0.17, 0.2, M.roadLine, 0, -0.08, r.z);
  }
});
CITY_V_ROADS.forEach(r => {
  addBox(cityGroup, r.w, 0.155, 222, cityAsphaltV, r.x, -0.095, 19);
  addBox(cityGroup, 0.2, 0.17, 222, M.roadLine, r.x, -0.08, 19);
});

// Kênh đào Hà Nội (z = 100.5) & 3 Cây Cầu vòm ánh sáng trong bản đồ thu gọn
const canalWaterMat = new THREE.MeshStandardMaterial({
  color: 0x047857, roughness: 0.12, metalness: 0.22,
  normalMap: canalWaterNormalTex, normalScale: new THREE.Vector2(0.45, 0.45),
  transparent: true, opacity: 0.92
});
addBox(cityGroup, 232, 0.18, 13.0, canalWaterMat, 0, -0.12, CANAL_Z);
addBox(cityGroup, 232, 0.42, 0.65, M.fenceCap, 0, 0.05, CANAL_Z - 6.7);
addBox(cityGroup, 232, 0.42, 0.65, M.fenceCap, 0, 0.05, CANAL_Z + 6.7);
[-64, 0, 64].forEach(bx => {
  const bw = bx === 0 ? 5.6 : 14.4;
  addBox(cityGroup, bw, 0.35, 15.2, M.slab, bx, 0.28, CANAL_Z, true);
  addBox(cityGroup, 0.25, 0.85, 15.2, M.chrome, bx - bw / 2 + 0.15, 0.72, CANAL_Z);
  addBox(cityGroup, 0.25, 0.85, 15.2, M.chrome, bx + bw / 2 - 0.15, 0.72, CANAL_Z);
  const archMat = new THREE.MeshStandardMaterial({ color: 0xd97706, emissive: 0xb45309, emissiveIntensity: 0.22 });
  nightEmissiveMats.push({ mat: archMat, day: 0.22, night: 1.25 });
  addBox(cityGroup, 0.22, 1.9, 11.8, archMat, bx - bw / 2 + 0.15, 1.5, CANAL_Z);
  addBox(cityGroup, 0.22, 1.9, 11.8, archMat, bx + bw / 2 - 0.15, 1.5, CANAL_Z);
});

// Vạch chia 3 làn mỗi chiều trên Đại lộ Quang Trung (18m: làn trong xe máy/xe đạp, làn giữa & làn ngoài ô tô/VinBus)
for (let rx = -108; rx <= 108; rx += 6.5) {
  if (CITY_V_ROADS.some(vr => Math.abs(rx - vr.x) < 8.5)) continue;
  addBox(cityGroup, 2.8, 0.17, 0.12, M.whiteLine, rx, -0.08, 31.2); // Ranh giới làn trong (xe máy) & làn giữa (ô tô)
  addBox(cityGroup, 2.8, 0.17, 0.12, M.whiteLine, rx, -0.08, 34.0); // Ranh giới làn giữa & làn ngoài (ô tô/VinBus)
  addBox(cityGroup, 2.8, 0.17, 0.12, M.whiteLine, rx, -0.08, 41.0); // Ranh giới làn ngoài (ô tô/VinBus) & làn giữa
  addBox(cityGroup, 2.8, 0.17, 0.12, M.whiteLine, rx, -0.08, 43.8); // Ranh giới làn giữa & làn trong (xe máy)
  addBox(cityGroup, 2.4, 0.17, 0.11, M.whiteLine, rx, -0.08, -48.2);
  addBox(cityGroup, 2.4, 0.17, 0.11, M.whiteLine, rx, -0.08, -53.8);
  addBox(cityGroup, 2.4, 0.17, 0.11, M.whiteLine, rx, -0.08, 77.2);
  addBox(cityGroup, 2.4, 0.17, 0.11, M.whiteLine, rx, -0.08, 82.8);
}
for (let rz = -80; rz <= 122; rz += 6.5) {
  if (CITY_H_ROADS.some(hr => Math.abs(rz - hr.z) < 10.5) || Math.abs(rz - CANAL_Z) < 9.0) continue;
  [-64, 64].forEach(vx => {
    addBox(cityGroup, 0.12, 0.17, 2.6, M.whiteLine, vx - 3.5, -0.08, rz);
    addBox(cityGroup, 0.12, 0.17, 2.6, M.whiteLine, vx + 3.5, -0.08, rz);
  });
}

// Vạch sang đường người đi bộ tại các ngã tư mở rộng & dưới gầm Ga Metro
function addCrosswalk(cx, cz, isVerticalRoad, span = 4) {
  for (let i = -span; i <= span; i++) {
    if (isVerticalRoad) addBox(cityGroup, 0.6, 0.175, 2.4, M.whiteLine, cx + i * 1.15, -0.075, cz);
    else addBox(cityGroup, 2.4, 0.175, 0.6, M.whiteLine, cx, -0.075, cz + i * 1.25);
  }
}
[-64, 64].forEach(ix => {
  addCrosswalk(ix, 26.8, true, 5);
  addCrosswalk(ix, 48.2, true, 5);
  addCrosswalk(ix - 8.2, 37.5, false, 6);
  addCrosswalk(ix + 8.2, 37.5, false, 6);
});
addCrosswalk(0, 37.5, false, 6);

// Hệ thống Đèn Tín hiệu Giao thông Đầy Đủ 4 Góc Ngã Tư mở rộng (z = 27.6 & 47.4)
const trafficLights = [];
function buildTrafficLight(x, z, rotY) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  addCyl(g, 0.11, 0.14, 5.6, M.iron, 0, 2.8, 0, true);
  addBox(g, 2.4, 0.12, 0.12, M.iron, 1.15, 5.35, 0);
  addBox(g, 0.42, 1.25, 0.36, M.iron, 1.95, 4.95, 0);
  const redMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  const yelMat = new THREE.MeshBasicMaterial({ color: 0x423a12 });
  const grnMat = new THREE.MeshBasicMaterial({ color: 0x143320 });
  const rBulb = addCyl(g, 0.11, 0.11, 0.08, redMat, 1.95, 5.3, 0.17, false, Math.PI / 2);
  const yBulb = addCyl(g, 0.11, 0.11, 0.08, yelMat, 1.95, 4.95, 0.17, false, Math.PI / 2);
  const gBulb = addCyl(g, 0.11, 0.11, 0.08, grnMat, 1.95, 4.6, 0.17, false, Math.PI / 2);
  rBulb.userData.noMerge = true;
  yBulb.userData.noMerge = true;
  gBulb.userData.noMerge = true;
  cityGroup.add(g);
  trafficLights.push({ redMat, yelMat, grnMat });
}
buildTrafficLight(-56.2, 27.6, Math.PI);
buildTrafficLight(-71.8, 47.4, 0);
buildTrafficLight(-71.8, 27.6, Math.PI / 2);
buildTrafficLight(-56.2, 47.4, -Math.PI / 2);
buildTrafficLight(56.2, 27.6, Math.PI);
buildTrafficLight(71.8, 47.4, 0);
buildTrafficLight(71.8, 27.6, Math.PI / 2);
buildTrafficLight(56.2, 47.4, -Math.PI / 2);

// Vạch dừng đỗ màu trắng rõ nét trước ngã tư (đèn đỏ dừng trước vạch, vàng giảm tốc dần tới dừng hẳn)
const stopLineMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
[-74.5, 53.5].forEach(sx => {
  addBox(cityGroup, 0.42, 0.03, 8.2, stopLineMat, sx, 0.005, 42.4); // Làn +X (đi sang phải)
});
[74.5, -53.5].forEach(sx => {
  addBox(cityGroup, 0.42, 0.03, 8.2, stopLineMat, sx, 0.005, 32.6); // Làn -X (đi sang trái)
});
[-64, 64].forEach(ix => {
  addBox(cityGroup, 5.4, 0.03, 0.42, stopLineMat, ix - 3.5, 0.005, 25.0); // Làn +Z (đi xuống Nam)
  addBox(cityGroup, 5.4, 0.03, 0.42, stopLineMat, ix + 3.5, 0.005, 49.5); // Làn -Z (đi lên Bắc)
});

// =========================================================================
// 4B2. ĐƯỜNG RAY ĐÔI TÀU ĐIỆN TRÊN CAO (Y = 9.4m, Z = 37.5) & GA VĂN KHÊ (HÀ ĐÔNG)
// =========================================================================
const metroGroup = new THREE.Group();
scene.add(metroGroup);
const METRO_Y = 9.4;
const METRO_Z = 37.5;
const TRACK_LEFT_Z = METRO_Z - 1.55;  // Làn Bắc: Tàu đi hướng Trái (-X, về Yên Nghĩa)
const TRACK_RIGHT_Z = METRO_Z + 1.55; // Làn Nam: Tàu đi hướng Phải (+X, về Cát Linh)
const metroConcreteMat = new THREE.MeshLambertMaterial({ color: 0xb8c2ce });
const metroSteelMat = new THREE.MeshLambertMaterial({ color: 0x334155 });
const metroRoofMat = new THREE.MeshLambertMaterial({ color: 0x475569 });
const metroSoffitMat = new THREE.MeshLambertMaterial({ color: 0xcbd5e1 });
const metroAccentMat = new THREE.MeshLambertMaterial({ color: 0x0284c7 });

// Dầm cầu cạn 2 chiều rộng 6.2m & 2 cặp đường ray thép dài 226m dọc trục Đường Quang Trung (QL6)
addBox(metroGroup, 226, 0.9, 6.2, metroConcreteMat, 0, METRO_Y - 0.45, METRO_Z, true);
addBox(metroGroup, 226, 0.45, 0.2, metroConcreteMat, 0, METRO_Y + 0.22, METRO_Z - 3.05);
addBox(metroGroup, 226, 0.45, 0.2, metroConcreteMat, 0, METRO_Y + 0.22, METRO_Z + 3.05);
addBox(metroGroup, 226, 0.32, 0.22, metroSteelMat, 0, METRO_Y + 0.16, METRO_Z); // Dải ngăn cách giữa 2 chiều tàu
[TRACK_LEFT_Z - 0.48, TRACK_LEFT_Z + 0.48, TRACK_RIGHT_Z - 0.48, TRACK_RIGHT_Z + 0.48].forEach(rz => {
  addBox(metroGroup, 226, 0.14, 0.14, M.chrome, 0, METRO_Y + 0.08, rz);
});

// Hệ trụ chữ T lớn nâng đường ray đôi (tránh hoàn toàn 2 ngã tư ±64)
[-102, -84, -46, -30, -18, 18, 30, 46, 84, 102].forEach(px => {
  addBox(metroGroup, 1.5, METRO_Y - 0.9, 1.5, metroConcreteMat, px, (METRO_Y - 0.9) / 2, METRO_Z, true);
  addBox(metroGroup, 2.1, 0.72, 6.6, metroConcreteMat, px, METRO_Y - 1.12, METRO_Z, true);
});

// Sân Ga Văn Khê Mở Rộng An Toàn (34m x 12.6m) — 2 Sân chờ Bắc & Nam rộng 3.4m có vạch vàng & cửa chắn an toàn
addBox(metroGroup, 34, 0.38, 12.6, metroConcreteMat, 0, METRO_Y - 0.19, METRO_Z, true);
// Sân chờ Bắc (Tàu hướng Trái) & Sân chờ Nam (Tàu hướng Phải)
[METRO_Z - 4.65, METRO_Z + 4.65].forEach((pz, sIdx) => {
  addBox(metroGroup, 34, 0.14, 3.3, M.slab, 0, METRO_Y + 0.07, pz, true);
  const edgeZ = sIdx === 0 ? pz + 1.52 : pz - 1.52;
  addBox(metroGroup, 33.6, 0.04, 0.22, M.roadLine, 0, METRO_Y + 0.15, edgeZ); // Vạch vàng an toàn mép sân ga
  // Hàng rào kính chắn an toàn + cột thép chừa cửa lên xuống tàu
  [-13.5, -7.0, 0, 7.0, 13.5].forEach(bx => {
    addBox(metroGroup, 3.6, 1.15, 0.08, M.glass, bx, METRO_Y + 0.72, edgeZ);
    addBox(metroGroup, 3.6, 0.08, 0.12, metroAccentMat, bx, METRO_Y + 1.32, edgeZ);
  });
  // Ghế ngồi chờ tàu an toàn sát lan can ngoài
  const benchZ = sIdx === 0 ? pz - 0.85 : pz + 0.85;
  [-9.5, 0, 9.5].forEach(bx => {
    addBox(metroGroup, 2.6, 0.44, 0.56, M.wood, bx, METRO_Y + 0.36, benchZ, true);
  });
  // Lan can thép an toàn mép ngoài sân ga — CHỪA LỐI MỞ RỘNG 3.0m TẠI VỊ TRÍ CẦU THANG (Bắc: x=-14.5, Nam: x=+14.5)
  const outerZ = sIdx === 0 ? METRO_Z - 6.22 : METRO_Z + 6.22;
  const stairDoorX = sIdx === 0 ? -14.5 : 14.5;
  const doorHalfW = 1.5;
  const leftEdge = -17.0;
  const rightEdge = 17.0;
  const leftSegW = (stairDoorX - doorHalfW) - leftEdge;
  const rightSegW = rightEdge - (stairDoorX + doorHalfW);
  if (leftSegW > 0.2) {
    addBox(metroGroup, leftSegW, 1.15, 0.12, metroSteelMat, leftEdge + leftSegW * 0.5, METRO_Y + 0.72, outerZ);
  }
  if (rightSegW > 0.2) {
    addBox(metroGroup, rightSegW, 1.15, 0.12, metroSteelMat, stairDoorX + doorHalfW + rightSegW * 0.5, METRO_Y + 0.72, outerZ);
  }
  // Khung cửa kính trượt tại lối vào đầu cầu thang ga tàu (thay cho bức tường chắn hết lối đi)
  addBox(metroGroup, 0.18, 2.85, 0.22, metroAccentMat, stairDoorX - doorHalfW, METRO_Y + 1.48, outerZ, true);
  addBox(metroGroup, 0.18, 2.85, 0.22, metroAccentMat, stairDoorX + doorHalfW, METRO_Y + 1.48, outerZ, true);
  addBox(metroGroup, doorHalfW * 2 + 0.36, 0.32, 0.26, metroSteelMat, stairDoorX, METRO_Y + 2.88, outerZ, true);
  // 2 cánh cửa kính trượt đang mở rộng đón khách
  addBox(metroGroup, 0.58, 2.45, 0.08, M.glass, stairDoorX - doorHalfW + 0.28, METRO_Y + 1.32, outerZ);
  addBox(metroGroup, 0.58, 2.45, 0.08, M.glass, stairDoorX + doorHalfW - 0.28, METRO_Y + 1.32, outerZ);
  const doorHeaderSign = makeSign('LỐI LÊN / XUỐNG GA', '#0284c7', '#fef08a', 2.8, 0.38);
  doorHeaderSign.position.set(stairDoorX, METRO_Y + 2.95, outerZ + (sIdx === 0 ? -0.18 : 0.18));
  if (sIdx === 0) doorHeaderSign.rotation.y = Math.PI;
  metroGroup.add(doorHeaderSign);
});

// Khung vòm thép + Mái che kiên cố chống mưa bão (thép & tôn hợp kim cách nhiệt, KHÔNG dùng mái kính)
[-16.2, -10.8, -5.4, 0, 5.4, 10.8, 16.2].forEach(sx => {
  addBox(metroGroup, 0.36, 4.6, 0.36, metroSteelMat, sx, METRO_Y + 2.3, METRO_Z - 6.05, true);
  addBox(metroGroup, 0.36, 4.6, 0.36, metroSteelMat, sx, METRO_Y + 2.3, METRO_Z + 6.05, true);
  addBox(metroGroup, 0.38, 0.34, 12.8, metroSteelMat, sx, METRO_Y + 4.55, METRO_Z, true);
});
// Mái tôn hợp kim 2 lớp + gờ sườn kiên cố + đèn trần sân ga Văn Khê
addBox(metroGroup, 35.4, 0.32, 13.4, metroRoofMat, 0, METRO_Y + 4.84, METRO_Z, true);
addBox(metroGroup, 35.6, 0.22, 13.6, metroSteelMat, 0, METRO_Y + 4.68, METRO_Z);
addBox(metroGroup, 34.4, 0.08, 12.6, metroSoffitMat, 0, METRO_Y + 4.54, METRO_Z);
for (let rx = -15.5; rx <= 15.5; rx += 3.1) {
  addBox(metroGroup, 0.26, 0.18, 13.3, metroSteelMat, rx, METRO_Y + 5.06, METRO_Z);
}
addBox(metroGroup, 35.6, 0.28, 0.3, metroAccentMat, 0, METRO_Y + 4.76, METRO_Z - 6.65);
addBox(metroGroup, 35.6, 0.28, 0.3, metroAccentMat, 0, METRO_Y + 4.76, METRO_Z + 6.65);
[METRO_Z - 4.4, METRO_Z + 4.4].forEach(lz => {
  addBox(metroGroup, 30.0, 0.06, 0.32, M.ceilingLed, 0, METRO_Y + 4.48, lz);
});

// Biển chỉ hướng 2 làn tàu trên cao tại Ga Văn Khê
const dirSignLeft = makeSign('◄ HƯỚNG YÊN NGHĨA • BA LA', '#0f172a', '#fde047', 6.4, 0.72);
dirSignLeft.position.set(-7.5, METRO_Y + 3.45, METRO_Z - 3.6);
dirSignLeft.rotation.y = Math.PI;
metroGroup.add(dirSignLeft);
const dirSignRight = makeSign('HƯỚNG LA KHÊ • CÁT LINH ►', '#0f172a', '#4ade80', 6.4, 0.72);
dirSignRight.position.set(7.5, METRO_Y + 3.45, METRO_Z + 3.6);
metroGroup.add(dirSignRight);

// Hành khách đứng chờ an toàn trên cả 2 sân ga Văn Khê
const metroWaiters = [];
[
  [-10.2, METRO_Z - 4.4], [-4.8, METRO_Z - 4.6], [3.6, METRO_Z - 4.4], [11.0, METRO_Z - 4.6],
  [-11.2, METRO_Z + 4.5], [-3.2, METRO_Z + 4.4], [4.4, METRO_Z + 4.6], [10.4, METRO_Z + 4.4]
].forEach(([wx, wz], wi) => {
  const wg = new THREE.Group();
  wg.userData.noMerge = true;
  const sCol = [0x0284c7, 0xd97706, 0x10b981, 0xec4899, 0x6366f1, 0xcbd5e1][wi % 6];
  addBox(wg, 0.30, 0.48, 0.18, new THREE.MeshStandardMaterial({ color: sCol, roughness: 0.65 }), 0, 1.05, 0, true);
  addBox(wg, 0.24, 0.56, 0.16, M.iron, 0, 0.52, 0, true);
  const hd = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), new THREE.MeshStandardMaterial({ color: 0xf1c27d, roughness: 0.6 }));
  hd.position.y = 1.46; wg.add(hd);
  wg.position.set(wx, METRO_Y + 0.14, wz);
  wg.rotation.y = wz < METRO_Z ? 0 : Math.PI;
  metroGroup.add(wg);
  metroWaiters.push({ g: wg, baseX: wx, phase: wi * 1.3 });
});

// Cầu thang ga tàu vuông góc 90° (KHÔNG chéo xuyên): cầu vượt vuông góc ra vỉa hè + thang song song vỉa hè có mái che kiên cố
function buildOrthogonalMetroStair({ bridgeX, bridgeZStart, cornerZ, stairDirX, stairRunLen = 15.0, stairW = 2.4 }) {
  const bLen = Math.abs(cornerZ - bridgeZStart);
  const bMidZ = (bridgeZStart + cornerZ) * 0.5;

  // 1. Cầu nối vuông góc trục Z từ sảnh Ga Văn Khê ra chiếu nghỉ trên vỉa hè
  addBox(metroGroup, stairW + 0.7, 0.34, bLen + 0.6, metroConcreteMat, bridgeX, METRO_Y - 0.17, bMidZ, true);
  addBox(metroGroup, 0.12, 2.7, bLen, M.glass, bridgeX - (stairW + 0.55) / 2, METRO_Y + 1.35, bMidZ);
  addBox(metroGroup, 0.12, 2.7, bLen, M.glass, bridgeX + (stairW + 0.55) / 2, METRO_Y + 1.35, bMidZ);
  addBox(metroGroup, stairW + 0.9, 0.24, bLen + 0.8, metroRoofMat, bridgeX, METRO_Y + 3.05, bMidZ, true);

  // 2. Chiếu nghỉ vuông góc trên cao (bên trên vỉa hè) & hệ cột trụ vuông góc + KHUNG CỬA RA VÀO ĐẦU CẦU THANG
  addBox(metroGroup, stairW + 0.9, 0.36, stairW + 0.9, metroConcreteMat, bridgeX, METRO_Y - 0.18, cornerZ, true);
  addBox(metroGroup, stairW + 1.1, 0.26, stairW + 1.1, metroRoofMat, bridgeX, METRO_Y + 3.05, cornerZ, true);
  [-1.25, 1.25].forEach(ox => {
    [-1.25, 1.25].forEach(oz => {
      addBox(metroGroup, 0.28, METRO_Y, 0.28, metroSteelMat, bridgeX + ox, METRO_Y * 0.5, cornerZ + oz, true);
    });
  });
  // Cửa vòm kính thoáng trên đỉnh cầu thang nối vào cầu vượt
  const topDoorX = bridgeX + stairDirX * (stairW * 0.5 + 0.12);
  addBox(metroGroup, 0.16, 2.75, 0.16, metroAccentMat, topDoorX, METRO_Y + 1.38, cornerZ - stairW * 0.48, true);
  addBox(metroGroup, 0.16, 2.75, 0.16, metroAccentMat, topDoorX, METRO_Y + 1.38, cornerZ + stairW * 0.48, true);
  addBox(metroGroup, 0.2, 0.28, stairW + 0.2, metroSteelMat, topDoorX, METRO_Y + 2.78, cornerZ, true);
  addBox(metroGroup, 0.08, 2.4, 0.42, M.glass, topDoorX, METRO_Y + 1.28, cornerZ - stairW * 0.32);
  addBox(metroGroup, 0.08, 2.4, 0.42, M.glass, topDoorX, METRO_Y + 1.28, cornerZ + stairW * 0.32);

  // 3. Thân cầu thang thẳng song song vỉa hè (trục X, góc vuông 0° / 90°, mái che tôn kiên cố)
  const dropH = METRO_Y - 0.08;
  const slopeLen = Math.hypot(stairRunLen, dropH);
  const pitch = Math.atan2(dropH, stairRunLen);

  const g = new THREE.Group();
  g.position.set(bridgeX + stairDirX * (stairW * 0.5 + 0.35), 0, cornerZ);
  g.rotation.y = stairDirX > 0 ? Math.PI / 2 : -Math.PI / 2;

  const midS = stairRunLen * 0.5;
  const midY = (METRO_Y + 0.08) * 0.5;

  [-stairW / 2 - 0.08, stairW / 2 + 0.08].forEach(sx => {
    const beam = new THREE.Mesh(getCachedBoxGeo(0.22, 0.34, slopeLen), metroSteelMat);
    beam.position.set(sx, midY - 0.12, midS);
    beam.rotation.x = pitch;
    beam.castShadow = true;
    g.add(beam);

    const railGlass = new THREE.Mesh(getCachedBoxGeo(0.08, 1.15, slopeLen), M.glass);
    railGlass.position.set(sx, midY + 0.65, midS);
    railGlass.rotation.x = pitch;
    g.add(railGlass);

    const handrail = new THREE.Mesh(getCachedBoxGeo(0.11, 0.08, slopeLen), metroAccentMat);
    handrail.position.set(sx, midY + 1.24, midS);
    handrail.rotation.x = pitch;
    g.add(handrail);
  });

  // Mái che cầu thang kiên cố bằng thép & tôn hợp kim
  const canopy = new THREE.Mesh(getCachedBoxGeo(stairW + 0.95, 0.24, slopeLen + 0.6), metroRoofMat);
  canopy.position.set(0, midY + 2.95, midS);
  canopy.rotation.x = pitch;
  canopy.castShadow = true;
  g.add(canopy);
  [-stairW / 2 - 0.42, stairW / 2 + 0.42].forEach(cx => {
    const roofTrim = new THREE.Mesh(getCachedBoxGeo(0.14, 0.24, slopeLen + 0.6), metroSteelMat);
    roofTrim.position.set(cx, midY + 2.95, midS);
    roofTrim.rotation.x = pitch;
    g.add(roofTrim);
  });

  const stepCount = 24;
  for (let i = 0; i < stepCount; i++) {
    const tStep = (i + 0.5) / stepCount;
    const sy = METRO_Y - tStep * dropH;
    const sz = tStep * stairRunLen;
    addBox(g, stairW, 0.16, 0.68, M.slab, 0, sy, sz, false);
  }
  addBox(g, stairW + 0.45, 0.26, 1.7, metroConcreteMat, 0, midY - 0.12, midS, true);
  addBox(g, 0.34, midY, 0.34, metroConcreteMat, 0, midY / 2, midS, true);
  addBox(g, stairW + 0.9, 0.18, 2.2, M.pave, 0, 0.08, stairRunLen + 0.6, true);

  metroGroup.add(g);
}

// 1 cầu thang vuông góc bên Trái (hướng Công ty, lề đường Bắc z = 26.25, xuống phía Tây)
buildOrthogonalMetroStair({ bridgeX: -14.5, bridgeZStart: METRO_Z - 6.3, cornerZ: 26.25, stairDirX: -1, stairRunLen: 15.0 });
// 1 cầu thang vuông góc đường Phải (lề đường Nam đối diện z = 48.8, xuống phía Đông)
buildOrthogonalMetroStair({ bridgeX: 14.5, bridgeZStart: METRO_Z + 6.3, cornerZ: 48.8, stairDirX: 1, stairRunLen: 15.0 });

// Biển tên Ga Văn Khê nổi bật trên mái vòm (khung thép 3D + biển phát sáng 2 mặt Nam/Bắc)
[-5.4, 5.4].forEach(bx => {
  addBox(metroGroup, 0.18, 1.8, 0.18, metroSteelMat, bx, METRO_Y + 5.7, METRO_Z - 6.52);
  addBox(metroGroup, 0.18, 1.8, 0.18, metroSteelMat, bx, METRO_Y + 5.7, METRO_Z + 6.52);
});
addBox(metroGroup, 14.4, 2.15, 0.24, metroSteelMat, 0, METRO_Y + 6.05, METRO_Z - 6.52, true);
addBox(metroGroup, 14.4, 2.15, 0.24, metroSteelMat, 0, METRO_Y + 6.05, METRO_Z + 6.52, true);

const vanKheSignNorth = makeSign('🚇 GA VĂN KHÊ (T2A-C11) • ĐƯỜNG QUANG TRUNG – HÀ ĐÔNG', '#0f172a', '#fde047', 14.0, 1.9);
vanKheSignNorth.position.set(0, METRO_Y + 6.05, METRO_Z - 6.66);
vanKheSignNorth.rotation.y = Math.PI;
metroGroup.add(vanKheSignNorth);

const vanKheSignSouth = makeSign('🚇 GA VĂN KHÊ (T2A-C11) • ĐƯỜNG QUANG TRUNG – HÀ ĐÔNG', '#0f172a', '#fde047', 14.0, 1.9);
vanKheSignSouth.position.set(0, METRO_Y + 6.05, METRO_Z + 6.66);
metroGroup.add(vanKheSignSouth);

const metroBoardCanvas = document.createElement('canvas');
metroBoardCanvas.width = 1024; metroBoardCanvas.height = 128;
const metroBoardCtxInit = metroBoardCanvas.getContext('2d');
metroBoardCtxInit.fillStyle = '#0f172a';
metroBoardCtxInit.fillRect(0, 0, 1024, 128);
const metroBoardTex = new THREE.CanvasTexture(metroBoardCanvas);
metroBoardTex.colorSpace = THREE.SRGBColorSpace;
const metroBoardMesh = new THREE.Mesh(
  new THREE.PlaneGeometry(11.6, 1.25),
  new THREE.MeshBasicMaterial({ map: metroBoardTex, side: THREE.DoubleSide })
);
metroBoardMesh.position.set(0, METRO_Y + 3.45, METRO_Z - 3.6);
metroBoardMesh.rotation.y = Math.PI;
metroBoardMesh.userData.noMerge = true;
metroGroup.add(metroBoardMesh);
const metroBoardBack = new THREE.Mesh(
  new THREE.PlaneGeometry(11.6, 1.25),
  new THREE.MeshBasicMaterial({ map: metroBoardTex, side: THREE.DoubleSide })
);
metroBoardBack.position.set(0, METRO_Y + 3.45, METRO_Z + 3.6);
metroBoardBack.userData.noMerge = true;
metroGroup.add(metroBoardBack);

function updateMetroBoard(statusText = '◄ HƯỚNG YÊN NGHĨA  |  HƯỚNG CÁT LINH ►') {
  const c = metroBoardCanvas.getContext('2d');
  c.fillStyle = '#0f172a'; c.fillRect(0, 0, 1024, 128);
  c.strokeStyle = '#38bdf8'; c.lineWidth = 5; c.strokeRect(5, 5, 1014, 118);
  c.fillStyle = '#fef08a'; c.font = 'bold 26px Segoe UI, sans-serif'; c.textAlign = 'center';
  c.fillText('🚇 GA VĂN KHÊ • TUYẾN CÁT LINH – HÀ ĐÔNG', 512, 46);
  c.fillStyle = '#7dd3fc'; c.font = 'bold 25px Segoe UI, sans-serif';
  c.fillText(statusText, 512, 96);
  metroBoardTex.needsUpdate = true;
}
updateMetroBoard('◄ TÀU HƯỚNG YÊN NGHĨA  |  TÀU HƯỚNG CÁT LINH ►');

// Hai Đoàn Tàu Điện 3 Toa Cát Linh – Hà Đông chạy 2 hướng ngược nhau (Trái & Phải)
const trainBodyMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.35, metalness: 0.25 });
const trainTealMat = new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.32, metalness: 0.28 });
const trainWinMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.18, emissive: 0x38bdf8, emissiveIntensity: 0.18 });
function buildMetroTrainMesh() {
  const tr = new THREE.Group();
  tr.userData.noMerge = true;
  [-7.6, 0, 7.6].forEach((cx, ci) => {
    addBox(tr, 7.0, 2.55, 2.45, trainBodyMat, cx, 1.48, 0, true);
    addBox(tr, 7.04, 0.55, 2.48, trainTealMat, cx, 0.5, 0);
    addBox(tr, 7.04, 0.22, 2.48, metroAccentMat, cx, 2.65, 0);
    addBox(tr, 6.2, 0.95, 2.5, trainWinMat, cx, 1.62, 0);
    addBox(tr, 4.4, 0.22, 1.55, M.iron, cx, 2.86, 0);
    if (ci !== 1) {
      const faceX = ci === 0 ? -3.55 : 3.55;
      addBox(tr, 0.12, 0.24, 1.7, M.headlight, faceX, 0.85, 0);
    }
  });
  mergeStaticGroupByMaterial(tr, { freeze: false });
  return tr;
}

const metroTrainLeft = buildMetroTrainMesh(); // Hướng Trái (-X): về Ba La / Yên Nghĩa
metroTrainLeft.position.set(78, METRO_Y + 0.18, TRACK_LEFT_Z);
metroGroup.add(metroTrainLeft);

const metroTrainRight = buildMetroTrainMesh(); // Hướng Phải (+X): về La Khê / Cát Linh
metroTrainRight.position.set(-78, METRO_Y + 0.18, TRACK_RIGHT_Z);
metroGroup.add(metroTrainRight);

const metroTrains = [
  {
    mesh: metroTrainLeft, x: 78, dir: -1, state: 'cruise',
    stopTimer: 0, waitTimer: 0, speed: 15.2, passedStop: false, label: 'Yên Nghĩa',
    minGap: 4.0, maxGap: 11.5
  },
  {
    mesh: metroTrainRight, x: -98, dir: 1, state: 'waiting',
    stopTimer: 0, waitTimer: 8.5, speed: 18.4, passedStop: false, label: 'Cát Linh',
    minGap: 6.5, maxGap: 16.5
  }
];
metroTrainRight.visible = false;

function makeBuildingWindowTex(baseHex, litHex) {
  const cv = document.createElement('canvas');
  cv.width = 256; cv.height = 512;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 512);
  for (let row = 0; row < 16; row++) {
    for (let col = 0; col < 6; col++) {
      const lit = ((row * 7 + col * 13) % 5) !== 0;
      ctx.fillStyle = lit ? litHex : '#1e293b';
      ctx.fillRect(10 + col * 40, 8 + row * 31, 28, 20);
      if (lit) {
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        ctx.fillRect(10 + col * 40, 8 + row * 31, 28, 5);
      }
    }
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

const bldgTexBlue = makeBuildingWindowTex('#1e293b', '#38bdf8');
const bldgTexWarm = makeBuildingWindowTex('#334155', '#fde68a');
const bldgTexMint = makeBuildingWindowTex('#0f172a', '#67e8f9');
const bldgTexCream = makeBuildingWindowTex('#475569', '#fef08a');

function buildSkyscraper(x, z, w, d, h, facadeHex, winTex, roofType = 'helipad', signText = '', signHex = '#38bdf8') {
  if (!isClearOfRoadsAndCampus(x, z, w, d, 2.2)) return;
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const nearCenter = false;

  const podiumMat = getCachedLambertMat(facadeHex);
  addBox(g, w + 0.8, 3.8, d + 0.8, podiumMat, 0, 1.9, 0, nearCenter);
  addBox(g, w + 0.92, 2.5, d + 0.92, M.glass, 0, 1.55, 0);
  // Mái sảnh đón khách mặt tiền
  addBox(g, w * 0.52, 0.24, 1.6, M.chrome, 0, 3.1, -d / 2 - 0.85, false);

  const bodyMat = new THREE.MeshLambertMaterial({
    map: winTex, color: 0xffffff,
    emissive: 0x38bdf8, emissiveMap: winTex, emissiveIntensity: 0.18
  });
  nightEmissiveMats.push({ mat: bodyMat, day: 0.14, night: 0.98 });
  addBox(g, w, h - 3.8, d, bodyMat, 0, 3.8 + (h - 3.8) / 2, 0, nearCenter);
  // Hệ lam đứng kiến trúc tạo chiều sâu
  [-w * 0.32, 0, w * 0.32].forEach(fx => {
    addBox(g, 0.24, h - 3.8, d + 0.26, podiumMat, fx, 3.8 + (h - 3.8) / 2, 0, false);
  });
  addBox(g, w + 0.5, 0.7, d + 0.5, podiumMat, 0, h + 0.35, 0, nearCenter);

  if (roofType === 'spire') {
    addBox(g, w * 0.55, 2.2, d * 0.55, podiumMat, 0, h + 1.4, 0, false);
    addCyl(g, 0.12, 0.24, 7.5, M.chrome, 0, h + 5.8, 0);
    addBox(g, 0.45, 0.45, 0.45, new THREE.MeshBasicMaterial({ color: 0xef4444 }), 0, h + 9.6, 0);
  } else if (roofType === 'helipad') {
    addCyl(g, Math.min(w, d) * 0.34, Math.min(w, d) * 0.34, 0.15, M.iron, 0, h + 0.78, 0);
    addBox(g, 1.6, 0.18, 0.28, M.roadLine, 0, h + 0.8, 0);
    addBox(g, 0.28, 0.18, 2.2, M.roadLine, -0.75, h + 0.8, 0);
    addBox(g, 0.28, 0.18, 2.2, M.roadLine, 0.75, h + 0.8, 0);
  } else if (roofType === 'garden') {
    addBox(g, w * 0.82, 0.35, d * 0.82, M.grass, 0, h + 0.85, 0);
    addCyl(g, 0.9, 1.1, 1.8, M.leaf2, -w * 0.22, h + 1.8, 0);
    addCyl(g, 0.8, 1.0, 1.6, M.leaf1, w * 0.22, h + 1.7, 0);
  }

  if (signText) {
    const signCv = document.createElement('canvas');
    signCv.width = 512; signCv.height = 128;
    const sctx = signCv.getContext('2d');
    sctx.fillStyle = '#0f172a';
    sctx.fillRect(0, 0, 512, 128);
    sctx.strokeStyle = signHex;
    sctx.lineWidth = 8;
    sctx.strokeRect(6, 6, 500, 116);
    sctx.fillStyle = '#ffffff';
    sctx.font = 'bold 38px Segoe UI, sans-serif';
    sctx.textAlign = 'center';
    sctx.textBaseline = 'middle';
    sctx.fillText(signText, 256, 64);
    const sTex = new THREE.CanvasTexture(signCv);
    sTex.colorSpace = THREE.SRGBColorSpace;
    const sMat = new THREE.MeshBasicMaterial({ map: sTex });
    const signMesh = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(w * 0.88, 10.5), 2.2), sMat);
    signMesh.position.set(0, h - 1.8, d / 2 + 0.08);
    g.add(signMesh);
    const signBack = signMesh.clone();
    signBack.position.z = -d / 2 - 0.08;
    signBack.rotation.y = Math.PI;
    g.add(signBack);
  }
  cityGroup.add(g);
}

// Nhà phố & Biệt thự Vườn thực tế (dùng chung Material & Geometry đệm để tăng mật độ nhà phủ kín map vẫn mượt 60FPS)
const _thWallMatCache = new Map();
const _thTrimMat = new THREE.MeshLambertMaterial({ color: 0x334155 });
const _thSlateRoofMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
const _thWarmWinMat = new THREE.MeshLambertMaterial({ color: 0xfef3c7, emissive: 0xfbbf24, emissiveIntensity: 0.15 });
nightEmissiveMats.push({ mat: _thWarmWinMat, day: 0.12, night: 1.45 });

function buildRealisticTownhouse(x, z, w, d, h, wallStyle = 'stucco', tintHex = 0xfef3c7, roofStyle = 'clay', shopTitle = '') {
  if (!isClearOfRoadsAndCampus(x, z, w, d, 1.4)) return;
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const nearCenter = false;

  const matKey = `${wallStyle}_${tintHex}`;
  let wallMat = _thWallMatCache.get(matKey);
  if (!wallMat) {
    wallMat = wallStyle === 'brick'
      ? new THREE.MeshLambertMaterial({ map: M.brick.map, color: tintHex })
      : new THREE.MeshLambertMaterial({ map: M.stucco.map, color: tintHex });
    _thWallMatCache.set(matKey, wallMat);
  }
  const trimMat = _thTrimMat;
  const warmWinMat = _thWarmWinMat;

  // Nền nhà cao hơn vỉa hè + thân nhà
  addBox(g, w + 0.45, 0.32, d + 0.45, M.slab, 0, 0.16, 0, false);
  addBox(g, w, h, d, wallMat, 0, h / 2 + 0.32, 0, nearCenter);

  // Mái ngói chóp nhô gọn đúng phạm vi ngôi nhà (KHÔNG đè sang nhà kế bên hay che hẻm nhỏ!)
  const roofMat = roofStyle === 'slate' ? _thSlateRoofMat : M.roofClay;
  const roofW = w + 0.18;
  const roofD = d + 0.18;
  const roofConeKey = `roof_fit_v2`;
  let roofConeGeo = _thWallMatCache.get(roofConeKey);
  if (!roofConeGeo) {
    roofConeGeo = new THREE.ConeGeometry(Math.SQRT1_2, 2.25, 4);
    roofConeGeo.rotateY(Math.PI / 4);
    _thWallMatCache.set(roofConeKey, roofConeGeo);
  }
  const roofCone = new THREE.Mesh(roofConeGeo, roofMat);
  roofCone.position.set(0, h + 1.44, 0);
  roofCone.scale.set(roofW, 1, roofD);
  roofCone.castShadow = nearCenter;
  roofCone.receiveShadow = true;
  g.add(roofCone);
  addBox(g, w + 0.24, 0.26, d + 0.24, trimMat, 0, h + 0.32, 0, false);

  // Bồn nước inox trên sân thượng phụ (giấu gọn bên trong diện tích mái, không thò ra hẻm)
  addCyl(g, 0.34, 0.34, 0.85, M.chrome, w * 0.24, h + 0.78, d * 0.18, false, Math.PI / 2);

  // Cửa kính tầng trệt + mái hiên cửa hàng + ban công có bồn cây từng tầng
  addBox(g, w * 0.76, 2.5, 0.18, warmWinMat, 0, 1.58, -d / 2 - 0.02);
  addBox(g, w * 0.9, 0.26, 1.35, roofMat, 0, 3.05, -d / 2 - 0.65, false);
  const floors = Math.max(1, Math.floor((h - 1.5) / 3.0));
  for (let fl = 1; fl <= floors; fl++) {
    const fy = 0.5 + fl * 3.0;
    addBox(g, w * 0.72, 0.18, 1.15, M.slab, 0, fy - 0.35, -d / 2 - 0.52, false);
    addBox(g, w * 0.72, 0.75, 0.06, M.glass, 0, fy + 0.08, -d / 2 - 1.05);
    addBox(g, w * 0.68, 0.26, 0.26, M.leaf2, 0, fy - 0.12, -d / 2 - 0.85);
    [-w * 0.24, w * 0.24].forEach(wx => {
      addBox(g, w * 0.26, 1.45, 0.16, warmWinMat, wx, fy + 0.75, -d / 2 - 0.03);
      addBox(g, w * 0.26, 1.45, 0.16, warmWinMat, wx, fy + 0.75, d / 2 + 0.03);
    });
  }

  if (shopTitle) {
    const cv = document.createElement('canvas');
    cv.width = 440; cv.height = 96;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 440, 96);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 5;
    ctx.strokeRect(4, 4, 432, 88);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 30px Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(shopTitle, 220, 48);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    const board = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.84, 1.05), new THREE.MeshBasicMaterial({ map: tex }));
    board.position.set(0, 3.65, -d / 2 - 0.08);
    board.rotation.y = Math.PI;
    g.add(board);
  }
  cityGroup.add(g);
}

// =========================================================================
// QUY HOẠCH BẢN ĐỒ QUẬN HÀ ĐÔNG – PHỐ XỐM – GA VĂN KHÊ (GOOGLE MAP)
// =========================================================================

// Helper tạo con hẻm nhỏ (alley) giữa 2 nhà phố sát nhau với nền bê tông & biển hẻm Việt Nam
function buildNarrowAlley(x, z, w, d, labelText = 'HẺM') {
  addBox(cityGroup, w, 0.09, d + 0.6, M.pave, x, 0.02, z, false);
  // Cổng chào hẻm nhỏ & đèn vàng ấm đầu hẻm
  addBox(cityGroup, 0.12, 3.6, 0.12, M.iron, x - w * 0.44, 1.8, z - d * 0.48, false);
  addBox(cityGroup, 0.12, 3.6, 0.12, M.iron, x + w * 0.44, 1.8, z - d * 0.48, false);
  addBox(cityGroup, w + 0.1, 0.14, 0.16, M.iron, x, 3.6, z - d * 0.48, false);
  const alleySign = makeSign(labelText, '#1e3a8a', '#fef08a', Math.max(2.1, w + 0.2), 0.54);
  alleySign.position.set(x, 3.75, z - d * 0.48 - 0.16);
  alleySign.rotation.y = Math.PI;
  cityGroup.add(alleySign);
  addBox(cityGroup, 0.22, 0.12, 0.22, M.lampGlow, x, 3.45, z - d * 0.48, false);
}

// 1. DÃY NHÀ PHỐ THƯƠNG MẠI & KĐT VĂN PHÚ ĐỐI DIỆN GA VĂN KHÊ (nhà sát nhau, có hẻm nhỏ giữa 2 nhà!)
buildRealisticTownhouse(-48.5, 56.2, 9.2, 8.2, 9.8, 'brick', 0xede2cf, 'clay', 'CHỢ VĂN LA');
buildRealisticTownhouse(-39.1, 56.2, 9.2, 8.2, 9.2, 'stucco', 0xe2dcd0, 'clay', 'KĐT VĂN PHÚ');
buildNarrowAlley(-33.4, 56.2, 2.2, 8.2, 'HẺM 12');
buildRealisticTownhouse(-27.7, 56.2, 9.0, 8.2, 10.6, 'brick', 0xe8d9c5, 'slate', 'BÚN CHẢ BA LA');
buildRealisticTownhouse(-18.8, 56.2, 8.4, 8.2, 9.6, 'stucco', 0xdbeafe, 'clay', 'TIỆM BÁNH MÌ');

buildRealisticTownhouse(18.8, 56.2, 8.4, 8.2, 9.8, 'stucco', 0xcbd8e6, 'clay', 'NHÀ SÁCH HÀ ĐÔNG');
buildRealisticTownhouse(27.7, 56.2, 9.0, 8.2, 11.2, 'brick', 0xe5d6b8, 'slate', 'PHỞ QUANG TRUNG');
buildNarrowAlley(33.4, 56.2, 2.2, 8.2, 'HẺM 24');
buildRealisticTownhouse(39.1, 56.2, 9.2, 8.2, 10.0, 'stucco', 0xc9ddd3, 'clay', 'CAFÉ NGÃ BA BA LA');
buildRealisticTownhouse(48.5, 56.2, 9.2, 8.2, 10.8, 'brick', 0xf3e8d2, 'slate', 'HIỆU THUỐC 24H');

// Quảng trường Hà Đông – KĐT Văn Phú & Đài phun nước trung tâm (x: -14..14, z: 53.5..70.5)
addBox(cityGroup, 26, 0.16, 17, M.grass, 0, -0.05, 62, true);
addBox(cityGroup, 13, 0.19, 13, M.pave, 0, -0.02, 62, true);
addCyl(cityGroup, 4.8, 5.2, 0.45, M.slab, 0, 0.22, 62, true);
addCyl(cityGroup, 4.3, 4.3, 0.34, M.water, 0, 0.32, 62);
addCyl(cityGroup, 1.6, 2.0, 1.3, M.slab, 0, 0.85, 62, true);
addCyl(cityGroup, 0.55, 0.75, 1.6, M.chrome, 0, 1.85, 62, true);
[-9.2, 9.2].forEach(px => {
  addBox(cityGroup, 2.2, 0.18, 8.0, M.wood, px, 3.0, 62, true);
  [-3.0, 3.0].forEach(pz => addCyl(cityGroup, 0.12, 0.14, 3.0, M.wood, px, 1.5, 62 + pz, true));
  addBox(cityGroup, 1.0, 0.42, 2.4, M.slab, px, 0.25, 62, true);
});

buildRealisticTownhouse(-46, 68.5, 9.6, 8.2, 11.2, 'stucco', 0xd3dbe6, 'slate');
buildSkyscraper(-30, 68.5, 11.5, 8.8, 21, 0x334155, bldgTexBlue, 'garden', 'VICTORIA VĂN PHÚ', '#38bdf8');
buildSkyscraper(30, 68.5, 11.5, 8.8, 23, 0x1e293b, bldgTexWarm, 'helipad', 'PARK CITY HÀ ĐÔNG', '#fbbf24');
buildRealisticTownhouse(46, 68.5, 9.6, 8.2, 10.6, 'brick', 0xe8d9c5, 'clay');

// 2. TRỤC PHỐ XỐM (QL21B – PHÚ LÃM – BA LA, x: +77..92) & ĐƯỜNG LÊ TRỌNG TẤN (DƯƠNG NỘI, x: -77..-92)
[
  [-77, -34, 'KĐT DƯƠNG NỘI'], [-77, -20, 'CHỢ LA KHÊ'], [-77, -6, 'TRẠM BRT VĂN KHÊ'],
  [-77, 8, 'SIÊU THỊ LÊ TRỌNG TẤN'], [-77, 21, 'BÚN BÒ VĂN KHÊ'],
  [77, -34, 'NGÃ BA BA LA'], [77, -20, 'ĐẠI HỌC ĐẠI NAM'], [77, -6, 'CĐ KT-KT THƯƠNG MẠI'],
  [77, 8, 'TT Y TẾ HÀ ĐÔNG'], [77, 21, 'CHỢ XỐM (PHÚ LÃM)'],
  [-92, -34, 'BIỆT THỰ AN HƯNG'], [-92, 6, 'NHÀ VƯỜN DƯƠNG NỘI'], [-92, 21, 'BẾN XE YÊN NGHĨA'],
  [92, -34, 'KĐT THE VESTA'], [92, -18, 'PHỐ XỐM COFFEE'], [92, 21, 'NHÀ DÂN PHÚ LÃM']
].forEach(([hx, hz, label], idx) => {
  const tints = [0xe8dfcf, 0xe5d7c3, 0xcbd8e6, 0xdfd4b8, 0xd4dce6];
  buildRealisticTownhouse(
    hx, hz, 9.0, 8.0, 8.8 + (idx % 3) * 1.4,
    idx % 2 === 0 ? 'stucco' : 'brick',
    tints[idx % tints.length],
    idx % 2 === 0 ? 'clay' : 'slate',
    label
  );
});
buildSkyscraper(-91, -14, 13.5, 11.5, 29, 0x1e293b, bldgTexBlue, 'spire', 'METRO HÀ ĐÔNG', '#38bdf8');
buildSkyscraper(91, 4, 13.5, 11.5, 27, 0x0f172a, bldgTexWarm, 'helipad', 'THE VESTA PHỐ XỐM', '#fbbf24');

// 3. TRỤC ĐƯỜNG TỐ HỮU & KĐT VĂN KHÊ PHÍA BẮC (z: -66 — nhà phố sát nhau xen kẽ hẻm nhỏ)
[
  [-91, -66, 'KĐT DƯƠNG NỘI B'], [-81.2, -66, 'ANLAND COMPLEX'],
  [-48.6, -66, 'KĐT VĂN KHÊ 01'], [-39.2, -66, 'THE PRIDE TỐ HỮU'], [-27.6, -66, 'PHỐ TỐ HỮU 04'], [-18.2, -66, 'TRÀ ĐÁ TỐ HỮU'],
  [18.2, -66, 'HP LANDMARK'], [27.6, -66, 'CHUNG CƯ VĂN KHÊ'], [39.2, -66, 'CAFÉ TỐ HỮU'], [48.6, -66, 'BÚN BÒ HUẾ'],
  [81.2, -66, 'NHÀ PHỐ BA LA'], [91, -66, 'CỬA NGÕ HÀ ĐÔNG']
].forEach(([hx, hz, label], idx) => {
  buildRealisticTownhouse(
    hx, hz, 9.2, 8.4, 9.2 + (idx % 3) * 1.4,
    idx % 2 === 0 ? 'stucco' : 'brick',
    idx % 3 === 0 ? 0xd4dce6 : idx % 3 === 1 ? 0xe5dcce : 0xcbd8e6,
    idx % 2 === 0 ? 'clay' : 'slate',
    label
  );
});
buildNarrowAlley(-33.4, -66, 2.2, 8.4, 'HẺM 08');
buildNarrowAlley(33.4, -66, 2.2, 8.4, 'HẺM 16');
buildSkyscraper(0, -67, 15, 12, 25, 0x1e293b, bldgTexMint, 'garden', 'TT VĂN HÓA HÀ ĐÔNG', '#34d399');

// 4. TÂY-NAM (AEON MALL HÀ ĐÔNG) & ĐÔNG-NAM (CÔNG VIÊN VĂN PHÚ – PHỐ XỐM)
const parkFerrisWheels = [];
(function buildAeonMallAndNationalPark() {
  if (isClearOfRoadsAndCampus(-86, 61, 22, 18, 1.2)) {
    const aeon = new THREE.Group();
    aeon.position.set(-86, 0, 61);
    const aeonWall = getCachedLambertMat(0xd4dce5);
    const aeonMagenta = getCachedLambertMat(0xc026d3);
    const aeonEmissive = new THREE.MeshLambertMaterial({ color: 0xe879f9, emissive: 0xc026d3, emissiveIntensity: 0.32 });
    nightEmissiveMats.push({ mat: aeonEmissive, day: 0.28, night: 1.4 });
    addBox(aeon, 22, 0.3, 19, M.pave, 0, 0.05, 0, false);
    addBox(aeon, 20, 11.0, 14, aeonWall, 0, 5.5, -1.2, false);
    addBox(aeon, 20.4, 1.5, 14.4, aeonMagenta, 0, 10.6, -1.2, false);
    addBox(aeon, 9, 5.0, 2.5, M.glass, 0, 2.6, 6.6);
    addBox(aeon, 10.2, 0.42, 3.0, aeonEmissive, 0, 5.2, 6.6, false);
    const aeonSign = makeSign('AEON MALL • HÀ ĐÔNG', '#a21caf', '#e2e8f0', 10.5, 1.65);
    aeonSign.position.set(0, 8.6, 5.85);
    aeon.add(aeonSign);
    addBox(aeon, 17, 0.06, 3.8, M.asphalt, 0, 0.08, 8.2);
    [-5.5, -1.8, 1.8, 5.5].forEach(cx => {
      const c = createDetailedCar(cx % 2 === 0 ? 0xcbd5e1 : 0x3b82f6, false, false);
      c.userData.noMerge = true;
      c.position.set(cx, 0.1, 8.2);
      aeon.add(c);
    });
    cityGroup.add(aeon);
  }

  if (isClearOfRoadsAndCampus(86, 61, 24, 19, 1.2)) {
    const park = new THREE.Group();
    park.position.set(86, 0, 61);
    addBox(park, 24, 0.16, 19, M.grass, 0, -0.02, 0, false);
    addCyl(park, 5.2, 5.5, 0.25, M.water, -3.2, 0.12, 1.2);
    addBox(park, 9.0, 0.26, 1.8, M.wood, -3.2, 0.45, 1.2, false);
    addBox(park, 0.42, 3.4, 0.42, M.trunk, -2.4, 1.7, 8.8, false);
    addBox(park, 0.42, 3.4, 0.42, M.trunk, 2.4, 1.7, 8.8, false);
    const parkSign = makeSign('CÔNG VIÊN VĂN PHÚ • HÀ ĐÔNG', '#14532d', '#fef08a', 6.4, 1.0);
    parkSign.position.set(0, 3.7, 8.8);
    park.add(parkSign);
    addBox(park, 3.6, 0.22, 3.6, M.wood, 6.6, 0.15, -4.8, false);
    const gazebo = new THREE.Mesh(new THREE.ConeGeometry(2.9, 1.5, 6), M.roofClay);
    gazebo.position.set(6.6, 3.3, -4.8); gazebo.castShadow = false; park.add(gazebo);
    const wheelCenter = new THREE.Group();
    wheelCenter.userData.noMerge = true;
    wheelCenter.position.set(6.6, 6.0, 3.2);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(3.8, 0.16, 8, 20), new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xe11d48, emissiveIntensity: 0.28 }));
    wheelCenter.add(rim);
    for (let s = 0; s < 8; s++) {
      const ang = (s / 8) * Math.PI * 2;
      const cab = new THREE.Mesh(getCachedBoxGeo(0.85, 0.85, 0.85), new THREE.MeshStandardMaterial({ color: s % 2 === 0 ? 0xfacc15 : 0x38bdf8 }));
      cab.position.set(Math.cos(ang) * 3.8, Math.sin(ang) * 3.8, 0);
      wheelCenter.add(cab);
    }
    park.add(wheelCenter);
    parkFerrisWheels.push(wheelCenter);
    addBox(park, 0.32, 6.2, 0.32, M.iron, 5.1, 3.1, 3.2);
    addBox(park, 0.32, 6.2, 0.32, M.iron, 8.1, 3.1, 3.2);
    [[-9, -6], [-9, 0], [-9, 6], [-4, -7], [2, -7], [9, -7], [9, 6], [2, 7]].forEach(([tx, tz], ti) => {
      addCyl(park, 0.2, 0.28, 2.8, M.trunk, tx, 1.4, tz, false);
      addCyl(park, 1.2, 1.65, 2.4, ti % 2 === 0 ? M.leaf1 : M.leaf2, tx, 3.3, tz, false);
    });
    cityGroup.add(park);
  }
})();

// Xe đẩy hàng rong & Quán xá vỉa hè Phố Xốm – Ba La
function buildStreetVendorStall(x, z, type = 0) {
  if (!isClearOfRoadsAndCampus(x, z, 2.2, 1.6, 0.4)) return;
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const cartColors = [0xd97706, 0x059669, 0xdc2626, 0x0284c7];
  const cartMat = getCachedLambertMat(cartColors[type % cartColors.length]);
  // Bánh xe đẩy & khung gầm
  [-0.56, 0.56].forEach(wx => {
    addCyl(g, 0.14, 0.14, 0.07, M.iron, wx, 0.14, 0.32, false, Math.PI / 2);
    addCyl(g, 0.14, 0.14, 0.07, M.iron, wx, 0.14, -0.32, false, Math.PI / 2);
  });
  addRoundedBox(g, 1.5, 0.84, 0.8, cartMat, 0, 0.62, 0, false, 0.04, 0.012);
  // Quầy inox mặt trên & tay đẩy
  addRoundedBox(g, 1.56, 0.06, 0.86, M.chrome, 0, 1.06, 0, false, 0.02, 0.008);
  addCyl(g, 0.022, 0.022, 0.72, M.chrome, -0.86, 1.0, 0, false, Math.PI / 2);
  // Tủ kính trưng bày + khay đồ ăn bên trong
  addBox(g, 1.28, 0.68, 0.66, M.glass, 0, 1.42, 0);
  [-0.36, 0.0, 0.36].forEach((tx, ti) => {
    addRoundedBox(g, 0.28, 0.14, 0.42, getCachedLambertMat(ti === 0 ? 0xfbbf24 : ti === 1 ? 0xef4444 : 0x22c55e), tx, 1.18, 0, false, 0.02, 0.006);
  });
  // 4 cột chống mái & mái bạt vát che nắng + bóng đèn dây tóc ấm
  [[-0.72, -0.36], [0.72, -0.36], [-0.72, 0.36], [0.72, 0.36]].forEach(([px, pz]) => {
    addCyl(g, 0.025, 0.025, 0.92, M.chrome, px, 1.52, pz, false);
  });
  const awning = addRoundedBox(g, 1.78, 0.1, 1.18, M.roofClay, 0, 1.98, 0, false, 0.03, 0.01);
  awning.rotation.x = 0.08;
  addCyl(g, 0.05, 0.06, 0.1, M.lampGlow, 0, 1.88, 0.22, false);
  // Ghế nhựa có chân ngồi vỉa hè
  [-0.95, 0.95].forEach((sx, si) => {
    const stoolMat = getCachedLambertMat(si === 0 ? 0xef4444 : 0x2563eb);
    addCyl(g, 0.17, 0.19, 0.06, stoolMat, sx, 0.32, 0.56, false);
    addCyl(g, 0.14, 0.17, 0.28, stoolMat, sx, 0.15, 0.56, false);
  });
  cityGroup.add(g);
}

// Dãy nhà ven Kênh Phú Lãm – Trinh Lương (Phố Xốm) dọc z = 89.5
[
  [-86, 89.5, 'PHÚ LÃM 01'], [-74, 89.5, 'TRÀ ĐÁ PHỐ XỐM'], [-46, 89.5, 'LÀNG XỐM CỔ'],
  [-30, 89.5, 'BÚN ỐC HÀ ĐÔNG'], [-14, 89.5, 'QUÁN TRINH LƯƠNG'], [14, 89.5, 'CAFE VEN SÔNG'],
  [30, 89.5, 'TIỆM BÁNH PHÚ LÃM'], [46, 89.5, 'NHÀ VƯỜN PHỐ XỐM'], [76, 89.5, 'PHÚ LÃM 02'],
  [90, 89.5, 'HOA TƯƠI BA LA']
].forEach(([hx, hz, label], idx) => {
  buildRealisticTownhouse(
    hx, hz, 8.6, 7.2, 7.8 + (idx % 3) * 1.3,
    idx % 2 === 0 ? 'stucco' : 'brick',
    idx % 2 === 0 ? 0xe6ddd0 : 0xe4d4c2,
    idx % 2 === 0 ? 'clay' : 'slate',
    label
  );
});

// Quán vỉa hè đặt tách rõ khỏi trạm xe buýt VinBus (-46.1..-38.9 Bắc, 32.4..39.6 Nam), cầu thang ga & cây xanh
[[-51.2, 26.0], [18, 26.0], [30, 26.0], [47, 26.0], [-82, 26.0], [82, 26.0], [-82, 48.8], [-49.5, 48.8], [-16, 48.8], [50.4, 48.8], [82, 48.8]].forEach(([vx, vz], vi) => {
  buildStreetVendorStall(vx, vz, vi);
});

// Cây xanh Hà Nội sinh học (Phượng vĩ đỏ, Bằng lăng tím, Cây xanh nhiều tán) & Đèn đường LED đổ ánh sáng thật ban đêm
const phuongMat = new THREE.MeshLambertMaterial({ color: 0xe11d48 });
const phuongMat2 = new THREE.MeshLambertMaterial({ color: 0xf43f5e });
const bangLangMat = new THREE.MeshLambertMaterial({ color: 0x9333ea });
const bangLangMat2 = new THREE.MeshLambertMaterial({ color: 0xa855f7 });
function addStreetTree(x, z, type = 0) {
  if (!isClearOfRoadsAndCampus(x, z, 1.4, 1.4, 0.8)) return;
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  // Bồn đá vuông Lego + thân cây vuông lớn chắc khỏe + tán lá vuông dày tươi
  addBox(g, 1.75, 0.24, 1.75, M.fenceCap, 0, 0.1, 0, false);
  addBox(g, 1.42, 0.26, 1.42, M.trunk, 0, 0.14, 0, false);
  addBox(g, 0.82, 0.34, 0.82, treeBarkMat, 0, 0.34, 0, false);
  addBox(g, 0.62, 2.38, 0.62, treeBarkMat, 0, 1.46, 0, false);
  addBox(g, 0.64, 0.26, 0.26, treeBarkMat, 0.44, 2.02, 0, false);
  addBox(g, 0.64, 0.26, 0.26, treeBarkMat, -0.44, 1.98, 0, false);
  const m1 = type === 1 ? phuongMat : (type === 2 ? bangLangMat : M.leaf1);
  const m2 = type === 1 ? phuongMat2 : (type === 2 ? bangLangMat2 : M.leaf2);
  const m3 = type === 1 ? M.leaf2 : (type === 2 ? M.leaf3 : M.leaf3);
  buildBotanicalCrown(g, 1.05, m1, m2, m3);
  const ts = new THREE.Mesh(treeShadowPlaneGeo, treeSoftShadowMat);
  ts.rotation.x = -Math.PI / 2; ts.position.y = 0.025; ts.scale.setScalar(1.05);
  g.add(ts);
  cityGroup.add(g);
}
const streetLampBulbMat = new THREE.MeshStandardMaterial({ color: 0xfef9c3, emissive: 0xfde047, emissiveIntensity: 0.4 });
nightEmissiveMats.push({ mat: streetLampBulbMat, day: 0.2, night: 2.5 });
function addStreetLamp(x, z, armDirZ = 1) {
  if (!isClearOfRoadsAndCampus(x, z, 0.6, 0.6, 0.4)) return;
  addCyl(cityGroup, 0.16, 0.2, 0.38, M.fenceCap, x, 0.19, z, false);
  addCyl(cityGroup, 0.075, 0.115, 5.1, M.iron, x, 2.74, z, false);
  const arm = addRoundedBox(cityGroup, 0.1, 0.09, 1.25, M.iron, x, 5.26, z + armDirZ * 0.52, false, 0.02, 0.008);
  arm.rotation.x = armDirZ * -0.14;
  addRoundedBox(cityGroup, 0.36, 0.09, 0.62, M.iron, x, 5.36, z + armDirZ * 1.08, false, 0.03, 0.01);
  addRoundedBox(cityGroup, 0.28, 0.06, 0.48, streetLampBulbMat, x, 5.3, z + armDirZ * 1.08, false, 0.02, 0.006);
}

// Cây xanh & đèn đường bố trí cách hợp lý, tránh trạm xe buýt VinBus (32.4..39.6), cầu thang ga (±13..±31.2) & biển chỉ dẫn (±40)
[-86, -74, -44, -28, 45.6, 74, 86].forEach((tx, idx) => {
  addStreetTree(tx, 48.6, idx % 3);
});
[-84, -70, -48, -24, 12, 48.2, 72, 86].forEach((lx, idx) => {
  addStreetLamp(lx, 47.0, -1, idx % 2 === 0);
});
[-86, -74, -44, -34, 34, 44, 74, 86].forEach((tx, idx) => {
  addStreetTree(tx, -43.5, (idx + 1) % 3);
  addStreetLamp(tx + 5, -44.2, -1, idx % 3 === 0);
});
[-34, -18, 0, 16].forEach((tz, idx) => {
  addStreetTree(-55.5, tz, idx % 2);
  addStreetTree(55.5, tz, (idx + 1) % 2);
});

// Gộp toàn bộ mesh tĩnh trong cityGroup theo từng material & đóng băng ma trận để giảm hàng nghìn draw call xuống ~25 draw calls
mergeStaticGroupByMaterial(cityGroup, { freeze: true });
cityGroup.updateMatrixWorld(true);
cityGroup.traverse(obj => {
  if (obj !== cityGroup && !parkFerrisWheels.includes(obj) && !(obj.userData && obj.userData.noMerge)) {
    obj.matrixAutoUpdate = false;
  }
});

const _busTrimMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.42 });
const _busRouteMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
const _busSideSignMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
const _busShadowGeo = new THREE.PlaneGeometry(8.8, 3.1);
const _busShadowMat = new THREE.MeshBasicMaterial({ map: softShadowTex, transparent: true, opacity: 0.86, depthWrite: false });
const _busTireGeo = new THREE.CylinderGeometry(0.41, 0.41, 0.32, 14);
_busTireGeo.rotateX(Math.PI / 2);
const _busRimGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.34, 10);
_busRimGeo.rotateX(Math.PI / 2);

const _busBodyExtrudeGeo = (() => {
  const s = new THREE.Shape();
  s.moveTo(-3.9, 0.38);
  s.lineTo(3.86, 0.38);
  s.lineTo(3.96, 1.32);
  s.lineTo(3.72, 2.52);
  s.lineTo(3.48, 2.66);
  s.lineTo(-3.76, 2.66);
  s.lineTo(-3.92, 2.48);
  s.lineTo(-3.92, 0.56);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: 2.16, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 2 });
  geo.translate(0, 0, -1.08);
  return geo;
})();

// Xe Buýt Điện Xanh VinFast (VinBus) & Xe Buýt Hà Nội chuẩn làn
const _vinbusRoofMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35, metalness: 0.1 });
const _vinbusBatteryMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.4, metalness: 0.3 });
const _vinbusStripeMat = new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.3, metalness: 0.15 });
const _vinbusVMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe });

function createCityBus(color = 0x16a34a, isVinBus = false) {
  const g = new THREE.Group();
  const bodyColor = isVinBus ? 0x16a34a : color;
  const bodyMat = getCachedStandardMat(bodyColor, 0.2, 0.25);
  const bodyMesh = new THREE.Mesh(_busBodyExtrudeGeo, bodyMat);
  bodyMesh.receiveShadow = true;
  g.add(bodyMesh);
  addRoundedBox(g, 8.02, 0.24, 2.30, isVinBus ? _vinbusBatteryMat : M.iron, 0, 0.38, 0, false, 0.04, 0.015);
  addBox(g, 7.62, 0.14, 2.30, isVinBus ? _vinbusStripeMat : _busTrimMat, -0.05, 0.96, 0);
  if (isVinBus) {
    // Dải nóc trắng đặc trưng xe buýt điện xanh VinFast VinBus + pin điện trên nóc + biểu tượng chữ V
    addRoundedBox(g, 7.6, 0.20, 2.20, _vinbusRoofMat, -0.08, 2.66, 0, false, 0.04, 0.01);
    [-1.4, 1.0].forEach(bx => {
      addRoundedBox(g, 2.2, 0.32, 1.56, _vinbusBatteryMat, bx, 2.86, 0, false, 0.05, 0.012);
      addBox(g, 1.9, 0.06, 1.60, _vinbusStripeMat, bx, 2.94, 0);
    });
    // Biểu tượng chữ V VinFast phát sáng ở đầu xe
    [-0.22, 0.22].forEach(vz => {
      const vBar = new THREE.Mesh(getCachedBoxGeo(0.06, 0.06, 0.44), _vinbusVMat);
      vBar.position.set(4.0, 0.72, vz);
      vBar.rotation.x = vz > 0 ? 0.32 : -0.32;
      g.add(vBar);
    });
    // Biển hông VinBus điện xanh
    const vbSide = makeSign('VinBus • XE BUÝT ĐIỆN XANH • E03', '#14532d', '#bbf7d0', 3.4, 0.42);
    vbSide.position.set(-0.3, 1.18, 1.16);
    g.add(vbSide);
    const vbSideBack = makeSign('VinBus • XE BUÝT ĐIỆN XANH • E03', '#14532d', '#bbf7d0', 3.4, 0.42);
    vbSideBack.position.set(-0.3, 1.18, -1.16);
    vbSideBack.rotation.y = Math.PI;
    g.add(vbSideBack);
    g.userData.isVinBus = true;
  }
  // Kính chắn gió nghiêng phía trước + dải kính hông toàn cảnh
  const frontGlass = new THREE.Mesh(getCachedBoxGeo(0.08, 1.06, 2.02), M.glass);
  frontGlass.position.set(3.85, 1.88, 0);
  frontGlass.rotation.z = 0.18;
  g.add(frontGlass);
  addBox(g, 6.75, 0.96, 2.30, M.glass, -0.1, 1.84, 0);
  // Thanh trụ cửa kính & cửa lên xuống hành khách
  [-2.6, -1.2, 0.2, 1.6, 2.9].forEach(px => {
    addBox(g, 0.09, 0.98, 2.32, M.iron, px, 1.84, 0);
  });
  addBox(g, 0.96, 1.98, 0.06, M.iron, 2.25, 1.38, 1.15);
  // Cụm điều hòa nóc xe buýt 2 khoang có khe tản nhiệt
  if (!isVinBus) {
    addRoundedBox(g, 5.4, 0.22, 1.62, M.iron, -0.35, 2.78, 0, false, 0.06, 0.015);
    [-1.6, 0.8].forEach(fx => addCyl(g, 0.42, 0.44, 0.06, M.chrome, fx, 2.9, 0, false));
  }
  // Bảng LED tuyến xe & gương chiếu hậu sừng trâu
  addBox(g, 0.12, 0.34, 1.68, _busRouteMat, 3.84, 2.46, 0);
  addBox(g, 2.4, 0.22, 0.08, _busSideSignMat, 1.2, 2.42, 1.16);
  [-1.18, 1.18].forEach(mz => {
    addBox(g, 0.24, 0.05, 0.18, M.iron, 3.92, 1.86, mz);
    addRoundedBox(g, 0.1, 0.28, 0.12, M.iron, 4.02, 1.78, mz * 1.04, false, 0.02, 0.008);
  });
  // Lưới tản nhiệt trước & đèn pha/đèn hậu
  addBox(g, 0.06, 0.32, 1.12, M.iron, 3.98, 0.64, 0);
  [-0.78, 0.78].forEach(lz => {
    addBox(g, 0.09, 0.22, 0.38, M.headlight, 3.99, 0.72, lz);
    addBox(g, 0.09, 0.22, 0.38, M.taillight, -3.96, 0.72, lz);
  });
  const busShadow = new THREE.Mesh(_busShadowGeo, _busShadowMat);
  busShadow.rotation.x = -Math.PI / 2;
  busShadow.position.y = 0.025;
  g.add(busShadow);
  mergeStaticGroupByMaterial(g, { freeze: false });
  const wheels = [];
  [[-2.45, 1.1], [2.45, 1.1], [-2.45, -1.1], [2.45, -1.1]].forEach(([wx, wz]) => {
    const wg = new THREE.Group();
    wg.position.set(wx, 0.41, wz);
    const tire = new THREE.Mesh(_busTireGeo, _carTireMat);
    const rim = new THREE.Mesh(_busRimGeo, M.chrome);
    const hub = new THREE.Mesh(getCachedCylGeo(0.09, 0.09, 0.36, 8), M.iron);
    hub.rotation.x = Math.PI / 2;
    wg.add(tire, rim, hub);
    g.add(wg);
    wheels.push(wg);
  });
  g.rotation.order = 'YXZ';
  g.userData.wheels = wheels;
  g.userData.susp = new VehicleSuspension();
  return g;
}

// Đội xe Việt Nam dựng chi tiết PBR tối ưu (Taxi Xanh SM, VinFast SUV, Xe tải Thaco, Xích lô Hà Nội)
const _carWheelGeoCache = new Map();
const _carTireMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.9 });
function attachCarWheels(g, positions, radius = 0.32, width = 0.24) {
  const key = `${radius}|${width}`;
  let pair = _carWheelGeoCache.get(key);
  if (!pair) {
    const tireGeo = new THREE.CylinderGeometry(radius, radius, width, 16);
    tireGeo.rotateX(Math.PI / 2);
    const rimGeo = new THREE.CylinderGeometry(radius * 0.64, radius * 0.64, width + 0.02, 12);
    rimGeo.rotateX(Math.PI / 2);
    const hubGeo = new THREE.CylinderGeometry(radius * 0.24, radius * 0.24, width + 0.04, 10);
    hubGeo.rotateX(Math.PI / 2);
    const spokeGeo = new THREE.BoxGeometry(radius * 1.16, radius * 0.14, width + 0.03);
    pair = { tireGeo, rimGeo, hubGeo, spokeGeo };
    _carWheelGeoCache.set(key, pair);
  }
  const wheels = [];
  positions.forEach(([wx, wz]) => {
    const wg = new THREE.Group();
    wg.userData.noMerge = true;
    wg.position.set(wx, radius, wz);
    const tire = new THREE.Mesh(pair.tireGeo, _carTireMat);
    const rim = new THREE.Mesh(pair.rimGeo, M.chrome);
    const hub = new THREE.Mesh(pair.hubGeo, _suvTrimMat);
    const s1 = new THREE.Mesh(pair.spokeGeo, _suvTrimMat);
    const s2 = new THREE.Mesh(pair.spokeGeo, _suvTrimMat);
    s2.rotation.z = Math.PI / 3;
    const s3 = new THREE.Mesh(pair.spokeGeo, _suvTrimMat);
    s3.rotation.z = -Math.PI / 3;
    wg.add(tire, rim, hub, s1, s2, s3);
    g.add(wg);
    wheels.push(wg);
  });
  return wheels;
}

const _suvTrimMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.55, metalness: 0.25 });
const _suvLedBlueMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe });
const _suvLedCreamMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });
const _suvRearLedMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
const _suvTaxiCrownMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
const _suvTaxiStripeMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.42 });
const _suvShadowGeo = new THREE.PlaneGeometry(5.1, 2.5);
const _suvShadowMat = new THREE.MeshBasicMaterial({ map: softShadowTex, transparent: true, opacity: 0.78, depthWrite: false });
const _suvBodyExtrudeGeo = (() => {
  const s = new THREE.Shape();
  s.moveTo(-2.15, 0.28);
  s.lineTo(2.16, 0.28);
  s.lineTo(2.22, 0.58);
  s.lineTo(2.05, 0.84);
  s.lineTo(1.06, 0.94);
  s.lineTo(0.46, 1.42);
  s.lineTo(-1.42, 1.42);
  s.lineTo(-2.06, 0.98);
  s.lineTo(-2.20, 0.58);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: 1.72, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 2 });
  geo.translate(0, 0, -0.86);
  return geo;
})();

function createVietVinFastSUV(paintHex = 0x1e293b, isXanhSM = false) {
  const g = new THREE.Group();
  const baseCol = isXanhSM ? 0x06b6d4 : paintHex;
  const bodyMat = getCachedStandardMat(baseCol, 0.14, 0.48);
  const trimMat = _suvTrimMat;

  // Thân xe SUV khí động học đúc khối vát cạnh (mũi xe vuốt, kính chắn gió nghiêng, đuôi fastback)
  const bodyMesh = new THREE.Mesh(_suvBodyExtrudeGeo, bodyMat);
  bodyMesh.receiveShadow = true;
  g.add(bodyMesh);
  // Cản gầm & ốp cua lốp thể thao 4 bánh
  addRoundedBox(g, 4.46, 0.16, 1.88, trimMat, 0, 0.28, 0, false, 0.04, 0.012);
  [-1.32, 1.32].forEach(ax => {
    [-0.89, 0.89].forEach(az => {
      addRoundedBox(g, 0.82, 0.18, 0.1, trimMat, ax, 0.56, az, false, 0.03, 0.01);
    });
  });
  // Kính hông toàn cảnh + kính chắn gió nghiêng + cửa sổ trời panorama
  const fWind = new THREE.Mesh(getCachedBoxGeo(0.06, 0.56, 1.54), M.glass);
  fWind.position.set(0.76, 1.18, 0);
  fWind.rotation.z = 0.72;
  g.add(fWind);
  const rWind = new THREE.Mesh(getCachedBoxGeo(0.06, 0.52, 1.5), M.glass);
  rWind.position.set(-1.74, 1.18, 0);
  rWind.rotation.z = -0.82;
  g.add(rWind);
  addBox(g, 2.02, 0.4, 1.80, M.glass, -0.46, 1.16, 0);
  addBox(g, 1.32, 0.04, 1.16, M.glass, -0.46, 1.48, 0); // Cửa sổ trời
  // Giá nóc & cánh lướt gió sau
  [-0.64, 0.64].forEach(rz => addRoundedBox(g, 1.56, 0.05, 0.07, trimMat, -0.44, 1.5, rz, false, 0.02, 0.008));
  addRoundedBox(g, 0.28, 0.07, 1.54, trimMat, -1.52, 1.45, 0, false, 0.02, 0.008);
  // Lưới tản nhiệt trước + cụm đèn pha LED & dải chữ V VinFast / Taxi Xanh SM
  addBox(g, 0.06, 0.24, 0.92, trimMat, 2.24, 0.5, 0);
  const vLedMat = isXanhSM ? _suvLedBlueMat : _suvLedCreamMat;
  [-0.36, 0.36].forEach(vz => {
    const vBarF = new THREE.Mesh(getCachedBoxGeo(0.05, 0.06, 0.54), vLedMat);
    vBarF.position.set(2.24, 0.72, vz);
    vBarF.rotation.x = vz > 0 ? 0.24 : -0.24;
    g.add(vBarF);
    const vBarR = new THREE.Mesh(getCachedBoxGeo(0.05, 0.06, 0.54), _suvRearLedMat);
    vBarR.position.set(-2.22, 0.78, vz);
    vBarR.rotation.x = vz > 0 ? -0.24 : 0.24;
    g.add(vBarR);
    addBox(g, 0.06, 0.12, 0.28, M.headlight, 2.23, 0.58, vz * 1.85);
    addCyl(g, 0.04, 0.04, 0.12, M.chrome, -2.23, 0.28, vz * 1.5, false, Math.PI / 2);
  });
  // Gương chiếu hậu gập + Tay nắm cửa mạ chrome
  [-0.96, 0.96].forEach(mz => {
    addRoundedBox(g, 0.15, 0.11, 0.18, bodyMat, 0.58, 0.98, mz, false, 0.03, 0.01);
    addBox(g, 0.18, 0.04, 0.06, M.chrome, 0.08, 0.78, mz > 0 ? 0.92 : -0.92);
  });

  if (isXanhSM) {
    addRoundedBox(g, 0.52, 0.17, 0.32, _suvTaxiCrownMat, -0.15, 1.56, 0, false, 0.04, 0.012);
    addBox(g, 2.38, 0.06, 1.86, _suvTaxiStripeMat, 0.05, 0.62, 0);
  }

  const shadow = new THREE.Mesh(_suvShadowGeo, _suvShadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.025;
  g.add(shadow);
  mergeStaticGroupByMaterial(g, { freeze: false });
  const wheels = attachCarWheels(g, [[-1.32, 0.88], [1.32, 0.88], [-1.32, -0.88], [1.32, -0.88]], 0.34, 0.24);
  g.rotation.order = 'YXZ';
  g.userData.wheels = wheels;
  g.userData.susp = new VehicleSuspension();
  return g;
}

const _truckShadowGeo = new THREE.PlaneGeometry(5.6, 2.65);
const _truckShadowMat = new THREE.MeshBasicMaterial({ map: softShadowTex, transparent: true, opacity: 0.82, depthWrite: false });
function createVietLightTruck(cabColor = 0x0284c7, boxColor = 0xcbd5e1) {
  const g = new THREE.Group();
  const cabMat = getCachedStandardMat(cabColor, 0.22, 0.26);
  const boxMat = getCachedStandardMat(boxColor, 0.5, 0.2);
  const frameMat = _suvTrimMat;

  // Chassis + Cabin xe tải Thaco / Hyundai Porter bo cạnh + mui lướt gió khí động học
  addRoundedBox(g, 4.92, 0.22, 1.82, frameMat, 0, 0.42, 0, false, 0.03, 0.01);
  addRoundedBox(g, 1.54, 1.48, 1.88, cabMat, 1.42, 1.18, 0, false, 0.08, 0.02);
  const cabGlass = new THREE.Mesh(getCachedBoxGeo(0.1, 0.64, 1.66), M.glass);
  cabGlass.position.set(2.14, 1.46, 0);
  cabGlass.rotation.z = 0.14;
  g.add(cabGlass);
  addBox(g, 0.94, 0.54, 1.92, M.glass, 1.4, 1.45, 0);
  // Lưới tản nhiệt, cản trước & gương chiếu hậu xe tải
  addBox(g, 0.08, 0.3, 1.38, frameMat, 2.2, 0.84, 0);
  addBox(g, 0.1, 0.22, 1.24, M.chrome, 2.22, 0.84, 0);
  [-0.98, 0.98].forEach(mz => {
    addBox(g, 0.18, 0.04, 0.14, frameMat, 2.02, 1.42, mz);
    addRoundedBox(g, 0.08, 0.24, 0.1, frameMat, 2.1, 1.36, mz * 1.04, false, 0.02, 0.008);
  });
  addRoundedBox(g, 0.92, 0.38, 1.72, cabMat, 1.28, 2.1, 0, false, 0.06, 0.018);
  // Thùng hàng dập sóng & khung bảo vệ hông
  addRoundedBox(g, 3.18, 1.8, 1.98, boxMat, -0.98, 1.44, 0, false, 0.04, 0.012);
  for (let rx = -2.3; rx <= 0.3; rx += 0.65) {
    addBox(g, 0.07, 1.74, 2.02, M.chrome, rx, 1.44, 0);
  }
  addBox(g, 1.5, 0.08, 1.9, frameMat, -0.2, 0.36, 0);
  [-0.72, 0.72].forEach(lz => {
    addBox(g, 0.08, 0.18, 0.28, M.headlight, 2.22, 0.68, lz);
    addBox(g, 0.08, 0.16, 0.28, M.taillight, -2.58, 0.58, lz);
  });

  const shadow = new THREE.Mesh(_truckShadowGeo, _truckShadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.025;
  g.add(shadow);
  mergeStaticGroupByMaterial(g, { freeze: false });
  const wheels = attachCarWheels(g, [[-1.55, 0.94], [1.45, 0.94], [-1.55, -0.94], [1.45, -0.94]], 0.36, 0.28);
  g.rotation.order = 'YXZ';
  g.userData.wheels = wheels;
  g.userData.susp = new VehicleSuspension();
  return g;
}

const _cycloShadowGeo = new THREE.PlaneGeometry(2.2, 1.35);
const _cycloShadowMat = new THREE.MeshBasicMaterial({ map: softShadowTex, transparent: true, opacity: 0.65, depthWrite: false });
function createVietCyclo() {
  const g = new THREE.Group();
  const frameMat = getCachedLambertMat(0x0f766e);
  const velvetMat = getCachedLambertMat(0xb91c1c);
  const skinMat = getCachedLambertMat(0xf1c27d);
  const shirtMat = getCachedLambertMat(0x0284c7);
  const hatMat = getCachedLambertMat(0xfde68a);

  // Khung ống thép + thùng ghế nhung đỏ + mui bạt uốn cong Xích lô Hà Nội
  addRoundedBox(g, 1.48, 0.08, 0.72, frameMat, -0.1, 0.36, 0, false, 0.03, 0.01);
  addRoundedBox(g, 0.68, 0.38, 0.9, frameMat, 0.42, 0.55, 0, false, 0.04, 0.012);
  addRoundedBox(g, 0.56, 0.14, 0.82, velvetMat, 0.42, 0.76, 0, false, 0.04, 0.012);
  addRoundedBox(g, 0.14, 0.65, 0.86, velvetMat, 0.16, 1.02, 0, false, 0.03, 0.01);
  [-0.43, 0.43].forEach(cz => {
    addCyl(g, 0.018, 0.018, 0.64, M.chrome, 0.16, 1.12, cz, false);
  });
  addRoundedBox(g, 0.72, 0.12, 0.92, velvetMat, 0.36, 1.40, 0, false, 0.05, 0.015);
  addCyl(g, 0.06, 0.06, 0.08, M.headlight, 0.82, 0.62, 0, false, Math.PI / 2);

  // Người đạp xích lô ngồi yên + tay cầm ghi-đông + nón lá
  addRoundedBox(g, 0.32, 0.1, 0.24, M.iron, -0.55, 0.78, 0, false, 0.03, 0.01);
  addCyl(g, 0.03, 0.03, 0.46, M.chrome, -0.45, 0.92, 0, false);
  addCyl(g, 0.02, 0.02, 0.52, M.chrome, -0.35, 1.12, 0, false, Math.PI / 2);
  addRoundedBox(g, 0.26, 0.46, 0.32, shirtMat, -0.58, 1.08, 0, false, 0.05, 0.015);
  const head = new THREE.Mesh(getCachedSphereGeo(0.13, 10, 8), skinMat);
  head.position.set(-0.52, 1.44, 0); g.add(head);
  const nonLa = new THREE.Mesh(getCachedCylGeo(0.02, 0.29, 0.17, 12), hatMat);
  nonLa.position.set(-0.52, 1.56, 0); g.add(nonLa);

  const shadow = new THREE.Mesh(_cycloShadowGeo, _cycloShadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.024;
  g.add(shadow);
  mergeStaticGroupByMaterial(g, { freeze: false });
  const wheels = attachCarWheels(g, [[0.56, 0.56], [0.56, -0.56], [-0.72, 0]], 0.31, 0.09);
  g.rotation.order = 'YXZ';
  g.userData.wheels = wheels;
  g.userData.susp = new VehicleSuspension();
  return g;
}

const trafficCars = [];
const trafficPalette = [0x06b6d4, 0x16a34a, 0xdc2626, 0x0284c7, 0xd97706, 0xcbd5e1, 0x7c3aed, 0xea580c];

function pickVietRoadVehicle(idx) {
  const mod = idx % 6;
  if (mod === 0) return { mesh: createCityBus(0x16a34a, true), len: 8.0, spd: 6.4, isBus: true }; // Xe điện bus xanh VinFast VinBus
  if (mod === 1) return { mesh: createVietVinFastSUV(0x06b6d4, true), len: 4.5, spd: 8.6 }; // Taxi Xanh SM
  if (mod === 2) return { mesh: createVietLightTruck(idx % 4 === 0 ? 0xcbd5e1 : 0x0284c7), len: 5.2, spd: 6.8 }; // Xe tải nhẹ Thaco
  if (mod === 3) return { mesh: createVietVinFastSUV(trafficPalette[idx % trafficPalette.length], false), len: 4.5, spd: 9.2 }; // VinFast SUV
  if (mod === 4) return { mesh: createCityBus(0x16a34a, true), len: 8.0, spd: 6.2, isBus: true }; // Thêm tuyến VinBus điện xanh
  return { mesh: createDetailedCar(trafficPalette[idx % trafficPalette.length], false, true), len: 4.2, spd: 8.4 };
}

// Ô tô / VinBus / Xe tải đi đúng tâm LÀN NGOÀI (sát dải phân cách) & LÀN GIỮA, KHÔNG đè vạch kẻ đường
for (let i = 0; i < 12; i++) {
  const dir = i % 2 === 0 ? 1 : -1;
  const pick = pickVietRoadVehicle(i);
  const useOuterLane = !!pick.isBus || (i % 4 === 0) || (i % 4 === 1);
  const laneZ = dir === 1
    ? (useOuterLane ? 39.63 : 42.40) // Làn ngoài (38.25..41.0) & làn giữa (41.0..43.8)
    : (useOuterLane ? 35.38 : 32.60); // Làn ngoài (34.0..36.75) & làn giữa (31.2..34.0)
  const car = pick.mesh;
  car.position.set(-98 + i * 18, 0, laneZ);
  if (dir === -1) car.rotation.y = Math.PI;
  cityGroup.add(car);
  trafficCars.push({
    mesh: car, wheels: car.userData.wheels, axis: 'x', lane: laneZ,
    dir, maxSpeed: pick.spd, curSpeed: pick.spd, len: pick.len, limit: 108, checkLights: true,
    isBus: !!pick.isBus, busDwellTimer: 0, lastBusStopX: null
  });
}

// Xích lô / Xe đạp đi đúng tâm LÀN TRONG sát vỉa hè (43.8..46.5 và 28.5..31.2)
for (let xi = 0; xi < 2; xi++) {
  const dir = xi === 0 ? 1 : -1;
  const laneZ = dir === 1 ? 45.15 : 29.85;
  const cyclo = createVietCyclo();
  cyclo.position.set(-34 + xi * 68, 0, laneZ);
  if (dir === -1) cyclo.rotation.y = Math.PI;
  cityGroup.add(cyclo);
  trafficCars.push({
    mesh: cyclo, wheels: cyclo.userData.wheels, axis: 'x', lane: laneZ,
    dir, maxSpeed: 3.4, curSpeed: 3.4, len: 2.0, limit: 108, checkLights: true, isMotorbike: true
  });
}

[
  { roadZ: -51.0, count: 4 },
  { roadZ: 80.0,  count: 4 }
].forEach((cfg, rIdx) => {
  for (let i = 0; i < cfg.count; i++) {
    const dir = i % 2 === 0 ? 1 : -1;
    // Tâm làn ô tô bên ngoài (giữa vạch tim vàng 0 và vạch trắng ±2.8)
    const zLane = cfg.roadZ + (dir === 1 ? 1.45 : -1.45);
    const pick = pickVietRoadVehicle(i + rIdx + 1);
    const car = pick.mesh;
    car.position.set(-88 + i * 56, 0, zLane);
    if (dir === -1) car.rotation.y = Math.PI;
    cityGroup.add(car);
    trafficCars.push({
      mesh: car, wheels: car.userData.wheels, axis: 'x', lane: zLane,
      dir, maxSpeed: pick.spd, curSpeed: pick.spd, len: pick.len, limit: 108, checkLights: false
    });
  }
});

// Đường dọc (±64): ô tô đi đúng tâm LÀN NGOÀI (giữa vạch tim 0 và vạch trắng ±3.5 -> ±1.75)
for (let i = 0; i < 8; i++) {
  const dir = i % 2 === 0 ? 1 : -1;
  const roadBase = i < 4 ? -64 : 64;
  const laneX = roadBase + (dir === 1 ? -1.75 : 1.75);
  const pick = pickVietRoadVehicle(i + 2);
  const car = pick.mesh;
  car.position.set(laneX, 0, -74 + (i % 4) * 52);
  car.rotation.y = dir === 1 ? -Math.PI / 2 : Math.PI / 2;
  cityGroup.add(car);
  trafficCars.push({
    mesh: car, wheels: car.userData.wheels, axis: 'z', lane: laneX,
    dir, maxSpeed: pick.spd, curSpeed: pick.spd, len: pick.len, limitMin: -84, limitMax: 120, checkLights: true
  });
}

// Hạ tầng đô thị Việt Nam nâng cao: 2 Trạm đón trả khách Bến xe bus điện xanh VinFast (VinBus), Vạch sang đường, Giá chỉ dẫn
(function buildVietCityInfrastructure() {
  const cityDarkMat = getCachedLambertMat(0x1e293b);
  const cityWoodMat = getCachedLambertMat(0x9a4d12);
  const vinGreenMat = getCachedLambertMat(0x15803d);
  const vinLimeMat = getCachedLambertMat(0x4ade80);
  const vinWhiteMat = getCachedLambertMat(0xf8fafc);

  function buildVinBusStopStation(stopX, stopZ, facingDirZ, labelText) {
    const sg = new THREE.Group();
    sg.position.set(stopX, 0, stopZ);
    sg.rotation.y = facingDirZ > 0 ? 0 : Math.PI;
    // Nền trạm đón trả khách & vạch đỗ xe bus điện màu vàng trên mặt đường
    addBox(sg, 6.8, 0.16, 2.1, M.pave, 0, 0.06, 0, true);
    addBox(sg, 7.2, 0.03, 0.22, M.roadLine, 0, 0.02, 2.2);
    addBox(sg, 0.22, 0.03, 2.6, M.roadLine, -3.5, 0.02, 1.0);
    addBox(sg, 0.22, 0.03, 2.6, M.roadLine, 3.5, 0.02, 1.0);
    // 4 trụ thép xanh VinFast + vách kính sau & vách bên
    [-3.1, 3.1].forEach(px => {
      addBox(sg, 0.16, 2.65, 0.16, vinGreenMat, px, 1.35, -0.78, true);
      addBox(sg, 0.14, 2.65, 0.14, vinGreenMat, px, 1.35, 0.68, true);
      addBox(sg, 0.08, 2.2, 1.4, M.glass, px, 1.25, -0.05);
    });
    addBox(sg, 6.2, 2.35, 0.08, M.glass, 0, 1.25, -0.78);
    // Mái vòm trạm xe buýt điện + dải LED xanh VinBus + tấm pin năng lượng mặt trời
    addBox(sg, 7.1, 0.18, 2.35, vinGreenMat, 0, 2.72, 0, true);
    addBox(sg, 7.2, 0.09, 2.42, vinLimeMat, 0, 2.83, 0);
    addBox(sg, 4.4, 0.08, 1.1, cityDarkMat, 0, 2.91, -0.2);
    // Ghế chờ dài + bảng tuyến xe & thùng rác xanh
    addBox(sg, 4.8, 0.44, 0.52, cityWoodMat, -0.2, 0.42, -0.32, false);
    addBox(sg, 0.45, 0.72, 0.45, vinGreenMat, 2.85, 0.44, -0.1, false);
    // Cột biển báo bến xe buýt điện xanh VinFast
    addCyl(sg, 0.06, 0.07, 3.2, vinGreenMat, -3.7, 1.6, 0.72, false);
    addBox(sg, 0.9, 0.9, 0.08, vinWhiteMat, -3.7, 2.85, 0.72);
    const busIcon = makeSign('🚌 VINBUS', '#14532d', '#4ade80', 0.86, 0.42);
    busIcon.position.set(-3.7, 2.85, 0.78);
    sg.add(busIcon);
    // Bảng tên trạm đón trả khách lớn rõ nét
    const busStopSign = makeSign(labelText, '#14532d', '#fef08a', 5.4, 0.56);
    busStopSign.position.set(0, 3.12, 0.82);
    sg.add(busStopSign);
    // 2 hành khách đứng chờ xe buýt điện tại trạm
    [-1.4, 0.9].forEach((wx, wi) => {
      const wg = new THREE.Group();
      addBox(wg, 0.28, 0.48, 0.18, getCachedLambertMat(wi === 0 ? 0x0284c7 : 0xec4899), 0, 0.98, 0, true);
      addBox(wg, 0.24, 0.52, 0.16, cityDarkMat, 0, 0.46, 0, true);
      addBox(wg, 0.28, 0.28, 0.28, getCachedLambertMat(0xf1c27d), 0, 1.38, 0, true);
      wg.position.set(wx, 0.12, 0.18);
      sg.add(wg);
    });
    cityGroup.add(sg);
  }

  // Trạm 1: Phía Bắc đường Quang Trung (làn đi Yên Nghĩa -X)
  buildVinBusStopStation(-42.5, 25.8, 1, 'TRẠM ĐÓN TRẢ VINBUS • GA VĂN KHÊ (E01 • E03)');
  // Trạm 2: Phía Nam đường Quang Trung (làn đi Cát Linh +X)
  buildVinBusStopStation(36.0, 49.0, -1, 'TRẠM ĐÓN TRẢ VINBUS • ĐỐI DIỆN GA VĂN KHÊ (E01 • E03)');

  // Vạch kẻ người đi bộ qua đường Quang Trung (QL6) rộng 18m (±55.5)
  [-55.5, 55.5].forEach(cx => {
    for (let kz = 29.2; kz <= 45.8; kz += 1.45) {
      addBox(cityGroup, 1.8, 0.025, 0.55, M.roadLine, cx, -0.015, kz);
    }
  });
  // Giá long môn chỉ dẫn giao thông Quận Hà Đông – Phố Xốm bắc qua 18m đường Quang Trung (ngoài phạm vi cầu thang ±33)
  [-40, 40].forEach((gx, idx) => {
    addBox(cityGroup, 0.24, 5.8, 0.24, cityDarkMat, gx, 2.9, 28.0);
    addBox(cityGroup, 0.24, 5.8, 0.24, cityDarkMat, gx, 2.9, 47.0);
    addBox(cityGroup, 0.22, 0.24, 19.2, cityDarkMat, gx, 5.7, 37.5);
    const gantrySign = makeSign(idx === 0 ? '↖ YÊN NGHĨA • LÊ TRỌNG TẤN • AEON HÀ ĐÔNG' : 'NGÃ BA BA LA • PHỐ XỐM (QL21B) • CÁT LINH ↗', '#065f46', '#e2e8f0', 7.2, 0.96);
    gantrySign.rotation.y = idx === 0 ? Math.PI / 2 : -Math.PI / 2;
    gantrySign.position.set(gx + (idx === 0 ? 0.16 : -0.16), 5.7, 37.5);
    cityGroup.add(gantrySign);
  });
  // Đèn lồng và bồn cây dọc phố đi bộ.
  const lanternMat = new THREE.MeshStandardMaterial({ color: 0xd99955, emissive: 0xb35c24, emissiveIntensity: 0.35, roughness: 0.7 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x66865d, roughness: 0.9 });
  [-36, -20, 18, 30].forEach(x => {
    addBox(cityGroup, 2.2, 0.42, 0.8, M.pave, x, 0.23, 51.5);
    for (let i = 0; i < 4; i++) {
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.38, 9, 7), leafMat);
      leaf.scale.set(1.1, 0.85 + (i % 2) * 0.35, 0.9);
      leaf.position.set(x - 0.75 + i * 0.5, 0.55, 51.5);
      cityGroup.add(leaf);
    }
  });
  [-30, -15, 15].forEach(x => {
    addCyl(cityGroup, 0.06, 0.07, 3.8, cityDarkMat, x, 1.9, 51.8);
    const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.27, 12, 10), lanternMat);
    lantern.scale.y = 1.25;
    lantern.position.set(x, 3.7, 51.8);
    cityGroup.add(lantern);
    addCyl(cityGroup, 0.14, 0.14, 0.08, cityDarkMat, x, 4.02, 51.8);
  });
  // Ô che nắng quán cà phê dọc vỉa hè phía Nam (tách khỏi trạm VinBus 32.4..39.6 & cây xanh)
  [-37.5, -22.5, -11.5, 11.5].forEach((ux, ui) => {
    addCyl(cityGroup, 0.04, 0.04, 2.2, M.chrome, ux, 1.1, 50.4);
    const umb = new THREE.Mesh(new THREE.ConeGeometry(1.15, 0.45, 10), new THREE.MeshStandardMaterial({ color: ui % 2 === 0 ? 0xdc2626 : 0x0284c7, roughness: 0.6 }));
    umb.position.set(ux, 2.25, 50.4);
    cityGroup.add(umb);
  });
})();

// Xe máy tay ga / xe số Hà Nội chi tiết kèm người lái đội mũ bảo hiểm
const motoWheelGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.12, 14);
const motoRimGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.13, 10);
const _motoShadowGeo = new THREE.PlaneGeometry(1.9, 0.9);
const _motoShadowMat = new THREE.MeshBasicMaterial({ map: softShadowTex, transparent: true, opacity: 0.65, depthWrite: false });
const _motoHlMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });
const _motoHlGeo = new THREE.BoxGeometry(0.08, 0.14, 0.18);
const _motoTlGeo = new THREE.BoxGeometry(0.06, 0.11, 0.16);
const _motoSkinMat = new THREE.MeshStandardMaterial({ color: 0xf1c27d, roughness: 0.6 });
const _motoRiderHeadGeo = new THREE.SphereGeometry(0.135, 10, 8);
const _motoHelmetGeo = new THREE.SphereGeometry(0.165, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.62);

function createMotorbikeMesh(bodyHex, jacketHex, helmetHex) {
  const g = new THREE.Group();
  const bodyMat = getCachedStandardMat(bodyHex, 0.28, 0.48);
  const darkMat = _suvTrimMat;
  const chromeMat = M.chrome;

  // Khung xe bo cạnh, yếm trước khí động học, chắn bùn, yên xe đôi, phuộc & ống xả mạ chrome
  addRoundedBox(g, 1.18, 0.24, 0.36, bodyMat, -0.05, 0.52, 0, false, 0.06, 0.015);
  const frontFairing = addRoundedBox(g, 0.34, 0.64, 0.42, bodyMat, 0.46, 0.80, 0, false, 0.06, 0.015);
  frontFairing.rotation.z = 0.18;
  addRoundedBox(g, 0.74, 0.14, 0.34, darkMat, -0.25, 0.75, 0, false, 0.05, 0.014);
  addCyl(g, 0.032, 0.032, 0.56, chromeMat, 0.54, 0.56, 0.09, false);
  addCyl(g, 0.032, 0.032, 0.56, chromeMat, 0.54, 0.56, -0.09, false);
  addCyl(g, 0.045, 0.052, 0.64, chromeMat, -0.44, 0.32, 0.22, false, Math.PI / 2);
  addCyl(g, 0.02, 0.02, 0.68, darkMat, 0.44, 1.14, 0, false, Math.PI / 2);
  [-0.28, 0.28].forEach(mz => {
    addCyl(g, 0.014, 0.014, 0.22, chromeMat, 0.44, 1.24, mz, false);
    addRoundedBox(g, 0.05, 0.08, 0.12, darkMat, 0.42, 1.35, mz * 1.08, false, 0.02, 0.006);
  });
  // Kính chắn gió nhỏ + đèn pha LED + đèn hậu
  const wind = addBox(g, 0.03, 0.22, 0.26, M.glass, 0.46, 1.22, 0);
  wind.rotation.z = 0.45;
  const hl = new THREE.Mesh(_motoHlGeo, _motoHlMat);
  hl.position.set(0.64, 0.96, 0); g.add(hl);
  const tl = new THREE.Mesh(_motoTlGeo, _suvRearLedMat);
  tl.position.set(-0.66, 0.68, 0); g.add(tl);

  // Người lái xe máy ngồi chuẩn tư thế (áo khoác bo vai, mũ bảo hiểm, kính chắn, tay & chân bo tròn)
  const jacketMat = getCachedStandardMat(jacketHex, 0.62);
  const helmMat = getCachedStandardMat(helmetHex, 0.22, 0.25);

  const riderTorso = new THREE.Mesh(getCachedRoundedBoxGeo(0.28, 0.48, 0.34, 0.06, 0.02), jacketMat);
  riderTorso.position.set(-0.18, 1.06, 0); riderTorso.rotation.z = -0.18; g.add(riderTorso);
  const riderHead = new THREE.Mesh(_motoRiderHeadGeo, _motoSkinMat);
  riderHead.position.set(-0.1, 1.42, 0); g.add(riderHead);
  const helmet = new THREE.Mesh(_motoHelmetGeo, helmMat);
  helmet.position.set(-0.1, 1.44, 0); g.add(helmet);
  const visor = new THREE.Mesh(getCachedBoxGeo(0.1, 0.08, 0.24), M.glass);
  visor.position.set(0.04, 1.43, 0); g.add(visor);
  [-0.21, 0.21].forEach(sz => {
    const arm = new THREE.Mesh(getCachedCylGeo(0.042, 0.048, 0.48, 8), jacketMat);
    arm.position.set(0.14, 1.15, sz); arm.rotation.z = Math.PI / 2 - 0.14; g.add(arm);
    const leg = new THREE.Mesh(getCachedCylGeo(0.055, 0.048, 0.44, 8), darkMat);
    leg.position.set(0.08, 0.62, sz * 0.9); leg.rotation.z = 0.28; g.add(leg);
  });

  const shadow = new THREE.Mesh(_motoShadowGeo, _motoShadowMat);
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.024; g.add(shadow);

  mergeStaticGroupByMaterial(g, { freeze: false });

  const wheels = [];
  [-0.64, 0.64].forEach(wx => {
    const wGrp = new THREE.Group();
    const tire = new THREE.Mesh(motoWheelGeo, _carTireMat);
    tire.rotation.x = Math.PI / 2;
    const rim = new THREE.Mesh(motoRimGeo, chromeMat);
    rim.rotation.x = Math.PI / 2;
    const hub = new THREE.Mesh(getCachedCylGeo(0.06, 0.06, 0.14, 8), darkMat);
    hub.rotation.x = Math.PI / 2;
    wGrp.add(tire, rim, hub);
    wGrp.position.set(wx, 0.28, 0);
    g.add(wGrp);
    wheels.push(wGrp);
  });

  g.rotation.order = 'YXZ';
  g.userData.wheels = wheels;
  g.userData.susp = new VehicleSuspension();
  return g;
}

// Bổ sung 10 xe máy lưu thông trên các tuyến phố mở rộng
const motoColors = [0xdc2626, 0x0284c7, 0xcbd5e1, 0x16a34a, 0x1e293b, 0xd97706, 0x7c3aed];
const jacketColors = [0x16a34a, 0xea580c, 0x0ea5e9, 0x334155, 0xec4899, 0x0f766e, 0xd97706];
for (let i = 0; i < 10; i++) {
  const isX = i < 6;
  const dir = i % 2 === 0 ? 1 : -1;
  const mb = createMotorbikeMesh(motoColors[i % motoColors.length], jacketColors[(i + 2) % jacketColors.length], motoColors[(i + 4) % motoColors.length]);
  if (isX) {
    // Xe máy đi đúng tâm LÀN TRONG sát vỉa hè (43.8..46.5 và 28.5..31.2)
    const laneZ = dir === 1 ? 45.15 : 29.85;
    mb.position.set(-92 + i * 35, 0, laneZ);
    if (dir === -1) mb.rotation.y = Math.PI;
    cityGroup.add(mb);
    const spd = 8.4 + (i % 3) * 1.6;
    trafficCars.push({
      mesh: mb, wheels: mb.userData.wheels, axis: 'x', lane: laneZ,
      dir, maxSpeed: spd, curSpeed: spd, len: 2.0, limit: 108, checkLights: true, isMotorbike: true
    });
  } else {
    // Đường dọc: xe máy đi đúng tâm LÀN TRONG sát vỉa hè (±3.5..±6.5 -> ±5.00)
    const roadBase = i < 8 ? -64 : 64;
    const laneX = roadBase + (dir === 1 ? -5.0 : 5.0);
    mb.position.set(laneX, 0, -68 + (i - 6) * 44);
    mb.rotation.y = dir === 1 ? -Math.PI / 2 : Math.PI / 2;
    cityGroup.add(mb);
    const spd = 8.2 + (i % 2) * 1.8;
    trafficCars.push({
      mesh: mb, wheels: mb.userData.wheels, axis: 'z', lane: laneX,
      dir, maxSpeed: spd, curSpeed: spd, len: 2.0, limitMin: -84, limitMax: 120, checkLights: true, isMotorbike: true
    });
  }
}

// Người đi bộ dạo phố chi tiết (tóc/mũ, áo khoác, balo/túi xách, khớp chân giày & ô khi mưa)
const pedestrians = [];
const pedShirtPalette = [0xef4444, 0x3b82f6, 0x10b981, 0xd97706, 0xec4899, 0x8b5cf6, 0xcbd5e1, 0x0ea5e9];
const pedPantsPalette = [0x1e293b, 0x334155, 0x1e3a5f, 0x475569];
const pedHairPalette = [0x111827, 0x3b2314, 0x5c3a21, 0x1f2937];
const pedHeadGeo = new THREE.SphereGeometry(0.135, 12, 12);
const pedTorsoGeo = new THREE.BoxGeometry(0.32, 0.48, 0.19);
const pedHipGeo = new THREE.BoxGeometry(0.30, 0.14, 0.18);
const pedThighGeo = new THREE.BoxGeometry(0.105, 0.46, 0.105);
const pedArmGeo = new THREE.BoxGeometry(0.085, 0.42, 0.085);
const pedShoeGeo = new THREE.BoxGeometry(0.11, 0.07, 0.2);
const pedBagGeo = new THREE.BoxGeometry(0.24, 0.30, 0.12);
const pedUmbrellaTopGeo = new THREE.ConeGeometry(0.62, 0.24, 12);
const pedUmbrellaStickGeo = new THREE.CylinderGeometry(0.014, 0.014, 0.74, 6);

const _pedHairGeo = new THREE.SphereGeometry(0.142, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.58);
const _pedNeckGeo = new THREE.CylinderGeometry(0.048, 0.055, 0.08, 6);
const _pedHandGeo = new THREE.SphereGeometry(0.042, 6, 6);
const _pedCapBrimGeo = new THREE.BoxGeometry(0.18, 0.025, 0.14);
const _pedBackpackMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.65 });

const _pedSkinLambertMat = new THREE.MeshLambertMaterial({ color: 0xf1c27d });
const _pedBackpackLambertMat = new THREE.MeshLambertMaterial({ color: 0x334155 });

function spawnPedestrian(axis, fixedCoord, minRange, maxRange, startPos, speed, shirtHex) {
  const g = new THREE.Group();
  const idxSeed = pedestrians.length;
  const shirtMat = getCachedLambertMat(shirtHex);
  const pantsMat = getCachedLambertMat(pedPantsPalette[idxSeed % pedPantsPalette.length]);
  const hairMat = getCachedLambertMat(pedHairPalette[idxSeed % pedHairPalette.length]);
  const skinMat = _pedSkinLambertMat;
  const shoeMat = getCachedLambertMat(idxSeed % 2 === 0 ? 0xcbd5e1 : 0x0f172a);

  // Đầu + tóc/mũ lưỡi trai + cổ
  const headGrp = new THREE.Group();
  headGrp.userData.noMerge = true;
  headGrp.position.y = 1.48;
  const head = new THREE.Mesh(pedHeadGeo, skinMat);
  headGrp.add(head);
  const hair = new THREE.Mesh(_pedHairGeo, hairMat);
  hair.position.y = 0.02;
  headGrp.add(hair);
  if (idxSeed % 3 === 0) {
    const capBrim = new THREE.Mesh(_pedCapBrimGeo, shirtMat);
    capBrim.position.set(0, 0.05, 0.12);
    headGrp.add(capBrim);
  }
  mergeMeshesWithVertexColors(headGrp, _agentLambertMat);
  g.add(headGrp);

  const neck = new THREE.Mesh(_pedNeckGeo, skinMat);
  neck.position.y = 1.32; g.add(neck);

  // Thân áo + cổ áo + hông + balo hoặc túi đeo
  const torso = new THREE.Mesh(pedTorsoGeo, shirtMat);
  torso.position.y = 1.06; g.add(torso);
  const hips = new THREE.Mesh(pedHipGeo, pantsMat);
  hips.position.y = 0.76; g.add(hips);
  if (idxSeed % 2 === 0) {
    const backpack = new THREE.Mesh(pedBagGeo, _pedBackpackLambertMat);
    backpack.position.set(0, 1.08, -0.15);
    g.add(backpack);
  }

  // Chân trái & phải có pivot ở hông + giày
  const lLeg = new THREE.Group(); lLeg.userData.noMerge = true; lLeg.position.set(-0.085, 0.72, 0);
  const lLegMesh = new THREE.Mesh(pedThighGeo, pantsMat); lLegMesh.position.y = -0.24;
  const lShoe = new THREE.Mesh(pedShoeGeo, shoeMat); lShoe.position.set(0, -0.49, 0.04);
  lLeg.add(lLegMesh, lShoe);
  mergeMeshesWithVertexColors(lLeg, _agentLambertMat);
  g.add(lLeg);

  const rLeg = new THREE.Group(); rLeg.userData.noMerge = true; rLeg.position.set(0.085, 0.72, 0);
  const rLegMesh = new THREE.Mesh(pedThighGeo, pantsMat); rLegMesh.position.y = -0.24;
  const rShoe = new THREE.Mesh(pedShoeGeo, shoeMat); rShoe.position.set(0, -0.49, 0.04);
  rLeg.add(rLegMesh, rShoe);
  mergeMeshesWithVertexColors(rLeg, _agentLambertMat);
  g.add(rLeg);

  // Tay trái & phải có pivot ở vai + bàn tay
  const lArm = new THREE.Group(); lArm.userData.noMerge = true; lArm.position.set(-0.21, 1.24, 0);
  const lArmMesh = new THREE.Mesh(pedArmGeo, shirtMat); lArmMesh.position.y = -0.20;
  const lHand = new THREE.Mesh(_pedHandGeo, skinMat); lHand.position.y = -0.42;
  lArm.add(lArmMesh, lHand);
  mergeMeshesWithVertexColors(lArm, _agentLambertMat);
  g.add(lArm);

  const rArm = new THREE.Group(); rArm.userData.noMerge = true; rArm.position.set(0.21, 1.24, 0);
  const rArmMesh = new THREE.Mesh(pedArmGeo, shirtMat); rArmMesh.position.y = -0.20;
  const rHand = new THREE.Mesh(_pedHandGeo, skinMat); rHand.position.y = -0.42;
  rArm.add(rArmMesh, rHand);
  mergeMeshesWithVertexColors(rArm, _agentLambertMat);
  g.add(rArm);

  const umbrella = new THREE.Group();
  umbrella.userData.noMerge = true;
  const umbTop = new THREE.Mesh(pedUmbrellaTopGeo, getCachedLambertMat(shirtHex));
  umbTop.position.y = 0.36;
  const umbStick = new THREE.Mesh(pedUmbrellaStickGeo, M.iron);
  umbrella.add(umbTop, umbStick);
  umbrella.position.set(0.18, 1.58, 0.10);
  umbrella.visible = false;
  g.add(umbrella);

  mergeMeshesWithVertexColors(g, _agentLambertMat);

  if (axis === 'x') g.position.set(startPos, 0.02, fixedCoord);
  else g.position.set(fixedCoord, 0.02, startPos);

  cityGroup.add(g);
  pedestrians.push({
    g, headGrp, lLeg, rLeg, lArm, rArm, umbrella,
    axis, minRange, maxRange,
    dir: Math.random() > 0.5 ? 1 : -1,
    speed,
    phase: Math.random() * 6.28
  });
}

for (let i = 0; i < 8; i++) {
  const seg = i < 4 ? [-50, 10] : [35, 52];
  spawnPedestrian('x', 47.8 + (i % 2) * 1.4, seg[0], seg[1], (seg[0] + seg[1]) * 0.5, 1.25 + (i % 3) * 0.2, pedShirtPalette[i % pedShirtPalette.length]);
}
for (let i = 0; i < 6; i++) {
  const segX = i < 3 ? [-52, -35] : [-10, 33];
  spawnPedestrian('x', 26.2, segX[0], segX[1], (segX[0] + segX[1]) * 0.5, 1.15 + (i % 2) * 0.25, pedShirtPalette[(i + 3) % pedShirtPalette.length]);
}
for (let i = 0; i < 4; i++) {
  const fx = i < 2 ? -55.5 : 56.0;
  const minZ = i < 2 ? -38 : -16;
  const maxZ = 22;
  spawnPedestrian('z', fx, minZ, maxZ, (minZ + maxZ) * 0.5 + (i % 2) * 8, 1.2, pedShirtPalette[(i + 5) % pedShirtPalette.length]);
}

// =========================================================================
// 4C. KIẾN TRÚC TRỤ SỞ CÔNG TY HIỆN ĐẠI (MODERN GLASS & WARM TIMBER STUDIO 35m x 21.4m)
// =========================================================================
const facadeStone = new THREE.MeshLambertMaterial({ color: 0xd2dae4 });
const facadeDark = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.38 });
const timberLouverMat = new THREE.MeshLambertMaterial({ color: 0x9a4d12 });
const roofDeckMat = new THREE.MeshLambertMaterial({ color: 0xbec7d4 });
const interiorWallMat = new THREE.MeshLambertMaterial({ color: 0xcfd8e3 });
const interiorWallAccentMat = new THREE.MeshLambertMaterial({ color: 0xcbd5e1 });
const interiorAcousticMat = new THREE.MeshLambertMaterial({ color: 0x78350f });
const brassHardwareMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.25, metalness: 0.85 });

// =========================================================================
// 4D. PHÒNG HỌP HỘI TRƯỜNG LỚN & HÀNH LANG KẾT NỐI CÁNH TÂY (x=-34.5, z=HQ_OZ)
// =========================================================================
const HALL_CENTER = { x: -34.5, z: HQ_OZ, w: 15.0, d: 11.0 };
const HALL_DOOR_OUT = new THREE.Vector3(-24.8, 0, HQ_OZ);
const HALL_DOOR_IN = new THREE.Vector3(-27.6, 0, HQ_OZ);
const HALL_STAGE_PODIUM = new THREE.Vector3(-39.6, 0.35, HQ_OZ);
const HALL_SEATS = [
  new THREE.Vector3(-30.5, 0, HQ_OZ - 2.8),
  new THREE.Vector3(-30.5, 0, HQ_OZ),
  new THREE.Vector3(-30.5, 0, HQ_OZ + 2.8),
  new THREE.Vector3(-33.5, 0, HQ_OZ - 2.8),
  new THREE.Vector3(-33.5, 0, HQ_OZ),
  new THREE.Vector3(-33.5, 0, HQ_OZ + 2.8),
  new THREE.Vector3(-36.5, 0, HQ_OZ - 2.2),
  new THREE.Vector3(-36.5, 0, HQ_OZ + 2.2)
];

const hallGroup = new THREE.Group();
scene.add(hallGroup);

// Hành lang mái che gỗ & đá kết nối liền mạch Cánh Tây Tòa nhà chính (-17.25) -> Hội trường Lớn (-27.0)
addBox(hallGroup, 10.2, 0.14, 3.2, M.pave, -22.1, -0.05, HQ_OZ);
addBox(hallGroup, 10.0, 0.12, 3.3, facadeDark, -22.1, 3.65, HQ_OZ, true);
addBox(hallGroup, 9.6, 0.06, 2.7, timberLouverMat, -22.1, 3.55, HQ_OZ);
[-24.2, -20.0].forEach(px => {
  [-1.4, 1.4].forEach(pz => {
    addCyl(hallGroup, 0.1, 0.12, 3.6, facadeDark, px, 1.8, HQ_OZ + pz, true);
  });
});
// Nền sàn hội trường thảm xanh lam sang trọng + bệ móng đá
addBox(hallGroup, HALL_CENTER.w + 0.8, 0.22, HALL_CENTER.d + 0.8, facadeStone, HALL_CENTER.x, -0.02, HALL_CENTER.z, true);
addBox(hallGroup, HALL_CENTER.w - 0.4, 0.06, HALL_CENTER.d - 0.4, new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.85 }), HALL_CENTER.x, 0.11, HALL_CENTER.z);

// Tường bao Hội trường đặc tiêu âm cao cấp (Tường hậu phía Tây x = -42, cửa đôi phía Đông x = -27)
addBox(hallGroup, 0.34, 4.6, HALL_CENTER.d, facadeDark, HALL_CENTER.x - HALL_CENTER.w / 2, 2.3, HALL_CENTER.z, true);
[-1, 1].forEach(side => {
  const wz = HALL_CENTER.z + side * (HALL_CENTER.d / 2);
  addBox(hallGroup, HALL_CENTER.w, 3.25, 0.24, interiorWallMat, HALL_CENTER.x, 1.62, wz, true);
  addBox(hallGroup, HALL_CENTER.w, 0.85, 0.28, facadeDark, HALL_CENTER.x, 0.42, wz);
  addBox(hallGroup, HALL_CENTER.w - 0.4, 0.95, 0.08, M.glass, HALL_CENTER.x, 3.75, wz);
  addBox(hallGroup, HALL_CENTER.w, 0.36, 0.28, facadeDark, HALL_CENTER.x, 4.42, wz);
  for (let bx = HALL_CENTER.x - 6.0; bx <= HALL_CENTER.x + 6.0; bx += 1.5) {
    addBox(hallGroup, 0.14, 2.3, 0.08, interiorAcousticMat, bx, 2.05, wz - side * 0.14);
  }
});
// Tường Đông chừa cửa đôi gỗ ốp đồng rộng 3.2m ở giữa (z = HQ_OZ)
addBox(hallGroup, 0.28, 4.6, 3.9, interiorWallMat, HALL_CENTER.x + HALL_CENTER.w / 2, 2.3, HALL_CENTER.z - 3.55, true);
addBox(hallGroup, 0.28, 4.6, 3.9, interiorWallMat, HALL_CENTER.x + HALL_CENTER.w / 2, 2.3, HALL_CENTER.z + 3.55, true);
addBox(hallGroup, 0.3, 1.4, 3.4, facadeDark, HALL_CENTER.x + HALL_CENTER.w / 2, 3.9, HALL_CENTER.z, true);
// Hệ lam trần & đèn hắt Hội trường
addBox(hallGroup, HALL_CENTER.w + 1.2, 0.32, HALL_CENTER.d + 1.2, facadeDark, HALL_CENTER.x, 4.76, HALL_CENTER.z, true);
addBox(hallGroup, HALL_CENTER.w + 0.4, 0.14, HALL_CENTER.d + 0.4, timberLouverMat, HALL_CENTER.x, 4.55, HALL_CENTER.z);
[-2.8, 2.8].forEach(lz => {
  addBox(hallGroup, HALL_CENTER.w - 2.4, 0.06, 0.28, M.ceilingLed, HALL_CENTER.x, 4.46, HALL_CENTER.z + lz);
});

// Bục sân khấu gỗ + Bục phát biểu CEO có micro phía Tây quay mặt sang Đông
addBox(hallGroup, 3.6, 0.34, 8.8, M.wood, -39.9, 0.25, HALL_CENTER.z, true);
addBox(hallGroup, 0.65, 1.12, 0.95, facadeDark, -38.85, 0.95, HALL_CENTER.z, true);
addBox(hallGroup, 0.04, 0.26, 0.04, M.chrome, -38.65, 1.62, HALL_CENTER.z);

// Màn hình LED trình chiếu Hội trường (cập nhật tự động theo tên dự án mới)
const hallLedCanvas = document.createElement('canvas');
hallLedCanvas.width = 768; hallLedCanvas.height = 384;
const hallLedTex = new THREE.CanvasTexture(hallLedCanvas);
hallLedTex.colorSpace = THREE.SRGBColorSpace;
const hallLedMat = new THREE.MeshBasicMaterial({ map: hallLedTex });
const hallLedScreen = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 3.2), hallLedMat);
hallLedScreen.position.set(-41.72, 2.55, HALL_CENTER.z);
hallLedScreen.rotation.y = Math.PI / 2;
hallLedScreen.userData.noMerge = true;
hallGroup.add(hallLedScreen);

function wrapCanvasText(ctx, text, maxWidth, maxLines = 3) {
  const words = String(text || '').trim().split(/\s+/);
  const lines = [];
  let line = '';
  for (let i = 0; i < words.length; i++) {
    const test = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = words[i];
      if (lines.length >= maxLines - 1) {
        const rest = [line, ...words.slice(i + 1)].join(' ');
        line = rest;
        break;
      }
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines.slice(0, maxLines);
}

function updateHallScreen(title = 'HỘI TRƯỜNG TRIỂN KHAI CHIẾN LƯỢC', subtitle = 'Sẵn sàng họp toàn công ty khi có dự án truyện ngắn mới') {
  const c = hallLedCanvas.getContext('2d');
  const grd = c.createLinearGradient(0, 0, 768, 384);
  grd.addColorStop(0, '#0f172a'); grd.addColorStop(1, '#1e3a8a');
  c.fillStyle = grd; c.fillRect(0, 0, 768, 384);
  c.strokeStyle = '#38bdf8'; c.lineWidth = 6; c.strokeRect(14, 14, 740, 356);
  c.fillStyle = '#fbbf24'; c.font = 'bold 22px Segoe UI, sans-serif'; c.textAlign = 'center';
  c.fillText('🏛️ HỘI TRƯỜNG LỚN • TRUYỆN NGẮN AI STUDIO', 384, 58);

  const titleStr = String(title || '');
  const titleFontSize = titleStr.length > 52 ? 24 : (titleStr.length > 34 ? 28 : 32);
  c.fillStyle = '#ffffff';
  c.font = `bold ${titleFontSize}px Segoe UI, sans-serif`;
  const titleLines = wrapCanvasText(c, titleStr, 690, 3);
  const titleStartY = titleLines.length === 1 ? 155 : (titleLines.length === 2 ? 132 : 114);
  titleLines.forEach((ln, idx) => {
    c.fillText(ln, 384, titleStartY + idx * (titleFontSize + 9));
  });

  c.fillStyle = '#bae6fd';
  c.font = '20px Segoe UI, sans-serif';
  const subLines = wrapCanvasText(c, String(subtitle || ''), 690, 2);
  const subStartY = Math.max(248, titleStartY + titleLines.length * (titleFontSize + 9) + 18);
  subLines.forEach((ln, idx) => {
    c.fillText(ln, 384, subStartY + idx * 27);
  });

  c.fillStyle = '#4ade80'; c.font = 'bold 19px Segoe UI, sans-serif';
  c.fillText(`CEO Trần Đức Anh chủ trì • Phối hợp ${ROOMS.length - 1} Phòng ban (T1–T3)`, 384, 344);
  hallLedTex.needsUpdate = true;
}
updateHallScreen();

// 3 dãy bàn ghế hội nghị hướng về sân khấu phía Tây
[-30.5, -33.5, -36.5].forEach(rx => {
  addBox(hallGroup, 0.65, 0.72, 7.2, M.desk, rx - 0.52, 0.45, HALL_CENTER.z, true);
  [-2.8, 0, 2.8].forEach(rz => {
    addBox(hallGroup, 0.48, 0.45, 0.52, facadeDark, rx + 0.1, 0.34, HALL_CENTER.z + rz, true);
    addBox(hallGroup, 0.1, 0.52, 0.52, facadeDark, rx + 0.3, 0.78, HALL_CENTER.z + rz, true);
  });
});

// Biển tên Hội trường Lớn mặt trước (quay hướng Đông về Trụ sở Chính)
const hallSignCv = document.createElement('canvas');
hallSignCv.width = 512; hallSignCv.height = 96;
const hsCtx = hallSignCv.getContext('2d');
hsCtx.fillStyle = '#0f172a'; hsCtx.fillRect(0, 0, 512, 96);
hsCtx.strokeStyle = '#fbbf24'; hsCtx.lineWidth = 5; hsCtx.strokeRect(4, 4, 504, 88);
hsCtx.fillStyle = '#fef08a'; hsCtx.font = 'bold 30px Segoe UI, sans-serif'; hsCtx.textAlign = 'center';
hsCtx.fillText('HỘI TRƯỜNG LỚN • PHÒNG HỌP', 256, 60);
const hallSignTex = new THREE.CanvasTexture(hallSignCv);
hallSignTex.colorSpace = THREE.SRGBColorSpace;
const hallSignMesh = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 1.05), new THREE.MeshBasicMaterial({ map: hallSignTex }));
hallSignMesh.position.set(HALL_CENTER.x + HALL_CENTER.w / 2 + 0.16, 4.15, HALL_CENTER.z);
hallSignMesh.rotation.y = Math.PI / 2;
hallGroup.add(hallSignMesh);
mergeStaticGroupByMaterial(hallGroup, { freeze: true });

function triggerHallMeeting(storyTitle, storyGenre = 'Dự án mới') {
  updateHallScreen(`🚀 TRIỂN KHAI: ${storyTitle}`, `Thể loại: ${storyGenre} • Họp giao ban toàn công ty`);
  const leadIds = [1, 2, 10, 7, 19, 21, 24, 26];
  leadIds.forEach((empId, idx) => {
    const a = agentMap[empId];
    if (!a || a.emp.status === 'fired' || a.shiftState === 'at_home') return;
    if (a.state !== 'sitting') return;
    const y1 = a.homePos.y;
    const pts = [
      { pos: getRoomDoorInsidePoint(a.room, y1) },
      { pos: getRoomDoorCorridorPoint(a.room, y1) }
    ];
    if (a.room.floor > 1) {
      pts.push(...buildElevatorOrStairSteps(a.room.floor, 1, a.emp.id % 2 === 0, a.emp.id));
    }
    const seatPos = empId === 1
      ? HALL_STAGE_PODIUM.clone()
      : HALL_SEATS[(idx - 1) % HALL_SEATS.length].clone();
    pts.push(
      { pos: new THREE.Vector3(0, 0, HQ_OZ) },
      { pos: new THREE.Vector3(-17.5, 0, HQ_OZ) },
      { pos: HALL_DOOR_OUT.clone() },
      { pos: HALL_DOOR_IN.clone() },
      { pos: seatPos }
    );
    a.path = pts;
    a.pathIdx = 0;
    a.state = 'meeting_walk';
    a.meetingTimer = 11.5;
    a.taskText = `🏛️ Họp triển khai "${storyTitle}" tại Hội trường Lớn`;
    if (empId === 1) {
      saySpeech(a, `Mời các Trưởng phòng sang Hội trường Lớn Cánh Tây họp triển khai "${storyTitle}"!`, 4.8, '#fbbf24');
    }
  });
  addLog(`🏛️ <b>Hội trường Lớn (Cánh Tây)</b>: Triệu tập họp triển khai dự án mới <i>"${escapeHtml(storyTitle)}"</i>.`, 'ceo');
}

// Lối đi bộ lát đá hoa cương bao quanh 4 mặt tòa nhà + Bệ móng + Sàn 3 tầng mở rộng Cánh Đông (x: -17.5..27.6, z = HQ_OZ)
addBox(floor1Group, 52.0, 0.08, 27.2, M.granite, 5.0, -0.11, HQ_OZ);
addBox(floor1Group, 46.8, 0.22, 22.8, facadeDark, 5.05, -0.09, HQ_OZ);
addBox(floor1Group, 45.1, 0.24, 21.4, M.slab, 5.05, -0.04, HQ_OZ);
addBox(floor2Group, 35.0, 0.22, 21.4, M.slab, 0, FLOOR2_Y - 0.11, HQ_OZ);
// Sàn Tầng 2 Cánh Đông (chừa giếng 2 thang máy [17.5..22.4, HQ_OZ-4.9..HQ_OZ-2.3] & giếng cầu thang đôi [23.1..26.7, HQ_OZ-10.4..HQ_OZ-2.2])
addBox(floor2Group, 10.1, 0.22, 4.6, M.slab, 22.55, FLOOR2_Y - 0.11, HQ_OZ);
addBox(floor2Group, 10.1, 0.22, 8.4, M.slab, 22.55, FLOOR2_Y - 0.11, HQ_OZ + 6.5);
addBox(floor2Group, 5.1, 0.22, 5.8, M.slab, 20.05, FLOOR2_Y - 0.11, HQ_OZ - 7.8);
addBox(floor2Group, 0.9, 0.22, 8.4, M.slab, 27.15, FLOOR2_Y - 0.11, HQ_OZ - 6.5);

// Cụm bàn ghế cafe ngoài trời bên hông sân vườn Nam-Tây cho nhân viên thư giãn
[-24.5].forEach(cx => {
  [5.0, 10.5].forEach(cz => {
    const tbl = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.06, 12), M.wood);
    tbl.position.set(cx, 0.74, cz); tbl.castShadow = true; floor1Group.add(tbl);
    addBox(floor1Group, 0.08, 0.74, 0.08, facadeDark, cx, 0.37, cz);
    [-0.95, 0.95].forEach(ox => addBox(floor1Group, 0.44, 0.44, 0.44, M.chair, cx + ox, 0.22, cz, true));
  });
});

// Tam cấp đá rộng 10.6m + Đèn trụ dẫn lối nối thẳng Quảng trường vào Sảnh Atrium
for (let s = 0; s < 4; s++) {
  addBox(floor1Group, 10.2 + s * 0.6, 0.07, 0.68, facadeStone, 0, 0.01 + (3 - s) * 0.025, 10.95 + HQ_OZ + s * 0.68);
}
[-6.0, 6.0].forEach(bx => {
  [9.5, 13.5, 17.5, 21.0].forEach(bz => {
    addBox(floor1Group, 0.14, 0.65, 0.14, facadeDark, bx, 0.32, bz, true);
    addBox(floor1Group, 0.16, 0.1, 0.16, M.lampGlow, bx, 0.68, bz);
  });
});
addBox(floor1Group, 10.2 + 3 * 0.6, 0.07, 0.68, facadeStone, 0, 0.01, 10.95 + HQ_OZ + 3 * 0.68);

// Hai hồ nước phản chiếu đối xứng 2 bên Sảnh đón
[-9.4, 9.4].forEach(rx => {
  addBox(floor1Group, 5.6, 0.28, 3.6, facadeStone, rx, 0.07, 13.0 + HQ_OZ, true);
  addBox(floor1Group, 5.1, 0.18, 3.1, M.water, rx, 0.15, 13.0 + HQ_OZ);
  [-1.2, 0, 1.2].forEach(nx => {
    addBox(floor1Group, 0.1, 0.22, 0.1, M.chrome, rx + nx, 0.18, 13.0 + HQ_OZ);
  });
});

// Mái Sảnh Đón Cánh Chim (Sculptural Winged Canopy) + Cột chữ V nhôm xám than
addBox(floor1StructGroup, 6.2, 0.22, 4.8, facadeStone, 0, 4.22, 13.2 + HQ_OZ, true);
const canopyLeft = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.2, 4.6), facadeStone);
canopyLeft.position.set(-4.9, 4.45, 13.2 + HQ_OZ);
canopyLeft.rotation.z = -0.1;
canopyLeft.castShadow = true;
floor1StructGroup.add(canopyLeft);

const canopyRight = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.2, 4.6), facadeStone);
canopyRight.position.set(4.9, 4.45, 13.2 + HQ_OZ);
canopyRight.rotation.z = 0.1;
canopyRight.castShadow = true;
floor1StructGroup.add(canopyRight);

addBox(floor1StructGroup, 11.4, 0.06, 3.6, M.wood, 0, 4.08, 13.2 + HQ_OZ);
addBox(floor1StructGroup, 10.6, 0.05, 0.28, M.lampGlow, 0, 4.02, 13.3 + HQ_OZ);
const lobbyCanopySign = makeSign('SẢNH LỄ TÂN TRUNG TÂM • TRUYỆN NGẮN AI', '#0f172a', '#38bdf8', 7.4, 0.66);
lobbyCanopySign.position.set(0, 4.38, 15.72 + HQ_OZ);
floor1StructGroup.add(lobbyCanopySign);

// 2 Cặp Cột trụ chữ V nhôm tối màu đỡ mái sảnh (giữ lối đi 10.8m thông thoáng)
[-5.4, 5.4].forEach(vx => {
  [-0.22, 0.22].forEach(tilt => {
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 4.35, 10), facadeDark);
    strut.position.set(vx + tilt * 2.1, 2.1, 14.7 + HQ_OZ);
    strut.rotation.z = -tilt;
    strut.castShadow = true;
    floor1StructGroup.add(strut);
  });
  addBox(floor1Group, 0.78, 0.22, 0.78, facadeDark, vx, 0.11, 14.7 + HQ_OZ);
});

// Cửa Kính Tự Động 2 Cánh tại Mặt tiền Sảnh chính (đối diện Thang máy/Cầu thang, dưới điều hành Bảo vệ)
addBox(floor1StructGroup, 0.14, 3.4, 0.14, M.iron, -2.7, 1.7, 10.65 + HQ_OZ);
addBox(floor1StructGroup, 0.14, 3.4, 0.14, M.iron, 2.7, 1.7, 10.65 + HQ_OZ);
addBox(floor1StructGroup, 5.6, 0.22, 0.24, M.iron, 0, 3.45, 10.65 + HQ_OZ);
addBox(floor1StructGroup, 1.0, 3.25, 0.06, M.glass, -2.15, 1.62, 10.65 + HQ_OZ);
addBox(floor1StructGroup, 1.0, 3.25, 0.06, M.glass, 2.15, 1.62, 10.65 + HQ_OZ);
const autoDoorSensorMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
addBox(floor1StructGroup, 0.85, 0.14, 0.18, M.iron, 0, 3.62, 10.72 + HQ_OZ);
const autoDoorSensorLed = addBox(floor1StructGroup, 0.24, 0.08, 0.08, autoDoorSensorMat, 0, 3.62, 10.82 + HQ_OZ);
autoDoorSensorLed.userData.noMerge = true;
const autoDoorLeft = new THREE.Mesh(new THREE.BoxGeometry(1.45, 3.22, 0.06), M.glass);
autoDoorLeft.position.set(-0.72, 1.62, 10.65 + HQ_OZ);
autoDoorLeft.userData.noMerge = true;
const autoDoorRight = new THREE.Mesh(new THREE.BoxGeometry(1.45, 3.22, 0.06), M.glass);
autoDoorRight.position.set(0.72, 1.62, 10.65 + HQ_OZ);
autoDoorRight.userData.noMerge = true;
floor1StructGroup.add(autoDoorLeft, autoDoorRight);
let autoDoorOpenAmt = 0;

// Khung kính thông tầng cao 8.2m ở trung tâm
[-5.4, -2.7, 2.7, 5.4].forEach(ax => {
  addBox(floor2Group, 0.14, 3.6, 0.16, facadeDark, ax, FLOOR2_Y + 1.8, 10.55 + HQ_OZ);
});
addBox(floor2Group, 10.8, 0.14, 0.18, facadeDark, 0, FLOOR2_Y + 1.75, 10.55 + HQ_OZ);

// Cột cờ Tập đoàn đặt bên cánh trái quảng trường trước cổng
addBox(floor1Group, 0.85, 0.36, 0.85, facadeDark, -23.5, 0.18, 20.0, true);
addBox(floor1Group, 0.11, 7.2, 0.11, M.chrome, -23.5, 3.75, 20.0, true);
const flagMesh = new THREE.Mesh(
  new THREE.PlaneGeometry(1.8, 1.05, 8, 4),
  new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.6, side: THREE.DoubleSide })
);
flagMesh.position.set(-22.6, 6.7, 20.0);
flagMesh.userData.noMerge = true;
floor1Group.add(flagMesh);
const flagStar = new THREE.Mesh(
  new THREE.CircleGeometry(0.22, 5),
  new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide })
);
flagStar.position.set(0, 0, 0.02);
flagMesh.add(flagStar);

// Tắt PointLight để NUM_POINT_LIGHTS = 0 cả ngày & đêm; chiếu sáng nội thất ban đêm bằng đèn trần emissive M.ceilingLed & hemiLight/fillLight

// Hệ Cột Trụ Kiến trúc Đá trắng 10 nhịp lớn suốt 3 tầng (bao gồm Cánh Đông mở rộng x = 27.4)
[-17.2, -5.6, 5.6, 17.2, 27.3].forEach(cx => {
  [-10.4 + HQ_OZ, 10.4 + HQ_OZ].forEach(cz => {
    addBox(floor1StructGroup, 0.68, FLOOR2_Y, 0.68, facadeStone, cx, FLOOR2_Y / 2, cz, true);
    addBox(floor1Group, 0.8, 0.24, 0.8, facadeDark, cx, 0.12, cz);
    addBox(floor2Group, 0.68, 3.6, 0.68, facadeStone, cx, FLOOR2_Y + 1.8, cz, true);
    addBox(floor3Group, 0.68, 3.6, 0.68, facadeStone, cx, FLOOR3_Y + 1.8, cz, true);
  });
});

// Mặt dựng Kính, Đá trắng, Lam gỗ dày & Cửa Tây nối Hội trường + Cánh Đông mở rộng (x: -17.25 .. 27.55)
function buildModernFacade(parent, baseY, floorHeight, isFloor1) {
  const beamY = baseY + floorHeight - 0.18;
  // Dầm bao mặt tiền & mặt hậu suốt toàn bộ chiều ngang 45.2m (trung tâm x = 5.15)
  addBox(parent, 45.4, 0.42, 0.52, facadeDark, 5.15, beamY, 10.45 + HQ_OZ, true);
  addBox(parent, 45.4, 0.42, 0.52, facadeDark, 5.15, beamY, -10.45 + HQ_OZ, true);
  addBox(parent, 0.52, 0.42, 21.4, facadeDark, -17.25, beamY, HQ_OZ, true);
  addBox(parent, 0.52, 0.42, 21.4, facadeDark, HQ_EAST_WALL_X, beamY, HQ_OZ, true);

  // Dải LED hắt khe tường mặt tiền mở rộng
  const ledStripMat = new THREE.MeshStandardMaterial({ color: 0xfde68a, emissive: 0xfbbf24, emissiveIntensity: 0.35 });
  nightEmissiveMats.push({ mat: ledStripMat, day: 0.35, night: 1.85 });
  addBox(parent, 45.2, 0.05, 0.05, ledStripMat, 5.15, beamY - 0.2, 10.72 + HQ_OZ);

  const glassH = floorHeight - 1.55;
  const glassY = baseY + 1.15 + glassH / 2;

  // Trụ góc đặc khối kiến trúc ở 4 góc tòa nhà mở rộng
  [-16.5, 26.8].forEach(cx => {
    [-10.45 + HQ_OZ, 10.45 + HQ_OZ].forEach(cz => {
      addBox(parent, 1.6, floorHeight, 0.34, facadeStone, cx, baseY + floorHeight / 2, cz, true);
    });
  });

  // Mặt trước (z = 10.45 + HQ_OZ)
  if (isFloor1) {
    [-11.4, 11.4].forEach(wx => {
      addBox(parent, 11.4, 1.15, 0.3, facadeStone, wx, baseY + 0.575, 10.45 + HQ_OZ, true);
      addBox(parent, 11.4, glassH, 0.06, M.glass, wx, glassY, 10.45 + HQ_OZ);
      addBox(parent, 0.72, floorHeight, 0.34, facadeStone, wx, baseY + floorHeight / 2, 10.45 + HQ_OZ, true);
    });
    // Mặt trước Cánh Đông Tầng 1 (x = 17.25..27.55)
    addBox(parent, 10.3, 1.15, 0.3, facadeStone, 22.4, baseY + 0.575, 10.45 + HQ_OZ, true);
    addBox(parent, 10.3, glassH, 0.06, M.glass, 22.4, glassY, 10.45 + HQ_OZ);
  } else {
    addBox(parent, 44.4, 1.15, 0.3, facadeStone, 5.1, baseY + 0.575, 10.45 + HQ_OZ, true);
    addBox(parent, 44.4, glassH, 0.06, M.glass, 5.1, glassY, 10.45 + HQ_OZ);
    for (let lx = -16.6; lx <= -6.0; lx += 0.55) {
      addBox(parent, 0.09, glassH + 0.2, 0.34, timberLouverMat, lx, glassY, 10.58 + HQ_OZ);
      addBox(parent, 0.09, glassH + 0.2, 0.34, timberLouverMat, -lx, glassY, 10.58 + HQ_OZ);
    }
    for (let lx = 17.8; lx <= 26.2; lx += 0.75) {
      addBox(parent, 0.09, glassH + 0.2, 0.34, timberLouverMat, lx, glassY, 10.58 + HQ_OZ);
    }
  }

  // Mặt sau (z = -10.45 + HQ_OZ): Tầng 1 tường đặc kín, Tầng 2-3 tường lửng cao 1.15m + kính lam gỗ
  if (isFloor1) {
    addBox(parent, 44.4, floorHeight, 0.34, interiorWallMat, 5.1, baseY + floorHeight / 2, -10.45 + HQ_OZ, true);
    addBox(parent, 44.4, 1.15, 0.38, facadeStone, 5.1, baseY + 0.575, -10.45 + HQ_OZ, true);
  } else {
    addBox(parent, 44.4, 1.15, 0.3, facadeStone, 5.1, baseY + 0.575, -10.45 + HQ_OZ, true);
    addBox(parent, 44.4, glassH, 0.06, M.glass, 5.1, glassY, -10.45 + HQ_OZ);
    for (let lx = -16.2; lx <= 26.2; lx += 1.8) {
      addBox(parent, 0.1, glassH + 0.18, 0.32, timberLouverMat, lx, glassY, -10.58 + HQ_OZ);
    }
  }

  // Mặt hồi Tây (x = -17.25): Tầng 1 chừa cửa hành lang 2.6m nối thẳng sang Hội trường Lớn Cánh Tây
  if (isFloor1) {
    [-6.0, 6.0].forEach(wz => {
      addBox(parent, 0.3, 1.15, 8.6, facadeStone, -17.25, baseY + 0.575, HQ_OZ + wz, true);
      addBox(parent, 0.06, glassH, 8.6, M.glass, -17.25, glassY, HQ_OZ + wz);
      [-2.4, 0, 2.4].forEach(dz => addBox(parent, 0.34, glassH, 0.1, timberLouverMat, -17.38, glassY, HQ_OZ + wz + dz));
    });
    addBox(parent, 0.34, 1.1, 3.0, facadeDark, -17.25, baseY + floorHeight - 0.55, HQ_OZ, true);
  } else {
    addBox(parent, 0.3, 1.15, 20.6, facadeStone, -17.25, baseY + 0.575, HQ_OZ, true);
    addBox(parent, 0.06, glassH, 20.6, M.glass, -17.25, glassY, HQ_OZ);
    addBox(parent, 0.34, floorHeight, 1.8, facadeStone, -17.25, baseY + floorHeight / 2, HQ_OZ, true);
    for (let mz = -8.8; mz <= 8.8; mz += 0.9) {
      if (Math.abs(mz) < 1.1) continue;
      addBox(parent, 0.34, glassH + 0.15, 0.1, timberLouverMat, -17.38, glassY, HQ_OZ + mz);
    }
  }

  // Khung nối nội bộ tại x = 17.25 (giữa khối phòng ban và Sảnh Thang máy/Cầu thang/WC Cánh Đông) — chừa hành lang rộng 4.5m
  [-6.2, 6.2].forEach(ez => {
    addBox(parent, 0.22, floorHeight, 0.36, facadeStone, 17.25, baseY + floorHeight / 2, HQ_OZ + ez);
  });

  // Mặt hồi Đông mới (x = HQ_EAST_WALL_X = 27.55): Tầng 1 chừa cửa kính rộng 2.8m đi thẳng ra Nhà xe phía sau
  if (isFloor1) {
    [-6.0, 6.0].forEach(wz => {
      addBox(parent, 0.3, 1.15, 8.6, facadeStone, HQ_EAST_WALL_X, baseY + 0.575, HQ_OZ + wz, true);
      addBox(parent, 0.06, glassH, 8.6, M.glass, HQ_EAST_WALL_X, glassY, HQ_OZ + wz);
      [-2.4, 0, 2.4].forEach(dz => addBox(parent, 0.34, glassH, 0.1, timberLouverMat, HQ_EAST_WALL_X + 0.12, glassY, HQ_OZ + wz + dz));
    });
    addBox(parent, 0.34, 1.15, 3.0, facadeDark, HQ_EAST_WALL_X, baseY + floorHeight - 0.575, HQ_OZ, true);
    const eastDoorSign = makeSign('LỐI RA NHÀ XE PHÍA SAU ➔', '#0f172a', '#38bdf8', 3.4, 0.48);
    eastDoorSign.position.set(HQ_EAST_WALL_X + 0.25, baseY + 3.15, HQ_OZ);
    eastDoorSign.rotation.y = Math.PI / 2;
    parent.add(eastDoorSign);
  } else {
    addBox(parent, 0.3, 1.15, 20.6, facadeStone, HQ_EAST_WALL_X, baseY + 0.575, HQ_OZ, true);
    addBox(parent, 0.06, glassH, 20.6, M.glass, HQ_EAST_WALL_X, glassY, HQ_OZ);
    for (let mz = -8.8; mz <= 8.8; mz += 1.1) {
      addBox(parent, 0.34, glassH + 0.15, 0.1, timberLouverMat, HQ_EAST_WALL_X + 0.12, glassY, HQ_OZ + mz);
    }
  }
}

buildModernFacade(floor1StructGroup, 0, FLOOR2_Y, true);
buildModernFacade(floor2Group, FLOOR2_Y, 3.6, false);

// Sàn Tầng 3 mở rộng (bao gồm Cánh Đông chừa lỗ giếng thang máy & giếng cầu thang đôi) & Mặt đứng Tầng 3
addBox(floor3Group, 35.4, 0.22, 22.6, facadeStone, 0, FLOOR3_Y - 0.11, HQ_OZ, true);
addBox(floor3Group, 10.1, 0.22, 4.6, facadeStone, 22.55, FLOOR3_Y - 0.11, HQ_OZ, true);
addBox(floor3Group, 10.1, 0.22, 8.4, facadeStone, 22.55, FLOOR3_Y - 0.11, HQ_OZ + 6.5, true);
addBox(floor3Group, 5.1, 0.22, 5.8, facadeStone, 20.05, FLOOR3_Y - 0.11, HQ_OZ - 7.8, true);
addBox(floor3Group, 0.9, 0.22, 8.4, facadeStone, 27.15, FLOOR3_Y - 0.11, HQ_OZ - 6.5, true);
addBox(floor3Group, 32.8, 0.95, 0.06, M.glass, 0, FLOOR3_Y + 0.48, 2.25 + HQ_OZ);
addBox(floor3Group, 32.8, 0.06, 0.1, M.chrome, 0, FLOOR3_Y + 0.96, 2.25 + HQ_OZ);
addBox(floor3Group, 32.8, 0.95, 0.06, M.glass, 0, FLOOR3_Y + 0.48, -2.25 + HQ_OZ);
addBox(floor3Group, 32.8, 0.06, 0.1, M.chrome, 0, FLOOR3_Y + 0.96, -2.25 + HQ_OZ);
buildModernFacade(floor3Group, FLOOR3_Y, 3.6, false);
// Khung Atrium Tầng 3 + Cầu nối ánh sáng đồng bộ 3 tầng
[-5.4, -2.7, 2.7, 5.4].forEach(ax => {
  addBox(floor3Group, 0.14, 3.6, 0.16, facadeDark, ax, FLOOR3_Y + 1.8, 10.55 + HQ_OZ);
});
addBox(floor3Group, 10.8, 0.14, 0.18, facadeDark, 0, FLOOR3_Y + 1.75, 10.55 + HQ_OZ);

// =========================================================================
// 4C-ROOF. THIẾT KẾ LẠI TẦNG MÁI (roofGroup): HỆ THỐNG ĐIỀU HÒA CHILLER HVAC & BỒN NƯỚC INOX
// =========================================================================
const roofY = FLOOR3_Y + 3.6;
const rooftopHvacFans = [];

// Mái phẳng toàn bộ HQ mở rộng (Cánh Tây [-17.7..-5.5], Trung tâm [-5.5..5.5], Cánh Đông [5.5..27.7])
addBox(roofGroup, 12.6, 0.26, 22.4, roofDeckMat, -11.6, roofY + 0.12, HQ_OZ, true);
addBox(roofGroup, 12.8, 0.16, 22.6, facadeDark, -11.6, roofY + 0.28, HQ_OZ);
addBox(roofGroup, 22.4, 0.26, 22.4, roofDeckMat, 16.5, roofY + 0.12, HQ_OZ, true);
addBox(roofGroup, 22.6, 0.16, 22.6, facadeDark, 16.5, roofY + 0.28, HQ_OZ);

// Khối mái giật cấp cao hơn ở trục sảnh Atrium trung tâm + Giếng trời kính phía sau
addBox(roofGroup, 11.8, 0.36, 14.0, roofDeckMat, 0, roofY + 0.56, 3.8 + HQ_OZ, true);
addBox(roofGroup, 12.0, 0.16, 14.2, facadeDark, 0, roofY + 0.78, 3.8 + HQ_OZ);
addBox(roofGroup, 11.6, 0.08, 8.0, M.glass, 0, roofY + 0.28, -7.2 + HQ_OZ);

// Lan can kỹ thuật bao quanh chu vi tầng mái
addBox(roofGroup, 45.6, 0.85, 0.14, facadeDark, 5.0, roofY + 0.68, 11.1 + HQ_OZ);
addBox(roofGroup, 45.6, 0.85, 0.14, facadeDark, 5.0, roofY + 0.68, -11.1 + HQ_OZ);
addBox(roofGroup, 0.14, 0.85, 22.4, facadeDark, -17.7, roofY + 0.68, HQ_OZ);
addBox(roofGroup, 0.14, 0.85, 22.4, facadeDark, 27.7, roofY + 0.68, HQ_OZ);

// 1. Cụm Điều hòa Trung tâm HVAC / Chiller Công nghiệp (quạt giải nhiệt quay động, cửa chớp & ống đồng bảo ôn)
function buildRooftopHvacUnit(rx, rz, unitW = 4.2, unitD = 2.2) {
  const base = roofY + 0.35;
  // Bệ thép chống rung & khung máy Chiller
  addBox(roofGroup, unitW + 0.3, 0.18, unitD + 0.3, M.iron, rx, base + 0.09, rz, true);
  addRoundedBox(roofGroup, unitW, 1.38, unitD, facadeStone, rx, base + 0.86, rz, true, 0.05, 0.015);
  addBox(roofGroup, unitW + 0.06, 0.14, unitD + 0.06, facadeDark, rx, base + 1.54, rz);
  // Cửa chớp tản nhiệt mặt trước/sau
  for (let gx = -unitW * 0.36; gx <= unitW * 0.36; gx += 0.45) {
    addBox(roofGroup, 0.28, 0.92, 0.06, M.iron, rx + gx, base + 0.85, rz + unitD * 0.5 + 0.02);
    addBox(roofGroup, 0.28, 0.92, 0.06, M.iron, rx + gx, base + 0.85, rz - unitD * 0.5 - 0.02);
  }
  // 2 cụm quạt hút giải nhiệt trên đỉnh máy Chiller (quay liên tục trong render loop)
  [-unitW * 0.24, unitW * 0.24].forEach(fx => {
    addCyl(roofGroup, 0.64, 0.68, 0.18, M.iron, rx + fx, base + 1.62, rz, false);
    const fanHub = new THREE.Group();
    fanHub.userData.noMerge = true;
    fanHub.position.set(rx + fx, base + 1.66, rz);
    const hub = new THREE.Mesh(getCachedCylGeo(0.12, 0.12, 0.1, 10), M.chrome);
    fanHub.add(hub);
    for (let b = 0; b < 4; b++) {
      const blade = new THREE.Mesh(getCachedBoxGeo(0.52, 0.03, 0.14), M.chrome);
      blade.rotation.y = (b / 4) * Math.PI * 2;
      blade.position.set(Math.cos(blade.rotation.y) * 0.26, 0, -Math.sin(blade.rotation.y) * 0.26);
      fanHub.add(blade);
    }
    roofGroup.add(fanHub);
    rooftopHvacFans.push(fanHub);
  });
  // Hệ thống ống dẫn khí lạnh bảo ôn & đồng hồ áp suất
  addCyl(roofGroup, 0.11, 0.11, 1.8, M.chrome, rx + unitW * 0.5 + 0.3, base + 0.65, rz - 0.4, false, Math.PI / 2);
  addCyl(roofGroup, 0.11, 0.11, 1.8, M.chrome, rx + unitW * 0.5 + 0.3, base + 0.65, rz + 0.4, false, Math.PI / 2);
  addCyl(roofGroup, 0.1, 0.1, 0.65, M.chrome, rx + unitW * 0.5 + 0.9, base + 0.35, rz - 0.4, false);
  addCyl(roofGroup, 0.1, 0.1, 0.65, M.chrome, rx + unitW * 0.5 + 0.9, base + 0.35, rz + 0.4, false);
}
buildRooftopHvacUnit(-11.8, HQ_OZ - 2.6, 4.6, 2.3);
buildRooftopHvacUnit(-11.8, HQ_OZ + 3.2, 4.6, 2.3);
buildRooftopHvacUnit(11.4, HQ_OZ + 4.4, 4.4, 2.2);

// 2. Hệ thống Bồn chứa Nước Sinh hoạt Inox trên Khung Thép (góc Đông Bắc tầng mái, cấp nước thẳng xuống trục WC)
(function buildRooftopInoxWaterTanks() {
  const tx = 21.8, tz = HQ_OZ - 5.2;
  const deckY = roofY + 0.32;
  const frameH = 1.15;
  // Khung thép chữ I gia cường giằng chéo đỡ 3 bồn nước inox
  addBox(roofGroup, 7.6, 0.14, 4.6, M.iron, tx, deckY + frameH, tz, true);
  [-3.5, 0, 3.5].forEach(ox => {
    [-2.0, 2.0].forEach(oz => {
      addBox(roofGroup, 0.16, frameH, 0.16, M.iron, tx + ox, deckY + frameH * 0.5, tz + oz, true);
    });
  });
  // Thang leo bảo trì thép gắn bên hông giàn bồn nước
  [-0.25, 0.25].forEach(lx => addBox(roofGroup, 0.05, frameH + 1.8, 0.05, M.chrome, tx - 3.9, deckY + (frameH + 1.8) * 0.5, tz + lx));
  for (let sy = 0.35; sy <= frameH + 1.6; sy += 0.35) {
    addBox(roofGroup, 0.04, 0.04, 0.54, M.chrome, tx - 3.9, deckY + sy, tz);
  }
  // 3 Bồn Inox nằm ngang dung tích lớn (vật liệu M.inox bóng gương + đai gia cường + nắp thăm + ống góp)
  [-2.35, 0, 2.35].forEach(ox => {
    const tankY = deckY + frameH + 1.05;
    addCyl(roofGroup, 0.92, 0.92, 3.4, M.inox, tx + ox, tankY, tz, true, Math.PI / 2);
    const frontCap = new THREE.Mesh(getCachedSphereGeo(0.92, 12, 10), M.inox);
    frontCap.scale.set(1, 1, 0.36);
    frontCap.position.set(tx + ox, tankY, tz + 1.7);
    const backCap = new THREE.Mesh(getCachedSphereGeo(0.92, 12, 10), M.inox);
    backCap.scale.set(1, 1, 0.36);
    backCap.position.set(tx + ox, tankY, tz - 1.7);
    roofGroup.add(frontCap, backCap);
    // Đai thép & chân đỡ ôm thân bồn
    [-1.1, 0, 1.1].forEach(bz => {
      addCyl(roofGroup, 0.95, 0.95, 0.07, M.iron, tx + ox, tankY, tz + bz, false, Math.PI / 2);
      addBox(roofGroup, 1.1, 0.32, 0.12, M.iron, tx + ox, deckY + frameH + 0.18, tz + bz);
    });
    // Nắp thăm bồn trên đỉnh
    addCyl(roofGroup, 0.24, 0.24, 0.16, M.chrome, tx + ox, tankY + 0.94, tz + 0.4, false);
    // Ống nhánh nối vào ống góp cấp nước chính
    addCyl(roofGroup, 0.06, 0.06, 0.45, M.inox, tx + ox, deckY + frameH + 0.25, tz + 1.95, false);
  });
  // Ống góp Inox chính & đường ống đứng cấp nước xuống cụm WC Nam/Nữ bên dưới
  const pipeG = new THREE.Mesh(getCachedCylGeo(0.08, 0.08, 5.4, 10), M.inox);
  pipeG.rotation.z = Math.PI / 2;
  pipeG.position.set(tx, deckY + frameH + 0.12, tz + 2.1);
  roofGroup.add(pipeG);
  addCyl(roofGroup, 0.085, 0.085, 1.25, M.inox, tx + 2.5, deckY + 0.62, tz + 2.1, false);
})();

// Biển hiệu LED 3D Tập đoàn trên tầng mái trung tâm
const roofBanner = makeSign('TRỤ SỞ TẬP ĐOÀN TRUYỆN NGẮN AI • CEO TRẦN ĐỨC ANH', '#0f172a', '#fbbf24', 12.6, 0.9);
roofBanner.position.set(2.0, roofY + 1.35, 11.0 + HQ_OZ);
roofGroup.add(roofBanner);

// =========================================================================
// 4C-CORE. HAI THANG MÁY KÍNH SONG SONG + CẦU THANG BỘ ĐÔI RỘNG + NHÀ WC NAM/NỮ BÊN TRONG TÒA NHÀ
// =========================================================================
const mid12Y = FLOOR2_Y * 0.5;
const mid23Y = (FLOOR2_Y + FLOOR3_Y) * 0.5;
const shaftTotalH = roofY;

// 1. Cầu thang bộ ĐÔI RỘNG BÊN TRONG TÒA NHÀ (STAIR_X = 24.9, rộng tổng 3.4m >= 2.6m cho 2 làn đi song song)
addBox(floor1StructGroup, 3.6, 0.16, 8.2, M.granite, STAIR_X, 0.02, HQ_OZ - 5.6);
// Chiếu nghỉ giữa tầng & chiếu nghỉ tầng 2, tầng 3 (rộng 3.5m x 2.0m)
addBox(floor1StructGroup, 3.5, 0.18, 1.9, facadeDark, STAIR_X, mid12Y, HQ_OZ - 8.7, true);
addBox(floor2Group, 3.5, 0.18, 2.1, M.granite, STAIR_X, FLOOR2_Y - 0.08, HQ_OZ - 2.0, true);
addBox(floor2Group, 3.5, 0.18, 1.9, facadeDark, STAIR_X, mid23Y, HQ_OZ - 8.7, true);
addBox(floor3Group, 3.5, 0.18, 2.1, M.granite, STAIR_X, FLOOR3_Y - 0.08, HQ_OZ - 2.0, true);
// Trụ cột & lan can kính-thép hai bên + dải phân làn giữa cầu thang rộng
[STAIR_X - 1.65, STAIR_X, STAIR_X + 1.65].forEach((rx, rIdx) => {
  addBox(floor1StructGroup, 0.1, roofY, 0.1, M.chrome, rx, roofY * 0.5, HQ_OZ - 9.5, true);
  addBox(floor1StructGroup, 0.1, roofY, 0.1, M.chrome, rx, roofY * 0.5, HQ_OZ - 2.2, true);
  if (rIdx !== 1) {
    addBox(floor2Group, 0.05, 0.98, 7.5, M.glass, rx, FLOOR2_Y + 0.49, HQ_OZ - 5.8);
    addBox(floor3Group, 0.05, 0.98, 7.5, M.glass, rx, FLOOR3_Y + 0.49, HQ_OZ - 5.8);
  }
  addBox(floor1StructGroup, 0.07, 0.07, 7.6, M.chrome, rx, FLOOR2_Y + 0.98, HQ_OZ - 5.8);
  addBox(floor2Group, 0.07, 0.07, 7.6, M.chrome, rx, FLOOR3_Y + 0.98, HQ_OZ - 5.8);
});
// Bậc cầu thang rộng (mỗi vế rộng 1.48m, tổng 2 vế song song 3.3m cho 2 làn người đi song song)
for (let i = 0; i < 8; i++) {
  const zUp = HQ_OZ - 2.5 - i * 0.76;
  const zDn = HQ_OZ - 7.8 + i * 0.76;
  addBox(floor1StructGroup, 1.48, 0.13, 0.68, M.wood, STAIR_X - 0.82, 0.28 + i * (mid12Y / 8), zUp, true);
  addBox(floor1StructGroup, 1.48, 0.13, 0.68, M.wood, STAIR_X + 0.82, mid12Y + 0.28 + i * ((FLOOR2_Y - mid12Y) / 8), zDn, true);
  addBox(floor2Group, 1.48, 0.13, 0.68, M.wood, STAIR_X - 0.82, FLOOR2_Y + 0.24 + i * ((mid23Y - FLOOR2_Y) / 8), zUp, true);
  addBox(floor2Group, 1.48, 0.13, 0.68, M.wood, STAIR_X + 0.82, mid23Y + 0.24 + i * ((FLOOR3_Y - mid23Y) / 8), zDn, true);
}
const stairInteriorSign = makeSign('CẦU THANG BỘ ĐÔI 2 LÀN • T1 ⇄ T2 ⇄ T3', '#0f172a', '#fde047', 3.6, 0.48);
stairInteriorSign.position.set(STAIR_X, 3.15, HQ_OZ - 2.05);
floor1StructGroup.add(stairInteriorSign);

// Lan can kính hành lang thông tầng Tầng 2 (kết hợp Cánh Đông)
addBox(floor2Group, 32.8, 0.95, 0.06, M.glass, 0, FLOOR2_Y + 0.48, 2.25 + HQ_OZ);
addBox(floor2Group, 32.8, 0.06, 0.1, M.chrome, 0, FLOOR2_Y + 0.96, 2.25 + HQ_OZ);
addBox(floor2Group, 32.8, 0.95, 0.06, M.glass, 0, FLOOR2_Y + 0.48, -2.25 + HQ_OZ);
addBox(floor2Group, 32.8, 0.06, 0.1, M.chrome, 0, FLOOR2_Y + 0.96, -2.25 + HQ_OZ);

// 2. Hai Giếng Thang máy Kính/Thép song song bên trong tòa nhà (ELEV1_X = 18.7, ELEV2_X = 21.1, z = ELEV_Z = HQ_OZ - 3.6)
const elevatorCabins = [];
const elevatorDoors = [];
const elevatorCtrls = [
  { x: ELEV1_X, y: 0, targetY: 0, rider: null, doorOpen: 0 },
  { x: ELEV2_X, y: 0, targetY: 0, rider: null, doorOpen: 0 }
];
const elevConfigs = [
  { idx: 0, x: ELEV1_X, label: 'THANG MÁY 01 • T1 ⇄ T2 ⇄ T3' },
  { idx: 1, x: ELEV2_X, label: 'THANG MÁY 02 • T1 ⇄ T2 ⇄ T3' }
];
elevConfigs.forEach(cfg => {
  const sx = cfg.x;
  // Khung thép góc & giếng kính suốt 3 tầng
  [[-1.08, -1.12], [1.08, -1.12], [-1.08, 1.12], [1.08, 1.12]].forEach(([ox, oz]) => {
    addBox(floor1StructGroup, 0.12, shaftTotalH, 0.12, M.iron, sx + ox, shaftTotalH / 2, ELEV_Z + oz, true);
  });
  addBox(floor1StructGroup, 2.16, shaftTotalH, 0.06, M.glass, sx, shaftTotalH / 2, ELEV_Z - 1.1);
  addBox(floor1StructGroup, 0.06, shaftTotalH, 2.24, M.glass, sx - 1.06, shaftTotalH / 2, ELEV_Z);
  addBox(floor1StructGroup, 0.06, shaftTotalH, 2.24, M.glass, sx + 1.06, shaftTotalH / 2, ELEV_Z);
  addBox(floor1StructGroup, 2.28, 0.24, 2.38, M.iron, sx, roofY + 0.1, ELEV_Z);

  // Biển LED chỉ tầng trên cửa thang máy Tầng 1 & Tầng 2
  const eSign = makeSign(cfg.label, '#0369a1', '#ffffff', 2.15, 0.36);
  eSign.position.set(sx, 2.95, ELEV_Z + 1.22);
  floor1StructGroup.add(eSign);
  const eSign2 = makeSign(cfg.label, '#0369a1', '#ffffff', 2.15, 0.36);
  eSign2.position.set(sx, FLOOR2_Y + 2.85, ELEV_Z + 1.22);
  floor2Group.add(eSign2);

  const cabin = new THREE.Group();
  cabin.position.set(sx, 0, ELEV_Z);
  addBox(cabin, 1.88, 0.08, 1.98, M.chrome, 0, 0.06, 0);
  addBox(cabin, 1.88, 0.08, 1.98, M.iron, 0, 2.55, 0);
  addBox(cabin, 1.56, 0.05, 1.56, M.ceilingLed, 0, 2.5, 0);
  addBox(cabin, 0.06, 2.5, 1.98, M.glass, -0.91, 1.3, 0);
  addBox(cabin, 0.06, 2.5, 1.98, M.glass, 0.91, 1.3, 0);
  addBox(cabin, 1.88, 2.5, 0.06, M.glass, 0, 1.3, -0.96);
  // 2 cánh cửa trượt tự động mở về phía hành lang (+Z)
  const dL = new THREE.Mesh(new THREE.BoxGeometry(0.88, 2.35, 0.05), M.glass);
  dL.position.set(-0.44, 1.25, 0.95);
  const dR = new THREE.Mesh(new THREE.BoxGeometry(0.88, 2.35, 0.05), M.glass);
  dR.position.set(0.44, 1.25, 0.95);
  cabin.add(dL, dR);
  scene.add(cabin);
  elevatorCabins.push(cabin);
  elevatorDoors.push({ dL, dR });
});

// 3. Nhà WC Nam & Nhà WC Nữ bên trong Cánh Đông HQ trên cả 3 tầng (x: 17.6..27.4, z: HQ_OZ+2.3..HQ_OZ+10.2)
const WC_LOCATIONS = {
  Nam: { x: 20.0, z: HQ_OZ + 6.2, doorZ: HQ_OZ + 2.3, sinkZ: HQ_OZ + 3.4 },
  Nữ:  { x: 25.0, z: HQ_OZ + 6.2, doorZ: HQ_OZ + 2.3, sinkZ: HQ_OZ + 3.4 }
};
const _wcTileMaleMat = getCachedLambertMat(0xdbeafe);
const _wcTileFemaleMat = getCachedLambertMat(0xfce7f3);
const _wcPorcelainMat = getCachedStandardMat(0xf8fafc, 0.18, 0.08);
const _wcPartitionMat = getCachedStandardMat(0x475569, 0.45, 0.15);
const _wcMirrorMat = new THREE.MeshStandardMaterial({ color: 0xe0f2fe, metalness: 0.94, roughness: 0.08 });
const _wcDoorMat = getCachedStandardMat(0x334155, 0.52, 0.15);
const _wcDoorFrameMat = getCachedStandardMat(0x1e293b, 0.42, 0.35);
const _wcCeilingMat = getCachedLambertMat(0xf1f5f9);
const _wcExteriorPrivacyMat = getCachedStandardMat(0xdbe2ea, 0.78, 0.05);

function isInsideWCBoundingBox(pos, margin = 0.35) {
  if (!Array.isArray(pos) || pos.length < 3) return false;
  const x = pos[0], z = pos[2];
  return x >= (17.45 - margin) && x <= (27.65 + margin) && z >= (HQ_OZ + 2.2 - margin) && z <= (HQ_OZ + 10.55 + margin);
}

[
  { floor: 1, parent: floor1StructGroup, baseY: 0, wallH: 4.35 },
  { floor: 2, parent: floor2Group, baseY: FLOOR2_Y, wallH: 3.4 },
  { floor: 3, parent: floor3Group, baseY: FLOOR3_Y, wallH: 3.4 }
].forEach(({ parent, baseY, wallH }) => {
  const wcCenterZ = HQ_OZ + 6.25;
  const frontZ = HQ_OZ + 2.3;
  const backZ = HQ_OZ + 10.22;
  const eastWallX = 27.38;
  // Tường bao khép kín 4 phía cho cụm WC Nam & Nữ (Tây, Giữa, Đông kín, Nam kín chắn hoàn toàn mặt kính ngoài)
  addBox(parent, 0.2, wallH, 8.0, interiorWallMat, 22.5, baseY + wallH / 2, wcCenterZ, true);
  addBox(parent, 0.2, wallH, 8.0, interiorWallMat, 17.55, baseY + wallH / 2, wcCenterZ, true);
  addBox(parent, 0.24, wallH, 8.05, _wcExteriorPrivacyMat, eastWallX, baseY + wallH / 2, wcCenterZ, true);
  addBox(parent, 10.05, wallH, 0.24, _wcExteriorPrivacyMat, 22.48, baseY + wallH / 2, backZ, true);
  // Trần đặc khép kín riêng cho cụm WC (không hở nóc, tách biệt hoàn toàn với không gian hành lang)
  addBox(parent, 10.05, 0.16, 8.1, _wcCeilingMat, 22.48, baseY + wallH - 0.08, wcCenterZ, true);

  [
    { gender: 'Nam', cx: 20.0, tileMat: _wcTileMaleMat, signTxt: '🚹 NHÀ WC NAM • MEN', accent: '#38bdf8' },
    { gender: 'Nữ',  cx: 25.0, tileMat: _wcTileFemaleMat, signTxt: '🚺 NHÀ WC NỮ • WOMEN', accent: '#f472b6' }
  ].forEach(wc => {
    // Sàn gạch men chống trượt WC
    addBox(parent, 4.75, 0.14, 7.8, wc.tileMat, wc.cx, baseY + 0.03, wcCenterZ);
    // Vách mặt tiền chừa khung cửa 1.4m ở giữa (wc.cx ± 0.7)
    addBox(parent, 1.75, wallH, 0.2, interiorWallMat, wc.cx - 1.575, baseY + wallH / 2, frontZ, true);
    addBox(parent, 1.75, wallH, 0.2, interiorWallMat, wc.cx + 1.575, baseY + wallH / 2, frontZ, true);
    addBox(parent, 1.6, wallH - 2.45, 0.2, interiorWallMat, wc.cx, baseY + 2.45 + (wallH - 2.45) / 2, frontZ, true);
    // Khung cửa & cánh cửa kín đáo đảm bảo riêng tư cho WC mỗi tầng
    addBox(parent, 0.08, 2.45, 0.24, _wcDoorFrameMat, wc.cx - 0.7, baseY + 1.225, frontZ, true);
    addBox(parent, 0.08, 2.45, 0.24, _wcDoorFrameMat, wc.cx + 0.7, baseY + 1.225, frontZ, true);
    addBox(parent, 1.48, 0.08, 0.24, _wcDoorFrameMat, wc.cx, baseY + 2.43, frontZ, true);
    addBox(parent, 1.32, 2.36, 0.08, _wcDoorMat, wc.cx, baseY + 1.20, frontZ + 0.02, true);
    addBox(parent, 0.16, 0.04, 0.08, M.chrome, wc.cx + 0.44, baseY + 1.05, frontZ - 0.06, false);
    addBox(parent, 0.16, 0.04, 0.08, M.chrome, wc.cx + 0.44, baseY + 1.05, frontZ + 0.08, false);
    // Đèn trần LED riêng tư bên trong WC (không có CCTV)
    addBox(parent, 2.6, 0.05, 0.25, M.ceilingLed, wc.cx, baseY + wallH - 0.19, wcCenterZ);
    // Biển LED 3D WC Nam / WC Nữ
    const wcSign = makeSign(wc.signTxt, '#0f172a', wc.accent, 2.7, 0.44);
    wcSign.position.set(wc.cx, baseY + 2.86, frontZ - 0.15);
    wcSign.rotation.y = Math.PI;
    parent.add(wcSign);

    // Bàn đá hoa cương + 2 bồn rửa tay sứ + vòi chrome + gương soi trên vách trước
    const sinkX = wc.cx - 1.1;
    const vanityZ = wcCenterZ - 2.8;
    addBox(parent, 1.85, 0.82, 0.58, M.granite, sinkX, baseY + 0.43, vanityZ, true);
    [-0.45, 0.45].forEach(ox => {
      addCyl(parent, 0.22, 0.16, 0.14, _wcPorcelainMat, sinkX + ox, baseY + 0.88, vanityZ, false);
      addBox(parent, 0.05, 0.16, 0.05, M.chrome, sinkX + ox, baseY + 0.96, vanityZ - 0.2);
    });
    addBox(parent, 1.8, 0.95, 0.04, _wcMirrorMat, sinkX, baseY + 1.58, vanityZ - 0.26);

    // Buồng vệ sinh khép kín có vách ngăn cao, cửa kín & bồn cầu sứ (phía sau phòng WC)
    const stallCount = wc.gender === 'Nam' ? 2 : 3;
    const stallSpan = 4.4 / stallCount;
    for (let si = 0; si < stallCount; si++) {
      const sx = wc.cx - 2.2 + stallSpan * (si + 0.5);
      const sz = wcCenterZ + 2.4;
      addBox(parent, 0.08, 2.25, 1.9, _wcPartitionMat, sx - stallSpan * 0.48, baseY + 1.14, sz);
      addBox(parent, 0.08, 2.25, 1.9, _wcPartitionMat, sx + stallSpan * 0.48, baseY + 1.14, sz);
      addBox(parent, stallSpan * 0.92, 2.12, 0.06, M.wood, sx, baseY + 1.09, sz - 0.92);
      addBox(parent, stallSpan * 0.96, 0.08, 0.1, _wcDoorFrameMat, sx, baseY + 2.22, sz - 0.92);
      addBox(parent, 0.08, 0.04, 0.05, M.chrome, sx + stallSpan * 0.28, baseY + 1.02, sz - 0.96, false);
      // Bồn cầu sứ (bệ ngồi + két nước)
      addCyl(parent, 0.19, 0.15, 0.4, _wcPorcelainMat, sx, baseY + 0.24, sz + 0.36, false);
      addBox(parent, 0.38, 0.45, 0.18, _wcPorcelainMat, sx, baseY + 0.56, sz + 0.62, false);
    }

    // Tiểu nam gắn tường có vách ngăn cho WC Nam
    if (wc.gender === 'Nam') {
      [wc.cx + 0.85, wc.cx + 1.7].forEach((ux, ui) => {
        addBox(parent, 0.36, 0.62, 0.24, _wcPorcelainMat, ux, baseY + 0.85, wcCenterZ - 0.45, false);
        if (ui === 0) addBox(parent, 0.06, 1.15, 0.48, _wcPartitionMat, ux + 0.42, baseY + 0.9, wcCenterZ - 0.35);
      });
    }
  });
});

const serverLeds = [];
let cctvLed = null;

// =========================================================================
// 4C2. NHÀ ĐỂ XE THÔNG MINH PHÍA SAU CÔNG TY (GÓC ĐÔNG BẮC: x = 30..54.5, z = -40.5..-17.5)
// Gồm 2 cổng riêng: Cổng Ô tô (z=-32.0) & Cổng Xe máy (z=-22.5) + Ban Bảo vệ Nhà xe
// =========================================================================
const GROUND_CAR_SLOTS = [
  { x: 34.0, z: -37.2, rot: -Math.PI / 2, color: 0x2563eb },
  { x: 38.2, z: -37.2, rot: -Math.PI / 2, color: 0xef4444 },
  { x: 42.4, z: -37.2, rot: -Math.PI / 2, color: 0x10b981 },
  { x: 46.6, z: -37.2, rot: -Math.PI / 2, color: 0x0ea5e9 },
  { x: 34.0, z: -29.8, rot: Math.PI / 2,  color: 0xf59e0b },
  { x: 38.2, z: -29.8, rot: Math.PI / 2,  color: 0x6366f1 },
  { x: 42.4, z: -29.8, rot: Math.PI / 2,  color: 0xcbd5e1 },
  { x: 46.6, z: -29.8, rot: Math.PI / 2,  color: 0x14b8a6 }
];
const GROUND_MOTO_SLOTS = [];
for (let mi = 0; mi < 10; mi++) {
  const rowZ = mi < 5 ? -23.6 : -19.6;
  const colX = 33.6 + (mi % 5) * 2.8;
  GROUND_MOTO_SLOTS.push({ x: colX, z: rowZ, rot: 0, color: [0xdc2626, 0x0284c7, 0x16a34a, 0xf59e0b, 0x7c3aed, 0x0f172a][mi % 6] });
}
const groundParkedCars = [];
const groundParkedMotos = [];

const _motoTireMat = getCachedLambertMat(0x111827);
const _motoSeatMat = getCachedLambertMat(0x1e293b);
const _motoWheelGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.12, 10);
_motoWheelGeo.rotateX(Math.PI / 2);

function createParkedMotorbike(bodyHex = 0xdc2626) {
  const g = new THREE.Group();
  const bodyMat = getCachedStandardMat(bodyHex, 0.28, 0.45);
  [-0.62, 0.62].forEach(wx => {
    const wh = new THREE.Mesh(_motoWheelGeo, _motoTireMat);
    wh.position.set(wx, 0.28, 0);
    g.add(wh);
    addCyl(g, 0.16, 0.16, 0.13, M.chrome, wx, 0.28, 0, false, Math.PI / 2);
  });
  addRoundedBox(g, 1.15, 0.3, 0.36, bodyMat, 0, 0.56, 0, false, 0.06, 0.015);
  addRoundedBox(g, 0.68, 0.14, 0.32, _motoSeatMat, -0.18, 0.77, 0, false, 0.05, 0.012);
  const apron = addRoundedBox(g, 0.28, 0.56, 0.36, bodyMat, 0.46, 0.78, 0, false, 0.05, 0.012);
  apron.rotation.z = 0.16;
  addCyl(g, 0.035, 0.042, 0.55, M.chrome, -0.35, 0.32, 0.2, false, Math.PI / 2);
  addCyl(g, 0.02, 0.02, 0.64, M.chrome, 0.46, 1.06, 0, false, Math.PI / 2);
  [-0.26, 0.26].forEach(mz => {
    addCyl(g, 0.012, 0.012, 0.18, M.chrome, 0.46, 1.16, mz, false);
    addRoundedBox(g, 0.04, 0.07, 0.1, _motoSeatMat, 0.44, 1.26, mz * 1.06, false, 0.015, 0.005);
  });
  addBox(g, 0.07, 0.12, 0.16, M.headlight, 0.58, 0.94, 0);
  addBox(g, 0.05, 0.09, 0.14, M.taillight, -0.60, 0.68, 0);
  return g;
}

// Sân bê tông nhựa Nhà để xe phía sau (x: 30.0..54.5, z: -40.5..-17.5) & Lối đi bộ đá hoa cương nối sang Cửa Đông HQ
addBox(parkingGroup, 24.5, 0.12, 23.0, M.asphalt, 42.25, -0.02, -29.0, true);
addBox(parkingGroup, 25.2, 0.08, 23.8, M.granite, 42.25, -0.05, -29.0);
// Dải phân luồng sơn vàng giữa khu Ô tô & khu Xe máy + vạch mũi tên dẫn hướng
addBox(parkingGroup, 21.5, 0.05, 0.24, M.roadLine, 42.0, 0.04, -26.25);
addBox(parkingGroup, 14.0, 0.04, 0.14, M.whiteLine, 42.0, 0.045, CAR_GATE_Z); // Vạch chia làn Vào / Ra cổng Ô tô
// Lối đường nhựa nội bộ nối gọn tới Cổng (x <= 55.4, KHÔNG thò ra đường chính)
addBox(parkingGroup, 5.4, 0.13, 6.2, M.asphalt, 52.6, -0.01, CAR_GATE_Z);
addBox(parkingGroup, 5.4, 0.13, 3.8, M.asphalt, 52.6, -0.01, MOTO_GATE_Z);
// Gờ giảm tốc cao su vàng trước cổng Ô tô & Xe máy
[-0.45, 0.45].forEach(ox => {
  addBox(parkingGroup, 0.24, 0.06, 5.8, M.roadLine, 50.8 + ox, 0.06, CAR_GATE_Z);
  addBox(parkingGroup, 0.22, 0.05, 3.4, M.roadLine, 50.8 + ox, 0.055, MOTO_GATE_Z);
});
// Mái che thép kiên cố + dầm chữ H + tấm pin năng lượng mặt trời + đèn LED chiếu sáng toàn khu đỗ xe
const garageRoofMat = new THREE.MeshStandardMaterial({ color: 0x0f2942, roughness: 0.28, metalness: 0.45 });
const garageTrimMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.3, metalness: 0.72 });
const garageSolarMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.2, metalness: 0.65 });
const garageInMat = new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.55, roughness: 0.25 });
const garageOutMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.55, roughness: 0.25 });
[31.2, 40.3, 49.4].forEach(px => {
  [-39.4, -29.0, -18.6].forEach(pz => {
    addBox(parkingGroup, 0.32, 3.45, 0.32, M.iron, px, 1.72, pz, true);
    addBox(parkingGroup, 0.48, 0.16, 0.48, M.fenceCap, px, 0.08, pz);
  });
});
// Dầm ngang mái & viền mái màu vàng đồng hiện đại
[-39.4, -29.0, -18.6].forEach(pz => addBox(parkingGroup, 20.2, 0.18, 0.22, M.iron, 40.3, 3.32, pz));
addBox(parkingGroup, 20.2, 0.18, 22.4, garageRoofMat, 40.3, 3.46, -29.0, true);
addBox(parkingGroup, 20.4, 0.1, 22.6, garageTrimMat, 40.3, 3.55, -29.0);
// 2 hàng tấm pin năng lượng mặt trời trên mái nhà xe
[-34.2, -23.8].forEach(sz => {
  for (let sx = 33.0; sx <= 47.0; sx += 3.5) {
    addBox(parkingGroup, 2.9, 0.08, 6.2, garageSolarMat, sx, 3.66, sz, false);
  }
});
addBox(parkingGroup, 18.6, 0.05, 0.26, M.ceilingLed, 40.3, 3.33, -33.5);
addBox(parkingGroup, 18.6, 0.05, 0.26, M.ceilingLed, 40.3, 3.33, -29.0);
addBox(parkingGroup, 18.6, 0.05, 0.26, M.ceilingLed, 40.3, 3.33, -21.5);
const garageRoofSign = makeSign('🅿️ NHÀ ĐỂ XE THÔNG MINH • SOLAR PARKING', '#0b192c', '#f3d27a', 7.4, 0.9);
garageRoofSign.position.set(50.3, 3.92, -29.0);
garageRoofSign.rotation.y = Math.PI / 2;
parkingGroup.add(garageRoofSign);

const _parkingSlotCarMat = getCachedLambertMat(0x334155);
const _parkingSlotMotoMat = getCachedLambertMat(0x1e293b);
GROUND_CAR_SLOTS.forEach(sl => {
  addBox(parkingGroup, 2.8, 0.03, 4.6, _parkingSlotCarMat, sl.x, 0.05, sl.z);
  addBox(parkingGroup, 0.08, 0.04, 4.6, M.whiteLine, sl.x - 1.4, 0.06, sl.z);
  addBox(parkingGroup, 0.08, 0.04, 4.6, M.whiteLine, sl.x + 1.4, 0.06, sl.z);
  // Gờ chặn bánh xe bằng cao su vàng-đen cuối mỗi ô đỗ ô tô
  addBox(parkingGroup, 1.9, 0.1, 0.16, M.roadLine, sl.x, 0.08, sl.z - 1.85);
  const pc = createDetailedCar(sl.color, false, false);
  pc.userData.noMerge = true;
  pc.position.set(sl.x, 0.04, sl.z);
  pc.rotation.y = sl.rot;
  parkingGroup.add(pc);
  groundParkedCars.push({ slot: sl, mesh: pc, inUse: false });
});
GROUND_MOTO_SLOTS.forEach(sl => {
  addBox(parkingGroup, 1.85, 0.03, 1.35, _parkingSlotMotoMat, sl.x, 0.05, sl.z);
  addBox(parkingGroup, 0.06, 0.035, 1.35, M.whiteLine, sl.x - 0.92, 0.055, sl.z);
  const pm = createParkedMotorbike(sl.color);
  pm.userData.noMerge = true;
  pm.position.set(sl.x, 0.04, sl.z);
  pm.rotation.y = sl.rot;
  parkingGroup.add(pm);
  groundParkedMotos.push({ slot: sl, mesh: pm, inUse: false });
});

// HỆ THỐNG CỔNG VÀO (IN) & CỔNG RA (OUT) KIẾN TRÚC HIỆN ĐẠI + TRỤ QUẸT THẺ THÔNG MINH
// 1. Cổng Ô tô (z = -32.0): chia rõ 2 làn CỔNG VÀO (Bắc - xanh lá) & CỔNG RA (Nam - vàng cam)
addBox(parkingGroup, 0.9, 4.15, 0.9, facadeStone, GARAGE_GATE_X, 2.08, CAR_GATE_Z - 3.6, true);
addBox(parkingGroup, 0.9, 4.15, 0.9, facadeStone, GARAGE_GATE_X, 2.08, CAR_GATE_Z + 3.6, true);
addBox(parkingGroup, 0.55, 0.42, 0.55, garageTrimMat, GARAGE_GATE_X, 4.25, CAR_GATE_Z - 3.6);
addBox(parkingGroup, 0.55, 0.42, 0.55, garageTrimMat, GARAGE_GATE_X, 4.25, CAR_GATE_Z + 3.6);
// Đảo phân luồng giữa Cổng Vào & Cổng Ra ô tô + trụ quẹt thẻ RFID
addBox(parkingGroup, 2.6, 0.2, 0.55, facadeStone, 54.0, 0.1, CAR_GATE_Z, true);
addBox(parkingGroup, 0.32, 1.15, 0.28, M.iron, 54.0, 0.65, CAR_GATE_Z, true);
addBox(parkingGroup, 0.18, 0.24, 0.34, garageInMat, 54.0, 1.25, CAR_GATE_Z - 0.14);
addBox(parkingGroup, 0.18, 0.24, 0.34, garageOutMat, 54.0, 1.25, CAR_GATE_Z + 0.14);
// Dầm cổng ngang lớn + 2 biển tách rõ CỔNG VÀO / CỔNG RA
addBox(parkingGroup, 1.1, 0.56, 8.2, garageRoofMat, GARAGE_GATE_X, 4.05, CAR_GATE_Z, true);
addBox(parkingGroup, 1.16, 0.1, 8.28, garageTrimMat, GARAGE_GATE_X, 4.35, CAR_GATE_Z);
const carInSign = makeSign('◄ CỔNG VÀO • IN (Ô TÔ)', '#065f46', '#a7f3d0', 3.4, 0.58, { doubleSided: true });
carInSign.position.set(GARAGE_GATE_X, 4.05, CAR_GATE_Z - 1.9);
carInSign.rotation.y = Math.PI / 2;
parkingGroup.add(carInSign);
const carOutSign = makeSign('CỔNG RA • OUT (Ô TÔ) ►', '#78350f', '#fde68a', 3.4, 0.58, { doubleSided: true });
carOutSign.position.set(GARAGE_GATE_X, 4.05, CAR_GATE_Z + 1.9);
carOutSign.rotation.y = Math.PI / 2;
parkingGroup.add(carOutSign);
// Đèn LED chỉ dẫn làn xanh/cam
addBox(parkingGroup, 0.16, 0.14, 3.1, garageInMat, GARAGE_GATE_X + 0.54, 3.74, CAR_GATE_Z - 1.9);
addBox(parkingGroup, 0.16, 0.14, 3.1, garageOutMat, GARAGE_GATE_X + 0.54, 3.74, CAR_GATE_Z + 1.9);

// 2. Cổng Xe máy (z = -22.5): cổng vòm hiện đại có cả lối VÀO & RA riêng
addBox(parkingGroup, 0.78, 3.85, 0.78, facadeStone, GARAGE_GATE_X, 1.92, MOTO_GATE_Z - 2.15, true);
addBox(parkingGroup, 0.78, 3.85, 0.78, facadeStone, GARAGE_GATE_X, 1.92, MOTO_GATE_Z + 2.15, true);
addBox(parkingGroup, 0.98, 0.5, 5.2, garageRoofMat, GARAGE_GATE_X, 3.85, MOTO_GATE_Z, true);
addBox(parkingGroup, 1.04, 0.09, 5.28, garageTrimMat, GARAGE_GATE_X, 4.12, MOTO_GATE_Z);
const motoInSign = makeSign('◄ VÀO • IN', '#065f46', '#a7f3d0', 2.0, 0.5, { doubleSided: true });
motoInSign.position.set(GARAGE_GATE_X, 3.85, MOTO_GATE_Z - 1.15);
motoInSign.rotation.y = Math.PI / 2;
parkingGroup.add(motoInSign);
const motoOutSign = makeSign('RA • OUT ►', '#78350f', '#fde68a', 2.0, 0.5, { doubleSided: true });
motoOutSign.position.set(GARAGE_GATE_X, 3.85, MOTO_GATE_Z + 1.15);
motoOutSign.rotation.y = Math.PI / 2;
parkingGroup.add(motoOutSign);
// Trụ quẹt thẻ xe máy
addBox(parkingGroup, 0.28, 1.08, 0.28, M.iron, 54.0, 0.56, MOTO_GATE_Z - 1.85, true);
addBox(parkingGroup, 0.14, 0.2, 0.18, garageInMat, 54.15, 1.02, MOTO_GATE_Z - 1.85);
addBox(parkingGroup, 0.28, 1.08, 0.28, M.iron, 54.0, 0.56, MOTO_GATE_Z + 1.85, true);
addBox(parkingGroup, 0.14, 0.2, 0.18, garageOutMat, 54.15, 1.02, MOTO_GATE_Z + 1.85);

// Ban Bảo vệ Nhà xe (x = 52.4, z = -26.25) giữa 2 cổng Ô tô & Xe máy + 2 Barie tự động có hộp trụ & sọc phản quang
addBox(parkingGroup, 2.8, 0.14, 3.0, M.granite, GARAGE_BOOTH_X, 0.04, GARAGE_BOOTH_Z);
addBox(parkingGroup, 2.5, 1.15, 2.6, facadeStone, GARAGE_BOOTH_X, 0.62, GARAGE_BOOTH_Z, true);
addBox(parkingGroup, 2.45, 1.35, 2.55, M.glass, GARAGE_BOOTH_X, 1.85, GARAGE_BOOTH_Z);
addBox(parkingGroup, 3.1, 0.22, 3.2, garageRoofMat, GARAGE_BOOTH_X, 2.68, GARAGE_BOOTH_Z, true);
addBox(parkingGroup, 3.18, 0.08, 3.28, garageTrimMat, GARAGE_BOOTH_X, 2.82, GARAGE_BOOTH_Z);
addBox(parkingGroup, 2.2, 0.06, 2.2, M.ceilingLed, GARAGE_BOOTH_X, 2.55, GARAGE_BOOTH_Z);
addBox(parkingGroup, 1.1, 0.74, 0.55, M.desk, GARAGE_BOOTH_X - 0.2, 0.42, GARAGE_BOOTH_Z);
addBox(parkingGroup, 0.48, 0.32, 0.05, M.pcBody, GARAGE_BOOTH_X + 0.15, 0.98, GARAGE_BOOTH_Z);
const garageBoothSign = makeSign('🛡️ BAN BẢO VỆ NHÀ XE • AN NINH 24/7', '#0f172a', '#fbbf24', 3.0, 0.48, { doubleSided: true });
garageBoothSign.position.set(GARAGE_BOOTH_X, 3.16, GARAGE_BOOTH_Z);
garageBoothSign.rotation.y = Math.PI / 2;
parkingGroup.add(garageBoothSign);
// Cọc tiêu an toàn vàng-đen quanh Ban Bảo vệ Nhà xe
[[53.9, -27.8], [53.9, -24.7], [51.0, -27.8], [51.0, -24.7]].forEach(([bx, bz]) => {
  addCyl(parkingGroup, 0.07, 0.08, 0.75, M.roadLine, bx, 0.42, bz, false);
});

// Barie Cổng Ô tô & Barie Cổng Xe máy (xoay quanh trục X để nâng lên theo trục Z)
addBox(parkingGroup, 0.34, 1.05, 0.34, M.roadLine, 53.4, 0.52, CAR_GATE_Z + 2.7, true);
const carGateBarrierPivot = new THREE.Group();
carGateBarrierPivot.userData.noMerge = true;
carGateBarrierPivot.position.set(53.4, 1.0, CAR_GATE_Z + 2.7);
for (let bi = 0; bi < 6; bi++) {
  const seg = new THREE.Mesh(
    new THREE.BoxGeometry(0.09, 0.09, 0.86),
    new THREE.MeshStandardMaterial({ color: bi % 2 === 0 ? 0xef4444 : 0xf8fafc, roughness: 0.35 })
  );
  seg.position.set(0, 0, -0.45 - bi * 0.86);
  carGateBarrierPivot.add(seg);
}
parkingGroup.add(carGateBarrierPivot);

addBox(parkingGroup, 0.3, 1.02, 0.3, garageInMat, 53.4, 0.51, MOTO_GATE_Z - 1.55, true);
const motoGateBarrierPivot = new THREE.Group();
motoGateBarrierPivot.userData.noMerge = true;
motoGateBarrierPivot.position.set(53.4, 1.0, MOTO_GATE_Z - 1.55);
for (let bi = 0; bi < 4; bi++) {
  const seg = new THREE.Mesh(
    new THREE.BoxGeometry(0.09, 0.09, 0.78),
    new THREE.MeshStandardMaterial({ color: bi % 2 === 0 ? 0x10b981 : 0xf8fafc, roughness: 0.35 })
  );
  seg.position.set(0, 0, 0.4 + bi * 0.78);
  motoGateBarrierPivot.add(seg);
}
parkingGroup.add(motoGateBarrierPivot);

const groundBarrierPivot = carGateBarrierPivot;
let carBarrierTarget = 0;
let motoBarrierTarget = 0;
let groundBarrierTarget = 0;
let groundTollRevenue = 0;
let groundTollCount = 0;

const groundTollCanvas = document.createElement('canvas');
groundTollCanvas.width = 512; groundTollCanvas.height = 128;
const groundTollTex = new THREE.CanvasTexture(groundTollCanvas);
groundTollTex.colorSpace = THREE.SRGBColorSpace;
const groundTollMesh = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 1.15), new THREE.MeshBasicMaterial({ map: groundTollTex }));
groundTollMesh.position.set(51.4, 3.9, -29.0);
groundTollMesh.rotation.y = Math.PI / 2;
groundTollMesh.userData.noMerge = true;
parkingGroup.add(groundTollMesh);

function updateGroundTollDisplay(lastEvent = 'Ban Bảo vệ Nhà xe sẵn sàng') {
  const c = groundTollCanvas.getContext('2d');
  c.fillStyle = '#0f172a'; c.fillRect(0, 0, 512, 128);
  c.strokeStyle = '#38bdf8'; c.lineWidth = 4; c.strokeRect(4, 4, 504, 120);
  c.fillStyle = '#fbbf24'; c.font = 'bold 19px Segoe UI, sans-serif'; c.textAlign = 'center';
  c.fillText('🅿️ NHÀ ĐỂ XE PHÍA SAU • XE MÁY 5K | Ô TÔ 20K', 256, 36);
  c.fillStyle = '#4ade80'; c.font = 'bold 22px Segoe UI, sans-serif';
  c.fillText(`Đã thu: ${groundTollRevenue.toLocaleString('vi-VN')}đ (${groundTollCount} lượt)`, 256, 74);
  c.fillStyle = '#e0f2fe'; c.font = '18px Segoe UI, sans-serif';
  c.fillText(String(lastEvent).slice(0, 44), 256, 108);
  groundTollTex.needsUpdate = true;
}
updateGroundTollDisplay();

// =========================================================================
// 4C3. HỆ THỐNG CAMERA AN NINH CCTV TOÀN CẢNH
// =========================================================================
const CCTV_CAMERAS = [];
const cctvCamMap = {};
const cctvLedMeshes = [];
let activeCCTVCamId = null;

function mountCCTVCamera(parent, id, label, pos, lookAt, floorMode = 'all', wallNormal = [1, 0, 0]) {
  // Đảm bảo tuyệt đối KHÔNG lắp bất kỳ camera CCTV nào bên trong khu WC Nam/Nữ của mọi tầng
  if (isInsideWCBoundingBox(pos, 0.25)) {
    return;
  }

  const root = new THREE.Group();
  root.position.set(pos[0], pos[1], pos[2]);

  // Chuẩn hóa vector pháp tuyến tường để gắn đế thép + tay đòn L-bracket bám sát vào mặt tường
  const nLen = Math.hypot(wallNormal[0] || 0, wallNormal[1] || 0, wallNormal[2] || 0) || 1;
  const nx = (wallNormal[0] || 0) / nLen;
  const ny = (wallNormal[1] || 0) / nLen;
  const nz = (wallNormal[2] || 0) / nLen;
  const armLen = 0.22;

  const mountGrp = new THREE.Group();
  mountGrp.lookAt(pos[0] + nx, pos[1] + ny, pos[2] + nz);
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 0.04), M.iron);
  plate.position.set(0, 0, 0.02);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.055, armLen), M.iron);
  arm.position.set(0, 0, armLen / 2 + 0.02);
  const elbow = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.1, 8), M.iron);
  elbow.position.set(0, -0.04, armLen + 0.02);
  mountGrp.add(plate, arm, elbow);
  root.add(mountGrp);

  const headPos = [pos[0] + nx * (armLen + 0.02), pos[1] + ny * (armLen + 0.02) - 0.09, pos[2] + nz * (armLen + 0.02)];
  const headGrp = new THREE.Group();
  headGrp.position.set(nx * (armLen + 0.02), ny * (armLen + 0.02) - 0.09, nz * (armLen + 0.02));
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.12, 0.26), M.chrome);
  body.position.set(0, 0, 0.06);
  const lens = new THREE.Mesh(
    new THREE.CylinderGeometry(0.042, 0.042, 0.06, 10),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.2, metalness: 0.8 })
  );
  lens.rotation.x = Math.PI / 2;
  lens.position.set(0, 0, 0.20);
  const led = new THREE.Mesh(getCachedSphereGeo(0.022, 6, 6), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
  led.position.set(0.05, 0.04, 0.19);
  led.userData.noMerge = true;
  headGrp.add(body, lens, led);
  headGrp.lookAt(lookAt[0] - pos[0], lookAt[1] - pos[1], lookAt[2] - pos[2]);
  root.add(headGrp);

  parent.add(root);
  cctvLedMeshes.push(led);

  const rec = { id, label, pos: headPos, lookAt, floorMode };
  CCTV_CAMERAS.push(rec);
  cctvCamMap[id] = rec;
}

// Lắp CCTV bám sát tường/cột thật cho Hành lang T1/T2/T3, Cổng chính, Hội trường, Nhà xe & Ga Văn Khê (không bay lơ lửng)
mountCCTVCamera(floor1StructGroup, 'corridor_t1', 'Hành lang Tầng 1', [-17.08, 3.35, HQ_OZ - 0.9], [18, 1.1, HQ_OZ], 'floor1', [1, 0, 0]);
mountCCTVCamera(floor2Group, 'corridor_t2', 'Hành lang Tầng 2', [-17.08, FLOOR2_Y + 2.95, HQ_OZ - 0.9], [18, FLOOR2_Y + 1.0, HQ_OZ], 'floor2', [1, 0, 0]);
mountCCTVCamera(floor3Group, 'corridor_t3', 'Hành lang Tầng 3', [-17.08, FLOOR3_Y + 2.95, HQ_OZ - 0.9], [18, FLOOR3_Y + 1.0, HQ_OZ], 'floor3', [1, 0, 0]);
mountCCTVCamera(floor1Group, 'gate_main', 'Cổng chính, Cửa Tự động & Bảo vệ', [-9.0, 2.95, 20.2], [2, 1.2, 8.0], 'all', [1, 0, 0]);
mountCCTVCamera(floor1Group, 'hall_main', 'Hội trường Lớn Cánh Tây (Toàn cảnh)', [HALL_CENTER.x + HALL_CENTER.w / 2 - 0.14, 3.65, HQ_OZ - 3.6], [-40.0, 1.6, HQ_OZ], 'all', [-1, 0, 0]);
mountCCTVCamera(parkingGroup, 'ground_garage', 'Nhà để xe Phía sau (Toàn cảnh)', [GARAGE_GATE_X - 0.45, 3.65, CAR_GATE_Z - 3.6], [38.0, 1.2, -31.0], 'all', [-1, 0, 0]);
mountCCTVCamera(parkingGroup, 'ground_toll', 'Cổng Ô tô, Xe máy & Ban Bảo vệ Nhà xe', [GARAGE_BOOTH_X + 1.25, 2.52, GARAGE_BOOTH_Z], [55.5, 1.2, -26.25], 'all', [1, 0, 0]);
mountCCTVCamera(metroGroup, 'metro_station', 'Ga Văn Khê • QL6 Quang Trung & Phố Xốm', [-16.0, METRO_Y + 2.72, METRO_Z - 6.18], [0, METRO_Y + 0.5, METRO_Z], 'all', [0, 0, 1]);

const _deskPadMat = getCachedStandardMat(0x1e293b, 0.72, 0.05);
const _keycapMat = getCachedStandardMat(0x334155, 0.45, 0.15);
const _mugMat = getCachedStandardMat(0xf8fafc, 0.22, 0.08);
const _coffeeMat = getCachedStandardMat(0x451a03, 0.15, 0.05);
const _sofaFabricMat = getCachedStandardMat(0x0284c7, 0.72, 0.02);
const _sofaCushionMat = getCachedStandardMat(0x0ea5e9, 0.68, 0.02);
const _terracottaMat = getCachedStandardMat(0xb45309, 0.72, 0.04);
const _bookPaletteMats = [0xdc2626, 0x2563eb, 0x16a34a, 0xd97706, 0x7c3aed].map(c => getCachedLambertMat(c));

function buildDetailedErgonomicChair(parent, wx, baseY, seatZ, faceDir, isExecutive = false) {
  const backDir = faceDir === 0 ? -1 : 1;
  // Chân xoay 5 cánh mạ chrome + 5 bánh xe
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const arm = addRoundedBox(parent, 0.04, 0.032, 0.28, M.chrome, wx + Math.sin(a) * 0.14, baseY + 0.06, seatZ + Math.cos(a) * 0.14, false, 0.012, 0.004);
    arm.rotation.y = a;
    addCyl(parent, 0.026, 0.026, 0.032, M.iron, wx + Math.sin(a) * 0.25, baseY + 0.026, seatZ + Math.cos(a) * 0.25, false, Math.PI / 2);
  }
  // Trục ben hơi & cụm mâm ghế
  addCyl(parent, 0.032, 0.036, 0.36, M.iron, wx, baseY + 0.24, seatZ, false);
  addRoundedBox(parent, 0.48, 0.075, 0.48, M.chair, wx, baseY + 0.45, seatZ, true, 0.05, 0.016);
  // Tay vịn chữ T hai bên
  [-0.25, 0.25].forEach(ax => {
    addBox(parent, 0.035, 0.19, 0.04, M.iron, wx + ax, baseY + 0.54, seatZ);
    addRoundedBox(parent, 0.065, 0.032, 0.24, M.pcBody, wx + ax, baseY + 0.64, seatZ, false, 0.018, 0.006);
  });
  // Lưng tựa công thái học + thanh đỡ thắt lưng + tựa đầu (ghế lãnh đạo)
  const backH = isExecutive ? 0.68 : 0.52;
  const backZ = seatZ + backDir * 0.21;
  addBox(parent, 0.06, 0.18, 0.04, M.chrome, wx, baseY + 0.48, seatZ + backDir * 0.16);
  const backMesh = addRoundedBox(parent, 0.44, backH, 0.07, M.chair, wx, baseY + 0.47 + backH / 2, backZ, true, 0.05, 0.015);
  backMesh.rotation.x = backDir * -0.07;
  if (isExecutive) {
    addRoundedBox(parent, 0.26, 0.13, 0.06, M.chair, wx, baseY + 1.21, backZ + backDir * 0.02, false, 0.04, 0.012);
  }
}

const _cactusMat = getCachedLambertMat(0x15803d);
const _lampShadeMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xfde047, emissiveIntensity: 0.45 });
const _trophyGoldMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.85, roughness: 0.22 });
const _folderColors = [0xfacc15, 0x38bdf8, 0xf472b6, 0x4ade80, 0xfb923c].map(c => getCachedLambertMat(c));

function buildDetailedWorkstation(parent, wx, baseY, wz, faceDir, optsOrIsHead = false) {
  const opts = typeof optsOrIsHead === 'object' && optsOrIsHead !== null ? optsOrIsHead : { isHead: Boolean(optsOrIsHead) };
  const isHead = Boolean(opts.isHead);
  const emp = opts.emp || null;
  const roomId = opts.roomId || emp?.room || 'writing';
  const slotIdx = opts.slotIdx ?? emp?.deskSlot ?? 0;
  const seed = (emp?.id || 1) + slotIdx * 7;

  const fwd = faceDir === 0 ? 1 : -1;
  const deskW = isHead ? 1.88 : 1.54;
  const deskMat = isHead ? M.wood : M.desk;
  // Mặt bàn bo cạnh + khung giằng thép + hộc tủ 3 ngăn có tay nắm kim loại
  addRoundedBox(parent, deskW, 0.065, 0.78, deskMat, wx, baseY + 0.74, wz, true, 0.035, 0.012);
  addBox(parent, deskW - 0.16, 0.04, 0.04, M.iron, wx, baseY + 0.69, wz + fwd * 0.26);
  addBox(parent, 0.055, 0.70, 0.66, M.iron, wx - deskW / 2 + 0.1, baseY + 0.35, wz);
  addRoundedBox(parent, 0.36, 0.70, 0.68, deskMat, wx + deskW / 2 - 0.22, baseY + 0.35, wz, true, 0.02, 0.008);
  [0.56, 0.36, 0.16].forEach(hy => {
    addBox(parent, 0.14, 0.018, 0.025, M.chrome, wx + deskW / 2 - 0.22, baseY + hy, wz - fwd * 0.35);
  });

  // Lót chuột, bàn phím cơ, chuột không dây & cốc cà phê
  const kbZ = wz - fwd * 0.14;
  addRoundedBox(parent, 0.68, 0.008, 0.32, _deskPadMat, wx + 0.02, baseY + 0.777, kbZ, false, 0.02, 0.003);
  addRoundedBox(parent, 0.36, 0.018, 0.13, M.pcBody, wx - 0.06, baseY + 0.788, kbZ, false, 0.01, 0.004);
  addBox(parent, 0.32, 0.01, 0.1, _keycapMat, wx - 0.06, baseY + 0.799, kbZ);
  addRoundedBox(parent, 0.06, 0.024, 0.1, M.pcBody, wx + 0.22, baseY + 0.79, kbZ, false, 0.02, 0.006);
  // Cốc cà phê trên bàn
  addCyl(parent, 0.042, 0.036, 0.09, _mugMat, wx - deskW / 2 + 0.22, baseY + 0.82, wz - fwd * 0.12, false);
  addCyl(parent, 0.034, 0.034, 0.01, _coffeeMat, wx - deskW / 2 + 0.22, baseY + 0.86, wz - fwd * 0.12, false);

  // Tập hồ sơ dự án & bút viết ngay trên mặt bàn (mọi nhân sự đang làm việc đều có)
  const folderX = wx + deskW / 2 - 0.26;
  const folderZ = wz - fwd * 0.14;
  const folderMat = _folderColors[seed % _folderColors.length];
  addRoundedBox(parent, 0.24, 0.022, 0.30, folderMat, folderX, baseY + 0.785, folderZ, false, 0.01, 0.003);
  addBox(parent, 0.20, 0.008, 0.26, _mugMat, folderX + 0.01, baseY + 0.798, folderZ);

  // Màn hình viền mỏng, chân đế chữ Y kim loại & webcam
  const pcZ = wz + fwd * 0.17;
  const monW = isHead ? 0.76 : 0.64;
  const monH = isHead ? 0.44 : 0.38;
  addRoundedBox(parent, 0.22, 0.018, 0.15, M.chrome, wx, baseY + 0.782, pcZ, false, 0.015, 0.004);
  addCyl(parent, 0.024, 0.028, 0.22, M.chrome, wx, baseY + 0.89, pcZ + fwd * 0.02, false);
  addRoundedBox(parent, monW, monH, 0.032, M.pcBody, wx, baseY + 1.08, pcZ, true, 0.016, 0.005);
  addBox(parent, 0.04, 0.016, 0.022, M.iron, wx, baseY + 1.08 + monH / 2 + 0.008, pcZ);
  const scrMat = new THREE.MeshBasicMaterial({ map: M.pcScreenTex, color: isHead ? 0xfef3c7 : 0xffffff });
  const scrMesh = addBox(parent, monW - 0.04, monH - 0.04, 0.038, scrMat, wx, baseY + 1.08, pcZ);
  scrMesh.userData.noMerge = true;

  // Vật dụng trang trí cá nhân hóa theo tính cách & chuyên môn phòng ban
  const decorLeftX = wx - deskW / 2 + 0.19;
  const decorRightX = wx + deskW / 2 - 0.19;
  const decorBackZ = wz + fwd * 0.16;

  // 1. Màn hình phụ (Dual Monitor) cho Kỹ thuật, Server, Media, Lab AI hoặc Trưởng phòng
  if (isHead || roomId === 'tech' || roomId === 'server' || roomId === 'media' || roomId === 'creative_lab' || roomId === 'finance') {
    const secX = wx - 0.56;
    const secM = addRoundedBox(parent, 0.44, 0.30, 0.026, M.pcBody, secX, baseY + 1.04, pcZ - fwd * 0.04, false, 0.012, 0.004);
    secM.rotation.y = fwd * 0.35;
    const secScr = addBox(parent, 0.40, 0.26, 0.032, scrMat, secX, baseY + 1.04, pcZ - fwd * 0.04);
    secScr.rotation.y = fwd * 0.35;
    secScr.userData.noMerge = true;
    addCyl(parent, 0.018, 0.022, 0.18, M.chrome, secX, baseY + 0.86, pcZ - fwd * 0.04, false);
  }

  // 2. Đèn bàn học sáng tạo (Sáng tác, Ý tưởng, Biên tập, CEO, Phó TGĐ, Tư liệu)
  if (isHead || roomId === 'writing' || roomId === 'idea' || roomId === 'editor' || roomId === 'archive_library' || seed % 3 === 0) {
    addCyl(parent, 0.075, 0.085, 0.022, M.iron, decorLeftX, baseY + 0.785, decorBackZ, false);
    addCyl(parent, 0.014, 0.014, 0.32, M.chrome, decorLeftX, baseY + 0.94, decorBackZ, false);
    const lHead = addCyl(parent, 0.06, 0.09, 0.08, _lampShadeMat, decorLeftX + 0.05, baseY + 1.10, decorBackZ - fwd * 0.03, false);
    lHead.rotation.z = -0.45;
  }

  // 3. Chồng sách nhiều màu (Sáng tác, Biên tập, Ý tưởng, Đào tạo, Tư liệu)
  if (roomId === 'writing' || roomId === 'idea' || roomId === 'editor' || roomId === 'training' || roomId === 'archive_library' || seed % 2 === 0) {
    for (let bi = 0; bi < 3; bi++) {
      addBox(parent, 0.20 - bi * 0.015, 0.032, 0.15, _bookPaletteMats[(seed + bi) % _bookPaletteMats.length], decorRightX, baseY + 0.79 + bi * 0.034, decorBackZ);
    }
  }

  // 4. Camera / Micro thu âm (Media, Studio Audio, Marketing, R&D)
  if (roomId === 'media' || roomId === 'studio_audio' || roomId === 'creative_lab' || roomId === 'marketing') {
    addCyl(parent, 0.055, 0.065, 0.02, M.iron, decorRightX, baseY + 0.78, decorBackZ - fwd * 0.02, false);
    addCyl(parent, 0.012, 0.012, 0.22, M.chrome, decorRightX, baseY + 0.89, decorBackZ - fwd * 0.02, false);
    addRoundedBox(parent, 0.055, 0.09, 0.055, M.pcBody, decorRightX, baseY + 1.02, decorBackZ - fwd * 0.02, false, 0.02, 0.005);
  }

  // 5. Cây xương rồng mini để bàn (Nhân sự, Lễ tân, Marketing, Sáng tác)
  if (roomId === 'hr' || roomId === 'reception' || roomId === 'marketing' || seed % 3 === 1) {
    const cx = wx - deskW / 2 + 0.36;
    const cz = wz + fwd * 0.22;
    addCyl(parent, 0.048, 0.036, 0.075, _terracottaMat, cx, baseY + 0.81, cz, false);
    addCyl(parent, 0.028, 0.028, 0.10, _cactusMat, cx, baseY + 0.89, cz, false);
  }

  // 6. Tai nghe treo giá đỡ (nếu emp.headset hoặc Media/Audio/Tech)
  if (emp?.headset || roomId === 'studio_audio' || roomId === 'media') {
    const hx = wx + 0.44;
    addCyl(parent, 0.012, 0.016, 0.22, M.chrome, hx, baseY + 0.88, wz - fwd * 0.08, false);
    addBox(parent, 0.09, 0.03, 0.09, M.pcBody, hx, baseY + 0.99, wz - fwd * 0.08);
  }

  // 7. Cúp vàng thành tích / Bảng tên lãnh đạo (Trưởng phòng, CEO, Phó TGĐ)
  if (isHead) {
    const tx = wx + deskW / 2 - 0.18;
    const tz = wz + fwd * 0.22;
    addBox(parent, 0.09, 0.04, 0.09, M.iron, tx, baseY + 0.79, tz);
    addCyl(parent, 0.045, 0.02, 0.11, _trophyGoldMat, tx, baseY + 0.87, tz, false);
  }

  const seatZ = wz - fwd * 0.57;
  buildDetailedErgonomicChair(parent, wx, baseY, seatZ, faceDir, isHead);
  return scrMat;
}

function buildDetailedServerRack(parent, wx, baseY, wz, faceDir, sIdx) {
  const fwd = faceDir === 0 ? 1 : -1;
  addRoundedBox(parent, 1.18, 2.26, 0.82, M.pcBody, wx, baseY + 1.14, wz, true, 0.03, 0.01);
  addBox(parent, 1.08, 2.12, 0.03, M.iron, wx, baseY + 1.14, wz + fwd * 0.415);
  const sLed = new THREE.MeshBasicMaterial({ color: sIdx % 2 === 0 ? 0x22c55e : 0x38bdf8 });
  for (let row = 0; row < 6; row++) {
    const ry = baseY + 0.45 + row * 0.3;
    addBox(parent, 0.92, 0.14, 0.04, M.iron, wx, ry, wz + fwd * 0.42);
    addBox(parent, 0.64, 0.03, 0.045, sLed, wx - 0.08, ry, wz + fwd * 0.425);
  }
}

function buildDetailedLoungeSet(parent, wx, baseY, wz, faceDir) {
  const fwd = faceDir === 0 ? 1 : -1;
  addRoundedBox(parent, 1.54, 0.34, 0.76, _sofaFabricMat, wx, baseY + 0.22, wz, true, 0.05, 0.015);
  addRoundedBox(parent, 1.24, 0.12, 0.66, _sofaCushionMat, wx, baseY + 0.42, wz + fwd * 0.04, false, 0.04, 0.012);
  addRoundedBox(parent, 1.54, 0.54, 0.18, _sofaFabricMat, wx, baseY + 0.62, wz - fwd * 0.29, true, 0.05, 0.014);
  [-0.68, 0.68].forEach(ax => {
    addRoundedBox(parent, 0.18, 0.42, 0.74, _sofaFabricMat, wx + ax, baseY + 0.46, wz, true, 0.04, 0.012);
  });
  addRoundedBox(parent, 0.86, 0.04, 0.48, M.glass, wx, baseY + 0.42, wz + fwd * 0.72, false, 0.03, 0.01);
  [-0.36, 0.36].forEach(lx => addCyl(parent, 0.025, 0.025, 0.4, M.chrome, wx + lx, baseY + 0.2, wz + fwd * 0.72, false));
}

function buildDetailedBookshelfAndPlant(parent, wx, baseY, wz) {
  // Kệ sách gỗ 4 tầng kèm sách nhiều màu
  addRoundedBox(parent, 1.28, 1.82, 0.48, M.wood, wx - 0.24, baseY + 0.92, wz, true, 0.025, 0.008);
  [0.35, 0.78, 1.21, 1.62].forEach((sy, rowIdx) => {
    addBox(parent, 1.18, 0.04, 0.44, M.desk, wx - 0.24, baseY + sy, wz);
    for (let bi = 0; bi < 6; bi++) {
      const mat = _bookPaletteMats[(bi + rowIdx) % _bookPaletteMats.length];
      addBox(parent, 0.07, 0.24 + ((bi % 3) * 0.03), 0.28, mat, wx - 0.68 + bi * 0.14, baseY + sy + 0.15, wz);
    }
  });
  // Chậu cây nội thất gốm đất nung + thân + tán lá phân lớp
  const px = wx + 0.56;
  addCyl(parent, 0.21, 0.16, 0.38, _terracottaMat, px, baseY + 0.19, wz, true);
  addCyl(parent, 0.19, 0.19, 0.04, M.trunk, px, baseY + 0.37, wz, false);
  addCyl(parent, 0.03, 0.045, 0.42, M.trunk, px, baseY + 0.56, wz, false);
  [[0, 0.88, 0, 0.26, M.leaf1], [-0.14, 0.78, 0.1, 0.2, M.leaf2], [0.14, 0.80, -0.1, 0.19, M.leaf3], [0, 1.04, 0, 0.18, M.leaf3]].forEach(([ox, oy, oz, r, m]) => {
    const lf = new THREE.Mesh(getCachedSphereGeo(r, 9, 7), m);
    lf.position.set(px + ox, baseY + oy, wz + oz);
    lf.scale.set(1.15, 0.82, 1.15);
    parent.add(lf);
  });
}

const roomDeskScreenMats = {};
ROOMS.forEach(r => {
  if (r.id === 'garage_security') return;
  const parent = r.id === 'security' ? floor1Group : (r.floor === 3 ? floor3Group : (r.floor === 2 ? floor2Group : floor1StructGroup));
  const baseY = getFloorY(r.floor);
  const north = isNorthRoom(r);
  const studioLabels = {
    writing: 'SÁNG TÁC · BẢN THẢO', media: 'DỰNG PHIM · MEDIA',
    tech: 'KIỂM ĐỊNH VIDEO', idea: 'Ý TƯỞNG · STORYBOARD',
    editor: 'BIÊN TẬP', studio_audio: 'THU ÂM · LỒNG TIẾNG',
    creative_lab: 'PHÒNG SÁNG TẠO', archive_library: 'THƯ VIỆN KỊCH BẢN'
  };
  if (studioLabels[r.id]) {
    const sign = makeSign(studioLabels[r.id], '#243746', '#f1d9b1', 3.8, 0.46);
    sign.position.set(r.x, baseY + 2.65, r.z + (north ? -1 : 1) * (r.d / 2 - 0.22));
    if (!north) sign.rotation.y = Math.PI;
    parent.add(sign);
  }

  // Lắp Camera CCTV bám sát tường trong của từng phòng (không để camera bay giữa phòng)
  const sideDir = r.x <= 0 ? 1 : -1;
  const camWallX = r.x + sideDir * (r.w / 2 - 0.09);
  const camWallZ = r.z + (north ? r.d / 2 - 0.25 : -r.d / 2 + 0.25);
  mountCCTVCamera(
    parent,
    `room_${r.id}`,
    r.name,
    [camWallX, baseY + 2.95, camWallZ],
    [r.x, baseY + 0.85, r.z],
    r.id === 'security' ? 'all' : (r.floor === 3 ? 'floor3' : (r.floor === 2 ? 'floor2' : 'floor1')),
    [-sideDir, 0, 0]
  );

  // Dựng bàn làm việc chi tiết cá nhân hóa cho từng nhân sự & nội thất chuyên dụng ở các ô còn lại
  if (STANDARD_7_DESK_ROOMS.has(r.id)) {
    const slots = getRoomDeskSlots(r);
    const faceDir = north ? 0 : Math.PI;
    const roomEmps = EMPLOYEES.filter(e => e.room === r.id);
    const empBySlot = new Map(roomEmps.map(e => [e.deskSlot, e]));
    slots.forEach((sl, sIdx) => {
      const wx = r.x + sl.dx;
      const wz = r.z + sl.dz;
      const slotEmp = empBySlot.get(sIdx);
      if (!slotEmp) {
        if (r.id === 'server') {
          buildDetailedServerRack(parent, wx, baseY, wz, faceDir, sIdx);
        } else if (r.id === 'reception') {
          buildDetailedLoungeSet(parent, wx, baseY, wz, faceDir);
        } else {
          buildDetailedBookshelfAndPlant(parent, wx, baseY, wz);
        }
        return;
      }
      roomDeskScreenMats[`${r.id}_${sIdx}`] = buildDetailedWorkstation(parent, wx, baseY, wz, faceDir, {
        isHead: sl.isHead,
        emp: slotEmp,
        roomId: r.id,
        slotIdx: sIdx
      });
    });
  }
  // Sàn phòng nâng cấp có viền nẹp nhôm sạch sẽ
  addBox(parent, r.w - 0.16, 0.14, r.d - 0.16, getCachedLambertMat(r.color), r.x, baseY + 0.02, r.z);

  const frontZ = north ? r.z + r.d / 2 : r.z - r.d / 2;
  const backZ  = north ? r.z - r.d / 2 : r.z + r.d / 2;
  const wallH  = r.floor === 1 ? 4.35 : 3.4;

  if (r.id !== 'security') {
    // 1. TƯỜNG XÂY ĐẶC KÍN KHÍT TỪ SÀN ĐẾN TRẦN (trái, phải, hậu & mặt tiền chừa cửa)
    [-r.w / 2, r.w / 2].forEach(sideOffset => {
      const wx = r.x + sideOffset;
      const inward = sideOffset < 0 ? 0.1 : -0.1;
      addBox(parent, 0.18, wallH, r.d - 0.12, interiorWallMat, wx, baseY + wallH / 2, r.z, true);
      addBox(parent, 0.21, 0.14, r.d - 0.1, facadeDark, wx, baseY + 0.07, r.z);
      addBox(parent, 0.21, 0.14, r.d - 0.1, facadeDark, wx, baseY + wallH - 0.07, r.z);
      for (let wzOff = -r.d * 0.34; wzOff <= r.d * 0.34; wzOff += 1.2) {
        addBox(parent, 0.04, wallH - 0.34, 0.14, interiorAcousticMat, wx + inward, baseY + wallH / 2, r.z + wzOff);
      }
    });

    // Tường hậu khép kín theo chuẩn mặt dựng: Tầng 1 phía Bắc tường đặc toàn phần; các mặt kính dựng tường lửng 1.15m + trụ biên 1.6m + đà trên kín trần
    if (r.floor === 1 && north) {
      addBox(parent, r.w - 0.14, wallH, 0.18, interiorWallMat, r.x, baseY + wallH / 2, backZ, true);
    } else {
      const winH = wallH - 1.6;
      addBox(parent, r.w - 0.14, 1.15, 0.18, interiorWallMat, r.x, baseY + 0.575, backZ, true);
      addBox(parent, r.w - 0.14, 0.45, 0.18, interiorWallMat, r.x, baseY + wallH - 0.225, backZ, true);
      [-1, 1].forEach(s => {
        addBox(parent, 1.6, winH, 0.18, interiorWallMat, r.x + s * (r.w / 2 - 0.85), baseY + 1.15 + winH / 2, backZ, true);
      });
    }
    addBox(parent, r.w - 0.12, 0.14, 0.21, facadeDark, r.x, baseY + 0.07, backZ);
    addBox(parent, r.w - 0.12, 0.14, 0.21, facadeDark, r.x, baseY + wallH - 0.07, backZ);

    // 2. Vách tường mặt tiền hướng ra hành lang trung tâm (tất cả các phòng đều đóng kín chừa khung cửa)
    const hallSide = north ? 0.1 : -0.1;
    if (r.id === 'reception') {
      const recSideSegW = (r.w - 3.0) / 2;
      [-1, 1].forEach(sideSign => {
        const sx = r.x + sideSign * (1.5 + recSideSegW / 2);
        addBox(parent, recSideSegW, wallH, 0.18, interiorWallMat, sx, baseY + wallH / 2, frontZ, true);
        addBox(parent, recSideSegW, 0.14, 0.21, facadeDark, sx, baseY + 0.07, frontZ);
        addBox(parent, recSideSegW, 0.14, 0.21, facadeDark, sx, baseY + wallH - 0.07, frontZ);
      });
      // Khung cửa đôi rộng 2.8m + vách trên đà cửa kín khít lên trần
      addBox(parent, 0.14, 2.75, 0.22, interiorAcousticMat, r.x - 1.47, baseY + 1.375, frontZ);
      addBox(parent, 0.14, 2.75, 0.22, interiorAcousticMat, r.x + 1.47, baseY + 1.375, frontZ);
      addBox(parent, 3.08, 0.14, 0.22, facadeDark, r.x, baseY + 2.72, frontZ);
      addBox(parent, 3.04, wallH - 2.78, 0.18, interiorWallMat, r.x, baseY + 2.78 + (wallH - 2.78) / 2, frontZ, true);
    } else {
      const sideSegW = (r.w - 2.0) / 2;
      const leftCX = r.x - (1.0 + sideSegW / 2);
      const rightCX = r.x + (1.0 + sideSegW / 2);
      [leftCX, rightCX].forEach(sx => {
        addBox(parent, sideSegW, wallH, 0.18, interiorWallMat, sx, baseY + wallH / 2, frontZ, true);
        addBox(parent, sideSegW, 0.14, 0.21, facadeDark, sx, baseY + 0.07, frontZ);
        addBox(parent, sideSegW, 0.14, 0.21, facadeDark, sx, baseY + wallH - 0.07, frontZ);
        addBox(parent, sideSegW - 0.35, 0.42, 0.04, interiorAcousticMat, sx, baseY + 2.52, frontZ + hallSide);
      });
      // Khung cửa gỗ chắc chắn rộng 1.8m + ô kính lấy sáng + phần tường kín từ đà cửa lên trần
      addBox(parent, 0.13, 2.52, 0.22, interiorAcousticMat, r.x - 0.95, baseY + 1.26, frontZ);
      addBox(parent, 0.13, 2.52, 0.22, interiorAcousticMat, r.x + 0.95, baseY + 1.26, frontZ);
      addBox(parent, 2.04, 0.14, 0.22, facadeDark, r.x, baseY + 2.48, frontZ);
      addBox(parent, 1.78, 0.38, 0.06, M.glass, r.x, baseY + 2.74, frontZ);
      if (wallH > 2.95) {
        addBox(parent, 2.04, wallH - 2.93, 0.18, interiorWallMat, r.x, baseY + 2.93 + (wallH - 2.93) / 2, frontZ, true);
      }
      // Cánh cửa gỗ mở áp sát vách trong + tay nắm đồng
      addBox(parent, 0.06, 2.38, 0.88, interiorAcousticMat, r.x - 0.88, baseY + 1.2, frontZ + (north ? -0.45 : 0.45), true);
      addBox(parent, 0.08, 0.18, 0.05, brassHardwareMat, r.x - 0.82, baseY + 1.15, frontZ + (north ? -0.78 : 0.78));
    }

    // Dải đèn LED nhận diện màu phòng trên đà cửa
    addBox(parent, r.w - 0.2, 0.08, 0.08, new THREE.MeshStandardMaterial({ color: r.accent, emissive: r.accent, emissiveIntensity: 0.45 }), r.x, baseY + 3.03, frontZ);

    // Dàn đèn trần âm thạch cao (2 máng LED song song)
    [-1.4, 1.4].forEach(lz => {
      addBox(parent, r.w * 0.58, 0.05, 0.26, M.ceilingLed, r.x, baseY + wallH - 0.12, r.z + lz * 0.7);
    });

    // Máy lạnh treo tường chuẩn phòng làm việc (gắn trên tường hậu)
    const acDir = north ? 1 : -1;
    addBox(parent, 1.25, 0.34, 0.28, M.desk, r.x - 2.6, baseY + 2.65, backZ + acDir * 0.22, true);
    addBox(parent, 1.1, 0.06, 0.04, M.iron, r.x - 2.6, baseY + 2.52, backZ + acDir * 0.36);

    // Chậu cây lọc không khí góc phòng
    const px = r.x - r.w / 2 + 0.65;
    const pz = r.z + (north ? -r.d / 2 + 0.65 : r.d / 2 - 0.65);
    addBox(parent, 0.44, 0.44, 0.44, M.desk, px, baseY + 0.22, pz);
    const lf = new THREE.Mesh(new THREE.DodecahedronGeometry(0.38, 1), M.leaf2);
    lf.position.set(px, baseY + 0.72, pz); parent.add(lf);
  }

  const sign = makeSign(r.name, '#0f172a', r.floor === 2 ? '#fde68a' : '#e0f2fe', 5.2, 0.64);
  sign.position.set(r.x, baseY + Math.min(wallH - 0.22, 3.38), frontZ + (north ? 0.12 : -0.12));
  parent.add(sign);

  // Thiết bị chuyên dụng từng phòng ban
  if (r.id === 'reception') {
    const sofaZ = north ? r.z - 2.1 : r.z + 2.2;
    addBox(parent, 2.4, 0.42, 0.82, facadeDark, r.x - 3.3, baseY + 0.25, sofaZ, true);
    addBox(parent, 2.4, 0.52, 0.18, facadeDark, r.x - 3.3, baseY + 0.62, sofaZ + (north ? -0.32 : 0.32), true);
    addBox(parent, 1.2, 0.34, 0.62, M.wood, r.x - 3.3, baseY + 0.2, sofaZ + (north ? 1.0 : -1.0), true);
    addBox(parent, 2.4, 0.42, 0.82, facadeDark, r.x + 3.3, baseY + 0.25, sofaZ, true);
    // Cây nước nóng lạnh & Màn hình LED Lễ tân chào đón tại trung tâm
    addBox(parent, 0.42, 1.05, 0.42, M.desk, r.x + 4.3, baseY + 0.55, r.z + 1.8, true);
    addCyl(parent, 0.16, 0.16, 0.42, M.glass, r.x + 4.3, baseY + 1.3, r.z + 1.8);
    const recWallSign = makeSign('CHÀO MỪNG ĐẾN TRUYỆN NGẮN AI STUDIO', '#0369a1', '#fef08a', 4.6, 0.92);
    recWallSign.position.set(r.x, baseY + 2.15, backZ + 0.26);
    parent.add(recWallSign);
  } else if (r.id === 'writing' || r.id === 'idea') {
    const boardZ = north ? r.z - r.d / 2 + 0.28 : r.z + r.d / 2 - 0.28;
    addBox(parent, 4.2, 1.55, 0.08, M.desk, r.x, baseY + 1.82, boardZ, true);
    addBox(parent, 4.3, 1.65, 0.05, M.iron, r.x, baseY + 1.82, boardZ);
    [-1.4, -0.5, 0.5, 1.4].forEach((nx, ni) => {
      const noteCol = [0xfef08a, 0x93c5fd, 0xf9a8d4, 0x86efac][ni];
      addBox(parent, 0.42, 0.36, 0.02, new THREE.MeshBasicMaterial({ color: noteCol }), r.x + nx, baseY + 1.88 + (ni % 2) * 0.22, boardZ + (north ? 0.06 : -0.06));
    });
    // Tủ sách tham khảo & máy in laser góc phòng
    addBox(parent, 1.3, 1.8, 0.48, M.wood, r.x + 4.0, baseY + 0.92, boardZ, true);
  } else if (r.id === 'editor' || r.id === 'hr' || r.id === 'finance') {
    const cabZ = north ? r.z - r.d / 2 + 0.48 : r.z + r.d / 2 - 0.48;
    addBox(parent, 2.0, 2.0, 0.55, facadeStone, r.x + 3.4, baseY + 1.02, cabZ, true);
    addBox(parent, 0.9, 0.82, 0.55, M.pcBody, r.x - 3.6, baseY + 0.45, cabZ, true);
    addBox(parent, 0.72, 0.08, 0.42, M.desk, r.x - 3.6, baseY + 0.9, cabZ);
  } else if (r.id === 'tech') {
    addBox(parent, 4.2, 1.65, 0.08, M.pcBody, r.x, baseY + 1.9, r.z - r.d / 2 + 0.26, true);
    addBox(parent, 4.0, 1.46, 0.09, new THREE.MeshBasicMaterial({ map: M.pcScreenTex }), r.x, baseY + 1.9, r.z - r.d / 2 + 0.27);
    addBox(parent, 1.2, 1.75, 0.52, facadeDark, r.x + 3.9, baseY + 0.9, r.z - 2.8, true);
  } else if (r.id === 'server') {
    const rackZ = north ? r.z - 2.5 : r.z + 2.5;
    const ledFaceZ = north ? rackZ + 0.45 : rackZ - 0.45;
    [-3.0, -1.0, 1.0, 3.0].forEach((rx, idx) => {
      addBox(parent, 1.05, 2.35, 0.85, M.pcBody, r.x + rx, baseY + 1.2, rackZ, true);
      for (let k = 0; k < 4; k++) {
        const ledMat = new THREE.MeshBasicMaterial({ color: k % 2 === 0 ? 0x22c55e : 0x38bdf8 });
        const led = addBox(parent, 0.55, 0.04, 0.03, ledMat, r.x + rx, baseY + 0.65 + k * 0.42, ledFaceZ);
        led.userData.noMerge = true;
        serverLeds.push({ mesh: led, mat: ledMat, phase: idx * 1.1 + k * 0.7 });
      }
    });
    // Hệ thống UPS dự phòng
    addBox(parent, 1.2, 0.95, 0.65, facadeDark, r.x + 3.9, baseY + 0.5, r.z, true);
  } else if (r.id === 'ceo' || r.id === 'deputy') {
    const rugMat = new THREE.MeshStandardMaterial({ color: r.id === 'ceo' ? 0x92400e : 0x312e81, roughness: 0.9 });
    addBox(parent, 5.2, 0.03, 3.4, rugMat, r.x, baseY + 0.1, r.z + 0.3);
    addBox(parent, 3.2, 2.25, 0.48, M.wood, r.x + 3.2, baseY + 1.15, r.z - 2.9, true);
    // Bàn tiếp khách & 2 ghế sofa đối diện
    addBox(parent, 1.6, 0.42, 0.85, M.wood, r.x, baseY + 0.25, r.z + 2.0, true);
    addBox(parent, 0.85, 0.52, 0.55, M.chair, r.x - 1.25, baseY + 0.32, r.z + 2.0, true);
    addBox(parent, 0.85, 0.52, 0.55, M.chair, r.x + 1.25, baseY + 0.32, r.z + 2.0, true);
  } else if (r.id === 'pantry') {
    addBox(parent, 3.8, 0.92, 0.85, M.wood, r.x + 2.2, baseY + 0.5, r.z - 2.4, true);
    addBox(parent, 0.48, 0.48, 0.42, M.chrome, r.x + 1.7, baseY + 1.2, r.z - 2.4, true);
    // Tủ lạnh 2 cánh & lò vi sóng
    addBox(parent, 0.85, 1.95, 0.78, M.chrome, r.x - 3.9, baseY + 1.0, r.z - 2.4, true);
    const tbl = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.06, 18), M.desk);
    tbl.position.set(r.x - 1.4, baseY + 0.76, r.z + 0.4); tbl.castShadow = true; parent.add(tbl);
    addBox(parent, 0.12, 0.72, 0.12, M.iron, r.x - 1.4, baseY + 0.38, r.z + 0.4);
  } else if (r.id === 'media') {
    // Đèn Ring Light Studio + Bàn thu âm + Phông xanh nhỏ
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.32, 0.035, 8, 24),
      new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x38bdf8, emissiveIntensity: 0.9 })
    );
    ring.position.set(r.x + 3.5, baseY + 1.55, r.z - 1.8);
    parent.add(ring);
    addBox(parent, 0.05, 1.45, 0.05, M.iron, r.x + 3.5, baseY + 0.74, r.z - 1.8);
    addBox(parent, 2.4, 2.1, 0.08, new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.85 }), r.x + 3.5, baseY + 1.1, r.z + 2.6, true);
  } else if (r.id === 'studio_audio') {
    // Tường mút tiêu âm + Bàn mixer & micro thu âm AI lồng tiếng
    [-3.4, -1.6, 0.2, 2.0, 3.8].forEach(ax => {
      addBox(parent, 1.2, 1.65, 0.08, interiorAcousticMat, r.x + ax, baseY + 1.55, backZ - 0.14);
    });
    addBox(parent, 3.6, 0.78, 1.1, M.wood, r.x, baseY + 0.42, r.z + 0.4, true);
    addBox(parent, 2.2, 0.12, 0.65, facadeDark, r.x, baseY + 0.86, r.z + 0.4, true);
    [-1.1, 1.1].forEach(sx => addBox(parent, 0.36, 0.56, 0.34, M.pcBody, r.x + sx, baseY + 1.14, r.z + 0.25, true));
    addBox(parent, 0.05, 1.35, 0.05, M.chrome, r.x - 2.6, baseY + 0.7, r.z - 1.5);
  } else if (r.id === 'archive_library') {
    // Hai dãy giá sách kịch bản gỗ sồi + bàn đọc tư liệu trung tâm
    [-3.8, 3.8].forEach(bx => {
      addBox(parent, 1.2, 2.25, 4.4, M.wood, r.x + bx, baseY + 1.14, r.z, true);
      for (let sh = 0.5; sh <= 1.9; sh += 0.48) {
        addBox(parent, 1.24, 0.05, 4.2, facadeStone, r.x + bx, baseY + sh, r.z);
      }
    });
    addBox(parent, 2.8, 0.76, 1.4, M.desk, r.x, baseY + 0.4, r.z, true);
    [-0.8, 0.8].forEach(cx => {
      addBox(parent, 0.46, 0.45, 0.46, M.chair, r.x + cx, baseY + 0.25, r.z - 1.15, true);
      addBox(parent, 0.46, 0.45, 0.46, M.chair, r.x + cx, baseY + 0.25, r.z + 1.15, true);
    });
  } else if (r.id === 'security') {
    // Nhà Bảo vệ khép kín: tường đặc cao 1.25m + kính khung + tường Đông khép kín chừa cửa 1.2m hướng ra cổng
    addBox(parent, r.w, 1.25, 0.24, facadeStone, r.x, baseY + 0.625, r.z + r.d / 2, true);
    addBox(parent, r.w, 1.25, 0.24, facadeStone, r.x, baseY + 0.625, r.z - r.d / 2, true);
    addBox(parent, 0.24, 2.85, r.d, facadeStone, r.x - r.w / 2, baseY + 1.425, r.z, true);
    addBox(parent, r.w, 1.55, 0.06, M.glass, r.x, baseY + 2.02, r.z + r.d / 2);
    addBox(parent, r.w, 1.55, 0.06, M.glass, r.x, baseY + 2.02, r.z - r.d / 2);
    // Tường Đông (x = r.x + r.w / 2) khép kín chừa cửa rộng 1.2m (d = 3.8 => 2 cánh tường 1.3m hai bên + đà cửa trên)
    const eastX = r.x + r.w / 2;
    [-1.25, 1.25].forEach(dz => {
      addBox(parent, 0.22, 1.25, 1.3, facadeStone, eastX, baseY + 0.625, r.z + dz, true);
      addBox(parent, 0.06, 1.55, 1.3, M.glass, eastX, baseY + 2.02, r.z + dz);
    });
    addBox(parent, 0.22, 0.65, 1.3, facadeDark, eastX, baseY + 2.52, r.z, true);
    addBox(parent, r.w + 1.4, 0.22, r.d + 1.4, facadeDark, r.x, baseY + 2.95, r.z, true);
    addBox(parent, r.w + 1.0, 0.1, r.d + 1.0, facadeStone, r.x, baseY + 3.08, r.z);
    addBox(parent, r.w + 0.7, 0.06, r.d + 0.7, M.ceilingLed, r.x, baseY + 2.81, r.z);
    addBox(parent, 0.75, 0.45, 0.26, facadeDark, r.x - r.w / 2 - 0.18, baseY + 1.9, r.z);
    addBox(parent, 0.18, 0.14, 0.28, M.chrome, r.x + r.w / 2 - 0.1, baseY + 2.6, r.z + r.d / 2 - 0.1);
    const ledMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    cctvLed = addBox(parent, 0.06, 0.06, 0.06, ledMat, r.x + r.w / 2 - 0.05, baseY + 2.62, r.z + r.d / 2 + 0.06);
    cctvLed.userData.noMerge = true;
  }
});

// Khởi tạo hệ thống Tường & Vật cản Không thể đi xuyên (Walls & Obstacles) + Bộ tránh vật cản
const WALL_COLLIDERS = [];
function registerWallAABB(floor, minX, maxX, minZ, maxZ) {
  WALL_COLLIDERS.push({ floor, minX, maxX, minZ, maxZ });
}

// 1. Tường bao khuôn viên công ty mở rộng (x: -54..55, z: -42..24; chừa Cổng chính [-7.2..7.2], Cổng Ô tô [-35.5..-28.5] & Cổng Xe máy [-24.5..-20.5] phía Đông)
registerWallAABB(1, -54.25, 55.25, -42.25, -41.75);
registerWallAABB(1, -54.25, -53.75, -42.2, 24.2);
registerWallAABB(1, 54.75, 55.25, -42.2, -35.5);
registerWallAABB(1, 54.75, 55.25, -28.5, -24.5);
registerWallAABB(1, 54.75, 55.25, -20.5, 24.2);
registerWallAABB(1, -54.2, -7.2, 23.75, 24.25);
registerWallAABB(1, 7.2, 55.2, 23.75, 24.25);

// 2. Tường bao Tòa nhà Trụ sở Chính 3 tầng mở rộng Cánh Đông (x: -17.42 .. +27.55)
[1, 2, 3].forEach(fl => {
  // Tường sau (z = -10.45 + HQ_OZ): kín hoàn toàn cả 3 tầng
  registerWallAABB(fl, -17.42, HQ_EAST_WALL_X + 0.15, -10.65 + HQ_OZ, -10.25 + HQ_OZ);
  if (fl === 1) {
    // Tầng 1 mặt trước: chừa cửa trượt tự động ở chính giữa (|x| < 1.65)
    registerWallAABB(fl, -17.42, -1.65, 10.25 + HQ_OZ, 10.65 + HQ_OZ);
    registerWallAABB(fl, 1.65, HQ_EAST_WALL_X + 0.15, 10.25 + HQ_OZ, 10.65 + HQ_OZ);
    // Tầng 1 mặt Tây: chừa cửa hành lang nối sang Hội trường (z = HQ_OZ ± 1.4)
    registerWallAABB(fl, -17.42, -17.08, -10.45 + HQ_OZ, HQ_OZ - 1.4);
    registerWallAABB(fl, -17.42, -17.08, HQ_OZ + 1.4, 10.45 + HQ_OZ);
    // Tầng 1 mặt Đông mới (x = HQ_EAST_WALL_X): chừa cửa ra Nhà xe phía sau (z = HQ_OZ ± 1.4)
    registerWallAABB(fl, HQ_EAST_WALL_X - 0.15, HQ_EAST_WALL_X + 0.15, -10.45 + HQ_OZ, HQ_OZ - 1.4);
    registerWallAABB(fl, HQ_EAST_WALL_X - 0.15, HQ_EAST_WALL_X + 0.15, HQ_OZ + 1.4, 10.45 + HQ_OZ);
  } else {
    registerWallAABB(fl, -17.42, HQ_EAST_WALL_X + 0.15, 10.25 + HQ_OZ, 10.65 + HQ_OZ);
    registerWallAABB(fl, -17.42, -17.08, -10.45 + HQ_OZ, 10.45 + HQ_OZ);
    registerWallAABB(fl, HQ_EAST_WALL_X - 0.15, HQ_EAST_WALL_X + 0.15, -10.45 + HQ_OZ, 10.45 + HQ_OZ);
  }
  // Vách ngăn Nhà WC Nam & Nhà WC Nữ trong Cánh Đông (chừa cửa 1.4m tại x=20.0 & x=25.0)
  const wcFrontZ = HQ_OZ + 2.3;
  registerWallAABB(fl, 17.45, 17.65, wcFrontZ, HQ_OZ + 10.2);
  registerWallAABB(fl, 22.4, 22.6, wcFrontZ, HQ_OZ + 10.2);
  registerWallAABB(fl, 17.5, 19.3, wcFrontZ - 0.12, wcFrontZ + 0.12);
  registerWallAABB(fl, 20.7, 24.3, wcFrontZ - 0.12, wcFrontZ + 0.12);
  registerWallAABB(fl, 25.7, 27.5, wcFrontZ - 0.12, wcFrontZ + 0.12);
  registerWallAABB(fl, 17.45, 27.55, HQ_OZ + 10.08, HQ_OZ + 10.38);
  registerWallAABB(fl, 27.25, 27.55, wcFrontZ, HQ_OZ + 10.35);
});

// 3. Tường bao Hội trường Lớn Cánh Tây (Tầng 1, chừa cửa đôi phía Đông z = HQ_OZ ± 1.55)
registerWallAABB(1, -42.25, -41.75, HQ_OZ - 5.6, HQ_OZ + 5.6);
registerWallAABB(1, -42.1, -26.9, HQ_OZ - 5.65, HQ_OZ - 5.35);
registerWallAABB(1, -42.1, -26.9, HQ_OZ + 5.35, HQ_OZ + 5.65);
registerWallAABB(1, -27.2, -26.8, HQ_OZ - 5.6, HQ_OZ - 1.55);
registerWallAABB(1, -27.2, -26.8, HQ_OZ + 1.55, HQ_OZ + 5.6);

// 4. Vách tường ngăn phòng & khung cửa của từng phòng ban (1.84m lối cửa mở; Lễ tân 2.8m; Bảo vệ cửa Đông 1.2m)
ROOMS.forEach(r => {
  if (r.id === 'garage_security') {
    registerWallAABB(1, r.x - 1.4, r.x + 1.4, r.z - 1.4, r.z + 1.4);
    return;
  }
  if (r.id === 'security') {
    registerWallAABB(1, r.x - r.w / 2 - 0.14, r.x - r.w / 2 + 0.14, r.z - r.d / 2, r.z + r.d / 2);
    registerWallAABB(1, r.x - r.w / 2, r.x + r.w / 2, r.z - r.d / 2 - 0.14, r.z - r.d / 2 + 0.14);
    registerWallAABB(1, r.x - r.w / 2, r.x + r.w / 2, r.z + r.d / 2 - 0.14, r.z + r.d / 2 + 0.14);
    registerWallAABB(1, r.x + r.w / 2 - 0.14, r.x + r.w / 2 + 0.14, r.z - r.d / 2, r.z - 0.62);
    registerWallAABB(1, r.x + r.w / 2 - 0.14, r.x + r.w / 2 + 0.14, r.z + 0.62, r.z + r.d / 2);
    return;
  }
  const north = isNorthRoom(r);
  const frontZ = north ? r.z + r.d / 2 : r.z - r.d / 2;
  const backZ  = north ? r.z - r.d / 2 : r.z + r.d / 2;
  registerWallAABB(r.floor, r.x - r.w / 2 - 0.12, r.x - r.w / 2 + 0.12, r.z - r.d / 2, r.z + r.d / 2);
  registerWallAABB(r.floor, r.x + r.w / 2 - 0.12, r.x + r.w / 2 + 0.12, r.z - r.d / 2, r.z + r.d / 2);
  registerWallAABB(r.floor, r.x - r.w / 2, r.x + r.w / 2, backZ - 0.12, backZ + 0.12);
  if (r.id === 'reception') {
    registerWallAABB(r.floor, r.x - r.w / 2, r.x - 1.4, frontZ - 0.12, frontZ + 0.12);
    registerWallAABB(r.floor, r.x + 1.4, r.x + r.w / 2, frontZ - 0.12, frontZ + 0.12);
  } else {
    registerWallAABB(r.floor, r.x - r.w / 2, r.x - 0.92, frontZ - 0.12, frontZ + 0.12);
    registerWallAABB(r.floor, r.x + 0.92, r.x + r.w / 2, frontZ - 0.12, frontZ + 0.12);
  }
});

function getFloorLevelAtY(y) {
  if (y > FLOOR3_Y - 1.2) return 3;
  if (y > FLOOR2_Y - 1.2) return 2;
  return 1;
}

function isCircleBlockedByWalls(x, z, floorLevel, radius = 0.28) {
  for (let i = 0; i < WALL_COLLIDERS.length; i++) {
    const b = WALL_COLLIDERS[i];
    if (b.floor !== floorLevel) continue;
    const cx = Math.max(b.minX, Math.min(x, b.maxX));
    const cz = Math.max(b.minZ, Math.min(z, b.maxZ));
    const dx = x - cx, dz = z - cz;
    if (dx * dx + dz * dz < radius * radius) return true;
  }
  if (floorLevel === 1) {
    for (let i = 0; i < CAMPUS_PROP_OBSTACLES.length; i++) {
      const b = CAMPUS_PROP_OBSTACLES[i];
      const cx = Math.max(b.minX, Math.min(x, b.maxX));
      const cz = Math.max(b.minZ, Math.min(z, b.maxZ));
      const dx = x - cx, dz = z - cz;
      if (dx * dx + dz * dz < radius * radius) return true;
    }
  }
  return false;
}

function enforceWallCollision(pos, floorLevel, radius = 0.28) {
  // Không đẩy khi nhân vật đang leo cầu thang bộ hoặc trong cabin thang máy theo phương đứng
  if (Math.abs(pos.y - getFloorY(floorLevel)) > 0.55) return;
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < WALL_COLLIDERS.length; i++) {
      const b = WALL_COLLIDERS[i];
      if (b.floor !== floorLevel) continue;
      const cx = Math.max(b.minX, Math.min(pos.x, b.maxX));
      const cz = Math.max(b.minZ, Math.min(pos.z, b.maxZ));
      let dx = pos.x - cx, dz = pos.z - cz;
      const d2 = dx * dx + dz * dz;
      if (d2 < radius * radius) {
        if (d2 > 1e-6) {
          const d = Math.sqrt(d2);
          pos.x = cx + (dx / d) * radius;
          pos.z = cz + (dz / d) * radius;
        } else {
          // Nếu sát tâm tường mảnh, đẩy ra cạnh gần nhất
          const dL = Math.abs(pos.x - b.minX), dR = Math.abs(b.maxX - pos.x);
          const dT = Math.abs(pos.z - b.minZ), dB = Math.abs(b.maxZ - pos.z);
          const m = Math.min(dL, dR, dT, dB);
          if (m === dL) pos.x = b.minX - radius;
          else if (m === dR) pos.x = b.maxX + radius;
          else if (m === dT) pos.z = b.minZ - radius;
          else pos.z = b.maxZ + radius;
        }
      }
    }
    if (floorLevel === 1) {
      for (let i = 0; i < CAMPUS_PROP_OBSTACLES.length; i++) {
        const b = CAMPUS_PROP_OBSTACLES[i];
        const cx = Math.max(b.minX, Math.min(pos.x, b.maxX));
        const cz = Math.max(b.minZ, Math.min(pos.z, b.maxZ));
        const dx = pos.x - cx, dz = pos.z - cz;
        const d2 = dx * dx + dz * dz;
        if (d2 < radius * radius && d2 > 1e-6) {
          const d = Math.sqrt(d2);
          pos.x = cx + (dx / d) * radius;
          pos.z = cz + (dz / d) * radius;
        }
      }
    }
  }
}

const _avoidOut = { x: 0, z: 0 };
const _avoidOffsets = [0.55, -0.55, 0.95, -0.95, 1.35, -1.35, 1.65, -1.65];
function computeObstacleAwareDir(pos, dirX, dirZ) {
  const floorLevel = getFloorLevelAtY(pos.y);
  if (Math.abs(pos.y - getFloorY(floorLevel)) > 0.55) {
    _avoidOut.x = dirX; _avoidOut.z = dirZ;
    return _avoidOut;
  }
  const hitNear = isCircleBlockedByWalls(pos.x + dirX * 0.65, pos.z + dirZ * 0.65, floorLevel, 0.30);
  const hitFar = isCircleBlockedByWalls(pos.x + dirX * 1.25, pos.z + dirZ * 1.25, floorLevel, 0.30);
  if (!hitNear && !hitFar) {
    _avoidOut.x = dirX; _avoidOut.z = dirZ;
    return _avoidOut;
  }

  const baseAngle = Math.atan2(dirX, dirZ);
  for (let i = 0; i < _avoidOffsets.length; i++) {
    const a = baseAngle + _avoidOffsets[i];
    const tx = Math.sin(a), tz = Math.cos(a);
    if (
      !isCircleBlockedByWalls(pos.x + tx * 0.65, pos.z + tz * 0.65, floorLevel, 0.28) &&
      !isCircleBlockedByWalls(pos.x + tx * 1.25, pos.z + tz * 1.25, floorLevel, 0.28)
    ) {
      _avoidOut.x = dirX * 0.25 + tx * 0.75;
      _avoidOut.z = dirZ * 0.25 + tz * 0.75;
      return _avoidOut;
    }
  }
  _avoidOut.x = dirX; _avoidOut.z = dirZ;
  return _avoidOut;
}

// 4D. HIỆU ỨNG CHUYỂN TẦNG TAN THÀNH CÁT BỤI & RESET CÔNG TRÌNH
// =========================================================================

function initDissolvableLayer(key, group) {
  group.updateMatrixWorld(true);
  const matMap = new Map();
  const mats = [];
  const items = [];
  const boxes = [];

  group.traverse(obj => {
    if (!obj.isMesh) return;
    const orig = obj.material;
    if (orig && !Array.isArray(orig)) {
      let cloned = matMap.get(orig.uuid);
      if (!cloned) {
        cloned = orig.clone();
        matMap.set(orig.uuid, cloned);
        mats.push({
          mat: cloned,
          origOpacity: orig.opacity !== undefined ? orig.opacity : 1,
          origTransparent: Boolean(orig.transparent)
        });
      }
      obj.material = cloned;
    }
    items.push({ mesh: obj, baseY: obj.position.y, baseScaleY: obj.scale.y });
    const box = new THREE.Box3().setFromObject(obj);
    if (!box.isEmpty()) boxes.push(box);
  });

  const DUST_COUNT = 1200;
  const basePos = new Float32Array(DUST_COUNT * 3);
  const positions = new Float32Array(DUST_COUNT * 3);
  const colors = new Float32Array(DUST_COUNT * 3);
  const driftVel = new Float32Array(DUST_COUNT * 3);
  const seeds = new Float32Array(DUST_COUNT);
  const palette = [
    new THREE.Color(0xf1f5f9),
    new THREE.Color(0xfde68a),
    new THREE.Color(0xd6c7a9),
    new THREE.Color(0xcbd5e1)
  ];

  for (let i = 0; i < DUST_COUNT; i++) {
    const b = boxes.length > 0 ? boxes[i % boxes.length] : null;
    const px = b ? THREE.MathUtils.lerp(b.min.x, b.max.x, Math.random()) : (Math.random() - 0.5) * 32;
    const py = b ? THREE.MathUtils.lerp(b.min.y, b.max.y, Math.random()) : 2 + Math.random() * 4;
    const pz = b ? THREE.MathUtils.lerp(b.min.z, b.max.z, Math.random()) : (Math.random() - 0.5) * 20;
    basePos[i * 3] = px; basePos[i * 3 + 1] = py; basePos[i * 3 + 2] = pz;
    positions[i * 3] = px; positions[i * 3 + 1] = py; positions[i * 3 + 2] = pz;

    const col = palette[i % palette.length];
    colors[i * 3] = col.r; colors[i * 3 + 1] = col.g; colors[i * 3 + 2] = col.b;

    const ang = Math.atan2(pz, px) + (Math.random() - 0.5) * 1.4;
    const spd = 2.0 + Math.random() * 4.5;
    driftVel[i * 3] = Math.cos(ang) * spd;
    driftVel[i * 3 + 1] = 2.4 + Math.random() * 4.6;
    driftVel[i * 3 + 2] = Math.sin(ang) * spd;
    seeds[i] = Math.random() * 6.28;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const pointsMat = new THREE.PointsMaterial({
    size: 0.25,
    vertexColors: true,
    transparent: true,
    opacity: 0,
    depthWrite: false
  });
  const points = new THREE.Points(geo, pointsMat);
  points.visible = false;
  scene.add(points);

  dissolveLayers[key] = {
    key, group, mats, items,
    points, geo, pointsMat,
    basePos, driftVel, seeds, count: DUST_COUNT,
    progress: 0, target: 0
  };
}

function syncFloorModeUI() {
  const f2Btn = document.getElementById('f2Btn');
  if (f2Btn) {
    const f2Shown = floorViewMode !== 'floor1';
    f2Btn.innerText = f2Shown ? '🏢 Tầng 2: HIỆN' : '🌪️ Tầng 2: TAN BỤI';
    f2Btn.classList.toggle('active', f2Shown);
  }
  const resetBtn = document.getElementById('resetBuildingBtn');
  if (resetBtn) resetBtn.classList.toggle('is-highlighted', floorViewMode !== 'all');
}

function setFloorCutaway(mode) {
  if (floorViewMode === mode) return;
  floorViewMode = mode;
  showFloor2 = mode !== 'floor1';
  const setT = (k, v) => { if (dissolveLayers[k]) dissolveLayers[k].target = v; };
  if (mode === 'all') {
    setT('floor1', 0); setT('floor2', 0); setT('floor3', 0); setT('roof', 0);
  } else if (mode === 'floor1') {
    setT('floor1', 0); setT('floor2', 1); setT('floor3', 1); setT('roof', 1);
  } else if (mode === 'floor2') {
    setT('floor1', 1); setT('floor2', 0); setT('floor3', 1); setT('roof', 1);
  } else if (mode === 'floor3') {
    setT('floor1', 1); setT('floor2', 1); setT('floor3', 0); setT('roof', 1);
  }
  parkingGroup.visible = true;
  renderer.shadowMap.needsUpdate = true;
  syncFloorModeUI();
  updateMiniStats();
}

function updateDissolveParticles(dt, windGust) {
  Object.values(dissolveLayers).forEach(layer => {
    const diff = layer.target - layer.progress;
    if (Math.abs(diff) < 0.002 && !layer.points.visible) return;

    if (Math.abs(diff) < 0.004) {
      layer.progress = layer.target;
    } else {
      layer.progress += Math.sign(diff) * Math.min(Math.abs(diff), dt * 2.6);
    }

    const p = Math.max(0, Math.min(1, layer.progress));
    const e = p * p * (3 - 2 * p);

    layer.group.visible = p < 0.985;
    if (layer.group.visible) {
      for (let i = 0; i < layer.mats.length; i++) {
        const mInfo = layer.mats[i];
        if (p <= 0.005) {
          mInfo.mat.transparent = mInfo.origTransparent;
          mInfo.mat.opacity = mInfo.origOpacity;
        } else {
          mInfo.mat.transparent = true;
          mInfo.mat.opacity = mInfo.origOpacity * Math.max(0, 1 - e * 1.12);
        }
      }
      for (let i = 0; i < layer.items.length; i++) {
        const it = layer.items[i];
        it.mesh.position.y = it.baseY + e * 0.36;
        it.mesh.scale.y = it.baseScaleY * Math.max(0.18, 1 - e * 0.25);
      }
    }

    const cloudOpacity = Math.sin(p * Math.PI) * 0.95;
    layer.pointsMat.opacity = cloudOpacity;
    layer.points.visible = cloudOpacity > 0.02;
    if (layer.points.visible) {
      const arr = layer.geo.attributes.position.array;
      const scatter = Math.pow(p, 0.85);
      for (let i = 0; i < layer.count; i++) {
        const sd = layer.seeds[i];
        const swirlX = Math.sin(p * 4.5 + sd) * 1.45 * p;
        const swirlZ = Math.cos(p * 4.1 + sd) * 1.25 * p;
        arr[i * 3]     = layer.basePos[i * 3]     + (layer.driftVel[i * 3] + windGust * 2.2) * scatter + swirlX;
        arr[i * 3 + 1] = layer.basePos[i * 3 + 1] + layer.driftVel[i * 3 + 1] * scatter;
        arr[i * 3 + 2] = layer.basePos[i * 3 + 2] + layer.driftVel[i * 3 + 2] * scatter + swirlZ;
      }
      layer.geo.attributes.position.needsUpdate = true;
    }
  });
}

// =========================================================================
// 5. HỆ THỐNG BONG BÓNG CHAT 3D TRÊN ĐẦU NHÂN VẬT
// =========================================================================
function createSpeechBubbleSprite() {
  const cv = document.createElement('canvas');
  cv.width = 640; cv.height = 220;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(4.2, 1.45, 1);
  sprite.position.set(0, 2.45, 0);
  sprite.visible = false;
  sprite.renderOrder = 999;

  function drawBubble(speaker, message, borderColor = '#38bdf8', bgColor = '#0f172a') {
    const c = cv.getContext('2d');
    c.clearRect(0, 0, cv.width, cv.height);

    c.fillStyle = bgColor;
    c.beginPath();
    c.roundRect(14, 12, cv.width - 28, 162, 26);
    c.fill();
    c.lineWidth = 5;
    c.strokeStyle = borderColor;
    c.stroke();

    c.fillStyle = bgColor;
    c.beginPath();
    c.moveTo(cv.width / 2 - 22, 172);
    c.lineTo(cv.width / 2 + 22, 172);
    c.lineTo(cv.width / 2, 208);
    c.closePath();
    c.fill();

    c.fillStyle = borderColor;
    c.font = 'bold 23px Segoe UI';
    c.textAlign = 'left';
    c.fillText('💬 ' + speaker, 34, 48);

    c.fillStyle = '#f8fafc';
    c.font = '600 25px Segoe UI';
    const words = message.split(' ');
    const lines = [];
    let line = '';
    for (const w of words) {
      const test = line ? line + ' ' + w : w;
      if (c.measureText(test).width > cv.width - 72) {
        lines.push(line);
        line = w;
      } else {
        line = test;
      }
    }
    if (line) lines.push(line);
    lines.slice(0, 2).forEach((l, idx) => {
      c.fillText(l, 34, 94 + idx * 38);
    });

    tex.needsUpdate = true;
  }

  return { sprite, drawBubble };
}

let bubblesEnabled = true;

function saySpeech(agent, message, duration = 4.2, color = '#38bdf8') {
  if (!agent || !bubblesEnabled || agent.emp.status === 'fired') return;
  agent.bubble.drawBubble(agent.emp.name, message, color);
  agent.bubble.sprite.visible = true;
  agent.bubble.sprite.scale.set(0.1, 0.05, 1);
  agent.speechTimer = duration;
  agent.taskText = `🗣️ "${message}"`;
}

// =========================================================================
// 6. DỰNG 26 NHÂN SỰ KHỚP NỐI ĐA BẬC (KHUỶU TAY, ĐẦU GỐI, CỘT SỐNG)
// =========================================================================
const agentList = [];
const clickableMeshes = [];

const armGeo = new THREE.CapsuleGeometry(0.048, 0.14, 4, 8);
const forearmGeo = new THREE.CapsuleGeometry(0.04, 0.13, 4, 8);
const thighGeo = new THREE.CapsuleGeometry(0.06, 0.25, 4, 8);
const calfGeo = new THREE.CapsuleGeometry(0.05, 0.26, 4, 8);
const handGeo = new THREE.SphereGeometry(0.045, 8, 8);
const shoeGeo = new THREE.BoxGeometry(0.12, 0.07, 0.22);
const contactShadowGeo = new THREE.CircleGeometry(0.36, 16);
const contactShadowMat = new THREE.MeshBasicMaterial({ map: softShadowTex, transparent: true, opacity: 0.72, depthWrite: false });

const _agentSkinMaleMat = new THREE.MeshStandardMaterial({ color: 0xf1c27d, roughness: 0.58 });
const _agentSkinFemaleMat = new THREE.MeshStandardMaterial({ color: 0xfde2c4, roughness: 0.58 });
const _agentPantsMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.68 });
const _agentHairMaleMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.78 });
const _agentHairFemaleMat = new THREE.MeshStandardMaterial({ color: 0x3b1d0f, roughness: 0.78 });
const _agentEyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
const _agentTieMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.4 });
const _agentBagMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.5 });
const _agentBadgeHeadMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
const _agentBadgeStaffMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
const _agentShirtMatCache = new Map();
const STATUS_DOT_MATS = {
  working:   new THREE.MeshBasicMaterial({ color: STATUS_META.working.color }),
  break:     new THREE.MeshBasicMaterial({ color: STATUS_META.break.color }),
  warned:    new THREE.MeshBasicMaterial({ color: STATUS_META.warned.color }),
  suspended: new THREE.MeshBasicMaterial({ color: STATUS_META.suspended.color }),
  fired:     new THREE.MeshBasicMaterial({ color: STATUS_META.fired.color })
};

const _agentScleraMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
const _agentMouthMat = new THREE.MeshBasicMaterial({ color: 0xb45309 });
const _agentSoleMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.75 });
const _agentBeltMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 });
const _agentTorsoGeo = (() => {
  const pts = [
    new THREE.Vector2(0.01, -0.26),
    new THREE.Vector2(0.145, -0.25),
    new THREE.Vector2(0.135, -0.04),
    new THREE.Vector2(0.175, 0.14),
    new THREE.Vector2(0.19, 0.22),
    new THREE.Vector2(0.09, 0.265),
    new THREE.Vector2(0.01, 0.27)
  ];
  return new THREE.LatheGeometry(pts, 14);
})();
const _agentNeckGeo = new THREE.CylinderGeometry(0.055, 0.068, 0.1, 10);
const _agentSkullGeo = new THREE.SphereGeometry(0.165, 14, 12);
const _agentEarGeo = new THREE.SphereGeometry(0.036, 8, 6);
const _agentScleraGeo = new THREE.SphereGeometry(0.025, 8, 6);
const _agentEyeGeo = new THREE.SphereGeometry(0.017, 8, 6);
const _agentNoseGeo = new THREE.SphereGeometry(0.022, 8, 6);
const _agentCapTopGeo = new THREE.SphereGeometry(0.174, 12, 9, 0, Math.PI * 2, 0, Math.PI * 0.56);
const _agentHairFemaleTopGeo = new THREE.SphereGeometry(0.18, 12, 10);
const _agentHairFemaleBackGeo = new THREE.CapsuleGeometry(0.135, 0.18, 4, 8);
const _agentHairMaleTopGeo = new THREE.SphereGeometry(0.176, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.6);
const _agentShoeSoleGeo = new THREE.BoxGeometry(0.126, 0.025, 0.228);
const _agentShoeToeGeo = new THREE.SphereGeometry(0.058, 8, 6);
const _agentBagGeo = new THREE.BoxGeometry(0.12, 0.28, 0.34);
const _agentDocFolderGeo = new THREE.BoxGeometry(0.28, 0.045, 0.36);
const _agentStatusDotGeo = new THREE.SphereGeometry(0.075, 8, 8);

const agentMap = {};
function spawnAgent3D(emp) {
  const r = roomMap[emp.room];
  if (!r) return null;
  const isBooth = r.id === 'security' || r.id === 'garage_security';
  const parent = isBooth ? floor1Group : (r.floor === 3 ? floor3Group : (r.floor === 2 ? floor2Group : floor1StructGroup));
  const baseY = getFloorY(r.floor);
  const wx = r.x + (emp.dx || 0);
  const wz = r.z + (emp.dz || 0);
  const faceDir = r.id === 'garage_security' ? Math.PI / 2 : (isNorthRoom(r) ? 0 : Math.PI);
  const pcZ = wz + (faceDir === 0 ? 0.16 : (faceDir === Math.PI ? -0.16 : 0));
  const pcPos = new THREE.Vector3(wx, baseY + 1.1, pcZ);
  const seatZ = r.id === 'garage_security' ? wz : (wz + (faceDir === 0 ? -0.58 : 0.58));
  const seatX = r.id === 'garage_security' ? (wx - 0.65) : wx;

  let screenMat = roomDeskScreenMats[`${r.id}_${emp.deskSlot}`] || null;
  // Dựng bàn cá nhân hóa cho các phòng không thuộc nhóm 7 bàn tiêu chuẩn (CEO, Phó TGĐ, Bảo vệ cổng)
  if (!STANDARD_7_DESK_ROOMS.has(r.id) && r.id !== 'garage_security') {
    screenMat = buildDetailedWorkstation(parent, wx, baseY, wz, faceDir, {
      isHead: emp.room === 'ceo' || emp.room === 'deputy',
      emp,
      roomId: r.id,
      slotIdx: 0
    });
  }
  if (!screenMat) screenMat = new THREE.MeshBasicMaterial({ map: M.pcScreenTex, color: 0xffffff });

  const g = new THREE.Group();
  g.position.set(seatX, baseY, seatZ);
  g.rotation.y = faceDir;
  g.userData = { empId: emp.id };

  const contactShadow = new THREE.Mesh(contactShadowGeo, contactShadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.096;
  g.add(contactShadow);

  const skin = emp.gender === 'Nữ' ? _agentSkinFemaleMat : _agentSkinMaleMat;
  const shirt = getCachedLambertMat(emp.shirt);
  const pantsMat = getCachedLambertMat(0x1e293b);
  const hairMat = emp.gender === 'Nữ' ? _agentHairFemaleMat : _agentHairMaleMat;
  const eyeMat = _agentEyeMat;

  const bodyGroup = new THREE.Group();
  g.add(bodyGroup);


  // Phần thân trên (xoay nghiêng được khi đi bộ hoặc cúi chào)
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 0.78, 0);
  bodyGroup.add(torsoGroup);

  const torsoMesh = new THREE.Mesh(_agentTorsoGeo, shirt);
  torsoMesh.scale.set(1.12, 1, 0.74);
  torsoMesh.position.set(0, 0.28, 0);
  torsoGroup.add(torsoMesh);

  // Cổ áo, ve áo blazer, thắt lưng khóa đồng, thẻ nhân viên & cà vạt chi tiết
  addBox(torsoGroup, 0.16, 0.065, 0.18, M.desk, 0, 0.52, 0.015);
  addBox(torsoGroup, 0.34, 0.045, 0.22, _agentBeltMat, 0, 0.04, 0);
  addBox(torsoGroup, 0.055, 0.048, 0.02, brassHardwareMat, 0, 0.04, 0.112);
  addBox(torsoGroup, 0.07, 0.095, 0.015, emp.isHead ? _agentBadgeHeadMat : _agentBadgeStaffMat, -0.09, 0.38, 0.13);
  if (emp.tie) {
    addBox(torsoGroup, 0.045, 0.32, 0.026, _agentTieMat, 0, 0.34, 0.125);
  }
  if (emp.isHead) {
    // Ve áo vest & ghim vàng lãnh đạo
    const lLapel = addBox(torsoGroup, 0.045, 0.18, 0.025, _agentBeltMat, -0.055, 0.43, 0.122);
    lLapel.rotation.z = -0.22;
    const rLapel = addBox(torsoGroup, 0.045, 0.18, 0.025, _agentBeltMat, 0.055, 0.43, 0.122);
    rLapel.rotation.z = 0.22;
    addBox(torsoGroup, 0.075, 0.028, 0.02, brassHardwareMat, 0.085, 0.44, 0.13);
  }

  // Cổ & Cụm đầu mượt mà (tai, mắt có tròng trắng, mũi, miệng cười, tóc phân lớp & kính mắt)
  const neck = new THREE.Mesh(_agentNeckGeo, skin);
  neck.position.set(0, 0.58, 0);
  torsoGroup.add(neck);

  const head = new THREE.Group();
  head.userData.noMerge = true;
  head.position.set(0, 0.74, 0);
  torsoGroup.add(head);

  const skull = new THREE.Mesh(_agentSkullGeo, skin);
  head.add(skull);
  [-0.16, 0.16].forEach(ex => {
    const ear = new THREE.Mesh(_agentEarGeo, skin);
    ear.scale.set(0.55, 1.0, 0.8);
    ear.position.set(ex, -0.01, -0.01);
    head.add(ear);
  });

  [-0.058, 0.058].forEach(ex => {
    const sclera = new THREE.Mesh(_agentScleraGeo, _agentScleraMat);
    sclera.scale.set(1.1, 0.9, 0.6);
    sclera.position.set(ex, 0.02, 0.146);
    head.add(sclera);
    const iris = new THREE.Mesh(_agentEyeGeo, eyeMat);
    iris.position.set(ex, 0.02, 0.155);
    head.add(iris);
    addBox(head, 0.046, 0.011, 0.014, hairMat, ex, 0.058, 0.15);
  });
  const nose = new THREE.Mesh(_agentNoseGeo, skin);
  nose.scale.set(0.8, 1.1, 1.2);
  nose.position.set(0, -0.016, 0.164); head.add(nose);
  addBox(head, 0.042, 0.01, 0.012, _agentMouthMat, 0, -0.064, 0.152);

  if (emp.isHead || emp.id % 4 === 0) {
    // Gọng kính trí thức
    addBox(head, 0.052, 0.036, 0.012, M.iron, -0.058, 0.02, 0.168);
    addBox(head, 0.052, 0.036, 0.012, M.iron, 0.058, 0.02, 0.168);
    addBox(head, 0.026, 0.008, 0.012, M.iron, 0, 0.024, 0.168);
  }

  if (emp.cap) {
    const capTop = new THREE.Mesh(_agentCapTopGeo, M.iron);
    capTop.position.y = 0.02; head.add(capTop);
    addRoundedBox(head, 0.25, 0.028, 0.16, M.iron, 0, 0.06, 0.16, false, 0.05, 0.008);
  } else if (emp.gender === 'Nữ') {
    const hairTop = new THREE.Mesh(_agentHairFemaleTopGeo, hairMat);
    hairTop.position.set(0, 0.03, -0.02); head.add(hairTop);
    const hairBack = new THREE.Mesh(_agentHairFemaleBackGeo, hairMat);
    hairBack.position.set(0, -0.08, -0.085); head.add(hairBack);
    const hairBun = new THREE.Mesh(getCachedSphereGeo(0.085, 8, 6), hairMat);
    hairBun.position.set(0, 0.02, -0.175); head.add(hairBun);
    [-0.125, 0.125].forEach(sx => {
      const lock = new THREE.Mesh(getCachedCylGeo(0.035, 0.025, 0.18, 6), hairMat);
      lock.position.set(sx, -0.04, 0.06);
      head.add(lock);
    });
  } else {
    const hairTop = new THREE.Mesh(_agentHairMaleTopGeo, hairMat);
    hairTop.position.set(0, 0.024, -0.01); head.add(hairTop);
    const quiff = new THREE.Mesh(getCachedSphereGeo(0.082, 8, 6), hairMat);
    quiff.scale.set(1.45, 0.65, 1.0);
    quiff.position.set(0.01, 0.125, 0.085);
    head.add(quiff);
  }

  if (emp.headset) {
    addBox(head, 0.36, 0.04, 0.04, M.chrome, 0, 0.14, 0);
    addBox(head, 0.045, 0.11, 0.11, M.iron, -0.175, 0.01, 0);
    addBox(head, 0.045, 0.11, 0.11, M.iron, 0.175, 0.01, 0);
  }
  mergeMeshesWithVertexColors(head, _agentLambertMat);

  // Tay trái (Vai -> Cánh tay trên -> Khuỷu tay -> Cẳng tay + Bàn tay gộp)
  const lArm = new THREE.Group();
  lArm.userData.noMerge = true;
  lArm.position.set(-0.23, 0.48, 0);
  const lUpper = new THREE.Mesh(armGeo, shirt);
  lUpper.position.y = -0.11; lArm.add(lUpper);
  const lForearm = new THREE.Group();
  lForearm.position.set(0, -0.22, 0);
  const lForeMesh = new THREE.Mesh(forearmGeo, skin);
  lForeMesh.position.y = -0.11; lForearm.add(lForeMesh);
  const lHand = new THREE.Mesh(handGeo, skin);
  lHand.position.y = -0.22; lForearm.add(lHand);
  const bagMesh = new THREE.Mesh(_agentBagGeo, _agentBagMat);
  bagMesh.userData.noMerge = true;
  bagMesh.position.set(-0.04, -0.34, 0);
  bagMesh.visible = false;
  lForearm.add(bagMesh);
  mergeMeshesWithVertexColors(lForearm, _agentLambertMat);
  lArm.add(lForearm);
  torsoGroup.add(lArm);

  // Tay phải
  const rArm = new THREE.Group();
  rArm.userData.noMerge = true;
  rArm.position.set(0.23, 0.48, 0);
  const rUpper = new THREE.Mesh(armGeo, shirt);
  rUpper.position.y = -0.11; rArm.add(rUpper);
  const rForearm = new THREE.Group();
  rForearm.position.set(0, -0.22, 0);
  const rForeMesh = new THREE.Mesh(forearmGeo, skin);
  rForeMesh.position.y = -0.11; rForearm.add(rForeMesh);
  const rHand = new THREE.Mesh(handGeo, skin);
  rHand.position.y = -0.22; rForearm.add(rHand);
  const docFolder = new THREE.Mesh(_agentDocFolderGeo, M.folder);
  docFolder.userData.noMerge = true;
  docFolder.position.set(-0.04, -0.22, 0.16);
  docFolder.visible = false;
  rForearm.add(docFolder);
  mergeMeshesWithVertexColors(rForearm, _agentLambertMat);
  rArm.add(rForearm);
  torsoGroup.add(rArm);

  // Chân trái & phải (Hông -> Đùi -> Đầu gối -> Cẳng chân + Giày gộp)
  function buildLeg(xOffset) {
    const leg = new THREE.Group();
    leg.position.set(xOffset, 0.78, 0);
    const thigh = new THREE.Mesh(thighGeo, pantsMat);
    thigh.position.y = -0.18; leg.add(thigh);
    const calfGroup = new THREE.Group();
    calfGroup.position.set(0, -0.36, 0);
    const calf = new THREE.Mesh(calfGeo, pantsMat);
    calf.position.y = -0.18; calfGroup.add(calf);
    const shoe = new THREE.Mesh(shoeGeo, M.pcBody);
    shoe.position.set(0, -0.37, 0.035); calfGroup.add(shoe);
    const sole = new THREE.Mesh(_agentShoeSoleGeo, _agentSoleMat);
    sole.position.set(0, -0.40, 0.035); calfGroup.add(sole);
    const toeCap = new THREE.Mesh(_agentShoeToeGeo, M.pcBody);
    toeCap.scale.set(1.0, 0.62, 1.15);
    toeCap.position.set(0, -0.37, 0.13); calfGroup.add(toeCap);
    mergeMeshesWithVertexColors(calfGroup, _agentLambertMat);
    leg.add(calfGroup);
    bodyGroup.add(leg);
    return { leg, calf: calfGroup };
  }
  const leftLegRig = buildLeg(-0.1);
  const rightLegRig = buildLeg(0.1);

  const statusDot = new THREE.Mesh(
    _agentStatusDotGeo,
    STATUS_DOT_MATS[emp.status] || STATUS_DOT_MATS.working
  );
  statusDot.userData.noMerge = true;
  statusDot.position.set(0, 1.1, 0);
  torsoGroup.add(statusDot);

  mergeMeshesWithVertexColors(torsoGroup, _agentLambertMat);

  const bubble = createSpeechBubbleSprite();
  g.add(bubble.sprite);

  scene.add(g);
  clickableMeshes.push(g);

  const agent = {
    emp, room: r, g, bodyGroup, torsoGroup, head,
    lArm, lForearm, rArm, rForearm,
    lLeg: leftLegRig.leg, lCalf: leftLegRig.calf,
    rLeg: rightLegRig.leg, rCalf: rightLegRig.calf,
    docFolder, bagMesh, statusDot, bubble, speechTimer: 0,
    screenMat, pcPos,
    homePos: new THREE.Vector3(seatX, baseY, seatZ),
    homeRot: faceDir,
    state: 'sitting',
    shiftState: 'working',
    tasksDone: 1 + (emp.id % 3),
    taskProgress: 25 + (emp.id * 9) % 65,
    breakTimer: 0,
    commuteMode: emp.id % 4 === 0 ? 'car' : (emp.id % 4 === 1 ? 'moto' : (emp.id % 4 === 2 ? 'metro' : 'walk')),
    energy: 62 + Math.random() * 38,
    restCooldown: 18 + Math.random() * 35,
    autonomousTimer: 10 + Math.random() * 28,
    headReportTimer: 26 + Math.random() * 24,
    path: [], pathIdx: 0, deliverTimer: 0,
    elevTargetY: 0, elevNextState: 'walking_to',
    walkPhase: Math.random() * 6.28,
    taskText: emp.isHead ? `👑 Quản lý & đôn đốc ${r.name}` : `Đang thao tác máy tính tại ${r.name}`,
    phase: Math.random() * 10
  };
  agentList.push(agent);
  agentMap[emp.id] = agent;
  return agent;
}
EMPLOYEES.forEach(emp => spawnAgent3D(emp));

// Gộp toàn bộ mesh tĩnh của Ga Văn Khê, Khuôn viên, Bãi xe & 3 Tầng Trụ sở theo material TRƯỚC khi initDissolvableLayer
mergeStaticGroupByMaterial(metroGroup, { freeze: true });
mergeStaticGroupByMaterial(floor1Group, { freeze: true });
mergeStaticGroupByMaterial(parkingGroup, { freeze: true });
mergeStaticGroupByMaterial(floor1StructGroup, { pivotY: 0, freeze: false });
mergeStaticGroupByMaterial(floor2Group, { pivotY: FLOOR2_Y, freeze: false });
mergeStaticGroupByMaterial(floor3Group, { pivotY: FLOOR3_Y, freeze: false });
mergeStaticGroupByMaterial(roofGroup, { pivotY: roofY, freeze: false });

// Khởi tạo lớp tách tầng sau khi đã dựng & gộp khối kiến trúc phòng ban, bàn ghế, máy tính & biển tên
initDissolvableLayer('floor1', floor1StructGroup);
initDissolvableLayer('floor2', floor2Group);
initDissolvableLayer('floor3', floor3Group);
initDissolvableLayer('roof', roofGroup);

// =========================================================================
// 6B. KHỞI TẠO HỆ THỐNG VẬT LÝ 3D (VA CHẠM, TRỌNG LỰC, GIÓ, NƯỚC & LÒ XO)
// =========================================================================
const physicsWorld = new PhysicsWorld({ gravity: -9.81, substeps: 2 });
const barrierSpring = new SpringDamper({ stiffness: 46, damping: 7.4, mass: 1.0, value: 0, target: 0 });
const elevatorSprings = [
  new SpringDamper({ stiffness: 115, damping: 13.0, mass: 1.0, value: 0, target: 0 }),
  new SpringDamper({ stiffness: 115, damping: 13.0, mass: 1.0, value: 0, target: 0 })
];
const elevatorSpring = elevatorSprings[0];
const treePhysicsList = treeCrowns.map(tc => new TreeCanopyPhysics(tc.mesh, tc.phase));

// Hồ & vòng sóng nước va chạm thời gian thực
const pondRipples = [];
const pondRippleGeo = new THREE.RingGeometry(0.12, 0.22, 24);
for (let i = 0; i < 30; i++) {
  const rm = new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false });
  const rMesh = new THREE.Mesh(pondRippleGeo, rm);
  rMesh.rotation.x = -Math.PI / 2;
  rMesh.visible = false;
  scene.add(rMesh);
  pondRipples.push({ mesh: rMesh, mat: rm, life: 1, maxScale: 3.5 });
}
let rippleCursor = 0;
function spawnPondRipple(x, y, z, strength = 1.0) {
  const rp = pondRipples[rippleCursor];
  rippleCursor = (rippleCursor + 1) % pondRipples.length;
  rp.mesh.position.set(x, y, z);
  rp.mesh.scale.set(0.5, 0.5, 1);
  rp.mesh.visible = true;
  rp.life = 0;
  rp.maxScale = Math.min(7.5, 2.2 + strength * 0.9);
}
physicsWorld.onWaterImpact = spawnPondRipple;

// Hệ thống vòi phun nước đạn đạo thực (g = -9.81 m/s² + gió)
fountainDrops.forEach((d, idx) => { d.delay = (idx % 12) * 0.085; });
const ballisticFountain = new BallisticFountain(fountainDrops, 0.1, (x, y, z, spd) => {
  spawnPondRipple(x, y + 0.01, z, Math.min(2.2, spd * 0.28));
});
fountainDrops.forEach(d => ballisticFountain.resetDrop(d));

// Vùng mặt nước có lực đẩy Ác-si-mét (Hồ cá Koi phía Bắc HQ_OZ & 2 Hồ phản chiếu Sảnh đón)
physicsWorld.addWaterZone(-8.0, 8.0, KOI_POND_Z - 3.3, KOI_POND_Z + 3.3, 0.14, 0.65);
physicsWorld.addWaterZone(-10.75, -6.85, 11.65 + HQ_OZ, 14.35 + HQ_OZ, 0.23, 0.24);
physicsWorld.addWaterZone(6.85, 10.75, 11.65 + HQ_OZ, 14.35 + HQ_OZ, 0.23, 0.24);

// Vật cản tĩnh đồng bộ 1:1 với kiến trúc 3D (Trụ sở HQ_OZ, Hội trường Cánh Tây & Bảo vệ)
physicsWorld.addStaticBox(-17.4, -2.7, 0, 4.5, 10.2 + HQ_OZ, 10.7 + HQ_OZ, 'facade_front_l');
physicsWorld.addStaticBox(2.7, HQ_EAST_WALL_X, 0, 4.5, 10.2 + HQ_OZ, 10.7 + HQ_OZ, 'facade_front_r');
physicsWorld.addStaticBox(-17.4, HQ_EAST_WALL_X, 0, 4.5, -10.7 + HQ_OZ, -10.2 + HQ_OZ, 'facade_back');
physicsWorld.addStaticBox(-17.5, -17.0, 0, 4.5, -10.5 + HQ_OZ, 10.5 + HQ_OZ, 'facade_west');
physicsWorld.addStaticBox(HQ_EAST_WALL_X - 0.25, HQ_EAST_WALL_X + 0.25, 0, 4.5, -10.5 + HQ_OZ, 10.5 + HQ_OZ, 'facade_east');
physicsWorld.addStaticBox(-14.7, -8.9, 0, 3.2, 18.2, 22.2, 'security_booth');
physicsWorld.addStaticBox(GARAGE_BOOTH_X - 1.5, GARAGE_BOOTH_X + 1.5, 0, 3.2, GARAGE_BOOTH_Z - 1.5, GARAGE_BOOTH_Z + 1.5, 'garage_security_booth');
physicsWorld.addStaticBox(-7.8, -6.6, 0, 4.2, 23.4, 24.6, 'gate_pillar_l');
physicsWorld.addStaticBox(6.6, 7.8, 0, 4.2, 23.4, 24.6, 'gate_pillar_r');
physicsWorld.addStaticBox(-18.8, -14.2, 0, 3.6, KOI_POND_Z - 2.3, KOI_POND_Z + 2.3, 'gazebo');
physicsWorld.addStaticBox(-12.6, -9.8, 0, 0.9, KOI_POND_Z + 2.5, KOI_POND_Z + 3.5, 'bench_l');
physicsWorld.addStaticBox(9.8, 12.6, 0, 0.9, KOI_POND_Z + 2.5, KOI_POND_Z + 3.5, 'bench_r');
physicsWorld.addStaticBox(-42.2, -26.8, 0, 4.8, HQ_OZ - 5.7, HQ_OZ + 5.7, 'conference_hall');

[-5.4, 5.4].forEach(vx => physicsWorld.addStaticCylinder(vx, 14.7 + HQ_OZ, 0, 4.2, 0.45, 'v_col'));
physicsWorld.addStaticCylinder(-23.5, 20.0, 0, 7.2, 0.48, 'flagpole');
[[-44, 19.5], [-30, 19.5], [-21, 19.5], [17.5, 19.5], [24.5, 19.5], [-42, -36.5], [-22, -36.5], [16, -36.5], [36, -36.5]].forEach(([tx, tz]) => {
  physicsWorld.addStaticCylinder(tx, tz, 0, 4.0, 0.42, 'tree');
});

// Texture & vật thể vật lý tương tác trực tiếp trong sân công ty
function makePhysicsPropTexture(kind) {
  const cv = document.createElement('canvas');
  cv.width = 256; cv.height = 256;
  const c = cv.getContext('2d');
  if (kind === 'soccer') {
    c.fillStyle = '#f8fafc'; c.fillRect(0, 0, 256, 256);
    c.fillStyle = '#0f172a';
    for (let y = 24; y < 256; y += 64) {
      for (let x = ((y / 64) % 2) * 32; x < 256; x += 64) {
        c.beginPath(); c.arc(x + 16, y, 16, 0, Math.PI * 2); c.fill();
      }
    }
  } else if (kind === 'beach') {
    const cols = ['#ef4444', '#f8fafc', '#38bdf8', '#facc15', '#22c55e', '#f8fafc'];
    cols.forEach((col, idx) => {
      c.fillStyle = col;
      c.fillRect((idx * 256) / cols.length, 0, 256 / cols.length + 1, 256);
    });
  } else {
    c.fillStyle = '#b45309'; c.fillRect(0, 0, 256, 256);
    c.strokeStyle = '#78350f'; c.lineWidth = 18;
    c.strokeRect(8, 8, 240, 240);
    c.beginPath(); c.moveTo(12, 12); c.lineTo(244, 244); c.moveTo(244, 12); c.lineTo(12, 244); c.stroke();
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const propMats = {
  soccer: new THREE.MeshStandardMaterial({ map: makePhysicsPropTexture('soccer'), roughness: 0.35 }),
  beach: new THREE.MeshStandardMaterial({ map: makePhysicsPropTexture('beach'), roughness: 0.16, metalness: 0.1 }),
  crate: new THREE.MeshStandardMaterial({ map: makePhysicsPropTexture('crate'), roughness: 0.72 })
};
const physicsClickableMeshes = [];
const MAX_PHYSICS_PROPS = 18;

function addInteractiveProp(kind, x, y, z, vx = 0, vy = 0, vz = 0) {
  if (physicsWorld.bodies.length >= MAX_PHYSICS_PROPS) {
    const oldest = physicsWorld.bodies.shift();
    scene.remove(oldest.mesh);
    const idx = physicsClickableMeshes.indexOf(oldest.mesh);
    if (idx !== -1) physicsClickableMeshes.splice(idx, 1);
  }

  let mesh, body;
  if (kind === 'crate') {
    const s = 0.68;
    mesh = new THREE.Mesh(new THREE.BoxGeometry(s, s, s), propMats.crate);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    body = new RigidBody({
      id: `crate_${Date.now()}_${Math.random()}`,
      mesh, shape: 'box', radius: 0.44,
      halfExtents: new THREE.Vector3(s / 2, s / 2, s / 2),
      mass: 2.8, restitution: 0.42, friction: 0.65,
      buoyancy: 1.9, windArea: 0.3,
      position: new THREE.Vector3(x, y, z),
      velocity: new THREE.Vector3(vx, vy, vz)
    });
  } else {
    const isBeach = kind === 'beach';
    const r = isBeach ? 0.46 : 0.36;
    mesh = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 16), isBeach ? propMats.beach : propMats.soccer);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    body = new RigidBody({
      id: `${kind}_${Date.now()}_${Math.random()}`,
      mesh, shape: 'sphere', radius: r,
      mass: isBeach ? 0.75 : 1.45,
      restitution: isBeach ? 0.82 : 0.74,
      friction: 0.34,
      buoyancy: isBeach ? 3.2 : 2.1,
      windArea: isBeach ? 0.85 : 0.45,
      position: new THREE.Vector3(x, y, z),
      velocity: new THREE.Vector3(vx, vy, vz)
    });
  }
  mesh.userData.physicsBody = body;
  scene.add(mesh);
  physicsClickableMeshes.push(mesh);
  return physicsWorld.addBody(body);
}

// Thả sẵn các vật thể vật lý mẫu tại quảng trường sân trước, sân sau Bắc & mặt hồ
addInteractiveProp('soccer', 3.4, 1.8, 14.6, -0.8, 0, -0.5);
addInteractiveProp('soccer', -3.6, 2.2, KOI_POND_Z + 5.2, 0.9, 0, -1.1);
addInteractiveProp('beach', 2.4, 2.6, KOI_POND_Z, -0.4, 0, 0.3);
addInteractiveProp('beach', -8.8, 2.2, 13.0 + HQ_OZ, 0.2, 0, 0.2);
addInteractiveProp('crate', 14.2, 1.8, 11.5, 0, 0, 0);
addInteractiveProp('crate', 14.8, 3.0, 11.7, -0.2, 0, 0.2);

let propSpawnCount = 0;
window.spawnPhysicsProp = () => {
  const kinds = ['soccer', 'beach', 'crate'];
  const kind = kinds[propSpawnCount % kinds.length];
  const dropBackyard = propSpawnCount % 3 === 1;
  propSpawnCount++;
  const px = (Math.random() - 0.5) * 9.5;
  const pz = dropBackyard ? (KOI_POND_Z + (Math.random() - 0.5) * 4.5) : (14.5 + (Math.random() - 0.5) * 5.5);
  const b = addInteractiveProp(kind, px, 6.2, pz, (Math.random() - 0.5) * 3.5, 0.5, (Math.random() - 0.5) * 3.5);
  b.applyImpulse(0, 0, 0, (Math.random() - 0.5) * 4, (Math.random() - 0.5) * 4, (Math.random() - 0.5) * 4);
  showToast('⚽ Đã thả vật thể vật lý mới — Bấm trực tiếp lên bóng/hộp để đá văng!');
};

window.triggerWindGust = () => {
  physicsWorld.wind.triggerGust(9.5, 4.5);
  showToast('💨 Đã tạo <b>Xung lực gió lớn</b> (4.5s) thổi tán cây, lá cờ, mưa và vật thể 3D!');
};

// =========================================================================
// 7. GỬI TÀI LIỆU QUA PC (HIỆU ỨNG NĂNG LƯỢNG 3D), ĐI THANG MÁY & HỘI THOẠI
// =========================================================================
const activeLines = [];
const sharedPacketGeo = new THREE.SphereGeometry(0.15, 12, 12);
const sharedTrailGeo = new THREE.SphereGeometry(0.075, 8, 8);
const sharedHaloGeo = new THREE.TorusGeometry(0.24, 0.03, 8, 20);

function addLog(text, cls = '') {
  const box = document.getElementById('logBox');
  const time = nowTime();
  const div = document.createElement('div');
  div.className = `log-item ${cls}`;
  div.innerHTML = `<b>[${time}]</b> ${text}`;
  box.prepend(div);
  while (box.children.length > 30) box.lastChild.remove();
}

function addReport({ from, roomId, text, type = 'normal' }) {
  const time = nowTime();
  const deptName = roomMap[roomId]?.name || 'Toàn công ty';
  reportsLog.unshift({ time, from, deptName, text, type });
  if (reportsLog.length > 80) reportsLog.pop();

  const nb = document.getElementById('notifBadge');
  if (nb) nb.innerText = reportsLog.length;
  const nbm = document.getElementById('notifBadgeMini');
  if (nbm) nbm.innerText = reportsLog.length;
  const rc = document.getElementById('repCountTab');
  if (rc) rc.innerText = reportsLog.length;
  if (document.getElementById('ceoOverlay')?.classList.contains('is-open')) renderReports();
}

function showToast(msg) {
  const ceoOpen = document.getElementById('ceoOverlay')?.classList.contains('is-open');
  if (!ceoOpen) return; // Không hiện thông báo ngoài màn hình 3D

  const el = document.getElementById('toast');
  if (!el) return;
  el.innerHTML = msg;
  el.classList.add('is-open');
  clearTimeout(el._t);
  el._t = setTimeout(() => { el.classList.remove('is-open'); }, 4000);
}

window.toggleControlPanel = (open) => {
  const panel = document.getElementById('transferPanel');
  const launcher = document.getElementById('panelLauncher');
  if (!panel || !launcher) return;
  const nextOpen = typeof open === 'boolean' ? open : !panel.classList.contains('is-open');
  panel.classList.toggle('is-open', nextOpen);
  launcher.classList.toggle('visible', !nextOpen);
};

let officialDatabaseStories = [];

function updateMiniStats() {
  const w = EMPLOYEES.filter(e => e.status === 'working').length;
  document.getElementById('stWorking').innerText = w;
  document.getElementById('stOther').innerText = EMPLOYEES.length - w;
  document.getElementById('stPublished').innerText = officialDatabaseStories.length;
  document.getElementById('stPenalties').innerText = penaltiesLog.length;
  document.getElementById('penCountTab').innerText = penaltiesLog.length;
  const dbBadge = document.getElementById('dbCountTab');
  if (dbBadge) dbBadge.innerText = officialDatabaseStories.length;

  agentList.forEach(a => {
    a.statusDot.material = STATUS_DOT_MATS[a.emp.status] || STATUS_DOT_MATS.working;
    const isFixedGround = a.room.id === 'security' || a.room.id === 'garage_security';
    const inDissolvedRoom = !isFixedGround && (
      (floorViewMode !== 'all' && floorViewMode !== `floor${a.room.floor}`) ||
      (a.room.floor === 2 && !showFloor2)
    );
    const vis = a.emp.status !== 'fired' && a.shiftState !== 'at_home' && (!inDissolvedRoom || a.state !== 'sitting');
    a.g.visible = vis;
  });
}

function sendDigitalDocument(fromId, toId, docName, colorHex = 0x00d2ff) {
  const a = agentMap[fromId], b = agentMap[toId];
  if (!a || !b || fromId === toId) return;

  const start = a.pcPos.clone();
  const end = b.pcPos.clone();
  const mid = start.clone().lerp(end, 0.5);
  mid.y = Math.max(start.y, end.y) + 3.0;

  const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
  const tubeGeo = new THREE.TubeGeometry(curve, 36, 0.032, 6, false);
  const tubeMat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.72 });
  const lineMesh = new THREE.Mesh(tubeGeo, tubeMat);
  scene.add(lineMesh);

  const packetMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const packet = new THREE.Mesh(sharedPacketGeo, packetMat);
  const haloMat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.9 });
  const halo = new THREE.Mesh(sharedHaloGeo, haloMat);
  packet.add(halo);
  scene.add(packet);

  const trails = [];
  for (let i = 0; i < 4; i++) {
    const tm = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.7 - i * 0.15 });
    const tr = new THREE.Mesh(sharedTrailGeo, tm);
    scene.add(tr);
    trails.push({ mesh: tr, mat: tm, offset: (i + 1) * 0.045 });
  }

  a.screenMat.color.setHex(0xfacc15);
  b.screenMat.color.setHex(0x4ade80);
  setTimeout(() => { a.screenMat.color.setHex(0xffffff); b.screenMat.color.setHex(0xffffff); }, 1800);

  saySpeech(a, `Mình gửi file ${docName} qua máy tính cho ${b.emp.name.split(' ').slice(-1)[0]} nhé!`, 3.6, '#38bdf8');
  setTimeout(() => saySpeech(b, `Đã nhận ${docName} trên máy tính, mình xử lý ngay!`, 3.6, '#4ade80'), 1400);

  activeLines.push({ curve, lineMesh, tubeMat, packet, packetMat, halo, haloMat, trails, t: 0, life: 5.5 });
  addLog(`💻 <b>${escapeHtml(a.emp.name)}</b> ➔ <b>${escapeHtml(b.emp.name)}</b>: gửi <i>${escapeHtml(docName)}</i> qua máy tính.`);
}

function getRoomDoorInsidePoint(room, y) {
  if (!room || room.id === 'security') return new THREE.Vector3(-9.8, 0, 20.2);
  if (room.id === 'garage_security') return new THREE.Vector3(GARAGE_BOOTH_X, 0, GARAGE_BOOTH_Z);
  const doorZ = isNorthRoom(room) ? room.z + room.d / 2 - 0.85 : room.z - room.d / 2 + 0.85;
  return new THREE.Vector3(room.x, y, doorZ);
}

function getRoomDoorCorridorPoint(room, y) {
  if (!room || room.id === 'security') return new THREE.Vector3(-8.1, 0, 20.2);
  if (room.id === 'garage_security') return new THREE.Vector3(GARAGE_BOOTH_X - 1.5, 0, GARAGE_BOOTH_Z);
  return new THREE.Vector3(room.x, y, HQ_OZ);
}

function walkAndDeliver(fromId, toId, docName) {
  const a = agentMap[fromId], b = agentMap[toId];
  if (!a || !b || fromId === toId || a.state !== 'sitting' || a.emp.status === 'fired') return;

  const y1 = a.homePos.y, y2 = b.homePos.y;
  const pts = [];
  if (a.room.id === b.room.id && a.room.floor === b.room.floor) {
    pts.push(
      { pos: new THREE.Vector3(a.homePos.x, y1, a.homePos.z + (a.homeRot === 0 ? 0.9 : -0.9)) },
      { pos: new THREE.Vector3(b.homePos.x, y2, b.homePos.z + (b.homeRot === 0 ? 1.15 : -1.15)) }
    );
  } else {
    pts.push(
      { pos: getRoomDoorInsidePoint(a.room, y1) },
      { pos: getRoomDoorCorridorPoint(a.room, y1) }
    );
    if (a.room.floor !== b.room.floor) {
      pts.push(...buildElevatorOrStairSteps(a.room.floor, b.room.floor, a.emp.id % 3 !== 0, a.emp.id));
    }
    pts.push(
      { pos: getRoomDoorCorridorPoint(b.room, y2) },
      { pos: getRoomDoorInsidePoint(b.room, y2) },
      { pos: new THREE.Vector3(b.homePos.x, y2, b.homePos.z + (b.homeRot === 0 ? 1.15 : -1.15)) }
    );
  }

  a.path = pts;
  a.pathIdx = 0;
  a.state = 'walking_to';
  a.docFolder.visible = true;
  a.deliverTarget = b;
  a.deliverDoc = docName;
  saySpeech(a, `Mình mang bản thảo ${docName} sang giao cho ${b.emp.name.split(' ').slice(-1)[0]} đây!`, 3.5, '#fbbf24');
  addLog(`🚶 <b>${escapeHtml(a.emp.name)}</b> đi sang phòng <b>${escapeHtml(b.emp.name)}</b> giao <i>${escapeHtml(docName)}</i>.`, 'walk');
}

function buildReturnPath(a) {
  const y1 = a.deliverTarget.homePos.y;
  const y2 = a.homePos.y;
  if (a.room.id === a.deliverTarget.room.id && a.room.floor === a.deliverTarget.room.floor) {
    return [{ pos: a.homePos.clone() }];
  }
  const pts = [
    { pos: getRoomDoorInsidePoint(a.deliverTarget.room, y1) },
    { pos: getRoomDoorCorridorPoint(a.deliverTarget.room, y1) }
  ];
  if (a.room.floor !== a.deliverTarget.room.floor) {
    pts.push(...buildElevatorOrStairSteps(a.deliverTarget.room.floor, a.room.floor, a.emp.id % 3 !== 0, a.emp.id));
  }
  pts.push(
    { pos: getRoomDoorCorridorPoint(a.room, y2) },
    { pos: getRoomDoorInsidePoint(a.room, y2) },
    { pos: a.homePos.clone() }
  );
  return pts;
}

function startOralDialogue(fromId, toId, customLine = '') {
  const a = agentMap[fromId], b = agentMap[toId];
  if (!a || !b || fromId === toId) return;

  const line1 = customLine || `Chào ${b.emp.name.split(' ').slice(-1)[0]}, tiến độ truyện ngắn hôm nay thế nào?`;
  const line2 = `Rất tốt! Bản thảo đã sẵn sàng bàn giao và kiểm duyệt đúng hạn.`;

  saySpeech(a, line1, 4.2, '#f472b6');
  setTimeout(() => saySpeech(b, line2, 4.2, '#4ade80'), 1600);
  addLog(`🗣️ <b>${escapeHtml(a.emp.name)}</b> nói với <b>${escapeHtml(b.emp.name)}</b>: <i>"${escapeHtml(line1)}"</i>`, 'talk');
}

// =========================================================================
// 8. KỊCH BẢN VIẾT TRUYỆN NGẮN 6 BƯỚC & KỶ LUẬT 5 CẤP ĐỘ
// =========================================================================
window.createNewStory = () => {
  const titleEl = document.getElementById('newStoryTitle');
  const title = titleEl.value.trim();
  const genre = document.getElementById('newStoryGenre').value;
  if (!title) return showToast('⚠️ Vui lòng nhập tên truyện ngắn cần sản xuất!');

  const nowTs = Date.now();
  const id = `TN-2026-${String(storyCounter++).padStart(2, '0')}`;
  const newSt = {
    id, title, genre, stage: 0, status: 'in_progress', publishedPlatforms: [], content: {}, revisions: 0,
    authorName: 'Đào Anh Tuấn',
    createdAt: nowTs,
    stageStartedAt: nowTs,
    stageDurationMs: typeof getStageDurationMs === 'function' ? getStageDurationMs(0) : 9000,
    history: [`${nowTime()} – TGĐ Trần Đức Anh khởi tạo dự án "${title}" (${genre}) và giao xuống Phòng Ý tưởng (Đào Anh Tuấn).`]
  };
  generateStageRealWork(newSt, 0);
  STORIES.unshift(newSt);
  titleEl.value = '';
  sendDigitalDocument(1, 10, `${id}_Brief.docx`, 0xfbbf24);
  addReport({ from: 'TGĐ Trần Đức Anh', roomId: 'ceo', text: `Khởi tạo truyện mới ${id}: "${title}" và triệu tập họp tại Hội trường Lớn.` });
  triggerHallMeeting(title, genre);
  renderStories();
  savePersistedStoriesState(storyCounter, STORIES);
  showToast(`🏛️ Đã tạo <b>${id}</b> & triệu tập họp triển khai tại <b>Hội trường Lớn</b>!`);
};

window.advanceStoryStage = (storyId) => {
  const st = STORIES.find(s => s.id === storyId);
  if (!st || st.stage >= 4) return;
  const cur = WORKFLOW_STAGES[st.stage];
  const next = WORKFLOW_STAGES[st.stage + 1];
  generateStageRealWork(st, st.stage);
  st.stage += 1;
  st.stageStartedAt = Date.now();
  st.stageDurationMs = typeof getStageDurationMs === 'function' ? getStageDurationMs(st.stage) : 9000;
  st.history.unshift(`${nowTime()} – ${cur.owner} hoàn tất [${cur.doc}] và bàn giao sang ${next.label} (${next.owner}).`);

  walkAndDeliver(cur.empId, next.empId, cur.doc);
  addReport({ from: cur.owner, roomId: cur.room, text: `[${st.id}] Đã bàn giao ${cur.doc} sang ${next.label} (${next.owner}).`, type: 'done' });
  renderStories();
  savePersistedStoriesState(storyCounter, STORIES);
  showToast(`📄 <b>${st.id}</b> đã chuyển sang bước <b>${next.label}</b>!`);
};

window.deputyReview = (storyId, approved) => {
  const st = STORIES.find(s => s.id === storyId);
  if (!st) return;
  if (approved) {
    st.stage = 5;
    st.stageStartedAt = Date.now();
    st.history.unshift(`${nowTime()} – ✅ Phó TGĐ Vũ Tuấn Minh ĐÃ KIỂM DUYỆT ĐẠT CHUẨN và trình lên TGĐ Trần Đức Anh.`);
    walkAndDeliver(2, 1, `HoSoDuyet_${st.id}.pdf`);
    addReport({ from: 'Vũ Tuấn Minh (Phó TGĐ)', roomId: 'deputy', text: `[${st.id}] "${st.title}" đã qua kiểm duyệt Cấp 1. Kính trình TGĐ Trần Đức Anh quyết định ĐĂNG hoặc KHÔNG ĐĂNG!`, type: 'done' });
    showToast(`✅ Vũ Tuấn Minh đã duyệt <b>${st.id}</b> và mang hồ sơ sang phòng Trần Đức Anh!`);
  } else {
    st.stage = 2;
    st.stageStartedAt = Date.now();
    st.stageDurationMs = typeof getStageDurationMs === 'function' ? getStageDurationMs(2) : 11000;
    st.history.unshift(`${nowTime()} – ↩️ Phó TGĐ Vũ Tuấn Minh KHÔNG DUYỆT, trả về Phòng Biên tập (Đặng Trịnh Hải Nam) hiệu chỉnh lại.`);
    sendDigitalDocument(2, 19, `TraSua_${st.id}.docx`, 0xef4444);
    addReport({ from: 'Vũ Tuấn Minh (Phó TGĐ)', roomId: 'deputy', text: `[${st.id}] Chưa đạt yêu cầu kiểm duyệt, trả về Phòng Biên tập sửa gấp!`, type: 'urgent' });
    showToast(`↩️ Đã trả bản thảo <b>${st.id}</b> về Phòng Biên tập sửa lại!`);
  }
  renderStories();
  savePersistedStoriesState(storyCounter, STORIES);
};

window.retryVideoRender = async (id) => {
  const story = STORIES.find(item => item.id === id);
  if (!story || story.status !== 'render_failed') return;
  const previous = { ...story };
  Object.assign(story, { status: 'in_progress', stage: 3, renderAttempts: 0, nextRetryAt: 0, renderError: '' });
  const result = await savePersistedStoriesState(storyCounter, STORIES);
  if (!result.ok) {
    Object.assign(story, previous);
    return showToast('Không lưu được yêu cầu. Vui lòng đăng nhập CEO.');
  }
  renderStories();
};

window.archiveManualVideo = async (id) => {
  const story = STORIES.find(item => item.id === id);
  if (!story || story.status !== 'ready_manual') return;
  story.status = 'archived';
  const result = await savePersistedStoriesState(storyCounter, STORIES);
  if (!result.ok) {
    story.status = 'ready_manual';
    return showToast('Không lưu được hồ sơ. Vui lòng đăng nhập CEO và thử lại.');
  }
  renderStories();
  showToast('Đã lưu hồ sơ vào kho.');
};

window.ceoFinalDecision = async (storyId, publish) => {
  const st = STORIES.find(s => s.id === storyId);
  if (!st) return;
  if (publish) {
    const check = await fetch(`/api/videos/download/${encodeURIComponent(st.id)}`, { method: 'HEAD', cache: 'no-store' }).catch(() => null);
    if (!check?.ok) return showToast('Video MP4 chưa sẵn sàng. Vui lòng đợi hệ thống dựng video.');
    st.status = 'ready_manual';
    st.manualReadyAt = Date.now();
    st.history = Array.isArray(st.history) ? st.history : [];
    st.history.unshift(`${nowTime()} – Đã duyệt để tải xuống và đăng thủ công.`);
    const saved = await savePersistedStoriesState(storyCounter, STORIES);
    if (!saved.ok) {
      st.status = 'in_progress';
      return showToast('Không lưu được quyết định. Vui lòng thử lại.');
    }
    addReport({ from: 'CEO', roomId: 'ceo', text: `[${st.id}] Video sẵn sàng tải xuống.`, type: 'done' });
    showToast('Video đã sẵn sàng tải về máy.');
  } else {
    st.status = 'archived';
    st.history.unshift(`${nowTime()} – 🛑 TGĐ TRẦN ĐỨC ANH QUYẾT ĐỊNH KHÔNG ĐĂNG (Lưu kho dự phòng).`);
    saySpeech(agentMap[1], `Truyện ${st.id} tạm chưa đăng, chuyển lưu kho bảo mật nhé.`, 4.5, '#f87171');
    sendDigitalDocument(1, 16, `LUU_KHO_${st.id}.zip`, 0xef4444);
    await savePersistedStoriesState(storyCounter, STORIES);
    addReport({ from: 'TGĐ Trần Đức Anh', roomId: 'ceo', text: `Quyết định KHÔNG ĐĂNG [${st.id}] "${st.title}" – Chuyển lưu kho mật.`, type: 'urgent' });
    showToast(`🛑 Đã từ chối xuất bản và lưu kho <b>${st.id}</b>.`);
  }
  updateMiniStats();
  renderStories();
};

function renderStories() {
  const box = document.getElementById('storyList');
  if (!box) return;
  const readyForCeo = STORIES.filter(s => s.status === 'in_progress' && s.stage === 5).length;
  const inWork = STORIES.filter(s => s.status === 'in_progress' && s.stage < 5).length;
  const donePub = officialDatabaseStories.length + STORIES.filter(s => s.status === 'published').length;
  const summaryBanner = `
    <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:12px;padding:10px 14px;border-radius:12px;background:rgba(15,23,42,0.8);border:1px solid rgba(56,189,248,0.3);font-size:12px;align-items:center;justify-content:space-between;">
      <div>🤖 <b>Chế độ Tự chủ 100%:</b> Nhân viên đang tự sản xuất <b>${inWork}</b> bản thảo • 👑 Chờ CEO duyệt đăng: <b style="color:#fbbf24;">${readyForCeo}</b> • 📁 Hồ sơ xuất bản trước đây: <b style="color:#4ade80;">${donePub}</b></div>
      <div style="color:#94a3b8;">TGĐ chỉ cần xem kết quả hoàn thành &amp; quyết định Đăng hoặc Không đăng</div>
    </div>`;

  const orderedStories = [...STORIES].sort((a, b) => {
    const score = s => (s.status === 'in_progress' && s.stage === 5) ? 0 : (s.status === 'in_progress' ? 1 : 2);
    return score(a) - score(b);
  });

  box.innerHTML = summaryBanner + orderedStories.map(st => {
    const stepsHtml = WORKFLOW_STAGES.map(w => {
      let cls = '';
      if (st.status === 'published' || w.step < st.stage) cls = 'done';
      else if (w.step === st.stage) cls = w.step === 5 ? 'ceo-wait' : 'current';
      return `<div class="pipe-step ${cls}">
        <div class="st-num">${cls === 'done' ? '✓ ' : ''}${w.label}</div>
        <div class="st-name">${w.owner}</div>
        <div class="st-owner">${w.doc}</div>
      </div>`;
    }).join('');

    let actionHtml = '';
    if (st.status === 'render_failed') {
      actionHtml = `<div style="color:#fca5a5;">Dựng video thất bại sau 3 lần. ${escapeHtml(st.renderError || '')}</div>
        <button class="btn" onclick="retryVideoRender('${escapeHtml(st.id)}')">Thử dựng lại</button>`;
    } else if (st.status === 'ready_manual') {
      actionHtml = `<a class="btn btn-ceo" href="/api/videos/download/${encodeURIComponent(st.id)}" download>⬇ Tải MP4 để đăng thủ công</a> <button class="btn" onclick="archiveManualVideo('${escapeHtml(st.id)}')">Lưu kho</button>`;
    } else if (st.status === 'published') {
      actionHtml = `<div style="color:#4ade80;font-weight:700;font-size:12.5px;">✅ ĐÃ XUẤT BẢN CHÍNH THỨC TRÊN: ${st.publishedPlatforms.map(escapeHtml).join(' • ')}</div>`;
    } else if (st.status === 'archived') {
      actionHtml = `<div style="color:#f87171;font-weight:700;font-size:12.5px;">🛑 KHÔNG ĐĂNG – ĐÃ LƯU KHO DỰ PHÒNG THEO LỆNH TGĐ TRẦN ĐỨC ANH</div>`;
    } else if (st.stage < 4) {
      const cur = WORKFLOW_STAGES[st.stage];
      const next = WORKFLOW_STAGES[st.stage + 1];
      const dur = st.stageDurationMs || (typeof getStageDurationMs === 'function' ? getStageDurationMs(st.stage) : 10000);
      const elapsed = st.stageStartedAt ? Math.max(0, Date.now() - st.stageStartedAt) : 0;
      const pct = Math.min(99, Math.round((elapsed / dur) * 100));
      const remSec = Math.max(1, Math.ceil((dur - elapsed) / 1000));
      actionHtml = `<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
        <div style="flex:1;min-width:240px;">
          <span style="font-size:12px;color:#cbd5e1;">Đang xử lý tại <b>${cur.label}</b> (${cur.owner}) • Tài liệu: <b>${cur.doc}</b> • <span style="color:#38bdf8;font-weight:700;">⏳ ${pct}% (còn ~${remSec}s)</span></span>
          <div style="margin-top:5px;height:5px;background:rgba(148,163,184,0.22);border-radius:99px;overflow:hidden;"><div style="width:${pct}%;height:100%;background:linear-gradient(90deg,#38bdf8,#818cf8);transition:width .4s;"></div></div>
        </div>
        <button class="btn active" onclick="advanceStoryStage('${escapeHtml(st.id)}')">📤 Hoàn tất &amp; Đi giao sang ${next.label} →</button>
      </div>`;
    } else if (st.stage === 4) {
      actionHtml = `<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
        <span style="font-size:12.5px;color:#c7d2fe;">🔍 <b>CẤP KIỂM DUYỆT 1 (PHÓ TGĐ VŨ TUẤN MINH):</b> Bắt buộc kiểm duyệt trước khi trình lên Trần Đức Anh.</span>
        <div style="display:flex;gap:8px;">
          <button class="btn active" style="background:#15803d;border-color:#4ade80;" onclick="deputyReview('${escapeHtml(st.id)}', true)">✅ Vũ Tuấn Minh Duyệt &amp; Trình CEO</button>
          <button class="btn btn-danger" onclick="deputyReview('${escapeHtml(st.id)}', false)">↩️ Trả về Biên tập sửa</button>
        </div>
      </div>`;
    } else if (st.stage === 5) {
      actionHtml = `<div style="font-size:13px;color:#fde68a;">Duyệt video để tải xuống và tự đăng lên nền tảng bạn chọn.</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="btn btn-ceo" onclick="ceoFinalDecision('${escapeHtml(st.id)}', true)">Duyệt để tải video</button>
          <button class="btn btn-danger" onclick="ceoFinalDecision('${escapeHtml(st.id)}', false)">Lưu kho</button>
        </div>`;
    }

    return `<div class="story-card">
      <div class="story-head">
        <div>
          <div class="story-title">${escapeHtml(st.id)} – ${escapeHtml(st.title)}</div>
          <div class="story-meta">Thể loại: ${escapeHtml(st.genre)}${st.authorName ? ` • Tác giả: ${escapeHtml(st.authorName)}` : ''}</div>
          ${st.hook ? `<div style="font-size:11.5px;color:#93c5fd;margin-top:3px;font-style:italic;">🎣 "${escapeHtml(st.hook)}"</div>` : ''}
        </div>
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          ${st.stage >= 3 ? `<button class="btn btn-ceo" style="padding:5px 12px;font-size:11.5px;" onclick="playStoryVideoDirect('${escapeHtml(st.id)}')">▶️ Bắt đầu phát Video</button>` : ''}
          <button class="btn active" style="padding:5px 11px;font-size:11.5px;" onclick="openStoryReader('${escapeHtml(st.id)}')">📖 Xem Bản thảo</button>
          <button class="btn" style="padding:5px 11px;font-size:11.5px;border-color:rgba(248,113,113,0.45);color:#fca5a5;" onclick="exportStoryPdfById('${escapeHtml(st.id)}')">📄 Xuất PDF (/docs)</button>
          <span class="pill ${st.status === 'published' ? 'working' : st.status === 'archived' ? 'suspended' : 'warned'}">
            ${st.status === 'published' ? 'Đã xuất bản' : st.status === 'render_failed' ? 'Dựng video lỗi' : st.status === 'ready_manual' ? 'Sẵn sàng tải' : st.status === 'archived' ? 'Không đăng / Lưu kho' : 'Đang sản xuất'}
          </span>
        </div>
      </div>
      <div class="pipeline">${stepsHtml}</div>
      <div class="story-action-bar">
        ${actionHtml}
        ${st.editedVideoReady ? (st.renderRebuildStatus === 'running'
          ? '<div>Đang dựng lại hình ảnh video...</div>'
          : `<button class="btn" onclick="rebuildStoryVideo('${escapeHtml(st.id)}')">Dựng lại hình ảnh</button>${st.renderRebuildStatus === 'failed' ? '<span> Dựng lại thất bại, có thể thử lại.</span>' : ''}`) : ''}
        <div class="story-history"><b>Nhật ký bàn giao gần nhất:</b><br>${st.history.slice(0, 3).map(escapeHtml).join('<br>')}</div>
      </div>
    </div>`;
  }).join('');
}

function formatDateVN(ts) {
  if (!ts) return '—';
  try {
    return new Date(ts).toLocaleString('vi-VN', { hour12: false });
  } catch (_) {
    return String(ts);
  }
}

function formatDurationVN(ms) {
  const sec = Math.max(1, Math.round((Number(ms) || 0) / 1000));
  if (sec < 60) return `${sec} giây`;
  const min = Math.floor(sec / 60);
  const remS = sec % 60;
  if (min < 60) return `${min} phút ${remS} giây`;
  const hr = Math.floor(min / 60);
  const remM = min % 60;
  return `${hr} giờ ${remM} phút`;
}

function triggerDirectDownload(url, filename) {
  const sep = url.includes('?') ? '&' : '?';
  const a = document.createElement('a');
  a.href = `${url}${sep}t=${Date.now()}`;
  a.download = filename;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  setTimeout(() => a.remove(), 400);
}

window.exportStoryPdfById = async (storyId) => {
  const st = STORIES.find(s => s.id === storyId) || officialDatabaseStories.find(s => s.id === storyId);
  if (!st) return showToast('⚠️ Không tìm thấy bản thảo truyện!');
  if (activeReaderStoryId === st.id) {
    const draftEl = document.getElementById('readerDraftInput');
    if (draftEl && draftEl.value.trim() && !/^Phòng Sáng tác chưa viết xong bản thảo/i.test(draftEl.value.trim())) {
      if (!st.content) st.content = {};
      st.content.draft = draftEl.value;
    }
  }
  if (!st.content?.outline) generateStageRealWork(st, 0);
  if (!st.content?.draft) generateStageRealWork(st, 1);
  if (!st.content?.qaReport && st.stage >= 2) generateStageRealWork(st, 2);
  if (!st.content?.mediaPlan && st.stage >= 3) generateStageRealWork(st, 3);
  const pdfBtn = document.getElementById('exportReaderPdfBtn');
  if (pdfBtn) pdfBtn.disabled = true;
  showToast(`⏳ Đang xuất & tải PDF cho <b>${escapeHtml(st.id)}</b>...`);
  try {
    const res = await exportStoryDraftToPdf(st);
    if (res && res.ok && (res.downloadUrl || res.url)) {
      const dlUrl = res.downloadUrl || `${res.url}?download=1`;
      const fname = res.fileName || `${st.id}.pdf`;
      st.pdfUrl = res.url;
      st.pdfDownloadUrl = dlUrl;
      st.pdfFileName = fname;
      savePersistedStoriesState(storyCounter, STORIES);
      renderDatabaseList();
      triggerDirectDownload(dlUrl, fname);
      addLog(`📄 Xuất & tải PDF thành công <b>${escapeHtml(fname)}</b> (${Math.round((res.size || 0) / 1024)} KB) từ thư mục <code>/docs</code>.`);
      showToast(`✅ Đã tải PDF: <b>${escapeHtml(fname)}</b> → <a href="${escapeHtml(res.url)}" target="_blank" style="color:#fde68a;text-decoration:underline;">Xem trước</a>`);
    } else {
      showToast(`❌ Lỗi xuất PDF: ${escapeHtml(res?.error || 'Không kết nối được server')}`);
    }
  } finally {
    if (pdfBtn) pdfBtn.disabled = false;
  }
};

function renderDatabaseList() {
  const box = document.getElementById('databaseList');
  if (!box) return;
  const dbBadge = document.getElementById('dbCountTab');
  if (dbBadge) dbBadge.innerText = officialDatabaseStories.length;
  const pubStat = document.getElementById('stPublished');
  if (pubStat) pubStat.innerText = officialDatabaseStories.length;

  if (!officialDatabaseStories.length) {
    box.innerHTML = `<div style="padding:18px;border-radius:12px;background:rgba(15,23,42,0.75);border:1px dashed rgba(56,189,248,0.35);color:#94a3b8;font-size:12.5px;text-align:center;">
      🗄️ Chưa có truyện nào được CEO Trần Đức Anh phê duyệt xuất bản vào Cơ sở dữ liệu chính thức.<br>
      Hãy vào tab <b>Sản xuất truyện</b> và bấm <b>🚀 ĐỒNG Ý ĐĂNG</b> ở bước CEO duyệt cuối để chuyển truyện vào kho chính thức.
    </div>`;
    return;
  }

  box.innerHTML = officialDatabaseStories.map(st => {
    const prodDate = st.createdAtVN || formatDateVN(st.createdAt);
    const pubDate = st.publishedAtVN || formatDateVN(st.publishedAt);
    const durText = st.productionDurationText || formatDurationVN(st.productionDurationMs || ((st.publishedAt || Date.now()) - (st.createdAt || Date.now())));
    const plats = (st.publishedPlatforms || []).map(escapeHtml).join(' • ') || '—';
    const views = st.monetization?.totalViews ? `${Number(st.monetization.totalViews).toLocaleString('vi-VN')} lượt xem` : 'Đang thống kê';
    const rev = st.monetization?.totalRevenue ? `${Number(st.monetization.totalRevenue).toLocaleString('vi-VN')} đ` : '—';
    return `<div class="story-card" style="border-color:rgba(74,222,128,0.35);">
      <div class="story-head">
        <div>
          <div class="story-title">🗄️ ${escapeHtml(st.id)} – ${escapeHtml(st.title)}</div>
          <div class="story-meta">Thể loại: ${escapeHtml(st.genre)} • Tác giả: ${escapeHtml(st.authorName || 'Phòng Ý tưởng & Sáng tác')}</div>
          ${st.hook ? `<div style="font-size:11.5px;color:#93c5fd;margin-top:3px;font-style:italic;">🎣 "${escapeHtml(st.hook)}"</div>` : ''}
        </div>
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <button class="btn btn-ceo" style="padding:5px 12px;font-size:11.5px;" onclick="playStoryVideoDirect('${escapeHtml(st.id)}')">▶️ Phát lại Video</button>
          <button class="btn active" style="padding:5px 11px;font-size:11.5px;" onclick="openStoryReader('${escapeHtml(st.id)}')">📖 Xem Bản thảo</button>
          <button class="btn" style="padding:5px 11px;font-size:11.5px;border-color:rgba(248,113,113,0.45);color:#fca5a5;" onclick="exportStoryPdfById('${escapeHtml(st.id)}')">📄 Xuất PDF (/docs)</button>
          ${st.pdfUrl ? `<a class="btn" href="${escapeHtml(st.pdfDownloadUrl || `${st.pdfUrl}?download=1`)}" download="${escapeHtml(st.pdfFileName || `${st.id}.pdf`)}" style="padding:5px 10px;font-size:11.5px;text-decoration:none;border-color:rgba(74,222,128,0.45);color:#86efac;">⬇️ Tải PDF</a>` : ''}
        </div>
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:8px;margin-top:10px;padding:10px 12px;border-radius:10px;background:rgba(15,23,42,0.75);font-size:12px;">
        <div>📅 <b>Ngày sản xuất:</b><br><span style="color:#cbd5e1;">${escapeHtml(prodDate)}</span></div>
        <div>⏱️ <b>Thời lượng sản xuất:</b><br><span style="color:#38bdf8;font-weight:700;">${escapeHtml(durText)}</span></div>
        <div>🚀 <b>Ngày đăng xuất bản:</b><br><span style="color:#4ade80;font-weight:700;">${escapeHtml(pubDate)}</span></div>
        <div>🌐 <b>Nền tảng &amp; Hiệu quả:</b><br><span style="color:#fde68a;">${plats}</span> • ${escapeHtml(views)} (${escapeHtml(rev)})</div>
      </div>
    </div>`;
  }).join('');
}

window.refreshOfficialDatabase = async () => {
  const res = await fetchOfficialDatabase();
  if (res && res.ok && Array.isArray(res.database)) {
    officialDatabaseStories = res.database;
  }
  renderDatabaseList();
  updateMiniStats();
};

// Kỷ luật 5 cấp độ
function initPenaltySelectors() {
  const sel = document.getElementById('penEmp');
  if (!sel) return;
  sel.innerHTML = EMPLOYEES.filter(e => e.id !== 1).map(e =>
    `<option value="${e.id}">${e.name} – ${roomMap[e.room].name} (KPI: ${e.kpiScore} | Lỗi: ${e.violations})</option>`
  ).join('');
  window.previewPenaltyEscalation();
}

window.previewPenaltyEscalation = () => {
  const id = Number(document.getElementById('penEmp')?.value);
  const emp = EMPLOYEES.find(e => e.id === id);
  const hint = document.getElementById('escalationHint');
  const lvSel = document.getElementById('penLevel');
  if (!emp || !hint) return;
  if (emp.violations > 0) {
    const suggested = Math.min(5, emp.violations + 1);
    lvSel.value = String(suggested);
    hint.style.display = 'block';
    hint.innerHTML = `⚠️ <b>Cảnh báo tái phạm:</b> ${emp.name} đã có <b>${emp.violations} lần vi phạm</b> (KPI: ${emp.kpiScore}/100). Hệ thống tự động đề xuất nâng lên <b>Cấp ${suggested}</b>!`;
  } else {
    hint.style.display = 'none';
  }
};

window.executePenalty = () => {
  const id = Number(document.getElementById('penEmp').value);
  const level = Number(document.getElementById('penLevel').value);
  const reason = document.getElementById('penReason').value.trim();
  const emp = EMPLOYEES.find(e => e.id === id);
  if (!emp) return;
  if (!reason) return showToast('⚠️ Vui lòng nhập lý do vi phạm cụ thể!');

  const rule = PENALTY_RULES[level];
  emp.violations += 1;
  emp.kpiScore = Math.max(0, emp.kpiScore - rule.kpiCut);
  emp.status = rule.status;

  const ag = agentMap[id];
  if (ag) {
    ag.taskText = `[KỶ LUẬT CẤP ${level}]: ${reason}`;
    saySpeech(ag, `Em xin nhận lỗi vi phạm (${rule.name}) và sẽ khắc phục ngay!`, 4.5, '#ef4444');
  }
  sendDigitalDocument(1, id, `QUYET_DINH_KY_LUAT_CAP_${level}.pdf`, 0xef4444);

  penaltiesLog.unshift({
    time: nowTime(),
    empName: emp.name,
    deptName: roomMap[emp.room].name,
    ruleName: rule.name,
    action: rule.action,
    reason,
    kpiLeft: emp.kpiScore
  });

  addReport({
    from: `KỶ LUẬT CẤP ${level} – TGĐ Trần Đức Anh`,
    roomId: 'ceo',
    text: `Xử phạt ${emp.name} (${roomMap[emp.room].name}): ${rule.name}. Lý do: "${reason}". ${rule.action}`,
    type: 'urgent'
  });

  document.getElementById('penReason').value = '';
  updateMiniStats();
  initPenaltySelectors();
  renderPenaltyFeed();
  renderStaffTable();
  showToast(`⚖️ Đã thi hành <b>${rule.name}</b> đối với <b>${emp.name}</b>!`);
};

window.pardonSelectedEmployee = () => {
  const id = Number(document.getElementById('penEmp').value);
  const emp = EMPLOYEES.find(e => e.id === id);
  if (!emp) return;
  emp.status = 'working';
  emp.kpiScore = Math.min(100, emp.kpiScore + 20);
  const ag = agentMap[id];
  if (ag) {
    ag.taskText = `Được TGĐ Trần Đức Anh khôi phục vị trí làm việc.`;
    saySpeech(ag, `Cảm ơn sếp Trần Đức Anh đã khôi phục vị trí làm việc!`, 4.0, '#4ade80');
  }
  addReport({ from: 'TGĐ Trần Đức Anh', roomId: 'ceo', text: `Ân xá và khôi phục trạng thái làm việc cho ${emp.name}.`, type: 'done' });
  updateMiniStats();
  initPenaltySelectors();
  renderStaffTable();
  showToast(`🕊️ Đã khôi phục vị trí làm việc cho <b>${emp.name}</b>!`);
};

function renderPenaltyFeed() {
  const box = document.getElementById('penaltyFeed');
  if (!box) return;
  if (penaltiesLog.length === 0) {
    box.innerHTML = `<div style="color:#94a3b8;font-size:12px;padding:14px;background:#111c33;border-radius:10px;">Chưa có quyết định xử phạt nào. Toàn bộ nhân sự đang tuân thủ tốt nội quy.</div>`;
    return;
  }
  box.innerHTML = penaltiesLog.map(p => `
    <div class="report-item urgent">
      <div class="report-head">
        <strong>⚖️ ${escapeHtml(p.empName)} (${escapeHtml(p.deptName)}) – ${escapeHtml(p.ruleName)}</strong>
        <span>${p.time} • KPI còn: ${p.kpiLeft}/100</span>
      </div>
      <div><b>Vi phạm:</b> ${escapeHtml(p.reason)}<br><b>Hình thức phạt:</b> ${escapeHtml(p.action)}</div>
    </div>
  `).join('');
}

// =========================================================================
// 9. GIAO DIỆN ĐIỀU KHIỂN, BẢNG NHÂN SỰ, CAMERA & CEO MODAL
// =========================================================================
const selFrom = document.getElementById('selFrom');
const selTo = document.getElementById('selTo');
EMPLOYEES.forEach(e => {
  const r = roomMap[e.room];
  const optText = `${e.name} (T${r.floor} - ${e.role})`;
  selFrom.innerHTML += `<option value="${e.id}">${optText}</option>`;
  selTo.innerHTML += `<option value="${e.id}">${optText}</option>`;
});
selFrom.value = '10';
selTo.value = '7';

window.manualSendPC = () => {
  sendDigitalDocument(Number(selFrom.value), Number(selTo.value), document.getElementById('docName').value || 'TaiLieu.docx');
};
window.manualWalkDeliver = () => {
  walkAndDeliver(Number(selFrom.value), Number(selTo.value), document.getElementById('docName').value || 'BanThao.docx');
};
window.manualDialogue = () => {
  startOralDialogue(Number(selFrom.value), Number(selTo.value), document.getElementById('docName').value.trim());
};

window.toggleHeaderCollapsed = (forceCollapse) => {
  const shell = document.getElementById('headerShell');
  if (!shell) return;
  const nextCollapsed = typeof forceCollapse === 'boolean' ? forceCollapse : !shell.classList.contains('is-collapsed');
  shell.classList.toggle('is-collapsed', nextCollapsed);
};
window.toggleFloor2 = () => {
  if (droneFlight.active) stopDroneFlight();
  if (floorViewMode === 'floor1') {
    setFloorCutaway('all');
    showToast('🏛️ Đã khôi phục <b>Tầng 2 &amp; Mái</b> hội tụ từ cát bụi!');
  } else {
    setFloorCutaway('floor1');
    showToast('🌪️ Tầng 2 &amp; Mái đang <b>tan thành cát bụi</b> để xem rõ bên trong Tầng 1!');
  }
};

window.resetBuildingView = () => {
  const wasCutaway = floorViewMode !== 'all';
  setFloorCutaway('all');
  const overviewBtn = document.querySelector('#camBar .btn');
  if (overviewBtn) {
    document.querySelectorAll('#camBar .btn').forEach(b => b.classList.remove('active'));
    overviewBtn.classList.add('active');
  }
  moveCameraSmooth([32, 34, 54], [0, 2.5, -2]);
  showToast(wasCutaway
    ? '🏛️ <b>Đã Reset công trình:</b> Các tầng &amp; mái hội tụ nguyên trạng!'
    : '🏛️ Đã đưa góc nhìn về <b>Toàn cảnh công trình</b>!');
};

window.toggleBubbles = () => {
  bubblesEnabled = !bubblesEnabled;
  if (!bubblesEnabled) agentList.forEach(a => { a.bubble.sprite.visible = false; a.speechTimer = 0; });
  const b = document.getElementById('bubbleBtn');
  b.innerText = bubblesEnabled ? '💬 Thoại' : '💬 Tắt thoại';
  b.classList.toggle('active', bubblesEnabled);
};

let autoSim = true;
window.toggleAutoSim = () => {
  autoSim = !autoSim;
  const b = document.getElementById('autoBtn');
  b.innerText = autoSim ? '⚡ Tự động' : '⏸️ Tạm dừng';
  b.classList.toggle('active', autoSim);
};



let realTimeClockEnabled = true;
let fixedEnvironmentHour = null;
function getRealHourNow() {
  const d = new Date();
  return d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600;
}

let simHour = getRealHourNow(); // Đồng bộ thời gian thực tế
let isNight = simHour >= 18.0 || simHour < 6.5;
let nightMix = isNight ? 1 : 0;

function syncTimeButtonUI() {
  const b = document.getElementById('timeBtn');
  if (!b) return;
  if (realTimeClockEnabled) {
    b.innerText = isNight ? '🌙 Đêm (Thực)' : '☀️ Ngày (Thực)';
  } else {
    b.innerText = isNight ? '🌙 Đêm (Thử)' : '☀️ Ngày (Thử)';
  }
  b.classList.toggle('night-mode', isNight);
}
setTimeout(syncTimeButtonUI, 60);

function formatSimClock(h) {
  const hh = Math.floor(h) % 24;
  const mm = Math.floor((h - Math.floor(h)) * 60);
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

window.toggleDayNight = () => {
  fixedEnvironmentHour = null;
  if (realTimeClockEnabled) {
    realTimeClockEnabled = false;
    const goingNight = !isNight;
    simHour = goingNight ? 20.0 : 8.5;
    isNight = goingNight;
  } else {
    realTimeClockEnabled = true;
    simHour = getRealHourNow();
    isNight = simHour >= 18.0 || simHour < 6.5;
  }
  syncTimeButtonUI();
  triggerShiftTransition(!isNight);
  showToast(realTimeClockEnabled
    ? `🕒 Đã đồng bộ lại <b>Thời gian thực (${formatSimClock(simHour)})</b>!`
    : (isNight
      ? '🌙 Đang xem thử <b>Ban Đêm (Giờ Tan Ca)</b> — Bấm lần nữa để về Thời gian thực!'
      : '☀️ Đang xem thử <b>Ban Ngày (Giờ Làm Việc)</b> — Bấm lần nữa để về Thời gian thực!'));
};

window.toggleCCTVPanel = (forceState) => {
  const panel = document.getElementById('cctvPanel');
  if (!panel) return;
  const open = typeof forceState === 'boolean' ? forceState : !panel.classList.contains('is-open');
  panel.classList.toggle('is-open', open);
  const btn = document.getElementById('cctvBtn');
  if (btn) btn.classList.toggle('active', open);
  if (open) renderCCTVList();
};

function renderCCTVList() {
  const box = document.getElementById('cctvCamList');
  if (!box) return;
  box.innerHTML = CCTV_CAMERAS.map(cam => `
    <button class="btn ${activeCCTVCamId === cam.id ? 'active' : ''}" onclick="viewCCTVCamera('${cam.id}')">
      <span>📹 ${cam.label}</span>
    </button>
  `).join('');
}

window.viewCCTVCamera = (camId) => {
  const cam = cctvCamMap[camId];
  if (!cam) return;
  if (droneFlight.active) stopDroneFlight();
  activeCCTVCamId = camId;
  setFloorCutaway(cam.floorMode || 'all');
  moveCameraSmooth(cam.pos, cam.lookAt);
  const hud = document.getElementById('cctvHud');
  const lbl = document.getElementById('cctvHudLabel');
  if (hud) hud.classList.add('is-active');
  if (lbl) lbl.innerText = `CCTV LIVE • ${cam.label.toUpperCase()}`;
  renderCCTVList();
};

window.exitCCTVView = () => {
  activeCCTVCamId = null;
  const hud = document.getElementById('cctvHud');
  if (hud) hud.classList.remove('is-active');
  setFloorCutaway('all');
  moveCameraSmooth([32, 34, 54], [0, 3.2, -2]);
  renderCCTVList();
};

window.setCam = (v, btn) => {
  if (droneFlight.active) stopDroneFlight();
  activeCCTVCamId = null;
  const hud = document.getElementById('cctvHud');
  if (hud) hud.classList.remove('is-active');
  if (btn) {
    document.querySelectorAll('#camBar .btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
  }
  if (v === 'floor1') {
    const switching = floorViewMode !== 'floor1';
    setFloorCutaway('floor1');
    if (switching) showToast('🌪️ Chế độ xem <b>Tầng 1</b>: Tầng 2, 3 &amp; Mái đang tan thành cát bụi!');
  } else if (v === 'floor2' || v === 'ceo') {
    const switching = floorViewMode !== 'floor2';
    setFloorCutaway('floor2');
    if (switching) showToast('🌪️ Chế độ xem <b>Tầng 2</b>: Tầng 1, 3 &amp; Mái đang tan thành cát bụi!');
  } else if (v === 'floor3') {
    const switching = floorViewMode !== 'floor3';
    setFloorCutaway('floor3');
    if (switching) showToast('🌪️ Chế độ xem <b>Tầng 3 Mở rộng</b>: Các tầng dưới &amp; Mái đang tan bụi!');
  } else if (v === 'overview' || v === 'city' || v === 'downtown' || v === 'parking' || v === 'metro') {
    setFloorCutaway('all');
  }
  const views = {
    overview: { p: [36, 32, 62],           t: [0, 5.5, 4] },
    city:     { p: [80, 42, 92],           t: [0, 8.5, 10] },
    downtown: { p: [0, 38, 122],           t: [0, 6, 62] },
    metro:    { p: [28, 22, 68],           t: [0, 6.8, 37.5] },
    floor3:   { p: [0, 27.5, 24 + HQ_OZ],  t: [0, FLOOR3_Y + 0.5, HQ_OZ] },
    floor2:   { p: [0, 23.5, 24 + HQ_OZ],  t: [0, FLOOR2_Y + 0.5, HQ_OZ] },
    floor1:   { p: [0, 19.5, 23.0 + HQ_OZ],t: [0, 1, HQ_OZ] },
    ceo:      { p: [-11.2, 9.5, 2.5 + HQ_OZ], t: [-11.2, FLOOR2_Y + 1, -6.2 + HQ_OZ] },
    security: { p: [-16.0, 9.5, 34],       t: [-11.0, 1.5, 20.2] },
    parking:  { p: [59, 18, -14],          t: [42.0, 1.4, -29.0] },
    backyard: { p: [0, 15, -45],           t: [0, 1, KOI_POND_Z] },
    hall:     { p: [-20.0, 12.5, 6.0],     t: [-34.5, 1.8, HQ_OZ] }
  };
  const targetView = views[v] || views.overview;
  moveCameraSmooth(targetView.p, targetView.t);
};

let clickedAgent = null;
const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();
window.addEventListener('click', (ev) => {
  if (ev.target.tagName !== 'CANVAS') return;
  mouse.x = (ev.clientX / window.innerWidth) * 2 - 1;
  mouse.y = -(ev.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(mouse, camera);

  const physHits = raycaster.intersectObjects(physicsClickableMeshes, false);
  if (physHits.length > 0) {
    const body = physHits[0].object.userData.physicsBody;
    if (body) {
      const dir = raycaster.ray.direction;
      const spd = 8.5;
      body.applyImpulse(dir.x * spd, 6.4, dir.z * spd, (Math.random() - 0.5) * 7, (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 7);
      return;
    }
  }

  const hits = raycaster.intersectObjects(clickableMeshes, true);
  if (hits.length > 0) {
    let obj = hits[0].object;
    while (obj.parent && !obj.userData.empId) obj = obj.parent;
    const a = agentMap[obj.userData.empId];
    if (a) openEmpCard(a);
  }
});

let overtimeEnabled = true;
function formatVND(amount) {
  return Math.round(amount).toLocaleString('vi-VN') + 'đ';
}
function initEmployeeSalary(emp) {
  if (emp.baseSalary) return;
  const roleLow = (emp.role || '').toLowerCase();
  let base = 14000000 + (emp.id % 5) * 1500000;
  if (roleLow.includes('ceo') || roleLow.includes('tổng giám đốc')) base = 45000000;
  else if (roleLow.includes('phó')) base = 32000000;
  else if (roleLow.includes('trưởng phòng') || roleLow.includes('đạo diễn')) base = 24000000;
  else if (roleLow.includes('kỹ sư') || roleLow.includes('kiểm soát')) base = 20000000;
  else if (roleLow.includes('bảo vệ')) base = 11000000;
  emp.baseSalary = base;
  emp.overtimeHours = 0;
  emp.overtimePay = 0;
  emp.isOvertime = false;
  emp.monthlySalary = base;
}
EMPLOYEES.forEach(initEmployeeSalary);

function addOvertimeForAgent(a, hoursDelta) {
  if (!a || !a.emp) return;
  initEmployeeSalary(a.emp);
  const hourlyRate = a.emp.baseSalary / 176; // 22 ngày * 8h
  const payAdd = hoursDelta * hourlyRate * 1.5; // Hệ số tăng ca tối 150%
  a.emp.overtimeHours = +(a.emp.overtimeHours + hoursDelta).toFixed(2);
  a.emp.overtimePay = Math.round(a.emp.overtimePay + payAdd);
  a.emp.monthlySalary = a.emp.baseSalary + a.emp.overtimePay;
  a.emp.isOvertime = true;
}

window.toggleOvertimeMode = () => {
  overtimeEnabled = !overtimeEnabled;
  const btn = document.getElementById('otBtn');
  if (btn) {
    btn.innerText = overtimeEnabled ? '💼 Tăng ca tối: BẬT' : '💼 Tăng ca tối: TẮT';
    btn.classList.toggle('active', overtimeEnabled);
  }
  if (isNight) {
    if (overtimeEnabled) {
      let count = 0;
      agentList.forEach(a => {
        if (a.emp.status === 'fired' || a.emp.id === 3 || a.emp.id === 4 || a.emp.id === 69) return;
        if (a.emp.id % 2 === 1) {
          a.emp.isOvertime = true;
          a.shiftState = 'working';
          a.state = 'sitting';
          a.g.visible = true;
          a.g.position.copy(a.homePos);
          a.taskText = '🌙 Tăng ca tối (+150% lương giờ & cộng lương tháng)';
          count++;
        }
      });
      showToast(`💼 Đã <b>BẬT Tăng ca tối</b>: ${count} nhân sự ở lại làm thêm (+150% lương giờ)!`);
      addLog(`💼 <b>Tăng ca buổi tối:</b> Công ty cho phép ${count} nhân sự làm thêm giờ (hưởng lương +150% cộng vào lương tháng).`, 'ceo');
    } else {
      agentList.forEach(a => {
        if (a.emp.isOvertime) {
          a.emp.isOvertime = false;
          triggerCommuteOut(a);
        }
      });
      showToast('🌙 Đã <b>TẮT Tăng ca tối</b>: Nhân sự tăng ca bắt đầu tan ca về nhà!');
    }
  } else {
    showToast(overtimeEnabled
      ? '💼 Đã <b>BẬT Tăng ca tối</b> — Buổi tối (18:00–22:00) nhân sự có thể ở lại làm thêm nhận thêm lương + lương tháng!'
      : '🚫 Đã <b>TẮT Tăng ca tối</b> — Toàn bộ nhân sự sẽ tan ca lúc 18:00.');
  }
  updateMiniStats();
};

const SHIFT_LABELS = {
  working: 'Tại bàn làm việc',
  overtime: 'Đang tăng ca tối (+150% lương)',
  commuting_in: 'Đang tới công ty',
  commuting_out: 'Đang tan ca về nhà',
  at_home: 'Đã về nhà nghỉ ngơi',
  breaking: 'Đang giải lao'
};

const AGENT_MINDSET_TEMPLATES = {
  idea: [
    'Phân tích tâm lý độc giả trẻ & bắt nhịp xu hướng trước đối thủ',
    'Xây dựng cú twist đa tầng giữ chân người xem tới giây cuối cùng',
    'Thiết kế hệ nhân vật nhiều thế hệ có chiều sâu ký ức'
  ],
  writing: [
    'Triển khai kịch bản dài nhiều hồi giàu hình ảnh điện ảnh',
    'Khắc họa lời thoại tự nhiên theo từng lứa tuổi từ trẻ nhỏ đến người già',
    'Kéo dài cao trào cảm xúc và cài cắm chi tiết ẩn suốt câu chuyện'
  ],
  editor: [
    'Cân chỉnh nhịp cắt dựng câu từ & tối ưu 3 giây mở đầu giữ chân khán giả',
    'Rà soát mạch logic thời gian và chiều sâu tâm lý từng nhân vật'
  ],
  media: [
    'Đạo diễn góc máy cận cảnh, trung cảnh, dolly & tiết tấu cắt dựng phim mượt mà',
    'Phối âm đa thế hệ (Nam, Nữ, Trẻ em, Người già) + ánh sáng tương phản điện ảnh'
  ],
  creative_lab: [
    'Thử nghiệm bố cục sân khấu 3D & bối cảnh ánh sáng điện ảnh mới',
    'Thiết kế Prompt mở rộng tuyến truyện tương tác đa góc nhìn'
  ],
  marketing: [
    'Đo lường tỷ lệ giữ chân khán giả (Audience Retention) từng 10 giây video',
    'Chiến lược lan tỏa tự nhiên trên cộng đồng yêu truyện ngắn'
  ],
  training: [
    'Chuẩn hóa kỹ năng viết lôi cuốn & tư duy dựng phim cho nhân sự mới',
    'Phản biện chất lượng nội bộ để mỗi bản thảo tự đạt chuẩn trước khi trình CEO'
  ],
  tech: ['Kiểm định đạo văn 0% & tự động hóa luồng truyền tài liệu'],
  server: ['Bảo vệ kho bản thảo mã hóa & tối ưu băng thông Studio 24/7'],
  hr: ['Cân bằng tải nhân sự & khuyến khích tinh thần làm việc chủ động'],
  finance: ['Tối ưu nhuận bút & minh bạch hiệu quả từng dự án truyện'],
  reception: ['Kết nối phản hồi độc giả & điều phối đón tiếp đối tác'],
  deputy: ['Kiểm duyệt khắt khe Cấp 1 — chỉ trình CEO những kịch bản xuất sắc nhất'],
  ceo: ['Giám sát toàn cục & nắm quyền phê duyệt / xuất bản tối cao'],
  security: ['Bảo đảm an toàn khuôn viên, CCTV & điều tiết giao thông hầm B1']
};

function getAgentCognitiveProfile(emp) {
  const pool = AGENT_MINDSET_TEMPLATES[emp.room] || AGENT_MINDSET_TEMPLATES.writing;
  const mindset = emp.mindset || pool[emp.id % pool.length];
  const styles = [
    'Phân tích dữ liệu độc giả trước khi ra quyết định',
    'Sáng tạo trực giác giàu chất thơ & kịch tính',
    'Tư duy hệ thống, chuẩn xác từng chi tiết nhỏ',
    'Thử nghiệm đa góc nhìn & phản biện độc lập'
  ];
  return {
    mindset,
    thinkingStyle: emp.thinkingStyle || styles[(emp.id + emp.name.length) % styles.length]
  };
}

function openEmpCard(a) {
  clickedAgent = a;
  const meta = STATUS_META[a.emp.status] || STATUS_META.working;
  const cog = getAgentCognitiveProfile(a.emp);
  document.getElementById('cName').innerText = a.emp.name;
  document.getElementById('cSub').innerText = `${a.emp.role} • ${a.room.name}`;
  const stEl = document.getElementById('cStatus');
  stEl.className = `pill ${a.emp.status}`;
  stEl.innerText = meta.label;
  document.getElementById('cKPI').innerText = `KPI: ${a.emp.kpiScore}/100`;
  document.getElementById('cViol').innerText = `Lỗi: ${a.emp.violations}`;
  initEmployeeSalary(a.emp);
  document.getElementById('cShift').innerText = `🕒 ${a.emp.isOvertime ? SHIFT_LABELS.overtime : (SHIFT_LABELS[a.shiftState] || 'Tại công ty')}`;
  document.getElementById('cTasksDone').innerText = `✅ ${a.tasksDone} việc`;
  document.getElementById('cProgressBar').style.width = `${Math.round(a.taskProgress)}%`;
  document.getElementById('cSkills').innerHTML = a.emp.skills.map(s => `<span class="skill-tag">${s}</span>`).join('');
  document.getElementById('cInfo').innerHTML =
    `<b>Hoạt động:</b> ${escapeHtml(a.taskText)}<br>` +
    `<span style="color:#4ade80;">💰 <b>Lương tháng:</b> <b>${formatVND(a.emp.monthlySalary)}</b>` +
    ` (CB: ${formatVND(a.emp.baseSalary)}` +
    (a.emp.overtimePay > 0 ? ` • <b style="color:#fde047;">+TC: ${formatVND(a.emp.overtimePay)}</b> [${a.emp.overtimeHours}h]` : '') +
    `)</span><br>` +
    `<span style="color:#7dd3fc;">🧠 <b>Tư duy độc lập:</b> ${escapeHtml(cog.mindset)}</span><br>` +
    `<span style="color:#fde68a;">⚙️ <b>Phong cách riêng:</b> ${escapeHtml(cog.thinkingStyle)}</span>`;
  document.getElementById('empCard').classList.add('is-open');
}
window.closeEmpCard = () => { document.getElementById('empCard').classList.remove('is-open'); };

window.sendCustomSpeech = () => {
  if (!clickedAgent) return;
  if (clickedAgent.shiftState === 'at_home') return showToast('🌙 Nhân sự này đã tan ca về nhà, hãy chuyển sang Ban Ngày để tương tác!');
  const inp = document.getElementById('customSpeechInput');
  const txt = inp.value.trim() || `Chào mọi người, mình đang xử lý công việc tại ${clickedAgent.room.name}!`;
  saySpeech(clickedAgent, txt, 5.0, '#fbbf24');
  addLog(`🗣️ <b>${escapeHtml(clickedAgent.emp.name)}</b>: <i>"${escapeHtml(txt)}"</i>`, 'talk');
  inp.value = '';

  // Đồng nghiệp cùng phòng hoặc quản lý phản hồi thông minh theo ngữ cảnh
  const peers = agentList.filter(o => o !== clickedAgent && o.shiftState === 'working' && o.emp.status !== 'fired');
  const responder = peers.find(o => o.room.id === clickedAgent.room.id) || agentMap[2] || peers[0];
  if (responder && responder.shiftState === 'working') {
    const low = txt.toLowerCase();
    let reply = `Nghe rõ rồi ${clickedAgent.emp.name.split(' ').slice(-1)[0]}, tiến độ đang rất ổn định!`;
    if (low.includes('duyệt') || low.includes('bản thảo')) reply = 'Mình sẽ kiểm duyệt hồ sơ và phản hồi ngay trong phiên này!';
    else if (low.includes('mưa') || low.includes('tuyết') || low.includes('lạnh')) reply = 'Ngoài trời thời tiết đang thay đổi, mọi người làm việc trong phòng giữ sức khỏe nhé!';
    else if (low.includes('kpi') || low.includes('thưởng') || low.includes('lương')) reply = 'Phòng Tài chính & Nhân sự đang chốt bảng KPI và nhuận bút cuối ngày!';
    else if (low.includes('họp') || low.includes('báo cáo')) reply = 'Đã nhận lịch! Mọi người chuẩn bị số liệu để báo cáo sếp Trần Đức Anh nhé.';
    else if (low.includes('tan ca') || low.includes('về')) reply = 'Sắp hết ca rồi, cố hoàn tất nốt phần việc rồi cùng về nhé!';
    setTimeout(() => {
      if (responder.shiftState !== 'at_home') {
        saySpeech(responder, reply, 4.4, '#4ade80');
        addLog(`💬 <b>${escapeHtml(responder.emp.name)}</b> đáp lại: <i>"${escapeHtml(reply)}"</i>`, 'talk');
      }
    }, 1700);
  }
};

window.sendEmployeeToBreak = () => {
  if (!clickedAgent) return;
  const a = clickedAgent;
  if (a.shiftState === 'at_home') return showToast('🌙 Nhân sự đang ở nhà!');
  if (a.state !== 'sitting') return showToast('⚠️ Nhân sự đang di chuyển, vui lòng đợi một lát!');
  const goLake = a.emp.id % 2 === 0;
  const pts = [
    { pos: getRoomDoorInsidePoint(a.room, a.homePos.y) },
    { pos: getRoomDoorCorridorPoint(a.room, a.homePos.y) }
  ];
  if (a.room.floor > 1) {
    pts.push(...buildElevatorOrStairSteps(a.room.floor, 1, a.emp.id % 2 === 0));
  }
  if (goLake) {
    pts.push(
      { pos: new THREE.Vector3(LOBBY_X, 0, HQ_OZ) },
      { pos: new THREE.Vector3(LOBBY_X, 0, LOBBY_Z) },
      { pos: new THREE.Vector3(0, 0, 11.2) },
      { pos: new THREE.Vector3(-22.1, 0, 11.2) },
      { pos: new THREE.Vector3(-22.1, 0, -23.5) },
      { pos: new THREE.Vector3(-11.0, 0, KOI_POND_Z + 4.5) }
    );
    a.taskText = '☕ Đang dạo nghỉ giải lao bên Hồ cảnh quan';
  } else {
    pts.push(
      { pos: getRoomDoorCorridorPoint(roomMap.pantry, 0) },
      { pos: getRoomDoorInsidePoint(roomMap.pantry, 0) },
      { pos: new THREE.Vector3(roomMap.pantry.x - 1.4, 0, roomMap.pantry.z + 1.4) }
    );
    a.taskText = '☕ Đang pha cà phê giải lao tại Pantry T1';
  }
  a.path = pts;
  a.pathIdx = 0;
  a.state = 'breaking_walk';
  a.shiftState = 'breaking';
  a.breakTimer = 6.5;
  saySpeech(a, goLake ? 'Mình ra hồ cá Koi hít thở một lát nhé!' : 'Mình xuống Pantry làm ly cà phê đây!', 3.6, '#fbbf24');
  addLog(`☕ <b>${escapeHtml(a.emp.name)}</b> đi giải lao.`);
  openEmpCard(a);
};

window.rewardFromCard = () => {
  if (!clickedAgent) return;
  clickedAgent.emp.kpiScore = Math.min(100, clickedAgent.emp.kpiScore + 5);
  clickedAgent.tasksDone += 1;
  clickedAgent.taskProgress = 15;
  saySpeech(clickedAgent, 'Cảm ơn sếp đã ghi nhận! Em sẽ giữ vững phong độ!', 4.2, '#4ade80');
  addLog(`⭐ Thưởng nóng <b>+5 KPI</b> cho <b>${escapeHtml(clickedAgent.emp.name)}</b> (KPI: ${clickedAgent.emp.kpiScore}/100).`, 'ceo');
  openEmpCard(clickedAgent);
  renderStaffTable();
  showToast(`⭐ Đã khen thưởng +5 KPI cho <b>${escapeHtml(clickedAgent.emp.name)}</b>!`);
};

window.requestDirectReport = () => {
  if (!clickedAgent) return;
  sendDigitalDocument(clickedAgent.emp.id, 1, `BaoCao_${clickedAgent.emp.name.replace(/\s+/g, '')}.pdf`, 0x4ade80);
  addReport({ from: `${clickedAgent.emp.name} (${clickedAgent.emp.role})`, roomId: clickedAgent.room.id, text: `Báo cáo trực tiếp tới TGĐ Trần Đức Anh: "${clickedAgent.taskText}" (KPI: ${clickedAgent.emp.kpiScore}/100).`, type: 'done' });
  showToast(`📩 <b>${escapeHtml(clickedAgent.emp.name)}</b> đã gửi báo cáo lên Hệ thống CEO!`);
};

window.quickPunishFromCard = () => {
  if (!clickedAgent || clickedAgent.emp.id === 1) return showToast('⚠️ Không thể áp dụng kỷ luật lên Tổng Giám đốc!');
  closeEmpCard();
  openCEOPortal();
  if (ceoUnlocked) {
    switchCEOTab('discipline', document.querySelectorAll('.ceo-tab')[1]);
    document.getElementById('penEmp').value = String(clickedAgent.emp.id);
    previewPenaltyEscalation();
  }
};

// CEO Modal
let ceoUnlocked = false;

window.openCEOPortal = () => {
  document.getElementById('ceoOverlay').classList.add('is-open');
  if (ceoUnlocked) {
    renderStories(); renderStaffTable(); renderReports(); renderDeptCards(); renderPenaltyFeed(); window.refreshOfficialDatabase();
  } else {
    setTimeout(() => document.getElementById('pinInput').focus(), 120);
  }
};
window.closeCEOPortal = () => { document.getElementById('ceoOverlay').classList.remove('is-open'); };

window.verifyCEO = async () => {
  const pin = document.getElementById('pinInput').value.trim();
  try {
    const res = await fetch('/api/ceo/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      document.getElementById('loginErr').innerText = `❌ ${data.message || 'Mã bảo mật không đúng!'}`;
      return;
    }
    ceoUnlocked = true;
    document.getElementById('ceoLogin').style.display = 'none';
    document.getElementById('ceoDashboard').style.display = 'flex';
    initAssignSelectors();
    initPenaltySelectors();
    renderStories(); renderStaffTable(); renderReports(); renderDeptCards(); renderPenaltyFeed();
    window.refreshOfficialDatabase();
    loadZaloReportConfig();
    showToast('✅ Chào mừng Tổng Giám đốc <b>Trần Đức Anh</b> đăng nhập Hệ thống!');
  } catch (e) {
    document.getElementById('loginErr').innerText = '⚠️ Không kết nối được tới Server!';
  }
};

window.switchCEOTab = (tab, btn) => {
  document.querySelectorAll('.ceo-tab').forEach(b => b.classList.remove('active'));
  document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
  if (btn) btn.classList.add('active');
  const pane = document.getElementById(`pane-${tab}`);
  if (pane) pane.classList.add('active');
  if (tab === 'hiring') renderHiringPanel();
  if (tab === 'database') window.refreshOfficialDatabase();
};

window.renderStaffTable = () => {
  const deptSel = document.getElementById('filterDept');
  if (deptSel && deptSel.options.length <= 1) {
    ROOMS.forEach(r => {
      const opt = document.createElement('option');
      opt.value = r.id; opt.textContent = r.name;
      deptSel.appendChild(opt);
    });
  }

  document.getElementById('kpiTotal').innerText = EMPLOYEES.length;
  document.getElementById('kpiWorking').innerText = EMPLOYEES.filter(e => e.status === 'working').length;
  document.getElementById('kpiPenalized').innerText = EMPLOYEES.filter(e => ['warned', 'suspended', 'fired'].includes(e.status)).length;
  document.getElementById('kpiBreak').innerText = EMPLOYEES.filter(e => e.status === 'break' || e.room === 'security').length;

  const q = (document.getElementById('staffSearch')?.value || '').toLowerCase();
  const fDept = deptSel?.value || 'all';
  const fStatus = document.getElementById('filterStatus')?.value || 'all';
  const tbody = document.getElementById('staffTableBody');
  if (!tbody) return;

  const filtered = EMPLOYEES.filter(e => {
    const matchQ = e.name.toLowerCase().includes(q) ||
      e.role.toLowerCase().includes(q) ||
      (roomMap[e.room]?.name || '').toLowerCase().includes(q) ||
      e.skills.some(s => s.toLowerCase().includes(q));
    return matchQ && (fDept === 'all' || e.room === fDept) && (fStatus === 'all' || e.status === fStatus);
  });

  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;color:#94a3b8;padding:24px;">Không tìm thấy nhân sự phù hợp.</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered.map(e => {
    const meta = STATUS_META[e.status] || STATUS_META.working;
    const parts = e.name.trim().split(' ');
    const initials = (parts[parts.length - 2]?.[0] || '') + (parts[parts.length - 1]?.[0] || '');
    const avClass = e.id === 1 ? 'ceo' : (e.gender === 'Nữ' ? 'female' : '');
    const kpiCol = e.kpiScore >= 85 ? '#4ade80' : e.kpiScore >= 60 ? '#fbbf24' : '#f87171';

    return `<tr>
      <td>
        <div class="emp-cell">
          <div class="avatar ${avClass}">${escapeHtml(initials.toUpperCase())}</div>
          <div>
            <div class="emp-name">${escapeHtml(e.name)}</div>
            <div class="emp-sub">#${String(e.id).padStart(2, '0')} • ${escapeHtml(e.gender)} • Lỗi: ${e.violations}</div>
          </div>
        </div>
      </td>
      <td>
        <div style="font-weight:600;color:#e2e8f0;margin-bottom:2px;">${escapeHtml(e.role)}</div>
        <div style="font-size:11.5px;color:#38bdf8;">${escapeHtml(roomMap[e.room]?.name || '')}</div>
      </td>
      <td><div class="skills-wrap">${e.skills.map(s => `<span class="skill-tag">${escapeHtml(s)}</span>`).join('')}</div></td>
      <td><strong style="color:${kpiCol};font-size:13px;">${e.kpiScore}</strong></td>
      <td><span class="pill ${e.status}">${meta.label}</span></td>
      <td>
        <div class="action-group">
          <button class="btn-sm" onclick="focusEmployee(${e.id})">📍 Xem</button>
          ${e.id !== 1 ? `<button class="btn-sm danger" onclick="openPunishFor(${e.id})">⚖️ Phạt</button>` : ''}
        </div>
      </td>
    </tr>`;
  }).join('');
};

window.openPunishFor = (id) => {
  switchCEOTab('discipline', document.querySelectorAll('.ceo-tab')[1]);
  document.getElementById('penEmp').value = String(id);
  previewPenaltyEscalation();
};

window.focusEmployee = (id) => {
  const a = agentMap[id];
  if (!a) return;
  closeCEOPortal();
  if (a.room && a.room.id !== 'security' && a.room.id !== 'garage_security') {
    setFloorCutaway(a.room.floor === 3 ? 'floor3' : (a.room.floor === 2 ? 'floor2' : 'floor1'));
  }
  const p = a.g.position;
  moveCameraSmooth([p.x + 5.2, p.y + 6.2, p.z + 6.5], [p.x, p.y + 1.15, p.z]);
  openEmpCard(a);
};

function initAssignSelectors() {
  const dSel = document.getElementById('assignDept');
  dSel.innerHTML = ROOMS.filter(r => r.id !== 'ceo').map(r => `<option value="${r.id}">${r.name}</option>`).join('');
  window.populateDeptEmployees();
}

window.populateDeptEmployees = () => {
  const roomId = document.getElementById('assignDept').value;
  const eSel = document.getElementById('assignEmp');
  const list = EMPLOYEES.filter(e => e.room === roomId);
  eSel.innerHTML = `<option value="all">Toàn bộ ${roomMap[roomId].name} (${list.length} nhân sự)</option>` +
    list.map(e => `<option value="${e.id}">${e.name} – ${e.role}</option>`).join('');
};

window.dispatchCEOTask = () => {
  const roomId = document.getElementById('assignDept').value;
  const empVal = document.getElementById('assignEmp').value;
  const priority = document.getElementById('assignPriority').value;
  const mode = document.getElementById('assignMode').value;
  const text = document.getElementById('assignText').value.trim();
  if (!text) return showToast('⚠️ Vui lòng nhập nội dung công việc cần giao!');

  const targets = empVal === 'all'
    ? EMPLOYEES.filter(e => e.room === roomId && e.status !== 'fired')
    : EMPLOYEES.filter(e => e.id === Number(empVal));

  if (targets.length === 0) return showToast('⚠️ Không có nhân sự khả dụng trong phòng này!');
  const lead = targets[0];

  if (mode === 'walk') {
    walkAndDeliver(2, lead.id, `LenhCEO_${roomId}.pdf`);
  } else {
    sendDigitalDocument(1, lead.id, `ChiDaoCEO_${roomId}.docx`, 0xfbbf24);
  }

  const targetLabel = empVal === 'all' ? roomMap[roomId].name : lead.name;
  addReport({ from: 'Lệnh TGĐ Trần Đức Anh', roomId: 'ceo', text: `Giao việc tới ${targetLabel}: "${text}"`, type: priority === 'urgent' ? 'urgent' : 'normal' });
  document.getElementById('assignText').value = '';
  showToast(`🚀 Đã phát lệnh giao việc tới <b>${escapeHtml(targetLabel)}</b>!`);
};

window.triggerAllDepartmentBriefing = () => {
  ROOMS.filter(r => r.id !== 'ceo').forEach((r, idx) => {
    setTimeout(() => {
      const lead = EMPLOYEES.find(e => e.room === r.id);
      if (lead) {
        addReport({ from: `${lead.name} (${r.name})`, roomId: r.id, text: `Báo cáo tiến độ: ${r.name} hoạt động ổn định, sẵn sàng bàn giao tài liệu.`, type: 'done' });
      }
    }, idx * 180);
  });
  showToast('📡 Đã yêu cầu báo cáo tiến độ từ tất cả các phòng ban!');
};

function renderReports() {
  const feed = document.getElementById('reportFeed');
  if (!feed) return;
  feed.innerHTML = reportsLog.map(r => `
    <div class="report-item ${r.type}">
      <div class="report-head"><strong>${escapeHtml(r.from)}</strong><span>${r.time} • ${escapeHtml(r.deptName)}</span></div>
      <div>${escapeHtml(r.text)}</div>
    </div>
  `).join('');
}

function renderDeptCards() {
  const box = document.getElementById('deptCards');
  if (!box) return;
  box.innerHTML = ROOMS.map(r => {
    const emps = EMPLOYEES.filter(e => e.room === r.id);
    const activeCount = emps.filter(e => e.status === 'working').length;
    return `<div class="dept-card">
      <div>
        <h4>${escapeHtml(r.name)}</h4>
        <p>Nhân sự hoạt động: <b>${activeCount}/${emps.length}</b><br>
        Thành viên: ${emps.length ? emps.map(e => escapeHtml(e.name)).join(', ') : 'Khu vực dùng chung'}</p>
      </div>
      <button class="btn" style="font-size:11px;align-self:flex-start;" onclick="flyToDept('${r.id}')">📍 Bay đến phòng</button>
    </div>`;
  }).join('');
}

window.flyToDept = (id) => {
  const r = roomMap[id];
  if (!r) return;
  closeCEOPortal();
  const camId = `room_${r.id}`;
  if (cctvCamMap[camId]) {
    viewCCTVCamera(camId);
    showToast(`📹 Đang xem góc camera CCTV toàn cảnh: <b>${r.name}</b>`);
    return;
  }
  const baseY = getFloorY(r.floor);
  setFloorCutaway(r.floor === 3 ? 'floor3' : (r.floor === 2 ? 'floor2' : 'floor1'));
  moveCameraSmooth([r.x + 5.5, baseY + 9.2, r.z + 10.5], [r.x, baseY + 1, r.z]);
};

// =========================================================================
// 9A2. HỆ THỐNG XÉT DUYỆT CV & TUYỂN DỤNG NHÂN SỰ TỰ ĐỘNG (7 BÀN / PHÒNG)
// =========================================================================
let autoHireCVEnabled = true;
let nextEmployeeId = 100;
let nextCVId = 1;
const CV_APPLICANTS = [];

const CV_FIRST_NAMES = ['Nguyễn', 'Trần', 'Lê', 'Phạm', 'Hoàng', 'Vũ', 'Đặng', 'Bùi', 'Đỗ', 'Ngô', 'Dương'];
const CV_MID_NAMES = ['Minh', 'Gia', 'Khánh', 'Quốc', 'Bảo', 'Ngọc', 'Thanh', 'Tuấn', 'Hải', 'Phương', 'Thảo'];
const CV_LAST_NAMES = ['Anh', 'Khang', 'Linh', 'Huy', 'Trang', 'Nam', 'Vy', 'Đức', 'Long', 'Nhi', 'Tùng'];
const CV_ROLES_BY_DEPT = {
  writing:      ['Tác giả Truyện ngắn AI', 'Biên kịch Cốt truyện', 'Chuyên viên Lời thoại'],
  idea:         ['Chuyên viên Bắt Trend MXH', 'Thiết kế Nhân vật'],
  editor:       ['Biên tập viên Hiệu đính', 'Chuyên viên Soát lỗi & Hook'],
  media:        ['Dựng phim 3D & TikTok', 'Họa sĩ Minh họa Truyện', 'Kỹ thuật viên Lồng tiếng'],
  tech:         ['Kỹ sư Tự động hóa Agent', 'Chuyên viên QA Nội dung'],
  server:       ['Kỹ sư Cloud & Sao lưu'],
  hr:           ['Chuyên viên Nhân sự & SLA'],
  finance:      ['Kế toán Nhuận bút'],
  reception:    ['Chuyên viên Chăm sóc Độc giả'],
  creative_lab: ['Nghiên cứu viên AI Kể chuyện', 'Thiết kế Bối cảnh 3D'],
  marketing:    ['Chuyên viên Tăng trưởng MXH', 'Chuyên viên SEO & Cộng đồng'],
  training:     ['Giảng viên Đào tạo Tác giả']
};

function getFreeDeskSlot(roomId) {
  if (!STANDARD_7_DESK_ROOMS.has(roomId)) return -1;
  const used = new Set(EMPLOYEES.filter(e => e.room === roomId && e.status !== 'fired').map(e => e.deskSlot));
  for (let i = 1; i < 7; i++) {
    if (!used.has(i)) return i;
  }
  return -1;
}

window.generateNewCVApplicant = (manual = false) => {
  const openRooms = Array.from(STANDARD_7_DESK_ROOMS).filter(rid => getFreeDeskSlot(rid) !== -1);
  if (!openRooms.length) {
    if (manual) showToast('🏢 Tất cả các phòng (7 bàn/phòng) đã kín chỗ!');
    return;
  }
  const roomId = openRooms[Math.floor(Math.random() * openRooms.length)];
  const rm = roomMap[roomId];
  const fullName = `${CV_FIRST_NAMES[Math.floor(Math.random() * CV_FIRST_NAMES.length)]} ${CV_MID_NAMES[Math.floor(Math.random() * CV_MID_NAMES.length)]} ${CV_LAST_NAMES[Math.floor(Math.random() * CV_LAST_NAMES.length)]}`;
  const roles = CV_ROLES_BY_DEPT[roomId] || ['Chuyên viên Nội dung'];
  const role = roles[Math.floor(Math.random() * roles.length)];
  const expYears = 1 + Math.floor(Math.random() * 5);
  const aiScore = 66 + Math.floor(Math.random() * 33);
  const cv = {
    id: nextCVId++,
    name: fullName,
    gender: Math.random() > 0.45 ? 'Nam' : 'Nữ',
    roomId,
    roomName: rm ? rm.name : roomId,
    role,
    expYears,
    aiScore,
    status: 'pending',
    summary: `${expYears} năm kinh nghiệm • Thành thạo AI Workflow & sáng tạo nội dung số`
  };
  CV_APPLICANTS.unshift(cv);
  if (CV_APPLICANTS.length > 18) CV_APPLICANTS.pop();
  updateHiringBadge();
  renderHiringPanel();
  if (manual) addLog(`📑 <b>Hồ sơ CV mới:</b> ${cv.name} ứng tuyển vị trí <i>${cv.role}</i> (${cv.roomName}) — Điểm AI: <b>${cv.aiScore}/100</b>`, 'ceo');
};

function updateHiringBadge() {
  const pending = CV_APPLICANTS.filter(c => c.status === 'pending').length;
  const el = document.getElementById('cvCountTab');
  if (el) el.innerText = pending;
}

window.toggleAutoHireCV = () => {
  autoHireCVEnabled = !autoHireCVEnabled;
  showToast(autoHireCVEnabled ? '🤖 Đã BẬT chế độ HR Agent tự động xét duyệt & tuyển dụng CV!' : '⏸️ Đã TẠM DỪNG tự động duyệt CV (chờ CEO duyệt tay).');
  renderHiringPanel();
};

window.hireApplicant = (cvId, byAuto = false) => {
  const cv = CV_APPLICANTS.find(c => c.id === cvId);
  if (!cv || cv.status !== 'pending') return;
  const slot = getFreeDeskSlot(cv.roomId);
  if (slot === -1) {
    showToast(`⚠️ ${cv.roomName} đã đủ 7/7 bàn làm việc!`);
    return;
  }
  const rm = roomMap[cv.roomId];
  const slotPos = getRoomDeskSlots(rm)[slot];
  const palette = [0x0284c7, 0x0d9488, 0x7c3aed, 0xdb2777, 0xd97706, 0x059669, 0x2563eb];
  const newEmp = {
    id: nextEmployeeId++,
    name: cv.name,
    gender: cv.gender,
    room: cv.roomId,
    role: cv.role,
    deskSlot: slot,
    dx: slotPos.dx,
    dz: slotPos.dz,
    shirt: palette[nextEmployeeId % palette.length],
    skills: [cv.role, 'Tự động hóa AI', 'Phối hợp Liên phòng'],
    status: 'working',
    kpiScore: 95,
    violations: 0,
    totalFine: 0
  };
  EMPLOYEES.push(newEmp);
  const newAgent = spawnAgent3D(newEmp);
  if (newAgent) {
    saySpeech(newAgent, `Chào cả phòng! Mình là ${newEmp.name}, nhân sự mới nhận bàn số ${slot + 1}!`, 4.8, '#4ade80');
  }
  cv.status = 'hired';
  updateHiringBadge();
  renderHiringPanel();
  renderStaffTable();
  renderDeptCards();
  updateMiniStats();
  addLog(`✅ <b>${byAuto ? 'HR Vũ Hải Yến tự động duyệt CV' : 'CEO phê duyệt tuyển dụng'}:</b> ${cv.name} vào <b>${cv.roomName}</b> (Bàn #${slot + 1}/7, Điểm AI: ${cv.aiScore})`, 'ceo');
};

window.rejectApplicant = (cvId) => {
  const cv = CV_APPLICANTS.find(c => c.id === cvId);
  if (!cv || cv.status !== 'pending') return;
  cv.status = 'rejected';
  updateHiringBadge();
  renderHiringPanel();
  addLog(`❌ <b>Từ chối CV:</b> ${cv.name} (${cv.role} — Điểm AI: ${cv.aiScore}/100)`, 'walk');
};

function renderHiringPanel() {
  const capEl = document.getElementById('hiringCapacityInfo');
  const listEl = document.getElementById('cvList');
  if (!listEl) return;
  const totalSlots = STANDARD_7_DESK_ROOMS.size * 7;
  const usedSlots = EMPLOYEES.filter(e => STANDARD_7_DESK_ROOMS.has(e.room) && e.status !== 'fired').length;
  if (capEl) {
    capEl.innerHTML = `📊 Quy mô hiện tại: <b>${EMPLOYEES.length} nhân sự</b> • Bàn phòng ban: <b>${usedSlots}/${totalSlots} bàn</b> (7 bàn/phòng, 3 tầng) • Tự duyệt CV: <b style="color:${autoHireCVEnabled ? '#4ade80' : '#fbbf24'}">${autoHireCVEnabled ? 'ĐANG BẬT' : 'TẠM DỪNG'}</b>`;
  }
  if (!CV_APPLICANTS.length) {
    listEl.innerHTML = '<div style="font-size:12px;color:#94a3b8;padding:12px">Chưa có hồ sơ ứng viên mới. Nhấn "+ Nhận CV mới" hoặc chờ HR Agent tự động nhận hồ sơ.</div>';
    return;
  }
  listEl.innerHTML = CV_APPLICANTS.map(cv => {
    const scoreCls = cv.aiScore >= 82 ? 'high' : 'mid';
    const actions = cv.status === 'pending'
      ? `<div style="display:flex;gap:6px"><button class="btn" style="background:#16a34a;border-color:#4ade80;color:#fff" onclick="hireApplicant(${cv.id})">✅ Tuyển ngay</button><button class="btn" style="background:#7f1d1d;border-color:#f87171;color:#fff" onclick="rejectApplicant(${cv.id})">❌ Loại</button></div>`
      : `<span style="font-size:11px;font-weight:700;color:${cv.status === 'hired' ? '#4ade80' : '#f87171'}">${cv.status === 'hired' ? '✅ ĐÃ TUYỂN' : '❌ ĐÃ LOẠI'}</span>`;
    return `<div class="cv-card">
      <div class="cv-info">
        <h4>${escapeHtml(cv.name)} <span class="cv-score ${scoreCls}">AI ${cv.aiScore}/100</span></h4>
        <p><b>${escapeHtml(cv.role)}</b> • ${escapeHtml(cv.roomName)}<br>${escapeHtml(cv.summary)}</p>
      </div>
      ${actions}
    </div>`;
  }).join('');
}

// Tạo sẵn 3 hồ sơ CV mẫu ban đầu để CEO & HR duyệt ngay
for (let ci = 0; ci < 3; ci++) generateNewCVApplicant(false);

// =========================================================================
// 9B. ĐI LÀM / TAN CA, KHÁCH BÊN NGOÀI & TƯƠNG TÁC CÔNG VIỆC MỞ RỘNG
// =========================================================================
const DEPT_TASKS = {
  idea:         ['Phân tích trend & giữ chân độc giả 24h', 'Chốt đề cương xoắn não nhiều hồi', 'Thiết kế tâm lý nhân vật đa thế hệ'],
  writing:      ['Chấp bút kịch bản dài giàu hình ảnh điện ảnh', 'Kéo dài nhịp hồi hộp giữ chân khán giả', 'Viết thoại phân tầng Trẻ em – Người lớn – Người già'],
  editor:       ['Tối ưu hook 3 giây đầu & câu chuyển cảnh', 'Rà soát logic & nâng nhịp cảm xúc cao trào', 'Kiểm tra chất lượng độc lập trước QA'],
  media:        ['Đạo diễn góc máy dolly, closeup & two-shot', 'Edit cắt dựng video 3D mượt không dấu ấn cá nhân', 'Hòa âm lồng tiếng đa độ tuổi & BGM điện ảnh'],
  tech:         ['Quét đạo văn bản quyền 0%', 'Tối ưu bot cảnh báo tiến độ', 'Kiểm tra tích hợp API âm thanh'],
  server:       ['Sao lưu bản thảo Cloud 24/7', 'Kiểm tra bảo mật quyền duyệt CEO', 'Tối ưu tốc độ kho lưu trữ'],
  hr:           ['Theo dõi SLA & tinh thần tự chủ từng Agent', 'Tổng hợp chấm công ca làm', 'Điều phối nhân sự hỗ trợ chéo'],
  finance:      ['Tính nhuận bút truyện đã xuất bản', 'Đối soát doanh thu đa nền tảng', 'Cập nhật bảng thưởng KPI'],
  reception:    ['Tổng hợp góp ý độc giả', 'Đón tiếp tác giả & đối tác', 'Sắp xếp lịch báo cáo trình CEO'],
  creative_lab: ['Thiết kế bối cảnh 3D & ánh sáng sân khấu truyện', 'Thử nghiệm góc quay cận cảnh biểu cảm nhân vật'],
  marketing:    ['Tối ưu tỷ lệ xem hết video (Retention Rate)', 'Phân tích hành vi độc giả từng độ tuổi'],
  training:     ['Huấn luyện kỹ năng viết lôi cuốn cho Agent mới', 'Cập nhật giáo trình đạo diễn video 3D'],
  deputy:       ['Kiểm duyệt bản thảo Cấp 1 (chờ CEO duyệt đăng)', 'Rà soát tiến độ tự chủ toàn công ty'],
  ceo:          ['Chờ xét duyệt & ký lệnh Đăng / Không đăng', 'Theo dõi tiến độ toàn bộ dây chuyền tự động'],
  security:     ['Kiểm soát cổng chính & thẻ ra vào', 'Giám sát camera CCTV & bãi xe Hầm B1', 'Tuần tra an ninh khuôn viên']
};

const DEPT_DIALOGUES = [
  [10, 12, 'Khánh Linh ơi, thử đảo trình tự sự kiện ở hồi 2 để câu chuyện giữ khán giả lâu hơn!', 'Em đồng ý anh Tuấn! Để em thêm một bí mật tuổi thơ dẫn sang cú twist cuối.'],
  [7, 8,   'Đức Việt phát triển mạch truyện dài hơn nhé, để người xem tò mò từ phút đầu!', 'Dạ anh Đạt, em đang viết thêm đoạn đối thoại giữa em bé và ông cụ tạo chiều sâu ạ!'],
  [22, 23, 'Thanh Trúc chọn bộ 5 giọng Nam/Nữ/Trẻ em/Người già khớp từng vai giúp mình nha!', 'Đã phối xong giọng đọc đa độ tuổi + cắt dựng chuyển cảnh mượt, không để tên cá nhân lên hình!'],
  [27, 28, 'Bảo Ngọc chỉnh lại góc máy cận cảnh & dolly trong cảnh đối thoại cao trào nhé!', 'Em đã thiết lập 4 góc máy 3D thay đổi theo nhịp thoại rồi anh Quân ơi!'],
  [19, 20, 'Trung Kiên kiểm tra xem kịch bản đã đủ kịch tính để giữ người xem tới cuối chưa?', 'Nhịp dựng và thoại rất cuốn anh Nam, điểm QA đạt chuẩn trình Phó TGĐ!'],
  [13, 15, 'Quang Sơn quét đạo văn bản thảo mới xong chưa em?', 'Dạ xong rồi anh Hải Anh: tỷ lệ trùng lặp 0%, kịch bản thuần nguyên bản!'],
  [29, 30, 'Quỳnh Anh xem dự án nào đang chờ TGĐ Trần Đức Anh duyệt đăng thì giữ nguyên trạng nhé!', 'Vâng anh Phúc, khâu đăng tải chờ lệnh CEO, còn team mình tiếp tục làm chiến dịch mới!'],
  [2, 1,   'Báo cáo anh Trần Đức Anh: các Agent tự chủ sản xuất kịch bản rất trôi chảy, đang chờ anh duyệt đăng.', 'Tốt lắm Minh, cứ để anh em tự do sáng tạo kịch bản tiếp trong lúc anh rà duyệt dần!']
];

const commuterCars = [];
function spawnCommuterCar(mode, passengerAgent = null, vehicleType = 'car', startSlot = null) {
  const palette = [0x0284c7, 0x10b981, 0xd97706, 0xef4444, 0x6366f1, 0xcbd5e1];
  const color = (startSlot && startSlot.color) || palette[Math.floor(Math.random() * palette.length)];
  const isMoto = vehicleType === 'moto';
  if (mode === 'ground_depart') {
    const veh = isMoto ? createMotorbikeMesh(color, passengerAgent ? passengerAgent.emp.shirt : 0x0284c7, 0xfacc15) : createDetailedCar(color, false, true);
    const sx = startSlot ? startSlot.x : 40.0;
    const sz = startSlot ? startSlot.z : (isMoto ? MOTO_GATE_Z : CAR_GATE_Z);
    veh.position.set(sx, 0.04, sz);
    veh.rotation.y = 0; // Mũi xe (+X) hướng thẳng ra cổng Đông
    scene.add(veh);
    commuterCars.push({
      mesh: veh, wheels: veh.userData.wheels || [],
      mode: 'ground_depart', isMoto, phase: 'to_lane', waitTimer: 0,
      gateZ: isMoto ? MOTO_GATE_Z : CAR_GATE_Z,
      agent: passengerAgent, speed: isMoto ? 7.2 : 6.4,
      fee: isMoto ? 5000 : 20000
    });
    return veh;
  }
  const veh = isMoto ? createMotorbikeMesh(color, passengerAgent ? passengerAgent.emp.shirt : 0x0284c7, 0xfacc15) : createDetailedCar(color, false, true);
  cityGroup.add(veh);
  if (mode === 'arrive' || mode === 'rear_arrive') {
    const gateZ = isMoto ? MOTO_GATE_Z : CAR_GATE_Z;
    let targetSlot = startSlot;
    if (!targetSlot && passengerAgent) {
      const pool = isMoto ? groundParkedMotos : groundParkedCars;
      const slotRec = pool[passengerAgent.emp.id % pool.length];
      targetSlot = slotRec ? slotRec.slot : { x: 40.0, z: gateZ };
      if (slotRec) {
        passengerAgent.groundVehicleSlot = slotRec;
        slotRec.inUse = true;
        if (slotRec.mesh) slotRec.mesh.visible = false;
      }
    }
    veh.position.set(64.5, 0.04, gateZ);
    veh.rotation.y = Math.PI; // Mũi xe (+X local) quay sang -X đi vào cổng nhà xe
    commuterCars.push({
      mesh: veh, wheels: veh.userData.wheels || [],
      mode: 'rear_arrive', isMoto, phase: 'to_gate', waitTimer: 0.7,
      gateZ,
      targetSlot: targetSlot || { x: 40.0, z: gateZ },
      agent: passengerAgent, speed: isMoto ? 8.2 : 7.6,
      fee: isMoto ? 5000 : 20000
    });
  } else {
    veh.position.set(GARAGE_GATE_X, 0.04, CAR_GATE_Z);
    veh.rotation.y = 0; // Mũi xe hướng thẳng sang +X
    commuterCars.push({
      mesh: veh, wheels: veh.userData.wheels || [],
      mode: 'depart', isMoto: false, phase: 'waiting', waitTimer: 0.8,
      gateZ: CAR_GATE_Z,
      agent: passengerAgent, speed: 8.5
    });
  }
  return veh;
}

function buildElevatorOrStairSteps(fromFloor, toFloor, useElevator, laneSeed = 0) {
  const y1 = getFloorY(fromFloor);
  const y2 = getFloorY(toFloor);
  if (fromFloor === toFloor) return [];
  const laneOff = (Math.abs(laneSeed) % 2 === 0) ? -0.34 : 0.34;
  if (useElevator) {
    return [
      { pos: new THREE.Vector3(ELEV_WAIT_X + laneOff * 0.8, y1, ELEV_WAIT_Z) },
      { pos: new THREE.Vector3(ELEV_X, y1, ELEV_Z), rideElevatorTo: y2 },
      { pos: new THREE.Vector3(ELEV_WAIT_X + laneOff * 0.8, y2, ELEV_WAIT_Z) }
    ];
  }
  // 1 Cầu thang bộ đôi cực rộng bên trong tòa nhà (STAIR_X = 24.9, rộng 3.4m, 2 làn người song song)
  const steps = [{ pos: new THREE.Vector3(23.1, y1, HQ_OZ) }];
  const dir = fromFloor < toFloor ? 1 : -1;
  const westLaneX = STAIR_X - 0.85 + laneOff;
  const eastLaneX = STAIR_X + 0.85 + laneOff;
  const midLandingZ = HQ_OZ - 8.7;
  const entryZ = HQ_OZ - 2.3;
  for (let f = fromFloor; f !== toFloor; f += dir) {
    const fLow = Math.min(f, f + dir);
    const fHigh = Math.max(f, f + dir);
    const yStart = getFloorY(f);
    const yEnd = getFloorY(f + dir);
    const yMid = (getFloorY(fLow) + getFloorY(fHigh)) * 0.5;
    if (dir > 0) {
      steps.push(
        { pos: new THREE.Vector3(westLaneX, yStart, entryZ) },
        { pos: new THREE.Vector3(westLaneX, yMid, midLandingZ) },
        { pos: new THREE.Vector3(eastLaneX, yMid, midLandingZ) },
        { pos: new THREE.Vector3(eastLaneX, yEnd, entryZ) },
        { pos: new THREE.Vector3(23.1, yEnd, HQ_OZ) }
      );
    } else {
      steps.push(
        { pos: new THREE.Vector3(eastLaneX, yStart, entryZ) },
        { pos: new THREE.Vector3(eastLaneX, yMid, midLandingZ) },
        { pos: new THREE.Vector3(westLaneX, yMid, midLandingZ) },
        { pos: new THREE.Vector3(westLaneX, yEnd, entryZ) },
        { pos: new THREE.Vector3(23.1, yEnd, HQ_OZ) }
      );
    }
  }
  return steps;
}

// Lộ trình tuần tra khép kín quanh khuôn viên công ty mở rộng cho Bảo vệ Tuần tra (Nguyễn Đức Kiên - ID 4)
const PATROL_ROUTE = [
  new THREE.Vector3(-8.0, 0, 20.2),
  new THREE.Vector3(11.5, 0, 20.2),
  new THREE.Vector3(26.5, 0, 12.0),
  new THREE.Vector3(26.5, 0, -21.0),
  new THREE.Vector3(13.5, 0, -34.0),
  new THREE.Vector3(-13.5, 0, -34.0),
  new THREE.Vector3(-22.1, 0, -14.0),
  new THREE.Vector3(-22.1, 0, 11.2)
];

function isEveningPatrolTime() {
  return simHour >= 17.5 && simHour < 22.0; // Chỉ đi tuần tra ngoài sân buổi tối trước khi đóng cổng cúp điện (22:00)
}

const patrolGuard = agentMap[4];
if (patrolGuard) {
  const flashBody = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.22, 8), M.iron);
  flashBody.rotation.x = Math.PI / 2;
  flashBody.position.set(0, -0.22, 0.12);
  const flashBulb = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), M.lampGlow);
  flashBulb.position.set(0, -0.22, 0.24);
  patrolGuard.rForearm.add(flashBody, flashBulb);
  patrolGuard.flashlightBulb = flashBulb;
  patrolGuard.shiftState = 'working';
  patrolGuard.patrolIdx = 1;
  patrolGuard.patrolPause = 0;
  if (isEveningPatrolTime()) {
    patrolGuard.g.position.copy(PATROL_ROUTE[0]);
    patrolGuard.state = 'patrolling';
    patrolGuard.taskText = '🔦 Đang đi tuần tra an ninh buổi tối trước giờ đóng cổng cúp điện';
  } else {
    patrolGuard.g.position.copy(patrolGuard.homePos);
    patrolGuard.g.rotation.y = patrolGuard.homeRot;
    patrolGuard.state = 'sitting';
    patrolGuard.flashlightBulb.visible = false;
    patrolGuard.taskText = '🛡️ Đang trực tại vị trí Bảo vệ (chỉ tuần tra ngoài sân lúc 17:30–22:00)';
  }
}

function triggerCommuteIn(a, viaVehicle = false, parkedSlot = null) {
  if (a.emp.status === 'fired' || a.shiftState === 'working' || a.shiftState === 'commuting_in') return;
  elevatorCtrls.forEach(c => { if (c.rider === a) c.rider = null; });

  if (a.emp.id === 4) {
    a.shiftState = 'working';
    a.bagMesh.visible = false;
    a.g.visible = true;
    if (isEveningPatrolTime()) {
      a.state = 'patrolling';
      a.g.position.copy(PATROL_ROUTE[0]);
      a.taskText = '🔦 Đang đi tuần tra an ninh buổi tối trước giờ đóng cổng cúp điện';
    } else {
      a.state = 'sitting';
      a.g.position.copy(a.homePos);
      a.g.rotation.y = a.homeRot;
      if (a.flashlightBulb) a.flashlightBulb.visible = false;
      a.taskText = '🛡️ Đang trực tại vị trí Bảo vệ (chỉ tuần tra ngoài sân lúc 17:30–22:00)';
    }
    return;
  }

  a.shiftState = 'commuting_in';
  a.state = 'commuting_in';
  a.bagMesh.visible = true;
  a.docFolder.visible = false;
  a.g.visible = true;

  if (a.room.id === 'security') {
    a.g.position.set(GATE_X - 2.0, 0, GATE_Z - 0.5);
    a.path = [
      { pos: new THREE.Vector3(-8.2, 0, 20.2) },
      { pos: new THREE.Vector3(-9.0, 0, 20.2) },
      { pos: a.homePos.clone() }
    ];
    a.pathIdx = 0;
    a.taskText = 'Đang vào Phòng Bảo vệ nhận ca trực';
    return;
  }
  if (a.room.id === 'garage_security') {
    a.g.position.set(GARAGE_GATE_X + 2.0, 0, MOTO_GATE_Z);
    a.path = [
      { pos: new THREE.Vector3(GARAGE_BOOTH_X + 1.5, 0, GARAGE_BOOTH_Z) },
      { pos: a.homePos.clone() }
    ];
    a.pathIdx = 0;
    a.taskText = 'Đang vào Ban Bảo vệ Nhà xe nhận ca trực';
    return;
  }

  let pts = [];
  if (viaVehicle && parkedSlot) {
    a.g.position.set(parkedSlot.x, 0, parkedSlot.z);
    pts = [
      { pos: new THREE.Vector3(31.2, 0, parkedSlot.z) },
      { pos: new THREE.Vector3(REAR_GARAGE_ENTRY_X, 0, HQ_OZ) },
      { pos: new THREE.Vector3(HQ_EAST_WALL_X, 0, HQ_OZ) },
      { pos: new THREE.Vector3(23.1, 0, HQ_OZ) }
    ];
  } else if (a.commuteMode === 'metro') {
    // Tới công ty bằng tàu điện trên cao: xuống ở sân ga Bắc Ga Văn Khê -> qua cửa đầu cầu thang -> đi xuống vỉa hè -> vào Cổng chính
    a.g.position.set(-14.5 + ((a.emp.id % 3) - 1) * 0.8, METRO_Y + 0.14, METRO_Z - 4.5);
    pts = [
      { pos: new THREE.Vector3(-14.5, METRO_Y + 0.14, METRO_Z - 6.2) },
      { pos: new THREE.Vector3(-14.5, METRO_Y + 0.14, 26.25) },
      { pos: new THREE.Vector3(-16.2, METRO_Y + 0.05, 26.25) },
      { pos: new THREE.Vector3(-31.2, 0.08, 26.25) },
      { pos: new THREE.Vector3(GATE_X + ((a.emp.id % 3) - 1) * 0.8, 0, GATE_Z - 1.0) },
      { pos: new THREE.Vector3(LOBBY_X, 0, LOBBY_Z) },
      { pos: new THREE.Vector3(LOBBY_X, 0, HQ_OZ) }
    ];
  } else {
    const startX = viaVehicle ? GATE_X : (-16 + (a.emp.id % 7) * 5.2);
    const startZ = viaVehicle ? 30.2 : 26.2;
    a.g.position.set(startX, 0, startZ);
    pts = [
      { pos: new THREE.Vector3(GATE_X + ((a.emp.id % 3) - 1) * 0.9, 0, GATE_Z - 1.0) },
      { pos: new THREE.Vector3(LOBBY_X, 0, LOBBY_Z) },
      { pos: new THREE.Vector3(LOBBY_X, 0, HQ_OZ) }
    ];
  }
  if (a.room.floor > 1) {
    pts.push(...buildElevatorOrStairSteps(1, a.room.floor, a.emp.id % 3 !== 0, a.emp.id));
  }
  pts.push(
    { pos: getRoomDoorCorridorPoint(a.room, a.homePos.y) },
    { pos: getRoomDoorInsidePoint(a.room, a.homePos.y) },
    { pos: a.homePos.clone() }
  );
  a.path = pts;
  a.pathIdx = 0;
  a.taskText = viaVehicle
    ? (a.commuteMode === 'moto' ? '🛵 Đã gửi xe máy ở Nhà xe phía sau, đang vào tòa nhà' : '🚗 Đã đỗ ô tô ở Nhà xe phía sau, đang vào tòa nhà')
    : (a.commuteMode === 'metro' ? '🚇 Đi tàu điện tới Ga Văn Khê, đang xuống cầu thang vào công ty' : '🚶 Đang đi bộ qua Cổng chính tới bàn làm việc');
}

function triggerCommuteOut(a) {
  if (a.emp.status === 'fired' || a.shiftState === 'at_home' || a.shiftState === 'commuting_out') return;
  elevatorCtrls.forEach(c => { if (c.rider === a) c.rider = null; });

  // Trực bảo vệ cổng chính (ID 3), tuần tra (ID 4), và trực Ban bảo vệ nhà xe (ID 69) duy trì an ninh 24/7
  if (a.emp.id === 3) {
    a.taskText = '🔦 Đang trực đêm tại Phòng Bảo vệ';
    saySpeech(a, 'Mình trực Phòng Bảo vệ ca đêm, mọi người về bình an nhé!', 4.2, '#38bdf8');
    return;
  }
  if (a.emp.id === 4) {
    if (isEveningPatrolTime()) {
      a.state = 'patrolling';
      a.g.position.copy(PATROL_ROUTE[0]);
      a.taskText = '🔦 Đang đi tuần tra an ninh buổi tối trước giờ đóng cổng cúp điện';
      saySpeech(a, 'Bắt đầu đi tuần tra ngoài sân trước khi đóng cổng cúp điện!', 4.2, '#38bdf8');
    } else {
      a.state = 'sitting';
      a.g.position.copy(a.homePos);
      a.g.rotation.y = a.homeRot;
      if (a.flashlightBulb) a.flashlightBulb.visible = false;
      a.taskText = '🛡️ Đã hoàn tất tuần tra, trực tại Phòng Bảo vệ sau giờ đóng cổng';
    }
    return;
  }
  if (a.emp.id === 69) {
    a.taskText = '🛡️ Đang trực đêm tại Ban Bảo vệ Nhà xe';
    saySpeech(a, 'Mình trực Ban Bảo vệ Nhà xe ca đêm, xe cộ được trông giữ 24/7!', 4.2, '#fbbf24');
    return;
  }

  a.shiftState = 'commuting_out';
  a.state = 'commuting_out';
  a.docFolder.visible = false;
  a.bagMesh.visible = true;
  a.g.visible = true;

  const usesParking = a.commuteMode === 'car' || a.commuteMode === 'moto';
  const usesMetro = a.commuteMode === 'metro';
  const farewells = usesParking
    ? [
      'Tan ca rồi, mình ra Nhà xe phía sau lấy xe về đây!',
      'Chào cả phòng nhé, ra Ban bảo vệ nhà xe quẹt thẻ lấy xe về thôi!',
      'Hết ca rồi, mình đi cửa Đông ra bãi đỗ xe phía sau!'
    ]
    : usesMetro
    ? [
      'Tan ca rồi, mình ra Ga Văn Khê bắt tàu điện Cát Linh – Hà Đông về đây!',
      'Chào cả phòng, đi tàu điện cho nhanh đỡ kẹt xe!'
    ]
    : [
      'Tới giờ tan ca rồi, mình đi bộ về nhà đây!',
      'Chào cả phòng, hẹn mọi người sáng mai nhé!'
    ];
  saySpeech(a, farewells[a.emp.id % farewells.length], 3.8, '#a78bfa');

  const pts = [
    { pos: getRoomDoorInsidePoint(a.room, a.homePos.y) },
    { pos: getRoomDoorCorridorPoint(a.room, a.homePos.y) }
  ];
  if (a.room.floor > 1) {
    pts.push(...buildElevatorOrStairSteps(a.room.floor, 1, a.emp.id % 2 === 0, a.emp.id));
  }
  if (usesParking) {
    // Đi dọc hành lang Tầng 1 ra cửa Cánh Đông (x = HQ_EAST_WALL_X, z = HQ_OZ) tới Nhà xe phía sau công ty
    pts.push(
      { pos: new THREE.Vector3(23.1, 0, HQ_OZ) },
      { pos: new THREE.Vector3(HQ_EAST_WALL_X, 0, HQ_OZ) },
      { pos: new THREE.Vector3(REAR_GARAGE_ENTRY_X, 0, HQ_OZ) },
      { pos: new THREE.Vector3(31.2, 0, -25.0) }
    );
    if (a.commuteMode === 'car') {
      const parked = a.groundVehicleSlot || groundParkedCars[a.emp.id % groundParkedCars.length];
      a.groundVehicleSlot = parked;
      pts.push(
        { pos: new THREE.Vector3(31.2, 0, parked.slot.z) },
        { pos: new THREE.Vector3(parked.slot.x, 0, parked.slot.z) }
      );
    } else {
      const parked = a.groundVehicleSlot || groundParkedMotos[a.emp.id % groundParkedMotos.length];
      a.groundVehicleSlot = parked;
      pts.push(
        { pos: new THREE.Vector3(31.2, 0, parked.slot.z) },
        { pos: new THREE.Vector3(parked.slot.x, 0, parked.slot.z) }
      );
    }
    a.taskText = a.commuteMode === 'car' ? '🅿️ Ra Nhà để xe phía sau lấy ô tô về qua Cổng Ô tô' : '🛵 Ra Nhà để xe phía sau lấy xe máy về qua Cổng Xe máy';
  } else if (usesMetro) {
    // Ra về bằng tàu điện trên cao: qua Cổng chính -> lên cầu thang Ga Văn Khê -> qua cửa kính đầu cầu thang -> sân ga Bắc
    pts.push(
      { pos: new THREE.Vector3(LOBBY_X, 0, HQ_OZ) },
      { pos: new THREE.Vector3(LOBBY_X, 0, LOBBY_Z) },
      { pos: new THREE.Vector3(GATE_X + ((a.emp.id % 3) - 1) * 0.8, 0, GATE_Z) },
      { pos: new THREE.Vector3(-31.2, 0.08, 26.25) },
      { pos: new THREE.Vector3(-16.2, METRO_Y + 0.05, 26.25) },
      { pos: new THREE.Vector3(-14.5, METRO_Y + 0.14, 26.25) },
      { pos: new THREE.Vector3(-14.5, METRO_Y + 0.14, METRO_Z - 4.5) }
    );
    a.taskText = '🚇 Hết giờ làm, đang lên Ga Văn Khê bắt tàu điện về nhà';
  } else {
    const exitTarget = new THREE.Vector3(a.emp.id % 4 === 0 ? 22.0 : -26, 0, 26.2);
    pts.push(
      { pos: new THREE.Vector3(LOBBY_X, 0, HQ_OZ) },
      { pos: new THREE.Vector3(LOBBY_X, 0, LOBBY_Z) },
      { pos: new THREE.Vector3(GATE_X + ((a.emp.id % 3) - 1) * 0.9, 0, GATE_Z) },
      { pos: exitTarget }
    );
    a.taskText = '🏠 Hết giờ làm, đang đi bộ trở về nhà';
  }
  a.path = pts;
  a.pathIdx = 0;
}

function triggerShiftTransition(toWork) {
  if (toWork) {
    addLog('🌅 <b>Buổi sáng:</b> Nhân sự toàn công ty bắt đầu di chuyển tới chỗ làm!', 'ceo');
    agentList.forEach((a, idx) => {
      if (a.emp.status === 'fired') return;
      setTimeout(() => {
        if (!isNight) {
          if ((a.commuteMode === 'car' || a.commuteMode === 'moto') && idx < 18) {
            spawnCommuterCar('rear_arrive', a, a.commuteMode);
          } else {
            triggerCommuteIn(a, false);
          }
        }
      }, idx * 240);
    });
  } else {
    const canOvertime = overtimeEnabled && simHour >= 18.0 && simHour < 22.0;
    let otCount = 0;
    if (canOvertime) {
      agentList.forEach(a => {
        if (a.emp.status === 'fired' || a.emp.id === 3 || a.emp.id === 4 || a.emp.id === 69) return;
        if (a.emp.id % 2 === 1) otCount++;
      });
      addLog(`🌙 <b>Buổi tối (18:00+):</b> Công ty cho phép <b>${otCount} nhân sự tăng ca tối</b> (+150% lương giờ cộng lương tháng). Các nhân sự còn lại tan ca về nhà (tàu điện/xe/đi bộ)!`, 'ceo');
    } else {
      addLog('🌙 <b>Tan ca (18:00+):</b> Nhân viên tạm ngưng công việc và trở về nhà!', 'walk');
    }
    agentList.forEach((a, idx) => {
      if (a.emp.status === 'fired') return;
      const isSecurity = a.emp.id === 3 || a.emp.id === 4 || a.emp.id === 69;
      if (canOvertime && !isSecurity && a.emp.id % 2 === 1) {
        a.emp.isOvertime = true;
        a.shiftState = 'working';
        a.state = 'sitting';
        a.taskText = '🌙 Tăng ca tối (+150% lương giờ & cộng lương tháng)';
        if (idx % 6 === 0) saySpeech(a, 'Tối nay mình ở lại tăng ca làm thêm kiếm lương +150% nhé!', 4.2, '#fde047');
        return;
      }
      a.emp.isOvertime = false;
      setTimeout(() => {
        if (isNight) triggerCommuteOut(a);
      }, idx * 210);
    });
  }
  updateMiniStats();
}

// Khởi động ban đầu cho vài nhân sự vừa tới cổng / nhà xe đi làm để thấy ngay nhịp sống buổi sáng
[9, 14, 22, 25].forEach((empId, i) => {
  const ag = agentMap[empId];
  if (ag) {
    ag.shiftState = 'at_home';
    ag.state = 'at_home';
    ag.g.visible = false;
    setTimeout(() => {
      if (!isNight) {
        if (ag.commuteMode === 'car' || ag.commuteMode === 'moto') {
          spawnCommuterCar('rear_arrive', ag, ag.commuteMode);
        } else {
          triggerCommuteIn(ag, false);
        }
      }
    }, 900 + i * 1100);
  }
});

// Hệ thống Khách / Đối tác bên ngoài tới công ty làm việc
const VISITOR_PROFILES = [
  { role: 'Tác giả Khách mời',   name: 'Trần Minh Khôi', shirt: 0x0ea5e9, targetRoom: 'writing',   line: 'Chào cả nhà, mình mang kịch bản hợp tác mới tới phòng Sáng tác!' },
  { role: 'Đối tác Truyền thông',name: 'Lê Bảo Ngọc',    shirt: 0xec4899, targetRoom: 'media',     line: 'Bên mình sang họp chiến dịch Viral TikTok với phòng Media!' },
  { role: 'Giao ấn phẩm In',     name: 'Nguyễn Văn Hùng',shirt: 0xf59e0b, targetRoom: 'reception', line: 'Có bưu kiện sách mẫu & hợp đồng gửi Quầy Lễ tân ạ!' },
  { role: 'Cố vấn Nội dung',     name: 'Phạm Quốc Bảo',  shirt: 0x6366f1, targetRoom: 'deputy',    line: 'Mình tới trao đổi chuyên môn với Phó TGĐ Vũ Tuấn Minh!' }
];
const visitors = [];
let visitorCounter = 0;

function spawnExternalVisitor() {
  if (isNight || visitors.length >= 2) return;
  const prof = VISITOR_PROFILES[visitorCounter++ % VISITOR_PROFILES.length];
  const g = new THREE.Group();
  const shirtMat = getCachedLambertMat(prof.shirt);
  const legMat = getCachedLambertMat(0x1e293b);
  const skinMat = _pedSkinLambertMat;
  const head = new THREE.Mesh(pedHeadGeo, skinMat);
  head.position.y = 1.5; g.add(head);
  const torso = new THREE.Mesh(pedTorsoGeo, shirtMat);
  torso.position.y = 1.06; g.add(torso);
  const lLeg = new THREE.Mesh(pedThighGeo, legMat); lLeg.userData.noMerge = true; lLeg.position.set(-0.08, 0.5, 0); g.add(lLeg);
  const rLeg = new THREE.Mesh(pedThighGeo, legMat); rLeg.userData.noMerge = true; rLeg.position.set(0.08, 0.5, 0); g.add(rLeg);
  const lArm = new THREE.Mesh(pedArmGeo, shirtMat); lArm.userData.noMerge = true; lArm.position.set(-0.2, 1.0, 0); g.add(lArm);
  const rArm = new THREE.Mesh(pedArmGeo, shirtMat); rArm.userData.noMerge = true; rArm.position.set(0.2, 1.0, 0); g.add(rArm);
  mergeMeshesWithVertexColors(g, _agentLambertMat);

  const bubble = createSpeechBubbleSprite();
  g.add(bubble.sprite);
  g.position.set(18, 0, 26.2);
  cityGroup.add(g);

  const targetR = roomMap[prof.targetRoom] || roomMap.reception;
  const targetY = getFloorY(targetR.floor);
  const inPath = [
    new THREE.Vector3(GATE_X, 0, GATE_Z),
    new THREE.Vector3(GATE_X, 0, 15.0),
    new THREE.Vector3(LOBBY_X, 0, LOBBY_Z),
    new THREE.Vector3(LOBBY_X, 0, HQ_OZ + 3.0)
  ];
  if (prof.targetRoom !== 'reception') {
    inPath.push(new THREE.Vector3(LOBBY_X, 0, HQ_OZ));
    if (targetR.floor > 1) {
      inPath.push(...buildElevatorOrStairSteps(1, targetR.floor, true, visitorCounter));
    }
    inPath.push(new THREE.Vector3(targetR.x, targetY, HQ_OZ));
    inPath.push(getRoomDoorInsidePoint(targetR, targetY));
    inPath.push(new THREE.Vector3(targetR.x, targetY, targetR.z + (isNorthRoom(targetR) ? 1.2 : -1.2)));
  } else {
    inPath.push(new THREE.Vector3(LOBBY_X, 0, HQ_OZ));
    inPath.push(new THREE.Vector3(targetR.x, 0, targetR.z + 1.2));
  }

  bubble.drawBubble(`${prof.name} (${prof.role})`, `Xin chào! ${prof.line}`, '#38bdf8');
  bubble.sprite.visible = bubblesEnabled;

  visitors.push({
    g, lLeg, rLeg, lArm, rArm, bubble, prof,
    inPath, outPath: [...inPath].reverse().concat([new THREE.Vector3(-24, 0, 26.2)]),
    pathIdx: 0, phase: 'in', waitTimer: 4.0, walkPhase: 0, speechTimer: 4.5,
    greetedSec: false, greetedRec: false
  });

  addLog(`🤝 <b>Khách ngoài (${escapeHtml(prof.role)} – ${escapeHtml(prof.name)})</b> đang vào công ty làm việc.`, 'ceo');
  addReport({ from: `${prof.name} (${prof.role})`, roomId: prof.targetRoom, text: `Khách bên ngoài đến làm việc: "${prof.line}"` });
}

// Báo cáo khởi tạo ban đầu
addReport({ from: 'Vũ Tuấn Minh (Phó TGĐ)', roomId: 'deputy', text: 'Truyện TN-2026-08 "Chuyến tàu cuối cùng lúc 0 giờ" đã sẵn sàng kiểm duyệt và trình lên Trần Đức Anh.' });
addReport({ from: 'Huỳnh Tuấn Anh (Trưởng Bảo vệ)', roomId: 'security', text: 'Cổng chính, 2 bãi xe và sân sau an toàn.' });
updateMiniStats();

// Mô phỏng tự động hội thoại, công việc & khách ngoài (chỉ chạy trong giờ làm việc)
let evIdx = 0;
setInterval(() => {
  if (!autoSim) return;
  const roll = evIdx % 5;
  if (roll === 0 || roll === 3) {
    const pair = DEPT_DIALOGUES[Math.floor(Math.random() * DEPT_DIALOGUES.length)];
    const a = agentMap[pair[0]], b = agentMap[pair[1]];
    if (a && b && a.shiftState === 'working' && b.shiftState === 'working') {
      saySpeech(a, pair[2], 4.2, '#f472b6');
      setTimeout(() => { if (!isNight) saySpeech(b, pair[3], 4.2, '#4ade80'); }, 1600);
      addLog(`🗣️ <b>${escapeHtml(a.emp.name)}</b> ⇄ <b>${escapeHtml(b.emp.name)}</b>: <i>"${escapeHtml(pair[2])}"</i>`, 'talk');
    }
  } else if (roll === 1) {
    const pairs = [[10, 7, 'Outline_Truyen09.docx'], [7, 19, 'Draft_ChuongMoi.docx'], [19, 21, 'FinalScript_QA.docx']];
    const p = pairs[evIdx % pairs.length];
    const a = agentMap[p[0]], b = agentMap[p[1]];
    if (a && b && a.state === 'sitting' && a.shiftState === 'working' && b.shiftState === 'working') {
      walkAndDeliver(p[0], p[1], p[2]);
    }
  } else if (roll === 2) {
    const pcPairs = [[7, 15, 'KiemTraDaoVan.docx'], [21, 2, 'Video_Preview90s.mp4'], [20, 24, 'BaoCao_KPI_Ngay.xlsx']];
    const p = pcPairs[evIdx % pcPairs.length];
    const a = agentMap[p[0]], b = agentMap[p[1]];
    if (a && b && a.shiftState === 'working' && b.shiftState === 'working') {
      sendDigitalDocument(p[0], p[1], p[2]);
    }
  } else if (roll === 4) {
    spawnExternalVisitor();
  }
  evIdx++;
}, 5600);

// =========================================================================
// 10. VÒNG LẶP ANIMATION 60FPS – CHU KỲ MẶT TRỜI/MẶT TRĂNG, THỜI TIẾT & VẬT LÝ
// =========================================================================
const clock = new THREE.Clock();
const dayTop = new THREE.Color(0x0284c7), nightTop = new THREE.Color(0x020617);
const dayHoriz = new THREE.Color(0xbfe0f5), nightHoriz = new THREE.Color(0x0f172a);
const dayBot = new THREE.Color(0x86efac), nightBot = new THREE.Color(0x070d1c);
const daySunCol = new THREE.Color(0xfff3d6), dawnSunCol = new THREE.Color(0xfb923c), nightMoonCol = new THREE.Color(0x93c5fd);
const rainSkyTint = new THREE.Color(0x475569), snowSkyTint = new THREE.Color(0xcbd5e1);
const grassNormal = new THREE.Color(0xffffff), grassSnow = new THREE.Color(0xeef6ff);
const snowEmissiveCol = new THREE.Color(0xdbeafe);



window.toggleCamDock = (force) => {
  const dock = document.getElementById('camDock');
  const arrow = document.getElementById('camToggleArrow');
  if (!dock) return;
  const open = typeof force === 'boolean' ? force : !dock.classList.contains('is-open');
  dock.classList.toggle('is-open', open);
  if (arrow) arrow.innerText = open ? '▼' : '▲';
};

// === ENGINE KỸ NĂNG THẬT – KỊCH BẢN ĐỘC BẢN – VIDEO EDIT DỰNG SẴN ===
const financeStats = { totalRevenue: 0, totalViews: 0, totalRoyalties: 0 };
let activeReaderStoryId = null;
const GLOBAL_TTS_BYTES_CACHE = new Map();

function setGlobalTtsBytesCache(k, buf) {
  if (GLOBAL_TTS_BYTES_CACHE.has(k)) GLOBAL_TTS_BYTES_CACHE.delete(k);
  GLOBAL_TTS_BYTES_CACHE.set(k, buf);
  if (GLOBAL_TTS_BYTES_CACHE.size > 180) {
    const oldest = GLOBAL_TTS_BYTES_CACHE.keys().next().value;
    GLOBAL_TTS_BYTES_CACHE.delete(oldest);
  }
}

function hashStorySeed(str = '') {
  let h = 2166136261;
  const s = String(str || '');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function inferStorySceneKey(title = '', genre = '') {
  const s = `${title} ${genre}`.toLowerCase();
  if (/(tàu|ga |sân ga|vé tàu|0 giờ)/.test(s)) return 'midnight_train';
  if (/(phố cổ|gác đèn|trà chanh|hàng ngang|đèn phố)/.test(s)) return 'lantern_street';
  if (/(cà phê|quán|trà sữa|bar)/.test(s)) return 'night_cafe';
  if (/(xe buýt|chuyến xe|buýt)/.test(s)) return 'midnight_bus';
  if (/(hợp đồng|năm 30 tuổi|ai|viễn tưởng)/.test(s)) return 'cyber_contract';
  if (/(đồng hồ|mất điện|bí ẩn|trinh thám|điệp viên|mật mã)/.test(s)) return 'clock_mystery';
  if (/(giếng cổ|trường an|kiếm|cổ trang|xuyên không)/.test(s)) return 'ancient_well';
  if (/(bữa cơm|gia đình|ba thế hệ|chữa lành)/.test(s)) return 'family_dinner';
  if (/(lưu bút|đại học|12a3|2016|tin nhắn|ngôn tình|học đường)/.test(s)) return 'school_sunset';
  if (/(hòn đảo|sinh tồn|phiêu lưu|sóng)/.test(s)) return 'island_survival';
  if (/(đám mây|chú mèo|cổ tích|thiếu nhi)/.test(s)) return 'cloud_magic';
  if (/(tầng 40|đấu thầu|sếp tổng|thương trường|hài hước)/.test(s)) return 'office_comedy';
  const keys = ['midnight_train', 'lantern_street', 'night_cafe', 'clock_mystery', 'family_dinner', 'school_sunset', 'cyber_contract'];
  return keys[hashStorySeed(title) % keys.length];
}

const PLATFORM_RPM_VND = {
  'YouTube': 28000,          // VNĐ / 1.000 lượt xem
  'Facebook': 18000,
  'TikTok': 9500,
  'Instagram Reels': 12000,
  'Threads': 6000,
  'Spotify Podcast': 22000
};

const STORY_GENRES = [
  'Tâm lý – Giả tưởng',
  'Trinh thám – Bí ẩn',
  'Ngôn tình – Đời thường',
  'Kinh dị nhẹ – Đêm khuya',
  'Khoa học viễn tưởng AI',
  'Cổ trang – Kiếm hiệp',
  'Xuyên không – Trọng sinh',
  'Chữa lành – Gia đình',
  'Học đường – Thanh xuân',
  'Hài hước – Châm biếm',
  'Phiêu lưu – Sinh tồn',
  'Đô thị – Thương trường',
  'Hành động – Điệp viên',
  'Thiếu nhi – Cổ tích'
];

function initGenreSelector() {
  const sel = document.getElementById('newStoryGenre');
  if (!sel) return;
  sel.innerHTML = STORY_GENRES.map(g => `<option value="${escapeHtml(g)}">${escapeHtml(g)}</option>`).join('');
}
initGenreSelector();

function getRoomEfficiency(roomId) {
  const staff = EMPLOYEES.filter(e => e.room === roomId && e.status !== 'fired' && e.status !== 'suspended');
  if (staff.length === 0) return { avgKpi: 50, skillsText: 'Thiếu nhân sự vận hành' };
  const avgKpi = staff.reduce((s, e) => s + e.kpiScore, 0) / staff.length;
  const skillsText = staff.map(e => `${e.name} (${e.skills[0]})`).join(', ');
  return { avgKpi, skillsText };
}

const STORY_SCENARIO_BANK = {
  'Chuyến tàu cuối cùng lúc 0 giờ': {
    sceneKey: 'midnight_train',
    hero: 'Nam (Nhân viên trực ga), Hạ Vy (Cô gái mang vali xanh), Bé Tin (Cậu bé đi lạc) và Ông Năm (Lái tàu già sắp nghỉ hưu)',
    hook: 'Chuyến tàu không có trên bảng lịch chạy bỗng dừng đúng sân ga số 4 lúc 00:00, mang theo hành khách của mười năm trước.',
    body: `[KỂ]: 23 giờ 58 phút, sương đêm phủ trắng đường ray sắt lạnh ngắt ở sân ga cũ. Đúng tiếng chuông 0 giờ, ánh đèn pha vàng rực của chuyến tàu mang số hiệu 00 bất ngờ rẽ sương tiến vào.
[NAM_LỚN]: Không thể nào! Đường ray số 4 đã ngừng chạy từ năm 2016 rồi mà, tại sao bảng đồng hồ ga lại tự động nhảy sáng và mở barie đón đoàn tàu này?
[NỮ_TRẺ]: Xin lỗi anh... cho em hỏi ga này có phải điểm dừng cuối để gặp lại người từng giữ nửa tấm vé màu xanh không?
[TRẺ_EM]: Chú ơi nhìn toa số 3 kìa! Đồng hồ quả lắc bên trong đang chạy ngược chiều kim đồng hồ kìa chú ơi!
[KỂ]: Nam rọi đèn pin vào tấm vé giấy ố vàng trong tay Hạ Vy. Trên mép vé in đúng chữ ký của anh từ hồi sinh viên, kèm dòng hẹn gặp nhau sau mười năm trưởng thành.
[ÔNG_LÃO]: Này cậu nhân viên trẻ, tôi đã cầm lái chuyến tàu ký ức này suốt ba mươi năm. Chỉ những ai còn mang món nợ lời hứa chưa tròn mới nhìn thấy nó dừng bánh lúc 0 giờ.
[NỮ_TRẺ]: Mười năm trước em rời ga trong cơn bão mà không kịp nói lời từ biệt. Anh còn giữ nửa tấm vé còn lại chứ?
[NAM_LỚN]: Tôi luôn cất nó trong cuốn sổ trực suốt mười năm qua! Tôi cứ tưởng mình sẽ không bao giờ còn cơ hội trả lại nó tận tay em nữa.
[TRẺ_EM]: Tàu sắp hú còi chuyển bánh rồi kìa anh chị ơi, trăng ngoài cửa sổ sáng rực cả bầu trời luôn!
[KỂ]: Ông Năm kéo nhẹ cần còi hơi vang vọng cả đêm thâu. Cánh cửa tàu khép lại dịu dàng, để lại hai người bạn cũ đứng bên nhau dưới ánh đèn sân ga vừa hửng sáng.`
  },
  'Người gác đèn phố cổ': {
    sceneKey: 'lantern_street',
    hero: 'Cụ Minh (Người thắp đèn lồng phố cổ), Thảo (Nữ phóng viên trẻ), Bé Gạo (Cô bé bán tò he) và Huy (Kiến trúc sư bảo tồn)',
    hook: 'Mỗi đêm cứ 22 giờ, ngọn đèn dầu số 38 giữa ngõ nhỏ Hà Nội lại tự đổi màu xanh báo hiệu một bí mật khu phố.',
    body: `[KỂ]: Mặt đường lát đá xanh ngõ Hàng Bạc còn ướt ánh mưa phùn. Cụ Minh lặng lẽ nâng chiếc sào tre thắp sáng ngọn đèn lồng treo trước mái ngói rêu phong.
[ÔNG_LÃO]: Từng ngọn đèn trên dãy phố này đều nhớ tên chủ nhân cũ của nó. Ngọn đèn số 38 đêm nay lại rung chuông đồng rồi các cháu ạ.
[NỮ_TRẺ]: Bác Minh ơi, cháu là Thảo bên tạp chí kiến trúc! Cháu phát hiện dấu khắc cổ dưới chân cột đèn này khớp với bản vẽ ngôi nhà bị thất lạc năm 1945!
[TRẺ_EM]: Cô Thảo với ông ơi! Lúc nãy quả bóng của cháu lăn vào hốc tường bên đèn, cháu thấy bên trong có hộp thiếc đựng bức thư cũ ạ!
[KỂ]: Kiến trúc sư Huy vội soi đèn kiểm tra mảng gạch hoa cổ sau lớp rêu xanh. Quả thực có một ngăn bí mật được giấu khéo léo đằng sau phiến đá khắc hình hoa sen.
[NAM_LỚN]: Đây là bản thiết kế nguyên bản của cả dãy nhà cổ mà thành phố tìm kiếm suốt nhiều năm! Người gác đèn năm xưa đã giấu nó để tránh thất lạc trong chiến tranh.
[BÀ_LÃO]: Mẹ tôi hồi trẻ từng dặn nếu có người trẻ biết trân trọng ký ức phố cổ tìm tới, ngọn đèn sẽ dẫn đường cho họ thấy hộp báu vật ấy.
[NỮ_TRẺ]: Vậy từng ánh đèn ông thắp suốt bốn mươi năm qua chính là để giữ nguyên vẹn linh hồn của khu phố này chờ ngày trao lại!
[TRẺ_EM]: Đẹp quá chú ơi! Toàn bộ dãy đèn lồng trên cao đều sáng rực vàng ấm áp cả con ngõ rồi!
[KỂ]: Tiếng rao đêm vang xa hòa cùng ánh sáng dịu dàng từ những chiếc đèn lồng cổ, nối dài câu chuyện nghìn năm văn hiến qua bao thế hệ.`
  },
  'Quán cà phê chỉ mở cửa sau nửa đêm': {
    sceneKey: 'night_cafe',
    hero: 'Kiên (Chủ quán pha chế ít nói), My (Cô gái mất ngủ), Bé Ken (Cậu nhóc ôm mèo) và Bác Sáu (Nhạc sĩ về hưu)',
    hook: 'Tấm biển gỗ trước cửa quán chỉ lật mặt "MỞ CỬA" từ 00:00 đến 04:00 sáng, phục vụ duy nhất món cà phê đánh đổi bằng một câu chuyện thật.',
    body: `[KỂ]: Sau nửa đêm, cả con phố chìm vào tĩnh lặng, chỉ còn ánh đèn neon hổ phách từ tiệm cà phê nhỏ tỏa hơi ấm qua khung kính đọng sương.
[NAM_LỚN]: Quán không bán bằng tiền đâu cô gái trẻ. Ở đây, một ly nâu nóng được pha theo đúng cảm xúc câu chuyện cô sẵn lòng kể ra.
[NỮ_TRẺ]: Anh pha giùm em một ly thật đắng nhé... Hôm nay em vừa nộp đơn nghỉ việc sau năm năm đánh mất chính mình trong vòng xoáy áp lực.
[ÔNG_LÃO]: Haha, tiếng đàn piano góc quán này nghe nhiều tâm sự lắm rồi cháu gái ạ. Năm xưa bác cũng từng trắng tay ngay ở tuổi ba mươi.
[TRẺ_EM]: Chú chủ quán ơi cho cháu xin cốc sữa ấm mang về cho mẹ nhé, mẹ cháu trực ca đêm ngoài cổng chợ sắp tan ca rồi ạ!
[KỂ]: Kiên gật đầu hiền hậu, đặt trước mặt bé Ken cốc sữa mật ong bốc khói và một chiếc bánh quy gừng thơm lừng hoàn toàn miễn phí.
[NỮ_TRẺ]: Nhìn cậu bé ôm cốc sữa ấm chạy về đón mẹ dưới mưa, tự dưng em thấy mọi bế tắc ban nãy trở nên nhẹ bẫng lạ thường.
[NAM_LỚN]: Đôi khi chúng ta không cần bỏ cuộc, chỉ cần ngồi xuống uống một ly cà phê lúc nửa đêm để nhớ mình đang cố gắng vì điều gì.
[ÔNG_LÃO]: Để bác dạo nốt khúc nhạc bình minh tặng hai bạn trẻ nhé, ngoài kia phố sắp sáng rồi!
[KỂ]: Khi đồng hồ điểm 4 giờ sáng, tấm biển gỗ lại nhẹ nhàng xoay về mặt "Hẹn gặp đêm mai", giữ lại chút hương cà phê nồng nàn cho những trái tim cần chốn dừng chân.`
  },
  'Tin nhắn gửi nhầm vào năm 2016': {
    sceneKey: 'school_sunset',
    hero: 'Vy (Cô gái năm 2026), Tuấn (Chàng trai ở thời điểm 2016), Bé Bo (Em trai nghịch ngợm) và Cô Mai (Giáo viên chủ nhiệm cũ)',
    hook: 'Chiếc điện thoại vỡ màn hình bỗng gửi thành công một tin nhắn quay ngược đúng 10 năm về buổi chiều trước kỳ thi đại học.',
    body: `[KỂ]: Ánh hoàng hôn nhuộm đỏ sân trường cũ ngày họp lớp. Vy bấm gửi tin nhắn vào số máy cũ từ thời học sinh, không ngờ màn hình bỗng hiện chữ "Đã xem lúc 17:15 năm 2016".
[NỮ_TRẺ]: Khoan đã... Ai đang cầm số máy này? Hôm nay là ngày mấy vậy, đừng trêu mình giữa buổi họp lớp nhé!
[NAM_TRẺ]: Ơ lạ nhỉ, hôm nay là chiều 18 tháng 6 năm 2016 mà! Bạn là ai sao biết tên lớp 12A của tụi mình và cả chiếc móc khóa mình làm rơi ngoài cổng?
[TRẺ_EM]: Chị Vy ơi sao mặt chị tái mét vậy, điện thoại chị tự nhiên phát sáng xanh lè kìa!
[KỂ]: Tim Vy đập thình thịch khi nhận ra đầu dây bên kia chính là cậu bạn thân Tuấn ở thời điểm mười năm trước — đúng ngày cậu suýt bỏ lỡ chuyến xe quyết định cuộc đời.
[NỮ_TRẺ]: Nghe kỹ này Tuấn! Đừng quay lại phòng học lấy chiếc áo khoác lúc 6 giờ tối nay, hãy bắt ngay chuyến xe đi thi đúng giờ đi nhé!
[NỮ_LỚN]: Vy ơi vào chụp ảnh kỷ yếu với cô đi em, mấy hôm nay em vẫn còn tiếc chuyện năm 2016 không kịp gặp Tuấn trước giờ lên đường à?
[NAM_TRẺ]: Cảm ơn bạn bí ẩn nhiều lắm! Mình vừa kịp lên chuyến xe cuối rồi, nhất định mười năm sau mình sẽ quay về gặp lại người bạn đã nhắc nhở mình hôm nay!
[KỂ]: Đúng khoảnh khắc ấy, màn hình tin nhắn khẽ rung lên lần cuối rồi hóa thành dòng chữ hiện tại: "Anh đã về đứng trước cổng trường rồi đây Vy ơi!"
[KỂ]: Nắng chiều òa vỡ trên tán phượng vĩ đỏ rực, khép lại điều kỳ diệu suốt một thập kỷ chờ đợi.`
  },
  'Chuyến xe buýt số 13 không có điểm dừng': {
    sceneKey: 'midnight_bus',
    hero: 'Phong (Sinh viên trực đêm), Hà (Cô gái cầm ô đỏ), Bé Tý (Cậu bé đội mũ len) và Bác Tài Lộc (Tài xế xe buýt kỳ cựu)',
    hook: 'Lên nhầm chuyến xe buýt cuối cùng lúc 23:55, mọi điểm dừng bên ngoài kính đều trôi ngược về ký ức chưa từng đặt tên.',
    body: `[KỂ]: Cơn mưa đêm xối xả quất ngang trạm xe buýt vắng tanh. Chiếc xe buýt số 13 trờ tới với đèn biển đỏ rực, Phong vội bước lên mà không kịp nhìn kỹ mặt đồng hồ.
[NAM_TRẺ]: Bác tài ơi, xe này có rẽ qua bến Cầu Giấy không ạ? Sao nãy giờ đi hơn hai mươi phút mà bên ngoài chẳng thấy ngã tư đèn đỏ nào vậy?
[NỮ_TRẺ]: Cậu ngồi yên xuống đi... nhìn màn hình LED trên xe kìa, tên trạm tiếp theo không phải tên đường phố mà là "Ngã tư của những điều chưa nói".
[TRẺ_EM]: Anh ơi trên xe mát lạnh ghê, nhưng hộp bánh của em nãy vừa rơi xuống sàn tự dưng biến thành chiếc máy bay giấy màu vàng rồi nè!
[ÔNG_LÃO]: Hành khách đừng sợ. Chuyến xe 13 chỉ đón những ai đang lạc lối giữa bộn bề để chở họ đi ngang qua những trạm ký ức đã đánh rơi thôi.
[NAM_TRẺ]: Kìa! Ngoài khung kính xe hiện ra chính căn nhà cũ hồi nhỏ của mình... nơi lâu lắm rồi mình mải làm việc nên quên gọi điện về cho mẹ!
[NỮ_TRẺ]: Còn góc phố kia là nơi mình đã vội vàng trách nhầm người bạn thân thiết nhất chỉ vì cái tôi quá lớn.
[TRẺ_EM]: Em nhớ bà ngoại quá anh ơi, mai em nhất định xin mẹ cho về thăm bà ngoại đầu tiên!
[ÔNG_LÃO]: Tới bến bình an rồi đấy các bạn trẻ. Cánh cửa xe mở ra lần này sẽ đưa mọi người quay về đúng hiện tại tươi sáng hơn.
[KỂ]: Bước xuống mặt đường vừa tạnh mưa, tiếng chuông thông báo cuộc gọi ấm áp từ gia đình vang lên như khởi đầu dịu dàng nhất sau đêm dài.`
  },
  'Bản hợp đồng ký với chính mình năm 30 tuổi': {
    sceneKey: 'cyber_contract',
    hero: 'Đức Anh 20 tuổi (Nam trẻ đầy nhiệt huyết), Đức Anh 30 tuổi (Nam trưởng thành bản lĩnh), Trợ lý AI Aria (Nữ trẻ) và Giáo sư Trí (Người già thông thái)',
    hook: 'Hệ thống giả lập tương lai cho phép bạn đối thoại trực diện với chính bản thân mình mười năm sau trước khi đặt bút ký.',
    body: `[KỂ]: Ánh sáng xanh lục từ lăng kính holographic chiếu rọi căn phòng nghiên cứu tương lai. Trước mặt chàng trai hai mươi tuổi là bản hợp đồng điện tử mang tên "${'Bản hợp đồng ký với chính mình năm 30 tuổi'}".
[NỮ_TRẺ]: Kết nối dòng thời gian hoàn tất. Tôi là trợ lý AI dẫn đường, chào mừng hai phiên bản của cùng một con người bước vào cuộc đối thoại lịch sử.
[NAM_TRẺ]: Khoan đã, anh chính là tôi vào năm 30 tuổi sao? Tại sao trong ánh mắt anh lại có nhiều vết trầm tư đến thế dù sự nghiệp đã thành công?
[NAM_LỚN]: Vì suốt mười năm qua anh đã chạy quá nhanh để chứng minh bản thân, đến mức suýt đánh mất niềm vui thuần khiết ngày đầu khởi nghiệp.
[TRẺ_EM]: Chú ơi đừng bỏ ước mơ vẽ truyện tranh hồi bé của tụi mình nha, tụi con thích đọc truyện chú kể lắm đó!
[ÔNG_LÃO]: Thuật toán lượng tử không thể tính được hạnh phúc đâu cậu trẻ ạ. Giá trị của bản hợp đồng hôm nay nằm ở lời cam kết cậu dám giữ sự tử tế đến năm 30 tuổi.
[NAM_TRẺ]: Nếu vậy tôi sẽ viết thêm điều khoản thứ tư vào bản hợp đồng này: Thành công nhưng tuyệt đối không đánh mất gia đình và đam mê!
[NAM_LỚN]: Nhìn dòng chữ vừa cập nhật kìa... Toàn bộ chỉ số căng thẳng của tương lai đều biến mất, nhường chỗ cho bầu trời bình minh rực rỡ.
[NỮ_TRẺ]: Giao thức đồng bộ thành công một trăm phần trăm! Tương lai đã chuyển sang nhánh tươi sáng nhất.
[KỂ]: Khi cánh cổng ánh sáng khép lại, chàng trai trẻ mỉm cười đặt bút ký tên — tự tin bước vào hành trình mười năm rực rỡ phía trước.`
  },
  'Chiếc đồng hồ dừng lại đúng lúc mất điện': {
    sceneKey: 'clock_mystery',
    hero: 'Thám tử Hoàng (Nam trưởng thành), Linh (Nữ điều tra viên), Bé Na (Nhân chứng nhí) và Cụ Bảo (Ông lão gác kho)',
    hook: 'Chiếc đồng hồ quả lắc cổ dừng kim đúng 22 giờ 14 phút, hé lộ thủ thuật đánh tráo thời gian tại hiện trường khóa trái.',
    body: `[KỂ]: Tiếng sấm rền vang khiến cả biệt thự mất điện tối om. Khi máy phát dự phòng bật sáng, chiếc đồng hồ đồng cổ giữa sảnh chính bất ngờ dừng hẳn ở mốc 22:14.
[NAM_LỚN]: Mọi người giữ nguyên vị trí! Kẻ lấy trộm tập di chúc mật chắc chắn vẫn còn chưa bước chân ra khỏi căn biệt thự này.
[NỮ_TRẺ]: Nhưng hệ thống báo động ghi nhận cầu dao điện bị ngắt lúc 22:25! Tại sao kim đồng hồ lại dừng sớm hơn tận mười một phút?
[TRẺ_EM]: Chú ơi lúc tối thui cháu nấp dưới chân cầu thang gỗ, cháu nghe thấy tiếng lên dây cót đồng hồ kêu rẹt rẹt ngay bên tai cơ!
[KỂ]: Hoàng lập tức soi kính lúp vào mặt kính đồng hồ đồng. Một sợi tơ mảnh vừa bị kẹp cố ý vào bánh răng để ngụy tạo bằng chứng ngoại phạm giả!
[ÔNG_LÃO]: Khoan đã... người duy nhất trong nhà giữ chìa khóa tủ kính đồng hồ này chính là cháu trai trưởng của ông chủ cũ!
[NỮ_TRẺ]: Nhìn vết mực dạ quang bám trên tay nắm cánh tủ sách đằng kia đi! Tên trộm chưa kịp rời khỏi phòng lưu trữ đâu!
[NAM_LỚN]: Sự thật chỉ có một — dù ngụy tạo sai lệch mười một phút đồng hồ, vết dấu vật lý trên bánh răng vẫn tố cáo toàn bộ kế hoạch.
[TRẺ_EM]: Hoan hô chú thám tử! Hộp tài liệu gốc nằm an toàn ngay sau bức tranh treo tường kia kìa!
[KỂ]: Khi chiếc đồng hồ được tháo sợi tơ và ngân vang tiếng chuông tròn trịa lúc nửa đêm, vụ án khép kín đã được hóa giải trọn vẹn.`
  },
  'Thanh kiếm gỉ dưới giếng cổ thành Trường An': {
    sceneKey: 'ancient_well',
    hero: 'Lâm Phong (Kiếm khách trẻ), Tiểu Vy (Nữ hiệp), Bé Sóc (Cậu bé thôn bên) và Trưởng lão Tùng (Bậc tiền bối)',
    hook: 'Lưỡi kiếm gỉ tưởng chừng vô dụng vớt lên từ giếng cạn bỗng phát sáng giải mã kho lương cứu cả tòa thành bị vây.',
    body: `[KỂ]: Khói sương bảng lảng quanh chiếc giếng đá phủ rêu xanh giữa sân đình cổ Trường An. Lâm Phong kéo dây gàu nặng trĩu lên, kinh ngạc chạm phải một thanh kiếm đồng phủ gỉ xanh.
[NAM_TRẺ]: Lạ thật... Trên thân kiếm rỉ sét này khắc những đường rãnh khớp y hệt chiếc khóa đồng cổng thành Đông!
[TRẺ_EM]: Đại ca ơi đừng vứt bỏ nó nhé! Tối qua đom đóm bay quanh miệng giếng xếp thành hình mũi tên chỉ thẳng xuống đáy giếng này đấy ạ!
[NỮ_TRẺ]: Khoan đã! Khi nhúng đầu kiếm vào nước mưa, lớp gỉ trôi ra để lộ bản đồ thủy đạo dẫn thẳng vào kho lương dự phòng dưới lòng đất!
[ÔNG_LÃO]: Ta sống tám mươi tuổi nơi cổ thành này, hôm nay mới được tận mắt thấy thần khí gia truyền năm xưa tái xuất cứu dân qua cơn nguy biến.
[NAM_TRẺ]: Không còn thời gian chần chừ nữa! Trước khi quân địch đóng chặt cửa sông lúc rạng đông, ta phải mở thông đường thủy đạo ngay đêm nay!
[NỮ_TRẺ]: Muội sẽ cầm đuốc giữ hiệu ở cửa đình cổ cùng các cụ cao niên bảo vệ bản đồ này!
[TRẺ_EM]: Đoàn thuyền chở gạo đang tiến sát bến đá rồi các huynh tỉ ơi! Lửa đuốc sáng rực cả dòng sông luôn!
[ÔNG_LÃO]: Bảo vật không nằm ở sắc bén của lưỡi gươm, mà nằm ở tấm lòng trượng nghĩa biết hy sinh vì muôn dân của các cháu.
[KỂ]: Ánh bình minh rực hồng chiếu xuống mặt giếng trong vắt, khắc ghi câu chuyện bất tử về lòng quả cảm giữa đất trời Trường An.`
  },
  'Bữa cơm tối có đủ ba thế hệ sau mười năm xa cách': {
    sceneKey: 'family_dinner',
    hero: 'Ông Nội (Người già hiền từ), Chị Minh Anh (Nữ trưởng thành), Cậu Út Khoa (Nam trẻ mới về nước) và Bé Bông (Cháu nhỏ)',
    hook: 'Chiếc ghế trống suốt một thập kỷ bên mâm cơm chiều cuối năm rốt cuộc cũng có người gõ cửa trở về.',
    body: `[KỂ]: Mưa phùn cuối năm lất phất ngoài hiên nhà ngói cũ. Trên chiếc bàn gỗ tròn giữa bếp, nồi canh chua cá bốc khói nghi ngút thơm lừng góc sân.
[ÔNG_LÃO]: Lại thêm một mùa gió bấc nữa rồi... Không biết chuyến bay từ phương xa của thằng Khoa năm nay có kịp về ăn cơm tất niên với cả nhà không.
[NỮ_LỚN]: Bố cứ yên tâm mặc thêm áo ấm đi ạ, lát nữa chắc em út gọi video về chúc Tết bố như mọi năm thôi.
[TRẺ_EM]: Ông nội ơi! Ngoài cổng có chú nào kéo vali to đùng giống chú Khoa trong ảnh treo trên tường đang đứng cười kìa ông ơi!
[KỂ]: Tiếng kẹt cổng gỗ vang lên khe khẽ. Chàng trai với chiếc áo khoác còn đọng sương đêm bước vào, đôi mắt đỏ hoe ôm chầm lấy người cha tóc bạc.
[NAM_TRẺ]: Bố ơi... chị Hai, bé Bông ơi... Con về ăn cơm nhà mình đây rồi! Mười năm đi khắp nơi, chẳng bữa tiệc nào bằng mâm cơm canh chua của bố!
[ÔNG_LÃO]: Thằng bé này lớn tướng thế này rồi mà vẫn khóc nhè! Ngồi xuống ngay kẻo canh nguội, hôm nay nhà mình đủ mặt ba thế hệ rồi!
[NỮ_LỚN]: Để chị xới cho cậu Út bát cơm đầu tiên thật đầy nha, bé Bông cũng hát tặng cả nhà một bài nào!
[TRẺ_EM]: Chúc mừng gia đình đoàn viên! Mâm cơm nhà mình hôm nay là ngon nhất thế giới ạ!
[KỂ]: Ánh đèn vàng ấm áp tỏa khắp gian bếp nhỏ, sưởi ấm cả mùa đông lạnh giá bằng tình thân chẳng gì thay thế được.`
  },
  'Chú mèo biết nói chuyện với những đám mây': {
    sceneKey: 'cloud_magic',
    hero: 'Bé Bông (Em nhỏ mơ mộng), Mèo Mướp (Giọng nói ngộ nghĩnh trẻ thơ), Chị Gió (Nữ trẻ dịu dàng) và Ông Trăng (Người già nhân hậu)',
    hook: 'Đêm trăng rằm, chú mèo nhỏ nhảy lên mái ngói và rủ cô bé cùng leo thang cầu vồng lên sửa chiếc đèn cho những đám mây buồn.',
    body: `[KỂ]: Đêm rằm tháng Tám, bầu trời lấp lánh như rải kim tuyến bạc. Chú mèo Mướp khẽ rung râu, nhìn lên bầu trời rồi cất tiếng nói trong veo khiến bé Bông tròn xoe mắt.
[TRẺ_EM]: Bông ơi! Đám mây út trên kia đang khóc thút thít vì bị gió thổi lạc mất chiếc chuông bạc, mình trèo lên an ủi bạn ấy đi!
[NỮ_TRẺ]: Để chị Gió thổi nhẹ tấm thảm lá bàng nâng hai bạn nhỏ bay lên tầng mây trắng nhé, nắm chặt tay vào nào!
[KỂ]: Chỉ trong chớp mắt, Bông và chú mèo Mướp đã đặt chân lên lớp mây bồng bềnh mềm mại như kẹo bông gòn tỏa hương hoa nhài.
[ÔNG_LÃO]: Ha ha, hoan nghênh hai vị khách tí hon lên thăm vương quốc sao trời của Ông Trăng! Các cháu tìm giúp đám mây chiếc chuông phát sáng nhé!
[TRẺ_EM]: Nhìn kìa mèo Mướp! Chiếc chuông bạc mắc kẹt ngay bên vầng sao Hôm lấp lánh kia kìa!
[NỮ_TRẺ]: Tiếng chuông vừa rung lên, từng giọt sao vàng lập tức biến thành những hạt mưa mát lành tưới xanh vườn cây bên dưới!
[ÔNG_LÃO]: Cảm ơn tấm lòng dũng cảm và biết chia sẻ của hai cháu. Hãy nhận lấy hạt giống hoa ánh trăng này mang về gieo trước hiên nhà!
[TRẺ_EM]: Chúc Ông Trăng và các đám mây ngủ ngon nhé, hẹn mùa trăng sau tụi cháu lại lên chơi ạ!
[KỂ]: Khi nắng mai rạng rỡ hé sau rặng tre, Bông thức dậy với nụ cười tươi rói và khóm hoa nở rộ ánh vàng rực rỡ ngoài sân.`
  }
};

function getGenreTemplate(genre, title) {
  const cleanTitle = String(title || '').trim();
  const partMatch = cleanTitle.match(/\s*\(Phần (\d+)\)$/i);
  const baseTitle = cleanTitle.replace(/\s*\(Phần \d+\)$/i, '').trim();
  const applyPartVariant = (tpl) => {
    if (!partMatch) return tpl;
    const ep = partMatch[1];
    return {
      ...tpl,
      hook: `${tpl.hook} (Hồi tiếp theo – Phần ${ep})`,
      body: tpl.body.replace(/^\[KỂ\]:\s*/, `[KỂ]: Sang Phần ${ep} của câu chuyện "${cleanTitle}", `)
    };
  };
  if (STORY_SCENARIO_BANK[cleanTitle]) return STORY_SCENARIO_BANK[cleanTitle];
  if (STORY_SCENARIO_BANK[baseTitle]) return applyPartVariant(STORY_SCENARIO_BANK[baseTitle]);

  const g = genre || '';
  const sceneKey = inferStorySceneKey(cleanTitle, g);
  const h = hashStorySeed(cleanTitle + g);
  const maleNames = ['Hoàng Minh', 'Quốc Bảo', 'Tuấn Kiệt', 'Gia Huy', 'Thành Trung'];
  const femaleNames = ['Ngọc Diệp', 'Minh Thư', 'Thảo Nguyên', 'Khánh Vân', 'Lan Anh'];
  const childNames = ['Bé Sóc', 'Bé Bông', 'Bé Na', 'Bé Tý', 'Bé Khoai'];
  const elderNames = ['Cụ Hải', 'Bà Tư', 'Ông Năm', 'Bác Tâm', 'Trưởng lão Minh'];

  const mName = maleNames[h % maleNames.length];
  const fName = femaleNames[(h + 1) % femaleNames.length];
  const cName = childNames[(h + 2) % childNames.length];
  const eName = elderNames[(h + 3) % elderNames.length];
  const pickDetail = (items, key) => items[hashStorySeed(`${cleanTitle}|${g}|${key}`) % items.length];
  const storyPlace = pickDetail(['ga cáp treo bỏ hoang', 'xưởng rối nước ven sông', 'đài khí tượng trên núi', 'khu tập thể cũ', 'bến phà cuối nguồn', 'nhà kính giữa rừng', 'rạp chiếu phim lưu động', 'kho lưu trữ dưới lòng đất'], 'place');
  const storyArtifact = pickDetail(['chiếc la bàn luôn chỉ về phía người mất tích', 'cuộn băng ghi âm cuộc trò chuyện ngày mai', 'tấm vé có dấu mộc của chuyến tàu chưa chạy', 'chiếc chuông chỉ ngân khi có người nói thật', 'bức ảnh thừa thêm một bóng người', 'mảnh bản đồ đổi hình sau mỗi cơn mưa', 'hộp nhạc giấu thông điệp bị mã hóa', 'bông hoa nở bên trong chiếc đồng hồ vỡ'], 'artifact');
  const storyIncident = pickDetail(['mọi chiếc đèn cùng chớp theo nhịp cầu cứu', 'một cánh cửa khóa kín bỗng mở từ phía bên trong', 'những dấu chân ướt dừng giữa bức tường nguyên vẹn', 'bản tin phát thanh gọi tên người đang nghe', 'cả khu phố nhận cùng một lá thư không đề người gửi', 'một chuyến xe quay lại bến dù không có tài xế'], 'incident');
  const storyMotive = pickDetail(['muốn trả lại danh dự cho người bị kết tội oan', 'đang giữ lời hứa với người chưa kịp trở về', 'muốn ngăn quyết định khiến cả khu phố biến mất', 'đã nhận lỗi thay cho người thân suốt nhiều năm', 'đang bảo vệ bí mật có thể cứu những người mắc kẹt', 'muốn tìm chủ nhân thật sự của món đồ thất lạc'], 'motive');
  const storyChoice = pickDetail(['công khai sự thật dù điều đó làm người thân thất vọng', 'hy sinh cơ hội trở về để cứu người đang mắc kẹt', 'trao bằng chứng cho cộng đồng thay vì giữ lợi ích riêng', 'tin vào nhân chứng bị mọi người nghi ngờ nhất', 'tha thứ cho người từng gây ra biến cố', 'từ bỏ chiến thắng dễ dàng để bảo vệ sự thật'], 'choice');
  const storyReveal = pickDetail(['người để lại manh mối chính là người đồng hành tưởng như xa lạ', 'vật chứng ghi lại một lựa chọn chưa được thực hiện', 'người bị nghi ngờ đã âm thầm che chở cho cả nhóm', 'bí mật nằm trong lời hứa mà hai phía đều nhớ sai', 'địa điểm này được dựng lên để bảo vệ ký ức của cộng đồng', 'người gửi bức thư đang đứng ngay phía sau cánh cửa'], 'reveal');

  if (/Trinh thám|Hành động|Kinh dị/i.test(g)) {
    return {
      sceneKey,
      hero: `${mName} (Điều tra viên), ${fName} (Cộng sự sắc sảo), ${cName} (Nhân chứng nhỏ) và ${eName} (Người nắm giữ quá khứ)`,
      hook: `Tại ${storyPlace}, ${storyIncident}; chỉ ${storyArtifact} có thể giải thích bí ẩn "${cleanTitle}" trước khi nhân chứng cuối cùng biến mất.`,
      mysteryQuestion: `Ai đã để ${storyArtifact} tại ${storyPlace}, và vì sao họ ${storyMotive}?`,
      cliffhanger: `Khi vụ việc tưởng đã khép lại, ${mName} phát hiện ${storyReveal}.`,
      body: `[KỂ]: Đêm buông xuống ${storyPlace}. ${storyIncident}; ${mName} tìm thấy ${storyArtifact} còn ấm trên nền đá.
[NAM_LỚN]: Không có dấu vết đột nhập. Ai đã mang ${storyArtifact} vào đây, và vì sao mọi chiếc camera đều ghi hình căn phòng trống?
[NỮ_TRẺ]: Dấu mực trên vật chứng trùng với hồ sơ của người từng ${storyMotive}. Họ không hề rời khỏi khu vực này!
[TRẺ_EM]: Cô chú nhìn này, phía sau ${storyArtifact} có một ký hiệu vừa phát sáng khi chuông điểm nửa đêm ạ!
[KỂ]: Ký hiệu dẫn cả nhóm tới căn phòng bị niêm phong, nơi bản ghi âm tự bật lên và gọi đúng tên ${mName}.
[ÔNG_LÃO]: Ta đã giữ kín chuyện này vì ${storyMotive}. Nhưng sự thật là ${storyReveal}.
[NAM_LỚN]: Chúng tôi sẽ ${storyChoice}; không ai phải tiếp tục mang tiếng oan chỉ vì một bí mật bị chôn giấu.
[NỮ_TRẺ]: Mật mã vừa mở khóa cánh cửa! Bên trong là bằng chứng nối ${storyArtifact} với sự việc xảy ra đêm nay.
[BÀ_LÃO]: Hóa ra chúng ta đã hiểu sai động cơ của người ấy suốt bao năm qua.
[KỂ]: Bình minh tràn vào ${storyPlace}. Vụ việc được làm sáng tỏ, nhưng một chi tiết mới trên ${storyArtifact} cho thấy câu chuyện chưa kết thúc.`
    };
  }
  if (/Ngôn tình|Học đường|Chữa lành|Gia đình/i.test(g)) {
    return {
      sceneKey,
      hero: `${fName} (Nhân vật nữ chính), ${mName} (Người đồng hành), ${cName} (Em nhỏ hồn nhiên) và ${eName} (Người lớn tuổi chứng nhân)`,
      hook: `Tại ${storyPlace}, ${storyIncident}; ${fName} và ${mName} tìm thấy ${storyArtifact}, kỷ vật gắn với lời hứa trong "${cleanTitle}".`,
      mysteryQuestion: `Vì sao ${storyArtifact} trở lại đúng lúc ${fName} đang định rời ${storyPlace}, và ai đã ${storyMotive}?`,
      cliffhanger: `Khi tưởng đã tìm được câu trả lời, ${fName} phát hiện ${storyReveal}.`,
      body: `[KỂ]: Tại ${storyPlace}, ${storyIncident} khiến ${fName} quay lại nơi cô đã tránh suốt nhiều năm. Trên bậc cửa là ${storyArtifact}, vẫn còn nét chữ quen thuộc.
[NỮ_TRẺ]: Em tưởng mình đã quên được ngày hôm ấy. Nhưng vì sao ${storyArtifact} lại ghi đúng điều em chưa từng dám nói với ai?
[NAM_TRẺ]: Anh đã ở gần đây suốt thời gian qua, ${fName}. Anh chỉ muốn biết em có còn nhớ lời hẹn cũ không.
[TRẺ_EM]: Bé ${cName} thấy bác ${eName} đặt chiếc hộp này dưới ghế đá rồi đi về phía bến sông ạ!
[KỂ]: Hai người lần theo dấu vết tới ${storyPlace}, nơi cuộn thư cũ kể lại vì sao một người đã ${storyMotive}.
[NỮ_LỚN]: Có những vết thương chỉ lành khi ta dám kể lại chuyện đã xảy ra, thay vì tiếp tục đoán ý nhau.
[ÔNG_LÃO]: Ta giữ ${storyArtifact} để chờ ngày hai đứa đủ bình tĩnh nghe trọn câu chuyện.
[NAM_TRẺ]: Nếu em đồng ý, lần này chúng ta sẽ ${storyChoice} — không để một hiểu lầm cũ quyết định tương lai nữa.
[NỮ_TRẺ]: Em đồng ý, nhưng em muốn bắt đầu bằng sự thật, không phải một lời hứa dễ dàng.
[KỂ]: Cơn mưa dứt trên ${storyPlace}. Trong ${storyArtifact} còn một mảnh giấy cuối cùng: ${storyReveal}.`
    };
  }
  return {
    sceneKey,
    hero: `${mName} (Nhân vật trung tâm), ${fName} (Người bạn đồng hành), ${cName} (Góc nhìn trẻ thơ) và ${eName} (Người từng trải)`,
    hook: `Khi ${storyIncident} tại ${storyPlace}, ${mName} phải dùng ${storyArtifact} để quyết định có nên ${storyChoice}.`,
    mysteryQuestion: `Ai đã sắp đặt ${storyIncident}, và vì sao ${storyReveal}?`,
    cliffhanger: `Sau khi lựa chọn được đưa ra, ${storyArtifact} hé lộ rằng ${storyReveal}.`,
    body: `[KỂ]: Tại ${storyPlace}, ${storyIncident}. ${mName} tìm thấy ${storyArtifact} bên lối vào một căn phòng không có trong sơ đồ.
[NAM_LỚN]: Không thể chỉ giải quyết chuyện này bằng sức mạnh. Nếu chúng ta chọn ${storyChoice}, ai sẽ phải chịu hậu quả đầu tiên?
[NỮ_TRẺ]: Em đã lần theo dấu hiệu trên ${storyArtifact}. Nó chứng minh có người ${storyMotive}, nhưng bản ghi cuối cùng đã bị xé mất.
[TRẺ_EM]: Chú ${mName}, cháu nghe tiếng động sau bức tường! Có một lối đi nhỏ dẫn thẳng xuống bến cũ ạ!
[KỂ]: Cả nhóm băng qua lối hẹp khi nước dâng nhanh. Ở cuối đường, họ tìm thấy bằng chứng xác nhận ${storyReveal}.
[ÔNG_LÃO]: Ta từng nghĩ giữ bí mật là bảo vệ mọi người. Hôm nay ta hiểu rằng họ cần được biết sự thật để tự quyết định.
[NỮ_TRẺ]: Cánh cửa đang đóng lại! Nếu muốn cứu những người phía bên kia, chúng ta phải hành động ngay!
[NAM_LỚN]: Tôi chọn ${storyChoice}. Không ai phải tiếp tục trả giá cho điều mình không gây ra.
[TRẺ_EM]: Mọi người đã ra ngoài an toàn rồi! Nhưng ${storyArtifact} vẫn còn phát sáng kìa!
[KỂ]: Khi nhóm rời ${storyPlace}, một tín hiệu mới vang lên từ ${storyArtifact}, báo hiệu bí ẩn tiếp theo vừa bắt đầu.`
  };
}

function generateStageRealWork(st, stageIdx) {
  if (!st.content) st.content = {};
  const tpl = getGenreTemplate(st.genre, st.title);
  st.sceneKey = st.sceneKey || tpl.sceneKey || inferStorySceneKey(st.title, st.genre);
  if (stageIdx === 0) {
    if (!st.content.outline || st.content.outline.length < 40) {
      const eff = getRoomEfficiency('idea');
      st.content.outline =
        `• [Ngách 1 – Thiết lập & Xung đột]: "${st.title}" (${st.genre}) • Bối cảnh: ${st.sceneKey}\n` +
        `• [Ngách 2 – Cao trào & Bước ngoặt]: ${st.hook || tpl.hook}\n` +
        (st.mysteryQuestion ? `• [Ngách 3 – Câu hỏi bí ẩn giữ chân người xem]: ${st.mysteryQuestion}\n` : `• [Ngách 3 – Tuyến Nhân vật Đối chiếu]: ${tpl.hero}\n`) +
        `• [Ngách 4 – Cú twist & Thông điệp]: ${st.cliffhanger || `Khắc họa chiều sâu tâm lý & nhân văn đúng chất ${st.genre}`} (${Math.round(eff.avgKpi)}/100 • ${eff.skillsText}).`;
    }
  } else if (stageIdx === 1) {
    if (!st.content.draft || st.content.draft.length < 80) {
      const eff = getRoomEfficiency('writing');
      const roleTagMap = {
        narrator: 'KỂ',
        narrator_female: 'KỂ',
        narrator_male: 'KỂ',
        child: 'TRẺ_EM',
        charChild: 'TRẺ_EM',
        young_female: 'NỮ_TRẺ',
        charB: 'NỮ_TRẺ',
        heroine: 'NỮ_TRẺ',
        female: 'NỮ_TRẺ',
        adult_female: 'NỮ_LỚN',
        young_male: 'NAM_TRẺ',
        charA: 'NAM_TRẺ',
        hero: 'NAM_TRẺ',
        male: 'NAM_TRẺ',
        adult_male: 'NAM_LỚN',
        elder_female: 'BÀ_LÃO',
        elder_male: 'ÔNG_LÃO',
        charElder: 'ÔNG_LÃO'
      };
      const sceneDraftLines = (Array.isArray(st.scenes) && st.scenes.length >= 4)
        ? st.scenes
            .map(sc => {
              const text = String(sc?.narration || '').trim();
              if (!text) return '';
              if (/^\[(?:KỂ|NGƯỜI[\s_]KỂ|TRẺ[\s_]EM|NỮ[\s_]TRẺ|NAM[\s_]TRẺ|NỮ[\s_]LỚN|NAM[\s_]LỚN|BÀ[\s_]LÃO|ÔNG[\s_]LÃO|NGƯỜI[\s_]GIÀ)\]\s*:?/i.test(text)) {
                return text;
              }
              const tag = roleTagMap[sc?.speakerRole] || 'KỂ';
              return `[${tag}]: ${text}`;
            })
            .filter(Boolean)
            .join('\n')
        : '';
      const bodyText = sceneDraftLines.length >= 80 ? sceneDraftLines : tpl.body;
      st.content.draft =
        `[BẢN THẢO KỊCH BẢN ĐỘC BẢN – ${st.id}: ${st.title.toUpperCase()}]\n` +
        `(Thể loại: ${st.genre} • Thực hiện: ${eff.skillsText})\n\n` +
        `${bodyText}\n\n` +
        `[HẾT BẢN THẢO]`;
    }
  } else if (stageIdx === 2) {
    const edEff = getRoomEfficiency('editor');
    const qaEff = getRoomEfficiency('tech');
    const rawScore = (edEff.avgKpi * 0.55 + qaEff.avgKpi * 0.45) / 10;
    const revBonus = (st.revisions || 0) * 0.8;
    st.qaScore = Number(Math.min(9.9, Math.max(7.2, rawScore - (Math.random() * 0.5) + revBonus)).toFixed(1));
    st.content.qaReport =
      `• Biên tập Nhịp giữ chân khán giả (Đặng Trịnh Hải Nam): Kịch bản mạch lạc, lôi cuốn từ 3 giây đầu.\n` +
      `• Kiểm định Đạo văn độc lập (Tạ Quang Sơn): Trùng lặp 0% — nguyên bản 100% (QA PASS).\n` +
      `• Điểm chất lượng (Nguyễn Trung Kiên): ${st.qaScore}/10 điểm.\n` +
      `• Kết luận: ${st.qaScore >= 7.8 ? 'Đạt chuẩn dựng Video trình Phó TGĐ duyệt.' : 'Đang tinh chỉnh thêm lời thoại.'}`;
  } else if (stageIdx === 3) {
    const medEff = getRoomEfficiency('media');
    const totalScenes = Array.isArray(st.scenes) && st.scenes.length > 0 ? st.scenes.length : 10;
    st.content.mediaPlan =
      `• Phân cảnh: ${st.sceneKey} • ${totalScenes} cảnh\n` +
      `• Đạo diễn & Âm thanh: Chuyển cảnh đa góc máy, phụ đề gọn không nền, nhạc nền mức cố định\n` +
      `• Nhân sự thực thi: ${medEff.skillsText}.`;
    if (typeof prepareEditedVideoForStory === 'function') prepareEditedVideoForStory(st);
  }
}

function calculateStoryMonetization(st, platforms) {
  const qualityMult = (st.qaScore || 8.5) / 8.0;
  let totalViews = 0;
  let totalRevenue = 0;
  const breakdown = [];

  platforms.forEach(p => {
    const baseViews = p === 'TikTok' ? 95000 : p === 'YouTube' ? 42000 : p === 'Facebook' ? 58000 : 24000;
    const views = Math.round(baseViews * qualityMult * (0.85 + Math.random() * 0.4));
    const rpm = PLATFORM_RPM_VND[p] || 12000;
    const rev = Math.round((views / 1000) * rpm);
    totalViews += views;
    totalRevenue += rev;
    breakdown.push(`${p}: ${views.toLocaleString('vi-VN')} lượt xem → ${rev.toLocaleString('vi-VN')} đ`);
  });

  const royalty = Math.round(totalRevenue * 0.25); // 25% nhuận bút trả cho ê-kíp
  const netProfit = totalRevenue - royalty;
  st.monetization = { totalViews, totalRevenue, royalty, netProfit, breakdown };

  financeStats.totalViews += totalViews;
  financeStats.totalRevenue += totalRevenue;
  financeStats.totalRoyalties += royalty;

  // Thưởng +2 KPI cho nhân sự tham gia khi truyện kiếm ra tiền
  EMPLOYEES.filter(e => ['idea', 'writing', 'editor', 'media'].includes(e.room) && e.status === 'working')
    .forEach(e => { e.kpiScore = Math.min(100, e.kpiScore + 2); });
}

function updateFinanceUI() {
  const revEl = document.getElementById('finRevenue');
  const viewEl = document.getElementById('finViews');
  const royEl = document.getElementById('finRoyalties');
  if (revEl) revEl.innerText = financeStats.totalRevenue.toLocaleString('vi-VN') + ' đ';
  if (viewEl) viewEl.innerText = financeStats.totalViews.toLocaleString('vi-VN');
  if (royEl) royEl.innerText = financeStats.totalRoyalties.toLocaleString('vi-VN') + ' đ';
}


const GLOBAL_BGM_CACHE = { url: '/audio/bgm.mp3', bytes: null, constantGain: 0.09, infoLoaded: false };
const FIXED_BGM_GAIN_DEFAULT = 0.09;
const FIXED_BGM_PAD_GAIN = 0.028;
const VIDEO_WIDTH = 540;
const VIDEO_HEIGHT = 960;
const VOICE_GAIN_LEVEL = 0.9;

async function fetchBgmPayload() {
  if (!GLOBAL_BGM_CACHE.infoLoaded) {
    GLOBAL_BGM_CACHE.infoLoaded = true;
    try {
      const infoRes = await fetch('/api/audio/bgm/info');
      if (infoRes.ok) {
        const info = await infoRes.json();
        if (info && info.url) GLOBAL_BGM_CACHE.url = info.url;
        const rec = Number(info?.constantGainRecommended);
        if (Number.isFinite(rec) && rec >= 0.02 && rec <= 0.25) {
          GLOBAL_BGM_CACHE.constantGain = rec;
        }
      }
    } catch {}
  }
  if (!GLOBAL_BGM_CACHE.bytes) {
    try {
      const res = await fetch(GLOBAL_BGM_CACHE.url || '/audio/bgm.mp3');
      if (res.ok) {
        const arr = await res.arrayBuffer();
        if (arr && arr.byteLength > 1024) {
          GLOBAL_BGM_CACHE.bytes = arr;
        }
      }
    } catch {}
  }
  return {
    bytes: GLOBAL_BGM_CACHE.bytes,
    constantGain: GLOBAL_BGM_CACHE.constantGain || FIXED_BGM_GAIN_DEFAULT
  };
}

function getTtsCacheKey(text, voiceKey = 'narrator_female', emotion = 'neutral') {
  return `${voiceKey}:${emotion}::${String(text || '').trim().slice(0, 480)}`;
}

async function fetchRawTtsBytes(text, voiceKey = 'narrator_female', emotion = 'neutral') {
  const clean = String(text || '').trim().slice(0, 480);
  if (!clean) return null;
  const cacheKey = getTtsCacheKey(clean, voiceKey, emotion);
  const cached = GLOBAL_TTS_BYTES_CACHE.get(cacheKey);
  if (cached && cached.byteLength >= 200) return cached;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);
    const res = await fetch(`/api/tts?lang=vi&voice=${encodeURIComponent(voiceKey)}&emotion=${encodeURIComponent(emotion)}&text=${encodeURIComponent(clean)}`, {
      signal: controller.signal
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    const arr = await res.arrayBuffer();
    if (!arr || arr.byteLength < 200) return null;
    setGlobalTtsBytesCache(cacheKey, arr);
    return arr;
  } catch {
    return null;
  }
}

async function decodeTtsAudioFromBytes(audioCtx, arr) {
  if (!audioCtx || !arr || arr.byteLength < 200) return null;
  try {
    return await audioCtx.decodeAudioData(arr.slice(0));
  } catch {
    return null;
  }
}

function prepareEditedVideoForStory(st) {
  if (!st) return Promise.resolve(false);
  const script = parseStoryScript(st);
  const theme = getStoryVideoTheme(st.genre);
  const sceneKey = st.sceneKey || inferStorySceneKey(st.title, st.genre);
  st.sceneKey = sceneKey;

  const sig = `${st.id}|${st.title}|${sceneKey}|${script.map(s => s.voiceKey + ':' + s.text).join('|')}`;
  if (st.editedVideoReady && st._preparedSig === sig && st._ttsPrepPromise) {
    return st._ttsPrepPromise;
  }

  st._preparedSig = sig;
  st.editedVideoPackage = {
    storyId: st.id,
    title: st.title,
    genre: st.genre,
    sceneKey,
    themeKey: theme.key,
    segmentCount: script.length,
    preparedAt: Date.now()
  };
  st.editedVideoReady = true;

  st._ttsPrepPromise = (async () => {
    const BATCH = 3;
    for (let i = 0; i < script.length; i += BATCH) {
      const chunk = script.slice(i, i + BATCH);
      await Promise.all(chunk.map(seg => fetchRawTtsBytes(seg.text, seg.voiceKey || 'narrator_female')));
    }
    return true;
  })();
  return st._ttsPrepPromise;
}

function getStoryVideoTheme(genre = '') {
  const g = String(genre).toLowerCase();
  if (g.includes('kinh dị') || g.includes('trinh thám') || g.includes('bí ẩn') || g.includes('điệp viên') || g.includes('hành động')) {
    return {
      key: 'mystery',
      bg: 0x070b14,
      fog: 0x0b1222,
      accent: '#38bdf8',
      accentHex: 0x38bdf8,
      warmHex: 0xf59e0b,
      chords: [[220, 261.63, 329.63], [196, 246.94, 293.66], [174.61, 220, 261.63], [164.81, 196, 246.94]]
    };
  }
  if (g.includes('viễn tưởng') || g.includes('ai') || g.includes('xuyên không') || g.includes('trọng sinh')) {
    return {
      key: 'scifi',
      bg: 0x050816,
      fog: 0x0b1030,
      accent: '#22d3ee',
      accentHex: 0x22d3ee,
      warmHex: 0xe879f9,
      chords: [[196, 293.66, 392], [220, 329.63, 440], [174.61, 261.63, 349.23], [196, 293.66, 392]]
    };
  }
  if (g.includes('ngôn tình') || g.includes('thanh xuân') || g.includes('học đường') || g.includes('chữa lành') || g.includes('gia đình')) {
    return {
      key: 'romance',
      bg: 0x1c1228,
      fog: 0x2c1a38,
      accent: '#fb7185',
      accentHex: 0xfb7185,
      warmHex: 0xfbbf24,
      chords: [[261.63, 329.63, 392], [220, 261.63, 329.63], [174.61, 220, 261.63], [196, 246.94, 293.66]]
    };
  }
  if (g.includes('cổ trang') || g.includes('kiếm hiệp') || g.includes('cổ tích') || g.includes('thiếu nhi') || g.includes('phiêu lưu')) {
    return {
      key: 'ancient',
      bg: 0x0b1320,
      fog: 0x122033,
      accent: '#f59e0b',
      accentHex: 0xf59e0b,
      warmHex: 0xef4444,
      chords: [[220, 293.66, 329.63], [196, 261.63, 329.63], [164.81, 220, 293.66], [196, 246.94, 329.63]]
    };
  }
  return {
    key: 'modern',
    bg: 0x0d1321,
    fog: 0x131c31,
    accent: '#fbbf24',
    accentHex: 0xfbbf24,
    warmHex: 0x38bdf8,
    chords: [[261.63, 329.63, 392], [246.94, 293.66, 392], [220, 261.63, 329.63], [196, 246.94, 293.66]]
  };
}

function parseStoryScript(st) {
  const scenes = Array.isArray(st?.scenes) ? st.scenes : [];
  const rawDraft = String(st?.content?.draft || '').trim();
  const isRealDraft = rawDraft && !/^Phòng Sáng tác chưa viết xong bản thảo/i.test(rawDraft);
  const rawLines = (isRealDraft ? rawDraft : String(st?.title || 'Truyện ngắn'))
    .replace(/[•*#]/g, ' ')
    .split(/\n+/)
    .map(l => l.trim())
    .filter(l => l.length > 4 && !/^\[(?:BẢN THẢO|HẾT BẢN THẢO)/i.test(l) && !/^\(Thể loại:/i.test(l));

  const speakerTagRe = /^\[(KỂ|NGƯỜI[\s_]KỂ|TRẺ[\s_]EM|NỮ[\s_]TRẺ|NAM[\s_]TRẺ|NỮ[\s_]LỚN|NAM[\s_]LỚN|BÀ[\s_]LÃO|ÔNG[\s_]LÃO|NGƯỜI[\s_]GIÀ)\]\s*:?\s*/i;

  const validShots = Array.isArray(STORY_SHOT_TYPES) && STORY_SHOT_TYPES.length
    ? STORY_SHOT_TYPES
    : ['wide', 'twoshot', 'medium', 'closeup', 'over_shoulder', 'insert_prop', 'dramatic_reveal'];
  const validTransitions = Array.isArray(ANIME_TRANSITIONS) && ANIME_TRANSITIONS.length
    ? ANIME_TRANSITIONS
    : ['crossfade', 'flash_cut', 'iris', 'whip_pan', 'wipe_left', 'fade_black'];
  const validEmotions = Array.isArray(STORY_EMOTIONS) && STORY_EMOTIONS.length
    ? STORY_EMOTIONS
    : ['neutral', 'happy', 'wonder', 'sad', 'bittersweet', 'intense', 'shock', 'tender'];
  const validActions = Array.isArray(STORY_ACTIONS) && STORY_ACTIONS.length
    ? STORY_ACTIONS
    : ['idle', 'talk', 'walk', 'reach', 'point', 'bow', 'cry', 'smile', 'turn', 'run'];
  const validCameraMoves = Array.isArray(CAMERA_MOVES) && CAMERA_MOVES.length
    ? CAMERA_MOVES
    : ['zoom_in', 'zoom_out', 'pan_left', 'pan_right', 'dolly_push', 'tilt_up', 'tilt_down', 'handheld_shake'];

  const normalizeAction = (act, emotion) => {
    const a = String(act || '').toLowerCase();
    if (validActions.includes(a)) return a;
    if (a === 'intense' || a === 'angry') return 'point';
    if (a === 'surprise' || a === 'shock') return 'turn';
    if (a === 'sad') return 'cry';
    if (a === 'happy') return 'smile';
    if (emotion === 'sad') return 'cry';
    if (emotion === 'happy') return 'smile';
    return 'talk';
  };

  const detectEmotion = (txt, fallbackMood = '') => {
    const low = `${txt} ${fallbackMood}`.toLowerCase();
    if (/(sốc|bất ngờ|giật mình|không thể nào|kinh ngạc|hóa ra|bí mật|chết lặng)/.test(low)) return 'shock';
    if (/(giận|hét|tranh cãi|quyết liệt|nguy hiểm|khoan đã|đối mặt|gấp rút|cảnh báo)/.test(low)) return 'intense';
    if (/(khóc|nước mắt|đau|chia tay|mất|cô đơn|tiếc nuối|lạnh lẽo|buồn)/.test(low)) return 'sad';
    if (/(kỷ niệm|năm xưa|mười năm|dư âm|rời đi|hẹn ước|tạm biệt|hoàng hôn)/.test(low)) return 'bittersweet';
    if (/(dịu dàng|ấm áp|ôm|thương|mẹ|bố|bà|ông|chăm sóc|gia đình|cảm ơn)/.test(low)) return 'tender';
    if (/(kỳ diệu|lấp lánh|phép màu|ánh sao|hào quang|sáng rực|ngỡ ngàng|đẹp quá)/.test(low)) return 'wonder';
    if (/(cười|vui|hạnh phúc|chúc mừng|tuyệt vời|hoan hô|bình yên|mỉm cười)/.test(low)) return 'happy';
    return 'neutral';
  };

  const detectSceneAction = (txt, emotion) => {
    const low = String(txt || '').toLowerCase();
    if (/(chạy|lao đi|vội vàng|đuổi theo)/.test(low)) return 'run';
    if (/(bước|tiến|đi tới|rời|qua ngưỡng|dừng chân)/.test(low)) return 'walk';
    if (/(chạm|nhặt|vươn|nâng niu|trao lại|nắm tay|ôm)/.test(low)) return 'reach';
    if (/(nhìn kìa|chỉ|kìa|đằng kia|nơi đó|khoan đã|hãy xem)/.test(low)) return 'point';
    if (/(cúi|chào|cảm ơn|xin lỗi|kính cẩn)/.test(low)) return 'bow';
    if (/(khóc|nước mắt|đỏ hoe|thút thít)/.test(low)) return 'cry';
    if (/(cười|tươi rói|mỉm cười|hoan hô)/.test(low)) return 'smile';
    if (/(quay lại|ngoảnh|giật mình|quay phắt)/.test(low)) return 'turn';
    return normalizeAction('talk', emotion);
  };

  const roleMetaMap = {
    narrator:        { speakerRole: 'narrator',  voiceKey: 'narrator_female', speakerLabel: 'Người kể', accent: '#38bdf8' },
    narrator_female: { speakerRole: 'narrator',  voiceKey: 'narrator_female', speakerLabel: 'Người kể', accent: '#38bdf8' },
    narrator_male:   { speakerRole: 'narrator',  voiceKey: 'narrator',        speakerLabel: 'Người kể', accent: '#38bdf8' },
    child:           { speakerRole: 'charChild', voiceKey: 'child',           speakerLabel: 'Bé',       accent: '#fde047' },
    charChild:       { speakerRole: 'charChild', voiceKey: 'child',           speakerLabel: 'Bé',       accent: '#fde047' },
    young_female:    { speakerRole: 'charB',     voiceKey: 'young_female',    speakerLabel: 'Nữ',       accent: '#f472b6' },
    heroine:         { speakerRole: 'charB',     voiceKey: 'young_female',    speakerLabel: 'Nữ',       accent: '#f472b6' },
    charB:           { speakerRole: 'charB',     voiceKey: 'young_female',    speakerLabel: 'Nữ',       accent: '#f472b6' },
    female:          { speakerRole: 'charB',     voiceKey: 'young_female',    speakerLabel: 'Nữ',       accent: '#f472b6' },
    adult_female:    { speakerRole: 'charB',     voiceKey: 'adult_female',    speakerLabel: 'Nữ',       accent: '#fb7185' },
    young_male:      { speakerRole: 'charA',     voiceKey: 'young_male',      speakerLabel: 'Nam',      accent: '#34d399' },
    hero:            { speakerRole: 'charA',     voiceKey: 'young_male',      speakerLabel: 'Nam',      accent: '#34d399' },
    charA:           { speakerRole: 'charA',     voiceKey: 'young_male',      speakerLabel: 'Nam',      accent: '#34d399' },
    male:            { speakerRole: 'charA',     voiceKey: 'adult_male',      speakerLabel: 'Nam',      accent: '#60a5fa' },
    adult_male:      { speakerRole: 'charA',     voiceKey: 'adult_male',      speakerLabel: 'Nam',      accent: '#60a5fa' },
    elder_female:    { speakerRole: 'charElder', voiceKey: 'elder_female',    speakerLabel: 'Bà',       accent: '#c084fc' },
    elder_male:      { speakerRole: 'charElder', voiceKey: 'elder_male',      speakerLabel: 'Ông',      accent: '#f59e0b' },
    charElder:       { speakerRole: 'charElder', voiceKey: 'elder_male',      speakerLabel: 'Ông',      accent: '#f59e0b' },
    elder:           { speakerRole: 'charElder', voiceKey: 'elder_male',      speakerLabel: 'Ông',      accent: '#f59e0b' }
  };

  const tagMetaMap = {
    'KỂ':        { ...roleMetaMap.narrator,     shot: 'wide' },
    'NGƯỜI KỂ':  { ...roleMetaMap.narrator,     shot: 'wide' },
    'TRẺ EM':    { ...roleMetaMap.child,        shot: 'closeup' },
    'NỮ TRẺ':    { ...roleMetaMap.young_female, shot: 'closeup' },
    'NAM TRẺ':   { ...roleMetaMap.young_male,   shot: 'over_shoulder' },
    'NỮ LỚN':    { ...roleMetaMap.adult_female, shot: 'twoshot' },
    'NAM LỚN':   { ...roleMetaMap.adult_male,   shot: 'over_shoulder' },
    'BÀ LÃO':    { ...roleMetaMap.elder_female, shot: 'closeup' },
    'ÔNG LÃO':   { ...roleMetaMap.elder_male,   shot: 'closeup' },
    'NGƯỜI GIÀ': { ...roleMetaMap.elder_male,   shot: 'closeup' }
  };

  const shotCycle = ['wide', 'twoshot', 'medium', 'over_shoulder', 'closeup', 'insert_prop', 'dramatic_reveal'];
  const transitionCycle = ['crossfade', 'wipe_left', 'flash_cut', 'whip_pan', 'iris', 'fade_black'];
  const cameraMoveCycle = ['dolly_push', 'pan_right', 'zoom_in', 'pan_left', 'tilt_up', 'zoom_out', 'tilt_down'];
  const parsed = [];

  const pushFromScene = (sc, idx) => {
    const rawNarration = String(sc?.narration || '').trim();
    if (!rawNarration) return;
    const tagMatch = rawNarration.match(speakerTagRe);
    const key = tagMatch ? tagMatch[1].toUpperCase().replace(/_/g, ' ') : '';
    const cleanText = rawNarration.replace(speakerTagRe, '').replace(/[“”"]/g, '').trim();
    if (cleanText.length <= 3) return;
    const roleMeta = (key && tagMetaMap[key]) ? tagMetaMap[key] : (roleMetaMap[sc?.speakerRole] || roleMetaMap.narrator);
    const emotion = validEmotions.includes(sc?.emotion) ? sc.emotion : detectEmotion(cleanText, sc?.mood || '');
    const action = sc?.action ? normalizeAction(sc.action, emotion) : detectSceneAction(cleanText, emotion);
    const shot = validShots.includes(sc?.shot) ? sc.shot : shotCycle[idx % shotCycle.length];
    const transition = validTransitions.includes(sc?.transition) ? sc.transition : transitionCycle[idx % transitionCycle.length];
    const cameraMove = validCameraMoves.includes(sc?.cameraMove) ? sc.cameraMove : cameraMoveCycle[idx % cameraMoveCycle.length];
    parsed.push({
      ...roleMeta,
      text: cleanText,
      sceneIdx: idx,
      emotion,
      action,
      shot,
      transition,
      cameraMove,
      props: Array.isArray(sc?.props) ? sc.props : []
    });
  };

  if (isRealDraft) {
    for (let i = 0; i < rawLines.length; i++) {
      const line = rawLines[i];
      const tagMatch = line.match(speakerTagRe);
      if (tagMatch) {
        const key = tagMatch[1].toUpperCase().replace(/_/g, ' ');
        const meta = tagMetaMap[key] || tagMetaMap['KỂ'];
        const cleanText = line.replace(speakerTagRe, '').replace(/[“”"]/g, '').trim();
        if (cleanText.length > 4) {
          const segIdx = parsed.length;
          const matchedScene = scenes.length > 0 ? scenes[Math.min(scenes.length - 1, segIdx)] : null;
          const emotion = detectEmotion(cleanText, matchedScene?.mood || '');
          parsed.push({
            speakerRole: meta.speakerRole,
            voiceKey: meta.voiceKey,
            speakerLabel: meta.speakerLabel,
            accent: meta.accent,
            text: cleanText,
            emotion,
            action: detectSceneAction(cleanText, emotion),
            shot: (meta.shot === 'wide' && segIdx > 0) ? shotCycle[segIdx % shotCycle.length] : meta.shot,
            transition: transitionCycle[segIdx % transitionCycle.length],
            cameraMove: cameraMoveCycle[segIdx % cameraMoveCycle.length],
            props: []
          });
        }
        continue;
      }

      const cleaned = line.replace(/\[.*?\]/g, '').replace(/\(.*?\)/g, '').replace(/\s+/g, ' ').trim();
      const sents = cleaned.split(/(?<=[.!?…])\s+/).map(s => s.trim()).filter(s => s.length > 6);
      for (const s of sents) {
        const low = s.toLowerCase();
        const cleanText = s.replace(/^[-–—]\s*/, '').replace(/[“”"]/g, '').trim();
        const segIdx = parsed.length;
        const emotion = detectEmotion(cleanText);
        const action = detectSceneAction(cleanText, emotion);
        const shot = shotCycle[segIdx % shotCycle.length];
        const transition = transitionCycle[segIdx % transitionCycle.length];
        const cameraMove = cameraMoveCycle[segIdx % cameraMoveCycle.length];
        if (/(cháu|bé |con ơi|bố ơi|mẹ ơi|chị ơi|chú ơi)/.test(low)) {
          parsed.push({ ...roleMetaMap.child, text: cleanText, emotion, action, shot: 'closeup', transition, cameraMove, props: [] });
        } else if (/(ông ơi|bà ơi|già|năm xưa|các cháu|trưởng lão)/.test(low)) {
          const isGrandma = /(bà|mẹ già)/.test(low);
          parsed.push({ ...(isGrandma ? roleMetaMap.elder_female : roleMetaMap.elder_male), text: cleanText, emotion, action, shot, transition, cameraMove, props: [] });
        } else if (/[“”"]/.test(line) || /^[-–—]\s*/.test(s) || /\b(tôi|mình|anh|em|cậu|bạn)\b/i.test(cleanText)) {
          const isFemaleLine = /(em |chị |cô |muội|nàng|linh |an |mai )/.test(low) || segIdx % 2 === 1;
          parsed.push({ ...(isFemaleLine ? roleMetaMap.young_female : roleMetaMap.adult_male), text: cleanText, emotion, action, shot, transition, cameraMove, props: [] });
        } else {
          parsed.push({ ...roleMetaMap.narrator, text: cleanText, emotion, action, shot, transition, cameraMove, props: [] });
        }
        if (parsed.length >= 12) break;
      }
      if (parsed.length >= 12) break;
    }
  } else if (scenes.length > 0) {
    scenes.slice(0, 12).forEach((sc, idx) => pushFromScene(sc, idx));
  }

  if (parsed.length < 4 && scenes.length >= 4) {
    parsed.length = 0;
    scenes.slice(0, 12).forEach((sc, idx) => pushFromScene(sc, idx));
  }

  if (parsed.length < 4) {
    const fallbackTpl = getGenreTemplate(st?.genre, st?.title);
    const fbLines = fallbackTpl.body.split('\n').slice(0, 10);
    fbLines.forEach((ln, idx) => {
      if (parsed.length >= 10) return;
      const m = ln.match(speakerTagRe);
      const key = m ? m[1].toUpperCase().replace(/_/g, ' ') : 'KỂ';
      const meta = tagMetaMap[key] || tagMetaMap['KỂ'];
      const cleanText = ln.replace(speakerTagRe, '').trim();
      const emotion = detectEmotion(cleanText);
      parsed.push({
        speakerRole: meta.speakerRole,
        voiceKey: meta.voiceKey,
        speakerLabel: meta.speakerLabel,
        accent: meta.accent,
        text: cleanText,
        emotion,
        action: detectSceneAction(cleanText, emotion),
        shot: shotCycle[idx % shotCycle.length],
        transition: transitionCycle[idx % transitionCycle.length],
        cameraMove: cameraMoveCycle[idx % cameraMoveCycle.length],
        props: []
      });
    });
  }

  const totalParsed = Math.max(1, parsed.length);
  return parsed.slice(0, 12).map((seg, idx) => {
    const mappedSceneIdx = scenes.length > 0
      ? (Number.isFinite(seg.sceneIdx) ? Math.min(scenes.length - 1, seg.sceneIdx) : Math.min(scenes.length - 1, Math.floor((idx / totalParsed) * scenes.length)))
      : idx;
    const sc = scenes.length > 0 ? scenes[mappedSceneIdx] : null;
    if (!sc) return { ...seg, sceneIdx: mappedSceneIdx };
    const useSceneDirect = parsed.length === scenes.length;
    const emotion = validEmotions.includes(sc.emotion) && (useSceneDirect || !seg.emotion || seg.emotion === 'neutral') ? sc.emotion : seg.emotion;
    const action = sc.action && (useSceneDirect || seg.action === 'talk') ? normalizeAction(sc.action, emotion) : seg.action;
    const shot = validShots.includes(sc.shot) ? sc.shot : seg.shot;
    const transition = validTransitions.includes(sc.transition) ? sc.transition : seg.transition;
    const cameraMove = validCameraMoves.includes(sc.cameraMove) ? sc.cameraMove : seg.cameraMove;
    const props = Array.isArray(sc.props) && sc.props.length > 0 ? sc.props : (seg.props || []);
    return {
      ...seg,
      sceneIdx: mappedSceneIdx,
      emotion,
      action,
      shot,
      transition,
      cameraMove,
      props
    };
  });
}

function resolveSegmentVoiceGender(seg, mode) {
  const m = mode || 'auto';
  if (m && m !== 'auto') {
    if (m === 'male_narrator') {
      return seg.speakerRole === 'charB' ? 'young_female' : (seg.speakerRole === 'charChild' ? 'child' : (seg.speakerRole === 'charElder' ? 'elder_male' : 'narrator'));
    }
    return m;
  }
  return seg.voiceKey || (seg.speakerRole === 'charA' ? 'adult_male' : seg.speakerRole === 'charChild' ? 'child' : seg.speakerRole === 'charElder' ? 'elder_male' : 'narrator_female');
}

function createConstantPadBuffer(audioCtx, theme) {
  const sr = audioCtx.sampleRate || 44100;
  const durSec = 8;
  const len = Math.floor(sr * durSec);
  const buf = audioCtx.createBuffer(2, len, sr);
  const L = buf.getChannelData(0);
  const R = buf.getChannelData(1);
  const baseFreq = (theme?.chords?.[0]?.[0]) || 220;
  const f1 = baseFreq;
  const f2 = baseFreq * 1.5;
  const f3 = baseFreq * 2;
  for (let i = 0; i < len; i++) {
    const t = i / sr;
    const s = (Math.sin(2 * Math.PI * f1 * t) * 0.45 +
      Math.sin(2 * Math.PI * f2 * t) * 0.3 +
      Math.sin(2 * Math.PI * f3 * t) * 0.15) * 0.5;
    L[i] = s;
    R[i] = s;
  }
  return buf;
}

function startAmbientMusicBed(audioCtx, dest, theme, totalSec, startAtSec = null, bgmBuffer = null, fixedGain = FIXED_BGM_GAIN_DEFAULT) {
  if (!audioCtx || !dest) return null;
  const t0 = Number.isFinite(startAtSec) ? startAtSec : audioCtx.currentTime;
  const gainNode = audioCtx.createGain();
  const safeGain = bgmBuffer
    ? Math.max(0.02, Math.min(0.25, Number(fixedGain) || FIXED_BGM_GAIN_DEFAULT))
    : FIXED_BGM_PAD_GAIN;
  gainNode.gain.setValueAtTime(safeGain, t0);
  gainNode.connect(dest);

  const src = audioCtx.createBufferSource();
  src.buffer = bgmBuffer || createConstantPadBuffer(audioCtx, theme);
  src.loop = true;
  src.loopStart = 0;
  src.loopEnd = src.buffer.duration;
  src.connect(gainNode);
  src.start(t0);
  if (Number.isFinite(totalSec) && totalSec > 0) {
    src.stop(t0 + totalSec);
  }
  return src;
}

function build3DStoryActor(options = {}) {
  const {
    coatColor = 0x2563eb,
    pantsColor = 0x1e293b,
    hairColor = 0x1f2937,
    skinColor = 0xf5cba7,
    accentColor = 0x38bdf8,
    heightScale = 1.0,
    isChild = false,
    isElder = false,
    isFemale = false
  } = options;

  const root = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.55 });
  const coatMat = new THREE.MeshStandardMaterial({ color: coatColor, roughness: 0.44, metalness: 0.12 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: pantsColor, roughness: 0.72 });
  const hairMat = new THREE.MeshStandardMaterial({ color: isElder ? 0xdbe2ea : hairColor, roughness: 0.65 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
  const mouthMat = new THREE.MeshBasicMaterial({ color: 0x7f1d1d });
  const accentMat = new THREE.MeshStandardMaterial({ color: accentColor, emissive: accentColor, emissiveIntensity: 0.35, roughness: 0.3 });

  // Chân có khớp hông xoay được khi bước đi
  const legGeo = new THREE.CylinderGeometry(0.11, 0.09, 0.92, 12);
  const leftLeg = new THREE.Mesh(legGeo, pantsMat);
  leftLeg.position.set(-0.15, 0.46, 0);
  const rightLeg = new THREE.Mesh(legGeo, pantsMat);
  rightLeg.position.set(0.15, 0.46, 0);
  root.add(leftLeg, rightLeg);

  // Thân trên
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 0.92, 0);
  root.add(torsoGroup);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(isFemale ? 0.5 : 0.56, 0.72, 0.3), coatMat);
  torso.position.set(0, 0.36, 0);
  torsoGroup.add(torso);

  const scarf = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.33), accentMat);
  scarf.position.set(0, 0.68, 0);
  torsoGroup.add(scarf);

  const armGeo = new THREE.CylinderGeometry(0.082, 0.072, 0.62, 10);
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.35, 0.64, 0);
  const leftArm = new THREE.Mesh(armGeo, coatMat);
  leftArm.position.set(0, -0.28, 0);
  const leftHand = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 10), skinMat);
  leftHand.position.set(0, -0.6, 0);
  leftArmPivot.add(leftArm, leftHand);
  torsoGroup.add(leftArmPivot);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.35, 0.64, 0);
  const rightArm = new THREE.Mesh(armGeo, coatMat);
  rightArm.position.set(0, -0.28, 0);
  const rightHand = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 10), skinMat);
  rightHand.position.set(0, -0.6, 0);
  rightArmPivot.add(rightArm, rightHand);
  torsoGroup.add(rightArmPivot);

  // Đầu & khuôn mặt biểu cảm theo độ tuổi & giới tính
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.78, 0);
  torsoGroup.add(headPivot);

  const head = new THREE.Mesh(new THREE.SphereGeometry(isChild ? 0.27 : 0.24, 18, 18), skinMat);
  head.position.set(0, 0.22, 0);
  headPivot.add(head);

  const hairTop = new THREE.Mesh(new THREE.SphereGeometry(isChild ? 0.285 : 0.255, 16, 14, 0, Math.PI * 2, 0, Math.PI * 0.6), hairMat);
  hairTop.position.set(0, 0.25, -0.02);
  headPivot.add(hairTop);

  if (isFemale && !isElder) {
    const backHair = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.22, 4, 10), hairMat);
    backHair.position.set(0, 0.14, -0.14);
    headPivot.add(backHair);
  }
  if (isElder) {
    // Kính lão gọng mảnh + búi tóc bạc/râu bạc
    const glassMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.7, roughness: 0.25 });
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.025, 0.03), glassMat);
    bridge.position.set(0, 0.23, 0.235);
    headPivot.add(bridge);
  }

  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), eyeMat);
  eyeL.position.set(-0.085, 0.24, isChild ? 0.245 : 0.215);
  const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), eyeMat);
  eyeR.position.set(0.085, 0.24, isChild ? 0.245 : 0.215);
  headPivot.add(eyeL, eyeR);

  const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.025, 0.03), mouthMat);
  mouth.position.set(0, 0.13, isChild ? 0.252 : 0.225);
  headPivot.add(mouth);

  root.scale.setScalar(isChild ? 0.72 : heightScale);
  return { root, torsoGroup, headPivot, leftArmPivot, rightArmPivot, leftLeg, rightLeg, mouth };
}

function createStory2DAnimeStage(theme, width = VIDEO_WIDTH, height = VIDEO_HEIGHT, story = null) {
  const cv = document.createElement('canvas');
  cv.width = width;
  cv.height = height;
  const ctx = cv.getContext('2d');

  const currCanvas = document.createElement('canvas');
  currCanvas.width = width;
  currCanvas.height = height;
  const currCtx = currCanvas.getContext('2d');

  const prevCanvas = document.createElement('canvas');
  prevCanvas.width = width;
  prevCanvas.height = height;
  const prevCtx = prevCanvas.getContext('2d');

  const sceneKey = story?.sceneKey || inferStorySceneKey(story?.title, story?.genre);
  const transitionDurations = {
    crossfade: 420,
    flash_cut: 300,
    iris: 560,
    whip_pan: 340,
    wipe_left: 420,
    fade_black: 520
  };

  let lastSegIdx = -1;
  let lastSceneIdx = -1;
  let hasPrevSnapshot = false;
  let activeTransition = 'crossfade';
  let activeTransDurMs = 420;
  let segStartAtMs = 0;

  function update(tSec, speakerRole = 'narrator', voiceLevel = 0, action = 'talk', shot = 'twoshot', segIdx = 0, totalSegs = 10, segProgress = null, totalProgress = null, meta = null) {
    const sceneCount = Array.isArray(story?.scenes) && story.scenes.length > 0 ? story.scenes.length : Math.max(1, totalSegs);
    const mappedSceneIdx = Number.isFinite(meta?.sceneIdx)
      ? Math.max(0, Math.min(sceneCount - 1, meta.sceneIdx))
      : Math.min(sceneCount - 1, Math.floor((segIdx / Math.max(1, totalSegs)) * sceneCount));
    const localT = segProgress !== null ? Math.max(0, Math.min(1, segProgress)) : ((tSec * 0.35) % 1);
    const overallT = totalProgress !== null ? Math.max(0, Math.min(1, totalProgress)) : ((segIdx + localT) / Math.max(1, totalSegs));
    const nowMs = Number.isFinite(meta?.elapsedMs) ? meta.elapsedMs : (tSec * 1000);
    const requestedTransition = meta?.transition || 'crossfade';

    if (segIdx !== lastSegIdx) {
      if (lastSegIdx >= 0) {
        prevCtx.clearRect(0, 0, width, height);
        prevCtx.drawImage(currCanvas, 0, 0, width, height);
        hasPrevSnapshot = true;
        activeTransition = requestedTransition;
        activeTransDurMs = transitionDurations[activeTransition] || 420;
      } else {
        hasPrevSnapshot = false;
        activeTransition = 'crossfade';
        activeTransDurMs = 300;
      }
      segStartAtMs = nowMs;
      lastSegIdx = segIdx;
    }

    const segElapsedMs = Number.isFinite(meta?.segElapsedMs) ? Math.max(0, meta.segElapsedMs) : Math.max(0, nowMs - segStartAtMs);
    const tTrans = hasPrevSnapshot ? Math.min(1, segElapsedMs / Math.max(120, activeTransDurMs)) : 1;
    const cutFlash = (hasPrevSnapshot && activeTransition === 'flash_cut' && tTrans < 1) ? Math.max(0, 1 - tTrans * 1.4) : 0;

    renderAI2DStoryFrame(
      currCtx,
      width,
      height,
      story || { genre: theme?.key || 'Tâm lý', sceneKey },
      mappedSceneIdx,
      localT,
      overallT,
      speakerRole,
      voiceLevel,
      action,
      {
        shot,
        emotion: meta?.emotion || 'neutral',
        cameraMove: meta?.cameraMove || 'dolly_push',
        transition: activeTransition,
        transitionProgress: tTrans,
        prevSceneIdx: lastSceneIdx >= 0 ? lastSceneIdx : mappedSceneIdx,
        cutFlash,
        hideCards: true
      }
    );

    lastSceneIdx = mappedSceneIdx;

    if (hasPrevSnapshot && tTrans < 1) {
      if (typeof drawSceneTransition === 'function') {
        drawSceneTransition(ctx, width, height, prevCanvas, currCanvas, activeTransition, tTrans);
      } else {
        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(currCanvas, 0, 0, width, height);
        if (typeof renderTransitionOverlay === 'function') {
          renderTransitionOverlay(ctx, width, height, activeTransition, tTrans, theme?.accent || '#fde047');
        }
      }
    } else {
      ctx.clearRect(0, 0, width, height);
      ctx.drawImage(currCanvas, 0, 0, width, height);
    }
  }

  function dispose() {
    ctx.clearRect(0, 0, width, height);
    currCtx.clearRect(0, 0, width, height);
    prevCtx.clearRect(0, 0, width, height);
  }

  return { canvas: cv, update, dispose, sceneKey };
}

function splitSubtitlePages(ctx, text, maxLineW, maxLines = 2) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const allLines = [];
  let cur = [];
  for (const w of words) {
    const test = cur.length > 0 ? `${cur.join(' ')} ${w}` : w;
    if (ctx.measureText(test).width > maxLineW && cur.length > 0) {
      allLines.push(cur);
      cur = [w];
    } else {
      cur.push(w);
    }
  }
  if (cur.length > 0) allLines.push(cur);

  const pages = [];
  let wordOffset = 0;
  for (let i = 0; i < allLines.length; i += maxLines) {
    const pageLines = allLines.slice(i, i + maxLines);
    const wordCount = pageLines.reduce((acc, ln) => acc + ln.length, 0);
    const charWeight = pageLines.reduce((acc, ln) => acc + ln.join(' ').length, 0);
    pages.push({ lines: pageLines, startWord: wordOffset, wordCount, charWeight });
    wordOffset += wordCount;
  }
  return pages;
}

function drawOutlinedSubtitlePage(ctx, page, activeWordIdx, accentColor, centerX, firstLineY, lineStep, scale = 1) {
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.miterLimit = 2;
  ctx.textBaseline = 'middle';

  page.lines.forEach((lineWords, li) => {
    const fullLine = lineWords.join(' ');
    const lineW = ctx.measureText(fullLine).width;
    const startX = centerX - lineW / 2;
    const y = firstLineY + li * lineStep;

    ctx.textAlign = 'left';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.84)';
    ctx.shadowBlur = Math.max(3, Math.round(4 * scale));
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = Math.max(1, Math.round(1.4 * scale));
    ctx.strokeStyle = 'rgba(4, 8, 18, 0.95)';
    ctx.lineWidth = Math.max(2.6, 3.2 * scale);
    ctx.strokeText(fullLine, startX, y);

    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    let cursorX = startX;
    let gIdx = page.startWord + page.lines.slice(0, li).reduce((acc, prev) => acc + prev.length, 0);
    lineWords.forEach((word, wi) => {
      const piece = wi < lineWords.length - 1 ? `${word} ` : word;
      if (gIdx < activeWordIdx) {
        ctx.fillStyle = '#ffffff';
      } else if (gIdx === activeWordIdx) {
        ctx.fillStyle = accentColor || '#fde68a';
      } else {
        ctx.fillStyle = 'rgba(248, 250, 252, 0.9)';
      }
      ctx.fillText(piece, cursorX, y);
      cursorX += ctx.measureText(piece).width;
      gIdx++;
    });
  });

  ctx.restore();
}

function drawKaraokeSubtitle(ctx, text, progress, accentColor, centerX, startY, maxWidth) {
  const clean = String(text || '').trim();
  if (!clean) return;
  const s = Math.max(0.85, maxWidth / 340);
  const fontSize = Math.round(15.5 * s);
  ctx.font = `700 ${fontSize}px 'Segoe UI', system-ui, sans-serif`;
  const pages = splitSubtitlePages(ctx, clean, maxWidth, 2);
  if (!pages.length) return;

  const totalWeight = pages.reduce((acc, p) => acc + p.charWeight, 0) || 1;
  const pClamped = Math.max(0, Math.min(0.9999, progress));
  let accW = 0;
  let page = pages[pages.length - 1];
  let pageLocalT = 0;
  for (const p of pages) {
    const startFrac = accW / totalWeight;
    const endFrac = (accW + p.charWeight) / totalWeight;
    if (pClamped < endFrac) {
      page = p;
      pageLocalT = Math.max(0, Math.min(0.9999, (pClamped - startFrac) / Math.max(0.0001, endFrac - startFrac)));
      break;
    }
    accW += p.charWeight;
  }
  const activeWordIdx = page.startWord + Math.floor(pageLocalT * page.wordCount);
  drawOutlinedSubtitlePage(ctx, page, activeWordIdx, accentColor || '#fde68a', centerX, startY, Math.round(fontSize * 1.3), s);
}

let liveDemoState = null;

window.stopLiveStoryDemo = () => {
  document.getElementById('nativeStoryVideo')?.pause();
  if (liveDemoState) {
    liveDemoState.stopped = true;
    if (liveDemoState.rafId) cancelAnimationFrame(liveDemoState.rafId);
    if (Array.isArray(liveDemoState.activeSources)) {
      liveDemoState.activeSources.forEach(src => { try { src.stop(); } catch {} });
    }
    if (liveDemoState.audioCtx) liveDemoState.audioCtx.close().catch(() => {});
    if (liveDemoState.stage3D) liveDemoState.stage3D.dispose();
    liveDemoState = null;
  }
  const demoCv = document.getElementById('demoPreviewCanvas');
  const idleOverlay = document.getElementById('theaterIdleOverlay');
  const playBtn = document.getElementById('playLiveDemoBtn');
  const stopBtn = document.getElementById('stopLiveDemoBtn');
  if (demoCv) demoCv.style.display = 'none';
  if (idleOverlay) idleOverlay.style.display = 'flex';
  if (playBtn) playBtn.style.display = 'inline-flex';
  if (stopBtn) stopBtn.style.display = 'none';
};

const DEFAULT_VIDEO_SPEED = 1.0;
function getTheaterPlaybackRate() {
  const el = document.getElementById('videoSpeedMode');
  const v = el ? parseFloat(el.value) : DEFAULT_VIDEO_SPEED;
  return (Number.isFinite(v) && v > 0) ? v : DEFAULT_VIDEO_SPEED;
}

function measureLipSyncLevel(voiceAnalyser, timeData, freqData, seg, elapsedMs, prevLevel, playbackRate) {
  const segElapsed = elapsedMs - seg.startMs;
  const inSpeech = segElapsed >= 0 && segElapsed <= seg.voiceDurMs;
  if (!inSpeech) {
    return prevLevel * 0.65;
  }
  let target = 0;
  if (voiceAnalyser && seg.audioBuffer) {
    if (timeData) {
      voiceAnalyser.getByteTimeDomainData(timeData);
      let sqSum = 0;
      for (let i = 0; i < timeData.length; i++) {
        const d = (timeData[i] - 128) / 128;
        sqSum += d * d;
      }
      const rms = Math.sqrt(sqSum / timeData.length);
      target = rms > 0.015 ? Math.min(1, rms * 4.8) : 0;
    } else if (freqData) {
      voiceAnalyser.getByteFrequencyData(freqData);
      let sum = 0;
      for (let i = 0; i < Math.min(16, freqData.length); i++) sum += freqData[i] || 0;
      const measured = sum / (Math.min(16, freqData.length) * 255);
      target = measured > 0.025 ? Math.min(1, measured * 2.4) : 0;
    }
  } else if (!seg.audioBuffer) {
    target = 0.22 + Math.abs(Math.sin(elapsedMs * 0.014 * playbackRate)) * 0.36;
  }
  const alpha = target > prevLevel ? 0.5 : 0.24;
  return prevLevel + (target - prevLevel) * alpha;
}

async function prepareTheaterTimeline(st, audioCtx, playbackRate = DEFAULT_VIDEO_SPEED, state = null) {
  const script = parseStoryScript(st);
  const voiceMode = 'auto';
  const gapMs = Math.round(300 / playbackRate);

  const timeline = script.map((seg) => {
    const vKey = resolveSegmentVoiceGender(seg, voiceMode);
    const wordCount = seg.text.split(/\s+/).filter(Boolean).length;
    const estVoiceMs = Math.max(950, Math.round((wordCount * 360) / playbackRate));
    return {
      ...seg,
      voiceKey: vKey,
      audioBuffer: null,
      voiceDurMs: estVoiceMs,
      durationMs: estVoiceMs + gapMs,
      startMs: 0,
      endMs: 0
    };
  });

  let bgmBuffer = null;
  let bgmGain = FIXED_BGM_GAIN_DEFAULT;

  if (audioCtx) {
    const bgmTask = fetchBgmPayload().then(async (payload) => {
      bgmGain = payload.constantGain || FIXED_BGM_GAIN_DEFAULT;
      if (payload.bytes && !(state && state.stopped)) {
        try {
          bgmBuffer = await audioCtx.decodeAudioData(payload.bytes.slice(0));
        } catch {}
      }
    });

    const BATCH = 3;
    for (let i = 0; i < timeline.length; i += BATCH) {
      if (state && state.stopped) break;
      const chunk = timeline.slice(i, i + BATCH);
      await Promise.all(chunk.map(async (item) => {
        if (state && state.stopped) return;
        const emo = item.emotion || 'neutral';
        let raw = GLOBAL_TTS_BYTES_CACHE.get(getTtsCacheKey(item.text, item.voiceKey, emo));
        if (!raw) {
          raw = await fetchRawTtsBytes(item.text, item.voiceKey, emo);
        }
        if (raw && !(state && state.stopped)) {
          const buf = await decodeTtsAudioFromBytes(audioCtx, raw);
          if (buf && !(state && state.stopped)) {
            item.audioBuffer = buf;
            item.voiceDurMs = Math.max(450, Math.round((buf.duration * 1000) / playbackRate));
            item.durationMs = item.voiceDurMs + gapMs;
          }
        }
      }));
    }
    await bgmTask;
  }

  let cur = 0;
  for (let i = 0; i < timeline.length; i++) {
    const item = timeline[i];
    item.startMs = cur;
    item.endMs = cur + item.durationMs;
    cur = item.endMs;
  }
  return { timeline, totalMs: Math.max(2500, cur), bgmBuffer, bgmGain };
}

function drawTheaterSubtitle(ctx, seg, segProgress, width = VIDEO_WIDTH, height = VIDEO_HEIGHT) {
  const s = width / 405;
  const cleanText = String(seg?.text || '').trim();
  if (!cleanText) return;
  const fontSize = Math.round(14.5 * s);
  const maxLineW = Math.round(width * 0.84);
  ctx.font = `700 ${fontSize}px 'Segoe UI', system-ui, sans-serif`;

  const pages = splitSubtitlePages(ctx, cleanText, maxLineW, 2);
  if (!pages.length) return;

  const totalWeight = pages.reduce((acc, p) => acc + p.charWeight, 0) || 1;
  const clamped = Math.max(0, Math.min(0.9999, segProgress));
  let accW = 0;
  let activePage = pages[pages.length - 1];
  let pageLocalT = 0;
  for (const p of pages) {
    const startFrac = accW / totalWeight;
    const endFrac = (accW + p.charWeight) / totalWeight;
    if (clamped < endFrac) {
      activePage = p;
      pageLocalT = Math.max(0, Math.min(0.9999, (clamped - startFrac) / Math.max(0.0001, endFrac - startFrac)));
      break;
    }
    accW += p.charWeight;
  }

  const activeWordIdx = activePage.startWord + Math.floor(pageLocalT * activePage.wordCount);
  const lineStep = Math.round(fontSize * 1.32);
  const bottomBaseline = height - Math.round(36 * s);
  const firstLineY = activePage.lines.length > 1 ? bottomBaseline - lineStep : bottomBaseline - Math.round(4 * s);
  const accent = (seg?.speakerRole && seg.speakerRole !== 'narrator') ? (seg.accent || '#fde68a') : '#fde68a';

  drawOutlinedSubtitlePage(ctx, activePage, activeWordIdx, accent, width / 2, firstLineY, lineStep, s);
}

function renderTheaterFrame(ctx, st, theme, stage3D, seg, segIdx, totalSegs, elapsedMs, totalMs, playbackRate, voiceLevel) {
  const w = ctx.canvas.width || VIDEO_WIDTH;
  const h = ctx.canvas.height || VIDEO_HEIGHT;
  const s = w / 405;
  const segElapsedMs = Math.max(0, elapsedMs - seg.startMs);
  const segProgress = Math.max(0, Math.min(1, segElapsedMs / Math.max(1, seg.voiceDurMs)));
  const totalProgress = Math.min(1, elapsedMs / Math.max(1, totalMs));

  stage3D.update(
    (elapsedMs / 1000) * playbackRate,
    seg.speakerRole,
    voiceLevel,
    seg.action || 'talk',
    seg.shot || 'twoshot',
    segIdx,
    totalSegs,
    segProgress,
    totalProgress,
    {
      sceneIdx: seg.sceneIdx,
      emotion: seg.emotion || 'neutral',
      transition: seg.transition || 'crossfade',
      cameraMove: seg.cameraMove || 'dolly_push',
      elapsedMs,
      segElapsedMs
    }
  );
  ctx.drawImage(stage3D.canvas, 0, 0, w, h);

  if (elapsedMs < 3600) {
    const titleAlpha = elapsedMs < 2400 ? 1 : Math.max(0, 1 - (elapsedMs - 2400) / 1200);
    ctx.save();
    ctx.globalAlpha = titleAlpha;
    const topGrad = ctx.createLinearGradient(0, 0, 0, Math.round(64 * s));
    topGrad.addColorStop(0, 'rgba(2, 6, 23, 0.34)');
    topGrad.addColorStop(1, 'rgba(2, 6, 23, 0)');
    ctx.fillStyle = topGrad;
    ctx.fillRect(0, 0, w, Math.round(64 * s));

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(4, 8, 18, 0.85)';
    ctx.lineWidth = Math.max(2.2, 2.8 * s);

    const genreFont = Math.round(10 * s);
    ctx.font = `700 ${genreFont}px 'Segoe UI', system-ui, sans-serif`;
    const genreLabel = String(st.genre || '').toUpperCase();
    if (genreLabel) {
      ctx.strokeText(genreLabel, w / 2, Math.round(20 * s));
      ctx.fillStyle = theme.accent || '#fde68a';
      ctx.fillText(genreLabel, w / 2, Math.round(20 * s));
    }

    const titleFont = Math.round(14.5 * s);
    ctx.font = `700 ${titleFont}px 'Segoe UI', system-ui, sans-serif`;
    ctx.strokeText(st.title || '', w / 2, Math.round(40 * s), w - Math.round(32 * s));
    ctx.fillStyle = '#ffffff';
    ctx.fillText(st.title || '', w / 2, Math.round(40 * s), w - Math.round(32 * s));
    ctx.restore();
  }

  drawTheaterSubtitle(ctx, seg, segProgress, w, h);

  const barH = Math.max(2, Math.round(2.5 * s));
  const barY = h - Math.round(5 * s);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.fillRect(0, barY, w, barH);
  ctx.fillStyle = theme.accent || seg.accent || '#38bdf8';
  ctx.fillRect(0, barY, w * totalProgress, barH);
}

window.playLiveStoryDemo = async () => {
  const nativeVideo = document.getElementById('nativeStoryVideo');
  if (nativeVideo && !nativeVideo.hidden) {
    nativeVideo.playbackRate = getTheaterPlaybackRate();
    nativeVideo.play().catch(() => {});
    return;
  }
  const st = STORIES.find(s => s.id === activeReaderStoryId) || officialDatabaseStories.find(s => s.id === activeReaderStoryId);
  if (!st) return;

  const draftEl = document.getElementById('readerDraftInput');
  if (draftEl) {
    const val = draftEl.value.trim();
    if (val && !/^Phòng Sáng tác chưa viết xong bản thảo/i.test(val)) {
      if (!st.content) st.content = {};
      st.content.draft = draftEl.value;
    }
  }

  window.stopLiveStoryDemo();

  const demoCv = document.getElementById('demoPreviewCanvas');
  const idleOverlay = document.getElementById('theaterIdleOverlay');
  const playBtn = document.getElementById('playLiveDemoBtn');
  const stopBtn = document.getElementById('stopLiveDemoBtn');
  const statusEl = document.getElementById('videoRenderStatus');
  if (!demoCv) return;

  demoCv.width = VIDEO_WIDTH;
  demoCv.height = VIDEO_HEIGHT;
  demoCv.style.display = 'block';
  if (idleOverlay) idleOverlay.style.display = 'none';
  if (playBtn) playBtn.style.display = 'none';
  if (stopBtn) stopBtn.style.display = 'inline-flex';

  const ctx = demoCv.getContext('2d');
  const theme = getStoryVideoTheme(st.genre);
  const playbackRate = getTheaterPlaybackRate();

  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  const audioCtx = AudioCtx ? new AudioCtx() : null;
  if (audioCtx && audioCtx.state === 'suspended') {
    await audioCtx.resume().catch(() => {});
  }

  let voiceAnalyser = null;
  let voiceFreqData = null;
  let voiceTimeData = null;
  if (audioCtx) {
    voiceAnalyser = audioCtx.createAnalyser();
    voiceAnalyser.fftSize = 256;
    voiceFreqData = new Uint8Array(voiceAnalyser.frequencyBinCount);
    voiceTimeData = new Uint8Array(voiceAnalyser.fftSize);
    voiceAnalyser.connect(audioCtx.destination);
  }

  const state = { stopped: false, rafId: 0, audioCtx, stage3D: null, activeSources: [] };
  liveDemoState = state;

  if (statusEl) {
    statusEl.innerText = `⏳ Đang chuẩn bị ${st.id}...`;
  }

  const { timeline, totalMs, bgmBuffer, bgmGain } = await prepareTheaterTimeline(st, audioCtx, playbackRate, state);
  if (state.stopped) return;

  const stage3D = createStory2DAnimeStage(theme, VIDEO_WIDTH, VIDEO_HEIGHT, st);
  state.stage3D = stage3D;

  const audioStartSec = audioCtx ? audioCtx.currentTime + 0.06 : 0;
  if (audioCtx) {
    const bgmSrc = startAmbientMusicBed(audioCtx, audioCtx.destination, theme, totalMs / 1000 + 0.4, audioStartSec, bgmBuffer, bgmGain);
    if (bgmSrc) state.activeSources.push(bgmSrc);
    for (let i = 0; i < timeline.length; i++) {
      const item = timeline[i];
      if (!item.audioBuffer) continue;
      try {
        const src = audioCtx.createBufferSource();
        src.buffer = item.audioBuffer;
        src.playbackRate.value = playbackRate;
        const g = audioCtx.createGain();
        g.gain.setValueAtTime(VOICE_GAIN_LEVEL, audioStartSec);
        src.connect(g);
        g.connect(voiceAnalyser || audioCtx.destination);
        src.start(audioStartSec + item.startMs / 1000);
        state.activeSources.push(src);
      } catch {}
    }
  }

  if (statusEl) {
    statusEl.innerText = `▶️ ${st.id} • ${playbackRate}x`;
  }
  const startAt = performance.now();
  let smoothedVoice = 0;

  function tick() {
    if (state.stopped) return;
    const wallElapsed = performance.now() - startAt;
    const ctxElapsed = (audioCtx && audioCtx.state === 'running')
      ? Math.max(0, (audioCtx.currentTime - audioStartSec) * 1000)
      : -1;
    const elapsed = (ctxElapsed > 20 || wallElapsed < 250) ? Math.max(0, ctxElapsed) : wallElapsed;

    if (elapsed >= totalMs) {
      window.stopLiveStoryDemo();
      if (statusEl) statusEl.innerText = `✅ Đã phát xong ${st.id}`;
      return;
    }

    let segIdx = timeline.findIndex(s => elapsed >= s.startMs && elapsed < s.endMs);
    if (segIdx === -1) segIdx = timeline.length - 1;
    const seg = timeline[segIdx];

    smoothedVoice = measureLipSyncLevel(voiceAnalyser, voiceTimeData, voiceFreqData, seg, elapsed, smoothedVoice, playbackRate);
    renderTheaterFrame(ctx, st, theme, stage3D, seg, segIdx, timeline.length, elapsed, totalMs, playbackRate, smoothedVoice);
    state.rafId = requestAnimationFrame(tick);
  }
  state.rafId = requestAnimationFrame(tick);
};

window.downloadCurrentStoryMp4 = async () => {
  const st = STORIES.find(s => s.id === activeReaderStoryId) || officialDatabaseStories.find(s => s.id === activeReaderStoryId);
  if (!st) return;
  const statusEl = document.getElementById('videoRenderStatus');
  const dlBtn = document.getElementById('downloadMp4Btn');
  const cv = document.getElementById('demoPreviewCanvas');
  const idleOverlay = document.getElementById('theaterIdleOverlay');
  if (dlBtn) dlBtn.disabled = true;

  window.stopLiveStoryDemo();

  let exportAudioCtx = null;
  let exportStage = null;
  const exportSources = [];

  try {
    // Tải nhanh ngay lập tức nếu tệp MP4 đúng mã truyện đã tồn tại và bản thảo chưa bị chỉnh sửa
    if (st.editedVideoReady) {
      const checkRes = await fetch(`/api/videos/download/${encodeURIComponent(st.id)}?t=${Date.now()}`, {
        method: 'HEAD',
        cache: 'no-store'
      }).catch(() => null);
      const returnedId = checkRes ? checkRes.headers.get('x-story-id') : null;
      if (checkRes && checkRes.ok && (!returnedId || returnedId === st.id)) {
        triggerDirectDownload(`/api/videos/download/${encodeURIComponent(st.id)}`, `${st.id}.mp4`);
        if (statusEl) statusEl.innerText = `⬇ Đã yêu cầu tải ${st.id}.mp4`;
        showToast(`⬇️ Đã tải nhanh <b>${escapeHtml(st.id)}.mp4</b>!`);
        return;
      }
    }
    if (!cv) throw new Error('Không tìm thấy khung hình video');
    cv.width = VIDEO_WIDTH;
    cv.height = VIDEO_HEIGHT;
    cv.style.display = 'block';
    if (idleOverlay) idleOverlay.style.display = 'none';

    const playbackRate = getTheaterPlaybackRate();
    if (statusEl) statusEl.innerText = `⏳ Đang chuẩn bị xuất MP4 ${st.id}...`;

    const theme = getStoryVideoTheme(st.genre);
    const ctx = cv.getContext('2d');

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    let mediaDest = null;
    let voiceAnalyser = null;
    let voiceFreqData = null;
    let voiceTimeData = null;
    if (AudioCtx) {
      exportAudioCtx = new AudioCtx();
      if (exportAudioCtx.state === 'suspended') {
        await exportAudioCtx.resume().catch(() => {});
      }
      mediaDest = exportAudioCtx.createMediaStreamDestination();
      voiceAnalyser = exportAudioCtx.createAnalyser();
      voiceAnalyser.fftSize = 256;
      voiceFreqData = new Uint8Array(voiceAnalyser.frequencyBinCount);
      voiceTimeData = new Uint8Array(voiceAnalyser.fftSize);
      voiceAnalyser.connect(mediaDest);
    }

    const { timeline, totalMs, bgmBuffer, bgmGain } = await prepareTheaterTimeline(st, exportAudioCtx, playbackRate);
    exportStage = createStory2DAnimeStage(theme, VIDEO_WIDTH, VIDEO_HEIGHT, st);

    const audioReady = Boolean(exportAudioCtx && exportAudioCtx.state === 'running' && mediaDest && mediaDest.stream.getAudioTracks().length > 0);
    const videoStream = cv.captureStream(24);
    const tracks = [...videoStream.getVideoTracks()];
    if (audioReady) {
      tracks.push(...mediaDest.stream.getAudioTracks());
    }
    const combinedStream = new MediaStream(tracks);

    const mimeCandidates = audioReady
      ? ['video/webm;codecs=vp8,opus', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8', 'video/webm']
      : ['video/webm;codecs=vp8', 'video/webm'];
    const mime = mimeCandidates.find(m => MediaRecorder.isTypeSupported(m)) || 'video/webm';
    const rec = new MediaRecorder(combinedStream, { mimeType: mime, videoBitsPerSecond: 3200000 });
    const chunks = [];
    rec.ondataavailable = (e) => { if (e.data && e.data.size > 0) chunks.push(e.data); };

    const audioStartSec = exportAudioCtx ? exportAudioCtx.currentTime + 0.08 : 0;
    if (exportAudioCtx && mediaDest) {
      const bgmSrc = startAmbientMusicBed(exportAudioCtx, mediaDest, theme, totalMs / 1000 + 0.4, audioStartSec, bgmBuffer, bgmGain);
      if (bgmSrc) exportSources.push(bgmSrc);
      for (let i = 0; i < timeline.length; i++) {
        const item = timeline[i];
        if (!item.audioBuffer) continue;
        try {
          const src = exportAudioCtx.createBufferSource();
          src.buffer = item.audioBuffer;
          src.playbackRate.value = playbackRate;
          const g = exportAudioCtx.createGain();
          g.gain.setValueAtTime(VOICE_GAIN_LEVEL, audioStartSec);
          src.connect(g);
          g.connect(voiceAnalyser || mediaDest);
          src.start(audioStartSec + item.startMs / 1000);
          exportSources.push(src);
        } catch {}
      }
    }

    if (statusEl) statusEl.innerText = `🎬 Đang xuất MP4 (${(totalMs / 1000).toFixed(1)}s) • ${st.id}`;

    renderTheaterFrame(ctx, st, theme, exportStage, timeline[0], 0, timeline.length, 0, totalMs, playbackRate, 0);

    const blob = await new Promise((resolve) => {
      rec.onstop = () => resolve(new Blob(chunks, { type: mime }));
      rec.start(250);
      const t0 = performance.now();
      let smoothedVoice = 0;
      const step = () => {
        const wallElapsed = performance.now() - t0;
        const ctxElapsed = (exportAudioCtx && exportAudioCtx.state === 'running')
          ? Math.max(0, (exportAudioCtx.currentTime - audioStartSec) * 1000)
          : -1;
        const elapsed = (ctxElapsed > 20 || wallElapsed < 250) ? Math.max(0, ctxElapsed) : wallElapsed;
        let segIdx = timeline.findIndex(s => elapsed >= s.startMs && elapsed < s.endMs);
        if (segIdx === -1) segIdx = timeline.length - 1;
        const seg = timeline[segIdx];

        smoothedVoice = measureLipSyncLevel(voiceAnalyser, voiceTimeData, voiceFreqData, seg, elapsed, smoothedVoice, playbackRate);
        renderTheaterFrame(ctx, st, theme, exportStage, seg, segIdx, timeline.length, Math.min(elapsed, totalMs), totalMs, playbackRate, smoothedVoice);
        if (elapsed >= totalMs) {
          try { if (rec.state === 'recording') rec.requestData(); } catch {}
          setTimeout(() => { try { if (rec.state !== 'inactive') rec.stop(); } catch {} }, 100);
          return;
        }
        setTimeout(step, 40);
      };
      step();
    });

    if (!blob || blob.size < 512) {
      throw new Error('Dữ liệu video thu được bị rỗng hoặc quá nhỏ');
    }

    const base64 = await new Promise((res) => {
      const fr = new FileReader();
      fr.onload = () => {
        const s = String(fr.result || '');
        const idx = s.indexOf(';base64,');
        res(idx !== -1 ? s.slice(idx + 8) : (s.split(',')[1] || ''));
      };
      fr.readAsDataURL(blob);
    });
    const r = await fetch('/api/videos/save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ storyId: st.id, base64, mimeType: mime, ext: 'webm' })
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok || !data?.ok || data?.format !== 'mp4') {
      throw new Error(data?.error || `Máy chủ chưa xuất được MP4 (HTTP ${r.status})`);
    }
    if (data.storyId && String(data.storyId) !== String(st.id)) {
      throw new Error(`Mã video trả về không khớp (${data.storyId} ≠ ${st.id})`);
    }
    st.editedVideoReady = true;
    st.videoUrl = data.url;
    const dlUrl = data.downloadUrl || `${data.url}?download=1`;
    triggerDirectDownload(dlUrl, `${st.id}.mp4`);
    if (statusEl) statusEl.innerText = `✅ Đã xuất ${st.id}.mp4`;
    showToast(`⬇️ Đã lưu & tải <b>${escapeHtml(st.id)}.mp4</b>!`);
  } catch (err) {
    if (statusEl) statusEl.innerText = `❌ Lỗi xuất MP4: ${err?.message || 'Không xác định'}`;
  } finally {
    exportSources.forEach(src => { try { src.stop(); } catch {} });
    if (exportStage) exportStage.dispose();
    if (exportAudioCtx) exportAudioCtx.close().catch(() => {});
    if (!liveDemoState) {
      if (cv) cv.style.display = 'none';
      if (idleOverlay) idleOverlay.style.display = 'flex';
    }
    if (dlBtn) dlBtn.disabled = false;
  }
};

window.playStoryVideoDirect = async (storyId) => {
  await window.openStoryReader(storyId);
  window.playLiveStoryDemo();
};

let nativeVideoRequest = 0;
function resetNativeVideo() {
  nativeVideoRequest++;
  const video = document.getElementById('nativeStoryVideo');
  if (!video) return;
  video.pause();
  video.hidden = true;
  video.removeAttribute('src');
  video.load();
}
async function prepareNativeVideo(st) {
  resetNativeVideo();
  const request = nativeVideoRequest;
  if (!st.editedVideoReady) return;
  const url = '/api/videos/download/' + encodeURIComponent(st.id);
  const response = await fetch(url, { method: 'HEAD' }).catch(() => null);
  if (!response?.ok || request !== nativeVideoRequest || activeReaderStoryId !== st.id) return;
  const video = document.getElementById('nativeStoryVideo');
  video.src = '/videos/' + encodeURIComponent(st.id) + '.mp4';
  video.hidden = false;
  video.playbackRate = getTheaterPlaybackRate();
  document.getElementById('theaterIdleOverlay').style.display = 'none';
}

function setupVideoPreviewUI(st) {
  const titleEl = document.getElementById('theaterStoryTitle');
  const subEl = document.getElementById('theaterStorySub');
  const statusEl = document.getElementById('videoRenderStatus');
  const idleOverlay = document.getElementById('theaterIdleOverlay');
  const demoCv = document.getElementById('demoPreviewCanvas');
  const playBtn = document.getElementById('playLiveDemoBtn');
  const stopBtn = document.getElementById('stopLiveDemoBtn');

  if (demoCv) demoCv.style.display = 'none';
  if (idleOverlay) idleOverlay.style.display = 'flex';
  if (playBtn) playBtn.style.display = 'inline-flex';
  if (stopBtn) stopBtn.style.display = 'none';

  if (titleEl) titleEl.innerText = st.title || 'Truyện ngắn 2D Anime';
  if (subEl) subEl.innerText = st.genre || '';
  if (statusEl) statusEl.innerText = '';
}

let draftSaveTimer = null;
window.openStoryReader = (storyId) => {
  const st = STORIES.find(s => s.id === storyId) || officialDatabaseStories.find(s => s.id === storyId);
  if (!st) return;
  window.stopLiveStoryDemo();
  activeReaderStoryId = storyId;
  if (!st.content?.outline) generateStageRealWork(st, 0);
  if (!st.content?.draft && st.stage >= 1) generateStageRealWork(st, 1);
  if (!st.content?.qaReport && st.stage >= 2) generateStageRealWork(st, 2);
  if (!st.content?.mediaPlan && st.stage >= 3) generateStageRealWork(st, 3);

  document.getElementById('readerTitle').innerText = `🎬 ${st.id} – ${st.title}`;
  document.getElementById('readerMeta').innerText =
    `Thể loại: ${st.genre} • Điểm QA: ${st.qaScore || 'Chưa chấm'}/10` +
    (st.monetization ? ` • Đã kiếm: ${st.monetization.totalRevenue.toLocaleString('vi-VN')} đ` : '');
  document.getElementById('readerOutline').innerText = st.content?.outline || 'Phòng Ý tưởng đang lên đề cương...';

  const draftInput = document.getElementById('readerDraftInput');
  draftInput.value = st.content?.draft || 'Phòng Sáng tác chưa viết xong bản thảo...';
  draftInput.oninput = () => {
    const cur = STORIES.find(s => s.id === activeReaderStoryId) || officialDatabaseStories.find(s => s.id === activeReaderStoryId);
    if (!cur) return;
    if (!cur.content) cur.content = {};
    cur.content.draft = draftInput.value;
    cur.editedVideoReady = false;
    clearTimeout(draftSaveTimer);
    draftSaveTimer = setTimeout(() => { savePersistedStoriesState(storyCounter, STORIES); }, 700);
  };

  // Đảm bảo có nút "📄 Xuất PDF (/docs)" trong modal đọc bản thảo
  const dlMp4Btn = document.getElementById('downloadMp4Btn');
  if (dlMp4Btn && dlMp4Btn.parentElement && !document.getElementById('exportReaderPdfBtn')) {
    const pdfBtn = document.createElement('button');
    pdfBtn.id = 'exportReaderPdfBtn';
    pdfBtn.className = 'btn';
    pdfBtn.style.cssText = 'border-color:rgba(248,113,113,0.55);color:#fca5a5;';
    pdfBtn.innerText = '📄 Xuất PDF (/docs)';
    pdfBtn.onclick = () => window.exportStoryPdfById(activeReaderStoryId);
    dlMp4Btn.parentElement.appendChild(pdfBtn);
  }

  document.getElementById('readerQA').innerText = st.content?.qaReport || 'Chưa qua bước Biên tập & QA.';
  document.getElementById('readerMedia').innerText =
    (st.content?.mediaPlan || 'Chưa qua bước Media.') +
    (st.monetization
      ? `\n\n💰 DOANH THU THỰC TẾ:\n• ${st.monetization.breakdown.join('\n• ')}\n• Nhuận bút ê-kíp (25%): ${st.monetization.royalty.toLocaleString('vi-VN')} đ\n• Lợi nhuận Công ty (75%): ${st.monetization.netProfit.toLocaleString('vi-VN')} đ`
      : '');
  setupVideoPreviewUI(st);
  const nativeReady = prepareNativeVideo(st);
  document.getElementById('storyReaderOverlay').classList.add('is-open');
  return nativeReady;
};

window.closeStoryReader = () => {
  resetNativeVideo();
  window.stopLiveStoryDemo();
  document.getElementById('storyReaderOverlay').classList.remove('is-open');
};

function initPreloadedStoriesWork() {
  STORIES.forEach((st) => {
    if (!st.content) st.content = {};
    if (!st.createdAt) st.createdAt = Date.now() - 45000;
    if (st.stage >= 0 && !st.content.outline) generateStageRealWork(st, 0);
    if (st.stage >= 1 && !st.content.draft) generateStageRealWork(st, 1);
    if (st.stage >= 2 && !st.content.qaReport) generateStageRealWork(st, 2);
    if (st.stage >= 3 && !st.content.mediaPlan) generateStageRealWork(st, 3);
    if (st.stage === 4 && !st.qaScore) st.qaScore = 9.2;
  });
}

(async function bootstrapPersistedStories() {
  const loaded = await loadPersistedStoriesState();
  if (loaded && loaded.ok) {
    if (Number.isFinite(Number(loaded.storyCounter))) {
      storyCounter = Math.max(storyCounter, Number(loaded.storyCounter));
    }
    if (Array.isArray(loaded.stories)) {
      STORIES.splice(0, STORIES.length, ...loaded.stories);
    }
    if (Array.isArray(loaded.database)) {
      officialDatabaseStories = loaded.database;
    }
  }
  initPreloadedStoriesWork();
  await window.refreshOfficialDatabase();
  renderStories();
  updateMiniStats();
})();

// Khối lượng công việc thực tế từng giai đoạn (ms) — giai đoạn càng nặng tốn thời gian càng lâu
const STAGE_WORKLOAD_MS = {
  0: 8000,   // Bước 0: Phòng Ý tưởng & Trend (nghiên cứu, chốt đề cương)
  1: 15000,  // Bước 1: Phòng Sáng tác & Chấp bút (viết toàn văn bản thảo)
  2: 11000,  // Bước 2: Phòng Biên tập & Kiểm định QA (rà đạo văn, sửa hook)
  3: 13000,  // Bước 3: Phòng Media & Phát hành (vẽ bìa, giọng đọc AI, dựng kịch bản)
  4: 7000    // Bước 4: Phó TGĐ Vũ Tuấn Minh kiểm duyệt Cấp 1
};

function getStageDurationMs(stage) {
  const base = STAGE_WORKLOAD_MS[stage] || 9000;
  const wf = WORKFLOW_STAGES[stage];
  if (!wf) return base;
  const roomEmps = EMPLOYEES.filter(e => e.room === wf.room && e.status !== 'fired' && e.status !== 'suspended');
  if (roomEmps.length === 0) return Math.round(base * 1.45);
  const avgKpi = roomEmps.reduce((s, e) => s + (e.kpiScore || 85), 0) / roomEmps.length;
  const factor = Math.max(0.75, Math.min(1.4, 1.0 + (90 - avgKpi) * 0.012));
  return Math.round(base * factor);
}

// Liên kết phối hợp toàn bộ các phòng ban hỗ trợ trong từng giai đoạn sản xuất
function dispatchCrossDepartmentSupport(st, stage) {
  if (stage === 0) {
    sendDigitalDocument(11, 10, `TrendDocGia_${st.id}.json`, 0x38bdf8);
    if (agentMap[10]) saySpeech(agentMap[10], `Nhận phân tích độc giả cho ${st.id}, phòng Ý tưởng đang lập đề cương!`, 4.0, '#38bdf8');
  } else if (stage === 1) {
    sendDigitalDocument(12, 7, `AI_Prompt_${st.id}.md`, 0xa78bfa);
    if (agentMap[7]) saySpeech(agentMap[7], `Đang chấp bút toàn văn kịch bản dài ${st.id} cùng tổ Sáng tác!`, 4.2, '#60a5fa');
  } else if (stage === 2) {
    sendDigitalDocument(15, 19, `CheckDaoVan_${st.id}.log`, 0x22d3ee);
    if (agentMap[19]) saySpeech(agentMap[19], `Đang quét đạo văn & kiểm định kịch tính ${st.id}.`, 4.0, '#34d399');
  } else if (stage === 3) {
    sendDigitalDocument(26, 21, `DuToanRPM_${st.id}.xlsx`, 0xfbbf24);
    if (agentMap[21]) saySpeech(agentMap[21], `Ê-kíp Media đang dựng phim đa góc máy & lồng tiếng đa thế hệ cho ${st.id}!`, 4.2, '#f472b6');
  } else if (stage === 4) {
    sendDigitalDocument(24, 2, `KPI_Ekip_${st.id}.pdf`, 0x818cf8);
    if (agentMap[2]) saySpeech(agentMap[2], `Đang thẩm định hồ sơ Cấp 1 cho ${st.id} trước khi trình lên TGĐ xét duyệt.`, 4.0, '#c084fc');
  }
}

// Worker sản xuất độc lập. Giao diện chỉ theo dõi kết quả từ máy chủ.
let storyRefreshInFlight = false;
async function refreshProductionStories() {
  if (storyRefreshInFlight || document.hidden) return;
  storyRefreshInFlight = true;
  try {
    const loaded = await loadPersistedStoriesState();
    if (!loaded.ok) return;
    let changed = false;
    for (const incoming of loaded.stories) {
      const index = STORIES.findIndex(s => s.id === incoming.id);
      if (index < 0) {
        STORIES.unshift(incoming);
        changed = true;
      } else if ((incoming.editedVideoReady && !STORIES[index].editedVideoReady) ||
          incoming.agentVideoPath !== STORIES[index].agentVideoPath ||
          incoming.renderRebuildStatus !== STORIES[index].renderRebuildStatus ||
          (incoming.status === 'render_failed' && STORIES[index].status !== 'render_failed')) {
        Object.assign(STORIES[index], incoming);
        changed = true;
      }
    }
    if (changed) {
      renderStories();
      updateMiniStats();
    }
  } finally {
    storyRefreshInFlight = false;
  }
}
setInterval(refreshProductionStories, 10000);

let cachedPhysStatsEl = null;
let cachedWorldStatusEl = null;
let cachedHeaderMiniClockEl = null;
let cachedHeaderMiniFpsEl = null;
let cachedCctvHudTimeEl = null;

const _tmpDir = new THREE.Vector3();
const _tmpCurvePt = new THREE.Vector3();
const _windSampleOut = { vx: 0, vy: 0, vz: 0 };
const _restingByRoom = Object.create(null);
const _chatTopics = [
  'Mỏi lưng quá, nghỉ 5 phút kể chuyện đời mưu sinh chút anh em ơi!',
  'Tháng này nhận nhuận bút truyện viral, cuối tuần khao cả phòng trà sữa nhé!',
  'Hôm qua viết xong chương cao trào mà đọc lại vẫn thấy mình đỉnh thật sự haha!',
  'Đứa bên phòng kế bảo sắp chốt kịch bản triệu view, phòng mình phải vượt mặt mới chịu!',
  'Kiếm tiền ở Hà Nội đúng là không dễ, nhưng làm cùng team vui nên quên hết mệt!',
  'Nghỉ tay uống ngụm cà phê lấy lại cảm hứng sáng tác tiếp nào!'
];
let _lastWorldStatusTxt = '';
let _lastMiniClockTxt = '';
let _lastCctvTimeTxt = '';
let _lastFpsTxt = '';
let _lastPhysTxt = '';
let _prevNightMix = -1;
let _prevRainMix = -1;
let _prevSnowMix = -1;
let _puddlesHidden = true;
let _splashesHidden = true;
let _leavesHidden = true;
let _warmedUp3D = false;

function animate() {
  requestAnimationFrame(animate);

  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.getElapsedTime();

  // Tạm dừng render 3D khi màn hình Intro 2D đang che kín (sau 1 frame khởi động shader ban đầu)
  if (_warmedUp3D && magicIntroState.active && !magicIntroState.lit) {
    return;
  }

  // Cập nhật chỉ số vật lý & FPS lên HUD mỗi 0.4s
  if (!animate._fpsAcc) animate._fpsAcc = { frames: 0, time: 0 };
  animate._fpsAcc.frames++;
  animate._fpsAcc.time += dt;
  if (animate._fpsAcc.time >= 0.4) {
    const fps = Math.round(animate._fpsAcc.frames / animate._fpsAcc.time);
    if (!cachedPhysStatsEl) cachedPhysStatsEl = document.getElementById('physStats');
    if (cachedPhysStatsEl) {
      const pTxt = `g: 9.81 • ${physicsWorld.bodies.length} vật • ${fps} FPS`;
      if (pTxt !== _lastPhysTxt) { _lastPhysTxt = pTxt; cachedPhysStatsEl.textContent = pTxt; }
    }
    if (!cachedHeaderMiniFpsEl) cachedHeaderMiniFpsEl = document.getElementById('headerMiniFps');
    if (cachedHeaderMiniFpsEl) {
      const fTxt = `${fps} FPS`;
      if (fTxt !== _lastFpsTxt) { _lastFpsTxt = fTxt; cachedHeaderMiniFpsEl.textContent = fTxt; }
    }
    animate._fpsAcc.frames = 0;
    animate._fpsAcc.time = 0;
  }

  // 1. Chuyển cảnh Camera mượt mà
  updateDroneFlight();
  if (camGoalPos && camGoalTarget) {
    const k = 1 - Math.exp(-5.5 * dt);
    camera.position.lerp(camGoalPos, k);
    controls.target.lerp(camGoalTarget, k);
    if (camera.position.distanceTo(camGoalPos) < 0.04 && controls.target.distanceTo(camGoalTarget) < 0.04) {
      camera.position.copy(camGoalPos);
      controls.target.copy(camGoalTarget);
      camGoalPos = null;
      camGoalTarget = null;
    }
  }

  // 2. Chu kỳ Ngày / Đêm theo Thời gian thực (hoặc chế độ xem thử khi CEO bấm nút)
  if (realTimeClockEnabled) {
    simHour = getRealHourNow();
  } else if (fixedEnvironmentHour !== null) {
    simHour = fixedEnvironmentHour;
  } else {
    simHour = (simHour + dt * 0.042) % 24;
  }
  const shouldBeNight = simHour >= 18.0 || simHour < 6.5;
  if (shouldBeNight !== isNight) {
    isNight = shouldBeNight;
    syncTimeButtonUI();
    triggerShiftTransition(!isNight);
  }

  // Cộng dồn giờ tăng ca tối (18:00–22:00) & lương +150% vào lương tháng cho nhân sự ở lại làm thêm
  if (overtimeEnabled && simHour >= 18.0 && simHour < 22.0) {
    if (!window._otAccTimer) window._otAccTimer = 0;
    window._otAccTimer += dt;
    if (window._otAccTimer >= 5.0) {
      window._otAccTimer = 0;
      agentList.forEach(a => {
        if (a.emp.isOvertime && a.shiftState === 'working' && a.emp.status !== 'fired') {
          addOvertimeForAgent(a, 0.25); // Mỗi 5s tăng 0.25h mô phỏng để thấy rõ lương + tăng lên
        }
      });
      if (clickedAgent && clickedAgent.emp.isOvertime && document.getElementById('empCard')?.classList.contains('is-open')) {
        openEmpCard(clickedAgent);
      }
    }
  }

  // Quỹ đạo Mặt trời & Mặt trăng
  const sunAngle = ((simHour - 6) / 12) * Math.PI;
  const orbitR = 165;
  const sunX = -Math.cos(sunAngle) * orbitR;
  const sunY = Math.sin(sunAngle) * orbitR;
  const sunZ = -20 - Math.abs(Math.sin(sunAngle)) * 28;
  sunOrbGroup.position.set(sunX, sunY, sunZ);
  sunOrbGroup.visible = sunY > -12;

  const moonAngle = sunAngle + Math.PI;
  const moonX = -Math.cos(moonAngle) * orbitR;
  const moonY = Math.sin(moonAngle) * orbitR;
  const moonZ = -20 - Math.abs(Math.sin(moonAngle)) * 28;
  moonOrbGroup.position.set(moonX, moonY, moonZ);
  moonOrbGroup.visible = moonY > -12;

  // nightMix chuyển mượt lúc bình minh (5.5..7) & hoàng hôn (17..18.5)
  let targetNight = 0;
  if (simHour >= 18.5 || simHour < 5.5) targetNight = 1;
  else if (simHour >= 17.0 && simHour < 18.5) targetNight = (simHour - 17.0) / 1.5;
  else if (simHour >= 5.5 && simHour < 7.0) targetNight = 1 - (simHour - 5.5) / 1.5;
  nightMix += (targetNight - nightMix) * Math.min(1, dt * 3.5);

  // Chiếu sáng DirectionalLight theo vị trí Mặt trời (ngày) hoặc Mặt trăng (đêm)
  if (nightMix < 0.65) {
    sun.position.set(sunX * 0.28, Math.max(12, sunY * 0.35), Math.max(12, -sunZ * 0.6));
    const golden = Math.max(0, 1 - Math.max(0, sunY) / 70);
    sun.color.copy(daySunCol).lerp(dawnSunCol, golden * 0.65);
  } else {
    sun.position.set(moonX * 0.25, Math.max(16, moonY * 0.35), 22);
    sun.color.copy(nightMoonCol);
  }

// 3. Hệ thống Thời tiết Theo Quy Luật Ngày/Đêm Tự Nhiên
  if (simHour < prevSimHour) simDayCount += 1; // Sang ngày mới khi qua 24:00
  prevSimHour = simHour;

  const nextWeather = (weatherMode === 'auto')
    ? getNaturalWeather(simHour, simDayCount)
    : WEATHER_MAP[weatherMode];

  if (nextWeather.id !== currentWeather.id) {
    currentWeather = nextWeather;
    addLog(`${currentWeather.icon} Thời tiết chuyển sang: <b>${currentWeather.label}</b> (Ngày ${simDayCount}).`);
  }
  const targetRain = currentWeather.id === 'rain' ? 1 : 0;
  const targetSnow = currentWeather.id === 'snow' ? 1 : 0;
  const targetWind = currentWeather.id === 'windy' ? 1 : currentWeather.id === 'rain' ? 0.55 : currentWeather.id === 'snow' ? 0.35 : 0.12;
  rainMix += (targetRain - rainMix) * Math.min(1, dt * 1.4);
  snowMix += (targetSnow - snowMix) * Math.min(1, dt * 1.4);
  windMix += (targetWind - windMix) * Math.min(1, dt * 1.6);

  const windGust = (0.3 + windMix * 1.7) * (1 + Math.sin(t * 1.3) * 0.35);

  // Cập nhật HUD Đồng hồ, Thời tiết & CCTV (chỉ ghi DOM khi chuỗi thực sự thay đổi, mỗi 0.25s)
  if (!animate._hudTick || t - animate._hudTick > 0.25) {
    animate._hudTick = t;
    const clockStr = formatSimClock(simHour);
    if (!cachedWorldStatusEl) cachedWorldStatusEl = document.getElementById('worldStatus');
    if (cachedWorldStatusEl) {
      const shiftTxt = isNight ? 'Tan ca (Đêm)' : 'Giờ làm việc';
      const wTxt = `${currentWeather.icon} ${clockStr} • ${currentWeather.label} • ${shiftTxt}`;
      if (wTxt !== _lastWorldStatusTxt) {
        _lastWorldStatusTxt = wTxt;
        cachedWorldStatusEl.textContent = wTxt;
      }
    }
    if (!cachedHeaderMiniClockEl) cachedHeaderMiniClockEl = document.getElementById('headerMiniClock');
    if (cachedHeaderMiniClockEl) {
      const mTxt = `${currentWeather.icon} ${clockStr}`;
      if (mTxt !== _lastMiniClockTxt) {
        _lastMiniClockTxt = mTxt;
        cachedHeaderMiniClockEl.textContent = mTxt;
      }
    }
    if (activeCCTVCamId) {
      if (!cachedCctvHudTimeEl) cachedCctvHudTimeEl = document.getElementById('cctvHudTime');
      if (cachedCctvHudTimeEl) {
        const cTxt = `HÀ ĐÔNG – PHỐ XỐM • ${clockStr} • CAM-HD`;
        if (cTxt !== _lastCctvTimeTxt) {
          _lastCctvTimeTxt = cTxt;
          cachedCctvHudTimeEl.textContent = cTxt;
        }
      }
    }
  }

  // Pha màu Bầu trời Atmospheric, Ánh sáng HDR & Mặt đường bóng ướt phản chiếu khi mưa
  const dayFactor = 1 - nightMix * 0.75;
  skyUniforms.uSunDir.value.set(sunX, sunY, sunZ).normalize();
  skyUniforms.uNightMix.value = nightMix;
  skyUniforms.uRainMix.value = rainMix;
  skyUniforms.uTopColor.value.copy(dayTop).lerp(nightTop, nightMix).lerp(rainSkyTint, rainMix * 0.55 * dayFactor).lerp(snowSkyTint, snowMix * 0.35 * (1 - nightMix));
  skyUniforms.uHorizonColor.value.copy(dayHoriz).lerp(nightHoriz, nightMix).lerp(rainSkyTint, rainMix * 0.6 * dayFactor).lerp(snowSkyTint, snowMix * 0.5 * (1 - nightMix));
  skyUniforms.uBottomColor.value.copy(dayBot).lerp(nightBot, nightMix);
  scene.fog.color.copy(dayFogColor).lerp(nightFogColor, nightMix).lerp(rainSkyTint, rainMix * 0.5 * dayFactor).lerp(snowSkyTint, snowMix * 0.45 * (1 - nightMix));
  scene.fog.density = 0.0028 + rainMix * 0.0024 + snowMix * 0.0022;

  const weatherDim = 1 - rainMix * 0.36 - snowMix * 0.18;
  hemiLight.intensity = (0.52 - nightMix * 0.24) * weatherDim;
  sun.intensity = (1.44 - nightMix * 0.94) * (1 - rainMix * 0.52 - snowMix * 0.32);
  fillLight.intensity = 0.22 - nightMix * 0.06;
  const weatherChanged = Math.abs(rainMix - _prevRainMix) > 0.002 || Math.abs(snowMix - _prevSnowMix) > 0.002;
  const nightChanged = Math.abs(nightMix - _prevNightMix) > 0.001;

  if (weatherChanged) {
    // Đường nhựa bóng ướt (roughness thấp khi mưa) & tuyết phủ
    const wetRough = 0.88 - rainMix * 0.72;
    M.asphalt.roughness = wetRough;
    M.grass.color.copy(grassNormal).lerp(grassSnow, snowMix);
    M.grass.emissive.copy(snowEmissiveCol);
    M.grass.emissiveIntensity = snowMix * 0.25;
    cityGrassGroundMat.color.copy(grassNormal).lerp(grassSnow, snowMix);
    cityGrassGroundMat.emissive.copy(snowEmissiveCol);
    cityGrassGroundMat.emissiveIntensity = snowMix * 0.22;
    _prevSnowMix = snowMix;
  }

  // Sóng gợn nước bình thường cuộn liên tục trên Hồ cá Koi, Hồ sảnh & Sông kênh đào
  waterNormalTex.offset.x = (t * 0.045) % 1;
  waterNormalTex.offset.y = (t * 0.032) % 1;
  canalWaterNormalTex.offset.x = (t * 0.028) % 1;
  canalWaterNormalTex.offset.y = (Math.sin(t * 0.25) * 0.02);

  // Vật lý hạt Mưa, Nước bắn, Tuyết & Lá bay trong gió
  rainMat.opacity = rainMix * 0.72;
  rainPoints.visible = rainMix > 0.02;
  if (rainPoints.visible) {
    const rArr = rainGeo.attributes.position.array;
    const windDx = windGust * 3.8 * dt;
    for (let i = 0; i < RAIN_COUNT; i++) {
      rArr[i * 3] += windDx;
      rArr[i * 3 + 1] -= rainVel[i] * dt;
      if (rArr[i * 3 + 1] < 0.05) {
        rArr[i * 3] = (Math.random() - 0.5) * 160;
        rArr[i * 3 + 1] = 44 + Math.random() * 14;
        rArr[i * 3 + 2] = (Math.random() - 0.5) * 150;
      }
    }
    rainGeo.attributes.position.needsUpdate = true;
  }
  if (rainMix > 0.02) {
    _puddlesHidden = false;
    sharedPuddleMat.opacity = rainMix * 0.68;
    for (let i = 0; i < rainPuddles.length; i++) {
      const pd = rainPuddles[i];
      pd.mesh.visible = true;
      const pScale = 0.25 + rainMix * pd.maxR;
      pd.mesh.scale.set(pScale, pScale, 1);
    }
  } else if (!_puddlesHidden) {
    _puddlesHidden = true;
    sharedPuddleMat.opacity = 0;
    for (let i = 0; i < rainPuddles.length; i++) rainPuddles[i].mesh.visible = false;
  }

  if (rainMix > 0.12) {
    _splashesHidden = false;
    for (let i = 0; i < splashPool.length; i++) {
      const sp = splashPool[i];
      sp.mesh.visible = true;
      sp.life += dt * (sp.onPuddle ? 2.4 : 3.6);
      if (sp.life >= 1) {
        sp.life = 0;
        let sx = (Math.random() - 0.5) * 84;
        let sz = (Math.random() - 0.5) * 74;
        let hitPuddle = false;
        if (Math.random() < 0.38 && rainPuddles.length > 0) {
          const pd = rainPuddles[Math.floor(Math.random() * rainPuddles.length)];
          const ang = Math.random() * Math.PI * 2;
          const rad = Math.random() * pd.maxR * rainMix * 0.85;
          sx = pd.x + Math.cos(ang) * rad;
          sz = pd.z + Math.sin(ang) * rad;
          hitPuddle = true;
        }
        sp.onPuddle = hitPuddle;
        sp.maxScale = hitPuddle ? 3.8 : 1.9;
        sp.mesh.position.set(sx, hitPuddle ? 0.032 : 0.028, sz);
        sp.mat.color.setHex(hitPuddle ? 0xbae6fd : 0xe0f2fe);
        if (Math.random() < 0.28 * rainMix) CitySound.playRainDrop(hitPuddle);
      }
      const sc = 0.55 + sp.life * sp.maxScale;
      sp.mesh.scale.set(sc, sc, 1);
      sp.mat.opacity = (1 - sp.life) * rainMix * (sp.onPuddle ? 0.82 : 0.55);
    }
  } else if (!_splashesHidden) {
    _splashesHidden = true;
    for (let i = 0; i < splashPool.length; i++) {
      splashPool[i].mat.opacity = 0;
      splashPool[i].mesh.visible = false;
    }
  }

  // Chỉ phát âm thanh thời tiết (mưa, gió, sấm chớp) — không còn tiếng môi trường khác
  CitySound.updateAmbient(rainMix, windMix, snowMix);
  if (rainMix > 0.72 && Math.random() < 0.0028) {
    CitySound.playThunder();
    sun.intensity += 1.6;
  }

  snowMat.opacity = snowMix * 0.88;
  snowPoints.visible = snowMix > 0.02;
  if (snowPoints.visible) {
    const sArr = snowGeo.attributes.position.array;
    for (let i = 0; i < SNOW_COUNT; i++) {
      sArr[i * 3] += (Math.sin(t * 1.6 + i) * 0.8 + windGust * 1.6) * dt;
      sArr[i * 3 + 1] -= snowSpeeds[i] * dt;
      sArr[i * 3 + 2] += Math.cos(t * 1.4 + i) * 0.6 * dt;
      if (sArr[i * 3 + 1] < 0.05) {
        sArr[i * 3] = (Math.random() - 0.5) * 165;
        sArr[i * 3 + 1] = 44 + Math.random() * 12;
        sArr[i * 3 + 2] = (Math.random() - 0.5) * 155;
      }
    }
    snowGeo.attributes.position.needsUpdate = true;
  }

  leafParticleMat.opacity = Math.max(0, (windMix - 0.25) * 0.95);
  if (leafParticleMat.opacity > 0.02) {
    _leavesHidden = false;
    for (let i = 0; i < windLeaves.length; i++) {
      const lf = windLeaves[i];
      lf.mesh.visible = true;
      lf.mesh.position.x += lf.speed * windGust * 0.6 * dt;
      lf.mesh.position.y += Math.sin(t * 3 + lf.phase) * 0.9 * dt;
      lf.mesh.rotation.x += dt * 4;
      lf.mesh.rotation.y += dt * 3;
      if (lf.mesh.position.x > 55) {
        lf.mesh.position.x = -55;
        lf.mesh.position.y = 1.5 + Math.random() * 12;
      }
    }
  } else if (!_leavesHidden) {
    _leavesHidden = true;
    for (let i = 0; i < windLeaves.length; i++) windLeaves[i].mesh.visible = false;
  }

  // Đèn nội thất & đèn đô thị ban đêm (tắt PointLight hoàn toàn vào ban ngày, chỉ cập nhật khi thay đổi)
  if (nightChanged || weatherChanged) {
    const lightsActive = nightMix > 0.02;
    const plIntensity = nightMix * 2.1;
    for (let i = 0; i < interiorLights.length; i++) {
      interiorLights[i].visible = lightsActive;
      interiorLights[i].intensity = plIntensity;
    }
    if (nightChanged) {
      for (let i = 0; i < nightEmissiveMats.length; i++) {
        const item = nightEmissiveMats[i];
        item.mat.emissiveIntensity = item.day + (item.night - item.day) * nightMix;
      }
      _prevNightMix = nightMix;
    }
    const glowOp = Math.max(nightMix * 0.28, rainMix * 0.14);
    for (let i = 0; i < nightGlowMeshes.length; i++) {
      nightGlowMeshes[i].material.opacity = glowOp;
    }
    _prevRainMix = rainMix;
  }

  // 4. Mô phỏng Vật lý Môi trường (Gió, Tán cây lò xo, Cờ vải, Sóng nước, Đạn đạo & Vật rắn 3D)
  const plazaWind = physicsWorld.wind.sample(0, 3, 12, t, windMix, _windSampleOut);
  // Mây tầng cao (y=44..74) trôi theo vector gió thực tế & đổi sắc thái theo bình minh/hoàng hôn/mưa/đêm
  const dawnBlend = Math.max(0, 1 - Math.abs(simHour - 6.5) / 1.4) + Math.max(0, 1 - Math.abs(simHour - 17.5) / 1.4);
  cloudCumulusMat.color.copy(cloudDayColor)
    .lerp(cloudDawnColor, Math.min(0.55, dawnBlend * 0.45))
    .lerp(cloudStormColor, rainMix * 0.72)
    .lerp(cloudNightColor, nightMix * 0.78);
  cloudHighMat.color.copy(cloudCumulusMat.color);
  cloudCumulusMat.opacity = 0.90 + rainMix * 0.06 - nightMix * 0.14;
  cloudHighMat.opacity = 0.70 + rainMix * 0.12 - nightMix * 0.16;

  for (let i = 0; i < clouds.length; i++) {
    const c = clouds[i];
    const gustVx = plazaWind.vx * c.altFactor + Math.sin(t * 0.35 + c.phase) * 0.25;
    const gustVz = plazaWind.vz * (c.altFactor * 0.75) + Math.cos(t * 0.28 + c.phase) * 0.16;
    c.x += (c.speed + gustVx) * dt;
    c.z += gustVz * dt;
    c.y = c.baseY + Math.sin(t * 0.45 + c.phase) * 0.45;
    if (c.x > 180) c.x = -180;
    else if (c.x < -180) c.x = 180;
    if (c.z > 155) c.z = -155;
    else if (c.z < -155) c.z = 155;
    _cloudDummyObj.position.set(c.x, c.y, c.z);
    _cloudDummyObj.rotation.set(0, c.rotY, 0);
    _cloudDummyObj.scale.setScalar(c.scale);
    _cloudDummyObj.updateMatrix();
    c.instMesh.setMatrixAt(c.idx, _cloudDummyObj.matrix);
  }
  cloudCumulusInst.instanceMatrix.needsUpdate = true;
  cloudHighInst.instanceMatrix.needsUpdate = true;

  animate._waveTick = (animate._waveTick || 0) + 1;
  {
    if (animate._waveTick % 2 === 0) {
      const treeDt = Math.min(0.08, dt * 2);
      for (let i = 0; i < treePhysicsList.length; i++) treePhysicsList[i].step(plazaWind, t, treeDt);
    }

    if (animate._waveTick % 4 === 0) {
      const fdx = camera.position.x + 22.6;
      const fdz = camera.position.z - 20.0;
      if (fdx * fdx + fdz * fdz < 5625) {
        const flagPos = flagMesh.geometry.attributes.position;
        const windStrength = Math.hypot(plazaWind.vx, plazaWind.vz);
        for (let i = 0; i < flagPos.count; i++) {
          const fx = flagPos.getX(i);
          const pin = Math.max(0, (fx + 0.9) / 1.8);
          const wave = pin * (0.1 + windStrength * 0.032) * Math.sin(fx * 4.5 - t * (5.2 + windStrength * 0.9));
          flagPos.setZ(i, wave);
        }
        flagPos.needsUpdate = true;
        flagMesh.geometry.computeVertexNormals();
      }

      if (camera.position.z < 14 && camera.position.y < 32) {
        const posArr = waterGeo.attributes.position.array;
        const rippleAmp = 1 + rainMix * 1.8 + windMix * 0.8 + physicsWorld.wind.gustImpulse * 0.15;
        for (let i = 0; i < posArr.length; i += 3) {
          const wx = waterBaseY[i];
          const wz = waterBaseY[i + 2];
          posArr[i + 1] = (Math.sin(wx * 1.8 + t * 2.6) * 0.025 + Math.cos(wz * 2.2 - t * 2.1) * 0.02) * rippleAmp;
        }
        waterGeo.attributes.position.needsUpdate = true;
      }
    }
  }

  // Hạt nước phun đạn đạo thực (trọng lực -9.81 m/s² + gió) & vòng sóng va chạm mặt hồ
  ballisticFountain.step(dt, plazaWind, physicsWorld.gravity);
  for (let i = 0; i < pondRipples.length; i++) {
    const rp = pondRipples[i];
    if (!rp.mesh.visible) continue;
    rp.life += dt * 1.85;
    if (rp.life >= 1) {
      rp.mesh.visible = false;
    } else {
      const sc = 0.5 + rp.life * rp.maxScale;
      rp.mesh.scale.set(sc, sc, 1);
      rp.mat.opacity = (1 - rp.life) * 0.55;
    }
  }

  // Cập nhật người & xe đang di chuyển làm tác nhân đẩy vật thể vật lý trong sân
  physicsWorld.kinematicActors.length = 0;
  for (let i = 0; i < agentList.length; i++) {
    const ag = agentList[i];
    if (!ag.g.visible || ag.state === 'sitting' || ag.state === 'at_home') continue;
    const spd = ag.state === 'patrolling' ? 2.6 : 3.2;
    physicsWorld.kinematicActors.push({
      x: ag.g.position.x, y: ag.g.position.y + 0.5, z: ag.g.position.z,
      vx: Math.sin(ag.g.rotation.y) * spd, vz: Math.cos(ag.g.rotation.y) * spd,
      radius: 0.45, speed: spd
    });
  }
  physicsWorld.step(dt, t, windMix);

  koiFish.forEach(k => {
    const ang = t * k.speed + k.phase;
    const nx = k.cx + Math.cos(ang) * k.rx;
    const nz = k.cz + Math.sin(ang) * k.rz;
    const dx = -Math.sin(ang) * k.rx;
    const dz = Math.cos(ang) * k.rz;
    k.group.position.set(nx, 0.02, nz);
    k.group.rotation.y = Math.atan2(dx, dz);
    k.tail.rotation.y = Math.sin(t * 11 + k.phase) * 0.42;
  });

  serverLeds.forEach(sl => {
    sl.mat.color.setHex(Math.sin(t * 6 + sl.phase) > 0 ? 0x4ade80 : 0x06b6d4);
  });
  if (cctvLed) cctvLed.visible = Math.sin(t * 5) > 0;

  // Bảng LED điện tử 3D chạy chữ cuộn & Quạt làm mát điều hòa công nghiệp trên mái
  for (let bi = 0; bi < ledMarqueeBoards.length; bi++) {
    const b = ledMarqueeBoards[bi];
    if (b.tex) b.tex.offset.x = (t * b.speed) % 1;
    if (b.rimMat) {
      b.rimMat.color.copy(b.baseRimColor).multiplyScalar(0.85 + Math.sin(t * 3.2 + b.phase) * 0.18);
    }
  }
  for (let fi = 0; fi < rooftopHvacFans.length; fi++) {
    rooftopHvacFans[fi].rotation.y += dt * 7.5;
  }

// Cổng trượt tự động: Mở khi tới giờ làm, Đóng trong giờ làm, và Đóng hẳn khi tan ca mọi người đã về hết
  const isArrivalWindow = simHour >= 6.5 && simHour < 9.0; // Giờ đón nhân sự đi làm
  const staffCommuting = agentList.some(a => a.shiftState === 'commuting_in' || a.shiftState === 'commuting_out');
  const stillInsideAtNight = isNight && agentList.some(
    a => a.emp.status !== 'fired' && a.emp.room !== 'security' && a.emp.room !== 'garage_security' && a.shiftState !== 'at_home'
  );
const gateHasTraffic =
  visitors.some(v => v.g && Math.abs(v.g.position.x - GATE_X) < 4 && v.g.position.z > 20 && v.g.position.z < 27);
  const shouldGateOpen = isArrivalWindow || staffCommuting || stillInsideAtNight || gateHasTraffic;

  if (lastGateOpenState !== shouldGateOpen) {
    lastGateOpenState = shouldGateOpen;
    gateLedMat.color.setHex(shouldGateOpen ? 0x22c55e : 0xef4444);
    gateLedMat.emissive.setHex(shouldGateOpen ? 0x22c55e : 0xef4444);
    addLog(shouldGateOpen
      ? '🔓 <b>Cổng chính tự động MỞ</b> (đón giờ làm / nhân sự ra về).'
      : '🔒 <b>Cổng chính tự động ĐÓNG</b> (đang trong ca / nhân sự đã về hết).');
  }

  barrierSpring.setTarget(shouldGateOpen ? 1 : 0);
  const slideOffset = barrierSpring.step(dt) * 6.5; // Trượt gọn 2 cánh sang 2 bên trụ cổng
  gateLeftLeaf.position.x = -3.325 - slideOffset;
  gateRightLeaf.position.x = 3.325 + slideOffset;

  // Hiệu ứng hạt cát bụi khi chuyển tầng hoặc Reset công trình
  updateDissolveParticles(dt, windGust);

  // 5. Vật lý Giao thông & Đèn tín hiệu tại Ngã tư (Xanh: đi tiếp, Vàng: giảm tốc dần tới dừng hẳn, Đỏ: dừng trước vạch dừng đỗ)
  const cycle = t % 18;
  const ewState = cycle < 7.5 ? 'green' : cycle < 10.5 ? 'yellow' : 'red';
  const nsState = cycle < 10.5 ? 'red' : cycle < 15.0 ? 'green' : 'yellow';

  trafficLights.forEach((tl, idx) => {
    const st = idx % 2 === 0 ? ewState : nsState;
    tl.redMat.color.setHex(st === 'red' ? 0xef4444 : 0x3f1d1d);
    tl.yelMat.color.setHex(st === 'yellow' ? 0xfacc15 : 0x423a12);
    tl.grnMat.color.setHex(st === 'green' ? 0x22c55e : 0x143320);
  });

  // Cập nhật mảnh vỡ va chạm xe
  for (let i = carDebris.length - 1; i >= 0; i--) {
    const db = carDebris[i];
    db.vy -= 14.5 * dt;
    db.mesh.position.x += db.vx * dt;
    db.mesh.position.y += db.vy * dt;
    db.mesh.position.z += db.vz * dt;
    db.mesh.rotation.x += db.rx * dt;
    db.mesh.rotation.z += db.rz * dt;
    if (db.mesh.position.y < 0.06) {
      db.mesh.position.y = 0.06;
      db.vy = -db.vy * 0.35;
      db.vx *= 0.7;
      db.vz *= 0.7;
    }
    db.life -= dt;
    if (db.life <= 0) {
      scene.remove(db.mesh);
      db.mat.dispose();
      carDebris.splice(i, 1);
    }
  }

  const weatherRoadFactor = 1 - rainMix * 0.22 - snowMix * 0.28;
  trafficCars.forEach(c => {
    if (c.hitCooldown > 0) c.hitCooldown -= dt;
    if (c.crashedTimer > 0) {
      c.crashedTimer -= dt;
      c.curSpeed = 0;
      c.mesh.rotation.z = Math.sin(c.crashedTimer * 6) * 0.04 + 0.09;
      return;
    }
    let targetSpd = c.maxSpeed * weatherRoadFactor;
    const pos = c.axis === 'z' ? c.mesh.position.z : c.mesh.position.x;

    let lightBrakeMode = null; // 'yellow' | 'red' | null
    // Phanh tuân thủ đèn tín hiệu tại ngã tư (±64, 37.5): Đỏ dừng trước vạch, Vàng đi chậm lại dần đến khi dừng hẳn, Xanh đi tiếp
    if (c.checkLights) {
      const stopOffset = c.len * 0.5 + 0.55;
      if (c.axis === 'x' && ewState !== 'green') {
        const stops = c.dir === 1 ? [-74.5, 53.5] : [74.5, -53.5];
        for (const sx of stops) {
          const d = (sx - pos) * c.dir - stopOffset;
          if (ewState === 'red' && d > -0.6 && d < 10.5) {
            targetSpd = 0;
            lightBrakeMode = 'red';
          } else if (ewState === 'yellow' && d > -0.6 && d < 18.0) {
            const slowRatio = Math.max(0, Math.min(1, d / 16.0));
            targetSpd = Math.min(targetSpd, d <= 0.45 ? 0 : c.maxSpeed * weatherRoadFactor * slowRatio * 0.65);
            lightBrakeMode = 'yellow';
          }
        }
      } else if (c.axis === 'z' && nsState !== 'green') {
        const sz = c.dir === 1 ? 25.0 : 49.5;
        const d = (sz - pos) * c.dir - stopOffset;
        if (nsState === 'red' && d > -0.6 && d < 10.5) {
          targetSpd = 0;
          lightBrakeMode = 'red';
        } else if (nsState === 'yellow' && d > -0.6 && d < 18.0) {
          const slowRatio = Math.max(0, Math.min(1, d / 16.0));
          targetSpd = Math.min(targetSpd, d <= 0.45 ? 0 : c.maxSpeed * weatherRoadFactor * slowRatio * 0.65);
          lightBrakeMode = 'yellow';
        }
      }
    }

    // 0. Xe buýt điện xanh VinFast (VinBus) dừng đón/trả khách tại 2 trạm bến xe bus
    if (c.isBus && c.axis === 'x') {
      if (c.busDwellTimer > 0) {
        c.busDwellTimer -= dt;
        targetSpd = 0;
        lightBrakeMode = 'yellow';
      } else {
        const stopX = c.dir === -1 ? -42.5 : 36.0;
        if (Math.abs(pos - stopX) < 1.2 && c.lastBusStopX !== stopX) {
          c.busDwellTimer = 2.8;
          c.lastBusStopX = stopX;
          targetSpd = 0;
        } else if (Math.abs(pos - stopX) > 12.0 && c.lastBusStopX === stopX) {
          c.lastBusStopX = null;
        }
      }
    }

    // 1. Giữ hàng ngũ & khoảng cách an toàn nghiêm ngặt với xe phía trước cùng làn
    for (const other of trafficCars) {
      if (other === c) continue;
      if (other.axis === c.axis && other.dir === c.dir && Math.abs(other.lane - c.lane) < 1.35) {
        const oPos = other.axis === 'z' ? other.mesh.position.z : other.mesh.position.x;
        const gap = (oPos - pos) * c.dir - (other.len + c.len) * 0.5;
        if (gap > -1.0 && gap < 8.5) {
          targetSpd = gap < 3.4 ? 0 : Math.min(targetSpd, other.curSpeed * 0.9);
        }
      } else if (other.axis !== c.axis) {
        // 2. Nhường đường kỷ luật tại ngã tư giao cắt trục X - Z (không vượt ẩu, không va chạm)
        const ahead = c.axis === 'x'
          ? (other.mesh.position.x - c.mesh.position.x) * c.dir
          : (other.mesh.position.z - c.mesh.position.z) * c.dir;
        const lat = c.axis === 'x'
          ? Math.abs(other.mesh.position.z - c.mesh.position.z)
          : Math.abs(other.mesh.position.x - c.mesh.position.x);
        const oAhead = other.axis === 'x'
          ? (c.mesh.position.x - other.mesh.position.x) * other.dir
          : (c.mesh.position.z - other.mesh.position.z) * other.dir;
        if (ahead > 0.2 && ahead < c.len * 0.5 + 7.2 && lat < other.len * 0.5 + 4.8) {
          // Nhường nếu xe kia đã vào giao lộ gần hơn (trục X ưu tiên khi khoảng cách bằng nhau để không kẹt)
          const otherCloser = oAhead < ahead - 0.5 || (Math.abs(oAhead - ahead) <= 0.5 && c.axis === 'z');
          if (otherCloser || oAhead < 2.2) targetSpd = 0;
        }
      }
    }

    // 3. Tự động phanh nhường đường cho người đi bộ & nhân viên đi ngang phía trước
    if (targetSpd > 0) {
      for (const p of pedestrians) {
        const ahead = c.axis === 'x'
          ? (p.g.position.x - c.mesh.position.x) * c.dir
          : (p.g.position.z - c.mesh.position.z) * c.dir;
        const lat = c.axis === 'x'
          ? Math.abs(p.g.position.z - c.mesh.position.z)
          : Math.abs(p.g.position.x - c.mesh.position.x);
        if (ahead > 0 && ahead < c.len * 0.5 + 4.2 && lat < 2.1) {
          targetSpd = 0;
          break;
        }
      }
    }

    const rate = targetSpd < c.curSpeed ? (lightBrakeMode === 'yellow' ? 2.4 : 16.0) : 5.5;
    c.curSpeed += (targetSpd - c.curSpeed) * Math.min(1, dt * rate);
    if (targetSpd === 0 && c.curSpeed < 0.08) c.curSpeed = 0;

    const step = c.dir * c.curSpeed * dt;
    if (c.axis === 'z') {
      c.mesh.position.z += step;
      const minZ = c.limitMin !== undefined ? c.limitMin : -c.limit;
      const maxZ = c.limitMax !== undefined ? c.limitMax : c.limit;
      if (c.dir === 1 && c.mesh.position.z > maxZ) c.mesh.position.z = minZ;
      if (c.dir === -1 && c.mesh.position.z < minZ) c.mesh.position.z = maxZ;
    } else {
      c.mesh.position.x += step;
      if (c.dir === 1 && c.mesh.position.x > c.limit) c.mesh.position.x = -c.limit;
      if (c.dir === -1 && c.mesh.position.x < -c.limit) c.mesh.position.x = c.limit;
    }
    const spin = -(c.curSpeed * dt) / 0.34;
    c.wheels.forEach(w => { w.rotation.z += spin; });
    if (c.mesh.userData.susp) {
      const sState = c.mesh.userData.susp.step(c.curSpeed, c.curSpeed > 0.25, t * 4.2 + c.lane, dt);
      c.mesh.position.y = sState.heave;
      c.mesh.rotation.z = sState.pitch;
    }
  });

  // Hai đoàn tàu điện 2 chiều có THỜI GIAN XUẤT HIỆN KHÁC NHAU KHÔNG CỐ ĐỊNH, dừng đón/trả khách tại Ga Văn Khê (x = 0)
  let stationMsg = '';
  for (let ti = 0; ti < metroTrains.length; ti++) {
    const tr = metroTrains[ti];
    if (tr.state === 'waiting') {
      tr.waitTimer -= dt;
      tr.mesh.visible = false;
      if (tr.waitTimer <= 0) {
        tr.state = 'cruise';
        tr.mesh.visible = true;
        tr.x = tr.dir < 0 ? 102 : -102;
        tr.passedStop = false;
        tr.speed = 13.5 + Math.random() * 6.5; // Tốc độ ngẫu nhiên mỗi chuyến
        stationMsg = tr.dir < 0
          ? '◄ TÀU HƯỚNG YÊN NGHĨA ĐANG VÀO GA VĂN KHÊ'
          : 'TÀU HƯỚNG CÁT LINH ĐANG VÀO GA VĂN KHÊ ►';
      }
    } else if (tr.state === 'cruise') {
      tr.mesh.visible = true;
      const prevX = tr.x;
      const distGate = Math.abs(tr.x);
      const nearStation = distGate < 16 && !tr.passedStop;
      const speedFactor = nearStation ? Math.max(0.28, distGate / 16) : 1.0;
      tr.x += tr.dir * (tr.speed || 16.5) * speedFactor * dt;
      if (!tr.passedStop && (prevX * tr.x <= 0 || Math.abs(tr.x) < 0.28)) {
        tr.x = 0;
        tr.state = 'dwell';
        tr.stopTimer = 3.2 + Math.random() * 3.0; // Thời gian dừng đón khách ngẫu nhiên 3.2–6.2s
        tr.passedStop = true;
        stationMsg = tr.dir < 0
          ? '◄ TÀU HƯỚNG YÊN NGHĨA ĐANG ĐÓN/TRẢ KHÁCH TẠI GA VĂN KHÊ'
          : 'TÀU HƯỚNG CÁT LINH ĐANG ĐÓN/TRẢ KHÁCH TẠI GA VĂN KHÊ ►';
      } else if (tr.dir < 0 && tr.x < -104) {
        tr.state = 'waiting';
        tr.waitTimer = tr.minGap + Math.random() * (tr.maxGap - tr.minGap);
        tr.mesh.visible = false;
      } else if (tr.dir > 0 && tr.x > 104) {
        tr.state = 'waiting';
        tr.waitTimer = tr.minGap + Math.random() * (tr.maxGap - tr.minGap);
        tr.mesh.visible = false;
      }
    } else {
      tr.stopTimer -= dt;
      if (tr.stopTimer <= 0) {
        tr.state = 'cruise';
        tr.x = tr.dir * 0.45;
        const other = metroTrains[1 - ti];
        const oInfo = other.state === 'waiting'
          ? `${other.label}: ~${Math.max(1, Math.ceil(other.waitTimer))}s`
          : `${other.label}: đang chạy`;
        stationMsg = `◄ YÊN NGHĨA  |  ${oInfo}  |  CÁT LINH ►`;
      }
    }
    tr.mesh.position.x = tr.x;
  }
  if (stationMsg) updateMetroBoard(stationMsg);
  for (let wi = 0; wi < metroWaiters.length; wi++) {
    const w = metroWaiters[wi];
    w.g.position.x = w.baseX + Math.sin(t * 1.1 + w.phase) * 0.22;
  }

  // Xe nhân viên đi làm / tan ca qua Nhà để xe phía sau (Cổng Ô tô & Cổng Xe máy riêng + Ban Bảo vệ Nhà xe)
  for (let i = commuterCars.length - 1; i >= 0; i--) {
    const cc = commuterCars[i];
    if (cc.mode === 'rear_arrive' || cc.mode === 'arrive') {
      if (cc.phase === 'to_gate') {
        cc.mesh.position.x -= cc.speed * dt;
        cc.wheels.forEach(w => { w.rotation.z -= (cc.speed * dt) / 0.34; });
        if (cc.mesh.position.x <= GARAGE_GATE_X + 1.8) {
          cc.mesh.position.x = GARAGE_GATE_X + 1.8;
          cc.phase = 'pass_gate';
          cc.waitTimer = 0.75;
          if (cc.isMoto) motoBarrierTarget = -Math.PI * 0.46;
          else carBarrierTarget = Math.PI * 0.46;
          const empName = cc.agent ? cc.agent.emp.name : 'Nhân viên';
          updateGroundTollDisplay(`Đón ${empName} (${cc.isMoto ? 'Xe máy' : 'Ô tô'})`);
          if (agentMap[69] && Math.random() < 0.45) {
            saySpeech(agentMap[69], `Mời ${empName.split(' ').slice(-1)[0]} vào Nhà để xe phía sau!`, 3.2, '#fbbf24');
          }
        }
      } else if (cc.phase === 'pass_gate') {
        cc.waitTimer -= dt;
        if (cc.waitTimer <= 0) cc.phase = 'to_lane';
      } else if (cc.phase === 'to_lane') {
        cc.mesh.position.x -= cc.speed * dt;
        cc.wheels.forEach(w => { w.rotation.z -= (cc.speed * dt) / 0.34; });
        if (cc.mesh.position.x <= 50.6) {
          cc.mesh.position.x = 50.6;
          if (cc.isMoto) motoBarrierTarget = 0;
          else carBarrierTarget = 0;
          cc.phase = 'to_slot';
        }
      } else if (cc.phase === 'to_slot') {
        const tx = cc.targetSlot ? cc.targetSlot.x : 40.0;
        const tz = cc.targetSlot ? cc.targetSlot.z : cc.gateZ;
        const dx = tx - cc.mesh.position.x, dz = tz - cc.mesh.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.5) {
          if (cc.agent && cc.agent.groundVehicleSlot && cc.agent.groundVehicleSlot.mesh) {
            cc.agent.groundVehicleSlot.mesh.visible = true;
          }
          cityGroup.remove(cc.mesh);
          commuterCars.splice(i, 1);
          if (!isNight && cc.agent) triggerCommuteIn(cc.agent, true, cc.targetSlot);
        } else {
          const step = Math.min(dist, cc.speed * dt);
          cc.mesh.position.x += (dx / dist) * step;
          cc.mesh.position.z += (dz / dist) * step;
          cc.mesh.rotation.y = Math.atan2(dx, dz) - Math.PI / 2;
        }
      }
    } else if (cc.mode === 'ground_depart') {
      if (cc.phase === 'to_lane') {
        const tx = 50.2, tz = cc.gateZ;
        const dx = tx - cc.mesh.position.x, dz = tz - cc.mesh.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.55) {
          cc.mesh.position.set(tx, 0.04, tz);
          cc.mesh.rotation.y = 0; // Mũi xe hướng thẳng sang +X tới barie
          cc.phase = 'to_toll';
        } else {
          const step = Math.min(dist, cc.speed * dt);
          cc.mesh.position.x += (dx / dist) * step;
          cc.mesh.position.z += (dz / dist) * step;
          cc.mesh.rotation.y = Math.atan2(dx, dz) - Math.PI / 2;
        }
      } else if (cc.phase === 'to_toll') {
        const tx = GARAGE_GATE_X - 2.3, tz = cc.gateZ;
        const dx = tx - cc.mesh.position.x, dz = tz - cc.mesh.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.55) {
          cc.phase = 'pay_card';
          cc.waitTimer = 1.05;
          if (cc.isMoto) motoBarrierTarget = -Math.PI * 0.46;
          else carBarrierTarget = Math.PI * 0.46;
          groundTollRevenue += cc.fee;
          groundTollCount += 1;
          const empName = cc.agent ? cc.agent.emp.name : 'Nhân viên';
          updateGroundTollDisplay(`${empName} ra ${cc.isMoto ? 'Cổng Xe máy (5K)' : 'Cổng Ô tô (20K)'}`);
          if (agentMap[69] && Math.random() < 0.5) {
            saySpeech(agentMap[69], `Mở barie cho ${empName.split(' ').slice(-1)[0]} ra Phố Xốm nhé!`, 3.2, '#4ade80');
          }
          addLog(`🅿️ <b>Nhà xe phía sau:</b> ${empName} qua Ban Bảo vệ (${cc.isMoto ? 'Cổng Xe máy 5.000đ' : 'Cổng Ô tô 20.000đ'}) ra Phố Xốm.`, 'walk');
        } else {
          const step = Math.min(dist, cc.speed * dt);
          cc.mesh.position.x += (dx / dist) * step;
          cc.mesh.position.z += (dz / dist) * step;
        }
      } else if (cc.phase === 'pay_card') {
        cc.waitTimer -= dt;
        if (cc.waitTimer <= 0) cc.phase = 'to_street';
      } else if (cc.phase === 'to_street') {
        cc.mesh.position.x += cc.speed * dt;
        if (cc.mesh.position.x >= 57.5) {
          if (cc.isMoto) motoBarrierTarget = 0;
          else carBarrierTarget = 0;
        }
        if (cc.mesh.position.x >= 64.5) {
          cc.mesh.position.x = 64.5;
          cc.mesh.rotation.y = Math.PI / 2; // Mũi xe (+X local) quay lên -Z (Bắc)
          cc.phase = 'street_leave';
        }
      } else {
        cc.mesh.position.z -= cc.speed * 1.4 * dt;
        if (cc.mesh.position.z < -95) {
          scene.remove(cc.mesh);
          commuterCars.splice(i, 1);
        }
      }
    } else {
      if (cc.phase === 'waiting') {
        cc.waitTimer -= dt;
        if (cc.waitTimer <= 0) cc.phase = 'leaving';
      } else {
        cc.mesh.position.x += cc.speed * dt;
        if (cc.mesh.position.x > 98) {
          cityGroup.remove(cc.mesh);
          commuterCars.splice(i, 1);
        }
      }
    }
  }
  // Nâng/hạ barie Cổng Ô tô & Cổng Xe máy (xoay quanh trục X), quay Vòng quay Công viên, mở/đóng Cửa Tự động & đèn CCTV
  carGateBarrierPivot.rotation.x += (carBarrierTarget - carGateBarrierPivot.rotation.x) * Math.min(1, dt * 6.5);
  motoGateBarrierPivot.rotation.x += (motoBarrierTarget - motoGateBarrierPivot.rotation.x) * Math.min(1, dt * 6.5);
  for (let wi = 0; wi < parkFerrisWheels.length; wi++) {
    parkFerrisWheels[wi].rotation.z += dt * 0.24;
  }
  const hasDoorScanTarget =
    agentList.some(a => {
      if (!a.g.visible || Math.abs(a.g.position.y) >= 0.6) return false;
      const dx = a.g.position.x - LOBBY_X, dz = a.g.position.z - LOBBY_Z;
      return dx * dx + dz * dz < 17.64;
    }) ||
    visitors.some(v => {
      if (!v.g) return false;
      const dx = v.g.position.x - LOBBY_X, dz = v.g.position.z - LOBBY_Z;
      return dx * dx + dz * dz < 17.64;
    });
  autoDoorOpenAmt += ((hasDoorScanTarget ? 1 : 0) - autoDoorOpenAmt) * Math.min(1, dt * 6.5);
  autoDoorLeft.position.x = -0.72 - autoDoorOpenAmt * 1.25;
  autoDoorRight.position.x = 0.72 + autoDoorOpenAmt * 1.25;
  autoDoorSensorMat.color.setHex(hasDoorScanTarget ? 0x22c55e : 0x38bdf8);
  const cctvBlink = Math.sin(t * 5.2) > 0;
  for (let ci = 0; ci < cctvLedMeshes.length; ci++) cctvLedMeshes[ci].visible = cctvBlink;

  // Người đi bộ dạo phố (bung ô & bước nhanh hơn khi trời mưa)
  const pedWeatherMult = rainMix > 0.35 ? 1.35 : 1.0;
  const PED_ARM_GAP = 1.55; // Khoảng cách kỷ luật 1 sải tay (~1.55m)
  pedestrians.forEach(p => {
    if (p.baseFixed === undefined) {
      p.baseFixed = p.axis === 'x' ? p.g.position.z : p.g.position.x;
      p.latOffset = 0;
    }
    p.g.rotation.x += (0 - p.g.rotation.x) * Math.min(1, dt * 10);
    p.g.position.y = 0.02;

    let spdMult = 1.0;
    let targetLat = 0;

    // 1. Giữ hàng ngũ 1 sải tay với người cùng chiều & chủ động né sang phải khi gặp người ngược chiều
    for (const o of pedestrians) {
      if (o === p) continue;
      const ahead = p.axis === 'x'
        ? (o.g.position.x - p.g.position.x) * p.dir
        : (o.g.position.z - p.g.position.z) * p.dir;
      const latDiff = p.axis === 'x'
        ? Math.abs(o.g.position.z - p.g.position.z)
        : Math.abs(o.g.position.x - p.g.position.x);
      if (ahead > 0 && ahead < 3.4 && latDiff < 1.15) {
        if (o.axis === p.axis && o.dir === p.dir) {
          // Đi cùng hàng: giữ khoảng cách đúng 1 sải tay, không chen lấn
          if (ahead < PED_ARM_GAP) {
            spdMult = Math.min(spdMult, ahead < 1.35 ? 0 : (ahead - 1.35) / 0.2);
          }
        } else {
          // Đi ngược chiều: chủ động né gọn sang bên phải làn đi bộ
          targetLat = p.dir * 0.44;
          if (ahead < 1.35 && latDiff < 0.65) spdMult = Math.min(spdMult, 0.35);
        }
      }
    }

    // 2. Dừng nhường an toàn nếu có xe cộ áp sát phía trước
    for (let ci = 0; ci < trafficCars.length; ci++) {
      const c = trafficCars[ci];
      if (c.curSpeed <= 0.6) continue;
      const dx = c.mesh.position.x - p.g.position.x;
      const dz = c.mesh.position.z - p.g.position.z;
      if (dx * dx + dz * dz < 12.96) {
        spdMult = 0;
        break;
      }
    }

    p.latOffset += (targetLat - p.latOffset) * Math.min(1, dt * 6.5);
    p.umbrella.visible = rainMix > 0.35;
    const effSpd = p.speed * pedWeatherMult * spdMult;

    if (effSpd > 0.05) {
      p.phase += dt * effSpd * 5.2;
      const sw = Math.sin(p.phase) * 0.45;
      p.lLeg.rotation.x = sw;
      p.rLeg.rotation.x = -sw;
      p.lArm.rotation.x = -sw * 0.8;
      p.rArm.rotation.x = p.umbrella.visible ? -0.9 : sw * 0.8;
      if (p.headGrp) p.headGrp.rotation.y = Math.sin(p.phase * 0.35) * 0.16;
    } else {
      p.lLeg.rotation.x *= 0.82;
      p.rLeg.rotation.x *= 0.82;
      p.lArm.rotation.x *= 0.82;
      p.rArm.rotation.x = p.umbrella.visible ? -0.9 : p.rArm.rotation.x * 0.82;
    }

    if (p.axis === 'x') {
      p.g.position.x += p.dir * effSpd * dt;
      p.g.position.z = p.baseFixed + p.latOffset;
      if (p.g.position.x > p.maxRange) { p.g.position.x = p.maxRange; p.dir = -1; }
      if (p.g.position.x < p.minRange) { p.g.position.x = p.minRange; p.dir = 1; }
      p.g.rotation.y = p.dir === 1 ? Math.PI / 2 : -Math.PI / 2;
    } else {
      p.g.position.z += p.dir * effSpd * dt;
      p.g.position.x = p.baseFixed + p.latOffset;
      if (p.g.position.z > p.maxRange) { p.g.position.z = p.maxRange; p.dir = -1; }
      if (p.g.position.z < p.minRange) { p.g.position.z = p.minRange; p.dir = 1; }
      p.g.rotation.y = p.dir === 1 ? 0 : Math.PI;
    }
  });

  // Khách từ bên ngoài vào công ty làm việc
  for (let i = visitors.length - 1; i >= 0; i--) {
    const v = visitors[i];
    if (v.speechTimer > 0) {
      v.speechTimer -= dt;
      if (v.speechTimer <= 0) v.bubble.sprite.visible = false;
    }
    if (isNight && v.phase !== 'out') {
      v.phase = 'out';
      v.pathIdx = 0;
    }
    if (v.phase === 'meet') {
      v.lLeg.rotation.x = 0; v.rLeg.rotation.x = 0;
      v.lArm.rotation.x = -0.15; v.rArm.rotation.x = -0.25 + Math.sin(t * 5) * 0.12;
      v.waitTimer -= dt;
      if (v.waitTimer <= 0) {
        v.phase = 'out';
        v.pathIdx = 0;
        v.bubble.drawBubble(v.prof.name, 'Cảm ơn công ty đã tiếp đón, hẹn gặp lại!', '#4ade80');
        v.bubble.sprite.visible = bubblesEnabled;
        v.speechTimer = 3.5;
      }
      continue;
    }
    const list = v.phase === 'in' ? v.inPath : v.outPath;
    const tgt = list[v.pathIdx];
    const dir = _tmpDir.subVectors(tgt, v.g.position);
    if (dir.lengthSq() < 0.04) {
      v.g.position.copy(tgt);
      if (v.phase === 'in' && !v.greetedSec && v.pathIdx === 1) {
        v.greetedSec = true;
        if (agentMap[3] && agentMap[3].shiftState !== 'at_home') saySpeech(agentMap[3], `Chào ${v.prof.name}, mời anh/chị vào Sảnh Lễ tân!`, 3.2, '#38bdf8');
      }
      if (v.phase === 'in' && !v.greetedRec && v.pathIdx === 3) {
        v.greetedRec = true;
        if (agentMap[5] && agentMap[5].shiftState === 'working') saySpeech(agentMap[5], `Dạ em chào ${v.prof.role}, mời mình vào phòng làm việc ạ!`, 3.4, '#4ade80');
      }
      v.pathIdx++;
      if (v.pathIdx >= list.length) {
        if (v.phase === 'in') {
          v.phase = 'meet';
          v.waitTimer = 4.2;
          v.bubble.drawBubble(v.prof.name, v.prof.line, '#fbbf24');
          v.bubble.sprite.visible = bubblesEnabled;
          v.speechTimer = 4.2;
        } else {
          v.bubble.sprite.material.map.dispose();
          v.bubble.sprite.material.dispose();
          cityGroup.remove(v.g);
          visitors.splice(i, 1);
        }
      }
    } else {
      dir.normalize();
      const avoidV = computeObstacleAwareDir(v.g.position, dir.x, dir.z);
      const vxLen = Math.hypot(avoidV.x, avoidV.z) || 1;
      v.g.position.x += (avoidV.x / vxLen) * dt * 3.1;
      v.g.position.y += dir.y * dt * 3.1;
      v.g.position.z += (avoidV.z / vxLen) * dt * 3.1;
      enforceWallCollision(v.g.position, getFloorLevelAtY(v.g.position.y), 0.28);
      if (Math.hypot(avoidV.x, avoidV.z) > 0.05) {
        v.g.rotation.y = lerpAngle(v.g.rotation.y, Math.atan2(avoidV.x, avoidV.z), Math.min(1, dt * 9));
      }
      v.walkPhase += dt * 8.5;
      const sw = Math.sin(v.walkPhase) * 0.45;
      v.lLeg.rotation.x = sw; v.rLeg.rotation.x = -sw;
      v.lArm.rotation.x = -sw * 0.7; v.rArm.rotation.x = sw * 0.7;
    }
  }

  // 6. Điều khiển 2 cabin thang máy kính/thép song song & 2 cánh cửa trượt mỗi cabin
  for (let ei = 0; ei < elevatorCtrls.length; ei++) {
    const ctrl = elevatorCtrls[ei];
    const cabin = elevatorCabins[ei];
    const doors = elevatorDoors[ei];
    const spring = elevatorSprings[ei];
    if (!ctrl || !cabin || !doors || !spring) continue;

    const elevAtStop = ctrl.rider && Math.abs(ctrl.targetY - ctrl.y) <= 0.05;
    ctrl.doorOpen += ((elevAtStop ? 1 : 0) - ctrl.doorOpen) * Math.min(1, dt * 7);
    doors.dL.position.x = -0.44 - ctrl.doorOpen * 0.42;
    doors.dR.position.x = 0.44 + ctrl.doorOpen * 0.42;

    if (ctrl.rider) {
      const r = ctrl.rider;
      const diffCabin = ctrl.targetY - ctrl.y;
      if (Math.abs(diffCabin) > 0.03) {
        ctrl.y += Math.sign(diffCabin) * Math.min(Math.abs(diffCabin), dt * 3.1);
        spring.setTarget(ctrl.y);
        cabin.position.y = spring.step(dt);
        if (r.state === 'riding_elevator') {
          r.g.position.y = cabin.position.y;
        }
      } else {
        ctrl.y = ctrl.targetY;
        spring.setTarget(ctrl.targetY);
        cabin.position.y = spring.step(dt);
        if (r.state === 'waiting_elevator') {
          r.g.position.x = ctrl.x;
          r.g.position.z = ELEV_Z;
          r.state = 'riding_elevator';
          ctrl.targetY = r.elevTargetY;
        } else if (r.state === 'riding_elevator') {
          r.g.position.y = r.elevTargetY;
          r.state = r.elevNextState;
          r.pathIdx++;
          ctrl.rider = null;
        }
      }
    } else if (Math.abs(ctrl.y) > 0.02 || Math.abs(spring.value) > 0.01) {
      ctrl.y += (0 - ctrl.y) * Math.min(1, dt * 1.2);
      spring.setTarget(ctrl.y);
      cabin.position.y = spring.step(dt);
    }
  }

  // 7. Animation, Tự chủ di chuyển hoàn toàn & Tiến độ công việc của 69 Nhân sự
  // (Cho phép nhân sự đi xuyên qua nhau mượt mà, không chặn hay đẩy nhau)
  let restingTotal = 0;
  for (const k in _restingByRoom) _restingByRoom[k] = 0;
  for (let i = 0; i < agentList.length; i++) {
    const ag = agentList[i];
    if (ag.state === 'casual_rest') {
      restingTotal++;
      _restingByRoom[ag.room.id] = (_restingByRoom[ag.room.id] || 0) + 1;
    }
  }

  function startAutonomousExcursion(a) {
    const y = a.homePos.y;
    const isFemale = /(Thị|Ngọc|Linh|Trúc|Trang|Thảo|Hương|Phương|Hà|Vy|Nhi|Mai|Lan|Hoa|Dung|Yến|Chi|Quỳnh|Hạnh|Huyền|Tâm|Oanh|Nhung|Hiền|Tuyết|Vân|Ngân|Đào|Cúc)\b/i.test(a.emp.name);
    const roll = Math.random();
    const outPts = [
      { pos: getRoomDoorInsidePoint(a.room, y) },
      { pos: getRoomDoorCorridorPoint(a.room, y) }
    ];
    const backPts = [];
    let actLabel = '🚶 Đang tự chủ di chuyển';
    let speechLine = '';

    if (roll < 0.36) {
      // 1. Tự đi vệ sinh tại Nhà WC Nam / Nhà WC Nữ ngay trên tầng mình
      const genderKey = isFemale ? 'Nữ' : 'Nam';
      const wc = WC_LOCATIONS[genderKey];
      const stallOffset = (a.emp.id % 2 === 0 ? -0.6 : 0.6);
      outPts.push(
        { pos: new THREE.Vector3(wc.x, y, HQ_OZ) },
        { pos: new THREE.Vector3(wc.x, y, wc.doorZ) },
        { pos: new THREE.Vector3(wc.x + stallOffset, y, wc.sinkZ) }
      );
      backPts.push(
        { pos: new THREE.Vector3(wc.x, y, wc.doorZ) },
        { pos: new THREE.Vector3(wc.x, y, HQ_OZ) }
      );
      actLabel = `🚻 Đang vào Nhà WC ${genderKey} (Tầng ${a.room.floor})`;
      speechLine = `Mình đi WC ${genderKey} chút rồi quay lại bàn viết tiếp nhé!`;
      a.autonomousActDur = 4.2 + Math.random() * 2.2;
    } else if (roll < 0.7) {
      // 2. Tự xuống Sân Café Đông / Pantry / Hồ Cá Koi thư giãn lấy ý tưởng mới
      if (a.room.floor > 1) {
        outPts.push(...buildElevatorOrStairSteps(a.room.floor, 1, a.emp.id % 2 === 0, a.emp.id));
      }
      const goCafe = a.emp.id % 2 === 0;
      if (goCafe) {
        const plazaPts = [
          { pos: new THREE.Vector3(23.1, 0, HQ_OZ) },
          { pos: new THREE.Vector3(HQ_EAST_WALL_X, 0, HQ_OZ) },
          { pos: new THREE.Vector3(31.0 + (a.emp.id % 3) * 2.2, 0, 4.5 + (a.emp.id % 3) * 2.8) }
        ];
        outPts.push(...plazaPts);
        backPts.push(...plazaPts.slice(0, -1).reverse());
        actLabel = '☕ Tự chủ ra Quảng trường Café Đông lấy cảm hứng';
        speechLine = 'Ra Quảng trường đá hoa cương hít khí trời tìm cú twist mới!';
      } else {
        const pantryRoom = roomMap.pantry;
        outPts.push(
          { pos: getRoomDoorCorridorPoint(pantryRoom, 0) },
          { pos: getRoomDoorInsidePoint(pantryRoom, 0) },
          { pos: new THREE.Vector3(pantryRoom.x + ((a.emp.id % 3) - 1) * 0.9, 0, pantryRoom.z) }
        );
        backPts.push(
          { pos: getRoomDoorInsidePoint(pantryRoom, 0) },
          { pos: getRoomDoorCorridorPoint(pantryRoom, 0) }
        );
        actLabel = '🍵 Tự chủ ghé Quầy Pantry pha cà phê';
        speechLine = 'Sang Pantry làm ly cà phê để viết kịch bản cho mượt!';
      }
      if (a.room.floor > 1) {
        backPts.push(...buildElevatorOrStairSteps(1, a.room.floor, a.emp.id % 2 === 0, a.emp.id));
      }
      a.autonomousActDur = 5.0 + Math.random() * 2.5;
    } else {
      // 3. Tự sang bàn đồng nghiệp trao đổi ý tưởng truyện / QA / giọng đọc
      const peers = agentList.filter(x =>
        x !== a && x.emp.status === 'working' && x.state === 'sitting' &&
        x.room.id !== 'security' && x.room.id !== 'garage_security' && x.room.id !== 'ceo'
      );
      if (peers.length === 0) return false;
      const peer = peers[(a.emp.id + Math.floor(Math.random() * peers.length)) % peers.length];
      const py = peer.homePos.y;
      if (a.room.floor !== peer.room.floor) {
        outPts.push(...buildElevatorOrStairSteps(a.room.floor, peer.room.floor, a.emp.id % 3 !== 0, a.emp.id));
      }
      outPts.push(
        { pos: getRoomDoorCorridorPoint(peer.room, py) },
        { pos: getRoomDoorInsidePoint(peer.room, py) },
        { pos: new THREE.Vector3(peer.homePos.x, py, peer.homePos.z + (peer.homeRot === 0 ? 1.1 : -1.1)) }
      );
      backPts.push(
        { pos: getRoomDoorInsidePoint(peer.room, py) },
        { pos: getRoomDoorCorridorPoint(peer.room, py) }
      );
      if (a.room.floor !== peer.room.floor) {
        backPts.push(...buildElevatorOrStairSteps(peer.room.floor, a.room.floor, a.emp.id % 3 !== 0, a.emp.id));
      }
      actLabel = `🗣️ Tự chủ sang trao đổi cùng ${peer.emp.name}`;
      speechLine = `Mình sang bàn ${peer.emp.name.split(' ').slice(-1)[0]} bàn nhanh nút thắt truyện mới nhé!`;
      a.autonomousPeer = peer;
      a.autonomousActDur = 4.0 + Math.random() * 2.0;
    }

    backPts.push(
      { pos: getRoomDoorCorridorPoint(a.room, y) },
      { pos: getRoomDoorInsidePoint(a.room, y) },
      { pos: a.homePos.clone() }
    );
    a.autonomousBackPts = backPts;
    a.path = outPts;
    a.pathIdx = 0;
    a.state = 'autonomous_walk';
    a.taskText = actLabel;
    if (speechLine && Math.random() < 0.45) saySpeech(a, speechLine, 3.4, '#38bdf8');
    return true;
  }

  agentList.forEach(a => {
    if (!a.g.visible) return;
    if (a.hitCooldown > 0) a.hitCooldown -= dt;
    if (a.fallTimer > 0) {
      a.fallTimer -= dt;
      a.bodyGroup.rotation.x += ((Math.PI / 2) - a.bodyGroup.rotation.x) * Math.min(1, dt * 14);
      a.bodyGroup.position.y = 0.25;
      return;
    }
    a.bodyGroup.rotation.x += (0 - a.bodyGroup.rotation.x) * Math.min(1, dt * 10);

    if (a.speechTimer > 0) {
      a.speechTimer -= dt;
      a.bubble.sprite.scale.x += (4.2 - a.bubble.sprite.scale.x) * Math.min(1, dt * 14);
      a.bubble.sprite.scale.y += (1.45 - a.bubble.sprite.scale.y) * Math.min(1, dt * 14);
      a.bubble.sprite.position.y = 2.45 + Math.sin(t * 3.5 + a.phase) * 0.04;
      if (a.speechTimer <= 0) a.bubble.sprite.visible = false;
    }

    const breathe = Math.sin(t * 2.2 + a.phase) * 0.014;

    if (a.state === 'sitting') {
      // Tăng tiến độ công việc thực tế khi đang ngồi làm
      if (a.shiftState === 'working' && a.emp.status === 'working') {
        a.taskProgress += dt * 1.4;
        if (a.taskProgress >= 100) {
          a.taskProgress = 0;
          a.tasksDone += 1;
          const pool = DEPT_TASKS[a.room.id] || DEPT_TASKS.writing;
          const cog = getAgentCognitiveProfile(a.emp);
          const nextTask = (a.tasksDone % 3 === 0) ? cog.mindset : pool[a.tasksDone % pool.length];
          a.taskText = `✅ Hoàn tất tác vụ độc lập • Tiếp theo: ${nextTask}`;
          if (!a.emp.isHead && a.room.id !== 'ceo' && a.room.id !== 'security' && !isNight && Math.random() < 0.24) {
            saySpeech(a, `💡 Ý tưởng riêng: ${cog.mindset}`, 3.8, '#7dd3fc');
          }
        }
        // Kỷ luật làm việc: Khi đang làm việc nhân viên KHÔNG được tùy tiện rời khỏi vị trí làm việc
        // (Không tự ý đi WC, Pantry, Café hay dạo bàn đồng nghiệp khi chưa có lệnh điều phối)
        // Riêng Bảo vệ tuần tra (ID 4): chỉ đi ra ngoài tuần tra vào buổi tối (17:30–22:00) trước khi đóng cổng cúp điện
        if (a.emp.id === 4) {
          if (isEveningPatrolTime()) {
            a.state = 'patrolling';
            a.g.position.copy(PATROL_ROUTE[0]);
            a.patrolIdx = 1;
            a.patrolPause = 0;
            a.taskText = '🔦 Đang đi tuần tra an ninh buổi tối trước giờ đóng cổng cúp điện';
            saySpeech(a, 'Tới giờ tối rồi, mình ra ngoài tuần tra trước khi đóng cổng cúp điện!', 4.2, '#38bdf8');
            return;
          }
          if (a.flashlightBulb) a.flashlightBulb.visible = false;
        }
        // Giảm dần năng lượng -> chỉ trò chuyện/nghỉ ngắn TẠI CHỖ (không rời khỏi bàn làm việc)
        if (!a.emp.isHead && a.room.id !== 'security' && a.room.id !== 'garage_security' && !isNight) {
          a.energy = Math.max(0, (a.energy ?? 85) - dt * (0.95 + (a.emp.id % 4) * 0.18));
          a.restCooldown = Math.max(0, (a.restCooldown ?? 20) - dt);
          if (a.energy < 18 && a.restCooldown <= 0 && restingTotal < 3 && !(_restingByRoom[a.room.id] > 0)) {
            a.state = 'casual_rest';
            restingTotal++;
            _restingByRoom[a.room.id] = (_restingByRoom[a.room.id] || 0) + 1;
            a.casualRestTimer = 9.5 + Math.random() * 5.5;
            a.restCooldown = 50 + Math.random() * 35;
            saySpeech(a, _chatTopics[Math.floor(Math.random() * _chatTopics.length)], 5.2, '#fbbf24');
            a.taskText = '☕ Đang nghỉ ngắn tại chỗ làm việc';
          }
        }
        // Trưởng phòng định kỳ đôn đốc nhân sự phòng mình & gửi báo cáo lên cấp trên
        if (a.emp.isHead && a.room.id !== 'ceo' && a.room.id !== 'deputy' && a.room.id !== 'security' && !isNight) {
          a.headReportTimer = (a.headReportTimer ?? 32) - dt;
          if (a.headReportTimer <= 0) {
            a.headReportTimer = 38 + Math.random() * 25;
            const team = agentList.filter(x => x.room.id === a.room.id && x.emp.id !== a.emp.id && x.emp.status === 'working');
            const restingMembers = team.filter(x => x.state === 'casual_rest').length;
            const nudgeMsg = restingMembers > 0
              ? `Anh em nghỉ chút rồi quay lại guồng đúng tiến độ nhé, mình vừa gửi báo cáo lên Phó TGĐ!`
              : `Cả phòng ${a.room.name.split(': ')[1] || a.room.name} đang giữ nhịp rất tốt! Mình gửi báo cáo tiến độ lên cấp trên.`;
            saySpeech(a, nudgeMsg, 4.4, '#38bdf8');
            addLog(`📋 <b>Báo cáo Trưởng phòng (${a.emp.name}):</b> ${a.room.name} — ${team.length} nhân sự đang bám sát KPI (Nghỉ luân phiên: ${restingMembers}).`, 'walk');
          }
        }
      }

      a.bodyGroup.position.y = -0.25;
      a.torsoGroup.rotation.x = 0.05 + breathe + Math.sin(t * 1.2 + a.phase) * 0.025;
      a.head.rotation.y = Math.sin(t * 1.1 + a.phase) * 0.16;
      a.head.rotation.x = Math.sin(t * 2.1 + a.phase) * 0.06;
      a.lLeg.rotation.x = -Math.PI / 2;
      a.lCalf.rotation.x = Math.PI / 2;
      a.rLeg.rotation.x = -Math.PI / 2;
      a.rCalf.rotation.x = Math.PI / 2;

      if (a.emp.status === 'suspended') {
        a.torsoGroup.rotation.x = 0.16;
        a.lArm.rotation.x = -0.2; a.lForearm.rotation.x = -0.9;
        a.rArm.rotation.x = -0.2; a.rForearm.rotation.x = -0.9;
      } else {
        // Animation gõ bàn phím thực tế: nhịp ngắt nghỉ tự nhiên, tay trái/phải xen kẽ & liếc màn hình
        const typingActive = Math.sin(t * 0.75 + a.phase) > -0.45;
        if (typingActive) {
          const tapL = Math.sin(t * 16.5 + a.phase);
          const tapR = Math.cos(t * 15.8 + a.phase * 1.3);
          a.torsoGroup.rotation.x = 0.08 + breathe;
          a.lArm.rotation.x = -0.52 + tapL * 0.035;
          a.lForearm.rotation.x = -1.14 + tapL * 0.14;
          a.rArm.rotation.x = -0.52 + tapR * 0.035;
          a.rForearm.rotation.x = -1.14 + tapR * 0.14;
        } else {
          // Nghỉ vài nhịp suy nghĩ / đọc lại bản thảo trên màn hình
          a.torsoGroup.rotation.x = 0.02 + breathe;
          a.lArm.rotation.x = -0.34;
          a.lForearm.rotation.x = -0.82;
          a.rArm.rotation.x = -0.42 + Math.sin(t * 1.8) * 0.04;
          a.rForearm.rotation.x = -0.95;
        }
      }

      if (a.speechTimer > 0) {
        a.head.rotation.y = Math.sin(t * 4.5 + a.phase) * 0.24;
        a.head.rotation.x = Math.sin(t * 7.5) * 0.07;
        a.rArm.rotation.x = -0.65 + Math.sin(t * 6) * 0.15;
      } else {
        a.head.rotation.y = Math.sin(t * 1.1 + a.phase) * 0.15;
        a.head.rotation.x = 0.06 + Math.sin(t * 0.8 + a.phase) * 0.03;
      }
    } else if (a.state === 'waiting_elevator' || a.state === 'riding_elevator') {
      a.bodyGroup.position.y = 0.09;
      a.torsoGroup.rotation.x = breathe;
      a.lLeg.rotation.x = 0; a.lCalf.rotation.x = 0;
      a.rLeg.rotation.x = 0; a.rCalf.rotation.x = 0;
      a.lArm.rotation.x = 0.05; a.lForearm.rotation.x = -0.18;
      a.rArm.rotation.x = a.docFolder.visible ? -0.35 : 0.05;
      a.rForearm.rotation.x = a.docFolder.visible ? -0.85 : -0.18;
      a.head.rotation.y = Math.sin(t * 1.5 + a.phase) * 0.18;
    } else if (a.state === 'meeting_listen') {
      const isSpeaker = a.emp.id === 1;
      a.g.rotation.y = lerpAngle(a.g.rotation.y, isSpeaker ? Math.PI / 2 : -Math.PI / 2, Math.min(1, dt * 8));
      a.bodyGroup.position.y = isSpeaker ? 0.09 : -0.18;
      a.lLeg.rotation.x = isSpeaker ? 0 : -Math.PI / 2;
      a.lCalf.rotation.x = isSpeaker ? 0 : Math.PI / 2;
      a.rLeg.rotation.x = isSpeaker ? 0 : -Math.PI / 2;
      a.rCalf.rotation.x = isSpeaker ? 0 : Math.PI / 2;
      if (isSpeaker) {
        a.rArm.rotation.x = -0.62 + Math.sin(t * 4.8) * 0.22;
        a.rForearm.rotation.x = -0.48 + Math.cos(t * 5.2) * 0.16;
        a.lArm.rotation.x = -0.35 + Math.cos(t * 3.2) * 0.12;
        a.lForearm.rotation.x = -0.55;
        a.head.rotation.y = Math.sin(t * 1.4) * 0.35;
      } else {
        a.lArm.rotation.x = -0.38; a.lForearm.rotation.x = -0.95;
        a.rArm.rotation.x = -0.38; a.rForearm.rotation.x = -0.95;
        a.head.rotation.x = Math.sin(t * 2.2 + a.phase) * 0.08;
        a.head.rotation.y = Math.sin(t * 0.8 + a.phase) * 0.12;
      }
      a.meetingTimer -= dt;
      if (a.meetingTimer <= 0) {
        const y2 = a.homePos.y;
        const retPts = [
          { pos: HALL_DOOR_IN.clone() },
          { pos: HALL_DOOR_OUT.clone() },
          { pos: new THREE.Vector3(-17.5, 0, HQ_OZ) },
          { pos: new THREE.Vector3(0, 0, HQ_OZ) }
        ];
        if (a.room.floor > 1) retPts.push(...buildElevatorOrStairSteps(1, a.room.floor, a.emp.id % 2 === 0, a.emp.id));
        retPts.push(
          { pos: getRoomDoorCorridorPoint(a.room, y2) },
          { pos: getRoomDoorInsidePoint(a.room, y2) },
          { pos: a.homePos.clone() }
        );
        a.path = retPts;
        a.pathIdx = 0;
        a.state = 'walking_back';
        if (isSpeaker) saySpeech(a, 'Kết thúc họp triển khai, các phòng về bắt tay làm ngay nhé!', 4.2, '#4ade80');
      }
    } else if (a.state === 'casual_rest') {
      // Đứng vươn vai nghỉ ngơi & trò chuyện vui vẻ cùng đồng nghiệp rồi tự quay lại làm tiếp
      a.bodyGroup.position.y = 0.09;
      a.torsoGroup.rotation.x = breathe * 1.4;
      a.lLeg.rotation.x = 0; a.lCalf.rotation.x = 0;
      a.rLeg.rotation.x = 0; a.rCalf.rotation.x = 0;
      a.lArm.rotation.x = -0.25 + Math.sin(t * 2.4 + a.phase) * 0.14;
      a.lForearm.rotation.x = -0.55;
      a.rArm.rotation.x = -0.45 + Math.cos(t * 3.1 + a.phase) * 0.22;
      a.rForearm.rotation.x = -0.72 + Math.sin(t * 3.4) * 0.18;
      a.head.rotation.y = Math.sin(t * 1.8 + a.phase) * 0.45;
      a.casualRestTimer = (a.casualRestTimer || 10) - dt;
      a.energy = Math.min(100, (a.energy || 20) + dt * 9.5);
      if (a.casualRestTimer <= 0) {
        a.state = 'sitting';
        a.g.rotation.y = a.homeRot;
        const pool = DEPT_TASKS[a.room.id] || DEPT_TASKS.writing;
        a.taskText = pool[a.tasksDone % pool.length];
        saySpeech(a, 'Hồi sức rồi, quay lại chiến tiếp bản thảo thôi!', 3.2, '#4ade80');
      }
    } else if (a.state === 'boarding_car') {
      // Hoạt ảnh mở cánh cửa ô tô hoặc lên xe máy tại Bãi xe Mặt đất
      const totalDur = 1.9;
      a.boardTimer = (a.boardTimer ?? totalDur) - dt;
      const prog = Math.max(0, Math.min(1, 1 - a.boardTimer / totalDur));
      const parked = a.groundVehicleSlot;
        if (a.commuteMode === 'car' && parked && parked.mesh && parked.mesh.userData.doorPivot) {
        const dp = parked.mesh.userData.doorPivot;
        if (prog < 0.4) {
          dp.rotation.y = -(prog / 0.4) * 1.05;
          a.rArm.rotation.x = -0.75;
          a.rForearm.rotation.x = -0.35;
        } else if (prog < 0.78) {
          dp.rotation.y = -1.05;
          const stepIn = (prog - 0.4) / 0.38;
          const stepSide = parked.slot.z < -33.0 ? 1.25 : -1.25;
          a.g.position.x = parked.slot.x;
          a.g.position.z = parked.slot.z + stepSide * (1 - stepIn);
          a.bodyGroup.position.y = 0.09 - stepIn * 0.38;
          a.torsoGroup.rotation.x = stepIn * 0.38;
          a.lLeg.rotation.x = -stepIn * 1.1;
          a.lCalf.rotation.x = stepIn * 1.1;
        } else {
          const closeP = (prog - 0.78) / 0.22;
          dp.rotation.y = -1.05 * (1 - closeP);
          a.g.visible = false;
        }
      } else {
        const mountP = Math.min(1, prog * 1.3);
        a.bodyGroup.position.y = 0.09 + Math.sin(mountP * Math.PI) * 0.22 - mountP * 0.14;
        a.rLeg.rotation.x = -Math.sin(mountP * Math.PI) * 1.25;
        a.lLeg.rotation.x = -mountP * 0.65;
        a.lArm.rotation.x = -0.58;
        a.rArm.rotation.x = -0.58;
        if (parked) a.g.position.z = parked.slot.z - 0.85 * (1 - mountP);
      }
      if (a.boardTimer <= 0) {
        if (parked && parked.mesh) {
          if (parked.mesh.userData.doorPivot) parked.mesh.userData.doorPivot.rotation.y = 0;
          parked.mesh.visible = false;
        }
        spawnCommuterCar('ground_depart', a, a.commuteMode === 'moto' ? 'moto' : 'car', parked ? parked.slot : null);
        a.state = 'at_home';
        a.shiftState = 'at_home';
        a.bagMesh.visible = false;
        a.g.visible = false;
        a.bodyGroup.position.y = 0.09;
        a.torsoGroup.rotation.x = 0;
        updateMiniStats();
      }
    } else if (a.state === 'breaking_rest') {
      a.bodyGroup.position.y = 0.09;
      a.torsoGroup.rotation.x = breathe;
      a.lLeg.rotation.x = 0; a.lCalf.rotation.x = 0;
      a.rLeg.rotation.x = 0; a.rCalf.rotation.x = 0;
      a.lArm.rotation.x = -0.15; a.lForearm.rotation.x = -0.45;
      a.rArm.rotation.x = -0.35; a.rForearm.rotation.x = -0.75 + Math.sin(t * 2) * 0.1;
      a.head.rotation.y = Math.sin(t * 0.9 + a.phase) * 0.3;
      a.breakTimer -= dt;
      if (a.breakTimer <= 0) {
        a.path = [...a.path].reverse().concat([{ pos: a.homePos.clone() }]);
        a.pathIdx = 0;
        a.state = 'commuting_in';
        a.shiftState = 'working';
        saySpeech(a, 'Nghỉ giải lao xong rồi, quay lại làm việc thôi!', 3.2, '#38bdf8');
      }
    } else if (a.state === 'patrolling') {
      // Bảo vệ tuần tra CHỈ đi ra ngoài vào buổi tối (17:30–22:00) trước khi đóng cổng cúp điện
      if (a.emp.id === 4 && !isEveningPatrolTime()) {
        a.state = 'sitting';
        a.g.position.copy(a.homePos);
        a.g.rotation.y = a.homeRot;
        if (a.flashlightBulb) a.flashlightBulb.visible = false;
        a.taskText = '🛡️ Đang trực tại vị trí Bảo vệ (chỉ tuần tra ngoài sân lúc 17:30–22:00)';
        return;
      }
      if (a.flashlightBulb) a.flashlightBulb.visible = true;
      if (a.patrolPause > 0) {
        a.patrolPause -= dt;
        a.lLeg.rotation.x *= 0.85; a.rLeg.rotation.x *= 0.85;
        a.lCalf.rotation.x *= 0.85; a.rCalf.rotation.x *= 0.85;
        a.lArm.rotation.x *= 0.85; a.lForearm.rotation.x *= 0.85;
        a.rArm.rotation.x = nightMix > 0.35 ? -0.55 : a.rArm.rotation.x * 0.85;
        a.rForearm.rotation.x = nightMix > 0.35 ? -0.35 : a.rForearm.rotation.x * 0.85;
        a.bodyGroup.position.y = 0.09;
        a.torsoGroup.rotation.x *= 0.85;
        a.torsoGroup.rotation.z *= 0.85;
        a.head.rotation.y = Math.sin(t * 2.1 + a.emp.id) * 0.52;
      } else {
        const tgt = PATROL_ROUTE[a.patrolIdx];
        const dx = tgt.x - a.g.position.x;
        const dz = tgt.z - a.g.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.35) {
          a.patrolPause = 1.6 + Math.random() * 1.4;
          a.patrolIdx = (a.patrolIdx + 1) % PATROL_ROUTE.length;
          if (Math.random() < 0.28) {
            const notes = nightMix > 0.35
              ? ['Tuần tra ca đêm an toàn.', 'Đèn rọi ổn, cổng chính thông thoáng.', 'Đang kiểm tra sân sau & hồ Koi.']
              : ['Cổng chính & sảnh đón khách thông thoáng.', 'Đang đi tuần quanh khuôn viên công ty.', 'Kiểm tra an ninh bãi đỗ xe.'];
            saySpeech(a, notes[Math.floor(Math.random() * notes.length)], 3.0, '#60a5fa');
          }
        } else {
          const step = Math.min(dist, 2.6 * dt);
          const avoidP = computeObstacleAwareDir(a.g.position, dx / dist, dz / dist);
          const pLen = Math.hypot(avoidP.x, avoidP.z) || 1;
          a.g.position.x += (avoidP.x / pLen) * step;
          a.g.position.z += (avoidP.z / pLen) * step;
          enforceWallCollision(a.g.position, 1, 0.28);
          a.g.rotation.y = lerpAngle(a.g.rotation.y, Math.atan2(avoidP.x, avoidP.z), Math.min(1, dt * 8));
          a.walkPhase += dt * 7.8;
          const sw = Math.sin(a.walkPhase) * 0.56;
          a.lLeg.rotation.x = sw;
          a.rLeg.rotation.x = -sw;
          a.lCalf.rotation.x = Math.max(0, -sw * 0.68);
          a.rCalf.rotation.x = Math.max(0, sw * 0.68);
          a.lArm.rotation.x = -sw * 0.62;
          a.lForearm.rotation.x = -Math.max(0, sw * 0.45);
          if (nightMix > 0.35) {
            a.rArm.rotation.x = -0.65 + sw * 0.16;
            a.rForearm.rotation.x = -0.35;
          } else {
            a.rArm.rotation.x = sw * 0.62;
            a.rForearm.rotation.x = -Math.max(0, -sw * 0.45);
          }
          a.bodyGroup.position.y = 0.09 + Math.abs(Math.sin(a.walkPhase)) * 0.05;
          a.torsoGroup.rotation.x = 0.06;
          a.torsoGroup.rotation.z = Math.cos(a.walkPhase) * 0.025;
          a.head.rotation.y = Math.sin(t * 1.4) * 0.16;
        }
      }
    } else if (a.state === 'delivering') {
      a.bodyGroup.position.y = 0.09;
      a.lLeg.rotation.x = 0; a.lCalf.rotation.x = 0;
      a.rLeg.rotation.x = 0; a.rCalf.rotation.x = 0;
      const bow = Math.sin((1 - a.deliverTimer / 2.0) * Math.PI) * 0.14;
      a.torsoGroup.rotation.x = bow;
      a.head.rotation.x = Math.sin(t * 7) * 0.06 + bow * 0.5;
      a.rArm.rotation.x = -0.75;
      a.rForearm.rotation.x = -0.45;
      a.lArm.rotation.x = -0.1; a.lForearm.rotation.x = -0.2;

      a.deliverTimer -= dt;
      if (a.deliverTimer <= 0) {
        a.docFolder.visible = false;
        saySpeech(a.deliverTarget, `Cảm ơn ${a.emp.name.split(' ').slice(-1)[0]}, mình đã nhận ${a.deliverDoc}!`, 3.6, '#4ade80');
        a.deliverTarget.taskText = `📄 Vừa nhận bản thảo [${a.deliverDoc}] từ ${a.emp.name}`;
        addLog(`✅ <b>${escapeHtml(a.emp.name)}</b> đã bàn giao xong <i>${escapeHtml(a.deliverDoc)}</i> cho <b>${escapeHtml(a.deliverTarget.emp.name)}</b>.`, 'walk');
        a.path = buildReturnPath(a);
        a.pathIdx = 0;
        a.state = 'walking_back';
      }
    } else if (a.state === 'autonomous_act') {
      a.bodyGroup.position.y = 0.09;
      a.torsoGroup.rotation.x = breathe;
      a.lLeg.rotation.x = 0; a.lCalf.rotation.x = 0;
      a.rLeg.rotation.x = 0; a.rCalf.rotation.x = 0;
      a.lArm.rotation.x = -0.15; a.lForearm.rotation.x = -0.35;
      a.rArm.rotation.x = -0.32 + Math.sin(t * 2.8 + a.phase) * 0.14;
      a.rForearm.rotation.x = -0.65 + Math.cos(t * 3.1 + a.phase) * 0.14;
      a.head.rotation.y = Math.sin(t * 1.3 + a.phase) * 0.35;
      a.autonomousActDur = (a.autonomousActDur || 4.5) - dt;
      if (a.autonomousActDur <= 0) {
        a.autonomousPeer = null;
        a.path = Array.isArray(a.autonomousBackPts) && a.autonomousBackPts.length
          ? a.autonomousBackPts
          : [{ pos: a.homePos.clone() }];
        a.pathIdx = 0;
        a.state = 'autonomous_back';
      }
    } else if (
      a.state === 'walking_to' || a.state === 'walking_back' || a.state === 'meeting_walk' ||
      a.state === 'commuting_in' || a.state === 'commuting_out' || a.state === 'breaking_walk' ||
      a.state === 'autonomous_walk' || a.state === 'autonomous_back'
    ) {
      const wp = a.path[a.pathIdx];
      const target = wp.pos;
      const dir = _tmpDir.subVectors(target, a.g.position);
      if (dir.lengthSq() < 0.0324) {
        a.g.position.copy(target);
        if (wp.rideElevatorTo !== undefined) {
          a.elevTargetY = wp.rideElevatorTo;
          a.elevNextState = a.state;
          const freeCtrl = elevatorCtrls.find(c => !c.rider);
          if (freeCtrl) {
            freeCtrl.rider = a;
            freeCtrl.targetY = target.y;
            a.g.position.x = freeCtrl.x;
            a.g.position.z = ELEV_Z;
          }
          a.state = 'waiting_elevator';
          return;
        }
        a.pathIdx++;
        if (a.pathIdx >= a.path.length) {
          if (a.state === 'walking_to') {
            a.state = 'delivering';
            a.deliverTimer = 2.0;
            a.g.rotation.y = Math.atan2(a.deliverTarget.g.position.x - a.g.position.x, a.deliverTarget.g.position.z - a.g.position.z);
            saySpeech(a, `Mình gửi bạn ${a.deliverDoc} nhé!`, 3.5, '#fbbf24');
          } else if (a.state === 'meeting_walk') {
            a.state = 'meeting_listen';
            if (a.emp.id === 1) saySpeech(a, 'Bắt đầu họp triển khai dự án mới tại Hội trường Lớn!', 4.2, '#fbbf24');
          } else if (a.state === 'breaking_walk') {
            a.state = 'breaking_rest';
          } else if (a.state === 'autonomous_walk') {
            a.state = 'autonomous_act';
            if (a.autonomousPeer && Math.random() < 0.7) {
              saySpeech(a.autonomousPeer, `Ok ${a.emp.name.split(' ').slice(-1)[0]}, ý tưởng này giữ chân người xem tốt đấy!`, 3.4, '#4ade80');
            }
          } else if (a.state === 'commuting_out') {
            if (a.commuteMode === 'car' || a.commuteMode === 'moto') {
              a.state = 'boarding_car';
              a.boardTimer = 1.9;
              a.g.rotation.y = Math.PI / 2;
              saySpeech(a, a.commuteMode === 'car' ? 'Mở cửa lên ô tô ra Cổng Ô tô Nhà xe phía sau về nhà!' : 'Lên xe máy chạy qua Cổng Xe máy Nhà xe phía sau về nhà!', 3.2, '#38bdf8');
            } else {
              a.state = 'at_home';
              a.shiftState = 'at_home';
              a.bagMesh.visible = false;
              a.g.visible = false;
              updateMiniStats();
            }
          } else {
            a.state = 'sitting';
            a.shiftState = 'working';
            a.bagMesh.visible = false;
            a.g.rotation.y = a.homeRot;
            a.torsoGroup.rotation.x = 0;
            const pool = DEPT_TASKS[a.room.id] || DEPT_TASKS.writing;
            a.taskText = pool[a.tasksDone % pool.length];
            updateMiniStats();
          }
        }
      } else {
        dir.normalize();
        const walkSpeed = a.state === 'commuting_in' || a.state === 'commuting_out' ? 3.5 : 3.1;
        // Cho phép nhân sự đi xuyên qua nhau mượt mà (chỉ tránh tường & đồ nội thất cố định)
        const avoid = computeObstacleAwareDir(a.g.position, dir.x, dir.z);
        const mLen = Math.hypot(avoid.x, avoid.z) || 1;
        a.g.position.x += (avoid.x / mLen) * dt * walkSpeed;
        a.g.position.y += dir.y * dt * walkSpeed;
        a.g.position.z += (avoid.z / mLen) * dt * walkSpeed;
        enforceWallCollision(a.g.position, getFloorLevelAtY(a.g.position.y), 0.28);
        if (Math.hypot(avoid.x, avoid.z) > 0.05) {
          a.g.rotation.y = lerpAngle(a.g.rotation.y, Math.atan2(avoid.x, avoid.z), Math.min(1, dt * 10));
        }
        a.walkPhase += dt * (walkSpeed * 3.0);
        const s = Math.sin(a.walkPhase);
        const c = Math.cos(a.walkPhase);
        a.bodyGroup.position.y = 0.09 + Math.abs(c) * 0.045;
        a.torsoGroup.rotation.x = 0.08;
        a.head.rotation.y = 0;
        a.head.rotation.x = -0.04;

        a.lLeg.rotation.x = s * 0.52;
        a.rLeg.rotation.x = -s * 0.52;
        a.lCalf.rotation.x = Math.max(0.05, -s * 0.65 + 0.2);
        a.rCalf.rotation.x = Math.max(0.05, s * 0.65 + 0.2);

        a.lArm.rotation.x = a.bagMesh.visible ? -0.15 : -s * 0.4;
        a.lForearm.rotation.x = a.bagMesh.visible ? -0.35 : (-0.28 - Math.max(0, s) * 0.25);
        if (a.docFolder.visible) {
          a.rArm.rotation.x = -0.35;
          a.rForearm.rotation.x = -0.88;
        } else {
          a.rArm.rotation.x = s * 0.4;
          a.rForearm.rotation.x = -0.28 - Math.max(0, -s) * 0.25;
        }
      }
    }

    if (a.state === 'waiting_elevator' && !elevatorCtrls.some(c => c.rider === a)) {
      const freeCtrl = elevatorCtrls.find(c => !c.rider);
      if (freeCtrl) {
        freeCtrl.rider = a;
        freeCtrl.targetY = a.g.position.y;
        a.g.position.x = freeCtrl.x;
        a.g.position.z = ELEV_Z;
      }
    }

  });

  // 8. Cập nhật gói dữ liệu 3D & giải phóng đầy đủ tài nguyên GPU
  for (let i = activeLines.length - 1; i >= 0; i--) {
    const l = activeLines[i];
    l.t = Math.min(1, l.t + dt * 0.85);
    l.life -= dt;
    l.curve.getPoint(l.t, _tmpCurvePt);
    l.packet.position.copy(_tmpCurvePt);
    l.halo.rotation.x = t * 5;
    l.halo.rotation.y = t * 3.5;

    for (let ti = 0; ti < l.trails.length; ti++) {
      const tr = l.trails[ti];
      const tt = Math.max(0, l.t - tr.offset);
      l.curve.getPoint(tt, _tmpCurvePt);
      tr.mesh.position.copy(_tmpCurvePt);
      if (l.life < 1.0) tr.mat.opacity = Math.max(0, l.life * 0.6);
    }

    if (l.life < 1.0) {
      const fade = Math.max(0, l.life);
      l.tubeMat.opacity = fade * 0.72;
      l.packetMat.opacity = fade;
      l.haloMat.opacity = fade;
    }
    if (l.life <= 0) {
      scene.remove(l.lineMesh);
      scene.remove(l.packet);
      l.lineMesh.geometry.dispose();
      l.tubeMat.dispose();
      l.packetMat.dispose();
      l.haloMat.dispose();
      l.trails.forEach(tr => {
        scene.remove(tr.mesh);
        tr.mat.dispose();
      });
      activeLines.splice(i, 1);
    }
  }

  if (!droneFlight.active) controls.update();
  animate._shadowTick = (animate._shadowTick || 0) + 1;
  if (animate._shadowTick % 12 === 0) renderer.shadowMap.needsUpdate = true;
  renderer.render(scene, camera);
  if (droneFlight.active) {
    droneTitles.render(renderer, droneFlight.elapsed);
    // Stop after the final black frame has been drawn.
    if (droneFlight.complete) stopDroneFlight();
  }
  _warmedUp3D = true;
}

animate();

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.0));
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// === PHIÊN LÀM VIỆC TRONG BỘ NHỚ & ĐỒNG BỘ SNAPSHOT CHO ZALO 17:30 ===
updateMiniStats();

function syncZaloLiveSnapshot() {
  try {
    fetch('/api/reports/live-snapshot', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        stories: STORIES.map(s => ({ id: s.id, title: s.title, genre: s.genre, stage: s.stage, status: s.status, qaScore: s.qaScore })),
        employees: EMPLOYEES.map(e => ({ id: e.id, name: e.name, role: e.role, kpiScore: e.kpiScore })),
        reportsLog: reportsLog.slice(0, 15),
        penaltiesLog: penaltiesLog.slice(0, 20),
        financeStats
      })
    }).catch(() => {});
  } catch {}
}
setTimeout(syncZaloLiveSnapshot, 1500);
setInterval(syncZaloLiveSnapshot, 20000);

let zaloAutoSentToday = false;

async function loadZaloReportConfig() {
  try {
    const r = await fetch('/api/reports/zalo-config');
    if (!r.ok) return;
    const cfg = await r.json();
    const tokEl = document.getElementById('ceoZaloBotToken');
    const cidEl = document.getElementById('ceoZaloChatId');
    const autoEl = document.getElementById('ceoAutoZalo');
    const statusEl = document.getElementById('zaloSendStatus');
    savedZaloChatId = cfg.chatId || '';
    if (cidEl) cidEl.value = savedZaloChatId;
    if (autoEl) autoEl.checked = Boolean(cfg.autoSend);
    if (tokEl && cfg.hasToken) tokEl.placeholder = 'Đã lưu Zalo Bot Token';
    if (statusEl && cfg.hasToken && cfg.chatId) statusEl.innerText = '✅ Đã sẵn sàng gửi qua Zalo Bot!';
  } catch {}
}

let zaloChatPollInterval = null;
let savedZaloChatId = '';

window.fetchZaloBotChatId = async () => {
  const botToken = document.getElementById('ceoZaloBotToken')?.value.trim() || '';
  const cidEl = document.getElementById('ceoZaloChatId');
  const statusEl = document.getElementById('zaloSendStatus');
  if (zaloChatPollInterval) { clearInterval(zaloChatPollInterval); zaloChatPollInterval = null; }
  if (botToken && !await window.saveZaloReportConfig()) return;
  if (statusEl) statusEl.innerText = '⏳ Đang lắng nghe tối đa 60 giây. Hãy nhắn một tin mới cho Bot trên Zalo.';
  try {
    const r = await fetch('/api/reports/zalo-get-chat-id', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ botToken })
    });
    const data = await r.json();
    if (!r.ok || !data.ok) {
      if (statusEl) statusEl.innerText = `❌ ${data.error || 'Không thể bắt đầu lấy Chat ID'}`;
      return;
    }
    let ticks = 0;
    zaloChatPollInterval = setInterval(async () => {
      ticks++;
      try {
        const cr = await fetch('/api/reports/zalo-config');
        const cfg = await cr.json();
        if (cfg.foundChatId && !cfg.polling) {
          clearInterval(zaloChatPollInterval);
          zaloChatPollInterval = null;
          if (cidEl) cidEl.value = cfg.foundChatId;
          savedZaloChatId = cfg.foundChatId;
          if (statusEl) statusEl.innerText = `✅ Đã lấy và lưu Chat ID: ${cfg.foundChatId}${cfg.senderName ? ` (${cfg.senderName})` : ''}`;
          showToast(`🤖 Đã lưu Chat ID: <b>${escapeHtml(cfg.foundChatId)}</b>`);
        } else if (!cfg.polling && cfg.pollError) {
          clearInterval(zaloChatPollInterval);
          zaloChatPollInterval = null;
          if (statusEl) statusEl.innerText = `❌ ${cfg.pollError}`;
        } else if (ticks > 45) {
          clearInterval(zaloChatPollInterval);
          zaloChatPollInterval = null;
        }
      } catch {}
    }, 1500);
  } catch {
    if (statusEl) statusEl.innerText = '❌ Lỗi kết nối server khi lấy Chat ID.';
  }
};

window.saveZaloReportConfig = async () => {
  const botToken = document.getElementById('ceoZaloBotToken')?.value.trim() || '';
  const chatId = document.getElementById('ceoZaloChatId')?.value.trim() || '';
  const autoSend = Boolean(document.getElementById('ceoAutoZalo')?.checked);
  const statusEl = document.getElementById('zaloSendStatus');
  try {
    const r = await fetch('/api/reports/zalo-config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ botToken, chatId, autoSend, tokenPin: document.getElementById('ceoZaloTokenPin')?.value || '' })
    });
    const data = await r.json();
    if (r.ok && data.ok) {
      savedZaloChatId = chatId;
      document.getElementById('ceoZaloBotToken').value = '';
      document.getElementById('ceoZaloTokenPin').value = '';
      if (statusEl) statusEl.innerText = '✅ Đã lưu cấu hình Zalo Bot!';
      showToast('💾 Đã lưu cấu hình Zalo Bot!');
      return true;
    } else if (statusEl) {
      statusEl.innerText = `❌ ${data.error || 'Không lưu được cấu hình Zalo Bot'}`;
    }
  } catch {
    if (statusEl) statusEl.innerText = '❌ Lỗi kết nối server khi lưu cấu hình Zalo Bot.';
  }
  return false;
};

window.sendDailyReportZalo = async (isAuto = false) => {
  const statusEl = document.getElementById('zaloSendStatus');
  if (statusEl && !isAuto) statusEl.innerText = '⏳ Đang gửi báo cáo qua Zalo Bot...';
  const chatId = document.getElementById('ceoZaloChatId')?.value.trim() || '';
  const botToken = document.getElementById('ceoZaloBotToken')?.value.trim() || '';
  if ((botToken || chatId !== savedZaloChatId) && !await window.saveZaloReportConfig()) return;
  try {
    const cleanStories = STORIES.map(s => ({
      id: s.id, title: s.title, genre: s.genre, stage: s.stage, status: s.status, qaScore: s.qaScore
    }));
    const cleanEmployees = EMPLOYEES.map(e => ({
      id: e.id, name: e.name, role: e.role, kpiScore: e.kpiScore
    }));
    const r = await fetch('/api/reports/send-zalo', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        stories: cleanStories,
        employees: cleanEmployees,
        reportsLog: reportsLog.slice(0, 15),
        penaltiesLog: penaltiesLog.slice(0, 20),
        financeStats
      })
    });
    const raw = await r.text();
    let data = null;
    try { data = JSON.parse(raw); } catch {}
    if (!data) {
      throw new Error(r.status === 404
        ? 'Server chưa có API Zalo Bot (hãy chép đè server.js mới và khởi động lại node server.js)'
        : `Phản hồi không hợp lệ (HTTP ${r.status})`);
    }
    if (r.ok && data.ok) {
      if (statusEl) statusEl.innerText = `✅ Đã gửi Zalo Bot tới ${data.sentTo} lúc ${data.sentAt}`;
      if (typeof addReport === 'function') addReport('Thư ký & Phòng Tài chính', 'Phòng Tài chính & Kế toán', `Đã gửi báo cáo cuối ngày qua Zalo Bot tới ${data.sentTo}`, 'info');
      if (!isAuto) showToast(`🤖 Đã gửi báo cáo cuối ngày qua Zalo Bot!`);
    } else if (!isAuto && statusEl) {
      statusEl.innerText = `❌ ${data.error || 'Gửi Zalo Bot thất bại'}`;
    }
  } catch (e) {
    if (!isAuto && statusEl) statusEl.innerText = `❌ ${e?.message || 'Không kết nối được server gửi Zalo Bot.'}`;
  }
};

setTimeout(() => { loadZaloReportConfig(); }, 900);
// =========================================================================
// 11. TỰ ĐỘNG XÉT DUYỆT CV & TUYỂN DỤNG ĐỊNH KỲ BỞI PHÒNG NHÂN SỰ (VŨ HẢI YẾN)
// =========================================================================
setInterval(() => {
  if (typeof isNight !== 'undefined' && isNight) return;
  if (CV_APPLICANTS.filter(c => c.status === 'pending').length < 4) {
    generateNewCVApplicant(false);
  }
  if (autoHireCVEnabled) {
    const strongCV = CV_APPLICANTS.find(c => c.status === 'pending' && c.aiScore >= 80 && getFreeDeskSlot(c.roomId) !== -1);
    if (strongCV && EMPLOYEES.length < 80) {
      const hrHead = agentMap[24];
      if (hrHead) saySpeech(hrHead, `Duyệt CV ${strongCV.name} (${strongCV.aiScore}đ) vào ${strongCV.roomName}!`, 4.2, '#c084fc');
      hireApplicant(strongCV.id, true);
    }
  }
}, 24000);

// === HIỆU ỨNG MA THUẬT BONG BÓNG NƯỚC & CỬA SỔ CHUI RA TỪ NÚT BẤM ===
document.addEventListener('click', (ev) => {
  const btn = ev.target?.closest?.('.btn');
  if (!btn) return;
  const rect = btn.getBoundingClientRect();
  const cx = Math.round(rect.left + rect.width / 2);
  const cy = Math.round(rect.top + rect.height / 2);
  document.documentElement.style.setProperty('--magic-origin-x', `${cx}px`);
  document.documentElement.style.setProperty('--magic-origin-y', `${cy}px`);

  btn.classList.remove('is-bubble-pop');
  void btn.offsetWidth;
  btn.classList.add('is-bubble-pop');

  const ripple = document.createElement('span');
  ripple.className = 'btn-bubble-ripple';
  const size = Math.max(rect.width, rect.height, 36);
  ripple.style.width = `${size}px`;
  ripple.style.height = `${size}px`;
  ripple.style.left = `${ev.clientX ? ev.clientX - rect.left : rect.width / 2}px`;
  ripple.style.top = `${ev.clientY ? ev.clientY - rect.top : rect.height / 2}px`;
  btn.appendChild(ripple);
  setTimeout(() => ripple.remove(), 580);
});
// Đồng hồ thời gian thực của studio.
const studioClock = document.getElementById('realClock');
const clockFormat = new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
function updateStudioClock() {
  if (studioClock) { studioClock.textContent = clockFormat.format(new Date()); studioClock.dateTime = new Date().toISOString(); }
}
updateStudioClock();
setInterval(updateStudioClock, 1000);

document.getElementById('videoSpeedMode')?.addEventListener('change', () => {
  const video = document.getElementById('nativeStoryVideo');
  if (video) video.playbackRate = getTheaterPlaybackRate();
});


async function rebuildStoryVideo(id) {
  try {
    const response = await fetch('/api/agent/rebuild-video', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ storyId: id })
    });
    const data = await response.json();
    if (!response.ok || !data.ok) throw new Error(data.error || 'Không thể dựng lại');
    const story = STORIES.find(s => s.id === id);
    if (story) story.renderRebuildStatus = 'running';
    renderStories();
  } catch (error) {
    alert(error.message);
  }
}

window.applyEnvironment = () => {
  const weather = document.getElementById('envWeather').value;
  const mode = document.getElementById('envTime').value;
  const hour = document.getElementById('envHour').value || '12:00';
  if (!['auto','sunny','windy','rain','snow'].includes(weather)) return;
  weatherMode = weather;
  realTimeClockEnabled = mode === 'auto';
  const [h,m] = hour.split(':').map(Number);
  fixedEnvironmentHour = mode === 'auto' ? null : mode === 'day' ? 12 : mode === 'night' ? 20 : h + m/60;
  simHour = realTimeClockEnabled ? getRealHourNow() : fixedEnvironmentHour;
  prevSimHour = simHour;
  isNight = simHour >= 18 || simHour < 6.5;
  syncTimeButtonUI();
  try { localStorage.setItem('studioEnvironment', JSON.stringify({weather, mode, hour})); } catch {}
  document.getElementById('environmentSettings').close();
};
function restoreEnvironmentSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem('studioEnvironment') || 'null');
    if (!saved) return;
    document.getElementById('envWeather').value = saved.weather;
    document.getElementById('envTime').value = saved.mode;
    document.getElementById('envHour').value = saved.hour;
    window.applyEnvironment();
  } catch {}
}
restoreEnvironmentSettings();

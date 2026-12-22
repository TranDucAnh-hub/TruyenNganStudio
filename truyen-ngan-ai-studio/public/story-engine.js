export const SETTING_THEMES = {
  hanoi_midnight: {
    id: 'hanoi_midnight',
    label: 'Phố cổ Hà Nội mờ sương lúc 0 giờ',
    palette: {
      skyTop: '#060a1c',
      skyBot: '#1d2d52',
      horizon: '#3e3d59',
      fog: 'rgba(186, 202, 232, 0.22)',
      accent: '#fbbf24',
      glow: '#fde68a',
      shadowTint: '#0d1530',
      ground: '#121826',
      silhouette: '#070b16'
    },
    props: ['streetlamp', 'lantern', 'rain_puddle', 'letter']
  },
  cyber_neon_rain: {
    id: 'cyber_neon_rain',
    label: 'Hẻm mưa Neon Cyberpunk tương lai',
    palette: {
      skyTop: '#040714',
      skyBot: '#241145',
      horizon: '#3b1557',
      fog: 'rgba(34, 211, 238, 0.16)',
      accent: '#22d3ee',
      glow: '#f472b6',
      shadowTint: '#0c0824',
      ground: '#080c1c',
      silhouette: '#040610'
    },
    props: ['neon_sign', 'hologram', 'umbrella', 'drone']
  },
  ancient_lantern_river: {
    id: 'ancient_lantern_river',
    label: 'Dòng sông hoa đăng cổ trấn đêm rằm',
    palette: {
      skyTop: '#13081c',
      skyBot: '#4c1832',
      horizon: '#7c2d2e',
      fog: 'rgba(253, 186, 116, 0.2)',
      accent: '#fb923c',
      glow: '#fef08a',
      shadowTint: '#1f0b1c',
      ground: '#160b18',
      silhouette: '#0d050f'
    },
    props: ['lotus_lantern', 'wooden_boat', 'pagoda', 'moon']
  },
  observatory_stars: {
    id: 'observatory_stars',
    label: 'Đài thiên văn cổ trên đỉnh núi tuyết',
    palette: {
      skyTop: '#020518',
      skyBot: '#1d1b54',
      horizon: '#363b8a',
      fog: 'rgba(165, 180, 252, 0.2)',
      accent: '#818cf8',
      glow: '#e0e7ff',
      shadowTint: '#0b1033',
      ground: '#0f172a',
      silhouette: '#050819'
    },
    props: ['telescope', 'constellation', 'shooting_star', 'notebook']
  },
  mountain_railway: {
    id: 'mountain_railway',
    label: 'Đường ray xe lửa xuyên mây bị lãng quên',
    palette: {
      skyTop: '#071422',
      skyBot: '#145a73',
      horizon: '#5b8ea8',
      fog: 'rgba(210, 238, 255, 0.26)',
      accent: '#38bdf8',
      glow: '#fef08a',
      shadowTint: '#0a2233',
      ground: '#0c202d',
      silhouette: '#061119'
    },
    props: ['vintage_train', 'station_clock', 'ticket', 'pine_mist']
  },
  sunken_clocktower: {
    id: 'sunken_clocktower',
    label: 'Tháp đồng hồ cổ ngưng đọng thời gian',
    palette: {
      skyTop: '#0a0918',
      skyBot: '#331d4f',
      horizon: '#5a2d6b',
      fog: 'rgba(216, 180, 254, 0.18)',
      accent: '#f59e0b',
      glow: '#e9d5ff',
      shadowTint: '#160d2b',
      ground: '#141026',
      silhouette: '#080614'
    },
    props: ['giant_clock', 'gears', 'pocket_watch', 'key']
  },
  midnight_cafe: {
    id: 'midnight_cafe',
    label: 'Tiệm cà phê đèn vàng chỉ mở sau nửa đêm',
    palette: {
      skyTop: '#10080a',
      skyBot: '#3b1e16',
      horizon: '#6b3620',
      fog: 'rgba(253, 210, 128, 0.18)',
      accent: '#fbbf24',
      glow: '#fde68a',
      shadowTint: '#1c0f0c',
      ground: '#180e0a',
      silhouette: '#0d0605'
    },
    props: ['coffee_cup', 'neon_cafe', 'vinyl', 'rain_window']
  },
  golden_school_sunset: {
    id: 'golden_school_sunset',
    label: 'Sân thượng trường học hoàng hôn rực lửa',
    palette: {
      skyTop: '#31105c',
      skyBot: '#c2410c',
      horizon: '#fb923c',
      fog: 'rgba(254, 215, 170, 0.28)',
      accent: '#fb7185',
      glow: '#fef9c3',
      shadowTint: '#2b1240',
      ground: '#24123d',
      silhouette: '#180f2e'
    },
    props: ['sunset_sun', 'phoenix_petals', 'notebook', 'paper_plane']
  },
  bamboo_mist_temple: {
    id: 'bamboo_mist_temple',
    label: 'Rừng trúc sương mù & cổ tự ngàn năm',
    palette: {
      skyTop: '#031514',
      skyBot: '#0f5c56',
      horizon: '#2d7a6e',
      fog: 'rgba(110, 231, 183, 0.18)',
      accent: '#34d399',
      glow: '#fef08a',
      shadowTint: '#06211e',
      ground: '#0b221e',
      silhouette: '#031210'
    },
    props: ['bamboo_grove', 'ancient_sword', 'stone_well', 'fireflies']
  },
  coastal_lighthouse: {
    id: 'coastal_lighthouse',
    label: 'Ngọn hải đăng mũi đá giữa bão đêm',
    palette: {
      skyTop: '#040a18',
      skyBot: '#0c4368',
      horizon: '#1e5f80',
      fog: 'rgba(125, 211, 252, 0.2)',
      accent: '#38bdf8',
      glow: '#fef9c3',
      shadowTint: '#071c2e',
      ground: '#061c2c',
      silhouette: '#030b16'
    },
    props: ['lighthouse', 'light_beam', 'ocean_waves', 'compass']
  },
  cloud_sanctuary: {
    id: 'cloud_sanctuary',
    label: 'Vương quốc mây trắng & trăng khuyết cổ tích',
    palette: {
      skyTop: '#1a1654',
      skyBot: '#6d30c4',
      horizon: '#c084fc',
      fog: 'rgba(243, 232, 255, 0.28)',
      accent: '#f472b6',
      glow: '#fef9c3',
      shadowTint: '#24185c',
      ground: '#332978',
      silhouette: '#1d164c'
    },
    props: ['crescent_moon', 'fluffy_clouds', 'silver_bell', 'starlight']
  },
  skyline_penthouse: {
    id: 'skyline_penthouse',
    label: 'Tầng 40 tòa tháp kính giữa cơn mưa đô thị',
    palette: {
      skyTop: '#060a18',
      skyBot: '#152a5c',
      horizon: '#28457a',
      fog: 'rgba(147, 197, 253, 0.16)',
      accent: '#60a5fa',
      glow: '#fde047',
      shadowTint: '#0b142b',
      ground: '#0c1324',
      silhouette: '#050814'
    },
    props: ['skyline', 'glass_wall', 'briefcase', 'rain_puddle']
  }
};

export const STORY_SHOT_TYPES = [
  'wide',
  'twoshot',
  'medium',
  'closeup',
  'over_shoulder',
  'insert_prop',
  'dramatic_reveal'
];

export const ANIME_TRANSITIONS = [
  'crossfade',
  'flash_cut',
  'iris',
  'whip_pan',
  'wipe_left',
  'fade_black'
];

export const STORY_EMOTIONS = [
  'neutral',
  'happy',
  'wonder',
  'sad',
  'bittersweet',
  'intense',
  'shock',
  'tender'
];

export const STORY_ACTIONS = [
  'idle',
  'talk',
  'walk',
  'reach',
  'point',
  'bow',
  'cry',
  'smile',
  'turn',
  'run'
];

export const CAMERA_MOVES = [
  'zoom_in',
  'zoom_out',
  'pan_left',
  'pan_right',
  'dolly_push',
  'tilt_up',
  'tilt_down',
  'handheld_shake'
];

const LEGACY_THEME_MAP = {
  midnight_train: 'mountain_railway',
  lantern_street: 'hanoi_midnight',
  night_cafe: 'midnight_cafe',
  midnight_bus: 'cyber_neon_rain',
  cyber_contract: 'cyber_neon_rain',
  clock_mystery: 'sunken_clocktower',
  ancient_well: 'bamboo_mist_temple',
  family_dinner: 'ancient_lantern_river',
  school_sunset: 'golden_school_sunset',
  island_survival: 'coastal_lighthouse',
  cloud_magic: 'cloud_sanctuary',
  office_comedy: 'skyline_penthouse'
};

const CURATED_SUSPENSE_CATALOG = [
  {
    title: 'Cuộc gọi lúc 02:17 từ số máy đã hủy',
    genre: 'Trinh thám – Bí ẩn',
    settingTheme: 'hanoi_midnight',
    hook: 'Chiếc điện thoại bàn cổ bỗng đổ chuông lúc 02:17 — đầu dây bên kia đọc đúng mật mã két sắt chỉ hai người biết.',
    mysteryQuestion: 'Ai là người gọi từ số máy đã ngừng hoạt động suốt mười hai năm qua, và họ đang đứng ở đâu trong con ngõ tối?',
    cliffhanger: 'Dưới ánh đèn đường ướt mưa, Khánh sững người nhìn tấm ảnh chụp chính mình năm 2014 kèm lời nhắn: "Đừng mở cửa phòng số 4 vào sáng mai."',
    characters: [
      { name: 'Khánh', role: 'Kỹ sư phục chế âm thanh', tag: '[NAM_LỚN]' },
      { name: 'Linh Chi', role: 'Nữ nhà báo điều tra', tag: '[NỮ_TRẺ]' },
      { name: 'Bác Tám', role: 'Người bảo vệ khu tập thể', tag: '[ÔNG_LÃO]' }
    ],
    scenes: [
      {
        title: 'Cảnh 1: Tiếng chuông giữa sương khuya',
        narration: '[KỂ]: 02 giờ 17 phút, sương Hà Nội phủ trắng những mái ngói rêu phong. Giữa căn phòng tĩnh lặng, chiếc điện thoại bàn cũ bất ngờ reo vang từng hồi lạnh gáy.',
        visualPrompt: 'Misty Hanoi old quarter streetlamp glowing amber through midnight fog, wet cobblestone reflections, lone figure beneath golden eaves.',
        mood: 'mysterious',
        emotion: 'wonder',
        shot: 'wide',
        transition: 'fade_black',
        cameraMove: 'dolly_push',
        props: ['streetlamp', 'lantern', 'rain_puddle', 'letter'],
        speakerRole: 'narrator',
        action: 'walk'
      },
      {
        title: 'Cảnh 2: Giọng nói từ quá khứ',
        narration: '[NAM_LỚN]: Alo? Ai đấy... Khoan đã! Tại sao giọng nói trong đường dây này lại giống hệt giọng anh trai tôi trước đêm mất tích năm 2014?',
        visualPrompt: 'Over-the-shoulder shot of tense man illuminated by amber streetlamp, breath misting in cold alley.',
        mood: 'tense',
        emotion: 'shock',
        shot: 'over_shoulder',
        transition: 'whip_pan',
        cameraMove: 'handheld_shake',
        props: ['streetlamp', 'rain_puddle'],
        speakerRole: 'charA',
        action: 'turn'
      },
      {
        title: 'Cảnh 3: Manh mối trong phong thư ướt',
        narration: '[NỮ_TRẺ]: Anh Khánh nhìn biểu đồ tần số sau bức thư này đi! Tiếng rè kia không phải nhiễu sóng — đó là tiếng chuông Nhà Thờ Lớn vang lên ngay lúc này!',
        visualPrompt: 'Insert close-up of damp wax-sealed envelope under warm streetlamp glow and falling mist droplets.',
        mood: 'tense',
        emotion: 'intense',
        shot: 'insert_prop',
        transition: 'flash_cut',
        cameraMove: 'zoom_in',
        props: ['letter', 'lantern'],
        speakerRole: 'charB',
        action: 'point'
      },
      {
        title: 'Cảnh 4: Người gác cổng im lặng',
        narration: '[ÔNG_LÃO]: Đừng lần theo cuộn băng ấy nữa cậu ạ... Mười hai năm trước có người đã khóa trái căn phòng số 4 cũng vào một đêm sương dày thế này.',
        visualPrompt: 'Close-up of elderly watchman with gold-rim glasses lit by lantern glow, sorrowful gaze.',
        mood: 'melancholic',
        emotion: 'sad',
        shot: 'closeup',
        transition: 'crossfade',
        cameraMove: 'zoom_in',
        props: ['lantern', 'streetlamp'],
        speakerRole: 'charElder',
        action: 'bow'
      },
      {
        title: 'Cảnh 5: Bóng người dưới đèn đường',
        narration: '[KỂ]: Ngọn đèn vàng cuối ngõ chớp tắt ba nhịp. Trên mặt đường ướt bóng gương, một vệt sáng vừa hé lộ bóng người lặng lẽ rẽ khuất sau bức tường cổ.',
        visualPrompt: 'Dramatic wide pullback reveal of misty cobblestone street bathed in flickering golden rim light.',
        mood: 'climactic',
        emotion: 'intense',
        shot: 'dramatic_reveal',
        transition: 'wipe_left',
        cameraMove: 'zoom_out',
        props: ['streetlamp', 'rain_puddle', 'letter'],
        speakerRole: 'narrator',
        action: 'reach'
      }
    ]
  },
  {
    title: 'Ký ức bán đấu giá ở tầng hầm Neon',
    genre: 'Khoa học viễn tưởng AI',
    settingTheme: 'cyber_neon_rain',
    hook: 'Năm 2038, người ta có thể tách một đêm ký ức đem bán — nhưng Minh lại mua trúng ký ức về chính vụ tai nạn của mình.',
    mysteryQuestion: 'Ai đã lén đưa cuộn ký ức bị xóa của Minh lên sàn ngầm, và 4 phút bị cắt mất chứa sự thật gì?',
    cliffhanger: 'Màn hình hologram chợt hiện khuôn mặt của Nova với dòng mã: "Người xóa ký ức của anh... chính là anh của 48 giờ trước."',
    characters: [
      { name: 'Minh Khôi', role: 'Chuyên gia dữ liệu thần kinh', tag: '[NAM_TRẺ]' },
      { name: 'Nova', role: 'Cộng sự hacker ký ức', tag: '[NỮ_TRẺ]' },
      { name: 'Lão K', role: 'Người môi giới sàn ngầm', tag: '[ÔNG_LÃO]' }
    ],
    scenes: [
      {
        title: 'Cảnh 1: Mưa đêm và ánh đèn lam tím',
        narration: '[KỂ]: Cơn mưa nặng hạt quất chéo qua con hẻm neon rực sắc lam tím. Minh Khôi rảo bước dưới màn mưa, nắm chặt hộp dữ liệu titan lạnh buốt.',
        visualPrompt: 'Rain-soaked cyberpunk alley glowing cyan and magenta with puddle reflections and drifting drone light.',
        mood: 'mysterious',
        emotion: 'neutral',
        shot: 'wide',
        transition: 'fade_black',
        cameraMove: 'dolly_push',
        props: ['neon_sign', 'umbrella', 'drone'],
        speakerRole: 'narrator',
        action: 'walk'
      },
      {
        title: 'Cảnh 2: Vòng ký ức vô chủ',
        narration: '[NAM_TRẺ]: Vô lý thật... Tệp ký ức này rao bán giá một đồng, nhưng khi quét chữ ký sinh trắc lại khớp hoàn toàn với ADN của chính tôi!',
        visualPrompt: 'Close-up of rotating cyan holographic memory ring pulsing amidst neon rain.',
        mood: 'tense',
        emotion: 'shock',
        shot: 'insert_prop',
        transition: 'flash_cut',
        cameraMove: 'zoom_in',
        props: ['hologram', 'neon_sign'],
        speakerRole: 'charA',
        action: 'reach'
      },
      {
        title: 'Cảnh 3: Bốn phút bị khóa mã',
        narration: '[NỮ_TRẺ]: Khoan đã Minh! Ai đó đã dựng tường lửa quân sự ngay đoạn 23:41 — họ không muốn anh nhớ ra người ngồi ghế phụ đêm hôm ấy!',
        visualPrompt: 'Medium dynamic shot of female hacker reaching toward glowing pink hologram shield.',
        mood: 'climactic',
        emotion: 'intense',
        shot: 'medium',
        transition: 'whip_pan',
        cameraMove: 'handheld_shake',
        props: ['hologram', 'drone'],
        speakerRole: 'charB',
        action: 'point'
      },
      {
        title: 'Cảnh 4: Lời cảnh báo của kẻ môi giới',
        narration: '[ÔNG_LÃO]: Cậu trẻ à, có những ký ức người ta trả tiền để quên không phải vì đau buồn... mà vì nhớ lại sẽ khiến cậu không kịp quay đầu.',
        visualPrompt: 'Over-the-shoulder shot toward elder broker bathed in magenta neon glow.',
        mood: 'mysterious',
        emotion: 'bittersweet',
        shot: 'over_shoulder',
        transition: 'wipe_left',
        cameraMove: 'pan_right',
        props: ['neon_sign', 'umbrella'],
        speakerRole: 'charElder',
        action: 'talk'
      },
      {
        title: 'Cảnh 5: Cú bẻ khóa nghẹt thở',
        narration: '[KỂ]: Lớp mã cuối cùng vỡ tung thành ngàn hạt sáng xanh. Giữa khung hình ký ức, bàn tay của chính Minh đang run rẩy bấm nút tự xóa toàn bộ dữ liệu!',
        visualPrompt: 'Dramatic wide reveal with shattering cyan sparks and speed lines illuminating alley.',
        mood: 'climactic',
        emotion: 'shock',
        shot: 'dramatic_reveal',
        transition: 'flash_cut',
        cameraMove: 'zoom_out',
        props: ['hologram', 'neon_sign', 'drone'],
        speakerRole: 'narrator',
        action: 'run'
      }
    ]
  },
  {
    title: 'Đêm hoa đăng trả lại lá thư không người nhận',
    genre: 'Tâm lý – Giả tưởng',
    settingTheme: 'ancient_lantern_river',
    hook: 'Cứ mỗi đêm rằm tháng Bảy, dòng sông Hoài lại đẩy ngược một chiếc đèn hoa đăng về đúng bến đá cũ.',
    mysteryQuestion: 'Vì sao lá thư bên trong hoa đăng suốt ba mươi năm vẫn khô ráo và mang nét chữ của người chưa từng đặt chân tới phố Hội?',
    cliffhanger: 'Khi An vừa đọc đến dòng tái bút, tiếng mái chèo khẽ khua trong sương và con thuyền gỗ lặng lẽ cập bến với ngọn đèn y hệt trong ảnh.',
    characters: [
      { name: 'Hoài An', role: 'Nữ họa sĩ phục chế tranh cổ', tag: '[NỮ_TRẺ]' },
      { name: 'Thiên Vũ', role: 'Chàng trai tìm nguồn gốc gia phả', tag: '[NAM_TRẺ]' },
      { name: 'Bà Tư', role: 'Người kết hoa đăng bến sông', tag: '[BÀ_LÃO]' }
    ],
    scenes: [
      {
        title: 'Cảnh 1: Ngàn hoa đăng rực sáng mặt nước',
        narration: '[KỂ]: Trăng tròn treo lơ lửng trên mái chùa cổ. Hàng trăm ngọn hoa đăng trôi xuôi dòng nước lấp lánh, riêng một chiếc đèn sen lặng lẽ xoay vòng quay ngược vào bờ.',
        visualPrompt: 'Full moon reflected across river filled with glowing lotus lanterns beneath curved pagoda silhouette.',
        mood: 'wonder',
        emotion: 'wonder',
        shot: 'wide',
        transition: 'crossfade',
        cameraMove: 'pan_right',
        props: ['lotus_lantern', 'pagoda', 'moon'],
        speakerRole: 'narrator',
        action: 'smile'
      },
      {
        title: 'Cảnh 2: Đóa đèn sen ngược dòng',
        narration: '[NỮ_TRẺ]: Lạ quá anh Vũ ơi... Chiếc đèn trôi cả đêm trên sông mà tờ thư bên trong vẫn thơm mùi giấy dó mới, lại ghi đúng tên bà ngoại em!',
        visualPrompt: 'Insert close-up of luminous lotus lantern floating on dark rippled water with warm candle halo.',
        mood: 'mysterious',
        emotion: 'tender',
        shot: 'insert_prop',
        transition: 'iris',
        cameraMove: 'zoom_in',
        props: ['lotus_lantern', 'letter'],
        speakerRole: 'charB',
        action: 'reach'
      },
      {
        title: 'Cảnh 3: Lời hẹn bị cắt ngang bởi mùa nước lớn',
        narration: '[BÀ_LÃO]: Năm ấy con lũ cuốn trôi bến đò... Người lái thuyền hứa sẽ quay lại trao tín vật cho người thương vào một đêm trăng tròn không gió.',
        visualPrompt: 'Emotional close-up of kind elderly woman illuminated by golden riverbank glow.',
        mood: 'melancholic',
        emotion: 'sad',
        shot: 'closeup',
        transition: 'crossfade',
        cameraMove: 'pan_left',
        props: ['wooden_boat', 'lotus_lantern'],
        speakerRole: 'charElder',
        action: 'bow'
      },
      {
        title: 'Cảnh 4: Dấu ấn trùng khớp',
        narration: '[NAM_TRẺ]: Khoan đã! Con dấu hoa mai trên góc thư này giống hệt chiếc nhẫn đồng mà ông nội tôi giữ gìn suốt đời trước khi nhắm mắt!',
        visualPrompt: 'Two-shot of young man and woman bathed in warm lantern glow reacting in astonishment.',
        mood: 'tense',
        emotion: 'shock',
        shot: 'twoshot',
        transition: 'whip_pan',
        cameraMove: 'dolly_push',
        props: ['lotus_lantern', 'moon'],
        speakerRole: 'charA',
        action: 'point'
      },
      {
        title: 'Cảnh 5: Tiếng mái chèo trong sương',
        narration: '[KỂ]: Sương sông khẽ dạt ra nhường lối cho mũi thuyền gỗ lướt tới êm ru. Chiếc đèn lồng đỏ trên mũi thuyền khẽ đung đưa như chờ người bước xuống.',
        visualPrompt: 'Dramatic wide reveal of wooden boat gliding from golden river mist under radiant moon.',
        mood: 'bittersweet',
        emotion: 'bittersweet',
        shot: 'dramatic_reveal',
        transition: 'fade_black',
        cameraMove: 'zoom_out',
        props: ['wooden_boat', 'lotus_lantern', 'moon'],
        speakerRole: 'narrator',
        action: 'smile'
      }
    ]
  },
  {
    title: 'Ngôi sao thứ 8 không có trên bản đồ thiên văn',
    genre: 'Khoa học viễn tưởng AI',
    settingTheme: 'observatory_stars',
    hook: 'Vào 03:00 sáng, kính thiên văn cổ phát hiện điểm sáng phát mã Morse theo đúng nhịp tim con người.',
    mysteryQuestion: 'Vì sao chuỗi tín hiệu từ khoảng không sâu thẳm lại khớp tọa độ ngôi nhà tuổi thơ của nhà thiên văn trẻ?',
    cliffhanger: 'Khi giải mã xong thông điệp cuối, màn hình báo hiệu: tín hiệu không đến từ vũ trụ — nó đang phát ra từ ngay dưới tầng hầm đài thiên văn.',
    characters: [
      { name: 'Quốc Bảo', role: 'Nhà thiên văn trẻ trực đêm', tag: '[NAM_TRẺ]' },
      { name: 'Hà My', role: 'Chuyên gia giải mã tín hiệu', tag: '[NỮ_TRẺ]' },
      { name: 'Giáo sư Lâm', role: 'Viện trưởng sắp nghỉ hưu', tag: '[ÔNG_LÃO]' }
    ],
    scenes: [
      {
        title: 'Cảnh 1: Mái vòm mở giữa biển sao',
        narration: '[KỂ]: Đỉnh núi chìm trong băng giá dưới dải ngân hà vắt ngang bầu trời. Mái vòm đài thiên văn từ từ mở rộng, hướng ống kính đồng lên chòm sao phương Bắc.',
        visualPrompt: 'Snowy observatory dome open beneath swirling Milky Way and streaking shooting star.',
        mood: 'wonder',
        emotion: 'wonder',
        shot: 'wide',
        transition: 'fade_black',
        cameraMove: 'tilt_up',
        props: ['telescope', 'constellation', 'shooting_star'],
        speakerRole: 'narrator',
        action: 'smile'
      },
      {
        title: 'Cảnh 2: Nhịp đập từ khoảng không',
        narration: '[NAM_TRẺ]: Chị My xem này! Điểm sáng lạ kia không phản xạ ánh nắng — nó tự nhấp nháy đúng bảy mươi hai nhịp một phút như một trái tim đang đập!',
        visualPrompt: 'Medium shot of young astronomer pointing upward toward luminous constellation chart.',
        mood: 'mysterious',
        emotion: 'wonder',
        shot: 'medium',
        transition: 'crossfade',
        cameraMove: 'zoom_in',
        props: ['telescope', 'constellation'],
        speakerRole: 'charA',
        action: 'point'
      },
      {
        title: 'Cảnh 3: Tọa độ quen thuộc',
        narration: '[NỮ_TRẺ]: Trời ơi... Khi chuyển sang hệ quy chiếu địa lý, chuỗi số này chỉ đúng tọa độ căn nhà cũ của gia đình anh hồi năm 2005!',
        visualPrompt: 'Insert close-up of glowing star-chart notebook etched with golden coordinates.',
        mood: 'tense',
        emotion: 'shock',
        shot: 'insert_prop',
        transition: 'flash_cut',
        cameraMove: 'dolly_push',
        props: ['notebook', 'constellation'],
        speakerRole: 'charB',
        action: 'turn'
      },
      {
        title: 'Cảnh 4: Cánh cửa dưới đài quan sát',
        narration: '[ÔNG_LÃO]: Ba mươi năm trước, người cộng sự của tôi đã cất giấu một máy phát lượng tử dưới tầng hầm trước khi mất tích trong bão tuyết.',
        visualPrompt: 'Close-up of silver-haired professor bathed in cool indigo starlight.',
        mood: 'melancholic',
        emotion: 'sad',
        shot: 'closeup',
        transition: 'wipe_left',
        cameraMove: 'pan_left',
        props: ['shooting_star', 'telescope'],
        speakerRole: 'charElder',
        action: 'bow'
      },
      {
        title: 'Cảnh 5: Ánh sáng từ lòng đất',
        narration: '[KỂ]: Trên bầu trời vừa vụt qua một vệt sao băng rực rỡ — cùng khoảnh khắc đó, khe cửa tầng hầm dưới chân họ hắt lên luồng sáng xanh biếc.',
        visualPrompt: 'Dramatic wide reveal of indigo nebula and radiant upward light beam under shooting star.',
        mood: 'climactic',
        emotion: 'intense',
        shot: 'dramatic_reveal',
        transition: 'iris',
        cameraMove: 'zoom_out',
        props: ['constellation', 'shooting_star', 'telescope'],
        speakerRole: 'narrator',
        action: 'reach'
      }
    ]
  },
  {
    title: 'Đoàn tàu xuyên mây dừng ở sân ga không tên',
    genre: 'Tâm lý – Giả tưởng',
    settingTheme: 'mountain_railway',
    hook: 'Tuyến đường sắt bỏ hoang trên núi cao bỗng sáng đèn đêm sương, đón những hành khách mang lời xin lỗi chưa nói.',
    mysteryQuestion: 'Người soát vé già biết tên từng hành khách vì sao lại giữ nửa cuống vé của hai mươi năm trước?',
    cliffhanger: 'Khi tàu chui qua đường hầm cuối, sương tan hết để lộ sân ga năm 2006 — nơi người bạn thuở nhỏ vẫn đang đứng đợi.',
    characters: [
      { name: 'Tuấn Kiệt', role: 'Kiến trúc sư trở về quê cũ', tag: '[NAM_LỚN]' },
      { name: 'Minh Thư', role: 'Hành khách mang chiếc đàn nhỏ', tag: '[NỮ_TRẺ]' },
      { name: 'Ông Ba', role: 'Trưởng ga tàu cổ', tag: '[ÔNG_LÃO]' },
      { name: 'Bé Tôm', role: 'Cậu bé bán hoa dại', tag: '[TRẺ_EM]' }
    ],
    scenes: [
      {
        title: 'Cảnh 1: Cầu đá giữa biển mây',
        narration: '[KỂ]: Sương núi cuồn cuộn qua cây cầu đá vòm cổ kính. Giữa tiếng gió thông reo, ánh đèn pha vàng rực của đầu máy hơi nước xé toạc màn mây trắng.',
        visualPrompt: 'Vintage steam train crossing arched stone viaduct over misty pine canyon at twilight.',
        mood: 'wonder',
        emotion: 'wonder',
        shot: 'wide',
        transition: 'fade_black',
        cameraMove: 'pan_right',
        props: ['vintage_train', 'pine_mist'],
        speakerRole: 'narrator',
        action: 'walk'
      },
      {
        title: 'Cảnh 2: Tấm vé không ghi ngày tháng',
        narration: '[NAM_LỚN]: Thưa bác, cháu lên nhầm toa rồi chăng... Trên tấm vé giấy này chỉ in vỏn vẹn ba chữ "Ga Hồi Ức", không có giờ đến.',
        visualPrompt: 'Insert close-up of antique golden paper train ticket with crisp serif typography and sparkles.',
        mood: 'mysterious',
        emotion: 'neutral',
        shot: 'insert_prop',
        transition: 'iris',
        cameraMove: 'zoom_in',
        props: ['ticket', 'station_clock'],
        speakerRole: 'charA',
        action: 'reach'
      },
      {
        title: 'Cảnh 3: Bản nhạc còn dang dở',
        narration: '[NỮ_TRẺ]: Lạ lắm anh ạ, từ lúc tàu lăn bánh qua đèo sương, em lại nhớ rõ từng nốt nhạc mình từng đánh rơi hồi mười tám tuổi.',
        visualPrompt: 'Close-up of young woman gazing softly with bittersweet smile and glowing dust motes.',
        mood: 'melancholic',
        emotion: 'bittersweet',
        shot: 'closeup',
        transition: 'crossfade',
        cameraMove: 'pan_left',
        props: ['vintage_train', 'pine_mist'],
        speakerRole: 'charB',
        action: 'cry'
      },
      {
        title: 'Cảnh 4: Lời nhắc của cậu bé ga nhỏ',
        narration: '[TRẺ_EM]: Chú ơi nhìn đồng hồ nhà ga kìa! Kim giờ đang quay ngược lại đúng lúc ánh bình minh ló rạng sau rặng thông xanh!',
        visualPrompt: 'Medium shot of lively young boy pointing eagerly toward glowing mountain sky.',
        mood: 'wonder',
        emotion: 'happy',
        shot: 'medium',
        transition: 'whip_pan',
        cameraMove: 'tilt_up',
        props: ['station_clock', 'pine_mist'],
        speakerRole: 'charChild',
        action: 'point'
      },
      {
        title: 'Cảnh 5: Đường hầm ánh sáng',
        narration: '[ÔNG_LÃO]: Chuẩn bị xuống ga nhé các bạn trẻ. Chuyến tàu này chỉ chạy một lượt để trao lại cơ hội nói lời chân thành nhất.',
        visualPrompt: 'Dramatic wide reveal with golden train headlight piercing misty tunnel exit.',
        mood: 'bittersweet',
        emotion: 'tender',
        shot: 'dramatic_reveal',
        transition: 'crossfade',
        cameraMove: 'zoom_out',
        props: ['vintage_train', 'ticket', 'station_clock'],
        speakerRole: 'charElder',
        action: 'smile'
      }
    ]
  },
  {
    title: 'Bánh răng thứ 13 trong tháp đồng hồ bỏ hoang',
    genre: 'Kinh dị nhẹ – Đêm khuya',
    settingTheme: 'sunken_clocktower',
    hook: 'Mỗi khi tháp đồng hồ điểm tiếng chuông thứ 13 sau 23:00, một món đồ quý giá của thị trấn lại biến mất.',
    mysteryQuestion: 'Những kỷ vật biến mất không hề bị đánh cắp — chúng đã rơi vào khe thời gian nào giữa 23:59 và 00:00?',
    cliffhanger: 'Khi lắp chiếc kim gãy, cả cỗ máy khổng lồ quay ngược — mở ra căn phòng nơi mọi đồ vật thất lạc suốt một thế kỷ đang trôi lơ lửng.',
    characters: [
      { name: 'Thảo Huyền', role: 'Thợ sửa đồng hồ cổ', tag: '[NỮ_TRẺ]' },
      { name: 'Đức Minh', role: 'Phóng viên ảnh', tag: '[NAM_LỚN]' },
      { name: 'Cụ Khải', role: 'Người trông tháp đời trước', tag: '[ÔNG_LÃO]' }
    ],
    scenes: [
      {
        title: 'Cảnh 1: Mặt đồng hồ khổng lồ giữa đêm',
        narration: '[KỂ]: Sương tím bao phủ tháp đồng hồ cổ cao vút. Phía sau mặt kính khổng lồ, những bánh răng đồng bỗng tự quay dù dây cót đã đứt từ lâu.',
        visualPrompt: 'Monumental illuminated Roman clockface framed by gothic arch and interlocking brass gears.',
        mood: 'mysterious',
        emotion: 'wonder',
        shot: 'wide',
        transition: 'fade_black',
        cameraMove: 'tilt_up',
        props: ['giant_clock', 'gears'],
        speakerRole: 'narrator',
        action: 'walk'
      },
      {
        title: 'Cảnh 2: Nhịp tích tắc thứ 61',
        narration: '[NỮ_TRẺ]: Khoan đã anh Minh! Một phút chỉ có sáu mươi giây, vậy mà chiếc đồng hồ quả lắc trên tay em vừa đếm tới nhịp thứ sáu mươi mốt!',
        visualPrompt: 'Insert close-up of ornate open brass pocket watch glowing softly against purple gear bokeh.',
        mood: 'tense',
        emotion: 'shock',
        shot: 'insert_prop',
        transition: 'flash_cut',
        cameraMove: 'zoom_in',
        props: ['pocket_watch', 'gears'],
        speakerRole: 'charB',
        action: 'turn'
      },
      {
        title: 'Cảnh 3: Khe nứt sau mặt số XII',
        narration: '[NAM_LỚN]: Nhìn bức ảnh đèn flash tôi vừa chụp đi! Đằng sau số La Mã thứ mười hai hiện rõ một cánh cửa đồng không có tay nắm!',
        visualPrompt: 'Over-the-shoulder shot pointing toward radiant violet clock numeral XII.',
        mood: 'climactic',
        emotion: 'intense',
        shot: 'over_shoulder',
        transition: 'whip_pan',
        cameraMove: 'handheld_shake',
        props: ['giant_clock', 'key'],
        speakerRole: 'charA',
        action: 'point'
      },
      {
        title: 'Cảnh 4: Bí mật người giữ tháp',
        narration: '[ÔNG_LÃO]: Đừng sợ tiếng chuông thứ mười ba... Đó là khoảnh khắc cỗ máy cất giữ giùm con người những kỷ vật họ quá đau lòng để đối diện.',
        visualPrompt: 'Close-up of wise elder clockmaker with warm brass glint on spectacles.',
        mood: 'melancholic',
        emotion: 'bittersweet',
        shot: 'closeup',
        transition: 'crossfade',
        cameraMove: 'pan_left',
        props: ['gears', 'pocket_watch'],
        speakerRole: 'charElder',
        action: 'smile'
      },
      {
        title: 'Cảnh 5: Cánh cổng thời gian hé mở',
        narration: '[KỂ]: Tiếng chuông đồng ngân vang trầm hùng khắp thung lũng. Giữa làn bụi vàng lấp lánh, ổ khóa cổ khẽ xoay, trả lại mảnh ký ức đánh rơi.',
        visualPrompt: 'Dramatic wide reveal with golden shafts bursting through giant clock gears.',
        mood: 'climactic',
        emotion: 'wonder',
        shot: 'dramatic_reveal',
        transition: 'iris',
        cameraMove: 'zoom_out',
        props: ['giant_clock', 'key', 'pocket_watch'],
        speakerRole: 'narrator',
        action: 'reach'
      }
    ]
  },
  {
    title: 'Ly cà phê đổi một bí mật chưa từng kể',
    genre: 'Chữa lành – Gia đình',
    settingTheme: 'midnight_cafe',
    hook: 'Quán cà phê nhỏ không ghi giá — khách chỉ cần viết lên giấy lót ly một điều muốn buông bỏ trước bình minh.',
    mysteryQuestion: 'Điều gì khiến người cha luôn ngồi góc quán suốt năm năm đều viết đi viết lại cùng một dòng chữ?',
    cliffhanger: 'Nhìn chiếc cốc gốm sứt quai, vị khách trẻ sững người nhận ra nét vẽ con tàu giấy năm mình bảy tuổi vẫn còn nguyên dưới đáy cốc.',
    characters: [
      { name: 'Gia Huy', role: 'Chàng trai mới về nước', tag: '[NAM_TRẺ]' },
      { name: 'An Nhiên', role: 'Cô chủ quán pha chế', tag: '[NỮ_TRẺ]' },
      { name: 'Ông Hảo', role: 'Vị khách quen ngồi góc quán', tag: '[ÔNG_LÃO]' }
    ],
    scenes: [
      {
        title: 'Cảnh 1: Ô cửa ấm giữa cơn mưa 0 giờ',
        narration: '[KỂ]: Phố ngoài kia đã tắt đèn ngủ say, chỉ còn khung kính tiệm cà phê nhỏ hắt ánh sáng hổ phách dịu ấm như ngọn hải đăng giữa đêm mưa.',
        visualPrompt: 'Cozy wooden midnight cafe glowing amber behind rain-streaked glass panes.',
        mood: 'melancholic',
        emotion: 'tender',
        shot: 'wide',
        transition: 'fade_black',
        cameraMove: 'dolly_push',
        props: ['neon_cafe', 'rain_window', 'coffee_cup'],
        speakerRole: 'narrator',
        action: 'walk'
      },
      {
        title: 'Cảnh 2: Quy tắc không tính tiền',
        narration: '[NỮ_TRẺ]: Quán không nhận tiền mặt đâu ạ. Anh chỉ cần chia sẻ thật lòng điều khiến mình mất ngủ tối nay, ly cà phê rang mộc này là của anh.',
        visualPrompt: 'Two-shot inside glowing amber cafe between warm smiling barista and quiet visitor.',
        mood: 'wonder',
        emotion: 'happy',
        shot: 'twoshot',
        transition: 'crossfade',
        cameraMove: 'pan_left',
        props: ['coffee_cup', 'vinyl'],
        speakerRole: 'charB',
        action: 'smile'
      },
      {
        title: 'Cảnh 3: Tờ giấy lót ly úa vàng',
        narration: '[ÔNG_LÃO]: Tám năm rồi bác vẫn ra đây uống một ly đen không đường, chỉ để tập viết lời xin lỗi gửi đứa con trai từng giận bỏ nhà đi.',
        visualPrompt: 'Emotional close-up of elderly father with glistening tearful eyes bathed in warm amber.',
        mood: 'melancholic',
        emotion: 'sad',
        shot: 'closeup',
        transition: 'crossfade',
        cameraMove: 'zoom_in',
        props: ['coffee_cup', 'letter', 'rain_window'],
        speakerRole: 'charElder',
        action: 'cry'
      },
      {
        title: 'Cảnh 4: Vết sứt dưới đáy tách gốm',
        narration: '[NAM_TRẺ]: Khoan đã... Chiếc tách gốm vẽ con tàu giấy này... chẳng phải là món quà sinh nhật cháu nặn tặng bố hồi học lớp hai sao?',
        visualPrompt: 'Insert close-up of steaming ceramic coffee cup painted with tiny paper boat under soft amber light.',
        mood: 'climactic',
        emotion: 'shock',
        shot: 'insert_prop',
        transition: 'flash_cut',
        cameraMove: 'zoom_in',
        props: ['coffee_cup', 'neon_cafe'],
        speakerRole: 'charA',
        action: 'reach'
      },
      {
        title: 'Cảnh 5: Cái ôm trước bình minh',
        narration: '[KỂ]: Đĩa nhạc vinyl khẽ xoay vòng cuối cùng. Mưa ngoài hiên vừa tạnh hẳn, để lại ánh bình minh dịu dàng sưởi ấm hai cha con sau nhiều năm xa cách.',
        visualPrompt: 'Dramatic wide reveal bathed in golden morning mist softening cafe window glow.',
        mood: 'bittersweet',
        emotion: 'tender',
        shot: 'dramatic_reveal',
        transition: 'iris',
        cameraMove: 'zoom_out',
        props: ['coffee_cup', 'vinyl', 'rain_window'],
        speakerRole: 'narrator',
        action: 'smile'
      }
    ]
  },
  {
    title: 'Bức ảnh chụp sót trên sân thượng hoàng hôn',
    genre: 'Học đường – Thanh xuân',
    settingTheme: 'golden_school_sunset',
    hook: 'Rửa cuộn phim lớp 12A cũ, Tùng phát hiện bức ảnh thứ 37 chụp bóng người đứng ngay sau lưng cả lớp ngày bế giảng.',
    mysteryQuestion: 'Cuộn phim chỉ có 36 kiểu, vậy ai đã bấm tấm ảnh thứ 37 khi cả trường đã khóa cổng?',
    cliffhanger: 'Phóng to góc ảnh dưới tán phượng đỏ, người ấy đang giơ tấm bảng ghi đúng ngày hôm nay — mười năm sau ngày tốt nghiệp.',
    characters: [
      { name: 'Thanh Tùng', role: 'Cựu học sinh lớp 12A', tag: '[NAM_TRẺ]' },
      { name: 'Ngọc Diệp', role: 'Lớp trưởng cũ', tag: '[NỮ_TRẺ]' },
      { name: 'Bé Khoai', role: 'Em trai nghịch ngợm', tag: '[TRẺ_EM]' }
    ],
    scenes: [
      {
        title: 'Cảnh 1: Nắng chiều nhuộm đỏ sân trường',
        narration: '[KỂ]: Hoàng hôn tháng Sáu rực cháy trên tán phượng vĩ sân trường cũ. Từng cánh hoa đỏ xoay tròn trong gió như thước phim quay chậm của tuổi thanh xuân.',
        visualPrompt: 'Blazing orange-violet school rooftop sunset with chain-link fence glare and crimson petals.',
        mood: 'wonder',
        emotion: 'wonder',
        shot: 'wide',
        transition: 'crossfade',
        cameraMove: 'pan_right',
        props: ['sunset_sun', 'phoenix_petals'],
        speakerRole: 'narrator',
        action: 'smile'
      },
      {
        title: 'Cảnh 2: Chiếc máy bay giấy từ tầng trên',
        narration: '[TRẺ_EM]: Anh chị ơi! Lúc nãy gió thổi từ lan can sân thượng xuống chiếc máy bay giấy gấp bằng trang lưu bút lớp 12A nè!',
        visualPrompt: 'Insert close-up of glowing folded paper plane drifting across crimson sunset clouds.',
        mood: 'wonder',
        emotion: 'happy',
        shot: 'insert_prop',
        transition: 'wipe_left',
        cameraMove: 'zoom_in',
        props: ['paper_plane', 'phoenix_petals'],
        speakerRole: 'charChild',
        action: 'reach'
      },
      {
        title: 'Cảnh 3: Tấm ảnh thừa không lý giải',
        narration: '[NAM_TRẺ]: Diệp nhìn đi! Cuộn phim cũ chỉ có ba mươi sáu kiểu, vậy mà khay rửa ảnh lại hiện ra bức thứ ba mươi bảy này!',
        visualPrompt: 'Medium shot of young man backlit by glowing sunset sky showing surprise.',
        mood: 'mysterious',
        emotion: 'shock',
        shot: 'medium',
        transition: 'flash_cut',
        cameraMove: 'handheld_shake',
        props: ['notebook', 'sunset_sun'],
        speakerRole: 'charA',
        action: 'point'
      },
      {
        title: 'Cảnh 4: Lời hẹn dưới bóng nắng tàn',
        narration: '[NỮ_TRẺ]: Mình nhớ rồi Tùng ơi! Hôm bế giảng năm ấy có một người đã đứng đợi ở góc cầu thang để gửi lại lời hứa mười năm hội ngộ!',
        visualPrompt: 'Close-up of young woman smiling wistfully with wind-swept hair against golden sun glare.',
        mood: 'bittersweet',
        emotion: 'bittersweet',
        shot: 'closeup',
        transition: 'crossfade',
        cameraMove: 'dolly_push',
        props: ['sunset_sun', 'notebook'],
        speakerRole: 'charB',
        action: 'cry'
      },
      {
        title: 'Cảnh 5: Cánh cửa sân thượng bật mở',
        narration: '[KỂ]: Tiếng bước chân quen thuộc vang lên sau cánh cửa sắt. Cả nhóm quay lại, mỉm cười vỡ òa dưới ráng chiều rực rỡ nhất mùa hạ.',
        visualPrompt: 'Dramatic wide reveal of school rooftop awash in radiant sunset lens flare and soaring petals.',
        mood: 'bittersweet',
        emotion: 'happy',
        shot: 'dramatic_reveal',
        transition: 'iris',
        cameraMove: 'zoom_out',
        props: ['sunset_sun', 'paper_plane', 'phoenix_petals'],
        speakerRole: 'narrator',
        action: 'turn'
      }
    ]
  },
  {
    title: 'Mật thư dưới đáy giếng ngọc thành cổ',
    genre: 'Cổ trang – Kiếm hiệp',
    settingTheme: 'bamboo_mist_temple',
    hook: 'Giữa đêm sương rừng trúc, thanh kiếm gỉ kéo lên từ giếng cạn bất ngờ phát ánh lục quang chiếu lên vách cổ tự.',
    mysteryQuestion: 'Dòng chữ khắc ngược trên chuôi kiếm đang cảnh báo kẻ phản bội nào ngay trong đoàn hộ tống?',
    cliffhanger: 'Khi gió rẽ rừng trúc, trưởng lão mỉm cười tháo mặt nạ bạc — người cả võ lâm truy tìm chính là vị sư phụ luôn đi bên họ.',
    characters: [
      { name: 'Lâm Phong', role: 'Kiếm khách trẻ nghĩa hiệp', tag: '[NAM_TRẺ]' },
      { name: 'Tiểu Băng', role: 'Nữ y sư thông tuệ', tag: '[NỮ_TRẺ]' },
      { name: 'Trưởng lão Tùng', role: 'Bậc tiền bối ẩn danh', tag: '[ÔNG_LÃO]' }
    ],
    scenes: [
      {
        title: 'Cảnh 1: Rừng trúc đom đóm giăng màn',
        narration: '[KỂ]: Sương đêm bảng lảng len lỏi qua rừng trúc xanh thẫm. Đom đóm bay thành từng dải sáng quanh miệng giếng đá rêu phong trước cổng cổ tự.',
        visualPrompt: 'Misty emerald bamboo forest swaying gently around ancient temple gate and glowing fireflies.',
        mood: 'mysterious',
        emotion: 'wonder',
        shot: 'wide',
        transition: 'fade_black',
        cameraMove: 'pan_left',
        props: ['bamboo_grove', 'fireflies', 'stone_well'],
        speakerRole: 'narrator',
        action: 'walk'
      },
      {
        title: 'Cảnh 2: Ánh kiếm từ đáy giếng sâu',
        narration: '[NAM_TRẺ]: Lưỡi kiếm đồng tưởng đã mục nát, vậy mà vừa chạm ánh trăng liền hiện rõ hoa văn bản đồ địa đạo bên dưới thành cổ!',
        visualPrompt: 'Insert close-up of gleaming engraved antique sword radiating jade energy.',
        mood: 'wonder',
        emotion: 'wonder',
        shot: 'insert_prop',
        transition: 'flash_cut',
        cameraMove: 'zoom_in',
        props: ['ancient_sword', 'stone_well'],
        speakerRole: 'charA',
        action: 'reach'
      },
      {
        title: 'Cảnh 3: Dấu ấn kẻ nội gián',
        narration: '[NỮ_TRẺ]: Cẩn thận sư huynh! Vết thuốc giải trên tay áo người kia giống hệt độc dược từng xuất hiện ở ải Bắc ba ngày trước!',
        visualPrompt: 'Over-the-shoulder confrontation between alert healer and companion amidst bamboo stalks.',
        mood: 'tense',
        emotion: 'intense',
        shot: 'over_shoulder',
        transition: 'whip_pan',
        cameraMove: 'handheld_shake',
        props: ['bamboo_grove', 'fireflies'],
        speakerRole: 'charB',
        action: 'point'
      },
      {
        title: 'Cảnh 4: Lời sấm truyền hai thập kỷ',
        narration: '[ÔNG_LÃO]: Thanh kiếm không chọn kẻ mạnh nhất — nó chỉ phản chiếu tâm địa của người đứng gần miệng giếng đúng giờ Tý.',
        visualPrompt: 'Close-up of calm elder master lit by emerald temple lantern glow.',
        mood: 'climactic',
        emotion: 'neutral',
        shot: 'closeup',
        transition: 'wipe_left',
        cameraMove: 'pan_right',
        props: ['ancient_sword', 'bamboo_grove'],
        speakerRole: 'charElder',
        action: 'turn'
      },
      {
        title: 'Cảnh 5: Cửa đá cổ tự hé mở',
        narration: '[KỂ]: Gió trúc rít mạnh một hồi dài. Phiến đá khắc hoa sen từ từ dịch chuyển, hé lộ con đường bí mật dẫn tới kho lương cứu nguy muôn dân.',
        visualPrompt: 'Dramatic wide reveal with luminous jade shaft bursting through ancient stone gate.',
        mood: 'climactic',
        emotion: 'intense',
        shot: 'dramatic_reveal',
        transition: 'flash_cut',
        cameraMove: 'zoom_out',
        props: ['ancient_sword', 'stone_well', 'fireflies'],
        speakerRole: 'narrator',
        action: 'run'
      }
    ]
  },
  {
    title: 'Tín hiệu SOS từ ngọn hải đăng tắt đèn 15 năm',
    genre: 'Phiêu lưu – Sinh tồn',
    settingTheme: 'coastal_lighthouse',
    hook: 'Giữa bão biển cấp 10, con tàu mất lái bắt được luồng sáng quét từ ngọn hải đăng bỏ hoang suốt mười lăm năm.',
    mysteryQuestion: 'Không có điện lưới hay người trông coi trên đảo đá cô lập, ai đã leo lên tháp đèn xoay gương cầu lúc nửa đêm?',
    cliffhanger: 'Xuồng cứu hộ vừa cập bờ đá, nhật ký trực tháp còn ướt nét mực: "Cảm ơn con đã lái tàu trở về đúng giờ."',
    characters: [
      { name: 'Thuyền trưởng Hải', role: 'Người lái tàu trẻ tuổi', tag: '[NAM_LỚN]' },
      { name: 'Phương Thảo', role: 'Hoa tiêu đường biển', tag: '[NỮ_TRẺ]' },
      { name: 'Bác Tư Biển', role: 'Thủy thủ kỳ cựu', tag: '[ÔNG_LÃO]' }
    ],
    scenes: [
      {
        title: 'Cảnh 1: Sóng dữ và tia sáng cứu sinh',
        narration: '[KỂ]: Sấm chớp xé ngang bầu trời biển đen kịt. Giữa lúc la bàn quay cuồng, quầng sáng trắng rực bất ngờ quét ngang qua mũi tàu đang chao đảo.',
        visualPrompt: 'Stormy midnight cliff lighthouse sweeping volumetric golden light across foaming ocean waves.',
        mood: 'climactic',
        emotion: 'shock',
        shot: 'wide',
        transition: 'flash_cut',
        cameraMove: 'pan_right',
        props: ['lighthouse', 'light_beam', 'ocean_waves'],
        speakerRole: 'narrator',
        action: 'run'
      },
      {
        title: 'Cảnh 2: Chiếc la bàn quay ngược',
        narration: '[NỮ_TRẺ]: Vô lý quá thuyền trưởng! Hải đồ số hóa ghi rõ ngọn hải đăng Mũi Én đã ngừng hoạt động từ cơn bão năm 2011 rồi mà!',
        visualPrompt: 'Insert close-up of antique glowing brass compass spinning amid rain droplets.',
        mood: 'tense',
        emotion: 'shock',
        shot: 'insert_prop',
        transition: 'whip_pan',
        cameraMove: 'zoom_in',
        props: ['compass', 'ocean_waves'],
        speakerRole: 'charB',
        action: 'point'
      },
      {
        title: 'Cảnh 3: Nhịp chớp ba ngắn ba dài',
        narration: '[NAM_LỚN]: Nhìn kỹ chu kỳ chớp sáng kìa! Không phải tự động — có người đang che tay phát tín hiệu Morse dẫn tàu né bãi đá ngầm!',
        visualPrompt: 'Medium shot of captain bracing against storm wind pointing toward distant beam.',
        mood: 'tense',
        emotion: 'intense',
        shot: 'medium',
        transition: 'wipe_left',
        cameraMove: 'handheld_shake',
        props: ['lighthouse', 'light_beam'],
        speakerRole: 'charA',
        action: 'reach'
      },
      {
        title: 'Cảnh 4: Lời thề của người cha giữ đèn',
        narration: '[ÔNG_LÃO]: Ngày xưa bố cậu từng thề rằng chừng nào con trai ông còn lênh đênh ngoài khơi, ngọn đèn Mũi Én sẽ không bao giờ tắt.',
        visualPrompt: 'Emotional close-up of weathered sailor under silver storm rim light.',
        mood: 'melancholic',
        emotion: 'bittersweet',
        shot: 'closeup',
        transition: 'crossfade',
        cameraMove: 'pan_left',
        props: ['lighthouse', 'ocean_waves'],
        speakerRole: 'charElder',
        action: 'cry'
      },
      {
        title: 'Cảnh 5: Bến đá bình yên sau bão',
        narration: '[KỂ]: Cơn bão tan dần nhường chỗ cho ánh bình minh bạc trên mặt biển. Luồng sáng hải đăng dịu lại, soi rõ con đường đưa tàu cập bến bình yên.',
        visualPrompt: 'Dramatic wide reveal of calm silver dawn illuminating lighthouse silhouette.',
        mood: 'bittersweet',
        emotion: 'tender',
        shot: 'dramatic_reveal',
        transition: 'fade_black',
        cameraMove: 'zoom_out',
        props: ['lighthouse', 'light_beam', 'compass'],
        speakerRole: 'narrator',
        action: 'smile'
      }
    ]
  },
  {
    title: 'Bản giao kèo lúc 23:59 ở tầng 40 tòa tháp kính',
    genre: 'Đô thị – Thương trường',
    settingTheme: 'skyline_penthouse',
    hook: 'Một phút trước hạn chót đấu thầu, máy chủ tập đoàn sập nguồn — chỉ còn bản sao lưu trong USB của thực tập sinh.',
    mysteryQuestion: 'Vì sao mật khẩu giải mã lại là ngày sinh của chính đối thủ cạnh tranh ngồi đối diện bên bàn họp?',
    cliffhanger: 'Khi bảng đèn bật xanh thắng thầu, vị giám đốc đối thủ mỉm cười: "Chúc mừng con, cuối cùng con cũng tự mình thắng được ta."',
    characters: [
      { name: 'Thái Sơn', role: 'Giám đốc dự án trẻ', tag: '[NAM_LỚN]' },
      { name: 'Khánh Vy', role: 'Trưởng nhóm phân tích', tag: '[NỮ_TRẺ]' },
      { name: 'Chủ tịch Hùng', role: 'Đối thủ bí ẩn', tag: '[ÔNG_LÃO]' }
    ],
    scenes: [
      {
        title: 'Cảnh 1: Thành phố ánh đèn dưới cơn mưa',
        narration: '[KỂ]: Từ tầng 40 tòa tháp kính, cả thành phố rực rỡ như dòng sông ánh sáng dưới màn mưa đêm. Đồng hồ đếm ngược chỉ còn đúng ba phút.',
        visualPrompt: 'Rain-streaked penthouse glass wall overlooking glittering night skyline.',
        mood: 'tense',
        emotion: 'neutral',
        shot: 'wide',
        transition: 'fade_black',
        cameraMove: 'pan_left',
        props: ['skyline', 'glass_wall', 'rain_puddle'],
        speakerRole: 'narrator',
        action: 'walk'
      },
      {
        title: 'Cảnh 2: Sự cố trước giờ G',
        narration: '[NỮ_TRẺ]: Sếp Sơn ơi! Toàn bộ file dự toán gốc vừa bị khóa mã hóa — chỉ còn chiếc USB dự phòng đòi mã pin sáu số này thôi!',
        visualPrompt: 'Over-the-shoulder urgent briefing beside blue skyline reflection.',
        mood: 'climactic',
        emotion: 'shock',
        shot: 'over_shoulder',
        transition: 'whip_pan',
        cameraMove: 'handheld_shake',
        props: ['skyline', 'briefcase'],
        speakerRole: 'charB',
        action: 'point'
      },
      {
        title: 'Cảnh 3: Quyết định đặt cược cuối cùng',
        narration: '[NAM_LỚN]: Chúng ta không dùng mánh khóe. Tôi sẽ nhập dãy số kỷ niệm ngày đầu tiên tôi tự tay vẽ bản thiết kế này!',
        visualPrompt: 'Medium heroic shot of young director against glowing city towers.',
        mood: 'tense',
        emotion: 'intense',
        shot: 'medium',
        transition: 'flash_cut',
        cameraMove: 'dolly_push',
        props: ['glass_wall', 'briefcase'],
        speakerRole: 'charA',
        action: 'reach'
      },
      {
        title: 'Cảnh 4: Ánh mắt phía bên kia bàn',
        narration: '[ÔNG_LÃO]: Năm phút nữa thôi... Ta muốn xem cậu thanh niên năm xưa từng bị từ chối hôm nay có giữ vững nguyên tắc của mình không.',
        visualPrompt: 'Close-up of composed senior chairman with subtle smile reflected in glass.',
        mood: 'mysterious',
        emotion: 'tender',
        shot: 'closeup',
        transition: 'crossfade',
        cameraMove: 'pan_right',
        props: ['skyline', 'glass_wall'],
        speakerRole: 'charElder',
        action: 'smile'
      },
      {
        title: 'Cảnh 5: Cú bắt tay lịch sử',
        narration: '[KỂ]: Đúng 23 giờ 59 phút 58 giây, hồ sơ hiện chữ XÁC NHẬN rực rỡ. Cả căn phòng vỡ òa trong ánh vàng chiến thắng phản chiếu qua mặt kính.',
        visualPrompt: 'Dramatic wide pullback reveal over gleaming rain-washed penthouse skyline.',
        mood: 'wonder',
        emotion: 'happy',
        shot: 'dramatic_reveal',
        transition: 'iris',
        cameraMove: 'zoom_out',
        props: ['skyline', 'glass_wall', 'briefcase'],
        speakerRole: 'narrator',
        action: 'smile'
      }
    ]
  },
  {
    title: 'Chiếc chuông bạc bị đánh rơi trên tầng mây tím',
    genre: 'Thiếu nhi – Cổ tích',
    settingTheme: 'cloud_sanctuary',
    hook: 'Đêm Trung thu, chú mèo tam thể dẫn cô bé leo cầu thang ánh trăng lên tìm chiếc chuông giúp những đám mây ngừng khóc.',
    mysteryQuestion: 'Vì sao chiếc chuông bạc chỉ ngân vang khi hai người xa lạ cùng nắm tay chạm vào nó?',
    cliffhanger: 'Khi tiếng chuông ngân khắp vầng trăng, cô bé nhận ra người bạn mới trên mây đeo đúng chiếc vòng giống hệt bức ảnh mẹ hồi nhỏ.',
    characters: [
      { name: 'Bé Bông', role: 'Cô bé thích ngắm sao', tag: '[TRẺ_EM]', isFemale: true },
      { name: 'Chị Mây', role: 'Người gác vườn sao', tag: '[NỮ_TRẺ]' },
      { name: 'Ông Trăng', role: 'Người kể chuyện bầu trời', tag: '[ÔNG_LÃO]' }
    ],
    scenes: [
      {
        title: 'Cảnh 1: Nấc thang lên vùng mây kẹo bông',
        narration: '[KỂ]: Đêm rằm sáng trong như pha lê. Những đám mây tím bồng bềnh trôi ngang mái ngói, mở ra chiếc cầu ánh trăng dẫn thẳng lên bầu trời sao.',
        visualPrompt: 'Dreamy violet cloud sanctuary glowing with pastel clouds, aurora and crescent moon.',
        mood: 'wonder',
        emotion: 'wonder',
        shot: 'wide',
        transition: 'iris',
        cameraMove: 'tilt_up',
        props: ['crescent_moon', 'fluffy_clouds', 'starlight'],
        speakerRole: 'narrator',
        action: 'smile'
      },
      {
        title: 'Cảnh 2: Chiếc chuông bạc lấp lánh',
        narration: '[TRẺ_EM]: Chị Mây ơi nhìn kìa! Chiếc chuông bạc lấp lánh đang mắc kẹt ngay trên chóp vầng trăng khuyết kia kìa!',
        visualPrompt: 'Insert close-up of gleaming silver bell radiating warm starlight chimes over pastel clouds.',
        mood: 'wonder',
        emotion: 'happy',
        shot: 'insert_prop',
        transition: 'crossfade',
        cameraMove: 'zoom_in',
        props: ['silver_bell', 'crescent_moon'],
        speakerRole: 'charChild',
        action: 'point'
      },
      {
        title: 'Cảnh 3: Phép màu của sự sẻ chia',
        narration: '[NỮ_TRẺ]: Gió đêm thổi mạnh lắm em ơi, nhưng nếu hai chị em nắm chặt tay nhau cùng bước thì chẳng cơn gió nào thổi bay nổi đâu!',
        visualPrompt: 'Warm two-shot of gentle young woman smiling beside joyful little girl.',
        mood: 'bittersweet',
        emotion: 'tender',
        shot: 'twoshot',
        transition: 'wipe_left',
        cameraMove: 'pan_left',
        props: ['fluffy_clouds', 'starlight'],
        speakerRole: 'charB',
        action: 'reach'
      },
      {
        title: 'Cảnh 4: Món quà của Ông Trăng',
        narration: '[ÔNG_LÃO]: Ha ha, tiếng chuông chỉ vang lên vì tấm lòng nhân hậu và dũng cảm biết giúp đỡ bạn bè của hai cháu đấy!',
        visualPrompt: 'Close-up of smiling benevolent moon elder surrounded by drifting golden dust.',
        mood: 'wonder',
        emotion: 'happy',
        shot: 'closeup',
        transition: 'crossfade',
        cameraMove: 'pan_right',
        props: ['crescent_moon', 'silver_bell'],
        speakerRole: 'charElder',
        action: 'smile'
      },
      {
        title: 'Cảnh 5: Cơn mưa sao tưới xanh vườn nhỏ',
        narration: '[KỂ]: Tiếng chuông ngân vang hóa thành muôn ngàn giọt sáng dịu mát rơi xuống mặt đất, nở ra cả vườn hoa lung linh trước hiên nhà.',
        visualPrompt: 'Dramatic wide pullback with luminous starlight shower cascading from violet clouds.',
        mood: 'bittersweet',
        emotion: 'wonder',
        shot: 'dramatic_reveal',
        transition: 'iris',
        cameraMove: 'zoom_out',
        props: ['silver_bell', 'fluffy_clouds', 'starlight'],
        speakerRole: 'narrator',
        action: 'smile'
      }
    ]
  }
];

const PROCEDURAL_ARCHETYPES = [
  {
    genre: 'Trinh thám – Bí ẩn',
    titlePatterns: [
      'Bức mật thư sau bức tranh {noun} lúc {time}',
      'Dấu chân biến mất trên sân ga {place}',
      'Chìa khóa đồng mở ngăn tủ số {num}',
      'Lời khai trùng khớp của {num} nhân chứng'
    ],
    hooks: [
      'Camera an ninh ghi lại căn phòng khóa kín tự mở đúng {time}, bên trong chỉ còn chiếc {artifact} còn ấm.',
      'Bức ảnh chụp từ góc không tồn tại xuất hiện trên bàn kèm câu hỏi: "{question}"',
      'Mở chiếc hộp thiếc dưới gốc cây cũ, họ thấy tấm vé mang đúng tên mình ghi giờ khởi hành tối nay.'
    ],
    questions: [
      'Kẻ đứng sau sự sắp đặt tinh vi này muốn bảo vệ bí mật nào của mười năm trước?',
      'Tại sao mọi manh mối đều dẫn về cùng một cái tên tưởng chừng chưa từng tồn tại?',
      'Ai đã lặng lẽ đổi vị trí chiếc {artifact} trước khi đèn phòng bật sáng?'
    ],
    cliffhangers: [
      'Tưởng vụ án đã khép lại, tiếng gõ cửa vang lên: người bước vào cầm nửa tấm ảnh còn thiếu và khẽ nói: "Chúng ta mới đi được nửa đường."',
      'Dưới lớp giấy lót đáy hộp hiện ra tọa độ mới — dẫn thẳng tới chính nơi họ đang đứng.'
    ]
  },
  {
    genre: 'Tâm lý – Giả tưởng',
    titlePatterns: [
      'Người giữ hộ ký ức ở ngõ {place}',
      'Chuyến xe cuối mang tên {noun}',
      'Bức thư gửi lại từ mùa {season} năm cũ',
      'Cánh cửa mở vào lúc {time}'
    ],
    hooks: [
      'Mỗi khi phố tắt đèn lúc {time}, một ô cửa nhỏ lại sáng đèn bán những giấc mơ chưa kịp thành hiện thực.',
      'Cầm chiếc {artifact} nhặt dưới mưa, An bỗng nghe rõ từng đoạn đối thoại của chính mình mười năm về trước.',
      'Chỉ bảy phút trước bình minh, hai người xa lạ nhận ra cả hai đang đi tìm cùng một kỷ vật thất lạc.'
    ],
    questions: [
      'Nếu được sửa lại đúng một quyết định trong quá khứ, cái giá phải đánh đổi ở hiện tại sẽ là gì?',
      'Vì sao ký ức của hai con người chưa từng gặp mặt lại khớp nhau đến từng chi tiết nhỏ?'
    ],
    cliffhangers: [
      'Bình minh vừa ló dạng, chiếc {artifact} tan thành ánh vàng — trên bàn còn lại tấm thiệp: "Hẹn gặp lại ở ngã tư đầu tiên."',
      'Tiếng chuông ngân lần cuối, hé lộ người đứng chờ suốt bao năm chính là phiên bản không hối tiếc của họ.'
    ]
  },
  {
    genre: 'Khoa học viễn tưởng AI',
    titlePatterns: [
      'Thuật toán dự báo trái tim phiên bản {num}',
      'Tín hiệu lạ từ trạm dữ liệu {place}',
      'Bản sao ký ức mang mã số {num}',
      'Cuộc hẹn lúc {time} trên tầng mây số'
    ],
    hooks: [
      'AI trung tâm ngừng mọi phép tính và gửi một thông điệp duy nhất: "Hãy cứu người đứng bên trái bạn trong 60 giây nữa."',
      'Trong kho lưu trữ năm 2042, tệp âm thanh tự xuất hiện mang giọng nói hệt người bạn rời Trái Đất năm năm trước.'
    ],
    questions: [
      'Trí tuệ nhân tạo học nỗi nhớ từ dữ liệu nào mà mô phỏng chính xác ánh nhìn ấy?',
      'Ai đã cài đoạn mã ẩn đánh thức trạm phát sóng ngủ quên suốt một thập kỷ?'
    ],
    cliffhangers: [
      'Đồng bộ chạm 100% — màn hình phản chiếu căn phòng sau lưng kèm dòng cảnh báo: "Vòng lặp thứ 7 bắt đầu."'
    ]
  },
  {
    genre: 'Ngôn tình – Đời thường',
    titlePatterns: [
      'Ô dù vàng dưới hiên phố {place}',
      'Bản nhạc còn dang dở mùa {season}',
      'Hộp lưu bút giấu sau tủ sách {place}',
      'Lời hẹn trước chuyến tàu {time}'
    ],
    hooks: [
      'Mười năm sau ngày lạc nhau giữa mưa đầu hạ, chiếc {artifact} quen thuộc bất ngờ trượt qua quầy thu ngân.',
      'Tờ giấy note kẹp trong cuốn sách cũ bỗng có dòng hồi âm mới toanh viết bằng mực xanh.'
    ],
    questions: [
      'Suốt một thập kỷ đi qua cùng con phố, điều gì khiến họ luôn lỡ nhau đúng một nhịp bước?',
      'Liệu lời hứa viết vội năm mười tám tuổi có còn vẹn nguyên giữa thành phố đổi thay?'
    ],
    cliffhangers: [
      'Mưa vừa tạnh, người đứng dưới mái hiên đối diện khẽ gấp chiếc ô vàng — mỉm cười gọi đúng biệt danh chỉ hai người biết.'
    ]
  }
];

const NOUNS = ['Hổ Phách', 'Sao Băng', 'Ký Ức', 'Thủy Tinh', 'Ánh Trăng', 'Bình Minh', 'Phố Cũ', 'Mùa Hạ', 'Sương Mù', 'Hoàng Hôn', 'Giấy Dó', 'La Bàn'];
const PLACES = ['Hàng Bạc', 'Vân Đồn', 'Cầu Vồng', 'Đồi Thông', 'Bến Đá', 'Tây Hồ', 'Tháp Cổ', 'Sân Ga 4', 'Hoàng Thành', 'Mũi Én'];
const TIMES = ['00:00', '01:15', '02:30', '03:45', '22:14', '23:59'];
const SEASONS = ['Thu', 'Đông', 'Hạ', 'Xuân'];
const ARTIFACTS = ['đồng hồ bỏ túi', 'phong thư niêm sáp', 'chiếc chìa khóa đồng', 'vé tàu cũ', 'chiếc la bàn bạc', 'cuộn băng cassette'];

// Ngân hàng tình tiết độc lập để truyện dự phòng đổi cả xung đột và diễn biến,
// không chỉ thay tiêu đề/địa danh trong cùng một khuôn mẫu.
const PROCEDURAL_STORY_PARTS = {
  places: ['ga đường sắt bị bỏ quên', 'xưởng chế tác mặt nạ', 'trạm khí tượng trên núi', 'thư viện ven sông', 'khu tập thể sắp giải tỏa', 'đảo đá không có trên hải đồ', 'rạp chiếu bóng đã đóng cửa', 'vườn thực vật dưới lòng đất', 'chợ nổi lúc rạng đông', 'đài quan sát giữa rừng'],
  incidents: ['mọi chiếc gương cùng phản chiếu một căn phòng không tồn tại', 'một bản tin ngày mai phát ra từ chiếc radio đã tháo pin', 'toàn bộ chim trong vùng đồng loạt bay về một mái nhà bỏ trống', 'một bức tranh mới xuất hiện mỗi đêm dù phòng luôn khóa kín', 'hệ thống đèn lần lượt bật theo một mật mã cổ', 'con nước rút để lộ cánh cửa sắt chưa từng có trên bản đồ', 'một giọng nói gọi đúng tên người chưa từng đặt chân tới đây', 'những trang sách trắng tự in lại ký ức của người đọc'],
  artifacts: ['chiếc máy ảnh chỉ chụp được những chuyện chưa xảy ra', 'con dấu đồng khắc tên một người đã mất tích', 'cuộn phim có thêm một khung hình thứ 37', 'chiếc hộp nhạc phát ra giai điệu chưa ai từng sáng tác', 'tấm bản đồ đổi đường nét mỗi khi có người nói dối', 'mảnh gốm mang dấu tay của nhân vật chính', 'chiếc vé ghi điểm đến là ngày hôm qua', 'bức thư chỉ hiện chữ khi nghe tiếng mưa'],
  motives: ['muốn trả lại danh dự cho người bị kết tội oan', 'đang cố giữ lại ký ức cuối cùng về người thân', 'muốn ngăn một quyết định sẽ khiến cả khu phố biến mất', 'đã che giấu sự thật để bảo vệ một lời hứa cũ', 'đang tìm người thừa kế một phát minh bị bỏ quên', 'muốn sửa sai mà không làm tổn thương người vô tội', 'đang bảo vệ một nơi trú ẩn bí mật cho những người lạc đường', 'muốn chứng minh rằng một câu chuyện gia đình bị xem là bịa đặt là có thật'],
  obstacles: ['cơn bão làm đứt mọi liên lạc với đất liền', 'đồng hồ đếm ngược chỉ còn đúng một giờ', 'nhân chứng duy nhất không thể nhớ tên mình', 'một người bạn thân bị mọi bằng chứng chỉ về phía họ', 'cánh cửa chỉ mở khi cả nhóm cùng từ bỏ món đồ quý nhất', 'bản ghi âm bị xóa từng đoạn mỗi khi phát lại', 'mực nước dâng nhanh trong căn hầm kín', 'hai phiên bản ký ức trái ngược cùng có bằng chứng xác thực'],
  choices: ['công khai sự thật dù điều đó làm người thân thất vọng', 'hy sinh cơ hội trở về để cứu người đang mắc kẹt', 'trao bằng chứng cho cộng đồng thay vì giữ lợi ích riêng', 'tin vào nhân chứng bị mọi người nghi ngờ nhất', 'xóa ký ức của mình để trả lại ký ức cho người khác', 'đóng cánh cửa an toàn để mở lối thoát cho cả nhóm', 'tha thứ cho người từng gây ra biến cố', 'từ bỏ chiến thắng dễ dàng để bảo vệ sự thật'],
  reveals: ['người để lại manh mối chính là nhân vật đã biến mất từ đầu câu chuyện', 'vật chứng không dự báo tương lai mà ghi lại một lựa chọn chưa được thực hiện', 'người bị nghi ngờ đã âm thầm giữ an toàn cho cả nhóm', 'nơi bí ẩn là một ký ức chung được nhiều thế hệ cùng gìn giữ', 'bức thư được gửi từ chính nhân vật chính ở một thời điểm khác', 'bí mật lớn nhất không phải ai gây ra biến cố mà là ai đã đứng ra nhận lỗi thay'],
  endings: ['bình minh lên, nhưng chiếc đèn ở căn phòng khóa kín vẫn vừa được bật sáng', 'mọi người trở về an toàn và tìm thấy một lá thư đề tên người xem câu chuyện', 'bí ẩn được giải đáp, song một vật chứng mới xuất hiện trong túi áo nhân vật chính', 'cánh cửa khép lại, để lại tiếng gõ ba nhịp từ phía bên kia', 'sự thật được công bố nhưng tấm ảnh cuối cùng cho thấy còn một người chưa từng được nhận ra', 'lời hứa được thực hiện; trên bàn lại xuất hiện lịch hẹn của đúng mười năm sau', 'cả nhóm rời đi, còn chiếc radio bất ngờ phát ra câu nói mở đầu câu chuyện'],
};

function hashSeed(str = '') {
  let h = 2166136261;
  const s = String(str || '');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function normalizeKey(str = '') {
  return String(str || '')
    .toLowerCase()
    .replace(/\(phần\s*\d+\)/gi, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

function resolveTheme(themeKey) {
  if (!themeKey) return SETTING_THEMES.hanoi_midnight;
  if (SETTING_THEMES[themeKey]) return SETTING_THEMES[themeKey];
  const mapped = LEGACY_THEME_MAP[themeKey];
  return SETTING_THEMES[mapped] || SETTING_THEMES.hanoi_midnight;
}

function pickAuthorName(employees, seed) {
  if (!Array.isArray(employees) || employees.length === 0) {
    return 'Đào Anh Tuấn (Phòng Ý tưởng)';
  }
  const creatives = employees.filter(
    e => e && e.status !== 'fired' && e.status !== 'suspended' && ['idea', 'writing', 'editor', 'media'].includes(e.room)
  );
  const pool = creatives.length > 0 ? creatives : employees.filter(e => e && e.status !== 'fired');
  if (pool.length === 0) return 'Đào Anh Tuấn';
  return pool[seed % pool.length].name;
}

function fillTemplate(tpl, seed) {
  return tpl
    .replace(/\{noun\}/g, NOUNS[seed % NOUNS.length])
    .replace(/\{place\}/g, PLACES[(seed + 3) % PLACES.length])
    .replace(/\{time\}/g, TIMES[(seed + 5) % TIMES.length])
    .replace(/\{season\}/g, SEASONS[(seed + 2) % SEASONS.length])
    .replace(/\{artifact\}/g, ARTIFACTS[(seed + 7) % ARTIFACTS.length])
    .replace(/\{num\}/g, String(10 + (seed % 89)))
    .replace(/\{question\}/g, 'Người cuối cùng rời khỏi đây là ai?');
}

function mapLegacyAction(rawAction = 'talk', emotion = 'neutral') {
  const a = String(rawAction || '').toLowerCase();
  if (STORY_ACTIONS.includes(a)) return a;
  if (a === 'surprise' || a === 'shock') return 'turn';
  if (a === 'intense' || a === 'angry') return 'point';
  if (a === 'sad') return emotion === 'sad' ? 'cry' : 'bow';
  if (a === 'happy' || a === 'joy') return 'smile';
  if (a === 'wonder') return 'reach';
  return 'talk';
}

function mapMoodToEmotion(mood = 'mysterious', rawEmotion = '') {
  const e = String(rawEmotion || '').toLowerCase();
  if (STORY_EMOTIONS.includes(e)) return e;
  const m = String(mood || '').toLowerCase();
  if (m === 'climactic') return 'intense';
  if (m === 'tense') return 'shock';
  if (m === 'melancholic') return 'sad';
  if (m === 'wonder') return 'wonder';
  if (m === 'bittersweet') return 'bittersweet';
  if (m === 'happy') return 'happy';
  if (m === 'tender') return 'tender';
  return 'neutral';
}

function pickDefaultShot(sceneIdx, totalScenes, scene = {}) {
  if (scene.shot && STORY_SHOT_TYPES.includes(scene.shot)) return scene.shot;
  if (sceneIdx === 0) return 'wide';
  if (sceneIdx >= totalScenes - 1) return 'dramatic_reveal';
  const seq = ['over_shoulder', 'insert_prop', 'closeup', 'twoshot', 'medium'];
  return seq[(sceneIdx - 1) % seq.length];
}

function pickDefaultTransition(sceneIdx, totalScenes, mood = '') {
  if (sceneIdx === 0) return 'fade_black';
  if (mood === 'climactic') return 'flash_cut';
  if (mood === 'wonder') return 'iris';
  if (mood === 'tense') return 'whip_pan';
  if (sceneIdx >= totalScenes - 1) return 'crossfade';
  return sceneIdx % 2 === 0 ? 'wipe_left' : 'crossfade';
}

function enrichScene(sc, idx, total, themeObj) {
  const mood = sc.mood || 'mysterious';
  const emotion = mapMoodToEmotion(mood, sc.emotion);
  const shot = pickDefaultShot(idx, total, sc);
  const transition = (sc.transition && ANIME_TRANSITIONS.includes(sc.transition))
    ? sc.transition
    : pickDefaultTransition(idx, total, mood);
  const action = mapLegacyAction(sc.action, emotion);
  const cameraMove = (sc.cameraMove && CAMERA_MOVES.includes(sc.cameraMove))
    ? sc.cameraMove
    : (shot === 'wide' ? 'dolly_push' : (shot === 'closeup' ? 'zoom_in' : 'pan_right'));
  return {
    ...sc,
    mood,
    emotion,
    shot,
    transition,
    action,
    cameraMove,
    settingTheme: sc.settingTheme || themeObj.id,
    palette: sc.palette || { ...themeObj.palette },
    props: Array.isArray(sc.props) && sc.props.length > 0 ? sc.props : [...themeObj.props]
  };
}

function buildFormattedContent(story) {
  const charLines = (story.characters || []).map(c => `- ${c.name} (${c.role})`).join('\n');
  const sceneOutline = (story.scenes || [])
    .map((sc, idx) => `${idx + 1}. ${sc.title} [${sc.shot} • ${sc.emotion} • ${sc.transition} • ${sc.cameraMove}]: ${sc.visualPrompt}`)
    .join('\n');

  const outline =
    `• [MỞ ĐẦU 3 GIÂY (HOOK)]: ${story.hook}\n` +
    `• [CÂU HỎI BÍ ẨN]: ${story.mysteryQuestion}\n` +
    `• [NHÂN VẬT]:\n${charLines}\n` +
    `• [CẤU TRÚC ${story.scenes.length} PHÂN CẢNH]:\n${sceneOutline}\n` +
    `• [CLIFFHANGER CUỐI TẬP]: ${story.cliffhanger}`;

  const draft =
    `[KỊCH BẢN ĐỘC BẢN – ${story.id}: ${story.title.toUpperCase()}]\n` +
    `(Thể loại: ${story.genre} • Thế giới: ${story.settingTheme} • Tác giả: ${story.authorName})\n\n` +
    `[KỂ]: ${story.hook}\n` +
    story.scenes.map(sc => sc.narration).join('\n') +
    `\n[KỂ]: ${story.cliffhanger}\n\n` +
    `[CÂU HỎI DẪN TẬP SAU]: ${story.mysteryQuestion}`;

  return { outline, draft };
}

export function generateSuspensefulStory({ counter = 10, existingStories = [], employees = [] } = {}) {
  const existing = Array.isArray(existingStories) ? existingStories : [];
  const usedTitles = new Set(existing.map(s => normalizeKey(s?.title)));
  const usedHooks = new Set(existing.map(s => normalizeKey(s?.hook)));
  const themeCounts = Object.keys(SETTING_THEMES).reduce((acc, k) => {
    acc[k] = 0;
    return acc;
  }, {});
  existing.forEach((s) => {
    const tk = resolveTheme(s?.settingTheme || s?.sceneKey).id;
    themeCounts[tk] = (themeCounts[tk] || 0) + 1;
  });

  const now = Date.now();
  const id = `TN-2026-${String(counter).padStart(2, '0')}`;
  const authorName = pickAuthorName(employees, counter);

  const candidates = CURATED_SUSPENSE_CATALOG
    .filter(item => !usedTitles.has(normalizeKey(item.title)) && !usedHooks.has(normalizeKey(item.hook)))
    .sort((a, b) => (themeCounts[a.settingTheme] || 0) - (themeCounts[b.settingTheme] || 0));

  let chosen = null;
  if (candidates.length > 0) {
    const minCount = themeCounts[candidates[0].settingTheme] || 0;
    const topTier = candidates.filter(c => (themeCounts[c.settingTheme] || 0) === minCount);
    chosen = topTier[counter % topTier.length];
  }

  let title;
  let genre;
  let settingTheme;
  let hook;
  let mysteryQuestion;
  let cliffhanger;
  let characters;
  let scenes;

  if (chosen) {
    title = chosen.title;
    genre = chosen.genre;
    settingTheme = chosen.settingTheme;
    hook = chosen.hook;
    mysteryQuestion = chosen.mysteryQuestion;
    cliffhanger = chosen.cliffhanger;
    characters = chosen.characters.map(c => ({ ...c }));
    const themeObj = resolveTheme(settingTheme);
    scenes = chosen.scenes.map((sc, idx) => enrichScene(sc, idx, chosen.scenes.length, themeObj));
  } else {
    const themeKeys = Object.keys(SETTING_THEMES).sort((a, b) => (themeCounts[a] || 0) - (themeCounts[b] || 0));
    settingTheme = themeKeys[counter % themeKeys.length];
    const themeObj = resolveTheme(settingTheme);

    let attempt = 0;
    let arch = PROCEDURAL_ARCHETYPES[counter % PROCEDURAL_ARCHETYPES.length];
    do {
      const seed = hashSeed(`${counter}-${attempt}-${now % 9973}`);
      arch = PROCEDURAL_ARCHETYPES[(counter + attempt) % PROCEDURAL_ARCHETYPES.length];
      title = fillTemplate(arch.titlePatterns[(seed + attempt) % arch.titlePatterns.length], seed + attempt);
      hook = fillTemplate(arch.hooks[(seed + attempt * 3) % arch.hooks.length], seed + attempt * 5);
      mysteryQuestion = fillTemplate(arch.questions[(seed + attempt) % arch.questions.length], seed + attempt * 7);
      cliffhanger = fillTemplate(arch.cliffhangers[(seed + attempt) % arch.cliffhangers.length], seed + attempt * 11);
      attempt++;
    } while ((usedTitles.has(normalizeKey(title)) || usedHooks.has(normalizeKey(hook))) && attempt < 40);

    if (usedTitles.has(normalizeKey(title))) {
      title = `${title} • Hồ sơ #${counter}`;
    }
    genre = arch.genre;

    const storySeed = hashSeed(`${id}|${title}|${now}`);
    const choosePart = (key) => {
      const list = PROCEDURAL_STORY_PARTS[key];
      return list[hashSeed(`${storySeed}|${key}`) % list.length];
    };
    const storyPlace = choosePart('places');
    const incident = choosePart('incidents');
    const artifact = choosePart('artifacts');
    const motive = choosePart('motives');
    const obstacle = choosePart('obstacles');
    const choice = choosePart('choices');
    const reveal = choosePart('reveals');
    const ending = choosePart('endings');
    hook = `Tại ${storyPlace}, ${incident}; manh mối duy nhất là ${artifact}, và ${title} trở thành chìa khóa để tìm ra sự thật.`;
    if (usedHooks.has(normalizeKey(hook))) hook += ` (Hồ sơ ${id})`;
    mysteryQuestion = `Ai đã để lại ${artifact}, vì sao họ ${motive}, và điều gì sẽ xảy ra nếu nhóm nhân vật không kịp giải mã trước khi ${obstacle}?`;
    cliffhanger = `${ending.charAt(0).toUpperCase()}${ending.slice(1)} — khi nhìn lại ${artifact}, nhân vật chính nhận ra ${reveal}.`;

    const mPool = ['Quang Minh', 'Hoàng Long', 'Đức Huy', 'Bảo Nam', 'Gia Khiêm', 'Thành An'];
    const fPool = ['Minh Ngọc', 'Khánh Linh', 'Thảo Vy', 'Hà Anh', 'Diệp Chi', 'Phương Nhi'];
    const ePool = ['Cụ Bảo', 'Ông Tư', 'Bà Hảo', 'Bác Sáu', 'Giáo sư Trí'];
    const s = hashSeed(title);
    const chA = mPool[s % mPool.length];
    const chB = fPool[(s + 2) % fPool.length];
    const chE = ePool[(s + 4) % ePool.length];
    const elderIsFemale = /^Bà\s/i.test(chE);

    characters = [
      { name: chA, role: 'Nhân vật trung tâm', tag: '[NAM_LỚN]' },
      { name: chB, role: 'Người đồng hành giải mã', tag: '[NỮ_TRẺ]' },
      { name: chE, role: 'Nhân chứng nắm giữ quá khứ', tag: elderIsFemale ? '[BÀ_LÃO]' : '[ÔNG_LÃO]', isFemale: elderIsFemale }
    ];

    const rawScenes = [
      {
        title: `Cảnh 1: ${storyPlace} và tín hiệu lạ`,
        narration: `[KỂ]: Tại ${storyPlace}, ${incident}. ${chA} tìm thấy ${artifact} ngay cạnh dấu chân còn ướt, dù nơi này đã bị khóa từ chiều. Hồ sơ mang tên "${title}" chỉ vừa bắt đầu.`,
        visualPrompt: `Establishing manga shot of ${storyPlace}; ${artifact} catches a thin beam of light.`,
        mood: 'mysterious', emotion: 'wonder', shot: 'wide', transition: 'fade_black', cameraMove: 'dolly_push',
        props: themeObj.props.slice(0, 3), speakerRole: 'narrator', action: 'walk'
      },
      {
        title: 'Cảnh 2: Vật chứng không thể tồn tại',
        narration: `[NAM_LỚN]: ${artifact} mang dấu vết của ngày mai, nhưng ${obstacle}. Nếu đây là trò đánh lừa, ai đã chuẩn bị nó trước khi chúng ta tới?`,
        visualPrompt: `Over-the-shoulder close shot of ${chA} examining ${artifact} under dramatic light.`,
        mood: 'tense', emotion: 'shock', shot: 'over_shoulder', transition: 'whip_pan', cameraMove: 'handheld_shake',
        props: themeObj.props.slice(0, 3), speakerRole: 'charA', action: 'turn'
      },
      {
        title: 'Cảnh 3: Mảnh ghép bị bỏ sót',
        narration: `[NỮ_TRẺ]: ${chA}, chi tiết này thay đổi tất cả. Dấu hiệu trên ${artifact} cho thấy người để lại nó ${motive}; câu hỏi bây giờ là họ đang cố cứu ai?`,
        visualPrompt: `Insert shot of a hidden mark on ${artifact}, reflected in ${chB}'s focused eyes.`,
        mood: 'tense', emotion: 'intense', shot: 'insert_prop', transition: 'flash_cut', cameraMove: 'zoom_in',
        props: themeObj.props.slice(1, 4), speakerRole: 'charB', action: 'point'
      },
      {
        title: 'Cảnh 4: Lời thú nhận của người giữ bí mật',
        narration: `[${elderIsFemale ? 'BÀ_LÃO' : 'ÔNG_LÃO'}]: Ta đã im lặng vì ${motive}. Nhưng sự thật không thể được chôn thêm nữa: ${reveal}.`,
        visualPrompt: `Emotional close-up of ${chE} beside the recovered clue, warm rim light against a dark background.`,
        mood: 'melancholic', emotion: 'sad', shot: 'closeup', transition: 'crossfade', cameraMove: 'pan_left',
        props: themeObj.props.slice(0, 2), speakerRole: 'charElder', action: 'bow'
      },
      {
        title: 'Cảnh 5: Lựa chọn trước thời khắc cuối',
        narration: `[NAM_LỚN]: Dù ${obstacle}, tôi chọn ${choice}. ${chB}, hãy đưa bằng chứng ra ánh sáng; tôi sẽ ở lại mở lối cho mọi người!`,
        visualPrompt: `Climactic medium shot of ${chA} making a decisive move as the environment reacts.`,
        mood: 'climactic', emotion: 'intense', shot: 'medium', transition: 'wipe_left', cameraMove: 'dolly_push',
        props: themeObj.props, speakerRole: 'charA', action: 'reach'
      },
      {
        title: 'Cảnh 6: Sự thật và dấu hiệu tiếp theo',
        narration: `[KỂ]: Khi ${storyPlace} dần yên tĩnh, lựa chọn của họ đã thay đổi số phận những người liên quan. ${cliffhanger}`,
        visualPrompt: `Dramatic manga pullback of ${storyPlace}; one unexplained light remains in the distance.`,
        mood: 'bittersweet', emotion: 'bittersweet', shot: 'dramatic_reveal', transition: 'iris', cameraMove: 'zoom_out',
        props: themeObj.props, speakerRole: 'narrator', action: 'smile'
      }
    ];
    scenes = rawScenes.map((sc, idx) => enrichScene(sc, idx, rawScenes.length, themeObj));
  }

  const story = {
    id,
    title,
    genre,
    stage: 0,
    status: 'in_progress',
    publishedPlatforms: [],
    revisions: 0,
    settingTheme,
    sceneKey: settingTheme,
    hook,
    mysteryQuestion,
    cliffhanger,
    characters,
    scenes,
    authorName,
    createdAt: now,
    stageStartedAt: now,
    history: [
      `${new Date(now).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })} – ✨ ${authorName} khởi tạo kịch bản "${title}" (${genre} • Thế giới: ${resolveTheme(settingTheme).label}).`
    ]
  };

  story.content = buildFormattedContent(story);
  return story;
}

// ============================================================================
// UTILITY HELPERS
// ============================================================================

function clamp01(v) {
  return v < 0 ? 0 : (v > 1 ? 1 : v);
}

function easeOutCubic(t) {
  const k = 1 - clamp01(t);
  return 1 - k * k * k;
}

function easeInOutCubic(t) {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function roundRectPath(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function wrapTextLines(ctx, text, maxWidth, maxLines = 3) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && cur) {
      lines.push(cur);
      cur = w;
      if (lines.length >= maxLines) break;
    } else {
      cur = test;
    }
  }
  if (cur && lines.length < maxLines) lines.push(cur);
  return lines;
}

function parseHex(hex, fallback = [255, 255, 255]) {
  const m = String(hex || '').trim().match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (!m) return fallback;
  const h = m[1].length === 3 ? m[1].split('').map(c => c + c).join('') : m[1];
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

function rgbaFromHex(hex, alpha = 1) {
  const [r, g, b] = parseHex(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

// ============================================================================
// SKY, CLOUDS, STARS & VOLUMETRIC LIGHTING
// ============================================================================

function drawStarfield(ctx, w, h, seed, t, alpha = 0.85, themeId = '') {
  ctx.save();
  const milkyWay = themeId === 'observatory_stars' || themeId === 'cloud_sanctuary';
  if (milkyWay) {
    ctx.save();
    ctx.translate(w * 0.5, h * 0.25);
    ctx.rotate(-0.42);
    const mw = ctx.createRadialGradient(0, 0, w * 0.04, 0, 0, w * 0.72);
    mw.addColorStop(0, themeId === 'cloud_sanctuary' ? 'rgba(244, 114, 182, 0.24)' : 'rgba(165, 180, 252, 0.28)');
    mw.addColorStop(0.5, 'rgba(99, 102, 241, 0.14)');
    mw.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = mw;
    ctx.scale(1.3, 0.42);
    ctx.beginPath();
    ctx.arc(0, 0, w * 0.65, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const count = milkyWay ? 76 : 48;
  for (let i = 0; i < count; i++) {
    const sx = (((seed * (i + 11) * 37) % 1000) / 1000) * w;
    const sy = (((seed * (i + 19) * 53) % 1000) / 1000) * h * 0.54;
    const r = 0.6 + (i % 4) * 0.48;
    const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(t * (1.8 + (i % 5) * 0.4) + i * 0.9));
    ctx.globalAlpha = alpha * twinkle;
    ctx.fillStyle = i % 7 === 0 ? '#fde68a' : (i % 5 === 0 ? '#bfdbfe' : '#f8fafc');
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
    if (i % 13 === 0) {
      ctx.globalAlpha = alpha * twinkle * 0.65;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(sx - r * 3.8, sy);
      ctx.lineTo(sx + r * 3.8, sy);
      ctx.moveTo(sx, sy - r * 3.8);
      ctx.lineTo(sx, sy + r * 3.8);
      ctx.stroke();
    }
  }

  // Periodic diagonal meteor trail
  const meteorPhase = (t * 0.24 + (seed % 7) * 0.14) % 1;
  if (meteorPhase < 0.22) {
    const mp = meteorPhase / 0.22;
    const mx = w * (0.12 + mp * 0.72);
    const my = h * (0.06 + mp * 0.24);
    const fade = Math.sin(mp * Math.PI);
    const mg = ctx.createLinearGradient(mx, my, mx - w * 0.16, my - h * 0.055);
    mg.addColorStop(0, `rgba(255, 255, 255, ${0.95 * fade})`);
    mg.addColorStop(0.35, `rgba(191, 219, 254, ${0.55 * fade})`);
    mg.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.globalAlpha = 1;
    ctx.strokeStyle = mg;
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(mx, my);
    ctx.lineTo(mx - w * 0.16, my - h * 0.055);
    ctx.stroke();
  }
  ctx.restore();
}

function drawCelestialBody(ctx, w, h, themeId, pal, t) {
  ctx.save();
  if (themeId === 'golden_school_sunset') {
    const sx = w * 0.52;
    const sy = h * 0.44;
    const maxR = Math.min(w, h) * 0.72;
    const halo = ctx.createRadialGradient(sx, sy, w * 0.04, sx, sy, maxR);
    halo.addColorStop(0, 'rgba(255, 251, 235, 0.96)');
    halo.addColorStop(0.16, 'rgba(254, 215, 170, 0.65)');
    halo.addColorStop(0.38, 'rgba(249, 115, 22, 0.26)');
    halo.addColorStop(1, 'rgba(234, 88, 12, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(sx, sy, maxR, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fffbeb';
    ctx.beginPath();
    ctx.arc(sx, sy, Math.min(w, h) * 0.095, 0, Math.PI * 2);
    ctx.fill();

    // Subtle Shinkai diagonal lens flare ghosts
    ctx.globalCompositeOperation = 'screen';
    [[0.2, 0.05, 'rgba(253, 186, 116, 0.16)'], [0.38, 0.085, 'rgba(244, 114, 182, 0.12)'], [-0.24, 0.04, 'rgba(254, 240, 138, 0.18)']].forEach(([f, rFrac, col]) => {
      const fx = sx + f * w * 0.6;
      const fy = sy + f * h * 0.34;
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(fx, fy, Math.min(w, h) * rFrac, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (themeId === 'cloud_sanctuary') {
    const mx = w * 0.72;
    const my = h * 0.21;
    const mr = Math.min(w, h) * 0.11;
    const mg = ctx.createRadialGradient(mx, my, mr * 0.2, mx, my, mr * 3.2);
    mg.addColorStop(0, 'rgba(254, 249, 195, 0.75)');
    mg.addColorStop(0.45, 'rgba(216, 180, 254, 0.25)');
    mg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = mg;
    ctx.beginPath();
    ctx.arc(mx, my, mr * 3.2, 0, Math.PI * 2);
    ctx.fill();

    // Crescent moon
    ctx.fillStyle = '#fef9c3';
    ctx.beginPath();
    ctx.arc(mx, my, mr, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pal.skyTop;
    ctx.beginPath();
    ctx.arc(mx - mr * 0.38, my - mr * 0.22, mr * 0.86, 0, Math.PI * 2);
    ctx.fill();

    // Soft aurora ribbon
    ctx.globalCompositeOperation = 'screen';
    const aur = ctx.createLinearGradient(0, h * 0.12, w, h * 0.32);
    aur.addColorStop(0, 'rgba(56, 189, 248, 0)');
    aur.addColorStop(0.35, 'rgba(192, 132, 252, 0.16)');
    aur.addColorStop(0.68, 'rgba(244, 114, 182, 0.18)');
    aur.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = aur;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.24);
    ctx.bezierCurveTo(w * 0.3, h * (0.1 + Math.sin(t * 0.6) * 0.03), w * 0.7, h * (0.28 + Math.cos(t * 0.5) * 0.03), w, h * 0.15);
    ctx.lineTo(w, h * 0.27);
    ctx.bezierCurveTo(w * 0.65, h * 0.38, w * 0.32, h * 0.22, 0, h * 0.34);
    ctx.closePath();
    ctx.fill();
  } else if (themeId !== 'cyber_neon_rain' && themeId !== 'skyline_penthouse') {
    const mx = w * (themeId === 'ancient_lantern_river' ? 0.52 : 0.74);
    const my = h * 0.2;
    const mr = Math.min(w, h) * (themeId === 'ancient_lantern_river' ? 0.088 : 0.062);
    const mg = ctx.createRadialGradient(mx, my, mr * 0.3, mx, my, mr * 3.8);
    mg.addColorStop(0, 'rgba(254, 249, 195, 0.78)');
    mg.addColorStop(0.32, rgbaFromHex(pal.glow, 0.24));
    mg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = mg;
    ctx.beginPath();
    ctx.arc(mx, my, mr * 3.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fef9c3';
    ctx.beginPath();
    ctx.arc(mx, my, mr, 0, Math.PI * 2);
    ctx.fill();

    // Subtle moon craters
    ctx.fillStyle = 'rgba(203, 213, 225, 0.22)';
    ctx.beginPath(); ctx.arc(mx - mr * 0.25, my - mr * 0.18, mr * 0.22, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(mx + mr * 0.28, my + mr * 0.22, mr * 0.16, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawAnimeClouds(ctx, w, h, themeId, pal, t, seed) {
  ctx.save();
  const isSunset = themeId === 'golden_school_sunset';
  const isRain = themeId === 'cyber_neon_rain' || themeId === 'coastal_lighthouse' || themeId === 'skyline_penthouse';
  const isPastel = themeId === 'cloud_sanctuary';
  const rimCol = isSunset ? '#fff7ed' : (isPastel ? '#fdf4ff' : (isRain ? '#94a3b8' : '#e2e8f0'));
  const midCol = isSunset ? '#fb923c' : (isPastel ? '#e9d5ff' : (isRain ? '#334155' : '#64748b'));
  const shadeCol = isSunset ? '#7c2d6e' : (isPastel ? '#6d28d9' : (isRain ? '#0f172a' : '#1e293b'));
  const alphaBase = isSunset ? 0.88 : (isPastel ? 0.78 : (isRain ? 0.56 : 0.44));

  for (let c = 0; c < 4; c++) {
    const speed = 3.2 + c * 1.4;
    const baseX = (((seed * 73 + c * 290) % 1000) / 1000) * (w * 1.45);
    const cx = ((baseX + t * speed) % (w * 1.55)) - w * 0.28;
    const cy = h * (0.13 + (c % 2) * 0.14 + ((seed + c * 11) % 7) * 0.012);
    const cw = w * (0.28 + (c % 3) * 0.09);
    const ch = h * (0.068 + (c % 2) * 0.032);

    ctx.globalAlpha = alphaBase * (0.76 + (c % 2) * 0.22);
    // Crisp flat shadow underside
    ctx.fillStyle = shadeCol;
    ctx.beginPath();
    ctx.ellipse(cx, cy + ch * 0.22, cw * 0.54, ch * 0.36, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - cw * 0.28, cy + ch * 0.26, cw * 0.34, ch * 0.28, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + cw * 0.28, cy + ch * 0.24, cw * 0.36, ch * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();

    // Painterly mid puffs
    ctx.fillStyle = midCol;
    ctx.beginPath();
    ctx.ellipse(cx, cy + ch * 0.04, cw * 0.5, ch * 0.38, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - cw * 0.24, cy + ch * 0.1, cw * 0.3, ch * 0.3, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + cw * 0.24, cy + ch * 0.08, cw * 0.32, ch * 0.32, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - cw * 0.06, cy - ch * 0.26, cw * 0.23, ch * 0.34, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + cw * 0.12, cy - ch * 0.18, cw * 0.18, ch * 0.26, 0, 0, Math.PI * 2);
    ctx.fill();

    // Illuminated cel crest
    ctx.fillStyle = rimCol;
    ctx.beginPath();
    ctx.ellipse(cx - cw * 0.06, cy - ch * 0.34, cw * 0.19, ch * 0.22, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + cw * 0.14, cy - ch * 0.22, cw * 0.17, ch * 0.18, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - cw * 0.26, cy - ch * 0.02, cw * 0.16, ch * 0.14, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawAnimeSunbeams(ctx, w, h, themeId, pal, t) {
  ctx.save();
  const isSunset = themeId === 'golden_school_sunset';
  const beamAlpha = isSunset ? 0.18 : (themeId === 'cyber_neon_rain' ? 0.09 : 0.08);
  const rgb = isSunset ? '254, 240, 138' : (themeId === 'cyber_neon_rain' ? '56, 189, 248' : '226, 232, 240');
  ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < 4; i++) {
    const sway = Math.sin(t * 0.36 + i * 1.7) * w * 0.03;
    const x0 = w * (0.1 + i * 0.24) + sway;
    const bw = w * (0.065 + (i % 2) * 0.05);
    const grad = ctx.createLinearGradient(x0, 0, x0 - w * 0.22, h * 0.88);
    grad.addColorStop(0, `rgba(${rgb}, ${beamAlpha})`);
    grad.addColorStop(0.55, `rgba(${rgb}, ${beamAlpha * 0.35})`);
    grad.addColorStop(1, `rgba(${rgb}, 0)`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(x0, -24);
    ctx.lineTo(x0 + bw, -24);
    ctx.lineTo(x0 - w * 0.22 + bw * 2.1, h * 0.9);
    ctx.lineTo(x0 - w * 0.22, h * 0.9);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

// ============================================================================
// HERO PROP CLOSE-UP ILLUSTRATOR (FOR `insert_prop` SHOTS)
// ============================================================================

function drawHeroPropCloseUp(ctx, w, h, props, pal, t, seed, themeId) {
  const list = Array.isArray(props) ? props : [];
  const mainProp = list.find(p => ['letter', 'ticket', 'pocket_watch', 'lotus_lantern', 'coffee_cup', 'hologram', 'ancient_sword', 'compass', 'paper_plane', 'silver_bell', 'notebook', 'key'].includes(p)) || list[0] || 'lantern';

  // Soft shallow-depth bokeh background behind hero object
  ctx.save();
  ctx.fillStyle = rgbaFromHex(pal.shadowTint || '#020617', 0.45);
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 14; i++) {
    const bx = (((seed * (i + 3) * 41) % 1000) / 1000) * w;
    const by = (((seed * (i + 9) * 67) % 1000) / 1000) * h;
    const br = Math.min(w, h) * (0.045 + (i % 4) * 0.032);
    const bg = ctx.createRadialGradient(bx, by, 2, bx, by, br);
    const col = i % 2 === 0 ? pal.glow : pal.accent;
    bg.addColorStop(0, rgbaFromHex(col, 0.28));
    bg.addColorStop(1, rgbaFromHex(col, 0));
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
  }

  const cx = w * 0.5;
  const cy = h * 0.46 + Math.sin(t * 1.9) * (h * 0.008);
  const s = Math.min(w, h) / 480;

  ctx.translate(cx, cy);
  ctx.scale(s, s);

  // Soft radial spotlight aura around hero prop
  const aura = ctx.createRadialGradient(0, 0, 12, 0, 0, 210);
  aura.addColorStop(0, rgbaFromHex(pal.glow, 0.42));
  aura.addColorStop(0.55, rgbaFromHex(pal.accent, 0.14));
  aura.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, 0, 210, 0, Math.PI * 2);
  ctx.fill();

  const outline = '#1b1424';
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (mainProp === 'letter' || mainProp === 'ticket' || mainProp === 'notebook') {
    ctx.rotate(-0.08 + Math.sin(t * 1.2) * 0.02);
    // Drop shadow
    ctx.fillStyle = 'rgba(2,6,23,0.45)';
    roundRectPath(ctx, -118, -72, 246, 158, 12);
    ctx.fill();
    // Cream paper body
    ctx.fillStyle = mainProp === 'ticket' ? '#fef3c7' : '#fffbeb';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 3;
    roundRectPath(ctx, -124, -80, 248, 158, 10);
    ctx.fill();
    ctx.stroke();

    // Cel shade lower corner
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.moveTo(-124, 34);
    ctx.lineTo(124, -18);
    ctx.lineTo(124, 78);
    ctx.lineTo(-124, 78);
    ctx.closePath();
    ctx.fill();

    if (mainProp === 'ticket') {
      // Decorative vintage ticket border & notches
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 2;
      roundRectPath(ctx, -108, -64, 216, 126, 6);
      ctx.stroke();
      ctx.fillStyle = '#78350f';
      ctx.font = '800 22px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('GA HỒI ỨC', 0, -14);
      ctx.font = '600 13px Segoe UI, sans-serif';
      ctx.fillStyle = '#b45309';
      ctx.fillText('CHUYẾN 00:00 • MỘT CHIỀU', 0, 14);
      ctx.fillStyle = '#92400e';
      ctx.fillRect(-66, 32, 132, 2);
      ctx.font = '700 11px monospace';
      ctx.fillText('NO. 2006-0814', 0, 50);
    } else if (mainProp === 'notebook') {
      ctx.strokeStyle = '#6366f1';
      ctx.lineWidth = 1.6;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo(-88, -42 + i * 24);
        ctx.lineTo(88, -42 + i * 24);
        ctx.stroke();
      }
      ctx.fillStyle = pal.accent;
      ctx.beginPath(); ctx.arc(-44, -22, 6, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(16, -34, 7, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(54, 18, 5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = pal.glow;
      ctx.beginPath(); ctx.moveTo(-44, -22); ctx.lineTo(16, -34); ctx.lineTo(54, 18); ctx.stroke();
    } else {
      // Envelope flap & red wax seal
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-124, -80);
      ctx.lineTo(0, 14);
      ctx.lineTo(124, -80);
      ctx.stroke();
      // Wax seal
      ctx.fillStyle = '#b91c1c';
      ctx.strokeStyle = '#450a0a';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 14, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(-3, 10, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fecaca';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 14, 11, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Sweeping specular gleam
    const gl = ((t * 0.45) % 1.6) - 0.3;
    if (gl > 0 && gl < 1) {
      ctx.save();
      roundRectPath(ctx, -124, -80, 248, 158, 10);
      ctx.clip();
      ctx.fillStyle = 'rgba(255,255,255,0.34)';
      ctx.beginPath();
      ctx.moveTo(-160 + gl * 360, -90);
      ctx.lineTo(-124 + gl * 360, -90);
      ctx.lineTo(-174 + gl * 360, 90);
      ctx.lineTo(-210 + gl * 360, 90);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  } else if (mainProp === 'pocket_watch' || mainProp === 'giant_clock' || mainProp === 'station_clock') {
    // Chain arc
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 5;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.arc(0, -108, 42, Math.PI * 1.1, Math.PI * 2.05);
    ctx.stroke();
    ctx.setLineDash([]);
    // Top crown
    ctx.fillStyle = '#d97706';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 3;
    roundRectPath(ctx, -16, -118, 32, 22, 6);
    ctx.fill(); ctx.stroke();
    // Watch body
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath(); ctx.arc(0, 0, 102, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#92400e';
    ctx.beginPath(); ctx.arc(0, 0, 92, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fefce8';
    ctx.beginPath(); ctx.arc(0, 0, 82, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Roman tick marks
    ctx.strokeStyle = '#1e1b4b';
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.lineWidth = i % 3 === 0 ? 4 : 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 66, Math.sin(a) * 66);
      ctx.lineTo(Math.cos(a) * 76, Math.sin(a) * 76);
      ctx.stroke();
    }
    // Sweeping hands (counterclockwise hint for mystery)
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 5.5;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(-t * 0.25 - 1.2) * 44, Math.sin(-t * 0.25 - 1.2) * 44); ctx.stroke();
    ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(-t * 1.15) * 62, Math.sin(-t * 1.15) * 62); ctx.stroke();
    ctx.fillStyle = '#dc2626';
    ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.fill();
    // Glass sheen crescent
    ctx.fillStyle = 'rgba(255,255,255,0.42)';
    ctx.beginPath();
    ctx.arc(-20, -24, 52, Math.PI * 0.9, Math.PI * 1.65);
    ctx.fill();
  } else if (mainProp === 'lotus_lantern' || mainProp === 'lantern') {
    // Water ripples below
    ctx.strokeStyle = rgbaFromHex(pal.glow, 0.35);
    ctx.lineWidth = 2.5;
    for (let r = 0; r < 3; r++) {
      const rp = ((t * 0.4 + r * 0.33) % 1);
      ctx.globalAlpha = (1 - rp) * 0.6;
      ctx.beginPath();
      ctx.ellipse(0, 62, 62 + rp * 110, 18 + rp * 22, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // Layered glowing lotus petals
    const layers = [
      { n: 7, rx: 40, ry: 82, y: 12, col: '#be123c', spread: 1.0 },
      { n: 5, rx: 32, ry: 68, y: 8, col: '#fb7185', spread: 0.72 },
      { n: 3, rx: 24, ry: 52, y: 2, col: '#fde68a', spread: 0.42 }
    ];
    layers.forEach((L) => {
      for (let i = 0; i < L.n; i++) {
        const ang = (i - (L.n - 1) / 2) * (0.48 * L.spread);
        ctx.save();
        ctx.translate(0, L.y);
        ctx.rotate(ang);
        ctx.fillStyle = L.col;
        ctx.strokeStyle = '#4c0519';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(0, 42);
        ctx.quadraticCurveTo(-L.rx, -10, 0, -L.ry);
        ctx.quadraticCurveTo(L.rx, -10, 0, 42);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.restore();
      }
    });
    // Flickering candle flame
    const fl = Math.sin(t * 9) * 3;
    ctx.fillStyle = '#fffbeb';
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.quadraticCurveTo(-14, -46, fl * 0.5, -72);
    ctx.quadraticCurveTo(14, -46, 0, -18);
    ctx.closePath();
    ctx.fill();
  } else if (mainProp === 'coffee_cup') {
    // Saucer
    ctx.fillStyle = '#d6d3d1';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(0, 72, 118, 28, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Handle
    ctx.strokeStyle = '#fef3c7';
    ctx.lineWidth = 14;
    ctx.beginPath(); ctx.arc(82, 8, 34, -Math.PI * 0.45, Math.PI * 0.45); ctx.stroke();
    ctx.strokeStyle = outline;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(82, 8, 41, -Math.PI * 0.45, Math.PI * 0.45); ctx.stroke();
    // Cup body
    ctx.fillStyle = '#fff7ed';
    ctx.beginPath();
    ctx.moveTo(-78, -50);
    ctx.quadraticCurveTo(-76, 68, 0, 72);
    ctx.quadraticCurveTo(76, 68, 78, -50);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    // Cel shade right side
    ctx.fillStyle = '#fed7aa';
    ctx.beginPath();
    ctx.moveTo(16, -48); ctx.quadraticCurveTo(18, 56, 0, 70);
    ctx.quadraticCurveTo(74, 66, 76, -48); ctx.closePath(); ctx.fill();
    // Coffee liquid rim
    ctx.fillStyle = '#451a03';
    ctx.beginPath(); ctx.ellipse(0, -50, 78, 20, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Little painted paper boat emblem
    ctx.fillStyle = '#38bdf8';
    ctx.strokeStyle = '#0c4a6e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-26, 20); ctx.lineTo(26, 20); ctx.lineTo(14, 34); ctx.lineTo(-14, 34); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-18, 20); ctx.lineTo(2, -4); ctx.lineTo(18, 20); ctx.closePath();
    ctx.fill(); ctx.stroke();
    // Curling anime steam ribbons
    ctx.strokeStyle = 'rgba(255, 251, 235, 0.72)';
    ctx.lineWidth = 6;
    [-30, 0, 30].forEach((sx, i) => {
      const ph = t * 2.1 + i * 1.4;
      ctx.globalAlpha = 0.38 + 0.3 * Math.sin(ph);
      ctx.beginPath();
      ctx.moveTo(sx, -68);
      ctx.bezierCurveTo(sx - 18 * Math.sin(ph), -108, sx + 18 * Math.cos(ph), -138, sx - 6, -172);
      ctx.stroke();
    });
    ctx.globalAlpha = 1;
  } else if (mainProp === 'hologram' || mainProp === 'neon_sign' || mainProp === 'drone') {
    // Rotating cyber holographic lock ring
    ctx.save();
    ctx.rotate(t * 0.55);
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(0, 0, 112, 0, Math.PI * 1.35); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 112, Math.PI * 1.5, Math.PI * 1.88); ctx.stroke();
    ctx.restore();
    ctx.save();
    ctx.rotate(-t * 0.85);
    ctx.strokeStyle = '#f472b6';
    ctx.lineWidth = 4;
    ctx.setLineDash([14, 10]);
    ctx.beginPath(); ctx.arc(0, 0, 82, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    // Audio waveform bars in center
    ctx.fillStyle = '#e0f2fe';
    for (let i = -5; i <= 5; i++) {
      const bh = 18 + Math.abs(Math.sin(t * 6.5 + i * 0.8)) * 54;
      roundRectPath(ctx, i * 11 - 3, -bh / 2, 6, bh, 3);
      ctx.fill();
    }
    ctx.fillStyle = '#22d3ee';
    ctx.font = '700 13px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('23:41 // LOCKED', 0, 146);
  } else if (mainProp === 'ancient_sword' || mainProp === 'key') {
    ctx.rotate(-0.62);
    // Blade glow
    ctx.strokeStyle = rgbaFromHex(pal.accent, 0.55);
    ctx.lineWidth = 24;
    ctx.beginPath(); ctx.moveTo(0, 110); ctx.lineTo(0, -145); ctx.stroke();
    // Metallic cel-shaded blade
    ctx.fillStyle = '#e2e8f0';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-14, 48); ctx.lineTo(-10, -130); ctx.lineTo(0, -158); ctx.lineTo(10, -130); ctx.lineTo(14, 48);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#64748b';
    ctx.beginPath();
    ctx.moveTo(0, 48); ctx.lineTo(0, -158); ctx.lineTo(10, -130); ctx.lineTo(14, 48);
    ctx.closePath(); ctx.fill();
    // Crossguard & glowing gem
    ctx.fillStyle = '#f59e0b';
    roundRectPath(ctx, -44, 44, 88, 18, 6);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = pal.accent;
    ctx.beginPath(); ctx.arc(0, 53, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#3f2e22';
    roundRectPath(ctx, -10, 62, 20, 68, 5);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath(); ctx.arc(0, 134, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else if (mainProp === 'compass') {
    ctx.fillStyle = '#d97706';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(0, 0, 102, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath(); ctx.arc(0, 0, 84, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, 74, 0, Math.PI * 2); ctx.stroke();
    ctx.save();
    ctx.rotate(Math.sin(t * 2.2) * 0.45 - 0.5);
    ctx.fillStyle = '#ef4444';
    ctx.beginPath(); ctx.moveTo(0, -68); ctx.lineTo(-14, 0); ctx.lineTo(14, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath(); ctx.moveTo(0, 68); ctx.lineTo(-14, 0); ctx.lineTo(14, 0); ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fill();
  } else if (mainProp === 'paper_plane') {
    ctx.rotate(-0.18 + Math.sin(t * 2.4) * 0.06);
    ctx.fillStyle = '#fffbeb';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(132, -32); ctx.lineTo(-118, -10); ctx.lineTo(-32, 34); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fed7aa';
    ctx.beginPath();
    ctx.moveTo(132, -32); ctx.lineTo(-32, 34); ctx.lineTo(-42, 74); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff1f2';
    ctx.beginPath();
    ctx.moveTo(132, -32); ctx.lineTo(-10, 48); ctx.lineTo(-32, 34); ctx.closePath();
    ctx.fill(); ctx.stroke();
  } else if (mainProp === 'silver_bell') {
    ctx.rotate(Math.sin(t * 3.1) * 0.14);
    ctx.fillStyle = '#f472b6';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, -82); ctx.lineTo(-36, -108); ctx.lineTo(-26, -68); ctx.closePath();
    ctx.moveTo(0, -82); ctx.lineTo(36, -108); ctx.lineTo(26, -68); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.moveTo(-66, 56);
    ctx.quadraticCurveTo(-56, -68, 0, -78);
    ctx.quadraticCurveTo(56, -68, 66, 56);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.ellipse(-20, -14, 14, 46, 0.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath(); ctx.arc(0, 68, 17, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }

  // Sparkling star glints drifting around hero object
  for (let i = 0; i < 6; i++) {
    const ang = t * 0.7 + i * 1.04;
    const rad = 118 + Math.sin(t * 2 + i) * 18;
    const px = Math.cos(ang) * rad;
    const py = Math.sin(ang) * rad * 0.72;
    const sz = 5 + Math.abs(Math.sin(t * 3.2 + i)) * 6;
    ctx.fillStyle = i % 2 === 0 ? '#ffffff' : pal.glow;
    ctx.beginPath();
    ctx.moveTo(px, py - sz);
    ctx.quadraticCurveTo(px + sz * 0.16, py - sz * 0.16, px + sz, py);
    ctx.quadraticCurveTo(px + sz * 0.16, py + sz * 0.16, px, py + sz);
    ctx.quadraticCurveTo(px - sz * 0.16, py + sz * 0.16, px - sz, py);
    ctx.quadraticCurveTo(px - sz * 0.16, py - sz * 0.16, px, py - sz);
    ctx.fill();
  }
  ctx.restore();
}

// ============================================================================
// WORLD BACKDROP ARCHITECTURE (12 DISTINCT MULTI-LAYER ANIME THEMES)
// ============================================================================

function drawWorldBackdrop(ctx, w, h, themeId, pal, t, seed, localT, props = []) {
  const horizonY = h * 0.64;
  const px = (localT - 0.5) * w * 0.055;

  // Far parallax layer (0.28x)
  ctx.save();
  ctx.translate(px * 0.28, 0);
  if (themeId === 'mountain_railway' || themeId === 'observatory_stars' || themeId === 'bamboo_mist_temple') {
    // Double ridge misty mountains with snowy caps on observatory/railway
    ctx.fillStyle = rgbaFromHex(pal.shadowTint || '#0f172a', 0.68);
    ctx.beginPath();
    ctx.moveTo(-60, horizonY);
    ctx.lineTo(w * 0.18, horizonY - h * 0.26);
    ctx.lineTo(w * 0.44, horizonY - h * 0.11);
    ctx.lineTo(w * 0.72, horizonY - h * 0.31);
    ctx.lineTo(w + 60, horizonY - h * 0.09);
    ctx.lineTo(w + 60, horizonY + 8);
    ctx.lineTo(-60, horizonY + 8);
    ctx.closePath();
    ctx.fill();

    if (themeId !== 'bamboo_mist_temple') {
      ctx.fillStyle = 'rgba(224, 242, 254, 0.22)';
      ctx.beginPath();
      ctx.moveTo(w * 0.72, horizonY - h * 0.31);
      ctx.lineTo(w * 0.61, horizonY - h * 0.21);
      ctx.lineTo(w * 0.69, horizonY - h * 0.23);
      ctx.lineTo(w * 0.76, horizonY - h * 0.19);
      ctx.lineTo(w * 0.84, horizonY - h * 0.22);
      ctx.closePath();
      ctx.fill();
    }
  } else if (themeId === 'cyber_neon_rain' || themeId === 'skyline_penthouse') {
    const bWidths = [0.14, 0.18, 0.15, 0.2, 0.16, 0.21];
    let bx = -w * 0.04;
    bWidths.forEach((bwFrac, idx) => {
      const bw = w * bwFrac;
      const bh = h * (0.28 + ((idx * 37 + seed) % 27) / 100);
      ctx.fillStyle = rgbaFromHex(pal.shadowTint || '#050814', 0.88);
      ctx.fillRect(bx, horizonY - bh, bw - 3, bh + 12);
      // Aviation beacon light
      if (idx % 2 === 1) {
        ctx.fillStyle = '#ef4444';
        ctx.globalAlpha = 0.45 + 0.55 * Math.abs(Math.sin(t * 2.8 + idx));
        ctx.beginPath();
        ctx.arc(bx + bw * 0.5, horizonY - bh - 4, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      // Crisp lit window grids
      ctx.fillStyle = idx % 3 === 0 ? pal.glow : pal.accent;
      for (let wy = horizonY - bh + 16; wy < horizonY - 18; wy += 15) {
        for (let wx = bx + 7; wx < bx + bw - 13; wx += 11) {
          const lit = ((Math.round(wx) * 7 + Math.round(wy) * 13 + seed) % 7);
          if (lit < 3) {
            ctx.globalAlpha = 0.18 + lit * 0.12;
            ctx.fillRect(wx, wy, 4.5, 6.5);
          }
        }
      }
      ctx.globalAlpha = 1;
      bx += bw;
    });
  } else if (themeId === 'golden_school_sunset') {
    // Distant silhouetted city ridge under radiant horizon
    ctx.fillStyle = 'rgba(76, 29, 102, 0.52)';
    ctx.beginPath();
    ctx.moveTo(-40, horizonY);
    for (let x = -20; x <= w + 40; x += w * 0.08) {
      const rh = 20 + ((Math.round(x) + seed) % 42);
      ctx.lineTo(x, horizonY - rh);
      ctx.lineTo(x + w * 0.055, horizonY - rh);
    }
    ctx.lineTo(w + 40, horizonY);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Midground signature architecture (0.62x parallax)
  ctx.save();
  ctx.translate(px * 0.62, 0);

  if (themeId === 'hanoi_midnight') {
    // Curved old quarter shophouses flanking narrow misty alley
    ctx.fillStyle = pal.silhouette;
    ctx.fillRect(-30, h * 0.22, w * 0.28, horizonY - h * 0.22);
    ctx.fillRect(w * 0.74, h * 0.2, w * 0.34, horizonY - h * 0.2);

    // Curved tiled eaves
    ctx.fillStyle = '#1f2937';
    ctx.beginPath();
    ctx.moveTo(-30, h * 0.23); ctx.lineTo(w * 0.33, h * 0.24); ctx.lineTo(w * 0.25, h * 0.17); ctx.lineTo(-30, h * 0.17); ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(w + 30, h * 0.21); ctx.lineTo(w * 0.68, h * 0.23); ctx.lineTo(w * 0.76, h * 0.15); ctx.lineTo(w + 30, h * 0.15); ctx.closePath(); ctx.fill();

    // Glowing warm amber French shuttered windows
    [[0.07, 0.3], [0.16, 0.42], [0.81, 0.29], [0.88, 0.44]].forEach(([fx, fy]) => {
      const ww = w * 0.072;
      const wh = h * 0.095;
      ctx.fillStyle = 'rgba(253, 224, 71, 0.25)';
      ctx.fillRect(w * fx - 4, h * fy - 4, ww + 8, wh + 8);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(w * fx, h * fy, ww, wh);
      ctx.strokeStyle = '#1e1b2e';
      ctx.lineWidth = 2;
      ctx.strokeRect(w * fx, h * fy, ww, wh);
      ctx.beginPath();
      ctx.moveTo(w * fx + ww * 0.5, h * fy); ctx.lineTo(w * fx + ww * 0.5, h * fy + wh);
      ctx.moveTo(w * fx, h * fy + wh * 0.5); ctx.lineTo(w * fx + ww, h * fy + wh * 0.5);
      ctx.stroke();
    });

    // Overhead power lines & swaying golden/red lanterns
    ctx.strokeStyle = 'rgba(30, 41, 59, 0.85)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(w * 0.24, h * 0.25);
    ctx.quadraticCurveTo(w * 0.5, h * 0.34, w * 0.76, h * 0.24);
    ctx.stroke();
    [0.37, 0.51, 0.65].forEach((fx, i) => {
      const lx = w * fx;
      const ly = h * (0.29 + (i === 1 ? 0.025 : 0)) + Math.sin(t * 2 + i) * 3;
      const glow = ctx.createRadialGradient(lx, ly + 8, 2, lx, ly + 8, w * 0.11);
      glow.addColorStop(0, i === 1 ? 'rgba(254, 240, 138, 0.58)' : 'rgba(248, 113, 113, 0.45)');
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(lx, ly + 8, w * 0.11, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = i === 1 ? '#fbbf24' : '#ef4444';
      ctx.beginPath(); ctx.ellipse(lx, ly + 8, 7.5, 10, 0, 0, Math.PI * 2); ctx.fill();
    });

    // Cast iron streetlamp volumetric amber cone
    const lpx = w * 0.22;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(lpx, horizonY + 8); ctx.lineTo(lpx, h * 0.31); ctx.lineTo(lpx + 28, h * 0.29); ctx.stroke();
    const cone = ctx.createLinearGradient(lpx + 28, h * 0.3, lpx + 28, horizonY + 30);
    cone.addColorStop(0, 'rgba(254, 240, 138, 0.32)');
    cone.addColorStop(1, 'rgba(251, 191, 36, 0)');
    ctx.fillStyle = cone;
    ctx.beginPath();
    ctx.moveTo(lpx + 22, h * 0.3);
    ctx.lineTo(lpx + 34, h * 0.3);
    ctx.lineTo(lpx + 128, horizonY + 30);
    ctx.lineTo(lpx - 72, horizonY + 30);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fef9c3';
    ctx.beginPath(); ctx.arc(lpx + 28, h * 0.3, 6.5, 0, Math.PI * 2); ctx.fill();
  } else if (themeId === 'cyber_neon_rain') {
    const drawNeon = (x, y, bw, bh, col, txt) => {
      ctx.save();
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.6;
      ctx.fillStyle = 'rgba(10, 14, 30, 0.85)';
      roundRectPath(ctx, x, y, bw, bh, 7);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = rgbaFromHex(col, 0.22);
      roundRectPath(ctx, x - 5, y - 5, bw + 10, bh + 10, 10);
      ctx.fill();
      ctx.fillStyle = col;
      ctx.font = `800 ${Math.max(11, Math.round(w * 0.032))}px Segoe UI, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(txt, x + bw / 2, y + bh * 0.64);
      ctx.restore();
    };
    drawNeon(w * 0.06, h * 0.23, w * 0.25, h * 0.075, '#22d3ee', 'KÝ ỨC 09');
    drawNeon(w * 0.69, h * 0.27, w * 0.25, h * 0.07, '#f472b6', '23:41');
    drawNeon(w * 0.09, h * 0.42, w * 0.16, h * 0.055, '#a855f7', 'AI LAB');

    // Orbiting hologram rings
    ctx.save();
    ctx.translate(w * 0.5, h * 0.38);
    ctx.rotate(t * 0.5);
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.62)';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(0, 0, Math.min(w, h) * 0.17, 0, Math.PI * 1.4); ctx.stroke();
    ctx.rotate(-t * 1.15);
    ctx.strokeStyle = 'rgba(244, 114, 182, 0.62)';
    ctx.beginPath(); ctx.arc(0, 0, Math.min(w, h) * 0.125, Math.PI * 0.2, Math.PI * 1.75); ctx.stroke();
    ctx.restore();

    // Cruising light drone
    const dx = ((t * w * 0.16) % (w * 1.3)) - w * 0.15;
    const dy = h * 0.19 + Math.sin(t * 3.1) * 7;
    ctx.fillStyle = '#0f172a';
    ctx.beginPath(); ctx.ellipse(dx, dy, 12, 4.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#22d3ee';
    ctx.beginPath(); ctx.arc(dx + 6, dy, 2.8, 0, Math.PI * 2); ctx.fill();
  } else if (themeId === 'ancient_lantern_river') {
    // Tiered curved pagoda silhouette on left bank
    ctx.fillStyle = pal.silhouette;
    [0, 1, 2].forEach((tier) => {
      const ty = h * (0.43 - tier * 0.055);
      const tw = w * (0.3 - tier * 0.06);
      ctx.beginPath();
      ctx.moveTo(w * 0.18 - tw * 0.68, ty);
      ctx.quadraticCurveTo(w * 0.18, ty - 26, w * 0.18 + tw * 0.68, ty);
      ctx.lineTo(w * 0.18 + tw * 0.48, ty + h * 0.055);
      ctx.lineTo(w * 0.18 - tw * 0.48, ty + h * 0.055);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fb923c';
      ctx.fillRect(w * 0.18 - tw * 0.18, ty + 6, tw * 0.36, 12);
      ctx.fillStyle = pal.silhouette;
    });
    // Wooden sampan boat
    const boatX = w * 0.54 + Math.sin(t * 0.85) * 14;
    const boatY = horizonY + h * 0.06;
    ctx.fillStyle = '#180c12';
    ctx.beginPath();
    ctx.moveTo(boatX - 58, boatY - 2);
    ctx.quadraticCurveTo(boatX, boatY + 22, boatX + 64, boatY - 10);
    ctx.lineTo(boatX + 42, boatY + 14);
    ctx.lineTo(boatX - 44, boatY + 14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath(); ctx.arc(boatX + 54, boatY - 14, 5, 0, Math.PI * 2); ctx.fill();

    // Floating glowing lotus lanterns across perspective river
    for (let i = 0; i < 8; i++) {
      const lx = ((w * 0.08 + i * w * 0.13 + t * (10 + (i % 3) * 4)) % (w * 0.96)) + w * 0.02;
      const ly = horizonY + h * (0.03 + (i % 4) * 0.052);
      const scale = 0.68 + (i % 4) * 0.18;
      const gl = ctx.createRadialGradient(lx, ly, 1, lx, ly, 26 * scale);
      gl.addColorStop(0, '#fef9c3');
      gl.addColorStop(0.45, 'rgba(251, 146, 60, 0.52)');
      gl.addColorStop(1, 'rgba(251, 146, 60, 0)');
      ctx.fillStyle = gl;
      ctx.beginPath(); ctx.arc(lx, ly, 26 * scale, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = i % 2 === 0 ? '#fb7185' : '#fb923c';
      ctx.beginPath(); ctx.ellipse(lx, ly, 8 * scale, 4.5 * scale, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fffbeb';
      ctx.beginPath(); ctx.arc(lx, ly - 1.5 * scale, 3 * scale, 0, Math.PI * 2); ctx.fill();
    }
  } else if (themeId === 'observatory_stars') {
    // Glowing constellation lines
    const pts = [[0.18, 0.16], [0.33, 0.11], [0.46, 0.2], [0.64, 0.14], [0.78, 0.23]];
    ctx.strokeStyle = 'rgba(165, 180, 252, 0.52)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    pts.forEach(([fx, fy], i) => {
      if (i === 0) ctx.moveTo(w * fx, h * fy);
      else ctx.lineTo(w * fx, h * fy);
    });
    ctx.stroke();
    pts.forEach(([fx, fy]) => {
      ctx.fillStyle = '#e0e7ff';
      ctx.beginPath(); ctx.arc(w * fx, h * fy, 3.8, 0, Math.PI * 2); ctx.fill();
    });

    // Observatory open dome + brass refractor telescope
    ctx.fillStyle = pal.silhouette;
    ctx.beginPath();
    ctx.arc(w * 0.5, horizonY + 4, Math.min(w, h) * 0.36, Math.PI, 0);
    ctx.fill();
    ctx.save();
    ctx.translate(w * 0.5, horizonY - h * 0.08);
    ctx.rotate(-0.56 + Math.sin(t * 0.38) * 0.045);
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2.4;
    roundRectPath(ctx, -12, -h * 0.23, 24, h * 0.23, 4);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e0e7ff';
    ctx.beginPath(); ctx.ellipse(0, -h * 0.23, 14, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  } else if (themeId === 'mountain_railway') {
    // Stone viaduct arches
    ctx.fillStyle = pal.silhouette;
    ctx.fillRect(-30, horizonY - 14, w + 60, 16);
    for (let ax = -10; ax < w + 20; ax += w * 0.22) {
      ctx.beginPath();
      ctx.arc(ax + w * 0.11, horizonY + 20, w * 0.082, Math.PI, 0);
      ctx.lineTo(ax + w * 0.192, horizonY + 95);
      ctx.lineTo(ax + w * 0.028, horizonY + 95);
      ctx.closePath();
      ctx.fill();
    }
    // Vintage illuminated steam train
    const trainX = w * 0.1 + Math.sin(t * 0.55) * 12;
    const trainY = horizonY - h * 0.125;
    ctx.fillStyle = '#0e3c4c';
    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = 2;
    roundRectPath(ctx, trainX, trainY, w * 0.72, h * 0.112, 10);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fef08a';
    for (let wx = trainX + 18; wx < trainX + w * 0.58; wx += w * 0.115) {
      roundRectPath(ctx, wx, trainY + 14, w * 0.072, h * 0.048, 4);
      ctx.fill();
    }
    // Billowing cel steam clouds from stack
    for (let st = 0; st < 4; st++) {
      const sp = (t * 0.5 + st * 0.25) % 1;
      ctx.fillStyle = `rgba(224, 242, 254, ${(1 - sp) * 0.45})`;
      ctx.beginPath();
      ctx.arc(trainX + w * 0.62 - sp * w * 0.36, trainY - 12 - sp * h * 0.12, 12 + sp * 28, 0, Math.PI * 2);
      ctx.fill();
    }
    const cone = ctx.createLinearGradient(trainX + w * 0.72, trainY + 28, w + 40, trainY + 28);
    cone.addColorStop(0, 'rgba(254, 240, 138, 0.58)');
    cone.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = cone;
    ctx.beginPath();
    ctx.moveTo(trainX + w * 0.72, trainY + 26);
    ctx.lineTo(w + 60, trainY - 30);
    ctx.lineTo(w + 60, trainY + 88);
    ctx.closePath();
    ctx.fill();
  } else if (themeId === 'sunken_clocktower') {
    const cx = w * 0.5;
    const cy = h * 0.34;
    const cr = Math.min(w, h) * 0.27;
    // Interlocking brass gears
    const drawGear = (gx, gy, r, teeth, spd, col) => {
      ctx.save();
      ctx.translate(gx, gy);
      ctx.rotate(t * spd);
      ctx.strokeStyle = col;
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(0, 0, r * 0.85, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, r * 0.3, 0, Math.PI * 2); ctx.stroke();
      for (let i = 0; i < teeth; i++) {
        const a = (i / teeth) * Math.PI * 2;
        ctx.fillStyle = col;
        ctx.save();
        ctx.rotate(a);
        ctx.fillRect(-4, -r - 6, 8, 12);
        ctx.restore();
      }
      ctx.restore();
    };
    drawGear(cx - cr * 0.9, cy + cr * 0.5, cr * 0.52, 12, 0.28, 'rgba(245, 158, 11, 0.42)');
    drawGear(cx + cr * 0.92, cy - cr * 0.35, cr * 0.38, 10, -0.4, 'rgba(216, 180, 254, 0.36)');

    // Luminous Roman clockface
    const cg = ctx.createRadialGradient(cx, cy, 8, cx, cy, cr * 1.25);
    cg.addColorStop(0, 'rgba(254, 243, 199, 0.86)');
    cg.addColorStop(0.55, 'rgba(192, 132, 252, 0.32)');
    cg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = cg;
    ctx.beginPath(); ctx.arc(cx, cy, cr * 1.25, 0, Math.PI * 2); ctx.fill();

    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 3.6;
    ctx.beginPath(); ctx.arc(cx, cy, cr, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#312e81';
    ctx.font = `700 ${Math.round(cr * 0.16)}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.fillText('XII', cx, cy - cr * 0.74);
    ctx.fillText('VI', cx, cy + cr * 0.84);
    ctx.fillText('IX', cx - cr * 0.76, cy + cr * 0.06);
    ctx.fillText('III', cx + cr * 0.76, cy + cr * 0.06);

    ctx.strokeStyle = '#0f172a';
    ctx.lineCap = 'round';
    ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(-t * 0.25) * cr * 0.5, cy + Math.sin(-t * 0.25) * cr * 0.5); ctx.stroke();
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(-t * 0.9) * cr * 0.72, cy + Math.sin(-t * 0.9) * cr * 0.72); ctx.stroke();
  } else if (themeId === 'midnight_cafe') {
    // Cozy warm timber facade & rain-streaked multi-pane glass
    ctx.fillStyle = '#20100a';
    ctx.fillRect(w * 0.05, h * 0.22, w * 0.9, horizonY - h * 0.22);
    const wg = ctx.createLinearGradient(w * 0.12, h * 0.26, w * 0.88, h * 0.56);
    wg.addColorStop(0, 'rgba(254, 215, 170, 0.36)');
    wg.addColorStop(0.5, 'rgba(251, 191, 36, 0.24)');
    wg.addColorStop(1, 'rgba(217, 119, 6, 0.16)');
    ctx.fillStyle = wg;
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 3;
    roundRectPath(ctx, w * 0.1, h * 0.27, w * 0.8, h * 0.28, 10);
    ctx.fill(); ctx.stroke();

    // Window panes + glowing Edison bulbs
    ctx.strokeStyle = '#3b1d11';
    ctx.lineWidth = 4;
    [0.36, 0.64].forEach(fx => {
      ctx.beginPath(); ctx.moveTo(w * fx, h * 0.27); ctx.lineTo(w * fx, h * 0.55); ctx.stroke();
    });
    [0.24, 0.5, 0.76].forEach((fx, i) => {
      const bx = w * fx;
      const by = h * 0.35 + (i % 2) * 8;
      ctx.strokeStyle = 'rgba(254, 240, 138, 0.5)';
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(bx, h * 0.27); ctx.lineTo(bx, by); ctx.stroke();
      const bg = ctx.createRadialGradient(bx, by, 2, bx, by, 34);
      bg.addColorStop(0, '#fffbeb');
      bg.addColorStop(0.5, 'rgba(251, 191, 36, 0.42)');
      bg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = bg;
      ctx.beginPath(); ctx.arc(bx, by, 34, 0, Math.PI * 2); ctx.fill();
    });
    ctx.fillStyle = '#fde68a';
    ctx.font = `800 ${Math.max(14, Math.round(w * 0.042))}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.fillText('CAFÉ 00:00', w * 0.5, h * 0.23);
  } else if (themeId === 'golden_school_sunset') {
    // Rooftop railing + crisp diamond chain-link glare catching sunset
    ctx.fillStyle = pal.silhouette;
    ctx.fillRect(-20, horizonY - 10, w + 40, 14);
    ctx.strokeStyle = 'rgba(254, 215, 170, 0.35)';
    ctx.lineWidth = 1.1;
    const fenceTop = horizonY - h * 0.14;
    for (let x = -40; x < w + 80; x += 26) {
      ctx.beginPath(); ctx.moveTo(x, fenceTop); ctx.lineTo(x + 66, horizonY - 10); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + 66, fenceTop); ctx.lineTo(x, horizonY - 10); ctx.stroke();
    }
    ctx.strokeStyle = '#24123d';
    ctx.lineWidth = 3;
    for (let rx = 0; rx <= w; rx += w * 0.2) {
      ctx.beginPath(); ctx.moveTo(rx, fenceTop); ctx.lineTo(rx, horizonY); ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(-20, fenceTop); ctx.lineTo(w + 20, fenceTop); ctx.stroke();
  } else if (themeId === 'bamboo_mist_temple') {
    // Multi-layered swaying bamboo stalks with joints & temple archway
    for (let i = 0; i < 11; i++) {
      const bx = w * (0.04 + i * 0.095);
      const sway = Math.sin(t * 1.1 + i * 0.8) * 6;
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(16, 185, 129, 0.38)' : 'rgba(6, 78, 59, 0.65)';
      ctx.lineWidth = 4 + (i % 3) * 2.5;
      ctx.beginPath();
      ctx.moveTo(bx, horizonY + 14);
      ctx.quadraticCurveTo(bx + sway * 0.5, h * 0.34, bx + sway, h * 0.04);
      ctx.stroke();
    }
    // Ancient stone temple gate silhouette
    ctx.fillStyle = '#07221d';
    ctx.fillRect(w * 0.34, horizonY - h * 0.16, w * 0.045, h * 0.16);
    ctx.fillRect(w * 0.615, horizonY - h * 0.16, w * 0.045, h * 0.16);
    ctx.beginPath();
    ctx.moveTo(w * 0.27, horizonY - h * 0.155);
    ctx.quadraticCurveTo(w * 0.5, horizonY - h * 0.22, w * 0.73, horizonY - h * 0.155);
    ctx.lineTo(w * 0.69, horizonY - h * 0.13);
    ctx.lineTo(w * 0.31, horizonY - h * 0.13);
    ctx.closePath();
    ctx.fill();
  } else if (themeId === 'coastal_lighthouse') {
    // Occasional distant lightning fork
    const boltPhase = (t * 0.35 + (seed % 5) * 0.18) % 1;
    if (boltPhase < 0.05) {
      ctx.save();
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(w * 0.28, 0); ctx.lineTo(w * 0.24, h * 0.16); ctx.lineTo(w * 0.3, h * 0.22); ctx.lineTo(w * 0.22, h * 0.42);
      ctx.stroke();
      ctx.restore();
    }
    // Dramatic cliff + striped lighthouse + volumetric sweeping beam
    ctx.fillStyle = pal.silhouette;
    ctx.beginPath();
    ctx.moveTo(w * 0.62, horizonY + 12);
    ctx.lineTo(w * 0.71, h * 0.43);
    ctx.lineTo(w * 0.96, h * 0.45);
    ctx.lineTo(w + 30, horizonY + 12);
    ctx.closePath();
    ctx.fill();

    const lhx = w * 0.81;
    const lhy = h * 0.22;
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(lhx - 11, lhy, 22, h * 0.22);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(lhx - 11, lhy + h * 0.05, 22, h * 0.045);
    ctx.fillRect(lhx - 11, lhy + h * 0.14, 22, h * 0.045);

    const beamAngle = -2.88 + Math.sin(t * 1.1) * 0.26;
    const bg = ctx.createLinearGradient(lhx, lhy + 4, lhx + Math.cos(beamAngle) * w * 1.15, lhy + Math.sin(beamAngle) * w * 1.15);
    bg.addColorStop(0, 'rgba(254, 249, 195, 0.82)');
    bg.addColorStop(1, 'rgba(254, 249, 195, 0)');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.moveTo(lhx, lhy + 4);
    ctx.lineTo(lhx + Math.cos(beamAngle - 0.16) * w * 1.2, lhy + Math.sin(beamAngle - 0.16) * w * 1.2);
    ctx.lineTo(lhx + Math.cos(beamAngle + 0.16) * w * 1.2, lhy + Math.sin(beamAngle + 0.16) * w * 1.2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fef9c3';
    ctx.beginPath(); ctx.arc(lhx, lhy + 4, 8, 0, Math.PI * 2); ctx.fill();
  } else if (themeId === 'cloud_sanctuary') {
    // Sea of layered luminous pastel clouds
    [
      { fy: 0.44, col: 'rgba(196, 181, 253, 0.55)', off: 0 },
      { fy: 0.52, col: 'rgba(245, 208, 254, 0.72)', off: 1.5 },
      { fy: 0.61, col: 'rgba(255, 255, 255, 0.92)', off: 3.1 }
    ].forEach((band) => {
      ctx.fillStyle = band.col;
      ctx.beginPath();
      ctx.moveTo(-40, h);
      for (let x = -30; x <= w + 50; x += w * 0.16) {
        const cy = h * band.fy + Math.sin(t * 0.9 + x * 0.02 + band.off) * 7;
        ctx.arc(x, cy, w * 0.13, Math.PI, 0);
      }
      ctx.lineTo(w + 50, h);
      ctx.closePath();
      ctx.fill();
    });
  } else {
    // skyline_penthouse sleek glass curtain wall mullions
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.34)';
    ctx.lineWidth = 3;
    for (let gx = w * 0.2; gx < w; gx += w * 0.2) {
      ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, horizonY + 8); ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(0, h * 0.28); ctx.lineTo(w, h * 0.28); ctx.stroke();
  }

  ctx.restore();

  // Foreground ground / wet reflection plane
  const groundGrad = ctx.createLinearGradient(0, horizonY, 0, h);
  groundGrad.addColorStop(0, themeId === 'ancient_lantern_river' ? '#2c1220' : pal.ground);
  groundGrad.addColorStop(0.6, pal.shadowTint || '#050814');
  groundGrad.addColorStop(1, '#020617');
  ctx.fillStyle = groundGrad;
  ctx.fillRect(0, horizonY, w, h - horizonY);

  // Perspective shimmer streaks & rain puddle ripples
  ctx.save();
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 10; i++) {
    const frac = i / 10;
    const ry = horizonY + 10 + frac * ((h - horizonY) * 0.88);
    const rw = w * (0.1 + (i % 3) * 0.08 + frac * 0.12);
    const rx = ((w * 0.15 + i * 57 + Math.sin(t * 1.4 + i) * 16) % (w - rw * 0.5));
    ctx.globalAlpha = 0.14 + (1 - frac) * 0.18;
    ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx + rw, ry); ctx.stroke();
  }
  const isRainy = themeId === 'hanoi_midnight' || themeId === 'cyber_neon_rain' || themeId === 'coastal_lighthouse' || themeId === 'midnight_cafe';
  if (isRainy) {
    ctx.strokeStyle = rgbaFromHex(pal.glow, 0.35);
    for (let p = 0; p < 5; p++) {
      const rp = (t * 0.9 + p * 0.2) % 1;
      const pxr = (((seed * (p + 5) * 31) % 850) / 1000 + 0.08) * w;
      const pyr = horizonY + ((h - horizonY) * (0.2 + (p % 3) * 0.22));
      ctx.globalAlpha = (1 - rp) * 0.45;
      ctx.beginPath(); ctx.ellipse(pxr, pyr, 6 + rp * 26, 2 + rp * 6.5, 0, 0, Math.PI * 2); ctx.stroke();
    }
  }
  ctx.restore();
}

// ============================================================================
// KYOTO ANIMATION / SHINKAI CEL-SHADED 2D ANIME CHARACTER ENGINE
// ============================================================================

function getCharacterMeta(story, role) {
  const chars = Array.isArray(story?.characters) ? story.characters : [];
  if (role === 'charB') return chars.find(c => /\[NỮ/i.test(c.tag)) || chars[1] || null;
  if (role === 'charChild') return chars.find(c => /\[TRẺ/i.test(c.tag)) || chars[3] || null;
  if (role === 'charElder') return chars.find(c => /\[(ÔNG|BÀ)/i.test(c.tag)) || chars[2] || null;
  return chars.find(c => /\[NAM/i.test(c.tag)) || chars[0] || null;
}

function drawStylizedHand(ctx, hx, hy, gesture = 'relax', skin, outline, angle = 0) {
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(angle);
  ctx.fillStyle = skin;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  if (gesture === 'point') {
    ctx.moveTo(-5, 3);
    ctx.lineTo(-4, -5);
    ctx.lineTo(-2, -16);
    ctx.lineTo(2, -16);
    ctx.lineTo(2, -5);
    ctx.lineTo(6, -3);
    ctx.lineTo(5, 5);
    ctx.closePath();
  } else if (gesture === 'open' || gesture === 'reach') {
    ctx.moveTo(-6, 5);
    ctx.lineTo(-8, -8);
    ctx.lineTo(-5, -13);
    ctx.lineTo(-2, -6);
    ctx.lineTo(-1, -15);
    ctx.lineTo(2, -15);
    ctx.lineTo(3, -6);
    ctx.lineTo(6, -12);
    ctx.lineTo(8, -9);
    ctx.lineTo(6, 5);
    ctx.closePath();
  } else {
    ctx.ellipse(0, 0, 5.8, 7.2, 0.15, 0, Math.PI * 2);
  }
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawAnimeCharacter(ctx, cx, baseY, scale, opts = {}) {
  const {
    role = 'charA',
    emotion = 'neutral',
    action = 'talk',
    rimColor = '#fef08a',
    tintColor = '#1e293b',
    t = 0,
    isSpeaking = false,
    voiceLevel = 0,
    isFocused = true,
    faceDir = 1,
    gazeX = 0,
    gazeY = 0,
    silhouetteMode = false,
    isFemaleHint = null
  } = opts;

  const basePresets = {
    charA: {
      isFemale: false, isChild: false, isElder: false,
      skin: '#ffe1cf', skinShade: '#e3ad94',
      hair: '#1e293b', hairShade: '#0d1424', hairHi: '#93c5fd',
      irisTop: '#1e3a8a', irisMid: '#2563eb', irisBot: '#7dd3fc',
      outfit: '#1e334f', outfitShade: '#0f1c2e', shirt: '#f8fafc', scarf: '#dc2626',
      pants: '#172033', outline: '#1b1626'
    },
    charB: {
      isFemale: true, isChild: false, isElder: false,
      skin: '#ffebe2', skinShade: '#edb8a8',
      hair: '#5e2b33', hairShade: '#32141a', hairHi: '#fda4af',
      irisTop: '#064e3b', irisMid: '#059669', irisBot: '#6ee7b7',
      outfit: '#881337', outfitShade: '#500d24', shirt: '#fffbeb', scarf: '#fbbf24',
      pants: '#2e1d52', outline: '#29131c'
    },
    charChild: {
      isFemale: false, isChild: true, isElder: false,
      skin: '#ffe6d6', skinShade: '#eab59c',
      hair: '#57280a', hairShade: '#301404', hairHi: '#fcd34d',
      irisTop: '#92400e', irisMid: '#d97706', irisBot: '#fef08a',
      outfit: '#0284c7', outfitShade: '#075985', shirt: '#fef9c3', scarf: '#fb7185',
      pants: '#1e3a8a', outline: '#241612'
    },
    charElder: {
      isFemale: false, isChild: false, isElder: true,
      skin: '#f4d3c2', skinShade: '#cba08e',
      hair: '#cbd5e1', hairShade: '#8b9ab0', hairHi: '#ffffff',
      irisTop: '#334155', irisMid: '#475569', irisBot: '#94a3b8',
      outfit: '#3f3d3b', outfitShade: '#242220', shirt: '#f5f5f4', scarf: '#0f766e',
      pants: '#1c1917', outline: '#1c1917'
    }
  };
  const cfg = { ...(basePresets[role] || basePresets.charA) };
  if (typeof isFemaleHint === 'boolean') {
    cfg.isFemale = isFemaleHint;
    if (cfg.isChild && cfg.isFemale) {
      cfg.outfit = '#db2777'; cfg.outfitShade = '#9d174d'; cfg.scarf = '#fde047';
    } else if (cfg.isElder && cfg.isFemale) {
      cfg.outfit = '#581c87'; cfg.outfitShade = '#3b0764'; cfg.scarf = '#fda4af';
    }
  }

  ctx.save();
  const isRun = action === 'run';
  const isWalk = action === 'walk';
  const isCry = action === 'cry';
  const isBow = action === 'bow';
  const breath = Math.sin(t * (isRun ? 9 : 2.3) + cx * 0.015) * (isRun ? 4.2 : 2.2);
  const walkBob = isWalk ? Math.abs(Math.sin(t * 5.2)) * 5.2 : (isRun ? Math.abs(Math.sin(t * 10.4)) * 9 : 0);
  const ageScale = cfg.isChild ? 0.78 : (cfg.isElder ? 0.96 : 1.0);
  const focusScale = isFocused ? 1.03 : 0.94;
  const s = scale * focusScale * ageScale;
  const shakeX = (emotion === 'shock' || isCry) ? Math.sin(t * 36) * (isCry ? 1.1 : 1.8) : 0;

  ctx.translate(cx + shakeX, baseY - breath - walkBob);
  ctx.scale(s * faceDir, s);
  if (!isFocused && !silhouetteMode) ctx.globalAlpha = 0.86;

  // Ground contact shadow
  if (!silhouetteMode) {
    ctx.save();
    ctx.fillStyle = 'rgba(2, 6, 23, 0.42)';
    ctx.beginPath();
    ctx.ellipse(0, 8 + walkBob, 36, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Rim light aura behind silhouette
  const aura = ctx.createRadialGradient(0, -118, 12, 0, -118, 118);
  aura.addColorStop(0, rgbaFromHex(rimColor, silhouetteMode ? 0.12 : (isFocused ? 0.36 : 0.14)));
  aura.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = aura;
  ctx.beginPath(); ctx.arc(0, -118, 118, 0, Math.PI * 2); ctx.fill();

  const lw = 2.1;
  ctx.lineWidth = lw;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = silhouetteMode ? '#030612' : cfg.outline;

  const wind = Math.sin(t * (isRun ? 8.5 : 2.6) + cx * 0.02) * (isRun ? 14 : 6.5) + (isRun ? -16 : (isWalk ? -5 : 0));
  const bodyLean = isRun ? 0.16 : (isBow ? 0.18 : (action === 'reach' ? 0.09 : (isWalk ? 0.04 : 0)));
  const headTilt = isBow ? 0.22 : (isCry ? 0.16 : (emotion === 'wonder' ? -0.08 : (emotion === 'happy' || action === 'smile' ? -0.06 : (isSpeaking ? Math.sin(t * 4.5) * 0.035 : 0))));

  ctx.save();
  ctx.rotate(bodyLean);

  // 1. Back flowing hair layer
  if (cfg.isFemale && !cfg.isElder) {
    ctx.fillStyle = silhouetteMode ? '#070b18' : cfg.hair;
    ctx.beginPath();
    ctx.moveTo(-29, -138);
    ctx.quadraticCurveTo(-48 - wind * 0.65, -88, -36 - wind * 1.15, -18);
    ctx.quadraticCurveTo(-18 - wind * 0.7, -8, -4 - wind * 0.4, -24);
    ctx.quadraticCurveTo(18 - wind * 0.6, -12, 34 - wind * 0.85, -24);
    ctx.quadraticCurveTo(42 - wind * 0.35, -88, 28, -138);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    if (!silhouetteMode) {
      ctx.fillStyle = cfg.hairShade;
      ctx.beginPath();
      ctx.moveTo(-26, -98);
      ctx.quadraticCurveTo(-36 - wind * 0.6, -54, -24 - wind * 0.9, -20);
      ctx.lineTo(14 - wind * 0.5, -24);
      ctx.lineTo(12, -98);
      ctx.closePath();
      ctx.fill();
    }
  } else if (cfg.isFemale && cfg.isElder) {
    // Classic silver hair bun for grandmother
    ctx.fillStyle = silhouetteMode ? '#070b18' : cfg.hair;
    ctx.beginPath(); ctx.arc(-20, -158, 16, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }

  // 2. Legs / pleated skirt
  const stride = isRun ? Math.sin(t * 10.4) * 18 : (isWalk ? Math.sin(t * 5.2) * 9 : 0);
  if (cfg.isFemale && !cfg.isElder) {
    ctx.fillStyle = silhouetteMode ? '#070b18' : cfg.pants;
    ctx.beginPath();
    ctx.moveTo(-22, -52);
    ctx.lineTo(-38 - stride * 0.35 - wind * 0.25, 2);
    ctx.lineTo(38 + stride * 0.35 - wind * 0.15, 2);
    ctx.lineTo(22, -52);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    if (!silhouetteMode) {
      // Crisp pleated fold shadows
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
      ctx.lineWidth = 2;
      [-16, -2, 12, 24].forEach(fx => {
        ctx.beginPath(); ctx.moveTo(fx * 0.6, -48); ctx.lineTo(fx, 1); ctx.stroke();
      });
      ctx.strokeStyle = cfg.outline;
      ctx.lineWidth = lw;
    }
  } else {
    ctx.fillStyle = silhouetteMode ? '#070b18' : cfg.pants;
    ctx.beginPath();
    ctx.moveTo(-21, -46);
    ctx.lineTo(-27 - stride, 8);
    ctx.lineTo(-6 - stride, 8);
    ctx.lineTo(0, -24);
    ctx.lineTo(6 + stride, 8);
    ctx.lineTo(27 + stride, 8);
    ctx.lineTo(21, -46);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
  }

  // 3. Back arm (for dynamic silhouettes)
  if (!silhouetteMode) {
    ctx.fillStyle = cfg.outfitShade;
    ctx.beginPath();
    const bSwing = action === 'reach' ? -30 : (isRun ? -stride * 1.4 : (isWalk ? stride * 0.6 : 0));
    ctx.moveTo(-26, -98);
    ctx.quadraticCurveTo(-40, -74, -36 - bSwing * 0.2, -46 + bSwing);
    ctx.lineTo(-25 - bSwing * 0.2, -45 + bSwing);
    ctx.quadraticCurveTo(-27, -70, -18, -86);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
  }

  // 4. Tailored anime coat / torso
  const shoulderW = cfg.isFemale ? 25 : (cfg.isChild ? 22 : 31);
  ctx.fillStyle = silhouetteMode ? '#090e1f' : cfg.outfit;
  ctx.beginPath();
  ctx.moveTo(-shoulderW, -96);
  ctx.quadraticCurveTo(0, -108, shoulderW, -96);
  ctx.quadraticCurveTo(shoulderW + 4, -64, shoulderW + (cfg.isFemale ? 2 : 7) - wind * 0.14, -30);
  ctx.quadraticCurveTo(0, -20, -shoulderW - (cfg.isFemale ? 2 : 7) - wind * 0.18, -30);
  ctx.quadraticCurveTo(-shoulderW - 4, -64, -shoulderW, -96);
  ctx.closePath();
  ctx.fill(); ctx.stroke();

  if (!silhouetteMode) {
    // Hard cel shadow along opposite side of rim light
    ctx.fillStyle = cfg.outfitShade;
    ctx.beginPath();
    ctx.moveTo(-shoulderW, -96);
    ctx.lineTo(-6, -102);
    ctx.lineTo(-10, -24);
    ctx.lineTo(-shoulderW - 6 - wind * 0.18, -30);
    ctx.closePath();
    ctx.fill();

    // Soft shirt V-neck & lapels
    ctx.fillStyle = cfg.shirt;
    ctx.beginPath();
    ctx.moveTo(-12, -102); ctx.lineTo(12, -102); ctx.lineTo(0, -64); ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Fluttering scarf tail physics
    ctx.fillStyle = cfg.scarf;
    ctx.beginPath();
    ctx.moveTo(-17, -100);
    ctx.quadraticCurveTo(0, -88, 17, -100);
    ctx.lineTo(14, -84);
    ctx.quadraticCurveTo(0, -76, -14, -84);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-8, -86);
    ctx.quadraticCurveTo(-24 - wind * 0.7, -64, -18 - wind * 1.45, -36);
    ctx.lineTo(-4 - wind * 1.25, -40);
    ctx.quadraticCurveTo(-8 - wind * 0.5, -62, 4, -82);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Sharp rim light edge highlight on coat shoulder
    ctx.save();
    ctx.strokeStyle = rimColor;
    ctx.lineWidth = 3;
    ctx.globalAlpha = 0.78;
    ctx.beginPath();
    ctx.moveTo(shoulderW - 3, -95);
    ctx.quadraticCurveTo(shoulderW + 6, -68, shoulderW + 7, -34);
    ctx.stroke();
    ctx.restore();
  }

  // 5. Front articulated arm + hand gesture matching `action`
  if (!silhouetteMode) {
    let elbowX = shoulderW + 14;
    let elbowY = -72;
    let handX = shoulderW + 10;
    let handY = -44;
    let gesture = 'relax';
    let hAng = 0.1;

    if (action === 'point') {
      elbowX = shoulderW + 20; elbowY = -88; handX = shoulderW + 46; handY = -108; gesture = 'point'; hAng = 1.15;
    } else if (action === 'reach') {
      elbowX = shoulderW + 26; elbowY = -98; handX = shoulderW + 58; handY = -126; gesture = 'reach'; hAng = 0.9;
    } else if (action === 'talk' || isSpeaking) {
      const wv = Math.sin(t * 7.8) * 9;
      elbowX = shoulderW + 16; elbowY = -72; handX = shoulderW + 24; handY = -92 + wv; gesture = 'open'; hAng = -0.35;
    } else if (action === 'cry') {
      elbowX = shoulderW + 12; elbowY = -86; handX = 12; handY = -114; gesture = 'open'; hAng = -0.5;
    } else if (action === 'smile' || isBow) {
      elbowX = shoulderW + 10; elbowY = -66; handX = 10; handY = -58; gesture = 'relax'; hAng = -1.2;
    } else if (isWalk || isRun) {
      const sw = isRun ? stride * 1.45 : stride * 0.9;
      elbowX = shoulderW + 12 + sw * 0.4; elbowY = -72 - Math.abs(sw) * 0.2;
      handX = shoulderW + 14 + sw; handY = -46 - Math.abs(sw) * 0.45; gesture = 'relax';
    }

    ctx.fillStyle = cfg.outfit;
    ctx.beginPath();
    ctx.moveTo(shoulderW - 4, -95);
    ctx.quadraticCurveTo(elbowX + 8, elbowY - 8, handX + 5, handY - 4);
    ctx.lineTo(handX - 5, handY + 5);
    ctx.quadraticCurveTo(elbowX - 6, elbowY + 8, shoulderW - 8, -76);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    drawStylizedHand(ctx, handX, handY, gesture, cfg.skin, cfg.outline, hAng);
  }

  // 6. Neck + sculpted anime head
  ctx.fillStyle = silhouetteMode ? '#090e1f' : cfg.skin;
  ctx.fillRect(-8, -114, 16, 17);
  if (!silhouetteMode) {
    ctx.fillStyle = cfg.skinShade;
    ctx.beginPath();
    ctx.moveTo(-8, -114); ctx.lineTo(8, -114); ctx.lineTo(8, -104); ctx.quadraticCurveTo(0, -98, -8, -106); ctx.closePath();
    ctx.fill();
  }

  ctx.save();
  ctx.translate(0, -138);
  ctx.rotate(headTilt);

  // Soft anime ear peeking beside side-locks
  if (!silhouetteMode) {
    ctx.fillStyle = cfg.skin;
    ctx.beginPath(); ctx.ellipse(-25, 4, 5, 8.5, -0.15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }

  // Graceful chin & jaw silhouette
  ctx.fillStyle = silhouetteMode ? '#090e1f' : cfg.skin;
  ctx.beginPath();
  ctx.moveTo(-26, -12);
  ctx.quadraticCurveTo(-26, 20, -13, 30);
  ctx.quadraticCurveTo(0, 41, 13, 30);
  ctx.quadraticCurveTo(26, 20, 26, -12);
  ctx.quadraticCurveTo(25, -39, 0, -39);
  ctx.quadraticCurveTo(-25, -39, -26, -12);
  ctx.closePath();
  ctx.fill(); ctx.stroke();

  if (silhouetteMode) {
    // Rim-lit silhouette outline around head
    ctx.strokeStyle = rimColor;
    ctx.lineWidth = 3;
    ctx.globalAlpha = 0.65;
    ctx.beginPath();
    ctx.moveTo(22, -26);
    ctx.quadraticCurveTo(28, 6, 13, 30);
    ctx.quadraticCurveTo(4, 38, -2, 39);
    ctx.stroke();
    ctx.restore();
    ctx.restore();
    ctx.restore();
    return;
  }

  // Cel face cheek shadow + brow cast shadow
  ctx.fillStyle = cfg.skinShade;
  ctx.beginPath();
  ctx.moveTo(-25, -10);
  ctx.quadraticCurveTo(-25, 20, -12, 29);
  ctx.quadraticCurveTo(-5, 34, -1, 35);
  ctx.quadraticCurveTo(-15, 16, -16, -10);
  ctx.closePath();
  ctx.fill();

  // Somber upper-face shadow tint on sad/shock/intense
  if (emotion === 'sad' || emotion === 'shock' || emotion === 'intense' || isCry) {
    ctx.fillStyle = 'rgba(30, 27, 75, 0.16)';
    ctx.beginPath();
    ctx.moveTo(-25, -12); ctx.quadraticCurveTo(0, -39, 25, -12); ctx.lineTo(24, 2); ctx.lineTo(-24, 2); ctx.closePath();
    ctx.fill();
  }

  // Soft anime cheek blush (enhanced on happy / tender / bittersweet)
  const blushAlpha = (emotion === 'happy' || emotion === 'tender') ? 0.44 : (emotion === 'bittersweet' ? 0.34 : 0.2);
  ctx.fillStyle = `rgba(251, 113, 133, ${blushAlpha})`;
  ctx.beginPath(); ctx.ellipse(-14, 14, 6.2, 3.2, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(14, 14, 6.2, 3.2, 0, 0, Math.PI * 2); ctx.fill();
  if (emotion === 'tender' || emotion === 'happy') {
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.45)';
    ctx.lineWidth = 1.2;
    [-16, -13, 13, 16].forEach(bx => {
      ctx.beginPath(); ctx.moveTo(bx, 12); ctx.lineTo(bx - 1.5, 16); ctx.stroke();
    });
  }

  // 7. Expressive multi-layer KyoAni-style anime eyes
  const blinkCycle = (t * 0.44 + (role === 'charB' ? 1.8 : (role === 'charChild' ? 0.9 : 0.3))) % 3.9;
  const isBlinking = blinkCycle > 3.72 || isBow || (action === 'smile' && emotion === 'happy');

  [-11.5, 11.5].forEach((ex, ei) => {
    const eyeY = 2.5;
    if (isBlinking) {
      ctx.strokeStyle = cfg.outline;
      ctx.lineWidth = cfg.isFemale ? 3.2 : 2.6;
      ctx.beginPath();
      if (action === 'smile' && emotion === 'happy') {
        ctx.moveTo(ex - 7.5, eyeY + 2);
        ctx.quadraticCurveTo(ex, eyeY - 4.5, ex + 7.5, eyeY + 2);
      } else {
        ctx.moveTo(ex - 7.5, eyeY + 1);
        ctx.quadraticCurveTo(ex, eyeY + 5, ex + 7.5, eyeY + 1);
      }
      ctx.stroke();
    } else {
      const eyeH = (cfg.isChild ? 10.2 : (cfg.isFemale ? 9.4 : 7.8)) * (emotion === 'shock' ? 1.12 : (emotion === 'sad' ? 0.92 : 1));
      const eyeW = cfg.isChild ? 7.8 : (cfg.isFemale ? 7.2 : 6.9);
      const gx = gazeX * 1.6;
      const gy = gazeY * 1.2;

      // Sclera
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(ex, eyeY, eyeW, eyeH, 0, 0, Math.PI * 2);
      ctx.fill();

      // Clip interior iris & pupil cleanly
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(ex, eyeY, eyeW, eyeH, 0, 0, Math.PI * 2);
      ctx.clip();

      const pupilScale = emotion === 'shock' ? 0.62 : 1.0;
      const irisGrad = ctx.createLinearGradient(ex, eyeY - eyeH, ex, eyeY + eyeH);
      irisGrad.addColorStop(0, cfg.irisTop);
      irisGrad.addColorStop(0.55, cfg.irisMid);
      irisGrad.addColorStop(1, cfg.irisBot);
      ctx.fillStyle = irisGrad;
      ctx.beginPath();
      ctx.ellipse(ex + 0.5 + gx, eyeY + 0.5 + gy, eyeW * 0.74 * pupilScale, eyeH * 0.85 * pupilScale, 0, 0, Math.PI * 2);
      ctx.fill();

      // Deep dark central pupil
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.ellipse(ex + 0.6 + gx, eyeY + 0.2 + gy, eyeW * 0.34 * pupilScale, eyeH * 0.44 * pupilScale, 0, 0, Math.PI * 2);
      ctx.fill();

      // Lower luminous bounce crescent inside iris
      ctx.fillStyle = rgbaFromHex(cfg.irisBot, 0.72);
      ctx.beginPath();
      ctx.ellipse(ex + 0.6 + gx, eyeY + eyeH * 0.48 + gy, eyeW * 0.48 * pupilScale, eyeH * 0.22 * pupilScale, 0, 0, Math.PI * 2);
      ctx.fill();

      // Upper lid cast shadow across top third
      ctx.fillStyle = 'rgba(15, 23, 42, 0.36)';
      ctx.fillRect(ex - eyeW - 2, eyeY - eyeH - 2, eyeW * 2 + 4, eyeH * 0.62);

      // Dual catchlights + sparkle glint
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(ex - 2.1 + gx * 0.4, eyeY - 3.1, 2.5, 3.0, -0.32, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(ex + 2.8 + gx * 0.4, eyeY + 3.4, 1.45, 0, Math.PI * 2);
      ctx.fill();
      if (emotion === 'wonder' || emotion === 'happy' || emotion === 'tender') {
        ctx.fillStyle = '#fef9c3';
        ctx.beginPath(); ctx.arc(ex + 1.8, eyeY - 3.8, 1.1, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();

      // Thick curved anime upper eyelash + delicate lower hint
      ctx.strokeStyle = cfg.outline;
      ctx.lineWidth = cfg.isFemale ? 3.5 : 2.8;
      ctx.beginPath();
      ctx.moveTo(ex - eyeW - 1.8, eyeY - 1.8);
      ctx.quadraticCurveTo(ex, eyeY - eyeH - 2.6, ex + eyeW + (ei === 1 ? 3.2 : 1.5), eyeY - 1.5);
      ctx.stroke();

      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(ex - 3.5, eyeY + eyeH + 0.5);
      ctx.quadraticCurveTo(ex, eyeY + eyeH + 1.6, ex + 4, eyeY + eyeH + 0.2);
      ctx.stroke();

      // Shimmering tear pool & falling tear droplets when sad/cry
      if (isCry || emotion === 'sad') {
        ctx.fillStyle = 'rgba(186, 230, 253, 0.85)';
        ctx.beginPath(); ctx.ellipse(ex + (ei === 0 ? -2 : 2), eyeY + eyeH - 1, 4.2, 1.8, 0, 0, Math.PI * 2); ctx.fill();
        if (isCry) {
          const dropY = eyeY + eyeH + ((t * 28 + ei * 11) % 24);
          ctx.fillStyle = 'rgba(224, 242, 254, 0.92)';
          ctx.beginPath(); ctx.ellipse(ex + (ei === 0 ? -3 : 3), dropY, 1.9, 3.6, 0, 0, Math.PI * 2); ctx.fill();
        }
      }
    }

    // Dynamic expressive eyebrows
    let browSlope = 0;
    let browLift = 0;
    if (emotion === 'sad' || isCry) { browSlope = ei === 0 ? -3.4 : 3.4; browLift = -1; }
    else if (emotion === 'intense') { browSlope = ei === 0 ? 4.2 : -4.2; browLift = 1.6; }
    else if (emotion === 'shock' || emotion === 'wonder') { browLift = -4.2; }
    else if (emotion === 'happy' || emotion === 'tender') { browLift = -1.6; }
    else if (isSpeaking) { browLift = -1.4; }
    ctx.strokeStyle = cfg.outline;
    ctx.lineWidth = cfg.isElder ? 2.8 : 2.1;
    ctx.beginPath();
    ctx.moveTo(ex - 7.5, eyeY - 13.5 + browLift - browSlope * 0.5);
    ctx.quadraticCurveTo(ex, eyeY - 16.2 + browLift, ex + 7.5, eyeY - 13.5 + browLift + browSlope * 0.5);
    ctx.stroke();
  });

  // Gold-rim glasses for elder characters
  if (cfg.isElder) {
    ctx.save();
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 2.0;
    ctx.beginPath(); ctx.arc(-11.5, 2.5, 9.6, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(11.5, 2.5, 9.6, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-1.9, 2.5); ctx.lineTo(1.9, 2.5); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(-17, -2); ctx.lineTo(-9, -6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(6, -2); ctx.lineTo(14, -6); ctx.stroke();
    ctx.restore();
  }

  // Subtle sweat drop on shock
  if (emotion === 'shock') {
    const sy = -14 + ((t * 14) % 8);
    ctx.fillStyle = '#bae6fd';
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(20, sy - 6);
    ctx.quadraticCurveTo(25, sy + 2, 20, sy + 6);
    ctx.quadraticCurveTo(15, sy + 2, 20, sy - 6);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
  }

  // Minimal anime nose highlight + shadow dot
  ctx.fillStyle = cfg.skinShade;
  ctx.beginPath();
  ctx.moveTo(1.2, 11); ctx.lineTo(3.0, 14.8); ctx.lineTo(-0.4, 15.2); ctx.closePath();
  ctx.fill();

  // 8. Lip-synced anime mouth visemes
  ctx.strokeStyle = cfg.outline;
  ctx.lineWidth = 1.9;
  if (isSpeaking) {
    const viseme = Math.sin(t * 16 + cx * 0.1);
    const openH = Math.max(2.6, Math.min(10.5, 2.8 + voiceLevel * 15 + Math.abs(viseme) * 4.2));
    const openW = viseme > 0.35 ? 4.4 : (viseme < -0.35 ? 6.4 : 5.4);
    ctx.fillStyle = '#9f1239';
    ctx.beginPath();
    ctx.ellipse(0.5, 23, openW, openH * 0.6, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fda4af';
    ctx.beginPath();
    ctx.ellipse(0.5, 23 + openH * 0.25, openW * 0.62, openH * 0.26, 0, 0, Math.PI * 2);
    ctx.fill();
    if (openH > 6.2) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0.5 - openW * 0.55, 23 - openH * 0.45, openW * 1.1, 2.2);
    }
  } else if (emotion === 'sad' || isCry) {
    ctx.beginPath(); ctx.arc(0.5, 27, 4.6, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
  } else if (emotion === 'shock' || emotion === 'wonder') {
    ctx.fillStyle = '#9f1239';
    ctx.beginPath(); ctx.ellipse(0.5, 23, 3.6, 4.8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else if (emotion === 'happy' || action === 'smile' || emotion === 'tender') {
    ctx.beginPath(); ctx.arc(0.5, 20.5, 5.8, Math.PI * 0.12, Math.PI * 0.88); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.moveTo(-4, 22.8); ctx.quadraticCurveTo(0.5, 24.4, 5, 22.5); ctx.stroke();
  }

  // 9. Layered tapered bangs + cheek-framing side locks + Angel-ring highlight
  ctx.fillStyle = cfg.hair;
  ctx.strokeStyle = cfg.outline;
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.moveTo(-31, 0);
  ctx.quadraticCurveTo(-36, -38, 0, -43);
  ctx.quadraticCurveTo(36, -38, 31, 0);
  ctx.quadraticCurveTo(25, -10, 21, -18);
  ctx.quadraticCurveTo(18, -6, 13, 0);
  ctx.quadraticCurveTo(11, -12, 7, -19);
  ctx.quadraticCurveTo(3, -4, -1, 1);
  ctx.quadraticCurveTo(-5, -11, -9, -19);
  ctx.quadraticCurveTo(-13, -6, -18, 0);
  ctx.quadraticCurveTo(-22, -10, -25, -18);
  ctx.closePath();
  ctx.fill(); ctx.stroke();

  // Flowing side locks
  [-27, 27].forEach((lx, li) => {
    const dir = li === 0 ? -1 : 1;
    ctx.beginPath();
    ctx.moveTo(lx, -14);
    ctx.quadraticCurveTo(lx + dir * 6 - wind * 0.18, 16, lx - dir * 5 - wind * 0.35, cfg.isFemale ? 42 : 24);
    ctx.quadraticCurveTo(lx - dir * 2, 16, lx - dir * 6, -14);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
  });

  // Lively ahoge strand for child or expressive female ribbon
  if (cfg.isChild) {
    ctx.beginPath();
    ctx.moveTo(0, -42);
    ctx.quadraticCurveTo(10 + wind * 0.5, -60, 20 + wind * 0.4, -44);
    ctx.quadraticCurveTo(8, -48, 3, -41);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
  }
  if (cfg.isFemale && !cfg.isElder) {
    ctx.fillStyle = '#fde047';
    roundRectPath(ctx, 14, -20, 10, 4, 2);
    ctx.fill();
  }

  // KyoAni dual-band Angel-ring specular hair highlight
  ctx.save();
  ctx.strokeStyle = cfg.hairHi;
  ctx.globalAlpha = 0.78;
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.arc(0, -10, 22, Math.PI * 1.18, Math.PI * 1.52);
  ctx.stroke();
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.arc(0, -10, 22, Math.PI * 1.62, Math.PI * 1.84);
  ctx.stroke();
  ctx.restore();

  // Warm environmental rim light along backlit crown edge
  ctx.save();
  ctx.strokeStyle = rimColor;
  ctx.globalAlpha = 0.62;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(0, -8, 30, Math.PI * 1.68, Math.PI * 2.04);
  ctx.stroke();
  ctx.restore();

  ctx.restore(); // end head
  ctx.restore(); // end bodyLean
  ctx.restore(); // end character
}

// ============================================================================
// EMOTIONAL FX, PARTICLES & FOREGROUND DEPTH FRAMING
// ============================================================================

function drawEmotionalFX(ctx, w, h, emotion, pal, t, voiceLevel) {
  ctx.save();
  if (emotion === 'intense') {
    const cx = w * 0.5;
    const cy = h * 0.44;
    const maxR = Math.hypot(w, h) * 0.64;
    ctx.strokeStyle = pal.glow;
    ctx.globalAlpha = 0.24 + Math.min(0.24, voiceLevel * 0.4);
    for (let i = 0; i < 32; i++) {
      const ang = (i / 32) * Math.PI * 2 + Math.sin(t * 13 + i * 1.9) * 0.02;
      const rIn = maxR * (0.48 + ((i * 37 + Math.floor(t * 18)) % 18) * 0.015);
      ctx.lineWidth = i % 3 === 0 ? 2.5 : 1.1;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * rIn, cy + Math.sin(ang) * rIn);
      ctx.lineTo(cx + Math.cos(ang) * maxR, cy + Math.sin(ang) * maxR);
      ctx.stroke();
    }
  } else if (emotion === 'shock') {
    const cx = w * 0.5;
    const cy = h * 0.4;
    const maxR = Math.hypot(w, h) * 0.62;
    ctx.strokeStyle = '#ffffff';
    ctx.globalAlpha = 0.36;
    for (let i = 0; i < 24; i++) {
      const ang = (i / 24) * Math.PI * 2;
      ctx.lineWidth = i % 2 === 0 ? 3.2 : 1.4;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * maxR * 0.55, cy + Math.sin(ang) * maxR * 0.55);
      ctx.lineTo(cx + Math.cos(ang) * maxR * 0.94, cy + Math.sin(ang) * maxR * 0.94);
      ctx.stroke();
    }
  } else if (emotion === 'wonder' || emotion === 'tender' || emotion === 'happy') {
    for (let i = 0; i < 10; i++) {
      const sx = w * (0.12 + ((i * 19) % 76) / 100) + Math.sin(t * 1.4 + i) * 14;
      const sy = h * (0.2 + ((i * 23) % 52) / 100) - ((t * 14 + i * 19) % 40);
      const sz = 4 + Math.abs(Math.sin(t * 3 + i * 0.9)) * 6;
      ctx.globalAlpha = 0.35 + 0.45 * Math.abs(Math.sin(t * 2.5 + i));
      ctx.fillStyle = i % 2 === 0 ? '#ffffff' : pal.glow;
      ctx.beginPath();
      ctx.moveTo(sx, sy - sz);
      ctx.quadraticCurveTo(sx + 1, sy - 1, sx + sz, sy);
      ctx.quadraticCurveTo(sx + 1, sy + 1, sx, sy + sz);
      ctx.quadraticCurveTo(sx - 1, sy + 1, sx - sz, sy);
      ctx.quadraticCurveTo(sx - 1, sy - 1, sx, sy - sz);
      ctx.fill();
    }
  } else if (emotion === 'sad') {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.18)';
    ctx.fillRect(0, 0, w, h);
  }
  ctx.restore();
}

function drawAtmosphericParticles(ctx, w, h, themeId, pal, t, seed) {
  ctx.save();
  const isRain = themeId === 'cyber_neon_rain' || themeId === 'coastal_lighthouse' || themeId === 'skyline_penthouse' || themeId === 'hanoi_midnight';
  const isPetals = themeId === 'golden_school_sunset' || themeId === 'ancient_lantern_river';
  const count = isRain ? 44 : 28;

  for (let i = 0; i < count; i++) {
    const baseX = (((seed * (i + 7) * 29) % 1000) / 1000) * w;
    const baseY = (((seed * (i + 13) * 43) % 1000) / 1000) * h * 0.88;
    if (isRain) {
      const rx = (baseX - t * 90 + w * 4) % w;
      const ry = (baseY + t * 320) % h;
      ctx.strokeStyle = themeId === 'hanoi_midnight' ? 'rgba(226, 232, 240, 0.35)' : pal.accent;
      ctx.globalAlpha = 0.22 + (i % 3) * 0.11;
      ctx.lineWidth = i % 5 === 0 ? 1.6 : 1.0;
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 5, ry + 18); ctx.stroke();
    } else if (isPetals) {
      const px = (baseX + Math.sin(t * 1.4 + i) * 26 + t * 22) % w;
      const py = (baseY + t * 36) % (h * 0.88);
      ctx.fillStyle = themeId === 'golden_school_sunset' ? '#fb7185' : '#fde68a';
      ctx.globalAlpha = 0.72;
      ctx.beginPath(); ctx.ellipse(px, py, 4.2, 2.2, t * 1.4 + i, 0, Math.PI * 2); ctx.fill();
    } else {
      const fx = (baseX + Math.sin(t * 1.2 + i) * 22) % w;
      const fy = (baseY - t * 18 + h * 4) % (h * 0.82);
      ctx.fillStyle = pal.glow;
      ctx.globalAlpha = 0.28 + 0.5 * Math.abs(Math.sin(t * 2.4 + i));
      ctx.beginPath(); ctx.arc(fx, fy, 1.5 + (i % 3) * 0.9, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Rolling ground mist layer
  const mist = ctx.createLinearGradient(0, h * 0.56, 0, h * 0.74);
  mist.addColorStop(0, 'rgba(0,0,0,0)');
  mist.addColorStop(0.5, pal.fog);
  mist.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = 0.88;
  ctx.fillStyle = mist;
  ctx.fillRect(0, h * 0.56, w, h * 0.18);
  ctx.restore();
}

function drawForegroundBokehAndFrame(ctx, w, h, themeId, pal, t, localT) {
  ctx.save();
  const px = (localT - 0.5) * w * 0.09;
  // Soft oversized foreground cinema bokeh orbs on outer corners
  [[0.08, 0.24, 0.1], [0.92, 0.18, 0.085], [0.88, 0.78, 0.11], [0.1, 0.82, 0.095]].forEach(([fx, fy, rf], i) => {
    const bx = w * fx - px * 0.9 + Math.sin(t * 0.7 + i) * 10;
    const by = h * fy + Math.cos(t * 0.5 + i) * 8;
    const br = Math.min(w, h) * rf;
    const bg = ctx.createRadialGradient(bx, by, 2, bx, by, br);
    const col = i % 2 === 0 ? pal.glow : pal.accent;
    bg.addColorStop(0, rgbaFromHex(col, 0.16));
    bg.addColorStop(0.7, rgbaFromHex(col, 0.05));
    bg.addColorStop(1, rgbaFromHex(col, 0));
    ctx.fillStyle = bg;
    ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fill();
  });

  // Subtle silhouetted leaves framing upper corner for outdoor scenes
  if (themeId === 'golden_school_sunset' || themeId === 'bamboo_mist_temple' || themeId === 'hanoi_midnight') {
    ctx.fillStyle = rgbaFromHex(pal.silhouette || '#050814', 0.58);
    ctx.beginPath();
    ctx.moveTo(-20 - px, -10);
    ctx.quadraticCurveTo(w * 0.14 - px, h * 0.06, w * 0.22 - px, h * 0.12);
    ctx.quadraticCurveTo(w * 0.09 - px, h * 0.09, -20 - px, h * 0.16);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

// ============================================================================
// SCENE TRANSITIONS (EXPORTED FOR `main.js` DUAL-CANVAS BLENDING)
// ============================================================================

export function renderTransitionOverlay(ctx, w, h, transitionType = 'crossfade', t = 1, accent = '#fef08a') {
  const p = clamp01(t);
  if (p >= 0.999) return;
  ctx.save();
  if (transitionType === 'flash_cut') {
    const peak = p < 0.28 ? p / 0.28 : (1 - p) / 0.72;
    ctx.fillStyle = `rgba(255, 252, 240, ${Math.pow(clamp01(peak), 1.6) * 0.92})`;
    ctx.fillRect(0, 0, w, h);
  } else if (transitionType === 'fade_black') {
    const d = p < 0.5 ? p * 2 : (1 - p) * 2;
    ctx.fillStyle = `rgba(2, 6, 23, ${clamp01(d)})`;
    ctx.fillRect(0, 0, w, h);
  } else if (transitionType === 'whip_pan') {
    const s = Math.sin(p * Math.PI);
    ctx.fillStyle = rgbaFromHex(accent, s * 0.18);
    for (let i = 0; i < 9; i++) {
      const y = (i / 9) * h + (h * 0.04);
      ctx.fillRect(0, y, w, 4 + (i % 3) * 5);
    }
  } else if (transitionType === 'wipe_left') {
    const edgeX = w * (1 - easeInOutCubic(p));
    ctx.strokeStyle = rgbaFromHex(accent, Math.sin(p * Math.PI) * 0.85);
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(edgeX + 36, 0); ctx.lineTo(edgeX - 36, h); ctx.stroke();
  } else if (transitionType === 'iris') {
    const r = Math.hypot(w, h) * 0.65 * easeOutCubic(p);
    ctx.strokeStyle = rgbaFromHex(accent, (1 - p) * 0.75);
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(w * 0.5, h * 0.45, Math.max(4, r), 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}

export function drawSceneTransition(ctx, w, h, prevCanvas, currCanvas, transitionType = 'crossfade', t = 1) {
  if (!ctx || w <= 0 || h <= 0) return;
  const p = clamp01(t);
  if (!prevCanvas || p >= 0.999) {
    if (currCanvas) ctx.drawImage(currCanvas, 0, 0, w, h);
    return;
  }
  if (!currCanvas || p <= 0.001) {
    ctx.drawImage(prevCanvas, 0, 0, w, h);
    return;
  }

  ctx.save();
  ctx.clearRect(0, 0, w, h);

  if (transitionType === 'flash_cut') {
    const cut = p < 0.34 ? prevCanvas : currCanvas;
    ctx.drawImage(cut, 0, 0, w, h);
    const peak = p < 0.34 ? p / 0.34 : (1 - p) / 0.66;
    ctx.fillStyle = `rgba(255, 252, 238, ${Math.pow(clamp01(peak), 1.45) * 0.95})`;
    ctx.fillRect(0, 0, w, h);
  } else if (transitionType === 'fade_black') {
    if (p < 0.48) {
      ctx.drawImage(prevCanvas, 0, 0, w, h);
      ctx.fillStyle = `rgba(2, 6, 23, ${easeInOutCubic(p / 0.48)})`;
      ctx.fillRect(0, 0, w, h);
    } else if (p < 0.52) {
      ctx.fillStyle = '#020617';
      ctx.fillRect(0, 0, w, h);
    } else {
      ctx.drawImage(currCanvas, 0, 0, w, h);
      ctx.fillStyle = `rgba(2, 6, 23, ${1 - easeInOutCubic((p - 0.52) / 0.48)})`;
      ctx.fillRect(0, 0, w, h);
    }
  } else if (transitionType === 'whip_pan') {
    const e = easeInOutCubic(p);
    const shift = e * w;
    ctx.drawImage(prevCanvas, -shift, 0, w, h);
    ctx.drawImage(currCanvas, w - shift, 0, w, h);
    const s = Math.sin(p * Math.PI);
    ctx.fillStyle = `rgba(255,255,255,${s * 0.22})`;
    for (let i = 0; i < 10; i++) {
      ctx.fillRect(0, (i / 10) * h + 14, w, 3 + (i % 3) * 4);
    }
  } else if (transitionType === 'wipe_left') {
    const e = easeInOutCubic(p);
    const edgeX = w * (1 - e);
    ctx.drawImage(prevCanvas, 0, 0, w, h);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(edgeX + 44, 0);
    ctx.lineTo(w + 50, 0);
    ctx.lineTo(w + 50, h);
    ctx.lineTo(edgeX - 44, h);
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(currCanvas, 0, 0, w, h);
    ctx.restore();
    ctx.strokeStyle = 'rgba(254, 240, 138, 0.85)';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(edgeX + 44, 0); ctx.lineTo(edgeX - 44, h); ctx.stroke();
  } else if (transitionType === 'iris') {
    const maxR = Math.hypot(w, h) * 0.65;
    const r = Math.max(1, maxR * easeInOutCubic(p));
    ctx.drawImage(prevCanvas, 0, 0, w, h);
    ctx.save();
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.45, r, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(currCanvas, 0, 0, w, h);
    ctx.restore();
    ctx.strokeStyle = `rgba(254, 240, 138, ${(1 - p) * 0.8})`;
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(w * 0.5, h * 0.45, r, 0, Math.PI * 2); ctx.stroke();
  } else {
    // crossfade
    const e = easeInOutCubic(p);
    ctx.drawImage(prevCanvas, 0, 0, w, h);
    ctx.globalAlpha = e;
    ctx.drawImage(currCanvas, 0, 0, w, h);
  }
  ctx.restore();
}

// ============================================================================
// MAIN CINEMATIC 2D ANIME FRAME RENDERER
// ============================================================================

export function renderAI2DStoryFrame(
  ctx,
  w,
  h,
  story = {},
  sceneIdx = 0,
  localT = 0.5,
  totalProgress = 0,
  activeSpeakerRole = null,
  voiceLevel = 0,
  action = 'talk',
  opts = {}
) {
  if (!ctx || w <= 0 || h <= 0) return;

  const scenes = Array.isArray(story?.scenes) && story.scenes.length > 0 ? story.scenes : null;
  const totalScenes = scenes ? scenes.length : 5;
  const safeIdx = scenes ? Math.max(0, Math.min(scenes.length - 1, Number(sceneIdx) || 0)) : 0;
  const scene = scenes ? scenes[safeIdx] : null;

  const lt = localT > 1 ? clamp01((localT % 5) / 5) : clamp01(localT);
  const tp = clamp01(totalProgress);
  const t = (safeIdx * 4.7) + lt * 4.7 + tp * 8.5;

  const themeObj = resolveTheme(scene?.settingTheme || story?.settingTheme || story?.sceneKey);
  const themeId = themeObj.id;
  const pal = scene?.palette || themeObj.palette;
  const seed = hashSeed(`${story?.id || ''}|${story?.title || ''}|${themeId}|${safeIdx}`);
  const mood = scene?.mood || 'mysterious';
  const shot = (opts?.shot && STORY_SHOT_TYPES.includes(opts.shot))
    ? opts.shot
    : pickDefaultShot(safeIdx, totalScenes, scene || {});
  const emotion = (opts?.emotion && STORY_EMOTIONS.includes(opts.emotion))
    ? opts.emotion
    : mapMoodToEmotion(mood, scene?.emotion);
  const resolvedAction = mapLegacyAction(opts?.action || action || scene?.action || 'talk', emotion);
  const cameraMove = (scene?.cameraMove && CAMERA_MOVES.includes(scene.cameraMove)) ? scene.cameraMove : 'zoom_in';
  const speakerRole = activeSpeakerRole || scene?.speakerRole || 'charA';
  const talkingNow = voiceLevel > 0.035;

  // Camera keyframe transforms
  let zoom = 1.03;
  let camX = 0;
  let camY = 0;
  if (cameraMove === 'zoom_in') zoom = 1.0 + lt * 0.12;
  else if (cameraMove === 'zoom_out') zoom = 1.14 - lt * 0.12;
  else if (cameraMove === 'pan_left') { zoom = 1.08; camX = (0.5 - lt) * w * 0.07; }
  else if (cameraMove === 'pan_right') { zoom = 1.08; camX = (lt - 0.5) * w * 0.07; }
  else if (cameraMove === 'dolly_push') { zoom = 1.02 + lt * 0.14; camY = -lt * h * 0.028; }
  else if (cameraMove === 'tilt_up') { zoom = 1.08; camY = (0.5 - lt) * h * 0.055; }
  else if (cameraMove === 'tilt_down') { zoom = 1.08; camY = (lt - 0.5) * h * 0.055; }
  else if (cameraMove === 'handheld_shake') {
    zoom = 1.07;
    camX = Math.sin(t * 17) * w * 0.008;
    camY = Math.cos(t * 21) * h * 0.005;
  }

  ctx.save();
  ctx.clearRect(0, 0, w, h);
  ctx.translate(w / 2 + camX, h / 2 + camY);
  ctx.scale(zoom, zoom);
  ctx.translate(-w / 2, -h / 2);

  // Layer 1: Luminous Shinkai sky gradient + celestial body + stars + clouds + god rays
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.72);
  sky.addColorStop(0, pal.skyTop);
  sky.addColorStop(0.55, mood === 'climactic' && themeId !== 'golden_school_sunset' ? '#4c1d95' : pal.skyBot);
  sky.addColorStop(0.86, pal.horizon || pal.skyBot);
  sky.addColorStop(1, themeId === 'golden_school_sunset' ? '#fed7aa' : pal.fog);
  ctx.fillStyle = sky;
  ctx.fillRect(-w * 0.12, -h * 0.12, w * 1.24, h * 1.24);

  if (themeId !== 'golden_school_sunset') {
    drawStarfield(ctx, w, h, seed, t, 0.88, themeId);
  }
  drawCelestialBody(ctx, w, h, themeId, pal, t);
  drawAnimeClouds(ctx, w, h, themeId, pal, t, seed);
  drawAnimeSunbeams(ctx, w, h, themeId, pal, t);

  // Layer 2: Multi-layer world backdrop
  drawWorldBackdrop(ctx, w, h, themeId, pal, t, seed, lt, scene?.props || themeObj.props);

  // Layer 3: Shot-directed composition & cel-shaded characters
  const baseUnit = Math.min(w, h) / 285;
  const focusRole = ['charA', 'charB', 'charChild', 'charElder'].includes(speakerRole) ? speakerRole : 'charA';
  const partnerRole = focusRole === 'charB' ? 'charA' : (focusRole === 'charChild' ? 'charB' : (focusRole === 'charElder' ? 'charA' : 'charB'));

  const metaFor = (r) => getCharacterMeta(story, r);
  const femaleHintFor = (r) => {
    const m = metaFor(r);
    if (!m) return null;
    if (typeof m.isFemale === 'boolean') return m.isFemale;
    if (/BÀ_LÃO|NỮ/i.test(m.tag || '')) return true;
    if (/ÔNG_LÃO|NAM/i.test(m.tag || '')) return false;
    return null;
  };

  if (shot === 'insert_prop') {
    drawHeroPropCloseUp(ctx, w, h, scene?.props || themeObj.props, pal, t, seed, themeId);
  } else if (shot === 'closeup') {
    const charY = h * 1.05;
    drawAnimeCharacter(ctx, w * 0.5, charY, baseUnit * 2.18, {
      role: focusRole,
      emotion,
      action: resolvedAction,
      rimColor: pal.glow,
      t,
      isSpeaking: talkingNow || speakerRole === focusRole,
      voiceLevel,
      isFocused: true,
      faceDir: focusRole === 'charB' ? -1 : 1,
      gazeX: 0.25,
      isFemaleHint: femaleHintFor(focusRole)
    });
  } else if (shot === 'medium') {
    const charY = h * 0.89;
    drawAnimeCharacter(ctx, w * 0.5, charY, baseUnit * 1.48, {
      role: focusRole,
      emotion,
      action: resolvedAction,
      rimColor: pal.glow,
      t,
      isSpeaking: talkingNow || speakerRole === focusRole,
      voiceLevel,
      isFocused: true,
      faceDir: focusRole === 'charB' ? -1 : 1,
      gazeX: 0.35,
      isFemaleHint: femaleHintFor(focusRole)
    });
  } else if (shot === 'over_shoulder') {
    const isLeftSpeaker = focusRole !== 'charB';
    const spX = isLeftSpeaker ? w * 0.62 : w * 0.38;
    const fgX = isLeftSpeaker ? w * 0.14 : w * 0.86;
    // Active sharp speaker facing toward listener
    drawAnimeCharacter(ctx, spX, h * 0.86, baseUnit * 1.42, {
      role: focusRole,
      emotion,
      action: resolvedAction,
      rimColor: pal.glow,
      t,
      isSpeaking: talkingNow || true,
      voiceLevel,
      isFocused: true,
      faceDir: isLeftSpeaker ? -1 : 1,
      gazeX: -0.6,
      isFemaleHint: femaleHintFor(focusRole)
    });
    // Dark rim-lit foreground shoulder silhouette for depth
    drawAnimeCharacter(ctx, fgX, h * 1.04, baseUnit * 1.85, {
      role: partnerRole,
      emotion: 'neutral',
      action: 'idle',
      rimColor: pal.accent,
      t,
      isSpeaking: false,
      voiceLevel: 0,
      isFocused: false,
      faceDir: isLeftSpeaker ? 1 : -1,
      silhouetteMode: true,
      isFemaleHint: femaleHintFor(partnerRole)
    });
  } else if (shot === 'wide' || shot === 'dramatic_reveal') {
    const charY = h * 0.78;
    const sWide = shot === 'dramatic_reveal' ? baseUnit * 0.92 : baseUnit * 0.82;
    drawAnimeCharacter(ctx, w * 0.36, charY, sWide, {
      role: 'charA',
      emotion: focusRole === 'charA' ? emotion : 'wonder',
      action: speakerRole === 'charA' || speakerRole === 'narrator' ? resolvedAction : 'idle',
      rimColor: pal.glow,
      t,
      isSpeaking: talkingNow && speakerRole === 'charA',
      voiceLevel: speakerRole === 'charA' ? voiceLevel : 0,
      isFocused: true,
      faceDir: 1,
      gazeX: 0.4,
      isFemaleHint: femaleHintFor('charA')
    });
    drawAnimeCharacter(ctx, w * 0.66, charY + 4, sWide * 0.98, {
      role: 'charB',
      emotion: focusRole === 'charB' ? emotion : 'neutral',
      action: speakerRole === 'charB' ? resolvedAction : 'idle',
      rimColor: pal.accent,
      t,
      isSpeaking: talkingNow && speakerRole === 'charB',
      voiceLevel: speakerRole === 'charB' ? voiceLevel : 0,
      isFocused: speakerRole === 'charB',
      faceDir: -1,
      gazeX: -0.4,
      isFemaleHint: femaleHintFor('charB')
    });
  } else {
    // twoshot (balanced cinematic anime dialogue composition)
    const charY = h * 0.82;
    const leftRole = focusRole === 'charB' ? 'charA' : focusRole;
    const rightRole = focusRole === 'charB' ? 'charB' : partnerRole;
    drawAnimeCharacter(ctx, w * 0.31, charY + (leftRole === focusRole ? 4 : 0), baseUnit * (leftRole === focusRole ? 1.15 : 1.0), {
      role: leftRole,
      emotion: leftRole === focusRole ? emotion : 'neutral',
      action: leftRole === focusRole ? resolvedAction : 'idle',
      rimColor: leftRole === focusRole ? pal.glow : pal.accent,
      t,
      isSpeaking: leftRole === focusRole && (talkingNow || speakerRole === leftRole),
      voiceLevel: leftRole === focusRole ? voiceLevel : 0,
      isFocused: leftRole === focusRole,
      faceDir: 1,
      gazeX: 0.55,
      isFemaleHint: femaleHintFor(leftRole)
    });
    drawAnimeCharacter(ctx, w * 0.69, charY + (rightRole === focusRole ? 4 : 0), baseUnit * (rightRole === focusRole ? 1.15 : 1.0), {
      role: rightRole,
      emotion: rightRole === focusRole ? emotion : 'neutral',
      action: rightRole === focusRole ? resolvedAction : 'idle',
      rimColor: rightRole === focusRole ? pal.glow : pal.accent,
      t,
      isSpeaking: rightRole === focusRole && (talkingNow || speakerRole === rightRole),
      voiceLevel: rightRole === focusRole ? voiceLevel : 0,
      isFocused: rightRole === focusRole,
      faceDir: -1,
      gazeX: -0.55,
      isFemaleHint: femaleHintFor(rightRole)
    });
  }

  // Layer 4: Atmospheric particles, emotional FX & foreground depth bokeh
  drawAtmosphericParticles(ctx, w, h, themeId, pal, t, seed);
  drawEmotionalFX(ctx, w, h, emotion, pal, t, voiceLevel);
  drawForegroundBokehAndFrame(ctx, w, h, themeId, pal, t, lt);
  ctx.restore();

  // Layer 5: Gentle mood color grading & cinematic radial vignette (lower band slightly darker for clean borderless subtitles)
  ctx.save();
  if (themeId === 'golden_school_sunset') {
    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = 'rgba(251, 146, 60, 0.08)';
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'source-over';
  }
  const vig = ctx.createRadialGradient(w * 0.5, h * 0.44, Math.min(w, h) * 0.3, w * 0.5, h * 0.5, Math.max(w, h) * 0.78);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(2, 6, 23, 0.52)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);

  const botScrim = ctx.createLinearGradient(0, h * 0.72, 0, h);
  botScrim.addColorStop(0, 'rgba(2, 6, 23, 0)');
  botScrim.addColorStop(1, 'rgba(2, 6, 23, 0.48)');
  ctx.fillStyle = botScrim;
  ctx.fillRect(0, h * 0.72, w, h * 0.28);
  ctx.restore();

  // Optional transition overlay / cut flash
  if (typeof opts?.transitionProgress === 'number' && opts.transitionProgress < 1 && !opts?.prevCanvas) {
    renderTransitionOverlay(ctx, w, h, opts.transition || scene?.transition || 'crossfade', opts.transitionProgress, pal.glow);
  }
  if (typeof opts?.cutFlash === 'number' && opts.cutFlash > 0.01) {
    ctx.save();
    ctx.fillStyle = `rgba(255, 252, 240, ${clamp01(opts.cutFlash) * 0.75})`;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  // Sleek unobtrusive borderless anime title/cliffhanger overlays positioned in upper sky band
  if (!opts?.hideCards) {
    if (safeIdx === 0 && lt < 0.38 && (story?.title || story?.hook)) {
      const fade = lt < 0.08 ? lt / 0.08 : (lt > 0.28 ? (0.38 - lt) / 0.1 : 1);
      ctx.save();
      ctx.globalAlpha = clamp01(fade);
      const topScrim = ctx.createLinearGradient(0, 0, 0, h * 0.22);
      topScrim.addColorStop(0, 'rgba(2, 6, 23, 0.62)');
      topScrim.addColorStop(1, 'rgba(2, 6, 23, 0)');
      ctx.fillStyle = topScrim;
      ctx.fillRect(0, 0, w, h * 0.22);

      ctx.textAlign = 'center';
      ctx.fillStyle = pal.glow;
      ctx.font = `700 ${Math.max(9.5, Math.round(w * 0.022))}px Segoe UI, sans-serif`;
      ctx.shadowColor = 'rgba(0,0,0,0.85)';
      ctx.shadowBlur = 4;
      ctx.fillText((story?.genre || 'TRUYỆN NGẮN').toUpperCase(), w * 0.5, h * 0.055);

      ctx.fillStyle = '#ffffff';
      ctx.font = `800 ${Math.max(14, Math.round(w * 0.04))}px Segoe UI, sans-serif`;
      const titleLines = wrapTextLines(ctx, story.title || '', w * 0.86, 2);
      titleLines.forEach((ln, idx) => ctx.fillText(ln, w * 0.5, h * 0.095 + idx * Math.round(w * 0.048)));

      const ruleY = h * 0.095 + titleLines.length * Math.round(w * 0.048) - 6;
      ctx.strokeStyle = pal.accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(w * 0.36, ruleY);
      ctx.lineTo(w * 0.64, ruleY);
      ctx.stroke();
      ctx.restore();
    }

    if (safeIdx >= totalScenes - 1 && lt > 0.62 && (story?.cliffhanger || story?.mysteryQuestion)) {
      const fade = lt < 0.72 ? (lt - 0.62) / 0.1 : 1;
      ctx.save();
      ctx.globalAlpha = clamp01(fade);
      const topScrim = ctx.createLinearGradient(0, 0, 0, h * 0.2);
      topScrim.addColorStop(0, 'rgba(2, 6, 23, 0.62)');
      topScrim.addColorStop(1, 'rgba(2, 6, 23, 0)');
      ctx.fillStyle = topScrim;
      ctx.fillRect(0, 0, w, h * 0.2);

      ctx.textAlign = 'center';
      ctx.shadowColor = 'rgba(0,0,0,0.85)';
      ctx.shadowBlur = 4;
      ctx.fillStyle = '#f472b6';
      ctx.font = `800 ${Math.max(9.5, Math.round(w * 0.023))}px Segoe UI, sans-serif`;
      ctx.fillText('ĐÓN XEM TẬP TIẾP THEO', w * 0.5, h * 0.058);

      ctx.fillStyle = '#f8fafc';
      ctx.font = `600 ${Math.max(10.5, Math.round(w * 0.028))}px Segoe UI, sans-serif`;
      const cliffLines = wrapTextLines(ctx, story.cliffhanger || story.mysteryQuestion, w * 0.86, 2);
      cliffLines.forEach((ln, idx) => ctx.fillText(ln, w * 0.5, h * 0.092 + idx * Math.round(w * 0.036)));
      ctx.restore();
    }
  }
}

// ============================================================================
// CLIENT API HELPERS
// ============================================================================

export async function loadPersistedStoriesState() {
  try {
    const res = await fetch('/api/stories/state', { credentials: 'same-origin' });
    if (!res.ok) {
      return { ok: false, storyCounter: null, stories: [], database: [] };
    }
    const data = await res.json();
    return {
      ok: Boolean(data?.ok),
      storyCounter: typeof data?.storyCounter === 'number' ? data.storyCounter : null,
      stories: Array.isArray(data?.stories) ? data.stories : [],
      database: Array.isArray(data?.database) ? data.database : []
    };
  } catch (err) {
    return { ok: false, error: err?.message || 'Network error', storyCounter: null, stories: [], database: [] };
  }
}

export async function savePersistedStoriesState(storyCounter, stories) {
  try {
    const res = await fetch('/api/stories/state', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({
        storyCounter,
        stories: Array.isArray(stories) ? stories : []
      })
    });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok && Boolean(data?.ok), ...data };
  } catch (err) {
    return { ok: false, error: err?.message || 'Network error' };
  }
}

export async function publishStoryToOfficialDB(story) {
  try {
    const res = await fetch('/api/stories/publish', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ story })
    });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok && Boolean(data?.ok), status: res.status, ...data };
  } catch (err) {
    return { ok: false, error: err?.message || 'Network error' };
  }
}

export async function fetchOfficialDatabase() {
  try {
    const res = await fetch('/api/database/stories', { credentials: 'same-origin' });
    const data = await res.json().catch(() => ({}));
    return {
      ok: res.ok && Boolean(data?.ok),
      database: Array.isArray(data?.database) ? data.database : [],
      ...data
    };
  } catch (err) {
    return { ok: false, database: [], error: err?.message || 'Network error' };
  }
}

export async function exportStoryDraftToPdf(story) {
  try {
    const res = await fetch('/api/docs/export-pdf', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ story })
    });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok && Boolean(data?.ok), ...data };
  } catch (err) {
    return { ok: false, error: err?.message || 'Network error' };
  }
}

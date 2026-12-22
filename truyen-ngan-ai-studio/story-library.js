const stories = [
  {
    title: 'Chiếc ghế cuối sân ga', genre: 'Tâm lý bí ẩn', theme: 'city',
    hook: 'Mỗi sáng, một người quét ga lại đặt chiếc ghế cũ ở nơi ai cũng bảo là vô dụng.',
    scenes: [
      ['K_N', 'Sân ga vừa mở cửa. Một chiếc ghế gỗ xước nằm cạnh dãy ghế mới, trên lưng ghế có dòng chữ bằng phấn.', 'wonder'],
      ['NAM_LỚN', 'Bỏ nó đi. Khách nhìn vào lại nghĩ nhà ga nghèo đến mức chẳng sửa nổi một cái ghế.', 'tense'],
      ['NỮ_TRẺ', 'Cho tôi giữ thêm một buổi sáng nhé. Người ngồi ở đây thường không kịp nói mình đang mệt.', 'neutral'],
      ['ÔNG_LÃO', 'Ngày trước tôi mất việc. Bà ấy không hỏi gì, chỉ kéo chiếc ghế này ra chỗ có nắng để tôi ngồi.', 'warm'],
      ['NỮ_TRẺ', 'Người phụ nữ nhìn ông, rồi lặng lẽ chùi vết phấn. Dưới lớp bụi là những cái tên đã được khắc rất nhỏ.', 'warm'],
      ['K_N', 'Chiều ấy, quản lý tự tay sửa chân ghế. Tấm biển mới chỉ ghi: Mời bạn ngồi nghỉ một chút.', 'warm']
    ]
  },
  {
    title: 'Ngôi làng sau màn sương', genre: 'Bí ẩn', theme: 'midnight',
    hook: 'Từ bên kia đèo, một cô gái nhìn thấy ngôi làng sáng đèn trên mặt hồ, dù bản đồ không có tên làng.',
    scenes: [
      ['K_N', 'Mỗi lần sương tràn qua đèo, Linh lại thấy mái ngói đỏ bên kia hồ. Đến sáng, mặt nước trống trơn.', 'mysterious'],
      ['NỮ_TRẺ', 'Nếu đó là làng thật, vì sao tiếng chuông chỉ vọng về từ phía mặt nước?', 'tense'],
      ['ÔNG_LÃO', 'Ta từng chèo đến đó. Chỉ gặp một bậc đá và một chiếc đèn còn ấm.', 'mysterious'],
      ['K_N', 'Linh đặt máy ảnh trên bờ. Trong tấm hình vừa rửa, ngôi làng biến mất, nhưng bóng của nó vẫn còn.', 'tense'],
      ['NỮ_TRẺ', 'Bóng ấy không nằm dưới nước. Nó nằm trên mây. Có ai đó đang chiếu ánh sáng từ sau ngọn núi.', 'wonder'],
      ['K_N', 'Cô lần theo đường mòn và tìm thấy một máy chiếu cũ. Bên cạnh nó là tấm bản đồ vẽ tay của một ngôi làng chưa từng được xây.', 'mysterious']
    ]
  },
  {
    title: 'Tiếng bước chân trên tầng ba', genre: 'Kinh dị nhẹ', theme: 'interior',
    hook: 'Tòa nhà chỉ có hai tầng, nhưng mỗi đêm bảo vệ nghe tiếng dép đi qua trần nhà.',
    scenes: [
      ['K_N', 'Đúng mười hai giờ, tiếng dép kéo từ đầu hành lang đến cuối. Camera chỉ hiện hai tầng nhà tối.', 'mysterious'],
      ['NAM_LỚN', 'Tôi đã khóa cầu thang rồi. Ai còn đi ở trên đó?', 'tense'],
      ['NỮ_TRẺ', 'Đừng nhìn lên vội. Hãy nghe xem tiếng chân có dừng khi mình dừng không.', 'tense'],
      ['K_N', 'Họ cùng đứng yên. Tiếng dép vẫn tiếp tục, rồi một nhịp thứ hai bất ngờ xuất hiện.', 'tense'],
      ['ÔNG_LÃO', 'Tầng ba từng có trong bản thiết kế. Người thợ giữ lại chiếc chuông gió trên mái khi công trình đổi ý.', 'mysterious'],
      ['K_N', 'Gió đã làm chiếc chuông gõ vào mái tôn. Nhưng lúc họ rời đi, trên nền bụi xuất hiện thêm một dấu chân ướt.', 'tense']
    ]
  },
  {
    title: 'Bức thư không đề tên', genre: 'Đời thường', theme: 'city',
    hook: 'Một bức thư bị trả lại ba lần cuối cùng đã đến tay người cần đọc nó nhất.',
    scenes: [
      ['K_N', 'Chị bưu tá nhặt được phong thư không ghi tên, chỉ có hình một cây bàng trước cổng trường.', 'wonder'],
      ['NỮ_TRẺ', 'Tôi sẽ đi hỏi quanh. Có lẽ ai đó đang chờ bức thư này.', 'neutral'],
      ['ÔNG_LÃO', 'Cây bàng ấy bị chặt lâu rồi. Nhưng người trồng nó vẫn bán trà ở đầu phố.', 'warm'],
      ['K_N', 'Người bán trà nhận thư, đọc rất lâu rồi đưa lại cho một cậu học trò đang đứng bên đường.', 'neutral'],
      ['NAM_TRẺ', 'Em tưởng chẳng ai nhớ đến em. Cảm ơn cô đã mang nó tới.', 'warm'],
      ['K_N', 'Trong thư là lời xin lỗi của người bạn cũ. Cậu gấp thư cẩn thận và nhắn một tin ngắn để hồi âm.', 'warm']
    ]
  }
];
function chooseStory(base, existing) {
  const counts = new Map(existing.map(s => [s.title, true]));
  const story = stories.find(s => !counts.has(s.title)) || stories[Math.floor(Math.random() * stories.length)];
  return { ...base, title: story.title, genre: story.genre, hook: story.hook, mysteryQuestion: '', cliffhanger: '',
    settingTheme: story.theme, sceneKey: story.theme, characters: [],
    scenes: story.scenes.map(([tag, narration, mood], i) => ({
      index: i + 1, title: 'Cảnh ' + (i + 1), narration: '[' + (tag === 'K_N' ? 'KỂ' : tag) + ']: ' + narration,
      mood, settingTheme: story.theme, visualPrompt: narration, cameraMove: i % 2 ? 'pan_left' : 'dolly_push'
    }))
  };
}
module.exports = { chooseStory };

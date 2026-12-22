# Truyện Ngắn AI Studio

Studio sản xuất truyện ngắn và video, có văn phòng 3D để theo dõi nhân sự mô phỏng. Người vận hành tải MP4 về máy và tự đăng lên nền tảng mình chọn.

![Mô tả ảnh](./truyen-ngan-ai-studio/images/demo.jpg)
## Luồng hoạt động

1. Worker tạo kịch bản khi hàng chờ còn chỗ.
2. Worker tạo giọng đọc, dựng cảnh manga bằng FFmpeg và ghép video.
3. Kết quả xuất hiện trong bảng CEO. Duyệt để tải video, sau đó chọn tải MP4.
4. Sau khi tải, có thể lưu hồ sơ vào kho để giải phóng chỗ trong hàng chờ.

Hệ thống không tự đăng bài hoặc ghi nhận doanh thu khi duyệt video. Các số liệu tài chính và nhân sự cũ trong giao diện 3D là dữ liệu mô phỏng.

## Cài đặt

Cần Python 3 và Pillow để tạo tranh khi chưa có tài nguyên. Cài bằng `python -m pip install Pillow`. Có thể đặt `STUDIO_PYTHON` trỏ đến Python phù hợp.

Cần Node.js 22.13 trở lên và kết nối mạng để tải thư viện, mô hình 3D và sử dụng dịch vụ giọng đọc.

```powershell
npm ci
npm run start
```

Trong cửa sổ thứ hai, chạy `npm run agent`. Trên Windows có thể dùng `RunAll.bat` để mở cả hai. Truy cập http://localhost:3000 và đăng nhập CEO để lưu quyết định. Đặt `CEO_PIN` trong tệp `.env` để thay mã mặc định trước khi sử dụng.

## Tạo truyện bằng AI

Mặc định worker dùng mẫu kịch bản có sẵn. Để dùng OpenAI tạo kịch bản, thêm các biến sau vào `.env` trong thư mục ứng dụng.

```dotenv
STUDIO_AI_ENABLED=true
OPENAI_API_KEY=your_key
STUDIO_AI_MODEL=your_available_model
STUDIO_AI_DAILY_LIMIT=3
STUDIO_MAX_BACKLOG=5
AGENT_POLL_INTERVAL_SEC=30
```

Mỗi lần gọi API có thể phát sinh phí. Giới hạn tính theo số lần gọi mỗi ngày UTC, kể cả lần thất bại. Giới hạn này không đặt trần tiền. Hãy cấu hình ngân sách tại nhà cung cấp và giữ khóa riêng tư. Khi API lỗi hoặc hết lượt, worker chờ chu kỳ tiếp theo.

AI tạo văn bản qua API khi được bật. Video dùng bối cảnh minh họa theo chủ đề, lớp khí quyển, nhân vật 3D cách điệu và một số đạo cụ theo cảnh. Bộ dựng chưa sinh hình theo toàn bộ mô tả visualPrompt và chưa có hoạt hình nhân vật có khớp. Chuyển động hiện gồm máy quay, lớp khí quyển, đạo cụ và chuyển động nhẹ của nhân vật. Phụ đề được lưu riêng dưới dạng SRT để chỉnh sửa.

## Dữ liệu

Server và worker dùng chung `database.sqlite` qua SQLite WAL. Khi chưa có SQLite, lần khởi động đầu nhập truyện từ `database.json` nếu có. Giữ bản JSON cũ để đối chiếu. Video nằm trong `videos/`. Sao lưu cả cơ sở dữ liệu và video trước khi di chuyển dự án. Không chạy lệnh migrate trên dữ liệu đang dùng nếu chưa sao lưu.

## Kiểm thử

Chạy `npm test` để kiểm tra lưu trữ giữa tiến trình, hoàn tác và xác thực API. Các bài kiểm thử dùng thư mục tạm riêng.

## Giao diện và video

Intro chờ người dùng bật đèn hoặc kéo dây. Header hiển thị giờ Việt Nam theo đồng hồ máy. Bảng CEO có các nhóm chức năng đồng đều và hỗ trợ giảm chuyển động theo cài đặt hệ điều hành.

Video mới dùng nhân vật 3D cách điệu dựng bằng các khối hình học, chiếu thành ảnh trong suốt để ghép với bối cảnh 2D. Biểu cảm thay đổi theo nhóm cảm xúc, có chuyển động máy quay nhẹ và chuyển cảnh mờ. Chưa có nhân vật 3D có khớp hoặc diễn hoạt theo từng lời thoại. Phụ đề được lưu riêng dưới dạng SRT. TTS hoặc dựng cảnh lỗi sẽ thử lại theo giới hạn của worker. Trình phát MP4 có thanh tua và điều chỉnh tốc độ. Bản video cũ không tự dựng lại. Trong bảng CEO, chọn Dựng lại hình ảnh trên thẻ truyện để tạo bản MP4 mới từ âm thanh hiện có. Video gốc được giữ nguyên. Thời điểm chia cảnh của bản dựng lại được ước lượng theo độ dài lời thoại, vì vậy cần kiểm tra đồng bộ trước khi đăng. Bản dựng mặc định 1920 × 1080 ở 24 fps. Có thể đổi bằng DEFAULT_WIDTH, DEFAULT_HEIGHT và DEFAULT_FPS trong môi trường chạy.

## Cấu trúc thư mục

- `tools/illustration/` chứa công cụ tạo bối cảnh và nhân vật.
- `tools/video/` chứa công cụ dựng lại video.
- `data/backups/legacy-json/` chứa các bản sao lưu JSON cũ, giữ riêng để đối chiếu.
- `videos/` chứa MP4 và SRT đầu ra.
- `temp/` chứa dữ liệu tạm khi dựng và kiểm tra.

Có thể dựng lại một truyện từ dòng lệnh bằng `node tools/video/rebuild-video.js TN-2026-13`. Công cụ cập nhật liên kết video trong cơ sở dữ liệu sau khi kiểm tra MP4 thành công.

## Báo cáo Telegram

Cấu hình token mặc định bằng `TELEGRAM_BOT_TOKEN` trong `.env`. Đăng nhập CEO, mở Báo cáo và lưu Chat ID hoặc dùng chức năng lấy Chat ID sau khi nhắn cho bot. Đổi token trong giao diện cần mã 2681. Bật gửi tự động sau khi xác nhận Chat ID. Mã 4 số chỉ phù hợp cho sử dụng cục bộ, nên thay bằng cơ chế xác thực mạnh hơn nếu mở ra mạng. Không đưa token vào Git. Token đã chia sẻ trong cuộc trò chuyện nên được thu hồi và cấp lại qua BotFather.

# Kế hoạch skill: Game trắc nghiệm lớp học

Giả định: dùng trong Claude Code, cài riêng cho dự án này. Game web 2D, vẽ bằng code, chạy trên Cloudflare.

## Bắt buộc (13 skill)

| Giai đoạn | Skill | Dùng để |
|---|---|---|
| Chọn skill | `find-skills` | Chọn đúng skill trong số đã cài |
| Thiết kế học tập | `edu-game-1-learning-design` | Gắn cơ chế chơi với mục tiêu bài học |
| Câu hỏi | `edu-game-2-content-bank` | Soạn câu hỏi, đáp án nhiễu, giải thích |
| Dựng game học tập | `edu-game-3-build` | Gắn câu hỏi vào game, ghi kết quả |
| Chơi thử ở lớp | `edu-game-4-classroom-pilot` | Kiểm nội dung, dữ liệu học sinh, chơi thử |
| Điều phối | `webgame-director` | Điểm vào khi làm trò 2 và trò 3 |
| Luật và vòng lặp | `webgame-engine-core` | Lõi game tách khỏi hình ảnh |
| Hình ảnh | `webgame-code-art` | Vẽ SVG và Canvas bằng code |
| Âm thanh | `webgame-audio-synth` | Âm thanh tổng hợp, không cần file |
| Hiệu ứng | `webgame-juice-vfx` | Nổ, rung, bụi, phản hồi khi bấm |
| Kiểm thử | `webgame-qa-release` | Chụp màn hình, bot tự chơi |
| Máy chủ | `cloudflare-workers-d1-r2` | Workers và Durable Objects |
| Kết nối trực tiếp | `websockets-realtime` | Giữ nhịp, nối lại khi rớt mạng |

## Nên có

- `load-testing-k6-locust`: khi muốn thử nhiều lớp chơi cùng lúc.
- `webapp-ui-design`: khi chỉnh giao diện trang giáo viên.

## Không cần cài

- Skill three.js và 3D: cả ba trò đều là 2D hoặc 2.5D.
- `game-1…4`: bản cũ, dành cho Gemini.
- Skill tạo ảnh bằng Gemini: hình đã vẽ bằng code.

## Thứ tự dùng cho trò 2 và trò 3

`edu-game-1` → `edu-game-2` → `webgame-director` → `webgame-engine-core` → `webgame-code-art` → `webgame-juice-vfx` và `webgame-audio-synth` → `edu-game-3` → `webgame-qa-release` → `edu-game-4`

## Cài ở đâu

Chép vào `E:\Project\question\.claude\skills\`. Mở PowerShell trong thư mục dự án rồi chạy:

```powershell
powershell -ExecutionPolicy Bypass -File scripts\cai-skill.ps1
```

Sau đó mở lại Claude Code trong thư mục dự án.

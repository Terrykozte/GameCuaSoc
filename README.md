# Game Của Sóc — Đêm Nay Ai Chết?

Cổng trò chơi suy luận xã hội cho nhóm **5–20 người**, chạy trực tiếp trên trình duyệt (không cần cài app, không cần đăng ký tài khoản), tối ưu triển khai trên **Vercel** và quản lý quy trình chuẩn qua **GitHub**.

- **Production URL:** https://gamecuasoc.vercel.app/
- **Repository:** https://github.com/Terrykozte/GameCuaSoc
- **Vercel Dashboard:** https://vercel.com/terrykozte/gamecuasoc

---

## Kho trò chơi

| Trò chơi | Đường dẫn | Số người | Chế độ nổi bật |
| --- | --- | --- | --- |
| **Ma Sói Online** | `/masoi/` | 5–20 người | >80 vai trò, bot chơi thử, chung 1 máy có giọng dẫn, phòng QR (PeerJS) |
| **Kịch Bản Sát** | `/kich-ban-sat/` | 6–12 người | Nhập vai trinh thám, hồ sơ & manh mối realtime (Firebase), DM hoặc máy dẫn |
| **Đêm Đấu Tố** | `/dem-dau-to/` | 5–20 người | 4 bối cảnh, 3 phe, bảng lời khai & đồng hồ đấu tố, chung 1 máy hoặc QR |

---

## Cấu trúc dự án

```text
GameCuaSoc/
├── .github/
│   ├── ci.yml.example              # Mẫu GitHub Actions CI (đổi tên thành .github/workflows/ci.yml để bật)
│   ├── PULL_REQUEST_TEMPLATE.md    # Checklist bắt buộc cho mỗi Pull Request
│   └── ISSUE_TEMPLATE/             # Mẫu báo lỗi & đề xuất tính năng
├── public/                         # Thư mục xuất bản lên Vercel (outputDirectory)
│   ├── index.html                  # Trang chủ Hub (lọc game, nhận diện ván lưu, Chia sẻ, FAQ)
│   ├── 404.html                    # Trang lỗi 404 tùy chỉnh
│   ├── favicon.svg                 # Biểu tượng thương hiệu
│   ├── og-image.svg                # Ảnh chia sẻ mạng xã hội (Zalo/FB/Discord)
│   ├── manifest.webmanifest        # Cấu hình PWA (Thêm vào màn hình chính)
│   ├── robots.txt & sitemap.xml    # Chuẩn SEO
│   ├── privacy/index.html          # Chính sách quyền riêng tư
│   ├── terms/index.html            # Điều khoản sử dụng
│   ├── masoi/                      # Game Ma Sói
│   ├── kich-ban-sat/               # Game Kịch Bản Sát (+ config.example.js)
│   └── dem-dau-to/                 # Game Đêm Đấu Tố
├── scripts/
│   ├── dev-server.mjs              # Dev server mô phỏng chuẩn Vercel + in LAN IP test QR
│   ├── git-pull.mjs                # Kéo code an toàn (--rebase) + tự chạy check
│   ├── check-all.mjs               # Kiểm tra cấu trúc, JSON, HTML, link, JS, CSS, bảo mật
│   └── check-http.mjs              # HTTP Smoke Test toàn bộ route, redirect & 404
├── vercel.json                     # Cấu hình Vercel (trailingSlash, security & cache headers)
├── package.json                    # Scripts: dev, preview, build, pull, check, check:all
└── CONTRIBUTING.md                 # Hướng dẫn nhánh main/dev & Pull Request
```

---

## Lệnh làm việc nhanh (Dev · Pull · Check)

Yêu cầu: **Node.js >= 18** (không cần cài thêm gói `node_modules`).

| Lệnh | Công dụng |
| --- | --- |
| `npm run dev` | Chạy local server tại `http://localhost:3000/` kèm link LAN IP để quét QR trên điện thoại |
| `npm run pull` | Kéo code mới nhất từ GitHub an toàn (kiểm tra dirty tree → `fetch` → `pull --rebase` → tự chạy `check`) |
| `npm run check` | Kiểm tra tĩnh toàn bộ dự án (cấu trúc, JSON, HTML/SEO, link nội bộ, cú pháp JS/CSS, bảo mật) |
| `npm run check:http` | Khởi chạy server tạm và kiểm tra HTTP thực tế tất cả route, 308 trailing slash và 404 |
| `npm run check:all` | Chạy **toàn bộ** `check` + `check:http` (đây cũng là lệnh GitHub Actions CI chạy trên mọi PR) |
| `npm run build` | Lệnh build mà Vercel tự chạy trước khi deploy (đảm bảo code lỗi không bao giờ lên production) |
| `npm run preview` | Chạy `check` rồi khởi động server xem trước |

---

## Triển khai lên Vercel (30 giây)

1. Truy cập **https://vercel.com/terrykozte** → bấm **Add New… → Project**.
2. Chọn kho GitHub **`Terrykozte/GameCuaSoc`** → bấm **Import**.
3. Giữ nguyên cấu hình tự nhận từ `vercel.json`:
   - **Framework Preset:** Other (`null`)
   - **Build Command:** `npm run build`
   - **Output Directory:** `public`
4. Bấm **Deploy**.

Từ lúc này trở đi:
- Push / Merge vào nhánh **`main`** → tự động cập nhật **Production URL**.
- Push vào nhánh **`dev`** hoặc tạo **Pull Request** → tự động tạo **Preview URL** để test trước khi phát hành.
- Nếu muốn làm chung nhiều người hoàn toàn miễn phí: chỉ cần mời cộng tác viên làm **Collaborator** trên GitHub repo `Terrykozte/GameCuaSoc`.

---

## Lưu ý vận hành thực tế (Kịch Bản Sát — Firebase)

Hiện tại `public/kich-ban-sat/config.js` vẫn giữ cấu hình Firebase sẵn có để trò **Kịch Bản Sát** hoạt động ngay sau khi deploy.
Khi bạn muốn tách riêng hoàn toàn cơ sở dữ liệu để vận hành/kinh doanh độc lập:
1. Tạo một project mới trên [Firebase Console](https://console.firebase.google.com/).
2. Bật **Authentication → Anonymous** và **Realtime Database** (chọn region `asia-southeast1`).
3. Tham khảo mẫu trong `public/kich-ban-sat/config.example.js` và cập nhật lại thông số vào `public/kich-ban-sat/config.js`.
4. Chạy `npm run check:all` rồi commit & push lên GitHub để Vercel tự deploy.

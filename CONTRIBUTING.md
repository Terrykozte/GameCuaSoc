# Quy trình phát triển (Dev → Pull → Check → Deploy)

Dự án **Game Của Sóc** áp dụng mô hình nhánh chuẩn thực tế kết hợp **GitHub Actions CI** và **Vercel**:

## 1. Cấu trúc nhánh (Branching Strategy)
- `main`: Nhánh **Production** — luôn ổn định. Mỗi lần merge vào `main`, Vercel tự động cập nhật web chính.
- `dev`: Nhánh **Staging / Tích hợp** — nơi gom các tính năng mới để test trên Vercel Preview URL trước khi đưa lên `main`.
- `feat/<tên>` hoặc `fix/<tên>`: Nhánh tính năng / sửa lỗi tách ra từ `dev`.

## 2. Quy trình làm việc hằng ngày

### Bước 1: Kéo code mới nhất (Pull + Auto Check)
```bash
git checkout dev
npm run pull
```
Lệnh `npm run pull` sẽ tự động:
1. Kiểm tra thư mục làm việc có file chưa commit không (tránh ghi đè mất code).
2. `git fetch origin --prune` và `git pull --rebase`.
3. Chạy `npm run check` ngay sau khi kéo về.

### Bước 2: Chạy môi trường Dev
```bash
npm run dev
```
- Mở `http://localhost:3000/` trên máy tính.
- Dùng link `Network: http://<LAN-IP>:3000/` để quét mã QR test trực tiếp trên điện thoại cùng Wi-Fi.

### Bước 3: Kiểm tra toàn bộ trước khi Push
```bash
npm run check:all
```
Lệnh này kiểm tra toàn diện:
- Đủ file cốt lõi, không còn rác cấu hình cũ.
- Hợp lệ toàn bộ JSON (`package.json`, `vercel.json`, `manifest.webmanifest`, `scripts.enc.json`).
- Chuẩn HTML/SEO/PWA và **0 liên kết nội bộ bị hỏng**.
- Kiểm tra cú pháp toàn bộ file `.js` và inline `<script>` trong HTML.
- Kiểm tra cân bằng cú pháp CSS & rà soát bảo mật.
- Tự khởi động server và chạy **HTTP Smoke Test** (200 OK, 308 Trailing Slash Redirect, Security Headers, Custom 404).

### Bước 4: Đẩy code & Tạo Pull Request
```bash
git checkout -b feat/ten-tinh-nang
git add .
git commit -m "feat: mo ta ngan gon"
git push -u origin feat/ten-tinh-nang
```
Sau đó mở **Pull Request** trên GitHub vào nhánh `dev` (hoặc từ `dev` vào `main`):
- GitHub Actions tự động chạy `CI — Check Toàn Bộ`.
- Vercel tự động tạo **Preview URL** riêng cho Pull Request để bạn test trực tiếp trên điện thoại trước khi bấm Merge.

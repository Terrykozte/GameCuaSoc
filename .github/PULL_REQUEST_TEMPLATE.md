## Mô tả thay đổi
<!-- Mô tả ngắn gọn bạn đã thêm tính năng gì hoặc sửa lỗi gì -->

## Phạm vi ảnh hưởng
- [ ] Trang chủ Hub (`public/index.html`)
- [ ] Ma Sói (`public/masoi/`)
- [ ] Kịch Bản Sát (`public/kich-ban-sat/`)
- [ ] Đêm Đấu Tố (`public/dem-dau-to/`)
- [ ] Cấu hình Vercel / CI / Scripts (`vercel.json`, `scripts/`, `.github/`)

## Checklist kiểm tra trước khi Merge
- [ ] Đã kéo code mới nhất bằng `npm run pull`
- [ ] Đã chạy `npm run check:all` và vượt qua 100% không có lỗi
- [ ] Đã kiểm tra giao diện trên màn hình điện thoại (responsive) và nút quay lại trang chủ
- [ ] Đã kiểm tra link Vercel Preview tự sinh trên PR này
- [ ] Không commit nhầm file `.env`, private key hoặc thông tin nhạy cảm

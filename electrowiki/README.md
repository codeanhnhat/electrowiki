# Điện Thư Viện (ElectroWiki)

Nền tảng tri thức cộng đồng về linh kiện điện tử, điện công nghiệp, tự động hóa, vi điều khiển/IoT, đo lường và thiết kế mô phỏng.

## Tính năng có trong bộ khung

- Trang chủ, danh mục và thư viện bài viết công khai.
- Tài khoản email/mật khẩu qua Supabase Auth.
- Vai trò `reader`, `editor`, `admin`; vai trò mặc định là `reader`. Thành viên đã đăng nhập có thể gửi bài; quyền kiểm duyệt trong MVP chỉ dành cho `admin`, `editor` là vai trò dự trữ để mở rộng.
- Bài viết đi qua luồng `pending` → `published` hoặc `rejected`; không tự xuất bản. Tác giả có thể sửa bài bị từ chối và gửi lại.
- Thành viên đăng nhập có thể đề xuất sửa bài đã công khai; quản trị viên xem bản so sánh, duyệt/từ chối; phiên bản cũ được lưu vào lịch sử.
- Trang quản trị có hàng đợi duyệt, duyệt/xuất bản và yêu cầu chỉnh sửa kèm ghi chú.
- Lưu lịch sử phiên bản cũ của bài viết khi có thay đổi.
- Tệp đính kèm không bắt buộc: datasheet PDF, ZIP, STL, OBJ, STEP, GLB/GLTF, SVG, ảnh, DXF/DWG và một số tệp thiết kế mạch/dữ liệu. Tải trực tiếp lên Storage riêng tư, tối đa 10 tệp và 20 MB/tệp.
- Bucket lưu trữ riêng tư; upload trực tiếp từ trình duyệt, giới hạn 10 tệp/bài và 20 MB/tệp ở giao diện, Storage policy và database; API kiểm tra quyền đọc trước khi cấp URL tải xuống có thời hạn 60 giây.
- Trang hỗ trợ, đối tác và tiếp thị đã có route placeholder, mặc định khóa bằng feature flags.
- Header bảo mật cơ bản và GitHub Actions kiểm tra lint/typecheck.

## Kiến trúc

- **Next.js App Router + TypeScript**: giao diện và server actions/API.
- **Supabase Auth + PostgreSQL + Storage**: xác thực, dữ liệu và tệp. `proxy.ts` xác minh token và gia hạn phiên/cookie theo hướng dẫn SSR hiện hành.
- **GitHub**: lưu mã nguồn, kiểm tra tự động.
- **Vercel**: lựa chọn triển khai Next.js đơn giản.
- **Cloudflare**: khuyến nghị làm DNS/CDN/WAF ở lớp biên khi đưa website ra công khai.

## 1. Yêu cầu

- Node.js 22 trở lên.
- Tài khoản GitHub.
- Một Supabase project.
- Một nền tảng deploy hỗ trợ Next.js, ví dụ Vercel.

## 2. Tạo database và Storage

1. Tạo project tại <https://supabase.com>.
2. Mở **SQL Editor**.
3. Chạy toàn bộ file `supabase/migrations/202612060001_initial.sql`.
4. Trong **Authentication → URL Configuration**, đặt Site URL là domain website; thêm `http://localhost:3000` và domain production vào Redirect URLs.
5. Bật xác nhận email nếu muốn xác minh địa chỉ email trước khi sử dụng.
6. Trong **Authentication → Rate Limits**, cấu hình giới hạn gửi OTP/email và đăng nhập phù hợp với quy mô website.

Migration tạo các bảng `profiles`, `articles`, `article_revisions`, `article_attachments`, `article_edit_proposals`, bật RLS và tạo bucket riêng tư `article-files`.

## 3. Tạo tài khoản quản trị đầu tiên

- Trước tiên đăng ký tài khoản bằng giao diện `/signup` và xác nhận email nếu được yêu cầu.
- Trong Supabase SQL Editor, thay email mẫu bằng email quản trị đã đăng ký rồi chạy:

```sql
update public.profiles
set role = 'admin'
where id = (
  select id from auth.users
  where email = 'admin@example.com'
);
```

- Xác nhận chỉ có tài khoản do bạn kiểm soát được nâng lên `admin`.
- Không cấp quyền admin bằng dữ liệu gửi từ trình duyệt. Role được lưu riêng trong bảng `profiles`, và RLS kiểm soát quyền truy cập.

## 4. Chạy trên máy

```bash
cp .env.example .env.local
```

Điền hai giá trị trong `.env.local` từ **Supabase → Project Settings → API**:

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
```

Sau đó:

```bash
npm install
npm run dev
```

Mở `http://localhost:3000`.

**Không đưa `service_role` key vào biến `NEXT_PUBLIC_*`, frontend, GitHub hoặc file được commit.** Bộ khung này không cần service role key.

## 5. Đưa mã nguồn lên GitHub

Tạo repository mới trên GitHub, sau đó chạy tại thư mục dự án:

```bash
git init
git add .
git commit -m "Initial ElectroWiki platform"
git branch -M main
git remote add origin https://github.com/USERNAME/REPOSITORY.git
git push -u origin main
```

Thay `USERNAME` và `REPOSITORY` bằng tên tài khoản và repository GitHub của bạn. Không commit `.env.local`.

GitHub Actions chạy ESLint và TypeScript typecheck khi push hoặc tạo pull request vào `main`.

## 6. Deploy

1. Import repository GitHub vào Vercel.
2. Thêm `NEXT_PUBLIC_SUPABASE_URL` và `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` trong Environment Variables.
3. Deploy.
4. Thêm domain production vào Supabase Auth Redirect URLs và Site URL.
5. Kiểm tra đăng ký, đăng nhập, gửi bài, duyệt bài và tải tệp trước khi mở rộng lưu lượng.

## 7. Bật MFA cho quản trị viên

1. Cấu hình MFA/TOTP trong Supabase Auth theo hướng dẫn chính thức.
2. Đăng ký và xác thực yếu tố thứ hai bằng tài khoản admin.
3. Sau khi xác thực thành công, ứng dụng chuyển đến `/admin`.
4. Cả server action và PostgreSQL RLS đều yêu cầu phiên admin đạt AAL2 khi duyệt hoặc xóa nội dung.

Không xóa yếu tố MFA của tài khoản admin duy nhất nếu chưa có phương án khôi phục quyền quản trị.

## 8. Mở các module sau này

Trong `lib/config.ts`:

```ts
features: {
  marketing: false,
  supportCenter: false,
  partnerLinks: false,
}
```

Đổi một giá trị thành `true` để hiển thị liên kết tương ứng. Các route placeholder hiện chưa có CRM, hệ thống ticket, thanh toán, quản lý chiến dịch hay chức năng theo dõi chuyển đổi; cần triển khai backend và chính sách trước khi bật trên production.

## 9. Bảo mật và vận hành — việc cần làm trước khi mở công khai

Bộ khung có các kiểm soát ban đầu, không phải cam kết chống mọi cuộc tấn công hay bảo đảm uptime:

- RLS trên bảng dữ liệu và bucket Storage; dữ liệu nội bộ của admin chỉ hiển thị ở phiên MFA AAL2; quyền admin không được lấy từ client input.
- Phiên Supabase lưu qua cookie SSR; route tải tệp kiểm tra quyền và dùng signed URL có thời hạn.
- Header CSP, HSTS, `X-Frame-Options`, `nosniff`, Referrer Policy và Permissions Policy.
- Không lưu mật khẩu dạng plaintext; xác thực do Supabase Auth quản lý.
- Bật MFA bắt buộc cho admin, email verification và kiểm tra rate limit của Supabase trước production.
- Đặt Cloudflare proxy/CDN, WAF managed rules, DDoS protection và giới hạn request tại edge. Turnstile cần được xác minh ở server; trong mã hiện tại mới có chỗ cấu hình, **chưa tích hợp kiểm tra token**.
- Bật backup phù hợp ở Supabase; định kỳ thử khôi phục database và tệp. Một bản sao lưu chưa từng kiểm thử không phải kế hoạch khôi phục.
- Theo dõi lỗi deploy, log ứng dụng, database connections, dung lượng Storage và trạng thái nhà cung cấp.
- Quét mã độc cho tệp trước khi công khai. Mặc dù giới hạn loại phần mở rộng, file ZIP và mô hình vẫn có thể chứa nội dung nguy hiểm; không mở tệp không rõ nguồn.
- Có quy trình báo cáo lỗi, gỡ tài liệu vi phạm bản quyền, sửa thông tin sai và xử lý nội dung mất an toàn.
- Bổ sung rate limiter ở server cho gửi bài/upload và API quan trọng; CAPTCHA/Turnstile không thay thế rate limiting.

## 10. Phần chưa có trong MVP

- Trình xem 3D/2D trực tiếp trong trang; hiện tại người viết có thể đính kèm tệp mô hình để tải xuống.
- Bộ lọc thông số linh kiện có cấu trúc, tìm kiếm full-text chuyên sâu, so sánh linh kiện và taxonomy nhiều cấp.
- Bình luận, đánh giá, theo dõi bài, bookmark và trang hồ sơ thành viên.
- Giao diện lịch sử phiên bản để người đọc xem/khôi phục từng revision; bản hiện tại ghi nhận revision trong database.
- Ticket hỗ trợ, marketing automation, quảng cáo, analytics chiến dịch và affiliate tracking.
- Tích hợp Turnstile server-side, virus scanning và rate limiter ứng dụng.
- Quản lý nâng/hạ vai trò thành viên qua trang admin; role phải đổi qua SQL bởi chủ dự án trong bản đầu.

Các phần trên được tách rõ để có thể phát triển tiếp mà không giả vờ rằng đã hoạt động.

## License

Chưa gắn giấy phép. Chủ dự án cần chọn giấy phép mã nguồn và quy định giấy phép nội dung người dùng trước khi công bố rộng rãi.

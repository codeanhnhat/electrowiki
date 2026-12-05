import type { Metadata } from 'next';
import Link from 'next/link';
import { createArticle } from '@/app/actions';
import { requireUser } from '@/lib/auth';

export const metadata: Metadata = { title: 'Đóng góp bài viết' };

type Props = { searchParams: Promise<{ error?: string }> };

export default async function WritePage({ searchParams }: Props) {
  await requireUser();
  const { error } = await searchParams;
  return (
    <div className="page-wrap narrow-wrap">
      <div className="page-intro"><div className="eyebrow">COMMUNITY CONTRIBUTION</div><h1>Đóng góp tri thức</h1><p>Viết tài liệu kỹ thuật có cấu trúc, nguồn tham khảo rõ ràng và có thể được người khác kiểm chứng.</p></div>
      {error && <div className="notice notice-error">Dữ liệu chưa hợp lệ hoặc không thể lưu. Kiểm tra các trường bắt buộc rồi thử lại.</div>}
      <form className="editor-form" action={createArticle}>
        <label>Tiêu đề bài viết<input name="title" minLength={8} maxLength={160} required placeholder="Ví dụ: Nguyên lý hoạt động của MOSFET kênh N" /></label>
        <label>Lĩnh vực<select name="category" required defaultValue=""><option value="" disabled>Chọn lĩnh vực</option><option>Linh kiện điện tử</option><option>Điện và điện công nghiệp</option><option>Tự động hóa</option><option>Vi điều khiển & IoT</option><option>Đo lường & kiểm thử</option><option>Thiết kế & mô phỏng</option><option>An toàn điện</option><option>Khác</option></select></label>
        <label>Tóm tắt<input name="summary" minLength={20} maxLength={500} required placeholder="Mô tả ngắn nội dung và mục đích của tài liệu" /></label>
        <label>Nội dung kỹ thuật<textarea name="body" minLength={80} maxLength={60000} rows={16} required placeholder={'## 1. Tổng quan\nMô tả thiết bị hoặc linh kiện...\n\n## 2. Thông số kỹ thuật\n- Điện áp định mức:\n- Dòng điện định mức:\n\n## 3. Nguyên lý hoạt động\n...\n\n## 4. Ứng dụng và lưu ý an toàn\n...\n\n## 5. Nguồn tham khảo\n- Link datasheet / tài liệu nhà sản xuất'} /></label>
        <div className="editor-note"><strong>Tệp đính kèm:</strong> Sau khi gửi bài, bạn có thể tải datasheet PDF, sơ đồ hoặc mô hình 2D/3D lên trực tiếp tại cuối trang bài viết.</div>
        <div className="editor-note"><strong>Quy trình xuất bản:</strong> Bài viết được gửi ở trạng thái chờ duyệt. Quản trị viên sẽ kiểm tra nội dung, nguồn tham khảo và tệp trước khi công khai.</div>
        <button className="button button-primary button-wide" type="submit">Gửi bài để kiểm duyệt <span>→</span></button>
      </form>
      <p className="form-footnote">Không tải lên tài liệu có bản quyền khi chưa được phép. Không đăng sơ đồ đấu nối thiếu cảnh báo nguy hiểm hoặc thông tin có thể gây mất an toàn.</p>
    </div>
  );
}

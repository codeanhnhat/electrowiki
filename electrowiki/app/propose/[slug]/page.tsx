import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createEditProposal } from '@/app/actions';
import { requireUser } from '@/lib/auth';

export const metadata: Metadata = { title: 'Đề xuất chỉnh sửa' };
type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ error?: string }> };

export default async function ProposeEditPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const { error } = await searchParams;
  const { supabase } = await requireUser();
  const { data: article } = await supabase.from('articles')
    .select('slug,title,category,summary,body,status')
    .eq('slug', slug).maybeSingle();
  if (!article || article.status !== 'published') notFound();

  return <div className="page-wrap narrow-wrap">
    <div className="page-intro"><div className="eyebrow">COMMUNITY REVIEW</div><h1>Đề xuất chỉnh sửa</h1><p>Bản đề xuất không thay đổi bài viết đang công khai. Quản trị viên sẽ so sánh và duyệt trước khi áp dụng.</p></div>
    {error && <div className="notice notice-error">Không thể gửi đề xuất. Kiểm tra nội dung hoặc thử lại.</div>}
    <div className="editor-note"><strong>Bài viết gốc:</strong> {article.title}</div>
    <form className="editor-form" action={createEditProposal}>
      <input type="hidden" name="slug" value={article.slug} />
      <label>Tiêu đề đề xuất<input name="title" defaultValue={article.title} minLength={8} maxLength={160} required /></label>
      <label>Lĩnh vực<select name="category" defaultValue={article.category} required><option>Linh kiện điện tử</option><option>Điện và điện công nghiệp</option><option>Tự động hóa</option><option>Vi điều khiển & IoT</option><option>Đo lường & kiểm thử</option><option>Thiết kế & mô phỏng</option><option>An toàn điện</option><option>Khác</option></select></label>
      <label>Tóm tắt<input name="summary" defaultValue={article.summary} minLength={20} maxLength={500} required /></label>
      <label>Nội dung đề xuất<textarea name="body" defaultValue={article.body} minLength={80} maxLength={60000} rows={20} required /></label>
      <div className="editor-note"><strong>Lưu ý:</strong> Hãy sửa trên bản nội dung hiện tại, ghi rõ nguồn datasheet hoặc tiêu chuẩn và tránh xóa thông tin đang còn chính xác. Nếu bài gốc thay đổi trước khi đề xuất được duyệt, đề xuất sẽ bị đánh dấu phiên bản cũ.</div>
      <button className="button button-primary button-wide" type="submit">Gửi đề xuất kiểm duyệt <span>→</span></button>
    </form>
    <p className="form-footnote"><Link className="text-link" href={`/articles/${article.slug}`}>← Quay lại bài viết</Link></p>
  </div>;
}

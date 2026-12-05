import { notFound, redirect } from 'next/navigation';
import type { Metadata } from 'next';
import Link from 'next/link';
import { updateArticle } from '@/app/actions';
import { requireUser } from '@/lib/auth';

export const metadata: Metadata = { title: 'Chỉnh sửa bài viết' };
type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string }> };

export default async function EditArticlePage({ params, searchParams }: Props) {
  const { id } = await params;
  const { error } = await searchParams;
  const { supabase, user } = await requireUser();
  const { data: article } = await supabase.from('articles')
    .select('id,title,category,summary,body,author_id,status')
    .eq('id', id).maybeSingle();
  if (!article || article.author_id !== user.id) notFound();
  if (!['draft', 'rejected'].includes(article.status)) redirect('/my-articles');

  return <div className="page-wrap narrow-wrap">
    <div className="page-intro"><div className="eyebrow">ARTICLE REVISION</div><h1>Chỉnh sửa bài viết</h1><p>Nội dung sẽ chuyển về trạng thái chờ duyệt sau khi gửi lại.</p></div>
    {error && <div className="notice notice-error">Không thể lưu thay đổi. Kiểm tra nội dung hoặc thử lại.</div>}
    <form className="editor-form" action={updateArticle}>
      <input type="hidden" name="article_id" value={article.id} />
      <label>Tiêu đề bài viết<input name="title" defaultValue={article.title} minLength={8} maxLength={160} required /></label>
      <label>Lĩnh vực<select name="category" defaultValue={article.category} required><option>Linh kiện điện tử</option><option>Điện và điện công nghiệp</option><option>Tự động hóa</option><option>Vi điều khiển & IoT</option><option>Đo lường & kiểm thử</option><option>Thiết kế & mô phỏng</option><option>An toàn điện</option><option>Khác</option></select></label>
      <label>Tóm tắt<input name="summary" defaultValue={article.summary} minLength={20} maxLength={500} required /></label>
      <label>Nội dung kỹ thuật<textarea name="body" defaultValue={article.body} minLength={80} maxLength={60000} rows={18} required /></label>
      <div className="editor-note"><strong>Lưu ý:</strong> Bản chỉnh sửa sẽ được lưu thành phiên bản mới và chuyển về hàng đợi kiểm duyệt. Tệp đính kèm hiện có vẫn được giữ nguyên.</div>
      <button className="button button-primary button-wide" type="submit">Lưu và gửi lại kiểm duyệt <span>→</span></button>
    </form>
    <p className="form-footnote"><Link className="text-link" href="/my-articles">← Quay lại bài viết của tôi</Link></p>
  </div>;
}

import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { createClient } from '@/lib/supabase/server';
import { getCurrentUser } from '@/lib/auth';
import { formatDate } from '@/lib/utils';
import StatusBadge from '@/components/StatusBadge';
import AttachmentUploader from '@/components/AttachmentUploader';

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ submitted?: string; resubmitted?: string; proposal?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const supabase = await createClient();
  const { data } = await supabase.from('articles').select('title,summary').eq('slug', slug).maybeSingle();
  return { title: data?.title ?? 'Bài viết', description: data?.summary ?? undefined };
}

export default async function ArticlePage({ params, searchParams }: Props) {
  const { slug } = await params;
  const { submitted, resubmitted, proposal } = await searchParams;
  const { supabase, user } = await getCurrentUser();
  const { data: article } = await supabase.from('articles')
    .select('id,slug,title,category,summary,body,status,author_id,created_at,published_at,moderation_note')
    .eq('slug', slug).maybeSingle();
  if (!article) notFound();

  const isOwner = user?.id === article.author_id;
  const { data: profile } = user ? await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle() : { data: null };
  const isAdmin = profile?.role === 'admin';
  if (article.status !== 'published' && !isOwner && !isAdmin) notFound();

  const { data: author } = await supabase.from('profiles').select('display_name').eq('id', article.author_id).maybeSingle();
  const { data: attachments } = await supabase.from('article_attachments')
    .select('id,original_name,size_bytes,file_kind,mime_type')
    .eq('article_id', article.id).order('created_at');

  return (
    <article className="article-page">
      {submitted && <div className="notice notice-success">Bài viết đã được gửi và đang chờ quản trị viên kiểm duyệt.</div>}
      {resubmitted && <div className="notice notice-success">Bài viết đã được cập nhật và gửi lại để kiểm duyệt.</div>}
      {proposal === 'sent' && <div className="notice notice-success">Đề xuất chỉnh sửa đã được gửi đến hàng đợi quản trị viên.</div>}
      <div className="article-breadcrumb"><Link href="/library">Thư viện</Link><span>/</span><span>{article.category}</span></div>
      <header className="article-header">
        <span className="category-pill">{article.category}</span>
        {article.status !== 'published' && <StatusBadge status={article.status} />}
        <h1>{article.title}</h1>
        <p className="article-lead">{article.summary}</p>
        <div className="article-byline"><span>Đóng góp bởi <strong>{author?.display_name || 'Thành viên'}</strong></span><span>{formatDate(article.created_at)}</span></div>
      </header>
      {article.status === 'rejected' && article.moderation_note && <div className="notice notice-warning"><strong>Ghi chú kiểm duyệt:</strong> {article.moderation_note}</div>}
      {isOwner && ['draft', 'rejected'].includes(article.status) && <div className="article-edit-bar"><span>Bạn có thể chỉnh sửa và gửi lại nội dung này.</span><Link className="button button-secondary button-small" href={`/write/${article.id}`}>Chỉnh sửa bài viết</Link></div>}
      {user && article.status === 'published' && <div className="article-edit-bar"><span>Phát hiện thông tin cần cập nhật? Gửi bản đề xuất để quản trị viên xem xét.</span><Link className="button button-secondary button-small" href={`/propose/${article.slug}`}>Đề xuất chỉnh sửa</Link></div>}
      <div className="article-content"><ReactMarkdown remarkPlugins={[remarkGfm]}>{article.body}</ReactMarkdown></div>
      {attachments?.length || (isOwner && article.status !== 'published') ? <section className="attachments-panel"><div className="eyebrow">TỆP ĐÍNH KÈM</div><h2>Datasheet, sơ đồ và mô hình</h2><p>Các tệp do người đóng góp cung cấp. Hãy kiểm tra nguồn và phiên bản trước khi sử dụng trong thiết kế thực tế.</p>{isOwner && article.status !== 'published' && <AttachmentUploader articleId={article.id} userId={user!.id} />}<div className="attachment-list">{attachments?.map((file) => <a className="attachment-item" href={`/api/files/${file.id}`} key={file.id}><span className="file-icon">{file.file_kind === 'datasheet' ? 'PDF' : 'FILE'}</span><span><strong>{file.original_name}</strong><small>{(file.size_bytes / 1024 / 1024).toFixed(2)} MB · {file.file_kind === 'datasheet' ? 'Datasheet' : 'Tài nguyên / mô hình 2D-3D'}</small></span><span className="download-mark">↓</span></a>)}</div></section> : <section className="attachments-panel attachments-empty"><div className="eyebrow">TỆP ĐÍNH KÈM</div><h2>Tài liệu bổ sung</h2><p>Người viết chưa đính kèm datasheet hoặc mô hình cho bài viết này.</p></section>}
      <div className="article-disclaimer">Thông tin mang tính tham khảo kỹ thuật. Luôn đối chiếu datasheet chính hãng, tiêu chuẩn hiện hành và quy trình an toàn trước khi đấu nối hoặc vận hành thiết bị.</div>
    </article>
  );
}

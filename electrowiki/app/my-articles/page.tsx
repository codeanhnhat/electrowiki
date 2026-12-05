import type { Metadata } from 'next';
import Link from 'next/link';
import { requireUser } from '@/lib/auth';
import { formatDate } from '@/lib/utils';
import StatusBadge from '@/components/StatusBadge';

export const metadata: Metadata = { title: 'Bài viết của tôi' };
type Props = { searchParams: Promise<{ error?: string }> };

export default async function MyArticlesPage({ searchParams }: Props) {
  const { supabase, user } = await requireUser();
  const { error } = await searchParams;
  const { data: articles } = await supabase.from('articles')
    .select('id,slug,title,category,status,created_at,updated_at')
    .eq('author_id', user.id).order('updated_at', { ascending: false }).limit(100);

  return <div className="page-wrap">
    <div className="page-intro"><div className="eyebrow">CONTRIBUTOR AREA</div><h1>Bài viết của tôi</h1><p>Theo dõi trạng thái kiểm duyệt và cập nhật các tài liệu đã gửi.</p></div>
    {error && <div className="notice notice-error">Không thể cập nhật bài viết. Kiểm tra trạng thái hoặc dữ liệu rồi thử lại.</div>}
    <div className="my-articles-list">
      {articles?.length ? articles.map((article) => <div className="my-article-row" key={article.id}>
        <div><div className="my-article-meta"><span className="category-pill">{article.category}</span><StatusBadge status={article.status} /><time>{formatDate(article.updated_at)}</time></div><h3><Link href={`/articles/${article.slug}`}>{article.title}</Link></h3></div>
        <div className="my-article-actions"><Link className="text-link" href={`/articles/${article.slug}`}>Xem →</Link>{['draft', 'rejected'].includes(article.status) && <Link className="button button-secondary button-small" href={`/write/${article.id}`}>Chỉnh sửa</Link>}</div>
      </div>) : <div className="empty-state"><strong>Bạn chưa gửi bài viết nào.</strong><p>Chia sẻ tài liệu đầu tiên với cộng đồng.</p><Link className="button button-primary button-small" href="/write">Tạo bài viết</Link></div>}
    </div>
  </div>;
}

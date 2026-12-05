import type { Metadata } from 'next';
import ArticleCard from '@/components/ArticleCard';
import { createClient } from '@/lib/supabase/server';

export const metadata: Metadata = { title: 'Thư viện kỹ thuật' };

type Props = { searchParams: Promise<{ q?: string }> };

export default async function LibraryPage({ searchParams }: Props) {
  const { q = '' } = await searchParams;
  const query = q.trim().slice(0, 80);
  const supabase = await createClient();
  let request = supabase.from('articles')
    .select('slug,title,category,summary,created_at')
    .eq('status', 'published')
    .order('published_at', { ascending: false })
    .limit(60);
  if (query) {
    const safeQuery = query.replace(/[^\p{L}\p{N}\s-]/gu, '').trim();
    request = request.or(`title.ilike.%${safeQuery}%,category.ilike.%${safeQuery}%,summary.ilike.%${safeQuery}%,body.ilike.%${safeQuery}%`);
  }
  const { data: articles, error } = await request;

  return (
    <div className="page-wrap">
      <div className="page-intro"><div className="eyebrow">ELECTROWIKI / KNOWLEDGE BASE</div><h1>Thư viện kỹ thuật</h1><p>Tra cứu kiến thức về linh kiện, thiết bị điện, hệ thống điều khiển và công nghệ tự động hóa.</p></div>
      <form className="search-form" action="/library" method="get"><input name="q" defaultValue={query} placeholder="Tìm theo tên linh kiện, thiết bị hoặc chủ đề..." aria-label="Từ khóa tìm kiếm" /><button className="button button-primary" type="submit">Tìm kiếm</button></form>
      <div className="results-caption">{query ? `Kết quả cho “${query}”` : 'Tất cả bài viết đã xuất bản'} <span>{articles?.length ?? 0} tài liệu</span></div>
      {error ? <div className="notice notice-error">Không thể tải thư viện. Kiểm tra cấu hình cơ sở dữ liệu.</div> : articles?.length ? <div className="article-grid">{articles.map((article) => <ArticleCard article={article} key={article.slug} />)}</div> : <div className="empty-state"><strong>Chưa tìm thấy bài viết phù hợp.</strong><p>Thử một từ khóa khác hoặc quay lại khi thư viện có thêm nội dung.</p></div>}
    </div>
  );
}

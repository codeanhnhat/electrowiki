import Link from 'next/link';
import { formatDate } from '@/lib/utils';

type ArticleCardProps = {
  article: {
    slug: string;
    title: string;
    category: string;
    summary: string;
    created_at: string;
  };
};

export default function ArticleCard({ article }: ArticleCardProps) {
  return (
    <article className="article-card">
      <div className="article-card-meta"><span className="category-pill">{article.category}</span><time>{formatDate(article.created_at)}</time></div>
      <h3><Link href={`/articles/${article.slug}`}>{article.title}</Link></h3>
      <p>{article.summary}</p>
      <Link className="text-link" href={`/articles/${article.slug}`}>Đọc tài liệu <span aria-hidden="true">→</span></Link>
    </article>
  );
}

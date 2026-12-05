import type { Metadata } from 'next';
import Link from 'next/link';
import { requireAdmin } from '@/lib/auth';
import { formatDate } from '@/lib/utils';
import StatusBadge from '@/components/StatusBadge';
import { moderateArticle, reviewEditProposal } from '@/app/actions';

export const metadata: Metadata = { title: 'Quản trị nội dung' };
type Props = { searchParams: Promise<{ updated?: string; proposalUpdated?: string; error?: string }> };

export default async function AdminPage({ searchParams }: Props) {
  const { supabase, profile } = await requireAdmin();
  const { updated, proposalUpdated, error } = await searchParams;
  const [{ data: pending }, { count: publishedCount }, { count: memberCount }, { data: proposals }] = await Promise.all([
    supabase.from('articles').select('id,slug,title,category,summary,author_id,created_at,status').eq('status', 'pending').order('created_at', { ascending: true }).limit(100),
    supabase.from('articles').select('*', { count: 'exact', head: true }).eq('status', 'published'),
    supabase.from('profiles').select('*', { count: 'exact', head: true }),
    supabase.from('article_edit_proposals').select('id,article_id,title,category,summary,body,proposed_by,created_at,base_updated_at').eq('status', 'pending').order('created_at', { ascending: true }).limit(100),
  ]);

  const authorIds = [...new Set([...(pending ?? []).map((item) => item.author_id), ...(proposals ?? []).map((item) => item.proposed_by)])];
  const { data: authors } = authorIds.length
    ? await supabase.from('profiles').select('id,display_name').in('id', authorIds)
    : { data: [] };
  const authorNames = new Map((authors ?? []).map((author) => [author.id, author.display_name]));

  const proposalArticleIds = [...new Set((proposals ?? []).map((item) => item.article_id))];
  const { data: proposalArticles } = proposalArticleIds.length
    ? await supabase.from('articles').select('id,slug,title,category,summary,body,updated_at').in('id', proposalArticleIds)
    : { data: [] };
  const currentArticles = new Map((proposalArticles ?? []).map((article) => [article.id, article]));

  return (
    <div className="page-wrap admin-wrap">
      <div className="page-intro"><div className="eyebrow">CONTROL ROOM</div><h1>Quản trị hệ thống</h1><p>Xin chào {profile?.display_name || 'quản trị viên'}. Kiểm soát nội dung trước khi xuất bản và áp dụng chỉnh sửa cộng đồng.</p></div>
      {updated && <div className="notice notice-success">Đã cập nhật trạng thái bài viết.</div>}
      {proposalUpdated && <div className="notice notice-success">Đã xử lý đề xuất chỉnh sửa.</div>}
      {error && <div className="notice notice-error">{error === 'stale-proposal' ? 'Bài gốc đã thay đổi sau khi đề xuất được gửi. Hãy yêu cầu người đóng góp cập nhật đề xuất.' : 'Không thể thực hiện thao tác. Kiểm tra quyền, MFA và trạng thái nội dung.'}</div>}
      <div className="stats-grid stats-grid-four">
        <div className="stat-card"><span>Bài viết chờ duyệt</span><strong>{pending?.length ?? 0}</strong></div>
        <div className="stat-card"><span>Đề xuất chỉnh sửa</span><strong>{proposals?.length ?? 0}</strong></div>
        <div className="stat-card"><span>Bài đã công khai</span><strong>{publishedCount ?? 0}</strong></div>
        <div className="stat-card"><span>Tài khoản thành viên</span><strong>{memberCount ?? 0}</strong></div>
      </div>

      <section className="admin-section"><div className="section-heading"><div><div className="eyebrow">NEW ARTICLE QUEUE</div><h2>Hàng đợi bài viết mới</h2></div><span className="count-chip">{pending?.length ?? 0} bài</span></div>
        {pending?.length ? <div className="moderation-list">{pending.map((article) => <article className="moderation-card" key={article.id}>
          <div className="moderation-top"><span className="category-pill">{article.category}</span><StatusBadge status={article.status} /><time>{formatDate(article.created_at)}</time></div>
          <h3>{article.title}</h3><p>{article.summary}</p><div className="moderation-author">Người gửi: {authorNames.get(article.author_id) || 'Thành viên'}</div>
          <div className="moderation-actions"><Link className="button button-secondary button-small" href={`/articles/${article.slug}`}>Xem nội dung</Link>
            <form action={moderateArticle} className="moderation-form"><input type="hidden" name="article_id" value={article.id} /><input type="hidden" name="status" value="published" /><button className="button button-primary button-small" type="submit">Duyệt và xuất bản</button></form>
            <form action={moderateArticle} className="moderation-form"><input type="hidden" name="article_id" value={article.id} /><input type="hidden" name="status" value="rejected" /><input name="moderation_note" aria-label="Ghi chú cho người viết" placeholder="Ghi chú yêu cầu chỉnh sửa" /><button className="button button-danger button-small" type="submit">Yêu cầu sửa</button></form>
          </div>
        </article>)}</div> : <div className="empty-state"><strong>Không có bài viết chờ duyệt.</strong><p>Khi thành viên gửi tài liệu mới, nội dung sẽ xuất hiện tại đây.</p></div>}
      </section>

      <section className="admin-section"><div className="section-heading"><div><div className="eyebrow">COMMUNITY EDITS</div><h2>Đề xuất sửa nội dung</h2></div><span className="count-chip">{proposals?.length ?? 0} đề xuất</span></div>
        {proposals?.length ? <div className="moderation-list">{proposals.map((proposal) => {
          const original = currentArticles.get(proposal.article_id);
          return <article className="moderation-card proposal-card" key={proposal.id}>
            <div className="moderation-top"><span className="category-pill">{proposal.category}</span><span className="status-badge status-pending">Chờ xem xét</span><time>{formatDate(proposal.created_at)}</time></div>
            <h3>{proposal.title}</h3><p>{proposal.summary}</p><div className="moderation-author">Đề xuất bởi: {authorNames.get(proposal.proposed_by) || 'Thành viên'}</div>
            <details className="proposal-diff"><summary>So sánh nội dung hiện tại và bản đề xuất</summary>
              <div className="proposal-columns"><div><strong>Bản đang công khai</strong><h4>{original?.title || 'Không tìm thấy bài gốc'}</h4><pre>{original?.body || ''}</pre></div><div><strong>Bản đề xuất</strong><h4>{proposal.title}</h4><pre>{proposal.body}</pre></div></div>
            </details>
            <div className="moderation-actions"><Link className="button button-secondary button-small" href={original ? `/articles/${original.slug}` : '/library'}>Mở bài gốc</Link>
              <form action={reviewEditProposal} className="moderation-form"><input type="hidden" name="proposal_id" value={proposal.id} /><input type="hidden" name="decision" value="approved" /><button className="button button-primary button-small" type="submit">Duyệt thay đổi</button></form>
              <form action={reviewEditProposal} className="moderation-form"><input type="hidden" name="proposal_id" value={proposal.id} /><input type="hidden" name="decision" value="rejected" /><input name="moderation_note" aria-label="Ghi chú từ chối đề xuất" placeholder="Ghi chú (không bắt buộc)" /><button className="button button-danger button-small" type="submit">Từ chối</button></form>
            </div>
          </article>;
        })}</div> : <div className="empty-state"><strong>Chưa có đề xuất chỉnh sửa.</strong><p>Thành viên đã đăng nhập có thể đề xuất cập nhật trên mỗi bài viết công khai.</p></div>}
      </section>

      <section className="admin-section"><div className="eyebrow">SECURITY CHECKLIST</div><h2>Kiểm tra vận hành</h2><div className="security-checks"><div><strong>RLS cơ sở dữ liệu</strong><span>Được cấu hình trong migration</span></div><div><strong>Kho tệp riêng tư</strong><span>Tải xuống qua liên kết ký có thời hạn</span></div><div><strong>MFA quản trị</strong><span>Bắt buộc AAL2 khi quản trị</span></div><div><strong>Chống bot / giới hạn tốc độ</strong><span>Cần bật Turnstile và cấu hình giới hạn ở lớp CDN trước khi mở công khai</span></div></div></section>
    </div>
  );
}

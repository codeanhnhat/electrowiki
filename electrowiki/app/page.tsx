import Link from 'next/link';
import ArticleCard from '@/components/ArticleCard';
import { createClient } from '@/lib/supabase/server';

const categories = [
  { title: 'Linh kiện điện tử', detail: 'Điện trở, tụ điện, diode, transistor, IC, cảm biến', icon: '01' },
  { title: 'Điện và điện công nghiệp', detail: 'Nguồn điện, động cơ, bảo vệ, thiết bị đóng cắt', icon: '02' },
  { title: 'Tự động hóa', detail: 'PLC, HMI, SCADA, biến tần, điều khiển quá trình', icon: '03' },
  { title: 'Vi điều khiển & IoT', detail: 'Arduino, ESP32, giao tiếp, mạng và hệ nhúng', icon: '04' },
  { title: 'Đo lường & kiểm thử', detail: 'Đồng hồ đo, oscilloscope, hiệu chuẩn, an toàn', icon: '05' },
  { title: 'Thiết kế & mô phỏng', detail: 'Mạch điện, PCB, CAD điện, mô phỏng 2D/3D', icon: '06' },
];

export default async function HomePage() {
  const supabase = await createClient();
  const { data: articles } = await supabase.from('articles')
    .select('slug,title,category,summary,created_at')
    .eq('status', 'published').order('published_at', { ascending: false }).limit(6);

  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow"><span className="eyebrow-dot" /> KHO TRI THỨC KỸ THUẬT CỘNG ĐỒNG</div>
          <h1>Mọi kiến thức về điện, <em>được kết nối.</em></h1>
          <p>Một thư viện mở về linh kiện điện tử, điện công nghiệp và tự động hóa. Tra cứu thông số, nguyên lý, ứng dụng và tài liệu kỹ thuật do cộng đồng xây dựng.</p>
          <div className="hero-actions"><Link className="button button-primary" href="/library">Khám phá thư viện <span>→</span></Link><Link className="button button-secondary" href="/write">Đóng góp kiến thức</Link></div>
          <div className="hero-note">Nội dung được quản lý và kiểm duyệt trước khi công khai.</div>
        </div>
        <div className="hero-visual" aria-hidden="true">
          <div className="circuit-orbit orbit-one" /><div className="circuit-orbit orbit-two" />
          <div className="circuit-core"><span>Ω</span><small>KNOWLEDGE<br />ENGINE</small></div>
          <span className="circuit-node node-a">DC</span><span className="circuit-node node-b">PLC</span><span className="circuit-node node-c">IoT</span>
          <div className="circuit-line line-a" /><div className="circuit-line line-b" /><div className="circuit-line line-c" />
          <span className="visual-caption">ELECTRONICS / AUTOMATION / SYSTEMS</span>
        </div>
      </section>

      <section className="section-block">
        <div className="section-heading"><div><div className="eyebrow">DANH MỤC TRI THỨC</div><h2>Khám phá theo lĩnh vực</h2></div><Link className="text-link" href="/library">Toàn bộ thư viện →</Link></div>
        <div className="category-grid">{categories.map((item) => <Link className="category-card" href={`/library?q=${encodeURIComponent(item.title)}`} key={item.icon}><span className="category-index">{item.icon}</span><div><h3>{item.title}</h3><p>{item.detail}</p></div><span className="category-arrow">↗</span></Link>)}</div>
      </section>

      <section className="section-block latest-block">
        <div className="section-heading"><div><div className="eyebrow">NỘI DUNG ĐÃ KIỂM DUYỆT</div><h2>Bài viết mới</h2></div><Link className="text-link" href="/library">Xem tất cả →</Link></div>
        {articles?.length ? <div className="article-grid">{articles.map((article) => <ArticleCard article={article} key={article.slug} />)}</div> : <div className="empty-state"><strong>Thư viện đang được khởi tạo.</strong><p>Các bài viết sẽ xuất hiện tại đây sau khi được quản trị viên duyệt.</p><Link className="text-link" href="/write">Gửi bài viết đầu tiên →</Link></div>}
      </section>

      <section className="contribute-banner"><div><div className="eyebrow">CÙNG XÂY DỰNG KHO TRI THỨC</div><h2>Kiến thức kỹ thuật có giá trị khi được chia sẻ.</h2><p>Đăng bài hướng dẫn, phân tích linh kiện, sơ đồ mạch, mô hình CAD hoặc datasheet có nguồn rõ ràng.</p></div><Link className="button button-light" href="/write">Bắt đầu đóng góp <span>→</span></Link></section>
    </>
  );
}

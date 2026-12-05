import Link from 'next/link';
import { siteConfig } from '@/lib/config';

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div><strong>{siteConfig.shortName}</strong><p>Tri thức kỹ thuật được xây dựng, kiểm chứng và lưu trữ bởi cộng đồng.</p></div>
        <div className="footer-links">
          <Link href="/library">Thư viện</Link>
          <Link href="/write">Quy định đóng góp</Link>
          {siteConfig.features.supportCenter && <Link href="/support">Hỗ trợ</Link>}
          {siteConfig.features.partnerLinks && <Link href="/partners">Đối tác</Link>}
          {siteConfig.features.marketing && <Link href="/advertise">Tiếp thị</Link>}
        </div>
        <small>© {new Date().getFullYear()} {siteConfig.name}. Nội dung do cộng đồng đóng góp.</small>
      </div>
    </footer>
  );
}

import { siteConfig } from '@/lib/config';
export default function PartnersPage() {
  if (!siteConfig.features.partnerLinks) return <div className="page-wrap"><div className="page-intro"><div className="eyebrow">COMING LATER</div><h1>Đối tác kỹ thuật</h1><p>Khu vực liên kết đối tác đang khóa. Bật <code>partnerLinks</code> trong <code>lib/config.ts</code> sau khi thêm nội dung và kiểm tra đường dẫn.</p></div></div>;
  return <div className="page-wrap"><h1>Đối tác kỹ thuật</h1><p>Danh sách đối tác đang được cấu hình.</p></div>;
}

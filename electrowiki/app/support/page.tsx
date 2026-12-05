import { siteConfig } from '@/lib/config';
export default function SupportPage() {
  if (!siteConfig.features.supportCenter) return <div className="page-wrap"><div className="page-intro"><div className="eyebrow">COMING LATER</div><h1>Trung tâm hỗ trợ</h1><p>Tính năng đang được khóa trong cấu hình. Bật <code>supportCenter</code> trong <code>lib/config.ts</code> sau khi bổ sung nội dung và kênh hỗ trợ.</p></div></div>;
  return <div className="page-wrap"><h1>Trung tâm hỗ trợ</h1><p>Hệ thống hỗ trợ đang được cấu hình.</p></div>;
}

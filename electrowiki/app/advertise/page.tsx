import { siteConfig } from '@/lib/config';
export default function AdvertisePage() {
  if (!siteConfig.features.marketing) return <div className="page-wrap"><div className="page-intro"><div className="eyebrow">COMING LATER</div><h1>Hợp tác và tiếp thị</h1><p>Khu vực tiếp thị đang khóa. Bật <code>marketing</code> trong <code>lib/config.ts</code> sau khi hoàn thiện gói quảng bá, điều khoản và cơ chế quản lý chiến dịch.</p></div></div>;
  return <div className="page-wrap"><h1>Hợp tác và tiếp thị</h1><p>Thông tin hợp tác đang được cấu hình.</p></div>;
}

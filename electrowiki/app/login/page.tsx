import type { Metadata } from 'next';
import Link from 'next/link';
import { signIn } from '@/app/actions';

export const metadata: Metadata = { title: 'Đăng nhập' };
type Props = { searchParams: Promise<{ error?: string; check?: string }> };

export default async function LoginPage({ searchParams }: Props) {
  const { error, check } = await searchParams;
  return (
    <div className="auth-wrap"><div className="auth-card"><div className="eyebrow">MEMBER ACCESS</div><h1>Đăng nhập</h1><p>Đăng nhập để đóng góp và quản lý tài liệu kỹ thuật.</p>
      {check === 'email' && <div className="notice notice-success">Tài khoản đã được tạo. Kiểm tra email để xác nhận trước khi đăng nhập (nếu xác nhận email đang bật).</div>}
      {error && <div className="notice notice-error">Thông tin đăng nhập không hợp lệ hoặc tài khoản chưa được xác nhận.</div>}
      <form action={signIn} className="editor-form"><label>Email<input name="email" type="email" autoComplete="email" required /></label><label>Mật khẩu<input name="password" type="password" autoComplete="current-password" required /></label><button className="button button-primary button-wide" type="submit">Đăng nhập</button></form>
      <div className="auth-bottom">Chưa có tài khoản? <Link href="/signup">Đăng ký</Link></div>
    </div></div>
  );
}

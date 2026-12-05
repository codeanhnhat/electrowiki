import type { Metadata } from 'next';
import Link from 'next/link';
import { signUp } from '@/app/actions';

export const metadata: Metadata = { title: 'Tạo tài khoản' };
type Props = { searchParams: Promise<{ error?: string }> };

export default async function SignupPage({ searchParams }: Props) {
  const { error } = await searchParams;
  return (
    <div className="auth-wrap"><div className="auth-card"><div className="eyebrow">JOIN THE KNOWLEDGE BASE</div><h1>Tạo tài khoản</h1><p>Tài khoản cho phép gửi bài viết và theo dõi đóng góp của bạn.</p>
      {error && <div className="notice notice-error">Tên hiển thị phải có ít nhất 2 ký tự, mật khẩu tối thiểu 10 ký tự và email phải hợp lệ.</div>}
      <form action={signUp} className="editor-form"><label>Tên hiển thị<input name="display_name" minLength={2} maxLength={60} autoComplete="nickname" required /></label><label>Email<input name="email" type="email" autoComplete="email" required /></label><label>Mật khẩu<input name="password" type="password" minLength={10} autoComplete="new-password" required /><small>Tối thiểu 10 ký tự.</small></label><button className="button button-primary button-wide" type="submit">Tạo tài khoản</button></form>
      <div className="auth-bottom">Đã có tài khoản? <Link href="/login">Đăng nhập</Link></div>
    </div></div>
  );
}

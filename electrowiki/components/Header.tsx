import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { siteConfig } from '@/lib/config';
import { signOut } from '@/app/actions';

export default async function Header() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: profile } = user
    ? await supabase.from('profiles').select('display_name, role').eq('id', user.id).maybeSingle()
    : { data: null };

  return (
    <header className="site-header">
      <div className="header-inner">
        <Link className="brand" href="/">
          <span className="brand-mark">E</span>
          <span><strong>{siteConfig.name}</strong><small>THƯ VIỆN KỸ THUẬT MỞ</small></span>
        </Link>
        <nav className="main-nav" aria-label="Điều hướng chính">
          <Link href="/library">Thư viện</Link>
          <Link href="/write">Đóng góp</Link>
          {user && <Link href="/my-articles">Bài của tôi</Link>}
          {profile?.role === 'admin' && <Link href="/admin">Quản trị</Link>}
        </nav>
        <div className="header-account">
          {user ? (
            <>
              <span className="account-name">{profile?.display_name || user.email}</span>
              <form action={signOut}><button className="button button-quiet button-small" type="submit">Đăng xuất</button></form>
            </>
          ) : (
            <><Link className="login-link" href="/login">Đăng nhập</Link><Link className="button button-primary button-small" href="/signup">Tạo tài khoản</Link></>
          )}
        </div>
      </div>
    </header>
  );
}

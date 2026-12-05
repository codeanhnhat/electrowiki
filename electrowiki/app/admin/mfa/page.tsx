import { redirect } from 'next/navigation';
import { requireUser } from '@/lib/auth';
import MfaSetup from '@/components/MfaSetup';

export default async function AdminMfaPage() {
  const { supabase, user } = await requireUser();
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle();
  if (profile?.role !== 'admin') redirect('/');
  const { data: assurance } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (assurance?.currentLevel === 'aal2') redirect('/admin');
  return <div className="auth-wrap"><div className="auth-card"><div className="eyebrow">ADMIN SECURITY / AAL2</div><h1>Bảo vệ tài khoản quản trị</h1><p>Đây là bước bắt buộc trước khi duyệt bài hoặc thay đổi trạng thái nội dung.</p><MfaSetup /></div></div>;
}

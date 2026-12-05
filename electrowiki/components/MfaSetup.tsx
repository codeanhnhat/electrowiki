'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

type EnrollData = {
  id: string;
  totp?: { qr_code?: string; secret?: string; uri?: string };
};

export default function MfaSetup() {
  const router = useRouter();
  const [factor, setFactor] = useState<EnrollData | null>(null);
  const [existingFactorId, setExistingFactorId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function loadFactors() {
      const supabase = createClient();
      const { data, error: listError } = await supabase.auth.mfa.listFactors();
      if (!active) return;
      if (listError) {
        setError('Không thể kiểm tra thiết bị xác thực. Hãy tải lại trang.');
      } else {
        const verified = data?.totp?.find((item) => item.status === 'verified');
        if (verified) setExistingFactorId(verified.id);
      }
      setLoading(false);
    }
    void loadFactors();
    return () => { active = false; };
  }, []);

  async function enroll() {
    setBusy(true); setError('');
    const supabase = createClient();
    const { data: factors } = await supabase.auth.mfa.listFactors();
    const unverified = factors?.all?.filter(
  (item) =>
    item.factor_type === 'totp' &&
    item.status === 'unverified'
) ?? [];
    for (const pending of unverified) {
      await supabase.auth.mfa.unenroll({ factorId: pending.id });
    }
    const { data, error: enrollError } = await supabase.auth.mfa.enroll({
      factorType: 'totp',
      friendlyName: 'ElectroWiki Admin',
    });
    setBusy(false);
    if (enrollError || !data) {
      setError(enrollError?.message || 'Không tạo được yếu tố MFA.');
      return;
    }
    setFactor(data as EnrollData);
  }

  async function verify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const factorId = factor?.id ?? existingFactorId;
    if (!factorId || code.trim().length < 6) return;
    setBusy(true); setError('');
    const supabase = createClient();
    const { data: challenge, error: challengeError } = await supabase.auth.mfa.challenge({ factorId });
    if (challengeError || !challenge) {
      setBusy(false); setError(challengeError?.message || 'Không tạo được thử thách xác thực.');
      return;
    }
    const { error: verifyError } = await supabase.auth.mfa.verify({
      factorId,
      challengeId: challenge.id,
      code: code.trim(),
    });
    setBusy(false);
    if (verifyError) {
      setError('Mã xác thực không đúng hoặc đã hết hạn.');
      return;
    }
    router.refresh();
    router.push('/admin');
  }

  if (loading) return <div className="notice">Đang kiểm tra yếu tố xác thực...</div>;

  return (
    <div className="mfa-setup">
      {existingFactorId && !factor && <>
        <p>Tài khoản đã có ứng dụng TOTP. Nhập mã mới nhất từ ứng dụng để xác thực phiên quản trị.</p>
        <form onSubmit={verify} className="editor-form">
          <label>Mã xác thực<input inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6,8}" minLength={6} maxLength={8} value={code} onChange={(event) => setCode(event.target.value)} required /></label>
          <button className="button button-primary button-wide" type="submit" disabled={busy}>{busy ? 'Đang xác thực...' : 'Xác thực và mở quản trị'}</button>
        </form>
      </>}
      {!existingFactorId && !factor && <>
        <p>Đăng ký một ứng dụng xác thực TOTP như Google Authenticator, Microsoft Authenticator hoặc Aegis. Yếu tố thứ hai sẽ bảo vệ thao tác quản trị.</p>
        <button className="button button-primary button-wide" onClick={enroll} disabled={busy}>{busy ? 'Đang tạo...' : 'Tạo mã xác thực'}</button>
      </>}
      {factor && <>
        <p>Quét QR bằng ứng dụng TOTP. Nếu không quét được, nhập khóa bí mật thủ công.</p>
        {factor.totp?.qr_code && <div className="mfa-qr"><img src={factor.totp.qr_code} alt="Mã QR đăng ký xác thực đa yếu tố" /></div>}
        {factor.totp?.secret && <div className="mfa-secret"><small>KHÓA THIẾT LẬP THỦ CÔNG</small><code>{factor.totp.secret}</code></div>}
        <form onSubmit={verify} className="editor-form">
          <label>Mã xác thực<input inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6,8}" minLength={6} maxLength={8} value={code} onChange={(event) => setCode(event.target.value)} required /></label>
          <button className="button button-primary button-wide" type="submit" disabled={busy}>{busy ? 'Đang xác thực...' : 'Xác nhận và mở quản trị'}</button>
        </form>
      </>}
      {error && <div className="notice notice-error">{error}</div>}
    </div>
  );
}

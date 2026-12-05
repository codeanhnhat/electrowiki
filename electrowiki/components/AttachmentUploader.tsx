'use client';

import { useRef, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { registerAttachment } from '@/app/actions';
import { allowedAttachmentExtensions, maxAttachmentBytes } from '@/lib/config';

function cleanName(name: string) {
  return name.normalize('NFKC').replace(/[^\p{L}\p{N}._-]+/gu, '-').slice(-120) || 'tai-lieu';
}

export default function AttachmentUploader({ articleId, userId }: { articleId: string; userId: string }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [failed, setFailed] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const file = inputRef.current?.files?.[0];
    if (!file) { setFailed(true); setMessage('Chọn một tệp trước khi tải lên.'); return; }
    const originalName = cleanName(file.name);
    const extension = originalName.split('.').pop()?.toLowerCase() ?? '';
    if (!allowedAttachmentExtensions.has(extension) || file.size < 1 || file.size > maxAttachmentBytes) {
      setFailed(true); setMessage('Định dạng không được hỗ trợ hoặc tệp vượt quá 20 MB.'); return;
    }

    setBusy(true); setFailed(false); setMessage('Đang tải tệp lên kho riêng tư...');
    const storagePath = `${userId}/${articleId}/${crypto.randomUUID()}-${originalName}`;
    const supabase = createClient();
    const { error: uploadError } = await supabase.storage.from('article-files').upload(storagePath, file, {
      contentType: file.type || 'application/octet-stream',
      upsert: false,
    });

    if (uploadError) {
      setBusy(false); setFailed(true); setMessage('Không tải được tệp. Kiểm tra kết nối, định dạng và giới hạn Storage.'); return;
    }

    const result = await registerAttachment({
      articleId,
      storagePath,
      originalName,
      sizeBytes: file.size,
      mimeType: file.type || 'application/octet-stream',
    });

    if (!result.ok) {
      await supabase.storage.from('article-files').remove([storagePath]);
      setBusy(false); setFailed(true); setMessage(result.error || 'Không lưu được thông tin tệp.'); return;
    }

    if (inputRef.current) inputRef.current.value = '';
    setBusy(false); setFailed(false); setMessage('Đã đính kèm tệp.');
    router.refresh();
  }

  return (
    <form className="attachment-upload" onSubmit={submit}>
      <div><strong>Thêm datasheet hoặc mô hình</strong><p>PDF, ZIP, STL, OBJ, STEP, GLB/GLTF, SVG, ảnh và tệp kỹ thuật khác · tối đa 20 MB/tệp</p></div>
      <input ref={inputRef} type="file" aria-label="Chọn tệp đính kèm" accept=".pdf,.zip,.7z,.stl,.obj,.mtl,.step,.stp,.iges,.igs,.glb,.gltf,.svg,.png,.jpg,.jpeg,.webp,.dxf,.dwg,.ino,.sch,.brd,.kicad_sch,.kicad_pcb,.txt,.csv,.json" disabled={busy} />
      <button className="button button-secondary button-small" type="submit" disabled={busy}>{busy ? 'Đang tải...' : 'Tải tệp lên'}</button>
      {message && <span className={failed ? 'upload-message upload-error' : 'upload-message'}>{message}</span>}
    </form>
  );
}

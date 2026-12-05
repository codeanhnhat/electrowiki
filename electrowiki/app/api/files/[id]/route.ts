import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const { supabase, user } = await getCurrentUser();
  const { data: attachment } = await supabase.from('article_attachments')
    .select('id,article_id,storage_path,original_name').eq('id', id).maybeSingle();
  if (!attachment) return new NextResponse('Not found', { status: 404 });

  const { data: article } = await supabase.from('articles')
    .select('status,author_id').eq('id', attachment.article_id).maybeSingle();
  if (!article) return new NextResponse('Not found', { status: 404 });

  let isAdmin = false;
  if (user) {
    const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).maybeSingle();
    isAdmin = profile?.role === 'admin';
  }
  if (article.status !== 'published' && article.author_id !== user?.id && !isAdmin) {
    return new NextResponse('Forbidden', { status: 403 });
  }

  const { data: signed, error } = await supabase.storage.from('article-files')
    .createSignedUrl(attachment.storage_path, 60, { download: attachment.original_name });
  if (error || !signed?.signedUrl) return new NextResponse('File unavailable', { status: 404 });
  const response = NextResponse.redirect(signed.signedUrl, { status: 302 });
  response.headers.set('Cache-Control', 'private, no-store, max-age=0');
  return response;
}

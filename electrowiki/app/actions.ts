'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { requireAdmin, requireUser } from '@/lib/auth';
import { allowedAttachmentExtensions, maxAttachmentBytes } from '@/lib/config';
import { safeFileName, slugify } from '@/lib/utils';

function textValue(formData: FormData, key: string, max = 5000) {
  const value = formData.get(key);
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

export async function signIn(formData: FormData) {
  const supabase = await createClient();
  const email = textValue(formData, 'email', 254).toLowerCase();
  const password = textValue(formData, 'password', 200);
  if (!email || !password) redirect('/login?error=missing');

  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) redirect('/login?error=credentials');
  redirect('/');
}

export async function signUp(formData: FormData) {
  const supabase = await createClient();
  const displayName = textValue(formData, 'display_name', 60);
  const email = textValue(formData, 'email', 254).toLowerCase();
  const password = textValue(formData, 'password', 200);
  if (displayName.length < 2 || !email || password.length < 10) redirect('/signup?error=invalid');

  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { display_name: displayName } },
  });
  if (error) redirect('/signup?error=signup');
  redirect('/login?check=email');
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect('/');
}

export async function createArticle(formData: FormData) {
  const { supabase, user } = await requireUser();
  const title = textValue(formData, 'title', 160);
  const category = textValue(formData, 'category', 80);
  const summary = textValue(formData, 'summary', 500);
  const body = textValue(formData, 'body', 60000);

  if (title.length < 8 || category.length < 2 || summary.length < 20 || body.length < 80) {
    redirect('/write?error=validation');
  }

  const slug = `${slugify(title)}-${crypto.randomUUID().slice(0, 8)}`;
  const { data: article, error } = await supabase.from('articles')
    .insert({ title, slug, category, summary, body, author_id: user.id, status: 'pending' })
    .select('id, slug')
    .single();
  if (error || !article) redirect('/write?error=save');

  revalidatePath('/library');
  revalidatePath('/admin');
  redirect(`/articles/${article.slug}?submitted=1`);
}

export async function registerAttachment(input: {
  articleId: string;
  storagePath: string;
  originalName: string;
  sizeBytes: number;
  mimeType: string;
}) {
  const { supabase, user } = await requireUser();
  const articleId = String(input.articleId || '').slice(0, 80);
  const originalName = safeFileName(String(input.originalName || ''));
  const extension = originalName.split('.').pop()?.toLowerCase() ?? '';
  const storagePath = String(input.storagePath || '').slice(0, 500);
  const sizeBytes = Number(input.sizeBytes);
  const mimeType = String(input.mimeType || 'application/octet-stream').slice(0, 120);

  if (!articleId || !allowedAttachmentExtensions.has(extension) || !Number.isFinite(sizeBytes)
    || sizeBytes < 1 || sizeBytes > maxAttachmentBytes
    || !storagePath.startsWith(`${user.id}/${articleId}/`)) {
    return { ok: false, error: 'Tệp hoặc thông tin tệp không hợp lệ.' };
  }

  const { data: article } = await supabase.from('articles')
    .select('id,slug,author_id,status').eq('id', articleId).maybeSingle();
  if (!article || article.author_id !== user.id || article.status === 'published') {
    return { ok: false, error: 'Bạn không có quyền đính kèm tệp vào bài viết này.' };
  }
  const { count } = await supabase.from('article_attachments')
    .select('id', { count: 'exact', head: true }).eq('article_id', articleId);
  if ((count ?? 0) >= 10) return { ok: false, error: 'Mỗi bài viết được đính kèm tối đa 10 tệp.' };

  const { error } = await supabase.from('article_attachments').insert({
    article_id: articleId,
    uploaded_by: user.id,
    original_name: originalName,
    storage_path: storagePath,
    size_bytes: sizeBytes,
    mime_type: mimeType,
    file_kind: extension === 'pdf' ? 'datasheet' : 'model_or_resource',
  });
  if (error) return { ok: false, error: 'Không lưu được thông tin tệp đính kèm.' };

  revalidatePath(`/articles/${article.slug}`);
  revalidatePath('/my-articles');
  return { ok: true };
}

export async function updateArticle(formData: FormData) {
  const { supabase, user } = await requireUser();
  const articleId = textValue(formData, 'article_id', 80);
  const title = textValue(formData, 'title', 160);
  const category = textValue(formData, 'category', 80);
  const summary = textValue(formData, 'summary', 500);
  const body = textValue(formData, 'body', 60000);

  if (!articleId || title.length < 8 || category.length < 2 || summary.length < 20 || body.length < 80) {
    redirect('/my-articles?error=validation');
  }

  const { data: existing } = await supabase.from('articles')
    .select('id,slug,author_id,status').eq('id', articleId).maybeSingle();
  if (!existing || existing.author_id !== user.id || !['draft', 'rejected'].includes(existing.status)) {
    redirect('/my-articles?error=forbidden');
  }

  const { error } = await supabase.from('articles').update({
    title, category, summary, body, status: 'pending',
  }).eq('id', articleId);
  if (error) redirect(`/write/${articleId}?error=save`);

  revalidatePath('/library');
  revalidatePath('/admin');
  revalidatePath('/my-articles');
  redirect(`/articles/${existing.slug}?resubmitted=1`);
}

export async function moderateArticle(formData: FormData) {
  const { supabase } = await requireAdmin();
  const articleId = textValue(formData, 'article_id', 80);
  const status = textValue(formData, 'status', 20);
  const moderationNote = textValue(formData, 'moderation_note', 1000);
  if (!articleId || !['published', 'rejected', 'draft'].includes(status)) redirect('/admin?error=invalid');

  const { error } = await supabase.rpc('moderate_article', {
    p_article_id: articleId,
    p_status: status,
    p_note: moderationNote || null,
  });
  if (error) redirect('/admin?error=moderation');

  revalidatePath('/');
  revalidatePath('/library');
  revalidatePath('/admin');
  redirect('/admin?updated=1');
}


export async function createEditProposal(formData: FormData) {
  const { supabase, user } = await requireUser();
  const slug = textValue(formData, 'slug', 220);
  const title = textValue(formData, 'title', 160);
  const category = textValue(formData, 'category', 80);
  const summary = textValue(formData, 'summary', 500);
  const body = textValue(formData, 'body', 60000);

  if (!slug || title.length < 8 || category.length < 2 || summary.length < 20 || body.length < 80) {
    redirect(`/propose/${encodeURIComponent(slug)}?error=validation`);
  }

  const { data: article } = await supabase.from('articles')
    .select('id,slug,updated_at,status').eq('slug', slug).maybeSingle();
  if (!article || article.status !== 'published') redirect('/library');

  const { error } = await supabase.from('article_edit_proposals').insert({
    article_id: article.id,
    proposed_by: user.id,
    title,
    category,
    summary,
    body,
    base_updated_at: article.updated_at,
    status: 'pending',
  });
  if (error) redirect(`/propose/${encodeURIComponent(slug)}?error=save`);

  revalidatePath('/admin');
  redirect(`/articles/${article.slug}?proposal=sent`);
}

export async function reviewEditProposal(formData: FormData) {
  const { supabase } = await requireAdmin();
  const proposalId = textValue(formData, 'proposal_id', 80);
  const decision = textValue(formData, 'decision', 20);
  const note = textValue(formData, 'moderation_note', 1000);
  if (!proposalId || !['approved', 'rejected'].includes(decision)) redirect('/admin?error=invalid');

  const { data: proposal } = await supabase.from('article_edit_proposals')
    .select('article_id').eq('id', proposalId).maybeSingle();
  if (!proposal) redirect('/admin?error=proposal');
  const { data: article } = await supabase.from('articles')
    .select('slug').eq('id', proposal.article_id).maybeSingle();

  const { error } = await supabase.rpc('review_article_proposal', {
    p_proposal_id: proposalId,
    p_decision: decision,
    p_note: note || null,
  });
  if (error) {
    const isStale = error.message.toLowerCase().includes('outdated');
    redirect(`/admin?error=${isStale ? 'stale-proposal' : 'proposal'}`);
  }

  revalidatePath('/');
  revalidatePath('/library');
  revalidatePath('/admin');
  if (article?.slug) revalidatePath(`/articles/${article.slug}`);
  redirect('/admin?proposalUpdated=1');
}

// Role changes are deliberately not exposed in the first release.
// Bootstrap or change administrator/editor roles manually in the Supabase SQL Editor.

import React, { useCallback, useEffect, useState } from 'react';
import {
  ShieldAlert,
  CheckCircle2,
  XCircle,
  Trash2,
  Eye,
  AlertTriangle,
  Sparkles,
  Filter,
  Check,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { SocialPost } from '../../types';
import { api } from '../../lib/api';
import { Avatar } from '../common/Avatar';

type Content = { text?: string; imageUrl?: string; authorName?: string; sentiment?: string } | null;
type Case = { id: string; targetType: 'post' | 'comment'; targetId: string; reason: string; status: 'pending' | 'reviewed' | 'removed'; createdAt: string; reporterName: string; content: Content };
type NegativeComment = { id: string; postId: string; text: string; sentiment: string; authorName: string; createdAt: string };

export const ContentModerationView: React.FC = () => {
  const { socialPosts, deleteSocialPost, showConfirmDialog, showToast, reportContent, refreshData } = useApp();

  const [statusFilter, setStatusFilter] = useState<'All' | 'approved' | 'flagged'>('All');
  const [queue, setQueue] = useState<{ flagged: Case[]; negativeComments: NegativeComment[] }>({ flagged: [], negativeComments: [] });

  const load = useCallback(() => {
    api<{ flagged: Case[]; negativeComments: NegativeComment[] }>('/api/admin/moderation/queue').then(setQueue).catch((error: Error) => showToast(error.message, 'error'));
  }, [showToast]);
  useEffect(() => { load(); }, [load, socialPosts.length]);

  const openCases = (type: 'post' | 'comment', id: string) => queue.flagged.filter((c) => c.status === 'pending' && c.targetType === type && c.targetId === id);
  const statusOf = (postId: string): 'approved' | 'flagged' => (openCases('post', postId).length ? 'flagged' : 'approved');

  const decide = async (id: string, action: 'approve' | 'remove') => {
    try {
      await api(`/api/admin/moderation/${id}`, { method: 'PATCH', body: JSON.stringify({ action }) });
      showToast(action === 'approve' ? 'Report dismissed. The content stays.' : 'Content removed.', 'success');
      load();
      if (action === 'remove') void refreshData();
    } catch (error) { showToast((error as Error).message, 'error'); }
  };

  const handleApprove = async (postId: string) => {
    const cases = openCases('post', postId);
    if (!cases.length) return showToast('This post has no open reports.', 'info');
    for (const c of cases) await api(`/api/admin/moderation/${c.id}`, { method: 'PATCH', body: JSON.stringify({ action: 'approve' }) }).catch(() => undefined);
    showToast('Post approved for the public community feed', 'success');
    load();
  };

  const handleFlag = async (postId: string) => {
    if (await reportContent('post', postId, 'Flagged by an administrator for policy review')) load();
  };

  const removeNegative = (comment: NegativeComment) => {
    showConfirmDialog({
      title: 'Remove Comment',
      message: `Remove the comment by "${comment.authorName}"?`,
      confirmText: 'Remove Comment',
      isDestructive: true,
      onConfirm: () => {
        api(`/api/posts/${comment.postId}/comments/${comment.id}`, { method: 'DELETE' }).then(() => { showToast('Comment removed', 'info'); load(); void refreshData(); }).catch((error: Error) => showToast(error.message, 'error'));
      },
    });
  };

  const handleDeletePostPrompt = (post: SocialPost) => {
    showConfirmDialog({
      title: 'Remove Community Post',
      message: `Are you sure you want to permanently delete post by "${post.authorName}"?`,
      confirmText: 'Delete Post',
      isDestructive: true,
      onConfirm: () => {
        deleteSocialPost(post.id);
        window.setTimeout(load, 500);
      },
    });
  };

  const filteredPosts = (socialPosts || []).filter((post) => {
    if (!post) return false;
    const currentStatus = statusOf(post.id);
    if (statusFilter === 'All') return true;
    return currentStatus === statusFilter;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-bold text-stone-900 font-serif">
              Community Content Moderation
            </h2>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-stone-900 text-white">
              Admin Compliance
            </span>
          </div>
          <p className="text-xs text-stone-600 mt-0.5">
            Review user-submitted outfit photos, descriptions, and community interactions.
          </p>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1.5">
          {(['All', 'approved', 'flagged'] as const).map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium capitalize transition-colors cursor-pointer ${
                statusFilter === st
                  ? 'bg-stone-900 text-white'
                  : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Moderation Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {(filteredPosts || []).map((post) => {
          const currentStatus = statusOf(post.id);
          const postCases = openCases('post', post.id);
          const authorName = post.authorName || post.userName || 'Community Stylist';
          const authorAvatar =
            post.authorAvatar ||
            post.userAvatar ||
            'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80';
          const caption = post.caption || post.description || post.outfitTitle || '';
          const comments = post.comments || [];
          const likesCount = post.likesCount ?? post.likes ?? 0;

          return (
            <div
              key={post.id}
              className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden flex flex-col justify-between"
            >
              <div>
                {/* Author row */}
                <div className="p-4 flex items-center justify-between border-b border-stone-100">
                  <div className="flex items-center gap-2.5">
                    <Avatar src={post.authorAvatar || post.userAvatar} name={authorName} className="w-7 h-7 rounded-full" />
                    <div>
                      <div className="font-semibold text-xs text-stone-900">
                        {authorName}
                      </div>
                      <div className="text-[10px] text-stone-400">
                        {post.createdAt}
                      </div>
                    </div>
                  </div>

                  <span
                    className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider ${
                      currentStatus === 'approved'
                        ? 'bg-emerald-100 text-emerald-800'
                        : currentStatus === 'flagged'
                        ? 'bg-rose-100 text-rose-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {currentStatus}
                  </span>
                </div>

                {/* Outfit image */}
                <div className="aspect-[4/3] bg-stone-100 relative">
                  <img
                    src={post.imageUrl}
                    alt={caption}
                    className="w-full h-full object-cover"
                  />
                </div>

                {/* Caption & Comments info */}
                <div className="p-4 space-y-2 text-xs">
                  <p className="text-stone-800 line-clamp-2">
                    {caption}
                  </p>
                  {postCases.map((c) => (
                    <p key={c.id} className="text-[11px] text-rose-700 bg-rose-50 border border-rose-100 rounded-lg px-2 py-1.5">Reported by {c.reporterName}: {c.reason}</p>
                  ))}

                  <div className="flex items-center justify-between text-[11px] text-stone-600 pt-1">
                    <span>{likesCount} community likes</span>
                    <span>{(comments || []).length} comments</span>
                  </div>
                </div>
              </div>

              {/* Admin Actions Bar */}
              <div className="p-4 bg-stone-50 border-t border-stone-100 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    id={`approve-post-btn-${post.id}`}
                    onClick={() => handleApprove(post.id)}
                    className="px-2.5 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                    title="Approve post"
                  >
                    <Check className="w-3 h-3" />
                    <span>Approve</span>
                  </button>

                  <button
                    id={`flag-post-btn-${post.id}`}
                    onClick={() => handleFlag(post.id)}
                    className="px-2.5 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                    title="Flag post"
                  >
                    <AlertTriangle className="w-3 h-3" />
                    <span>Flag</span>
                  </button>
                </div>

                <button
                  id={`delete-moderated-post-${post.id}`}
                  onClick={() => handleDeletePostPrompt(post)}
                  className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-100 transition-colors cursor-pointer"
                  title="Delete post"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Reported comments and comments the sentiment analysis marked negative */}
      <div id="moderation-comments" className="space-y-3">
        <div>
          <h3 className="text-lg font-bold text-stone-900 font-serif">Reported and Negative Comments</h3>
          <p className="text-xs text-stone-600">Sentiment labels come from a basic word-based analysis of each comment and are only a guide.</p>
        </div>
        {queue.flagged.filter((c) => c.targetType === 'comment' && c.status === 'pending').length === 0 && queue.negativeComments.length === 0 && (
          <div className="bg-white border border-stone-200 rounded-2xl p-6 text-center text-xs text-stone-600">No reported or negative comments right now.</div>
        )}
        {queue.flagged.filter((c) => c.targetType === 'comment' && c.status === 'pending').map((c) => (
          <div key={c.id} className="bg-white border border-stone-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="space-y-1">
              <div><b>{c.content?.authorName || 'Unknown'}:</b> {c.content?.text || '(already removed)'} {c.content?.sentiment && <span className={`ml-2 px-1.5 py-0.5 rounded-md text-[10px] font-bold uppercase ${c.content.sentiment === 'negative' ? 'bg-rose-100 text-rose-800' : c.content.sentiment === 'positive' ? 'bg-emerald-100 text-emerald-800' : 'bg-stone-100 text-stone-700'}`}>{c.content.sentiment}</span>}</div>
              <div className="text-[11px] text-rose-700">Reported by {c.reporterName}: {c.reason}</div>
            </div>
            <div className="flex gap-1.5">
              <button id={`dismiss-case-${c.id}`} onClick={() => decide(c.id, 'approve')} className="px-2.5 py-1.5 bg-emerald-700 text-white rounded-lg text-[11px] font-semibold">Dismiss</button>
              <button id={`remove-case-${c.id}`} onClick={() => decide(c.id, 'remove')} className="px-2.5 py-1.5 bg-rose-700 text-white rounded-lg text-[11px] font-semibold">Remove</button>
            </div>
          </div>
        ))}
        {queue.negativeComments.map((c) => (
          <div key={c.id} className="bg-white border border-stone-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div><b>{c.authorName}:</b> {c.text} <span className="ml-2 px-1.5 py-0.5 rounded-md text-[10px] font-bold uppercase bg-rose-100 text-rose-800">negative</span></div>
            <button id={`remove-negative-${c.id}`} onClick={() => removeNegative(c)} className="px-2.5 py-1.5 bg-rose-700 text-white rounded-lg text-[11px] font-semibold self-start sm:self-auto">Remove</button>
          </div>
        ))}
      </div>
    </div>
  );
};

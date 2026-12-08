import React, { useRef, useState } from 'react';
import { Heart, MessageCircle, Share2, Send, Plus, UserPlus, UserCheck, Image as ImageIcon, X, Flag, Flame, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { uploadImage } from '../../lib/api';
import { TimeAgo } from '../../lib/timeAgo';
import { Avatar } from '../common/Avatar';

type FeedTab = 'feed' | 'trending' | 'liked' | 'following' | 'shared';
const REPORT_REASONS = ['Inappropriate or offensive', 'Spam or advertising', 'Harassment or hate', 'Fake or misleading', 'Other'];

export const SocialFeedView: React.FC = () => {
  const { socialPosts, likePost, addComment, addSocialPost, currentUser, showToast, toggleFollowUser, reportContent, deleteSocialPost, removeSocialComment } = useApp();
  const [report, setReport] = useState<{ type: 'post' | 'comment'; id: string } | null>(null);
  const [reportReason, setReportReason] = useState(REPORT_REASONS[0]);
  const [reportNote, setReportNote] = useState('');
  const [tab, setTab] = useState<FeedTab>('feed');
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [newCaption, setNewCaption] = useState('');
  const [newImage, setNewImage] = useState('');
  const [newTags, setNewTags] = useState('CapsuleWardrobe, SustainableStyle');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const score = (post: (typeof socialPosts)[number]) => (post.likesCount ?? post.likes ?? 0) + 2 * (post.comments || []).length;
  const posts = (tab === 'trending' ? [...socialPosts].filter((post) => score(post) > 0).sort((a, b) => score(b) - score(a)).slice(0, 10) : socialPosts).filter((post) => {
    if (tab === 'liked') return post.likedByMe ?? post.isLiked;
    if (tab === 'following') return post.isFollowed;
    if (tab === 'shared') return (post.authorId || post.userId) === currentUser.id;
    return true;
  });

  const handleFile = (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) return showToast('Please select an image file.', 'error');
    uploadImage(file).then(setNewImage).catch((error: Error) => showToast(error.message, 'error'));
  };

  const publish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCaption.trim() || !newImage) return showToast('Add a photo and caption before publishing.', 'error');
    addSocialPost({ imageUrl: newImage, caption: newCaption.trim(), tags: newTags.split(',').map((t) => t.trim().replace(/^#/, '')).filter(Boolean) });
    setIsCreateModalOpen(false); setNewCaption(''); setNewImage('');
  };

  return <div className="max-w-2xl mx-auto space-y-6">
    <div className="flex items-center justify-between gap-4">
      <div><h2 className="text-2xl font-bold text-stone-900 font-serif">Community Style Feed</h2><p className="text-xs text-stone-600 mt-0.5">Share looks, follow creators, and revisit your activity.</p></div>
      <button id="create-social-post-btn" onClick={() => setIsCreateModalOpen(true)} className="flex items-center gap-2 px-4 py-2.5 bg-stone-900 text-white text-xs font-semibold rounded-xl"><Plus className="w-4 h-4" />Share Look</button>
    </div>
    <div className="bg-white border border-stone-200 rounded-2xl p-2 flex gap-1 overflow-x-auto">
      {([{ id: 'feed', label: 'All Feed' }, { id: 'trending', label: 'Trending' }, { id: 'liked', label: 'Liked' }, { id: 'following', label: 'Following' }, { id: 'shared', label: 'My Shared Looks' }] as {id: FeedTab; label: string}[]).map(item => <button key={item.id} onClick={() => setTab(item.id)} className={`whitespace-nowrap px-3 py-2 rounded-xl text-xs font-semibold ${tab === item.id ? 'bg-stone-900 text-white' : 'text-stone-600 hover:bg-stone-100'}`}>{item.label}</button>)}
    </div>
    {tab === 'trending' && <p className="text-[11px] text-stone-500 -mt-3">Ranked by likes plus comments (a comment counts double).</p>}
    {posts.length === 0 && <div className="bg-white border border-stone-200 rounded-2xl p-10 text-center text-sm text-stone-600">No posts in this view yet.</div>}
    <div className="space-y-6">{posts.map((post, index) => {
      const authorId = post.authorId || post.userId; const authorName = post.authorName || post.userName; const liked = post.likedByMe ?? post.isLiked; const comments = post.comments || [];
      return <div key={post.id} className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
        <div className="p-4 sm:p-5 flex items-center justify-between"><div className="flex items-center gap-3"><Avatar src={post.authorAvatar || post.userAvatar} name={authorName} className="w-10 h-10 rounded-full"/><div><div className="font-semibold text-xs text-stone-900">{authorName}{tab === 'trending' && <span className="ml-2 inline-flex items-center gap-0.5 text-[10px] font-bold text-orange-600"><Flame className="w-3 h-3"/>#{index + 1}</span>}</div><div className="text-[10px] text-stone-600"><TimeAgo ts={post.createdTs} fallback={post.createdAt}/></div></div></div>{authorId !== currentUser.id && <button onClick={() => toggleFollowUser(authorId)} className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex gap-1.5 ${post.isFollowed ? 'bg-stone-100 text-stone-700' : 'bg-stone-900 text-white'}`}>{post.isFollowed ? <UserCheck className="w-3.5 h-3.5"/> : <UserPlus className="w-3.5 h-3.5"/>}{post.isFollowed ? 'Following' : 'Follow'}</button>}</div>
        <div className="aspect-[4/5] bg-stone-100 overflow-hidden"><img src={post.imageUrl} alt={post.caption || post.outfitTitle} className="w-full h-full object-cover"/></div>
        <div className="p-4 sm:p-5 space-y-3"><div className="flex items-center justify-between pb-2 border-b border-stone-100"><div className="flex items-center gap-4"><button onClick={() => likePost(post.id)} className={`flex items-center gap-1.5 text-xs font-semibold ${liked ? 'text-rose-600' : 'text-stone-700'}`}><Heart className={`w-4 h-4 ${liked ? 'fill-rose-600' : ''}`}/>{post.likesCount ?? post.likes}</button><span className="flex items-center gap-1.5 text-xs text-stone-600"><MessageCircle className="w-4 h-4"/>{comments.length}</span></div><div className="flex items-center gap-3"><button onClick={() => { navigator.clipboard?.writeText(window.location.href); showToast('Post link copied to clipboard.', 'info'); }} title="Share look"><Share2 className="w-4 h-4 text-stone-500"/></button>{authorId !== currentUser.id ? <button id={`report-post-${post.id}`} onClick={() => { setReport({ type: 'post', id: post.id }); setReportReason(REPORT_REASONS[0]); setReportNote(''); }} title="Report this post"><Flag className="w-4 h-4 text-stone-500"/></button> : <button id={`delete-post-${post.id}`} onClick={() => { if (window.confirm('Delete this post?')) deleteSocialPost(post.id); }} title="Delete my post"><Trash2 className="w-4 h-4 text-stone-500"/></button>}</div></div>
          <p className="text-xs text-stone-800"><b>{authorName}</b> {post.caption || post.description || post.outfitTitle}</p>
          {comments.map(c => <div key={c.id} className="text-xs"><b>{c.userName}:</b> {c.text} <TimeAgo ts={c.createdTs} fallback={c.createdAt} className="text-[10px] text-stone-500 ml-1"/>{c.userId !== currentUser.id ? <button id={`report-comment-${c.id}`} onClick={() => { setReport({ type: 'comment', id: c.id }); setReportReason(REPORT_REASONS[0]); setReportNote(''); }} title="Report this comment" className="ml-2 align-middle"><Flag className="w-3 h-3 inline text-stone-400"/></button> : <button onClick={() => removeSocialComment(post.id, c.id)} title="Delete my comment" className="ml-2 align-middle"><Trash2 className="w-3 h-3 inline text-stone-400"/></button>}</div>)}
          <form onSubmit={e => { e.preventDefault(); const text = commentInputs[post.id]?.trim(); if (text) { addComment(post.id, text); setCommentInputs({...commentInputs, [post.id]: ''}); } }} className="flex gap-2"><input value={commentInputs[post.id] || ''} onChange={e => setCommentInputs({...commentInputs, [post.id]: e.target.value})} placeholder="Add a comment..." className="flex-1 bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-xs"/><button className="p-2 rounded-xl bg-stone-900 text-white"><Send className="w-3.5 h-3.5"/></button></form>
        </div></div>;
    })}</div>
    {report && <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40"><div id="report-modal" className="bg-white rounded-2xl shadow-xl border border-stone-200 max-w-sm w-full p-6 relative space-y-4"><button onClick={() => setReport(null)} className="absolute top-4 right-4"><X className="w-5 h-5"/></button><div><h3 className="text-lg font-bold font-serif">Report {report.type}</h3><p className="text-xs text-stone-600">Tell the moderators what is wrong. They will review it.</p></div><select id="report-reason-select" value={reportReason} onChange={e => setReportReason(e.target.value)} className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-xs">{REPORT_REASONS.map(x => <option key={x}>{x}</option>)}</select><textarea id="report-note-input" value={reportNote} onChange={e => setReportNote(e.target.value)} rows={3} maxLength={200} placeholder="Add details (optional)" className="w-full bg-stone-50 border border-stone-200 rounded-xl p-3 text-xs"/><div className="flex justify-end gap-2"><button onClick={() => setReport(null)} className="px-4 py-2 text-xs">Cancel</button><button id="report-submit-btn" onClick={async () => { const ok = await reportContent(report.type, report.id, `${reportReason}${reportNote.trim() ? ': ' + reportNote.trim() : ''}`); if (ok) setReport(null); }} className="px-5 py-2 bg-stone-900 text-white text-xs font-semibold rounded-xl">Send report</button></div></div></div>}
    {isCreateModalOpen && <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40"><div className="bg-white rounded-2xl shadow-xl border border-stone-200 max-w-lg w-full p-6 relative"><button onClick={() => setIsCreateModalOpen(false)} className="absolute top-4 right-4"><X className="w-5 h-5"/></button><h3 className="text-lg font-bold font-serif">Share Your Outfit Look</h3><p className="text-xs text-stone-600 mb-5">Upload a photo from your device; do not paste an image URL.</p><form onSubmit={publish} className="space-y-4"><input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={e => handleFile(e.target.files?.[0])}/><button type="button" onClick={() => fileInputRef.current?.click()} className="w-full border-2 border-dashed border-stone-300 rounded-xl p-5 text-xs text-stone-700 flex flex-col items-center gap-2"><ImageIcon className="w-5 h-5"/>{newImage ? 'Photo selected - choose another' : 'Choose outfit photo'}</button>{newImage && <img src={newImage} alt="Selected outfit" className="w-full h-40 object-cover rounded-xl"/>}<textarea required value={newCaption} onChange={e => setNewCaption(e.target.value)} placeholder="Write a styling caption..." rows={3} className="w-full bg-stone-50 border border-stone-200 rounded-xl p-3 text-xs"/><input value={newTags} onChange={e => setNewTags(e.target.value)} placeholder="Tags, comma separated" className="w-full bg-stone-50 border border-stone-200 rounded-xl px-3 py-2 text-xs"/><div className="flex justify-end gap-2"><button type="button" onClick={() => setIsCreateModalOpen(false)} className="px-4 py-2 text-xs">Cancel</button><button className="px-5 py-2 bg-stone-900 text-white text-xs font-semibold rounded-xl">Publish Post</button></div></form></div></div>}
  </div>;
};

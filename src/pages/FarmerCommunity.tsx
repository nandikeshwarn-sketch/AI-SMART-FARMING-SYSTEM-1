import React, { useCallback, useEffect, useState } from 'react';
import { Search, Plus, MessageSquare, Trash2, X, Send, AlertCircle } from 'lucide-react';
import { api, extractApiError } from '../services/api.ts';
import { useToast } from '../components/Toast.tsx';

const CATEGORIES = [
  'All',
  'Crop Diseases',
  'Irrigation',
  'Fertilizers',
  'Organic Farming',
  'Market Prices',
  'General Discussion',
] as const;

interface PostItem {
  id: string;
  authorName: string;
  authorDistrict: string;
  category: string;
  title: string;
  content: string;
  commentCount: number;
  isOwner: boolean;
  createdAt: string;
}

interface CommentItem {
  id: string;
  authorName: string;
  authorDistrict: string;
  content: string;
  createdAt: string;
}

export function FarmerCommunity() {
  const { notifySuccess, notifyError } = useToast();

  const [category, setCategory] = useState<string>('All');
  const [search, setSearch] = useState('');
  const [posts, setPosts] = useState<PostItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Create modal
  const [createOpen, setCreateOpen] = useState(false);
  const [newCategory, setNewCategory] = useState<string>('Crop Diseases');
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');
  const [creating, setCreating] = useState(false);

  // Active post thread
  const [activePost, setActivePost] = useState<PostItem | null>(null);
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [commentText, setCommentText] = useState('');
  const [commenting, setCommenting] = useState(false);

  const loadPosts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get('/community/posts', {
        params: {
          category: category !== 'All' ? category : undefined,
          q: search.trim() || undefined,
        },
      });
      setPosts(res.data.posts || []);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load community discussions.'));
    } finally {
      setLoading(false);
    }
  }, [category, search]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadPosts();
    }, 150);
    return () => window.clearTimeout(timer);
  }, [loadPosts]);

  const openThread = async (post: PostItem) => {
    setActivePost(post);
    setComments([]);
    try {
      const res = await api.get(`/community/posts/${post.id}`);
      setActivePost({ ...res.data.post, commentCount: res.data.comments.length });
      setComments(res.data.comments || []);
    } catch (err) {
      notifyError(extractApiError(err, 'Could not load discussion comments.'));
    }
  };

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      await api.post('/community/posts', {
        category: newCategory,
        title: newTitle.trim(),
        content: newContent.trim(),
      });
      setNewTitle('');
      setNewContent('');
      setCreateOpen(false);
      notifySuccess('Discussion published.');
      loadPosts();
    } catch (err) {
      notifyError(extractApiError(err, 'Could not publish discussion.'));
    } finally {
      setCreating(false);
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePost || !commentText.trim()) return;
    setCommenting(true);
    try {
      const res = await api.post(`/community/posts/${activePost.id}/comments`, {
        content: commentText.trim(),
      });
      setComments((prev) => [...prev, res.data.comment]);
      setCommentText('');
      setPosts((prev) =>
        prev.map((p) => (p.id === activePost.id ? { ...p, commentCount: p.commentCount + 1 } : p))
      );
      notifySuccess('Comment added.');
    } catch (err) {
      notifyError(extractApiError(err, 'Could not post comment.'));
    } finally {
      setCommenting(false);
    }
  };

  const handleDeletePost = async (postId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await api.delete(`/community/posts/${postId}`);
      setPosts((prev) => prev.filter((p) => p.id !== postId));
      if (activePost?.id === postId) setActivePost(null);
      notifySuccess('Discussion deleted.');
    } catch (err) {
      notifyError(extractApiError(err, 'Could not delete discussion.'));
    }
  };

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <section className="bg-white border border-[#e2e8e3] rounded-xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row gap-3 justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#526358] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search discussions or districts…"
              className="w-full pl-10 pr-4 py-2 text-sm border border-[#d4ddd6] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#156f3c]/25"
            />
          </div>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="px-4 py-2 text-sm font-medium text-white bg-[#156f3c] rounded-lg hover:bg-[#115831] flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>New Discussion</span>
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                category === cat
                  ? 'bg-[#effaf3] border-[#b2e4c4] text-[#115831]'
                  : 'bg-[#f8faf8] border-[#e2e8e3] text-[#526358] hover:text-[#122017]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </section>

      {error && (
        <div className="flex items-start gap-2.5 p-4 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
          <span>{error}</span>
        </div>
      )}

      {/* Split view when thread open */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className={`${activePost ? 'lg:col-span-6' : 'lg:col-span-12'} space-y-3`}>
          {loading ? (
            <div className="p-8 bg-white border border-[#e2e8e3] rounded-xl text-sm text-[#526358]">
              Loading discussions…
            </div>
          ) : posts.length === 0 ? (
            <div className="p-10 bg-white border border-[#e2e8e3] rounded-xl text-center">
              <p className="text-sm font-medium text-[#122017]">No discussions found</p>
              <p className="text-xs text-[#526358] mt-1 mb-4">
                Start a thread in {category === 'All' ? 'any category' : category} to exchange experience with other farmers.
              </p>
              <button
                type="button"
                onClick={() => setCreateOpen(true)}
                className="px-4 py-2 text-xs font-medium text-white bg-[#156f3c] rounded-lg hover:bg-[#115831]"
              >
                Create First Post
              </button>
            </div>
          ) : (
            posts.map((post) => (
              <article
                key={post.id}
                onClick={() => openThread(post)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') openThread(post);
                }}
                className={`bg-white border rounded-xl p-5 cursor-pointer transition-colors ${
                  activePost?.id === post.id
                    ? 'border-[#156f3c]'
                    : 'border-[#e2e8e3] hover:border-[#9eb9a8]'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="text-xs text-[#526358]">
                    {post.category} · {post.authorName}, {post.authorDistrict} ·{' '}
                    {new Date(post.createdAt).toLocaleDateString('en-IN')}
                  </div>
                  {post.isOwner && (
                    <button
                      type="button"
                      onClick={(e) => handleDeletePost(post.id, e)}
                      className="p-1 text-[#526358] hover:text-red-600"
                      aria-label={`Delete post ${post.title}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <h3 className="mt-1.5 font-display text-base font-semibold text-[#122017]">
                  {post.title}
                </h3>
                <p className="mt-1.5 text-sm text-[#526358] line-clamp-2 leading-relaxed">
                  {post.content}
                </p>
                <div className="mt-3 flex items-center gap-1.5 text-xs text-[#115831] font-medium tabular-nums">
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>
                    {post.commentCount} {post.commentCount === 1 ? 'reply' : 'replies'}
                  </span>
                </div>
              </article>
            ))
          )}
        </div>

        {/* Thread Detail */}
        {activePost && (
          <aside className="lg:col-span-6 bg-white border border-[#e2e8e3] rounded-xl flex flex-col max-h-[75vh]">
            <div className="px-5 py-4 border-b border-[#e2e8e3] flex items-start justify-between gap-3">
              <div>
                <div className="text-xs text-[#526358]">
                  {activePost.category} · {activePost.authorName}, {activePost.authorDistrict}
                </div>
                <h3 className="font-display text-lg font-semibold text-[#122017] mt-0.5">
                  {activePost.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActivePost(null)}
                className="p-1 text-[#526358] hover:text-[#122017]"
                aria-label="Close discussion thread"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              <p className="text-sm text-[#122017] whitespace-pre-wrap leading-relaxed">
                {activePost.content}
              </p>

              <div className="pt-4 border-t border-[#eef2ef] space-y-3">
                <h4 className="text-xs font-semibold text-[#526358]">
                  Replies ({comments.length})
                </h4>
                {comments.length === 0 ? (
                  <p className="text-xs text-[#526358]">No replies yet. Share your experience below.</p>
                ) : (
                  comments.map((c) => (
                    <div key={c.id} className="p-3.5 rounded-lg bg-[#f8faf8] border border-[#eef2ef]">
                      <div className="text-xs text-[#526358] mb-1">
                        <span className="font-medium text-[#122017]">{c.authorName}</span> ·{' '}
                        {c.authorDistrict} · {new Date(c.createdAt).toLocaleDateString('en-IN')}
                      </div>
                      <p className="text-sm text-[#122017] whitespace-pre-wrap leading-relaxed">
                        {c.content}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>

            <form
              onSubmit={handleAddComment}
              className="p-4 border-t border-[#e2e8e3] flex items-center gap-2"
            >
              <input
                type="text"
                required
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Write a helpful reply…"
                className="flex-1 px-3.5 py-2 text-sm border border-[#d4ddd6] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#156f3c]/25"
              />
              <button
                type="submit"
                disabled={commenting || !commentText.trim()}
                className="px-4 py-2 text-sm font-medium text-white bg-[#156f3c] rounded-lg hover:bg-[#115831] disabled:opacity-50 flex items-center gap-1.5 whitespace-nowrap"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Reply</span>
              </button>
            </form>
          </aside>
        )}
      </div>

      {/* Create Post Modal */}
      {createOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Create new community discussion"
        >
          <div className="bg-white rounded-xl border border-[#e2e8e3] w-full max-w-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-lg font-semibold text-[#122017]">
                Start a Community Discussion
              </h3>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="p-1 text-[#526358] hover:text-[#122017]"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreatePost} className="space-y-4">
              <div>
                <label htmlFor="post-cat" className="block text-xs font-medium text-[#122017] mb-1">
                  Category
                </label>
                <select
                  id="post-cat"
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[#d4ddd6] rounded-lg bg-white"
                >
                  {CATEGORIES.filter((c) => c !== 'All').map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="post-title" className="block text-xs font-medium text-[#122017] mb-1">
                  Title
                </label>
                <input
                  id="post-title"
                  type="text"
                  required
                  minLength={4}
                  maxLength={140}
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. Managing leaf curl in Kharif tomato"
                  className="w-full px-3.5 py-2 text-sm border border-[#d4ddd6] rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="post-body" className="block text-xs font-medium text-[#122017] mb-1">
                  Details
                </label>
                <textarea
                  id="post-body"
                  required
                  minLength={10}
                  maxLength={3000}
                  rows={5}
                  value={newContent}
                  onChange={(e) => setNewContent(e.target.value)}
                  placeholder="Describe your crop stage, observations, or question…"
                  className="w-full px-3.5 py-2 text-sm border border-[#d4ddd6] rounded-lg"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-[#526358] border border-[#e2e8e3] rounded-lg hover:bg-[#f4f7f4]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="px-5 py-2 text-sm font-medium text-white bg-[#156f3c] rounded-lg hover:bg-[#115831] disabled:opacity-60"
                >
                  {creating ? 'Publishing…' : 'Publish'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

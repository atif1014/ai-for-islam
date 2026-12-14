import { useState } from 'react';
import { useUser } from '@clerk/react';
import { Link } from 'wouter';
import {
  ArrowRight,
  BookOpen,
  GraduationCap,
  Heart,
  LoaderCircle,
  MessageCircle,
  Send,
  Sparkles,
  Wrench,
} from 'lucide-react';
import {
  useApplyVolunteerRole,
  useCreateFeedPost,
  useCreateFeedReply,
  useFeedPosts,
  useToggleFeedLike,
  useVolunteerRoles,
} from '@/lib/platform-api';
import { useToast } from '@/hooks/use-toast';

function relativeTime(iso: string): string {
  const diffSec = Math.max(1, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;
  const m = Math.floor(diffSec / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

export function CommunityPage() {
  const { isSignedIn } = useUser();
  const { toast } = useToast();
  const feed = useFeedPosts();
  const createPost = useCreateFeedPost();
  const toggleLike = useToggleFeedLike();
  const createReply = useCreateFeedReply();
  const volunteerRoles = useVolunteerRoles();
  const applyRole = useApplyVolunteerRole();

  const [body, setBody] = useState('');
  const [replyOpenId, setReplyOpenId] = useState<number | null>(null);
  const [replyText, setReplyText] = useState('');
  const [applyRoleId, setApplyRoleId] = useState<number | null>(null);
  const [applyMessage, setApplyMessage] = useState('');

  const openRoles = (volunteerRoles.data ?? []).filter((r) => r.status === 'open');

  return (
    <div className="platform-page">
      <div className="page-heading">
        <div>
          <span className="eyebrow">Student &amp; Builder Community</span>
          <h1>Community Feed &amp; Volunteer Roles</h1>
          <p>
            Share progress, learn from Muslim builders across organizations and experts, and apply for real volunteer roles.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <Link href="/workshops" className="button button-primary">
            <GraduationCap size={15} /> Free AI Workshops
          </Link>
          <Link href="/case-studies" className="button button-outline">
            <BookOpen size={15} /> Case Studies
          </Link>
          <Link href="/tools" className="button button-outline">
            <Wrench size={15} /> AI Tools
          </Link>
        </div>
      </div>

      <div className="project-detail-grid">
        {/* Left: X-style Feed */}
        <div>
          {isSignedIn && (
            <form
              className="panel"
              style={{ padding: 20, marginBottom: 18 }}
              onSubmit={(e) => {
                e.preventDefault();
                if (!body.trim()) return;
                createPost.mutate(body.trim(), {
                  onSuccess: () => {
                    setBody('');
                    toast({ title: 'Posted to community feed' });
                  },
                  onError: (err) => {
                    toast({ title: 'Could not post', description: err.message, variant: 'destructive' });
                  },
                });
              }}
            >
              <textarea
                rows={3}
                maxLength={500}
                className="field"
                placeholder="Share what you're building, learning, or looking to volunteer on… (max 500 chars)"
                value={body}
                onChange={(e) => setBody(e.target.value)}
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 }}>
                <small style={{ color: '#9FB0D0' }}>{body.length}/500</small>
                <button type="submit" className="button button-primary button-compact" disabled={createPost.isPending || !body.trim()}>
                  {createPost.isPending ? <LoaderCircle className="spin" size={14} /> : <Send size={14} />}
                  Post
                </button>
              </div>
            </form>
          )}

          {feed.isLoading ? (
            <div className="loading-block">Loading community posts…</div>
          ) : (
            <div style={{ display: 'grid', gap: 14 }}>
              {(feed.data ?? []).map((post) => (
                <article className="panel" style={{ padding: 20 }} key={post.id}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <b>{post.authorName}</b>
                      <span className="category-label" style={{ fontSize: 11 }}>{post.authorRole}</span>
                      {post.isDemo && <span className="demo-pill">Demo</span>}
                    </div>
                    <small style={{ color: '#9FB0D0', fontFamily: 'var(--app-font-mono)', fontSize: 12 }}>
                      {relativeTime(post.createdAt)}
                    </small>
                  </div>

                  <p style={{ marginTop: 10, lineHeight: 1.6, fontSize: 15 }}>{post.body}</p>

                  <div style={{ display: 'flex', gap: 16, alignItems: 'center', marginTop: 12 }}>
                    <button
                      type="button"
                      className="button button-quiet button-compact"
                      style={{ color: post.likedByMe ? '#00D9F5' : '#9FB0D0' }}
                      onClick={() => {
                        if (!isSignedIn) {
                          toast({ title: 'Sign in to like posts' });
                          return;
                        }
                        toggleLike.mutate(post.id);
                      }}
                    >
                      <Heart size={14} fill={post.likedByMe ? '#00D9F5' : 'none'} /> {post.likesCount}
                    </button>
                    <button
                      type="button"
                      className="button button-quiet button-compact"
                      onClick={() => setReplyOpenId(replyOpenId === post.id ? null : post.id)}
                    >
                      <MessageCircle size={14} /> {post.replies.length} {post.replies.length === 1 ? 'reply' : 'replies'}
                    </button>
                  </div>

                  {(post.replies.length > 0 || replyOpenId === post.id) && (
                    <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid rgba(127, 239, 242, 0.12)', display: 'grid', gap: 8 }}>
                      {post.replies.map((r) => (
                        <div key={r.id} style={{ padding: '8px 12px', borderRadius: 10, background: '#050A1F' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                            <span style={{ fontSize: 13 }}>
                              <b>{r.authorName}</b> <small style={{ color: '#7FEFF2' }}>· {r.authorRole}</small>
                            </span>
                            <small style={{ color: '#9FB0D0', fontSize: 11 }}>{relativeTime(r.createdAt)}</small>
                          </div>
                          <p style={{ fontSize: 13, color: '#F2F7FF', marginTop: 4 }}>{r.body}</p>
                        </div>
                      ))}

                      {replyOpenId === post.id && isSignedIn && (
                        <form
                          style={{ display: 'flex', gap: 8, marginTop: 4 }}
                          onSubmit={(e) => {
                            e.preventDefault();
                            if (!replyText.trim()) return;
                            createReply.mutate(
                              { postId: post.id, body: replyText.trim() },
                              {
                                onSuccess: () => {
                                  setReplyText('');
                                  toast({ title: 'Reply posted' });
                                },
                              },
                            );
                          }}
                        >
                          <input
                            className="field"
                            placeholder="Write a reply…"
                            value={replyText}
                            onChange={(e) => setReplyText(e.target.value)}
                          />
                          <button type="submit" className="button button-primary button-compact" disabled={createReply.isPending}>
                            Reply
                          </button>
                        </form>
                      )}
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>

        {/* Right: Volunteer Opportunities + Quick Links */}
        <aside className="project-detail-aside">
          <section className="panel" style={{ padding: 22 }}>
            <span className="overline overline-cyan">
              <Sparkles size={13} style={{ display: 'inline', marginRight: 5 }} />
              Open Volunteer Roles ({openRoles.length})
            </span>
            <h3 style={{ marginTop: 4, marginBottom: 14 }}>Hands-on roles for students</h3>

            {openRoles.length === 0 ? (
              <p style={{ color: '#9FB0D0', fontSize: 14 }}>No open volunteer roles right now. Check back soon!</p>
            ) : (
              <div style={{ display: 'grid', gap: 12 }}>
                {openRoles.map((role) => (
                  <div className="upcoming-meeting-card" key={role.id}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'center' }}>
                      <b>{role.title}</b>
                      {role.isDemo && <span className="demo-pill">Demo</span>}
                    </div>
                    <Link href={`/projects/${role.projectId}`} className="text-link" style={{ fontSize: 12, marginTop: 3, display: 'inline-block' }}>
                      {role.projectTitle}
                    </Link>
                    <p style={{ fontSize: 13, color: '#9FB0D0', marginTop: 6 }}>{role.description}</p>
                    <small style={{ color: '#7FEFF2', display: 'block', marginTop: 6 }}>
                      {role.hoursPerWeek} hrs/wk · {role.format === 'in_person' ? 'In person' : role.format === 'either' ? 'Online or in person' : 'Online'}
                      {role.city ? ` · ${role.city}` : ''}
                    </small>
                    <div style={{ marginTop: 10 }}>
                      {role.myApplication ? (
                        <span className="status-pill status-in_progress">
                          Applied ({role.myApplication.status})
                        </span>
                      ) : applyRoleId === role.id ? (
                        <form
                          style={{ display: 'grid', gap: 8 }}
                          onSubmit={(e) => {
                            e.preventDefault();
                            applyRole.mutate(
                              { roleId: role.id, message: applyMessage.trim() },
                              {
                                onSuccess: () => {
                                  setApplyRoleId(null);
                                  setApplyMessage('');
                                  toast({ title: 'Application sent', description: 'The project lead has been notified.' });
                                },
                                onError: (err) => {
                                  toast({ title: 'Could not apply', description: err.message, variant: 'destructive' });
                                },
                              },
                            );
                          }}
                        >
                          <textarea
                            required
                            minLength={5}
                            rows={2}
                            className="field"
                            placeholder="Share your skills and availability…"
                            value={applyMessage}
                            onChange={(e) => setApplyMessage(e.target.value)}
                          />
                          <div style={{ display: 'flex', gap: 8 }}>
                            <button type="submit" className="button button-primary button-compact" disabled={applyRole.isPending}>
                              Submit
                            </button>
                            <button type="button" className="button button-quiet button-compact" onClick={() => setApplyRoleId(null)}>
                              Cancel
                            </button>
                          </div>
                        </form>
                      ) : (
                        <button
                          type="button"
                          className="button button-outline button-compact"
                          onClick={() => {
                            if (!isSignedIn) {
                              toast({ title: 'Sign in to apply for volunteer roles' });
                              return;
                            }
                            setApplyRoleId(role.id);
                          }}
                        >
                          Apply to volunteer <ArrowRight size={12} />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}

import { useEffect, useRef, useState } from "react";
import axios from "axios";

const api = axios.create({
  baseURL: `${import.meta.env.VITE_API_URL || ""}/api`
});

function Icon({ name, size = 20 }) {
  const paths = {
    search: <><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></>,
    home: <><path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v10h13V10M9 20v-6h6v6"/></>,
    chat: <path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4z"/>,
    plus: <><path d="M12 5v14M5 12h14"/></>,
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></>,
    user: <><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></>,
    image: <><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9" r="1.5"/><path d="m21 15-5-5L5 20"/></>,
    heart: <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8z"/>,
    comment: <path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4z"/>,
    send: <><path d="m22 2-7 20-4-9-9-4z"/><path d="M22 2 11 13"/></>,
    logout: <><path d="M10 17l5-5-5-5M15 12H3"/><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/></>
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

function AuthScreen({ onAuth }) {
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ name: "", username: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const endpoint = mode === "login" ? "/auth/login" : "/auth/signup";
      const payload = mode === "login" ? { email: form.email, password: form.password } : form;
      const { data } = await api.post(endpoint, payload);
      localStorage.setItem("social_token", data.token);
      localStorage.setItem("social_user", JSON.stringify(data.user));
      onAuth(data.user, data.token);
    } catch (err) {
      setError(err.response?.data?.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-page">
      <section className="auth-card">
        <div className="brand-mark">S</div>
        <h1>{mode === "login" ? "Welcome back" : "Create account"}</h1>
        <p className="auth-subtitle">{mode === "login" ? "Sign in to continue" : "Join the community"}</p>
        <form onSubmit={submit}>
          {mode === "signup" && (
            <>
              <label>Full name<input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Your name" required /></label>
              <label>Username<div className="input-prefix"><span>@</span><input value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value.replace(/[^a-zA-Z0-9_.]/g, "") })} placeholder="username" required /></div></label>
            </>
          )}
          <label>Email<input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@example.com" required /></label>
          <label>Password<input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="••••••••" required /></label>
          {error && <div className="form-error">{error}</div>}
          <button className="primary-button" disabled={loading}>{loading ? "Please wait..." : mode === "login" ? "Log in" : "Sign up"}</button>
        </form>
        <p className="auth-switch">
          {mode === "login" ? "New here?" : "Already have an account?"}
          <button onClick={() => { setMode(mode === "login" ? "signup" : "login"); setError(""); }}>
            {mode === "login" ? "Create account" : "Log in"}
          </button>
        </p>
      </section>
    </main>
  );
}

function Avatar({ name, small = false }) {
  const colors = ["#ff7a59", "#5e8bff", "#9b72cf", "#35a88a", "#f29b38"];
  const index = (name || "S").charAt(0).toLowerCase().charCodeAt(0) % colors.length;
  return <div className={`avatar ${small ? "small" : ""}`} style={{ background: colors[index] }}>{(name || "S").charAt(0).toUpperCase()}</div>;
}

function PostCard({ post, onLike, onComment }) {
  const [comment, setComment] = useState("");
  const [showComments, setShowComments] = useState(false);
  const submitComment = async (event) => {
    event.preventDefault();
    if (!comment.trim()) return;
    await onComment(post._id, comment);
    setComment("");
    setShowComments(true);
  };
  return (
    <article className="post-card">
      <header className="post-header">
        <Avatar name={post.author?.name} />
        <div className="post-author"><strong>{post.author?.name || "Unknown"}</strong><span>@{post.author?.username || "unknown"} · {new Date(post.createdAt).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}</span></div>
        <button className="more-button" aria-label="More options">•••</button>
      </header>
      {post.content && <p className="post-content">{post.content}</p>}
      {post.image && <img className="post-image" src={post.image} alt="Post attachment" />}
      <div className="post-actions">
        <button className={post.likedByMe ? "liked" : ""} onClick={() => onLike(post._id)}><Icon name="heart" size={19} /><span>{post.likes?.length || 0}</span></button>
        <button onClick={() => setShowComments(!showComments)}><Icon name="comment" size={19} /><span>{post.comments?.length || 0}</span></button>
      </div>
      {showComments && (
        <div className="comments">
          {post.comments?.map((item) => <div className="comment" key={item._id}><Avatar name={item.user?.name} small /><div><strong>{item.user?.name}</strong><p>{item.text}</p></div></div>)}
          <form className="comment-form" onSubmit={submitComment}><input value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Write a comment..." /><button aria-label="Send comment"><Icon name="send" size={17} /></button></form>
        </div>
      )}
    </article>
  );
}

function Feed({ user, token, onLogout }) {
  const [posts, setPosts] = useState([]);
  const [query, setQuery] = useState("");
  const [activeSection, setActiveSection] = useState("Feed");
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [content, setContent] = useState("");
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState("");
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const fileRef = useRef();
  api.defaults.headers.common.Authorization = `Bearer ${token}`;

  const loadPosts = async (nextPage = 1) => {
    const { data } = await api.get(`/posts?page=${nextPage}`);
    setPosts((current) => nextPage === 1 ? data.posts : [...current, ...data.posts]);
    setPage(data.page);
    setPages(data.pages);
  };
  useEffect(() => { loadPosts(1); }, []);

  const chooseImage = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setImage(file);
    setPreview(URL.createObjectURL(file));
  };
  const createPost = async (event) => {
    event.preventDefault();
    if (!content.trim() && !image) return;
    setLoading(true);
    const form = new FormData();
    form.append("content", content);
    if (image) form.append("image", image);
    try {
      const { data } = await api.post("/posts", form);
      setPosts((current) => [data, ...current]);
      setContent("");
      setImage(null);
      setPreview("");
      if (fileRef.current) fileRef.current.value = "";
    } finally { setLoading(false); }
  };
  const updatePost = (updated) => setPosts((current) => current.map((post) => post._id === updated._id ? updated : post));
  const likePost = async (id) => updatePost((await api.post(`/posts/${id}/like`)).data);
  const commentPost = async (id, text) => updatePost((await api.post(`/posts/${id}/comments`, { text })).data);

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand"><span className="brand-mark mini">S</span><strong>Social</strong></div>
          <div className="search-box"><Icon name="search" size={18} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search people or posts" /></div>
          <div className="top-actions">
            <button className="notification-button" aria-label="Notifications" onClick={() => setNotificationsOpen(!notificationsOpen)}><Icon name="bell" /><span className="notification-dot" /></button>
            {notificationsOpen && <div className="notifications-popover"><strong>Notifications</strong><p>You have no new activity.</p></div>}
            <button className="profile-chip"><Avatar name={user.name} small /><span>{user.name}</span></button>
            <button className="logout-button" onClick={onLogout} aria-label="Log out"><Icon name="logout" /></button>
          </div>
        </div>
      </header>
      <main className="feed-layout">
        <aside className="left-sidebar">
          <div className="sidebar-user"><Avatar name={user.name} /><div><strong>{user.name}</strong><span>@{user.username}</span></div></div>
          <nav>{[["Feed","home"],["Messages","chat"],["Notifications","bell"],["Profile","user"]].map(([label, icon]) => <button key={label} className={activeSection === label ? "active" : ""} onClick={() => setActiveSection(label)}><Icon name={icon} /><span>{label}</span></button>)}</nav>
        </aside>
        <section className="feed">
          {activeSection !== "Feed" && <div className="section-banner"><h2>{activeSection}</h2><button onClick={() => setActiveSection("Feed")}>Back to Feed</button></div>}
          <div className="stories" aria-label="Community stories">
            {[["My story","+"],["Aarav","A"],["Maya","M"],["Jordan","J"],["Neha","N"],["Zoya","Z"]].map(([name, letter], index) => <button key={name}><span className={`story-ring ${index === 0 ? "own-story" : ""}`}><Avatar name={index === 0 ? user.name : letter} /></span><small>{name}</small></button>)}
          </div>
          <form className="composer" onSubmit={createPost}>
            <div className="composer-top"><Avatar name={user.name} /><textarea value={content} onChange={(e) => setContent(e.target.value)} placeholder="What's on your mind?" maxLength={1000} /></div>
            {preview && <div className="image-preview"><img src={preview} alt="Selected preview" /><button type="button" onClick={() => { setImage(null); setPreview(""); if (fileRef.current) fileRef.current.value = ""; }}>×</button></div>}
            <div className="composer-footer"><input ref={fileRef} type="file" accept="image/*" onChange={chooseImage} hidden /><button type="button" className="photo-button" onClick={() => fileRef.current?.click()}><Icon name="image" size={19} /><span>Photo</span></button><button className="post-button" disabled={loading || (!content.trim() && !image)}>{loading ? "Posting..." : "Post"}</button></div>
          </form>
          <div className="feed-heading"><h2>Latest posts</h2><span>{posts.length} posts</span></div>
          {posts
            .filter((post) => {
              const haystack = `${post.content} ${post.author?.name} ${post.author?.username}`.toLowerCase();
              return haystack.includes(query.toLowerCase());
            })
            .map((post) => <PostCard key={post._id} post={post} onLike={likePost} onComment={commentPost} />)}
          {posts.length === 0 && <div className="empty-state"><div className="empty-icon">S</div><h3>No posts yet</h3><p>Share the first update with the community.</p></div>}
          {posts.length > 0 && posts.every((post) => !`${post.content} ${post.author?.name} ${post.author?.username}`.toLowerCase().includes(query.toLowerCase())) && <div className="empty-state"><h3>No results found</h3><p>Try a different name or keyword.</p></div>}
          {page < pages && <button className="load-more" onClick={() => loadPosts(page + 1)}>Load more</button>}
        </section>
        <aside className="right-sidebar">
          <div className="suggestion-card"><h3>Community</h3><p>Share ideas, updates and moments with everyone.</p><div className="community-faces"><Avatar name="A" small /><Avatar name="M" small /><Avatar name="J" small /><span>+12</span></div></div>
          <div className="trending-card"><h3>Trending</h3><button><span>#</span><div><strong>Creativity</strong><small>128 posts</small></div></button><button><span>#</span><div><strong>DailyGoals</strong><small>96 posts</small></div></button><button><span>#</span><div><strong>Community</strong><small>84 posts</small></div></button></div>
        </aside>
      </main>
      <nav className="mobile-nav"><button className="active"><Icon name="home" /></button><button><Icon name="chat" /></button><button className="mobile-create" onClick={() => document.querySelector(".composer textarea")?.focus()}><Icon name="plus" /></button><button><Icon name="bell" /></button><button><Icon name="user" /></button></nav>
    </div>
  );
}

export default function App() {
  const [auth, setAuth] = useState(() => {
    const token = localStorage.getItem("social_token");
    const user = JSON.parse(localStorage.getItem("social_user") || "null");
    return token && user ? { token, user } : null;
  });
  const logout = () => { localStorage.removeItem("social_token"); localStorage.removeItem("social_user"); setAuth(null); };
  return auth ? <Feed user={auth.user} token={auth.token} onLogout={logout} /> : <AuthScreen onAuth={(user, token) => setAuth({ user, token })} />;
}

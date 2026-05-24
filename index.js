import { useState, useEffect, useCallback } from "react";
import Head from "next/head";
import useSocket from "../hooks/useSocket";

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:4000";

// Format a date string into a human-readable relative time
function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

// Individual Feed Card component
function FeedCard({ feed, isNew }) {
  return (
    <div className={`feed-card ${isNew ? "new-card" : ""}`}>
      <div className="feed-meta">
        <span className="feed-author">@{feed.author}</span>
        <span className="feed-category">{feed.category}</span>
        <span className="feed-time">{timeAgo(feed.createdAt)}</span>
      </div>
      <h2 className="feed-title">{feed.title}</h2>
      <p className="feed-content">{feed.content}</p>
    </div>
  );
}

export default function HomePage() {
  const [feeds, setFeeds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [newIds, setNewIds] = useState(new Set()); // track newly arrived feed IDs
  const [toast, setToast] = useState(null);

  // Show a toast notification briefly
  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  // Called by useSocket whenever a new_feed socket event arrives
  const handleNewFeed = useCallback((feed) => {
    setFeeds((prev) => {
      // Safety: don't add if already in the list (duplicate guard)
      if (prev.some((f) => f._id === feed._id)) return prev;
      return [feed, ...prev];
    });
    setNewIds((prev) => new Set(prev).add(feed._id));
    showToast(`🆕 New post by @${feed.author}: "${feed.title}"`);

    // Remove "new" highlight after 4s
    setTimeout(() => {
      setNewIds((prev) => {
        const updated = new Set(prev);
        updated.delete(feed._id);
        return updated;
      });
    }, 4000);
  }, []);

  // Connect to Socket.IO
  const { connected, liveCount } = useSocket(handleNewFeed);

  // Initial data fetch
  useEffect(() => {
    const fetchFeeds = async () => {
      try {
        setLoading(true);
        setError(null);
        const res = await fetch(`${BACKEND_URL}/feed`);
        if (!res.ok) throw new Error(`Server error: ${res.status}`);
        const json = await res.json();
        setFeeds(json.data || []);
      } catch (err) {
        setError("Could not load feeds. Make sure the backend is running.");
        console.error("Fetch error:", err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchFeeds();
  }, []);

  return (
    <>
      <Head>
        <title>SyncUp — Coaching Feed</title>
      </Head>

      <main>
        <div className="container">
          <div className="page-header">
            <h1>Coaching Feed</h1>
            <p>Stay updated with the latest posts from your coaches in real time.</p>
            <div className="status-bar" style={{ justifyContent: "center", marginTop: 16 }}>
              <span className={`dot ${connected ? "live" : ""}`} />
              <span>{connected ? `Live · ${liveCount} viewer${liveCount !== 1 ? "s" : ""}` : "Connecting..."}</span>
            </div>
          </div>

          {/* Loading state */}
          {loading && (
            <div className="state-box">
              <div className="spinner" />
              <p>Loading feed...</p>
            </div>
          )}

          {/* Error state */}
          {!loading && error && (
            <div className="state-box">
              <div className="icon">⚠️</div>
              <h3>Something went wrong</h3>
              <p>{error}</p>
            </div>
          )}

          {/* Empty state */}
          {!loading && !error && feeds.length === 0 && (
            <div className="state-box">
              <div className="icon">📭</div>
              <h3>No posts yet</h3>
              <p>Head to the Admin page to add the first feed post.</p>
            </div>
          )}

          {/* Feed list */}
          {!loading && !error && feeds.length > 0 && (
            <div className="feed-list">
              {feeds.map((feed) => (
                <FeedCard key={feed._id} feed={feed} isNew={newIds.has(feed._id)} />
              ))}
            </div>
          )}
        </div>
      </main>

      {/* Toast notification */}
      {toast && <div className="toast">{toast}</div>}
    </>
  );
}

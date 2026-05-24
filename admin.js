import { useState } from "react";
import Head from "next/head";
import Link from "next/link";

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:4000";

const INITIAL_FORM = {
  title: "",
  content: "",
  author: "",
  category: "general",
};

export default function AdminPage() {
  const [form, setForm] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setError(null);
    setSuccess(null);
  };

  const handleSubmit = async () => {
    // Client-side validation
    if (!form.title.trim() || !form.content.trim() || !form.author.trim()) {
      setError("Please fill in Title, Content, and Author.");
      return;
    }

    setSubmitting(true);
    setError(null);
    setSuccess(null);

    try {
      const res = await fetch(`${BACKEND_URL}/feed`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      const json = await res.json();

      if (!res.ok) {
        throw new Error(json.message || "Failed to post feed");
      }

      setSuccess(`✅ Feed posted successfully! It's now live on the feed.`);
      setForm(INITIAL_FORM); // reset form
    } catch (err) {
      setError(err.message || "Something went wrong. Is the backend running?");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Head>
        <title>SyncUp — Admin</title>
      </Head>

      <main>
        <div className="container">
          <div className="page-header">
            <h1>Admin Panel</h1>
            <p>Create a new coaching feed post. It will appear on the home page instantly.</p>
          </div>

          <div className="form-card">
            <div className="form-group">
              <label htmlFor="title">Title *</label>
              <input
                id="title"
                name="title"
                type="text"
                placeholder="e.g. 5 habits for peak performance"
                value={form.title}
                onChange={handleChange}
                disabled={submitting}
              />
            </div>

            <div className="form-group">
              <label htmlFor="author">Author *</label>
              <input
                id="author"
                name="author"
                type="text"
                placeholder="e.g. coach_priya"
                value={form.author}
                onChange={handleChange}
                disabled={submitting}
              />
            </div>

            <div className="form-group">
              <label htmlFor="category">Category</label>
              <select
                id="category"
                name="category"
                value={form.category}
                onChange={handleChange}
                disabled={submitting}
              >
                <option value="general">General</option>
                <option value="motivation">Motivation</option>
                <option value="tip">Tip</option>
                <option value="announcement">Announcement</option>
                <option value="milestone">Milestone</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="content">Content *</label>
              <textarea
                id="content"
                name="content"
                placeholder="Write your coaching message here..."
                value={form.content}
                onChange={handleChange}
                disabled={submitting}
              />
            </div>

            {error && <p className="error-msg">⚠️ {error}</p>}
            {success && <p className="success-msg">{success}</p>}

            <div style={{ marginTop: 24, display: "flex", gap: 12, alignItems: "center" }}>
              <button
                className="btn btn-primary"
                onClick={handleSubmit}
                disabled={submitting}
              >
                {submitting ? "Posting..." : "Post to Feed"}
              </button>
              <Link href="/" style={{ color: "var(--muted)", fontSize: "0.875rem" }}>
                ← View Feed
              </Link>
            </div>
          </div>
        </div>
      </main>
    </>
  );
}

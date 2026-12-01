// ==============================================================================
// PostCard Component (client/src/components/PostCard.jsx)
// ==============================================================================
// Renders a single campus post ('normal', 'poll', or 'event') in the feed
// with live interactive voting, event RSVP, likes, and bookmarking.

/**
 * Format an ISO timestamp into a concise relative string (e.g., "5m ago", "2d ago").
 */
function formatRelativeTime(dateInput) {
  if (!dateInput) return "";
  const date = new Date(dateInput);
  const diffMs = Date.now() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

/**
 * Renders a feed card for 'normal', 'poll', or 'event' posts with optional
 * Cloudinary media, interactive student controls, and inline feedback alerts.
 */
export default function PostCard({
  post,
  cardAlert,
  onVote,
  onRegisterEvent,
  onToggleLike,
  onToggleSave,
  readOnlyInteractions = false
}) {
  const orgName = post.organisationId?.name || "Campus Organisation";
  const orgCategory = post.organisationId?.category || "Student Organisation";
  const orgInitial = orgName.charAt(0).toUpperCase();
  // Lock RSVP actions once an event's end timestamp has passed
  const isPastEvent = post.type === "event" && post.event?.endAt && new Date(post.event.endAt) < new Date();

  return (
    <article className="cp-post-card">
      {/* Header */}
      <div className="cp-post-header">
        <div className="cp-post-author">
          <div className="cp-post-avatar" aria-hidden="true">
            {post.organisationId?.imageUrl ? (
              <img src={post.organisationId.imageUrl} alt={orgName} className="cp-post-avatar-img" />
            ) : (
              <span>{orgInitial}</span>
            )}
          </div>
          <div>
            <div className="cp-post-org-row">
              <h4 className="cp-post-org-name">{orgName}</h4>
              <span className="cp-verified-dot" title="Verified Campus Organisation" aria-label="Verified">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </span>
            </div>
            <p className="cp-post-meta">
              {formatRelativeTime(post.createdAt)} • {orgCategory}
            </p>
          </div>
        </div>

        <span className="cp-post-type-pill">
          {post.type === "normal" ? "Announcement" : post.type === "poll" ? "Poll" : "Event"}
        </span>
      </div>

      {/* Inline Card Alert */}
      {cardAlert && (
        <div className={`cp-inline-alert ${cardAlert.type === "success" ? "success" : "error"}`} role="alert">
          {cardAlert.message}
        </div>
      )}

      {/* 1. Normal Announcement */}
      {post.type === "normal" && (
        <div className="cp-post-body">
          {post.caption && <p className="cp-post-caption">{post.caption}</p>}
          {post.imageUrl && (
            <img src={post.imageUrl} alt="Announcement attachment" className="cp-post-media" />
          )}
        </div>
      )}

      {/* 2. Interactive Poll */}
      {post.type === "poll" && (
        <div className="cp-post-body">
          <h4 className="cp-poll-question">{post.poll?.question}</h4>
          {post.caption && <p className="cp-post-caption">{post.caption}</p>}
          {post.imageUrl && (
            <img src={post.imageUrl} alt="Poll attachment" className="cp-post-media" />
          )}

          {post.userVotedOptionId || readOnlyInteractions ? (
            <div className="cp-poll-results">
              {post.poll?.options?.map((opt) => {
                const isVoted = post.userVotedOptionId === opt.optionId;
                return (
                  <div key={opt.optionId} className={`poll-result-bar ${isVoted ? "user-choice" : ""}`}>
                    <div
                      className={`poll-result-fill ${isVoted ? "user-choice-fill" : ""}`}
                      style={{ width: `${opt.percentage || 0}%` }}
                    />
                    <div className="poll-result-content">
                      <span className="cp-poll-opt-text">
                        {opt.text}
                        {isVoted && <span className="cp-your-vote">✓ Your Vote</span>}
                      </span>
                      <span className="cp-poll-opt-count">
                        {opt.votes || 0} ({opt.percentage || 0}%)
                      </span>
                    </div>
                  </div>
                );
              })}
              <p className="cp-poll-footnote">Total Votes: {post.totalVotes || 0}</p>
            </div>
          ) : (
            <div className="cp-poll-options">
              {post.poll?.options?.map((opt) => (
                <button
                  key={opt.optionId}
                  type="button"
                  onClick={() => onVote(post._id, opt.optionId)}
                  className="poll-option-vote-btn"
                >
                  <span>{opt.text}</span>
                  <span className="cp-vote-cta">Vote →</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 3. Event Post (Navy Banner + RSVP Bar) */}
      {post.type === "event" && (
        <div className="cp-post-body">
          {post.caption && <p className="cp-post-caption">{post.caption}</p>}

          <div className="cp-event-banner">
            <div className="cp-event-banner-left">
              <img src="/JKLU_Logo.png" alt="JKLU" className="cp-event-banner-logo" />
              <div className="cp-event-banner-title-wrap">
                <h4 className="cp-event-banner-title">{post.event?.title}</h4>
                {isPastEvent && <span className="cp-event-ended-pill">Event Ended</span>}
              </div>
            </div>

            <div className="cp-event-banner-divider" aria-hidden="true" />

            <div className="cp-event-banner-details">
              <div className="cp-event-detail-row">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect width="18" height="18" x="3" y="4" rx="2" ry="2" />
                  <line x1="16" y1="2" x2="16" y2="6" />
                  <line x1="8" y1="2" x2="8" y2="6" />
                  <line x1="3" y1="10" x2="21" y2="10" />
                </svg>
                <span>
                  {new Date(post.event?.startAt).toLocaleString("en-IN", {
                    weekday: "short",
                    day: "numeric",
                    month: "short",
                    hour: "numeric",
                    minute: "2-digit"
                  })}
                </span>
              </div>
              <div className="cp-event-detail-row">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                  <circle cx="12" cy="10" r="3" />
                </svg>
                <span>{post.event?.venue}</span>
              </div>
            </div>
          </div>

          {post.imageUrl && (
            <img
              src={post.imageUrl}
              alt={post.event?.title ? `${post.event.title} poster` : "Event poster"}
              className="cp-post-media"
            />
          )}

          <div className="cp-event-rsvp-row">
            <span className="cp-event-rsvp-count">
              {post.totalRegistrations || 0} {post.totalRegistrations === 1 ? "student" : "students"} registered
            </span>

            {!readOnlyInteractions && (
              isPastEvent ? (
                <button type="button" disabled className="cp-rsvp-btn cp-rsvp-disabled">
                  {post.isRegistered ? "Event Ended (Registered)" : "Event Ended"}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onRegisterEvent(post._id)}
                  className={`cp-rsvp-btn ${post.isRegistered ? "registered" : ""}`}
                >
                  {post.isRegistered ? "✓ Registered (Click to cancel)" : "Register for Event"}
                </button>
              )
            )}
          </div>
        </div>
      )}

      {/* Bottom Interaction Bar */}
      {!readOnlyInteractions && (
        <div className="cp-post-actions">
          <button
            type="button"
            onClick={() => onToggleLike(post._id)}
            className={`cp-action-btn ${post.isLiked ? "liked" : ""}`}
            aria-label={post.isLiked ? "Unlike post" : "Like post"}
          >
            <svg viewBox="0 0 24 24" fill={post.isLiked ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
              <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
            </svg>
            <span>{post.likesCount || 0}</span>
          </button>

          <button
            type="button"
            onClick={() => onToggleSave(post._id)}
            className={`cp-action-btn cp-save-btn ${post.isSaved ? "saved" : ""}`}
            aria-label={post.isSaved ? "Remove bookmark" : "Save post"}
            title={post.isSaved ? "Saved" : "Save post"}
          >
            <svg viewBox="0 0 24 24" fill={post.isSaved ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
              <path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z" />
            </svg>
          </button>
        </div>
      )}
    </article>
  );
}

import { useState } from 'react';
import { Card, Image, Badge, Button, Collapse, Form, ListGroup } from 'react-bootstrap';
import { Link } from 'react-router-dom';

export default function PostCard({ post }) {
  const token = localStorage.getItem('token');
  const [isLiked, setIsLiked] = useState(post.is_liked);
  const [likesCount, setLikesCount] = useState(parseInt(post.likes_count) || 0);
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [commentsLoaded, setCommentsLoaded] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const formattedDate = new Date(post.created_at).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
  });

  const getInitials = (name) => {
    if (!name) return 'U';
    const parts = name.split(' ');
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return name.substring(0, 2).toUpperCase();
  };

  const getPastelColor = (str) => {
    if (!str) return 'hsl(0, 0%, 80%)';
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }
    const h = Math.abs(hash) % 360;
    return `hsl(${h}, 70%, 75%)`;
  };

  const handleLike = async () => {
    setIsLiked(!isLiked);
    setLikesCount(prev => isLiked ? prev - 1 : prev + 1);
    try {
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/likes/${post.id}`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!response.ok) throw new Error('Like failed');
    } catch (err) {
      setIsLiked(isLiked);
      setLikesCount(prev => isLiked ? prev + 1 : prev - 1);
    }
  };

  const toggleComments = async () => {
    setShowComments(!showComments);
    if (!commentsLoaded && !showComments) {
      try {
        const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/comments/${post.id}`);
        if (response.ok) {
          const data = await response.json();
          setComments(data);
          setCommentsLoaded(true);
        }
      } catch (err) {
        console.error('Failed to load comments');
      }
    }
  };

  const handleCommentSubmit = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    setIsSubmitting(true);

    try {
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/comments/${post.id}`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}` 
        },
        body: JSON.stringify({ content: newComment })
      });

      if (response.ok) {
        const addedComment = await response.json();
        setComments([...comments, addedComment]);
        setNewComment('');
      }
    } catch (err) {
      alert('Failed to post comment');
    } finally {
      setIsSubmitting(false);
    }
  };

  const fallbackColor = getPastelColor(post.display_name);

  return (
    <Card className="mb-4 border-0 shadow-sm" style={{ borderRadius: '12px' }}>
      <Card.Body className="p-4">
        <div className="d-flex justify-content-between align-items-start mb-3">
          <div className="d-flex align-items-center">
            {post.profile_image_url ? (
              <Image
                src={`${import.meta.env.VITE_API_BASE_URL}${post.profile_image_url}`}
                roundedCircle
                width={45}
                height={45}
                className="me-3 shadow-sm"
                style={{ objectFit: 'cover' }}
              />
            ) : (
              <div
                className="d-flex align-items-center justify-content-center rounded-circle theme-text fw-bold me-3 shadow-sm"
                style={{ width: '45px', height: '45px', backgroundColor: fallbackColor, fontSize: '1.2rem', flexShrink: 0 }}
              >
                {getInitials(post.display_name)}
              </div>
            )}
            <div>
              <Link to={`/profile/${post.username}`} className="text-decoration-none theme-text fw-bold d-block">
                {post.display_name}
              </Link>
              <small className="text-muted">{formattedDate}</small>
            </div>
          </div>
          {post.is_follower_only && (
            <Badge pill className="privacy-badge px-2 py-1">
              #followers-only
            </Badge>
          )}
        </div>
        
        <Card.Text className="mb-3 theme-text" style={{ fontSize: '1rem', lineHeight: '1.5' }}>
          {post.content}
        </Card.Text>

        {post.image_url && (
          <Image
            src={`${import.meta.env.VITE_API_BASE_URL}${post.image_url}`}
            fluid
            rounded
            className="mb-3 w-100"
            // Changed objectFit from 'cover' to 'contain' so images scale inside the max-height instead of cropping
            style={{ maxHeight: '400px', objectFit: 'contain', backgroundColor: 'var(--bs-tertiary-bg)', borderRadius: '8px' }}
          />
        )}
        
        <div className="d-flex align-items-center mt-2 gap-4">
          <Button
            variant="link"
            className={`text-decoration-none p-0 d-flex align-items-center ${isLiked ? 'like-active' : 'text-muted'}`}
            onClick={handleLike}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill={isLiked ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24" className="me-2">
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
            </svg>
            <span className="fw-bold" style={{ fontSize: '0.9rem' }}>{likesCount}</span>
          </Button>

          <Button variant="link" className="text-decoration-none p-0 d-flex align-items-center text-muted" onClick={toggleComments}>
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24" className="me-1"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>
            <span className="small">Comment</span>
          </Button>
        </div>

        <Collapse in={showComments}>
          <div className="mt-3">
            <ListGroup variant="flush" className="mb-3 border rounded">
              {comments.length > 0 ? comments.map((comment) => {
                const commentDate = new Date(comment.created_at).toLocaleDateString('en-US', {
                  month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
                });
                const commentColor = getPastelColor(comment.display_name);
                
                return (
                  <ListGroup.Item key={comment.id} className="py-2 bg-transparent">
                    <div className="d-flex align-items-start">
                      {comment.profile_image_url ? (
                        <Image src={`${import.meta.env.VITE_API_BASE_URL}${comment.profile_image_url}`} roundedCircle width={24} height={24} className="me-2 mt-1 shadow-sm" style={{ objectFit: 'cover' }} />
                      ) : (
                        <div 
                          className="d-flex align-items-center justify-content-center rounded-circle theme-text fw-bold me-2 mt-1 shadow-sm"
                          style={{ width: '28px', height: '28px', backgroundColor: commentColor, fontSize: '0.75rem', flexShrink: 0 }}
                        >
                          {getInitials(comment.display_name)}
                        </div>
                      )}
                      <div>
                        <div>
                          <span className="fw-bold small me-1 theme-text">{comment.display_name}</span>
                          <span className="theme-muted" style={{ fontSize: '0.75rem' }}>@{comment.username} · {commentDate}</span>
                        </div>
                        <div className="small theme-text">{comment.content}</div>
                      </div>
                    </div>
                  </ListGroup.Item>
                );
              }) : (
                <ListGroup.Item className="theme-muted small text-center bg-transparent">No comments yet.</ListGroup.Item>
              )}
            </ListGroup>

            <Form onSubmit={handleCommentSubmit} className="d-flex gap-2">
              <Form.Control size="sm" type="text" placeholder="Write a comment..." value={newComment} onChange={(e) => setNewComment(e.target.value)} required className="bg-transparent theme-text" />
              <Button size="sm" type="submit" disabled={isSubmitting || !newComment.trim()}>Post</Button>
            </Form>
          </div>
        </Collapse>
      </Card.Body>
    </Card>
  );
}
import { useState, useEffect } from 'react';
import { Container, Row, Col, Form, Button, Alert, Spinner, Modal, Nav, Image } from 'react-bootstrap';
import PostCard from '../components/PostCard';

export default function CampusFeed() {
  const [posts, setPosts] = useState([]);
  const [followingIds, setFollowingIds] = useState([]);
  const [followingUsers, setFollowingUsers] = useState([]);
  const [selectedUserId, setSelectedUserId] = useState(null);
  const [latestPostMap, setLatestPostMap] = useState({});
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('campus');
  
  const [showPostModal, setShowPostModal] = useState(false);
  const [content, setContent] = useState('');
  const [image, setImage] = useState(null);
  const [isFollowerOnly, setIsFollowerOnly] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const token = localStorage.getItem('token');
  const currentUserId = parseInt(localStorage.getItem('userId'));

  const fetchData = async () => {
    try {
      const [feedRes, followingRes] = await Promise.all([
        fetch(`${import.meta.env.VITE_API_BASE_URL}/api/feed`, {
          headers: { 'Authorization': `Bearer ${token}` }
        }),
        fetch(`${import.meta.env.VITE_API_BASE_URL}/api/follows/${currentUserId}/following`)
      ]);

      const feedData = await feedRes.json();
      const followingData = await followingRes.json();

      if (!feedRes.ok) throw new Error(feedData.error || 'Failed to fetch feed');

      const timestampMap = {};
      feedData.forEach(post => {
        if (!timestampMap[post.author_id]) {
          timestampMap[post.author_id] = new Date(post.created_at).getTime();
        }
      });

      const sortedFollowing = followingData.sort((a, b) => {
        const timeA = timestampMap[a.id] || 0;
        const timeB = timestampMap[b.id] || 0;
        return timeB - timeA;
      });

      setPosts(feedData);
      setLatestPostMap(timestampMap);
      setFollowingIds(followingData.map(user => user.id));
      setFollowingUsers(sortedFollowing);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handlePostSubmit = async (e) => {
    e.preventDefault();
    if (!content.trim()) return;

    setIsSubmitting(true);
    const formData = new FormData();
    formData.append('content', content);
    formData.append('is_follower_only', isFollowerOnly); 
    if (image) {
      formData.append('image', image);
    }

    try {
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/posts`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: formData
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to create post');
      }

      setContent('');
      setImage(null);
      setIsFollowerOnly(false);
      setShowPostModal(false);
      fetchData(); 
    } catch (err) {
      alert(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const displayedPosts = posts.filter(post => {
    if (selectedUserId && post.author_id !== selectedUserId) return false;
    if (activeTab === 'campus') return true; 
    if (activeTab === 'following') return followingIds.includes(post.author_id);
    return true;
  });

  const formatNameMultiline = (name) => {
    const parts = name.split(' ');
    if (parts.length === 1) return parts[0];
    return (
      <>
        {parts[0]}<br/>{parts.slice(1).join(' ')}
      </>
    );
  };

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

  if (loading) return <Container className="text-center mt-5"><Spinner animation="border" /></Container>;

  return (
    <Container className="position-relative" style={{ minHeight: '85vh', paddingBottom: '80px' }}>
      <style>{`
        .hide-scrollbar::-webkit-scrollbar { display: none; }
        .hide-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>

      <Row className="justify-content-center">
        <Col md={8} lg={6}>
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h3 className="fw-bold mb-0">Echo Feed</h3>
            {selectedUserId && (
              <Button variant="outline-secondary" size="sm" onClick={() => setSelectedUserId(null)}>
                Clear Filter
              </Button>
            )}
          </div>
          
          {error && <Alert variant="danger">{error}</Alert>}

          {followingUsers.length > 0 && (
            <div className="d-flex overflow-auto gap-3 mb-4 pb-2 hide-scrollbar" style={{ whiteSpace: 'nowrap' }}>
              {followingUsers.map(user => {
                const isSelected = selectedUserId === user.id;
                const hasRecentPost = !!latestPostMap[user.id];
                const fallbackColor = getPastelColor(user.display_name);

                return (
                  <div 
                    key={user.id} 
                    className="text-center position-relative d-inline-block"
                    style={{ minWidth: '72px', cursor: 'pointer' }}
                    onClick={() => setSelectedUserId(isSelected ? null : user.id)}
                  >
                    <div 
                      className={`p-1 rounded shadow-sm d-flex justify-content-center align-items-center mb-1 mx-auto`}
                      style={{ 
                        width: '64px', height: '64px',
                        backgroundColor: isSelected ? 'var(--bs-primary)' : 'var(--bs-tertiary-bg)',
                        transition: 'all 0.2s ease'
                      }}
                    >
                      {user.profile_image_url ? (
                        <Image 
                          src={`${import.meta.env.VITE_API_BASE_URL}${user.profile_image_url}`} 
                          className="rounded"
                          width={56} height={56} 
                          style={{ objectFit: 'cover', borderRadius: '12px' }}
                        />
                      ) : (
                        <div 
                          className="d-flex align-items-center justify-content-center text-dark fw-bold rounded"
                          style={{ 
                            width: '56px', height: '56px', 
                            backgroundColor: fallbackColor,
                            borderRadius: '12px',
                            fontSize: '1.2rem'
                          }}
                        >
                          {getInitials(user.display_name)}
                        </div>
                      )}
                    </div>
                    {hasRecentPost && (
                      <div 
                        className="position-absolute bg-success rounded-circle border border-2 border-body" 
                        style={{ width: '14px', height: '14px', top: '-2px', right: '4px', zIndex: 2 }}
                      ></div>
                    )}
                    <small className="d-block text-truncate text-wrap lh-sm fw-medium" style={{ fontSize: '0.75rem', maxWidth: '72px' }}>
                      {formatNameMultiline(user.display_name)}
                    </small>
                  </div>
                );
              })}
            </div>
          )}

          <Nav variant="tabs" className="mb-4" activeKey={activeTab} onSelect={(k) => {
            setActiveTab(k);
            setSelectedUserId(null);
          }}>
            <Nav.Item>
              <Nav.Link eventKey="campus" className={`fw-bold ${activeTab === 'campus' ? 'text-primary' : 'text-muted'}`}>Campus</Nav.Link>
            </Nav.Item>
            <Nav.Item>
              <Nav.Link eventKey="following" className={`fw-bold ${activeTab === 'following' ? 'text-primary' : 'text-muted'}`}>Following</Nav.Link>
            </Nav.Item>
          </Nav>

          {displayedPosts.length === 0 ? (
            <p className="text-center text-muted mt-5">
              {selectedUserId 
                ? "This user hasn't posted anything recently." 
                : activeTab === 'following' ? "You aren't following anyone with active posts yet." : "No posts here yet. Be the first!"}
            </p>
          ) : (
            displayedPosts.map(post => <PostCard key={post.id} post={post} />)
          )}
        </Col>
      </Row>

      <Button 
        variant="primary" 
        className="position-fixed shadow-lg d-flex align-items-center justify-content-center text-dark"
        style={{ 
          bottom: '2rem', right: '2rem', 
          borderRadius: '50px', padding: '12px 24px', 
          zIndex: 1000, fontWeight: 'bold'
        }}
        onClick={() => setShowPostModal(true)}
      >
        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="currentColor" className="me-2" viewBox="0 0 16 16">
          <path d="M8 4a.5.5 0 0 1 .5.5v3h3a.5.5 0 0 1 0 1h-3v3a.5.5 0 0 1-1 0v-3h-3a.5.5 0 0 1 0-1h3v-3A.5.5 0 0 1 8 4z"/>
        </svg>
        New Post
      </Button>

      <Modal show={showPostModal} onHide={() => setShowPostModal(false)} centered>
        <Modal.Header closeButton className="border-0 pb-0">
          <Modal.Title className="fw-bold">Create New Post</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form onSubmit={handlePostSubmit}>
            <Form.Group className="mb-3">
              <Form.Control 
                as="textarea" 
                rows={4} 
                placeholder="What's happening on campus?"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                maxLength={280}
                required
                className="border-0 shadow-none px-0 bg-transparent"
                style={{ resize: 'none', fontSize: '1.1rem' }}
              />
            </Form.Group>
            
            <div className="d-flex justify-content-between align-items-center border-top pt-3">
              <div className="d-flex align-items-center gap-3">
                <Form.Group>
                  <Form.Label htmlFor="image-upload" className="mb-0 text-primary" style={{ cursor: 'pointer' }}>
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="currentColor" viewBox="0 0 16 16">
                      <path d="M4.502 9a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z"/>
                      <path d="M14.002 13a2 2 0 0 1-2 2h-10a2 2 0 0 1-2-2V5A2 2 0 0 1 2 3a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v8zM14 2H4a1 1 0 0 0-1 1h9.002a2 2 0 0 1 2 2v7A1 1 0 0 0 15 11V3a1 1 0 0 0-1-1zM2.002 4a1 1 0 0 0-1 1v8l2.646-2.354a.5.5 0 0 1 .63-.062l2.66 1.773 3.71-3.71a.5.5 0 0 1 .577-.094l1.777 1.947V5a1 1 0 0 0-1-1h-10z"/>
                    </svg>
                  </Form.Label>
                  <Form.Control 
                    type="file" 
                    id="image-upload"
                    className="d-none"
                    accept="image/*"
                    onChange={(e) => setImage(e.target.files[0])}
                  />
                </Form.Group>
                
                <Form.Check 
                  type="switch"
                  id="privacy-switch"
                  label="Followers Only"
                  checked={isFollowerOnly}
                  onChange={(e) => setIsFollowerOnly(e.target.checked)}
                  className="text-muted small mb-0"
                />
              </div>
              
              <Button 
                variant="primary" 
                type="submit" 
                disabled={isSubmitting || !content.trim()}
                style={{ borderRadius: '20px', padding: '6px 20px' }}
              >
                {isSubmitting ? 'Posting...' : 'Post'}
              </Button>
            </div>
          </Form>
        </Modal.Body>
      </Modal>
    </Container>
  );
}
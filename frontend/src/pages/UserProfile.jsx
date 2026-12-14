import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Container, Card, Image, Button, Spinner, Alert, Form, Nav, Modal, ListGroup } from 'react-bootstrap';
import PostCard from '../components/PostCard';

export default function UserProfile() {
  const { username } = useParams();
  const navigate = useNavigate();
  const currentUsername = localStorage.getItem('username');
  const currentUserId = parseInt(localStorage.getItem('userId'));
  const token = localStorage.getItem('token');
  
  const isOwnProfile = username === currentUsername;

  const [profile, setProfile] = useState(null);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isFollowing, setIsFollowing] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({ display_name: '', bio: '' });
  const [newImage, setNewImage] = useState(null);

  // Follower/Following Modal State
  const [showFollowModal, setShowFollowModal] = useState(false);
  const [followModalType, setFollowModalType] = useState(''); // 'followers' or 'following'
  const [followList, setFollowList] = useState([]);

  const fetchProfileData = async () => {
    try {
      const profileRes = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/users/${username}`);
      const profileData = await profileRes.json();
      if (!profileRes.ok) throw new Error(profileData.error || 'Profile not found');

      const postsRes = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/posts/user/${username}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const postsData = await postsRes.json();

      if (!isOwnProfile) {
        const followersRes = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/follows/${profileData.id}/followers`);
        const followersData = await followersRes.json();
        const followingCheck = followersData.some(follower => follower.id === currentUserId);
        setIsFollowing(followingCheck);
      }

      setProfile(profileData);
      setPosts(postsData);
      setEditForm({ display_name: profileData.display_name, bio: profileData.bio || '' });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfileData();
  }, [username]);

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    try {
      await fetch('${import.meta.env.VITE_API_BASE_URL}/api/users/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(editForm)
      });

      if (newImage) {
        const formData = new FormData();
        formData.append('image', newImage);
        await fetch('${import.meta.env.VITE_API_BASE_URL}/api/users/profile/image', {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${token}` },
          body: formData
        });
      }

      setIsEditing(false);
      setNewImage(null);
      fetchProfileData(); 
    } catch (err) {
      alert('Failed to update profile');
    }
  };

  const toggleFollow = async () => {
    try {
      const method = isFollowing ? 'DELETE' : 'POST';
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/follows/${profile.id}`, {
        method: method,
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        setIsFollowing(!isFollowing);
        fetchProfileData(); 
      }
    } catch (err) {
      alert('Failed to update follow status');
    }
  };

  const handleShowFollows = async (type) => {
    setFollowModalType(type);
    setShowFollowModal(true);
    try {
      const res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/follows/${profile.id}/${type}`);
      const data = await res.json();
      setFollowList(data);
    } catch (err) {
      console.error(`Failed to fetch ${type}`);
    }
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
  if (error) return <Container className="mt-5"><Alert variant="danger">{error}</Alert></Container>;

  const fallbackColor = getPastelColor(profile.display_name);

  return (
    <Container className="p-0 pb-5 mb-5" style={{ maxWidth: '600px' }}>
      
      <div 
        className="position-relative d-flex align-items-center px-3 overflow-hidden" 
        style={{ height: '140px', backgroundColor: profile.profile_image_url ? '#1a1a1a' : fallbackColor, borderTopLeftRadius: '12px', borderTopRightRadius: '12px' }}
      >
        {profile.profile_image_url && (
          <div 
            className="position-absolute w-100 h-100"
            style={{ top: 0, left: 0, backgroundImage: `url(${import.meta.env.VITE_API_BASE_URL}${profile.profile_image_url})`, backgroundSize: 'cover', backgroundPosition: 'center', filter: 'brightness(0.6)', zIndex: 0 }}
          />
        )}
        
        <Button 
          variant="link" 
          className="text-white p-0 rounded-circle d-flex align-items-center justify-content-center"
          style={{ width: '36px', height: '36px', backgroundColor: 'rgba(0,0,0,0.4)', position: 'absolute', top: '16px', left: '16px', zIndex: 1 }}
          onClick={() => navigate(-1)}
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="currentColor" viewBox="0 0 16 16">
            <path fillRule="evenodd" d="M11.354 1.646a.5.5 0 0 1 0 .708L5.707 8l5.647 5.646a.5.5 0 0 1-.708.708l-6-6a.5.5 0 0 1 0-.708l6-6a.5.5 0 0 1 .708 0z"/>
          </svg>
        </Button>
      </div>

      <Card className="shadow-sm border-0" style={{ borderTopLeftRadius: 0, borderTopRightRadius: 0 }}>
        <Card.Body className="px-4 pt-0">
          <div className="d-flex justify-content-between align-items-start mb-3">
            <div className="position-relative" style={{ marginTop: '-45px', border: '4px solid var(--bs-tertiary-bg)', borderRadius: '50%', backgroundColor: 'var(--bs-tertiary-bg)', zIndex: 2 }}>
              {profile.profile_image_url ? (
                <Image src={`${import.meta.env.VITE_API_BASE_URL}${profile.profile_image_url}`} roundedCircle width={90} height={90} style={{ objectFit: 'cover' }} />
              ) : (
                <div className="d-flex align-items-center justify-content-center rounded-circle theme-text fw-bold shadow-sm" style={{ width: '90px', height: '90px', backgroundColor: fallbackColor, fontSize: '2rem' }}>
                  {getInitials(profile.display_name)}
                </div>
              )}
            </div>

            <div className="mt-3">
              {isOwnProfile && !isEditing ? (
                <Button variant="outline-primary" style={{ borderRadius: '20px', fontWeight: 'bold' }} onClick={() => setIsEditing(true)}>
                  Edit Details
                </Button>
              ) : !isOwnProfile ? (
                <Button variant={isFollowing ? "outline-secondary" : "primary"} style={{ borderRadius: '20px', fontWeight: 'bold' }} onClick={toggleFollow}>
                  {isFollowing ? 'Unfollow' : 'Follow'}
                </Button>
              ) : null}
            </div>
          </div>

          <h4 className="fw-bold mb-0 theme-text">{profile.display_name}</h4>
          <p className="theme-muted mb-3">@{profile.username}</p>
          <p className="theme-text" style={{ fontSize: '0.95rem' }}>{profile.bio || 'No bio yet.'}</p>
          
          <div className="d-flex gap-3 mb-3" style={{ fontSize: '0.95rem' }}>
            <div onClick={() => handleShowFollows('following')} style={{ cursor: 'pointer' }}>
              <strong className="theme-text">{profile.following_count || 0}</strong> <span className="theme-muted">Following</span>
            </div>
            <div onClick={() => handleShowFollows('followers')} style={{ cursor: 'pointer' }}>
              <strong className="theme-text">{profile.followers_count || 0}</strong> <span className="theme-muted">Followers</span>
            </div>
          </div>

          {isEditing && (
            <Form onSubmit={handleEditSubmit} className="text-start mt-4 p-3 border rounded" style={{ backgroundColor: 'var(--bs-tertiary-bg)' }}>
              <h6 className="fw-bold mb-3 theme-text">Edit Profile Info</h6>
              <Form.Group className="mb-2">
                <Form.Label className="small fw-bold theme-text">Display Name</Form.Label>
                <Form.Control type="text" value={editForm.display_name} onChange={(e) => setEditForm({...editForm, display_name: e.target.value})} required className="bg-transparent theme-text" />
              </Form.Group>
              <Form.Group className="mb-2">
                <Form.Label className="small fw-bold theme-text">Bio</Form.Label>
                <Form.Control as="textarea" rows={2} value={editForm.bio} onChange={(e) => setEditForm({...editForm, bio: e.target.value})} maxLength={160} className="bg-transparent theme-text" />
              </Form.Group>
              <Form.Group className="mb-3">
                <Form.Label className="small fw-bold theme-text">Profile Picture</Form.Label>
                <Form.Control type="file" accept="image/*" onChange={(e) => setNewImage(e.target.files[0])} className="bg-transparent theme-text" />
              </Form.Group>
              <Button variant="primary" type="submit" className="me-2 rounded-pill px-4">Save</Button>
              <Button variant="secondary" onClick={() => setIsEditing(false)} className="rounded-pill px-4">Cancel</Button>
            </Form>
          )}

        </Card.Body>
        <div className="px-3 mt-2" style={{ borderBottom: '1px solid var(--bs-border-color)' }}>
          <Nav variant="underline" defaultActiveKey="posts">
            <Nav.Item>
              <Nav.Link eventKey="posts" className="fw-bold theme-text px-1 pb-2">Posts</Nav.Link>
            </Nav.Item>
          </Nav>
        </div>
      </Card>

      <div className="mt-3">
        {posts.length === 0 ? (
          <p className="theme-muted text-center mt-5">@{profile.username} hasn't posted anything yet.</p>
        ) : (
          posts.map(post => <PostCard key={post.id} post={post} />)
        )}
      </div>

      <Modal show={showFollowModal} onHide={() => setShowFollowModal(false)} centered>
        <Modal.Header closeButton className="border-0 pb-0">
          <Modal.Title className="fw-bold theme-text text-capitalize">{followModalType}</Modal.Title>
        </Modal.Header>
        <Modal.Body style={{ maxHeight: '400px', overflowY: 'auto' }}>
          <ListGroup variant="flush">
            {followList.length > 0 ? followList.map(user => {
              const fallbackColor = getPastelColor(user.display_name);
              return (
                <ListGroup.Item key={user.id} action as={Link} to={`/profile/${user.username}`} onClick={() => setShowFollowModal(false)} className="d-flex align-items-center py-2 bg-transparent border-0">
                  {user.profile_image_url ? (
                    <Image src={`${import.meta.env.VITE_API_BASE_URL}${user.profile_image_url}`} roundedCircle width={40} height={40} className="me-3 shadow-sm" style={{ objectFit: 'cover' }} />
                  ) : (
                    <div className="d-flex align-items-center justify-content-center rounded-circle theme-text fw-bold shadow-sm me-3" style={{ width: '40px', height: '40px', backgroundColor: fallbackColor, fontSize: '1rem' }}>
                      {getInitials(user.display_name)}
                    </div>
                  )}
                  <div>
                    <div className="fw-bold theme-text small">{user.display_name}</div>
                    <div className="theme-muted small">@{user.username}</div>
                  </div>
                </ListGroup.Item>
              );
            }) : (
              <p className="theme-muted text-center small mt-3">No {followModalType} found.</p>
            )}
          </ListGroup>
        </Modal.Body>
      </Modal>
    </Container>
  );
}
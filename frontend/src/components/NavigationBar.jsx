import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Navbar, Nav, Container, Form, InputGroup, Image, ListGroup, Button } from 'react-bootstrap';
import { useTheme } from '../context/ThemeContext';

export default function NavigationBar() {
  const navigate = useNavigate();
  const username = localStorage.getItem('username');
  const { theme, toggleTheme } = useTheme();
  
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const searchContainerRef = useRef(null);

  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      setShowDropdown(false);
      return;
    }

    const delayDebounceFn = setTimeout(async () => {
      try {
        const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/users/search/query?q=${encodeURIComponent(query.trim())}`);
        if (response.ok) {
          const data = await response.json();
          setResults(data);
          setShowDropdown(true);
        }
      } catch (err) {
        console.error('Search error:', err);
      }
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [query]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelectUser = (userUsername) => {
    setQuery('');
    setShowDropdown(false);
    navigate(`/profile/${userUsername}`);
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('userId');
    localStorage.removeItem('username');
    window.location.href = '/login';
  };

  return (
    <Navbar bg={theme === 'dark' ? 'dark' : 'light'} variant={theme === 'dark' ? 'dark' : 'light'} expand="lg" className="mb-4 shadow-sm border-bottom">
      <Container>
        <Navbar.Brand as={Link} to="/" className="fw-bold" style={{ color: 'var(--bs-primary)' }}>
          Echo
        </Navbar.Brand>
        <Navbar.Toggle aria-controls="basic-navbar-nav" />
        <Navbar.Collapse id="basic-navbar-nav">
          <Nav className="me-auto mb-2 mb-lg-0">
            <Nav.Link as={Link} to="/">Campus Feed</Nav.Link>
          </Nav>

          <div className="position-relative me-lg-3 my-2 my-lg-0 w-100" ref={searchContainerRef} style={{ maxWidth: '300px' }}>
            <InputGroup size="sm">
              <Form.Control
                type="search"
                placeholder="Search students..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onFocus={() => query.trim() && setShowDropdown(true)}
                className={theme === 'dark' ? 'bg-dark text-light border-secondary' : ''}
              />
            </InputGroup>

            {showDropdown && (
              <ListGroup 
                className="position-absolute w-100 shadow mt-1" 
                style={{ zIndex: 1050, maxHeight: '320px', overflowY: 'auto' }}
              >
                {results.length > 0 ? (
                  results.map((user) => (
                    <ListGroup.Item
                      key={user.id}
                      action
                      onClick={() => handleSelectUser(user.username)}
                      className="d-flex align-items-center py-2"
                    >
                      <Image
                        src={user.profile_image_url ? `${import.meta.env.VITE_API_BASE_URL}${user.profile_image_url}` : 'https://via.placeholder.com/40'}
                        roundedCircle
                        width={35}
                        height={35}
                        className="me-2"
                        style={{ objectFit: 'cover' }}
                      />
                      <div className="overflow-hidden">
                        <div className="fw-bold text-truncate small">{user.display_name}</div>
                        <div className="text-muted small text-truncate">@{user.username}</div>
                      </div>
                    </ListGroup.Item>
                  ))
                ) : (
                  <ListGroup.Item className="text-muted small text-center py-2">
                    No students found
                  </ListGroup.Item>
                )}
              </ListGroup>
            )}
          </div>

          <Nav className="align-items-start align-items-lg-center mt-2 mt-lg-0 gap-3">
            
            {/* New Pill Toggle Switch */}
            <div className="theme-toggle-wrapper" onClick={toggleTheme} title="Toggle Theme">
              <div className="theme-toggle">
                <svg xmlns="http://www.w3.org/2000/svg" fill="currentColor" className="theme-toggle-icon sun" viewBox="0 0 16 16">
                  <path d="M8 11a3 3 0 1 1 0-6 3 3 0 0 1 0 6zm0 1a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM8 0a.5.5 0 0 1 .5.5v2a.5.5 0 0 1-1 0v-2A.5.5 0 0 1 8 0zm0 13a.5.5 0 0 1 .5.5v2a.5.5 0 0 1-1 0v-2A.5.5 0 0 1 8 13zm8-5a.5.5 0 0 1-.5.5h-2a.5.5 0 0 1 0-1h2a.5.5 0 0 1 .5.5zM3 8a.5.5 0 0 1-.5.5h-2a.5.5 0 0 1 0-1h2A.5.5 0 0 1 3 8zm10.657-5.657a.5.5 0 0 1 0 .707l-1.414 1.415a.5.5 0 1 1-.707-.708l1.414-1.414a.5.5 0 0 1 .707 0zm-9.193 9.193a.5.5 0 0 1 0 .707L3.05 13.657a.5.5 0 0 1-.707-.707l1.414-1.414a.5.5 0 0 1 .707 0zm9.193 2.121a.5.5 0 0 1-.707 0l-1.414-1.414a.5.5 0 0 1 .707-.707l1.414 1.414a.5.5 0 0 1 0 .707zM4.464 4.465a.5.5 0 0 1-.707 0L2.343 3.05a.5.5 0 1 1 .707-.707l1.414 1.414a.5.5 0 0 1 0 .708z"/>
                </svg>
                <svg xmlns="http://www.w3.org/2000/svg" fill="currentColor" className="theme-toggle-icon moon" viewBox="0 0 16 16">
                  <path d="M6 .278a.768.768 0 0 1 .08.858 7.208 7.208 0 0 0-.878 3.46c0 4.021 3.278 7.277 7.318 7.277.527 0 1.04-.055 1.533-.16a.787.787 0 0 1 .81.316.733.733 0 0 1-.031.893A8.349 8.349 0 0 1 8.344 16C3.734 16 0 12.286 0 7.71 0 4.266 2.114 1.312 5.124.06A.752.752 0 0 1 6 .278z"/>
                </svg>
                <div className="theme-toggle-circle"></div>
              </div>
            </div>

            <Nav.Link as={Link} to={`/profile/${username}`}>
              @{username}
            </Nav.Link>
            <Button variant="danger" size="sm" onClick={handleLogout} className="w-100 w-lg-auto text-start text-lg-center">
              Logout
            </Button>
          </Nav>
        </Navbar.Collapse>
      </Container>
    </Navbar>
  );
} 
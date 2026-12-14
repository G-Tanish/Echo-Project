import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Container, Card, Form, Button, Alert } from 'react-bootstrap';

export default function Register() {
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [formData, setFormData] = useState({
    email: '',
    username: '',
    display_name: '',
    password: ''
  });

  const [isOtpPhase, setIsOtpPhase] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [registeredEmail, setRegisteredEmail] = useState('');
  
  // Timer State
  const [timer, setTimer] = useState(60);

  // Handle the 60-second countdown
  useEffect(() => {
    let interval;
    if (isOtpPhase && timer > 0) {
      interval = setInterval(() => {
        setTimer((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isOtpPhase, timer]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleRegisterSubmit = async (e) => {
    if (e) e.preventDefault();
    setError('');
    setSuccessMsg('');

    try {
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });

      const data = await response.json();

      if (!response.ok) throw new Error(data.error || 'Registration failed');

      setRegisteredEmail(data.email);
      setSuccessMsg(data.message);
      setIsOtpPhase(true);
      setTimer(60); // Reset timer on successful dispatch
    } catch (err) {
      setError(err.message);
    }
  };

  const handleOtpSubmit = async (e) => {
    e.preventDefault();
    setError('');

    try {
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/auth/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: registeredEmail, otp_code: otpCode })
      });

      const data = await response.json();

      if (!response.ok) throw new Error(data.error || 'Verification failed');

      navigate('/login');
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <Container className="d-flex align-items-center justify-content-center" style={{ minHeight: '80vh' }}>
      <Card style={{ width: '400px' }} className="shadow-sm">
        <Card.Body>
          <h2 className="text-center mb-4">{isOtpPhase ? 'Verify Email' : 'Join Echo'}</h2>
          {error && <Alert variant="danger">{error}</Alert>}
          {successMsg && <Alert variant="success">{successMsg}</Alert>}

          {!isOtpPhase ? (
            <>
              <Form onSubmit={handleRegisterSubmit}>
                <Form.Group className="mb-3">
                  <Form.Label>Email address</Form.Label>
                  <Form.Control type="email" name="email" required value={formData.email} onChange={handleChange} />
                </Form.Group>
                <Form.Group className="mb-3">
                  <Form.Label>Username</Form.Label>
                  <Form.Control type="text" name="username" required value={formData.username} onChange={handleChange} />
                </Form.Group>
                <Form.Group className="mb-3">
                  <Form.Label>Display Name</Form.Label>
                  <Form.Control type="text" name="display_name" required value={formData.display_name} onChange={handleChange} />
                </Form.Group>
                <Form.Group className="mb-4">
                  <Form.Label>Password</Form.Label>
                  <Form.Control type="password" name="password" required value={formData.password} onChange={handleChange} />
                </Form.Group>
                <Button variant="primary" type="submit" className="w-100 mb-3">Sign Up</Button>
              </Form>
              <div className="text-center">
                Already have an account? <Link to="/login">Log In</Link>
              </div>
            </>
          ) : (
            <Form onSubmit={handleOtpSubmit}>
              <Form.Group className="mb-4">
                <Form.Label className="text-center w-100">6-Digit Verification Code</Form.Label>
                <Form.Control
                  type="text"
                  maxLength="6"
                  required
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  placeholder="123456"
                  className="text-center fw-bold fs-4 tracking-widest"
                />
              </Form.Group>
              <Button variant="success" type="submit" className="w-100 mb-3">
                Verify & Continue
              </Button>
              
              <div className="text-center text-muted small mt-3">
                {timer > 0 ? (
                  `Please wait ${timer}s before requesting a new code.`
                ) : (
                  <span>
                    Didn't receive it? <Button variant="link" className="p-0 text-decoration-none" onClick={() => handleRegisterSubmit()}>Resend Code</Button>
                  </span>
                )}
              </div>
            </Form>
          )}
        </Card.Body>
      </Card>
    </Container>
  );
}
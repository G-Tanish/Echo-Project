import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Container, Card, Form, Button, Alert } from 'react-bootstrap';

export default function ForgotPassword() {
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [isOtpPhase, setIsOtpPhase] = useState(false);
  
  const [email, setEmail] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [newPassword, setNewPassword] = useState('');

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

  const handleRequestOtp = async (e) => {
    if (e) e.preventDefault();
    setError('');
    
    try {
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      const data = await response.json();
      
      if (!response.ok) throw new Error(data.error);
      
      setSuccessMsg(data.message);
      setIsOtpPhase(true);
      setTimer(60); // Reset timer on successful dispatch
    } catch (err) {
      setError(err.message);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError('');
    
    try {
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/auth/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, otp_code: otpCode, new_password: newPassword })
      });
      const data = await response.json();
      
      if (!response.ok) throw new Error(data.error);
      
      navigate('/login');
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <Container className="d-flex align-items-center justify-content-center" style={{ minHeight: '80vh' }}>
      <Card style={{ width: '400px' }} className="shadow-sm">
        <Card.Body>
          <h2 className="text-center mb-4">Reset Password</h2>
          {error && <Alert variant="danger">{error}</Alert>}
          {successMsg && <Alert variant="success">{successMsg}</Alert>}

          {!isOtpPhase ? (
            <Form onSubmit={handleRequestOtp}>
              <Form.Group className="mb-4">
                <Form.Label>Email address</Form.Label>
                <Form.Control type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
              </Form.Group>
              <Button variant="primary" type="submit" className="w-100 mb-3">Send Reset Code</Button>
            </Form>
          ) : (
            <Form onSubmit={handleResetPassword}>
              <Form.Group className="mb-3">
                <Form.Label>6-Digit Code</Form.Label>
                <Form.Control type="text" maxLength="6" required value={otpCode} onChange={(e) => setOtpCode(e.target.value)} />
              </Form.Group>
              <Form.Group className="mb-4">
                <Form.Label>New Password</Form.Label>
                <Form.Control type="password" required value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
              </Form.Group>
              <Button variant="success" type="submit" className="w-100 mb-3">Set New Password</Button>
              
              <div className="text-center text-muted small mt-3">
                {timer > 0 ? (
                  `Please wait ${timer}s before requesting a new code.`
                ) : (
                  <span>
                    Didn't receive it? <Button variant="link" className="p-0 text-decoration-none" onClick={() => handleRequestOtp()}>Resend Code</Button>
                  </span>
                )}
              </div>
            </Form>
          )}
          <div className="text-center mt-3">
            Remembered your password? <Link to="/login">Log In</Link>
          </div>
        </Card.Body>
      </Card>
    </Container>
  );
}
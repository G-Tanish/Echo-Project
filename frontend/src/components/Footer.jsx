import { Container } from 'react-bootstrap';

export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="py-4 mt-5" style={{ borderTop: '1px solid var(--bs-border-color)' }}>
      <Container className="text-center">
        <p className="theme-muted small mb-2">
          © {currentYear} Echo Campus Social Platform. All rights reserved.
        </p>
        {/* <div className="d-flex justify-content-center gap-3 small">
          <a href="#" className="text-decoration-none theme-muted hover-primary">About</a>
          <a href="#" className="text-decoration-none theme-muted hover-primary">Privacy Policy</a>
          <a href="#" className="text-decoration-none theme-muted hover-primary">Terms of Service</a>
          <a href="#" className="text-decoration-none theme-muted hover-primary">Help Center</a>
        </div> */}
      </Container>
    </footer>
  );
}
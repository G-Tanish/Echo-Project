import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import 'bootstrap/dist/css/bootstrap.min.css';
import './custom.css';

import { ThemeProvider } from './context/ThemeContext';
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import CampusFeed from './pages/CampusFeed';
import UserProfile from './pages/UserProfile';
import NavigationBar from './components/NavigationBar';
import Footer from './components/Footer';

function App() {
  const token = localStorage.getItem('token');
  const isAuthenticated = !!token;

  return (
    <ThemeProvider>
      <Router>
        {/* Flexbox wrapper forces the footer to the bottom of the viewport */}
        <div className="d-flex flex-column min-vh-100">
          {isAuthenticated && <NavigationBar />}
          
          {/* flex-grow-1 expands to fill available space above the footer */}
          <div className="container mt-4 flex-grow-1">
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route 
                path="/" 
                element={isAuthenticated ? <CampusFeed /> : <Navigate to="/login" />} 
              />
              <Route 
                path="/profile/:username" 
                element={isAuthenticated ? <UserProfile /> : <Navigate to="/login" />} 
              />
            </Routes>
          </div>

          <Footer />
        </div>
      </Router>
    </ThemeProvider>
  );
}

export default App;
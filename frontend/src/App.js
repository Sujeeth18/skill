import React, { useState, useEffect } from "react";
import { BrowserRouter as Router, Routes, Route, Link, Navigate } from "react-router-dom";
import StudentModule from "./StudentModule";
import AdminModule from "./AdminModule";
import LoginRegister from "./LoginRegister";
import "./App.css";

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check if user is logged in (from localStorage)
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch (error) {
        console.error("Error parsing user:", error);
        localStorage.removeItem("user");
      }
    }
    setLoading(false);
  }, []);

  const handleLogin = (userData) => {
    setUser(userData);
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem("user");
  };

  if (loading) {
    return <div className="loading-screen">Loading...</div>;
  }

  if (!user) {
    return <LoginRegister onLogin={handleLogin} />;
  }

  return (
    <Router>
      <div className="app-container">
        <nav className="navbar">
          <div className="navbar-left">
            <h1 className="app-title">🏢 HostelOps - Complaint Management System</h1>
          </div>
          <div className="navbar-right">
            {user.role === "admin" ? (
              <>
                <Link to="/admin" className="nav-link">
                  Admin Dashboard
                </Link>
              </>
            ) : (
              <>
                <Link to="/" className="nav-link">
                  Student Portal
                </Link>
              </>
            )}
            <span className="user-info">
              👤 {user.username} ({user.role})
            </span>
            <button onClick={handleLogout} className="logout-btn">
              Logout
            </button>
          </div>
        </nav>

        <Routes>
          {user.role === "admin" ? (
            <>
              <Route path="/admin" element={<AdminModule />} />
              <Route path="*" element={<Navigate to="/admin" />} />
            </>
          ) : (
            <>
              <Route path="/" element={<StudentModule />} />
              <Route path="*" element={<Navigate to="/" />} />
            </>
          )}
        </Routes>

        <footer className="footer">
          <p>&copy; 2026 HostelOps - Smart Hostel Management | Milestone Project</p>
        </footer>
      </div>
    </Router>
  );
}

export default App;
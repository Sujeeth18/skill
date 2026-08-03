import React, { useState } from "react";

console.log("LOGINREGISTER LOADED");

function LoginRegister({ onLogin }) {
  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("student");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [serverMessage, setServerMessage] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    // Validation
    if (!username.trim() || !password.trim()) {
      setError("Please fill in all fields");
      return;
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters");
      return;
    }

    setLoading(true);

    try {
      setServerMessage("");
      const endpoint = isLogin ? "/api/login" : "/api/register";
      const payload = isLogin
        ? { username, password }
        : { username, password, role };
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (response.ok) {
       const data = await response.json();
console.log("LOGIN RESPONSE:", data);
console.log("TOKEN:", data.token);
localStorage.setItem("token", data.token);
console.log("TOKEN SAVED:", localStorage.getItem("token"));
const loggedInUser = data.user || { username, role };

localStorage.setItem("user", JSON.stringify(loggedInUser));
        setServerMessage(`Logged in as ${loggedInUser.role}`);
        if (isLogin && loggedInUser.role !== role) {
          setServerMessage(
            `Server returned role '${loggedInUser.role}'. If you expected '${role}', please ensure you registered with that role.`
          );
        }
        onLogin(loggedInUser);
      } else {
        let errMsg = isLogin ? "Invalid credentials" : "Registration failed";
        try {
          const errData = await response.json();
          errMsg = errData.error || errData.message || JSON.stringify(errData) || errMsg;
        } catch (e) {
          const txt = await response.text().catch(() => null);
          if (txt) errMsg = txt;
        }
        setServerMessage("");
        setError(errMsg);
      }
    } catch (error) {
      console.error("Error:", error);
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      <div className="login-box">
        <div className="login-header">
          <h1>🏢 SAHYADRI</h1>
          <p>Complaint & Maintenance Management</p>
        </div>

        <div className="login-tabs">
          <button
            className={`tab ${isLogin ? "active" : ""}`}
            onClick={() => {
              setIsLogin(true);
              setError("");
            }}
          >
            Login
          </button>
          <button
            className={`tab ${!isLogin ? "active" : ""}`}
            onClick={() => {
              setIsLogin(false);
              setError("");
            }}
          >
            Register
          </button>
        </div>

        <form onSubmit={handleSubmit} className="login-form">
          {error && <div className="error-message">{error}</div>}

          <div className="form-group">
            <label htmlFor="username">Username</label>
            <input
              id="username"
              type="text"
              placeholder="Enter your username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              disabled={loading}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={loading}
              required
            />
          </div>

          {!isLogin && (
            <div className="form-group">
              <label htmlFor="role">Role</label>
              <select
                id="role"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                disabled={loading}
              >
                <option value="student">Student</option>
                <option value="admin">Admin</option>
              </select>
              <small className="role-note">Select your role for registration.</small>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="submit-btn"
          >
            {loading
              ? isLogin
                ? "Logging in..."
                : "Registering..."
              : isLogin
              ? "Login"
              : "Register"}
          </button>
        </form>

        <div className="login-footer">
          {serverMessage && <div className="server-message">{serverMessage}</div>}
          <p className="demo-info">
            {isLogin ? (
              <>Demo: Use the role dropdown if you need admin access for demos.</>
            ) : (
              <>Select your role before registering</>
            )}
          </p>
        </div>
      </div>
    </div>
  );
}

export default LoginRegister;

import React, { useState, useEffect } from "react";

function StudentModule() {
  const [complaints, setComplaints] = useState([]);
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState("Low");
  const [loading, setLoading] = useState(false);

  const fetchComplaints = async () => {
    try {
      const res = await fetch("/api/complaints");
      const data = await res.json();
      setComplaints(data);
    } catch (error) {
      console.error("Error fetching complaints:", error);
    }
  };

  useEffect(() => {
    fetchComplaints();
  }, []);

  const submitComplaint = async (e) => {
    e.preventDefault();
    if (!category.trim() || !description.trim()) {
      alert("Please fill all fields");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/complaints", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ category, description, priority }),
      });

      if (res.ok) {
        setCategory("");
        setDescription("");
        setPriority("Low");
        await fetchComplaints();
        alert("Complaint submitted successfully!");
      } else {
        alert("Error submitting complaint");
      }
    } catch (error) {
      console.error("Error submitting complaint:", error);
      alert("Error submitting complaint");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="module-container">
      <h1>📋 Student - Complaint Management</h1>

      <div className="card">
        <h2>Submit a Complaint</h2>
        <form onSubmit={submitComplaint} className="form">
          <div className="form-group">
            <label>Category *</label>
            <input
              type="text"
              placeholder="e.g., Plumbing, Electrical, Cleanliness"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label>Description *</label>
            <textarea
              placeholder="Describe your complaint in detail"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
              rows="4"
            />
          </div>

          <div className="form-group">
            <label>Priority *</label>
            <select value={priority} onChange={(e) => setPriority(e.target.value)}>
              <option>Low</option>
              <option>Medium</option>
              <option>High</option>
            </select>
          </div>

          <button type="submit" disabled={loading} className="btn btn-primary">
            {loading ? "Submitting..." : "Submit Complaint"}
          </button>
        </form>
      </div>

      <div className="card">
        <h2>Your Complaints</h2>
        {complaints.length === 0 ? (
          <p className="no-data">No complaints submitted yet.</p>
        ) : (
          <div className="complaints-list">
            {complaints.map((complaint) => (
              <div key={complaint.id} className="complaint-item">
                <div className="complaint-header">
                  <strong className="category">{complaint.category}</strong>
                  <span className={`badge badge-${complaint.priority.toLowerCase()}`}>
                    {complaint.priority}
                  </span>
                </div>
                <p className="description">{complaint.description}</p>
                <div className="complaint-footer">
                  <span className={`status status-${complaint.status}`}>
                    {complaint.status.toUpperCase()}
                  </span>
                  <span className="date">
                    {new Date(complaint.createdAt).toLocaleDateString()}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default StudentModule;

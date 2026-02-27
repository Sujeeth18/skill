import React, { useState, useEffect } from "react";

function AdminModule() {
  const [filteredComplaints, setFilteredComplaints] = useState([]);
  const [categoryFilter, setCategoryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [categories, setCategories] = useState([]);

  const fetchComplaints = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (categoryFilter) params.append("category", categoryFilter);
      if (statusFilter) params.append("status", statusFilter);

      const url = `/api/complaints${params.toString() ? "?" + params.toString() : ""}`;
      const res = await fetch(url);
      const data = await res.json();
      setFilteredComplaints(data);

      // Extract unique categories
      const uniqueCategories = [...new Set(data.map((c) => c.category))];
      setCategories(uniqueCategories);
    } catch (error) {
      console.error("Error fetching complaints:", error);
      alert("Error fetching complaints");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchComplaints();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [categoryFilter, statusFilter]);

  const updateComplaintStatus = async (id, newStatus) => {
    setUpdatingId(id);
    try {
      const res = await fetch(`/api/complaints/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });

      if (res.ok) {
        const updated = await res.json();
        setFilteredComplaints((prev) =>
          prev.map((c) => (c.id === id ? updated : c))
        );
        alert("Status updated successfully!");
      } else {
        alert("Error updating status");
      }
    } catch (error) {
      console.error("Error updating complaint:", error);
      alert("Error updating complaint");
    } finally {
      setUpdatingId(null);
    }
  };

  const clearFilters = () => {
    setCategoryFilter("");
    setStatusFilter("");
  };

  const getStatusColor = (status) => {
    switch (status.toLowerCase()) {
      case "pending":
        return "status-pending";
      case "in-progress":
        return "status-inprogress";
      case "resolved":
        return "status-resolved";
      default:
        return "status-pending";
    }
  };

  return (
    <div className="module-container">
      <h1>🔧 Admin - Complaint Management Dashboard</h1>

      <div className="card">
        <h2>Filters</h2>
        <div className="filter-group">
          <div className="filter-input">
            <label>Category:</label>
            <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
              <option value="">All Categories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-input">
            <label>Status:</label>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="">All Status</option>
              <option value="pending">Pending</option>
              <option value="in-progress">In Progress</option>
              <option value="resolved">Resolved</option>
            </select>
          </div>

          <button onClick={clearFilters} className="btn btn-secondary">
            Clear Filters
          </button>
        </div>
      </div>

      <div className="card">
        <h2>All Complaints ({filteredComplaints.length})</h2>

        {loading ? (
          <p className="loading">Loading complaints...</p>
        ) : filteredComplaints.length === 0 ? (
          <p className="no-data">No complaints found.</p>
        ) : (
          <div className="complaints-table">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Category</th>
                  <th>Description</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredComplaints.map((complaint) => (
                  <tr key={complaint.id}>
                    <td>#{complaint.id}</td>
                    <td>{complaint.category}</td>
                    <td className="description-col">
                      {complaint.description.substring(0, 50)}...
                    </td>
                    <td>
                      <span className={`badge badge-${complaint.priority.toLowerCase()}`}>
                        {complaint.priority}
                      </span>
                    </td>
                    <td>
                      <span className={`status ${getStatusColor(complaint.status)}`}>
                        {complaint.status}
                      </span>
                    </td>
                    <td>{new Date(complaint.createdAt).toLocaleDateString()}</td>
                    <td>
                      <select
                        value={complaint.status}
                        onChange={(e) => updateComplaintStatus(complaint.id, e.target.value)}
                        disabled={updatingId === complaint.id}
                        className="status-selector"
                      >
                        <option value="pending">Pending</option>
                        <option value="in-progress">In Progress</option>
                        <option value="resolved">Resolved</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default AdminModule;

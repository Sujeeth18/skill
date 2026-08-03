import React, { useState, useEffect } from "react";

function AdminModule() {
  const [filteredComplaints, setFilteredComplaints] = useState([]);
  const [categoryFilter, setCategoryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [groupByStatus, setGroupByStatus] = useState(false);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [categories, setCategories] = useState([]);
  const [statusCounts, setStatusCounts] = useState({});


  const fetchComplaints = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (categoryFilter) params.append("category", categoryFilter);
      if (statusFilter) params.append("status", statusFilter);
      if (priorityFilter) params.append("priority", priorityFilter);
      if (dateFrom) params.append("fromDate", dateFrom);
      if (dateTo) params.append("toDate", dateTo);
      if (searchTerm) params.append("search", searchTerm);

      const token = localStorage.getItem("token");

const url = `/api/admin/complaints${params.toString() ? "?" + params.toString() : ""}`;

const res = await fetch(url, {
  headers: {
    Authorization: `Bearer ${token}`,
  },
});
      const data = await res.json().catch(() => null);
      console.log("Complaints from API:", data);

      if (!res.ok) {
        // API returned an error (e.g. invalid/expired token). Show message if available
        const msg = data && data.message ? data.message : `Error ${res.status}`;
        console.error("API error fetching complaints:", msg);
        alert(msg);
        setFilteredComplaints([]);
        setCategories([]);
        setStatusCounts({});
        return;
      }

      // Ensure we have an array before using array methods
      const complaints = Array.isArray(data) ? data : [];
      setFilteredComplaints(complaints);

      // Extract unique categories
      const uniqueCategories = [...new Set(complaints.map((c) => c.category))];
      setCategories(uniqueCategories);

      // compute status counts
      const counts = complaints.reduce((acc, c) => {
        const key = (c.status || "").toLowerCase();
        acc[key] = (acc[key] || 0) + 1;
        return acc;
      }, {});
      setStatusCounts(counts);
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
  }, [categoryFilter, statusFilter, priorityFilter, dateFrom, dateTo, searchTerm]);

  const updateComplaintStatus = async (id, newStatus) => {
    setUpdatingId(id);
    try {
      const token = localStorage.getItem("token");

const res = await fetch(`/api/complaints/${id}`, {
  method: "PATCH",
  headers: {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  },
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
    setPriorityFilter("");
    setDateFrom("");
    setDateTo("");
    setSearchTerm("");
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

          <div className="filter-input">
            <label>Priority:</label>
            <select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)}>
              <option value="">All</option>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>

          <div className="filter-input">
            <label>From:</label>
            <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} />
          </div>
          <div className="filter-input">
            <label>To:</label>
            <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} />
          </div>

          <div className="filter-input" style={{flex: '1'}}>
            <label>Search:</label>
            <input
              type="text"
              placeholder="search description"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
            />
          </div>

          <button onClick={clearFilters} className="btn btn-secondary">
            Clear Filters
          </button>
        </div>
      </div>

      <div className="card">
        <h2>All Complaints ({filteredComplaints.length})</h2>
        <div className="status-summary">
          <span className="status-card" onClick={() => setStatusFilter("")}>All ({filteredComplaints.length})</span>
          <span className="status-card" onClick={() => setStatusFilter("pending")}>Pending ({statusCounts.pending || 0})</span>
          <span className="status-card" onClick={() => setStatusFilter("in-progress")}>In Progress ({statusCounts['in-progress'] || 0})</span>
          <span className="status-card" onClick={() => setStatusFilter("resolved")}>Resolved ({statusCounts.resolved || 0})</span>
          <label style={{marginLeft:'1rem'}}>
            <input type="checkbox" checked={groupByStatus} onChange={(e) => setGroupByStatus(e.target.checked)} /> Group by status
          </label>
        </div>

        {loading ? (
          <p className="loading">Loading complaints...</p>
        ) : filteredComplaints.length === 0 ? (
          <p className="no-data">No complaints found.</p>
        ) : groupByStatus ? (
          <div className="complaints-table">
            {['pending', 'in-progress', 'resolved'].map(statusKey => (
              <React.Fragment key={statusKey}>
                <h3 style={{marginTop:'1rem'}}>{statusKey.replace('-', ' ').toUpperCase()} ({(statusCounts[statusKey]||0)})</h3>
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
                    {filteredComplaints.filter(c => c.status === statusKey).map((complaint) => (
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
                        <td>{new Date(complaint.created_at).toLocaleDateString()}</td>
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
              </React.Fragment>
            ))}
          </div>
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
                    <td>{new Date(complaint.created_at).toLocaleDateString()}</td>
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

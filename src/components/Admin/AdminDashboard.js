// src/components/Admin/AdminDashboard.jsx
import { useState, useEffect } from 'react';
import { Routes, Route, Link } from 'react-router-dom';
import { collection, query, where, getDocs, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { db } from '../../firebase/config';
import './Admin.css';

const AdminDashboard = () => {
  const [stats, setStats] = useState({
    totalTeachers: 0,
    totalStudents: 0,
    pendingApprovals: 0,
    totalAppointments: 0
  });

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      // Count teachers
      const teachersQuery = query(collection(db, 'users'), where('role', '==', 'teacher'));
      const teachersSnapshot = await getDocs(teachersQuery);
      
      // Count students
      const studentsQuery = query(collection(db, 'users'), where('role', '==', 'student'));
      const studentsSnapshot = await getDocs(studentsQuery);
      
      // Count pending approvals
      const pendingQuery = query(collection(db, 'users'), where('status', '==', 'pending'));
      const pendingSnapshot = await getDocs(pendingQuery);
      
      // Count appointments
      const appointmentsSnapshot = await getDocs(collection(db, 'appointments'));
      
      setStats({
        totalTeachers: teachersSnapshot.size,
        totalStudents: studentsSnapshot.size,
        pendingApprovals: pendingSnapshot.size,
        totalAppointments: appointmentsSnapshot.size
      });
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  return (
    <div className="admin-container">
      <div className="admin-sidebar">
        <h3>Admin Panel</h3>
        <nav>
          <Link to="/admin">Dashboard</Link>
          <Link to="/admin/teachers">Manage Teachers</Link>
          <Link to="/admin/approvals">Student Approvals</Link>
        </nav>
      </div>
      
      <div className="admin-content">
        <Routes>
          <Route path="/" element={<DashboardHome stats={stats} />} />
          <Route path="/teachers" element={<TeacherManagement onUpdate={fetchStats} />} />
          <Route path="/approvals" element={<StudentApprovals onUpdate={fetchStats} />} />
        </Routes>
      </div>
    </div>
  );
};

const DashboardHome = ({ stats }) => {
  return (
    <div className="dashboard-home">
      <h2>Admin Dashboard</h2>
      <div className="stats-grid">
        <div className="stat-card">
          <h3>{stats.totalTeachers}</h3>
          <p>Total Teachers</p>
        </div>
        <div className="stat-card">
          <h3>{stats.totalStudents}</h3>
          <p>Total Students</p>
        </div>
        <div className="stat-card">
          <h3>{stats.pendingApprovals}</h3>
          <p>Pending Approvals</p>
        </div>
        <div className="stat-card">
          <h3>{stats.totalAppointments}</h3>
          <p>Total Appointments</p>
        </div>
      </div>
    </div>
  );
};

const TeacherManagement = ({ onUpdate }) => {
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTeachers();
  }, []);

  const fetchTeachers = async () => {
    try {
      const q = query(collection(db, 'users'), where('role', '==', 'teacher'));
      const querySnapshot = await getDocs(q);
      const teachersList = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setTeachers(teachersList);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching teachers:', error);
      setLoading(false);
    }
  };

  const handleDelete = async (teacherId) => {
    if (window.confirm('Are you sure you want to delete this teacher?')) {
      try {
        await deleteDoc(doc(db, 'users', teacherId));
        fetchTeachers();
        onUpdate();
      } catch (error) {
        console.error('Error deleting teacher:', error);
      }
    }
  };

  if (loading) return <div>Loading...</div>;

  return (
    <div className="teacher-management">
      <h2>Manage Teachers</h2>
      <div className="table-container">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Department</th>
              <th>Phone</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {teachers.map(teacher => (
              <tr key={teacher.id}>
                <td>{teacher.name}</td>
                <td>{teacher.email}</td>
                <td>{teacher.department}</td>
                <td>{teacher.phone}</td>
                <td>
                  <button 
                    onClick={() => handleDelete(teacher.id)}
                    className="btn-danger"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

const StudentApprovals = ({ onUpdate }) => {
  const [pendingStudents, setPendingStudents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPendingStudents();
  }, []);

  const fetchPendingStudents = async () => {
    try {
      const q = query(
        collection(db, 'users'), 
        where('role', '==', 'student'),
        where('status', '==', 'pending')
      );
      const querySnapshot = await getDocs(q);
      const studentsList = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setPendingStudents(studentsList);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching pending students:', error);
      setLoading(false);
    }
  };

  const handleApprove = async (studentId) => {
    try {
      await updateDoc(doc(db, 'users', studentId), {
        status: 'active',
        approved: true,
        approvedAt: new Date().toISOString()
      });
      fetchPendingStudents();
      onUpdate();
      alert('Student approved successfully!');
    } catch (error) {
      console.error('Error approving student:', error);
    }
  };

  const handleReject = async (studentId) => {
    if (window.confirm('Are you sure you want to reject this student?')) {
      try {
        await deleteDoc(doc(db, 'users', studentId));
        fetchPendingStudents();
        onUpdate();
      } catch (error) {
        console.error('Error rejecting student:', error);
      }
    }
  };

  if (loading) return <div>Loading...</div>;

  return (
    <div className="student-approvals">
      <h2>Student Approvals</h2>
      {pendingStudents.length === 0 ? (
        <p>No pending approvals</p>
      ) : (
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Department</th>
                <th>Phone</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {pendingStudents.map(student => (
                <tr key={student.id}>
                  <td>{student.name}</td>
                  <td>{student.email}</td>
                  <td>{student.department}</td>
                  <td>{student.phone}</td>
                  <td>
                    <button 
                      onClick={() => handleApprove(student.id)}
                      className="btn-success"
                    >
                      Approve
                    </button>
                    <button 
                      onClick={() => handleReject(student.id)}
                      className="btn-danger"
                    >
                      Reject
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
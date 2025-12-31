// src/components/Student/StudentDashboard.jsx
import { useState, useEffect } from 'react';
import { Routes, Route, Link } from 'react-router-dom';
import { collection, query, where, getDocs, addDoc, doc, getDoc } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { useAuth } from '../../context/AuthContext';
import './Student.css';

const StudentDashboard = () => {
  const { currentUser } = useAuth();
  const [approved, setApproved] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (currentUser) {
      checkApprovalStatus();
    }
  }, [currentUser]);

  const checkApprovalStatus = async () => {
    try {
      const userDoc = await getDoc(doc(db, 'users', currentUser.uid));
      if (userDoc.exists()) {
        setApproved(userDoc.data().approved || false);
      }
      setLoading(false);
    } catch (error) {
      console.error('Error checking approval:', error);
      setLoading(false);
    }
  };

  if (loading) return <div>Loading...</div>;

  if (!approved) {
    return (
      <div className="pending-approval">
        <h2>Account Pending Approval</h2>
        <p>Your account is waiting for admin approval. Please check back later.</p>
      </div>
    );
  }

  return (
    <div className="student-container">
      <div className="student-sidebar">
        <h3>Student Panel</h3>
        <nav>
          <Link to="/student">Dashboard</Link>
          <Link to="/student/search">Search Teachers</Link>
          <Link to="/student/appointments">My Appointments</Link>
        </nav>
      </div>
      
      <div className="student-content">
        <Routes>
          <Route path="/" element={<StudentHome />} />
          <Route path="/search" element={<SearchTeachers />} />
          <Route path="/appointments" element={<MyAppointments />} />
        </Routes>
      </div>
    </div>
  );
};

const StudentHome = () => {
  const { currentUser } = useAuth();
  const [stats, setStats] = useState({
    totalAppointments: 0,
    upcomingAppointments: 0,
    pendingAppointments: 0
  });

  useEffect(() => {
    if (currentUser) {
      fetchStats();
    }
  }, [currentUser]);

  const fetchStats = async () => {
    try {
      const q = query(
        collection(db, 'appointments'),
        where('studentId', '==', currentUser.uid)
      );
      const querySnapshot = await getDocs(q);
      
      const now = new Date();
      const upcoming = querySnapshot.docs.filter(
        doc => new Date(doc.data().date) > now && doc.data().status === 'approved'
      ).length;
      
      const pending = querySnapshot.docs.filter(
        doc => doc.data().status === 'pending'
      ).length;
      
      setStats({
        totalAppointments: querySnapshot.size,
        upcomingAppointments: upcoming,
        pendingAppointments: pending
      });
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  return (
    <div className="student-home">
      <h2>Welcome, Student!</h2>
      <div className="stats-grid">
        <div className="stat-card">
          <h3>{stats.totalAppointments}</h3>
          <p>Total Appointments</p>
        </div>
        <div className="stat-card">
          <h3>{stats.upcomingAppointments}</h3>
          <p>Upcoming Appointments</p>
        </div>
        <div className="stat-card">
          <h3>{stats.pendingAppointments}</h3>
          <p>Pending Requests</p>
        </div>
      </div>
    </div>
  );
};

const SearchTeachers = () => {
  const { currentUser } = useAuth();
  const [teachers, setTeachers] = useState([]);
  const [filteredTeachers, setFilteredTeachers] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTeacher, setSelectedTeacher] = useState(null);
  const [showBooking, setShowBooking] = useState(false);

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
      setFilteredTeachers(teachersList);
    } catch (error) {
      console.error('Error fetching teachers:', error);
    }
  };

  const handleSearch = (value) => {
    setSearchTerm(value);
    const filtered = teachers.filter(teacher =>
      teacher.name.toLowerCase().includes(value.toLowerCase()) ||
      teacher.department.toLowerCase().includes(value.toLowerCase())
    );
    setFilteredTeachers(filtered);
  };

  const handleBookClick = (teacher) => {
    setSelectedTeacher(teacher);
    setShowBooking(true);
  };

  return (
    <div className="search-teachers">
      <h2>Search Teachers</h2>
      
      <div className="search-bar">
        <input
          type="text"
          placeholder="Search by name or department..."
          value={searchTerm}
          onChange={(e) => handleSearch(e.target.value)}
        />
      </div>

      {showBooking && selectedTeacher ? (
        <BookingForm 
          teacher={selectedTeacher} 
          onClose={() => {
            setShowBooking(false);
            setSelectedTeacher(null);
          }} 
        />
      ) : (
        <div className="teachers-grid">
          {filteredTeachers.map(teacher => (
            <div key={teacher.id} className="teacher-card">
              <h3>{teacher.name}</h3>
              <p><strong>Department:</strong> {teacher.department}</p>
              <p><strong>Email:</strong> {teacher.email}</p>
              <p><strong>Phone:</strong> {teacher.phone}</p>
              <button 
                onClick={() => handleBookClick(teacher)}
                className="btn-primary"
              >
                Book Appointment
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

const BookingForm = ({ teacher, onClose }) => {
  const { currentUser } = useAuth();
  const [formData, setFormData] = useState({
    date: '',
    time: '',
    purpose: '',
    message: ''
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await addDoc(collection(db, 'appointments'), {
        studentId: currentUser.uid,
        teacherId: teacher.uid,
        teacherName: teacher.name,
        ...formData,
        status: 'pending',
        createdAt: new Date().toISOString()
      });

      // Send message to teacher
      await addDoc(collection(db, 'messages'), {
        senderId: currentUser.uid,
        receiverId: teacher.uid,
        content: `New appointment request: ${formData.purpose}`,
        createdAt: new Date().toISOString()
      });

      alert('Appointment booked successfully!');
      onClose();
    } catch (error) {
      console.error('Error booking appointment:', error);
      alert('Failed to book appointment');
    }
  };

  return (
    <div className="booking-form-container">
      <button onClick={onClose} className="close-btn">← Back</button>
      <h3>Book Appointment with {teacher.name}</h3>
      
      <form onSubmit={handleSubmit} className="booking-form">
        <div className="form-group">
          <label>Date</label>
          <input
            type="date"
            value={formData.date}
            onChange={(e) => setFormData({ ...formData, date: e.target.value })}
            min={new Date().toISOString().split('T')[0]}
            required
          />
        </div>

        <div className="form-group">
          <label>Time</label>
          <input
            type="time"
            value={formData.time}
            onChange={(e) => setFormData({ ...formData, time: e.target.value })}
            required
          />
        </div>

        <div className="form-group">
          <label>Purpose</label>
          <input
            type="text"
            value={formData.purpose}
            onChange={(e) => setFormData({ ...formData, purpose: e.target.value })}
            placeholder="e.g., Academic counseling, Project discussion"
            required
          />
        </div>

        <div className="form-group">
          <label>Message</label>
          <textarea
            value={formData.message}
            onChange={(e) => setFormData({ ...formData, message: e.target.value })}
            placeholder="Additional details about the appointment..."
            rows="4"
            required
          />
        </div>

        <button type="submit" className="btn-primary">Submit Request</button>
      </form>
    </div>
  );
};

const MyAppointments = () => {
  const { currentUser } = useAuth();
  const [appointments, setAppointments] = useState([]);

  useEffect(() => {
    if (currentUser) {
      fetchAppointments();
    }
  }, [currentUser]);

  const fetchAppointments = async () => {
    try {
      const q = query(
        collection(db, 'appointments'),
        where('studentId', '==', currentUser.uid)
      );
      const querySnapshot = await getDocs(q);
      
      const appointmentsList = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      
      // Sort by date
      appointmentsList.sort((a, b) => new Date(b.date) - new Date(a.date));
      
      setAppointments(appointmentsList);
    } catch (error) {
      console.error('Error fetching appointments:', error);
    }
  };

  return (
    <div className="my-appointments">
      <h2>My Appointments</h2>
      
      {appointments.length === 0 ? (
        <p>No appointments yet</p>
      ) : (
        <div className="appointments-list">
          {appointments.map(appointment => (
            <div key={appointment.id} className="appointment-card">
              <div className="appointment-header">
                <h3>{appointment.teacherName}</h3>
                <span className={`status-badge status-${appointment.status}`}>
                  {appointment.status}
                </span>
              </div>
              
              <p><strong>Date:</strong> {new Date(appointment.date).toLocaleDateString()}</p>
              <p><strong>Time:</strong> {appointment.time}</p>
              <p><strong>Purpose:</strong> {appointment.purpose}</p>
              <p><strong>Message:</strong> {appointment.message}</p>
              
              {appointment.status === 'approved' && (
                <div className="appointment-approved">
                  ✓ Your appointment has been approved!
                </div>
              )}
              
              {appointment.status === 'rejected' && (
                <div className="appointment-rejected">
                  ✗ Your appointment request was rejected
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default StudentDashboard;
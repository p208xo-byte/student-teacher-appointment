// src/components/Teacher/TeacherDashboard.jsx
import { useState, useEffect } from 'react';
import { Routes, Route, Link } from 'react-router-dom';
import { collection, query, where, getDocs, doc, updateDoc, addDoc, deleteDoc } from 'firebase/firestore';
import { db } from '../../firebase/config';
import { useAuth } from '../../context/AuthContext';
import './Teacher.css';

const TeacherDashboard = () => {
  const { currentUser } = useAuth();
  const [stats, setStats] = useState({
    totalAppointments: 0,
    pendingRequests: 0,
    todayAppointments: 0
  });

  useEffect(() => {
    if (currentUser) {
      fetchStats();
    }
  }, [currentUser]);

  const fetchStats = async () => {
    try {
      const appointmentsQuery = query(
        collection(db, 'appointments'),
        where('teacherId', '==', currentUser.uid)
      );
      const appointmentsSnapshot = await getDocs(appointmentsQuery);
      
      const pending = appointmentsSnapshot.docs.filter(
        doc => doc.data().status === 'pending'
      ).length;
      
      const today = new Date().toDateString();
      const todayAppts = appointmentsSnapshot.docs.filter(
        doc => new Date(doc.data().date).toDateString() === today
      ).length;
      
      setStats({
        totalAppointments: appointmentsSnapshot.size,
        pendingRequests: pending,
        todayAppointments: todayAppts
      });
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  return (
    <div className="teacher-container">
      <div className="teacher-sidebar">
        <h3>Teacher Panel</h3>
        <nav>
          <Link to="/teacher">Dashboard</Link>
          <Link to="/teacher/schedule">My Schedule</Link>
          <Link to="/teacher/appointments">Appointment Requests</Link>
          <Link to="/teacher/messages">Messages</Link>
        </nav>
      </div>
      
      <div className="teacher-content">
        <Routes>
          <Route path="/" element={<TeacherHome stats={stats} />} />
          <Route path="/schedule" element={<ScheduleManagement onUpdate={fetchStats} />} />
          <Route path="/appointments" element={<AppointmentRequests onUpdate={fetchStats} />} />
          <Route path="/messages" element={<Messages />} />
        </Routes>
      </div>
    </div>
  );
};

const TeacherHome = ({ stats }) => {
  return (
    <div className="teacher-home">
      <h2>Welcome, Teacher!</h2>
      <div className="stats-grid">
        <div className="stat-card">
          <h3>{stats.totalAppointments}</h3>
          <p>Total Appointments</p>
        </div>
        <div className="stat-card">
          <h3>{stats.pendingRequests}</h3>
          <p>Pending Requests</p>
        </div>
        <div className="stat-card">
          <h3>{stats.todayAppointments}</h3>
          <p>Today's Appointments</p>
        </div>
      </div>
    </div>
  );
};

const ScheduleManagement = ({ onUpdate }) => {
  const { currentUser } = useAuth();
  const [schedules, setSchedules] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    date: '',
    startTime: '',
    endTime: '',
    available: true
  });

  useEffect(() => {
    if (currentUser) {
      fetchSchedules();
    }
  }, [currentUser]);

  const fetchSchedules = async () => {
    try {
      const q = query(
        collection(db, 'schedules'),
        where('teacherId', '==', currentUser.uid)
      );
      const querySnapshot = await getDocs(q);
      const schedulesList = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setSchedules(schedulesList);
    } catch (error) {
      console.error('Error fetching schedules:', error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await addDoc(collection(db, 'schedules'), {
        ...formData,
        teacherId: currentUser.uid,
        createdAt: new Date().toISOString()
      });
      setFormData({ date: '', startTime: '', endTime: '', available: true });
      setShowForm(false);
      fetchSchedules();
      onUpdate();
    } catch (error) {
      console.error('Error adding schedule:', error);
    }
  };

  const handleDelete = async (scheduleId) => {
    try {
      await deleteDoc(doc(db, 'schedules', scheduleId));
      fetchSchedules();
      onUpdate();
    } catch (error) {
      console.error('Error deleting schedule:', error);
    }
  };

  return (
    <div className="schedule-management">
      <div className="header-actions">
        <h2>My Schedule</h2>
        <button onClick={() => setShowForm(!showForm)} className="btn-primary">
          {showForm ? 'Cancel' : 'Add Schedule'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="schedule-form">
          <div className="form-group">
            <label>Date</label>
            <input
              type="date"
              value={formData.date}
              onChange={(e) => setFormData({ ...formData, date: e.target.value })}
              required
            />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>Start Time</label>
              <input
                type="time"
                value={formData.startTime}
                onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label>End Time</label>
              <input
                type="time"
                value={formData.endTime}
                onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                required
              />
            </div>
          </div>
          <button type="submit" className="btn-success">Add Schedule</button>
        </form>
      )}

      <div className="schedules-list">
        {schedules.length === 0 ? (
          <p>No schedules added yet</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Start Time</th>
                <th>End Time</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {schedules.map(schedule => (
                <tr key={schedule.id}>
                  <td>{new Date(schedule.date).toLocaleDateString()}</td>
                  <td>{schedule.startTime}</td>
                  <td>{schedule.endTime}</td>
                  <td>{schedule.available ? 'Available' : 'Booked'}</td>
                  <td>
                    <button onClick={() => handleDelete(schedule.id)} className="btn-danger">
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

const AppointmentRequests = ({ onUpdate }) => {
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
        where('teacherId', '==', currentUser.uid)
      );
      const querySnapshot = await getDocs(q);
      
      const appointmentsList = await Promise.all(
        querySnapshot.docs.map(async (appointmentDoc) => {
          const appointmentData = appointmentDoc.data();
          const studentDoc = await getDocs(
            query(collection(db, 'users'), where('uid', '==', appointmentData.studentId))
          );
          const studentData = studentDoc.docs[0]?.data();
          
          return {
            id: appointmentDoc.id,
            ...appointmentData,
            studentName: studentData?.name || 'Unknown'
          };
        })
      );
      
      setAppointments(appointmentsList);
    } catch (error) {
      console.error('Error fetching appointments:', error);
    }
  };

  const handleAction = async (appointmentId, action) => {
    try {
      await updateDoc(doc(db, 'appointments', appointmentId), {
        status: action,
        updatedAt: new Date().toISOString()
      });
      fetchAppointments();
      onUpdate();
      alert(`Appointment ${action} successfully!`);
    } catch (error) {
      console.error('Error updating appointment:', error);
    }
  };

  return (
    <div className="appointment-requests">
      <h2>Appointment Requests</h2>
      {appointments.length === 0 ? (
        <p>No appointment requests</p>
      ) : (
        <div className="appointments-list">
          {appointments.map(appointment => (
            <div key={appointment.id} className="appointment-card">
              <h3>{appointment.studentName}</h3>
              <p><strong>Date:</strong> {new Date(appointment.date).toLocaleDateString()}</p>
              <p><strong>Time:</strong> {appointment.time}</p>
              <p><strong>Purpose:</strong> {appointment.purpose}</p>
              <p><strong>Message:</strong> {appointment.message}</p>
              <p><strong>Status:</strong> <span className={`status-${appointment.status}`}>
                {appointment.status}
              </span></p>
              
              {appointment.status === 'pending' && (
                <div className="action-buttons">
                  <button 
                    onClick={() => handleAction(appointment.id, 'approved')}
                    className="btn-success"
                  >
                    Approve
                  </button>
                  <button 
                    onClick={() => handleAction(appointment.id, 'rejected')}
                    className="btn-danger"
                  >
                    Reject
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

const Messages = () => {
  const { currentUser } = useAuth();
  const [messages, setMessages] = useState([]);

  useEffect(() => {
    if (currentUser) {
      fetchMessages();
    }
  }, [currentUser]);

  const fetchMessages = async () => {
    try {
      const q = query(
        collection(db, 'messages'),
        where('receiverId', '==', currentUser.uid)
      );
      const querySnapshot = await getDocs(q);
      
      const messagesList = await Promise.all(
        querySnapshot.docs.map(async (msgDoc) => {
          const msgData = msgDoc.data();
          const senderDoc = await getDocs(
            query(collection(db, 'users'), where('uid', '==', msgData.senderId))
          );
          const senderData = senderDoc.docs[0]?.data();
          
          return {
            id: msgDoc.id,
            ...msgData,
            senderName: senderData?.name || 'Unknown'
          };
        })
      );
      
      setMessages(messagesList);
    } catch (error) {
      console.error('Error fetching messages:', error);
    }
  };

  return (
    <div className="messages-view">
      <h2>Messages</h2>
      {messages.length === 0 ? (
        <p>No messages</p>
      ) : (
        <div className="messages-list">
          {messages.map(message => (
            <div key={message.id} className="message-card">
              <h4>From: {message.senderName}</h4>
              <p className="message-date">
                {new Date(message.createdAt).toLocaleString()}
              </p>
              <p className="message-content">{message.content}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default TeacherDashboard;
// src/App.jsx
import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Common/Navbar';
import Login from './components/Auth/Login';
import Register from './components/Auth/Register';
import AdminDashboard from './components/Admin/AdminDashboard';
import TeacherDashboard from './components/Teacher/TeacherDashboard';
import StudentDashboard from './components/Student/StudentDashboard';
import './App.css';

// Protected Route Component
const PrivateRoute = ({ children, allowedRoles }) => {
  const { currentUser, userRole } = useAuth();
  
  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }
  
  if (allowedRoles && !allowedRoles.includes(userRole)) {
    return <Navigate to="/" replace />;
  }
  
  return children;
};

// Home Component
const Home = () => {
  const { currentUser, userRole } = useAuth();
  
  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }
  
  // Redirect based on role
  if (userRole === 'admin') return <Navigate to="/admin" replace />;
  if (userRole === 'teacher') return <Navigate to="/teacher" replace />;
  if (userRole === 'student') return <Navigate to="/student" replace />;
  
  return (
    <div style={{ textAlign: 'center', marginTop: '50px' }}>
      <h2>Loading...</h2>
    </div>
  );
};

function App() {
  return (
    <Router>
      <AuthProvider>
        <div className="App">
          <Navbar />
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            
            <Route 
              path="/admin/*" 
              element={
                <PrivateRoute allowedRoles={['admin']}>
                  <AdminDashboard />
                </PrivateRoute>
              } 
            />
            
            <Route 
              path="/teacher/*" 
              element={
                <PrivateRoute allowedRoles={['teacher']}>
                  <TeacherDashboard />
                </PrivateRoute>
              } 
            />
            
            <Route 
              path="/student/*" 
              element={
                <PrivateRoute allowedRoles={['student']}>
                  <StudentDashboard />
                </PrivateRoute>
              } 
            />
          </Routes>
        </div>
      </AuthProvider>
    </Router>
  );
}

export default App;











// ***********************test version*******************
// src/App.jsx - TEST VERSION
// Replace your current App.jsx with this to test if React is working

// import React from 'react';
// import './App.css';

// function App() {
//   return (
//     <div className="App">
//       <header style={{ 
//         minHeight: '100vh', 
//         display: 'flex', 
//         flexDirection: 'column', 
//         alignItems: 'center', 
//         justifyContent: 'center',
//         backgroundColor: '#282c34',
//         color: 'white'
//       }}>
//         <h1>🎉 React App is Working!</h1>
//         <p>If you see this, your basic React setup is correct.</p>
//         <p>Firebase Config Status: Check Console</p>
//         <button 
//           onClick={() => console.log('Button clicked!')}
//           style={{
//             padding: '10px 20px',
//             fontSize: '16px',
//             marginTop: '20px',
//             cursor: 'pointer'
//           }}
//         >
//           Click Me to Test
//         </button>
//       </header>
//     </div>
//   );
// }

// export default App;

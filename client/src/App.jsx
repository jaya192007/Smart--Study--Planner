
import { useState, useEffect } from 'react';
import {
  Routes,
  Route,
  Navigate,
  useNavigate,
} from 'react-router-dom';

import './App.css';
import API from './api';
import Register from './pages/Register';
import Login from './pages/Login';

function formatSession(session) {
  const studyDate = new Date(session.studyDate);
  const reminderDate = new Date(session.reminderTime);

  const date = [
    studyDate.getFullYear(),
    String(studyDate.getMonth() + 1).padStart(2, '0'),
    String(studyDate.getDate()).padStart(2, '0'),
  ].join('-');

  const reminder = [
    String(reminderDate.getHours()).padStart(2, '0'),
    String(reminderDate.getMinutes()).padStart(2, '0'),
  ].join(':');

  return {
    id: session._id,
    subject: session.subject,
    topic: session.topic,
    date,
    duration: session.duration,
    reminder,
    status: session.status,
  };
}

function App() {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('user'));
    } catch {
      return null;
    }
  });

  function handleLogin(userData) {
    setUser(userData);
  }

  function handleLogout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
  }

  return (
    <Routes>
      <Route
        path="/"
        element={
          <Navigate to={user ? '/dashboard' : '/login'} replace />
        }
      />

      <Route
        path="/register"
        element={
          user ? <Navigate to="/dashboard" replace /> : <Register />
        }
      />

      <Route
        path="/login"
        element={
          user ? (
            <Navigate to="/dashboard" replace />
          ) : (
            <Login onLogin={handleLogin} />
          )
        }
      />

      <Route
        path="/dashboard"
        element={
          user ? (
            <Dashboard user={user} onLogout={handleLogout} />
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />

      <Route
        path="*"
        element={
          <Navigate to={user ? '/dashboard' : '/login'} replace />
        }
      />
    </Routes>
  );
}

function Dashboard({ user, onLogout }) {
  const navigate = useNavigate();

  const [sessions, setSessions] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingSessionId, setEditingSessionId] = useState(null);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [activePage, setActivePage] = useState('Dashboard');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [formData, setFormData] = useState({
    subject: '',
    topic: '',
    date: '',
    duration: '',
    reminder: '',
  });

  useEffect(() => {
    async function loadSessions() {
      try {
        const response = await API.get('/sessions');
        setSessions(response.data.map(formatSession));
      } catch (err) {
        setError(
          err.response?.data?.message ||
          'Could not load your study sessions.'
        );
      } finally {
        setLoading(false);
      }
    }

    loadSessions();
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 30000);

    return () => clearInterval(timer);
  }, []);

  const today = [
    currentTime.getFullYear(),
    String(currentTime.getMonth() + 1).padStart(2, '0'),
    String(currentTime.getDate()).padStart(2, '0'),
  ].join('-');

  const completedSessions = sessions.filter(
    (session) => session.status === 'Completed'
  );

  const pendingSessions = sessions.filter(
    (session) => session.status === 'Pending'
  );

  const completedMinutes = completedSessions.reduce(
    (total, session) => total + Number(session.duration),
    0
  );

  const progress = sessions.length
    ? Math.round((completedSessions.length / sessions.length) * 100)
    : 0;

  const todaySessions = sessions.filter(
    (session) => session.date === today
  );

  function getReminderStatus(session) {
    if (session.status === 'Completed') return 'Completed';

    const reminderDate = new Date(
      `${session.date}T${session.reminder}:00`
    );

    const difference = reminderDate - currentTime;

    if (difference < 0) return 'Overdue';
    if (difference <= 60 * 60 * 1000) return 'Due Now';

    return 'Upcoming';
  }

  const dueNowCount = pendingSessions.filter(
    (session) => getReminderStatus(session) === 'Due Now'
  ).length;

  const overdueCount = pendingSessions.filter(
    (session) => getReminderStatus(session) === 'Overdue'
  ).length;

  const upcomingCount = pendingSessions.filter(
    (session) => getReminderStatus(session) === 'Upcoming'
  ).length;

  function handleChange(event) {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function editSession(session) {
    setEditingSessionId(session.id);

    setFormData({
      subject: session.subject,
      topic: session.topic,
      date: session.date,
      duration: String(session.duration),
      reminder: session.reminder,
    });

    setShowForm(true);
    setError('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');

    try {
      const studyDate = new Date(
        `${formData.date}T00:00:00`
      ).toISOString();

      const reminderTime = new Date(
        `${formData.date}T${formData.reminder}:00`
      ).toISOString();

      const sessionData = {
        subject: formData.subject,
        topic: formData.topic,
        studyDate,
        duration: Number(formData.duration),
        reminderTime,
      };

      if (editingSessionId) {
        const response = await API.put(
          `/sessions/${editingSessionId}`,
          sessionData
        );

        setSessions((previous) =>
          previous.map((session) =>
            session.id === editingSessionId
              ? formatSession(response.data)
              : session
          )
        );
      } else {
        const response = await API.post('/sessions', {
          ...sessionData,
          status: 'Pending',
        });

        setSessions((previous) => [
          ...previous,
          formatSession(response.data),
        ]);
      }

      setFormData({
        subject: '',
        topic: '',
        date: '',
        duration: '',
        reminder: '',
      });

      setEditingSessionId(null);
      setShowForm(false);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Could not save the study session.'
      );
    }
  }

  async function toggleStatus(id) {
    const session = sessions.find((item) => item.id === id);

    if (!session) return;

    const newStatus =
      session.status === 'Completed' ? 'Pending' : 'Completed';

    try {
      await API.put(`/sessions/${id}`, {
        status: newStatus,
      });

      setSessions((previous) =>
        previous.map((item) =>
          item.id === id
            ? { ...item, status: newStatus }
            : item
        )
      );

      setError('');
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Could not update the study session.'
      );
    }
  }

  async function deleteSession(id) {
    try {
      await API.delete(`/sessions/${id}`);

      setSessions((previous) =>
        previous.filter((session) => session.id !== id)
      );

      setError('');
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Could not delete the study session.'
      );
    }
  }

  function formatDate(date) {
    if (!date) return '';

    return new Date(`${date}T00:00:00`).toLocaleDateString(
      'en-IN',
      {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }
    );
  }

  function renderSessionList(list) {
    if (list.length === 0) {
      return (
        <p className="empty-state">
          No study sessions found.
        </p>
      );
    }

    return (
      <div className="session-list">
        {list.map((session) => (
          <div className="session-item" key={session.id}>
            <div className="session-info">
              <h3>{session.subject}</h3>
              <p>{session.topic}</p>
              <p>
                {formatDate(session.date)} · {session.duration} minutes
              </p>

              <span className="reminder-label">
                Reminder: {session.reminder}
              </span>

              <span
                className={`status-label ${session.status.toLowerCase()}`}
              >
                {session.status}
              </span>
            </div>

            <div className="session-actions">
              <button
                className="complete-btn"
                onClick={() => toggleStatus(session.id)}
              >
                {session.status === 'Completed'
                  ? 'Mark Pending'
                  : 'Complete'}
              </button>

              <button
                className="complete-btn"
                onClick={() => editSession(session)}
              >
                Edit
              </button>

              <button
                className="delete-btn"
                onClick={() => deleteSession(session.id)}
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    );
  }

  function renderReminderCards() {
    return (
      <div className="reminder-grid">
        <div className="reminder-card">
          <span>🕒</span>
          <h3>Due Now</h3>
          <strong>{dueNowCount}</strong>
          <p>Within one hour</p>
        </div>

        <div className="reminder-card">
          <span>⚠️</span>
          <h3>Overdue</h3>
          <strong>{overdueCount}</strong>
          <p>Past reminder</p>
        </div>

        <div className="reminder-card">
          <span>📅</span>
          <h3>Upcoming</h3>
          <strong>{upcomingCount}</strong>
          <p>Later reminders</p>
        </div>
      </div>
    );
  }

  function renderPage() {
    if (activePage === 'Today') {
      return (
        <section className="panel today-panel">
          <div className="panel-heading">
            <h2>Today's Sessions</h2>
            <span>{todaySessions.length} sessions</span>
          </div>

          {renderSessionList(todaySessions)}
        </section>
      );
    }

    if (activePage === 'My Sessions') {
      return (
        <section className="panel">
          <div className="panel-heading">
            <h2>My Sessions</h2>
            <span>{sessions.length} total sessions</span>
          </div>

          {renderSessionList(sessions)}
        </section>
      );
    }

    if (activePage === 'Progress') {
      return (
        <>
          <div className="stats-grid">
            <div className="stat-card">
              <p>Total Sessions</p>
              <h2>{sessions.length}</h2>
            </div>

            <div className="stat-card">
              <p>Completed Sessions</p>
              <h2>{completedSessions.length}</h2>
            </div>

            <div className="stat-card">
              <p>Pending Sessions</p>
              <h2>{pendingSessions.length}</h2>
            </div>

            <div className="stat-card">
              <p>Study Minutes</p>
              <h2>{completedMinutes}</h2>
            </div>
          </div>

          <section className="panel progress-panel">
            <h2>Your Study Progress</h2>

            <div className="progress-circle">
              <div
                className="progress-donut"
                style={{
                  background: `conic-gradient(#758653 ${progress}%, #e8ebdf ${progress}% 100%)`,
                }}
              >
                <div className="progress-inner">
                  <strong>{progress}%</strong>
                  <span>Completed</span>
                </div>
              </div>
            </div>

            <p>
              You have completed {completedSessions.length} out of{' '}
              {sessions.length} study sessions.
            </p>

            <p>
              Total completed study time: {completedMinutes} minutes.
            </p>
          </section>
        </>
      );
    }

    return (
      <>
        <div className="stats-grid">
          <div className="stat-card">
            <p>Total Sessions</p>
            <h2>{sessions.length}</h2>
          </div>

          <div className="stat-card">
            <p>Completed</p>
            <h2>{completedSessions.length}</h2>
          </div>

          <div className="stat-card">
            <p>Pending</p>
            <h2>{pendingSessions.length}</h2>
          </div>

          <div className="stat-card">
            <p>Study Minutes</p>
            <h2>{completedMinutes}</h2>
          </div>
        </div>

        <section className="panel reminders-panel">
          <div className="panel-heading">
            <h2>Reminder Overview</h2>
          </div>

          {renderReminderCards()}
        </section>

        <section className="panel">
          <div className="panel-heading">
            <h2>Recent Study Sessions</h2>

            <button
              className="view-all-btn"
              onClick={() => setActivePage('My Sessions')}
            >
              View All
            </button>
          </div>

          {renderSessionList(sessions.slice(-3).reverse())}
        </section>
      </>
    );
  }

  const menuItems = [
    { name: 'Dashboard', icon: '⌂', page: 'Dashboard' },
    { name: "Today's Sessions", icon: '▣', page: 'Today' },
    { name: 'My Sessions', icon: '▤', page: 'My Sessions' },
    { name: 'Progress', icon: '▥', page: 'Progress' },
  ];

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <h2 className="logo">StudySpace.</h2>

        <p className="menu-label">MENU</p>

        <nav>
          {menuItems.map((item) => (
            <button
              key={item.page}
              className={`nav-link ${
                activePage === item.page ? 'active' : ''
              }`}
              onClick={() => setActivePage(item.page)}
            >
              <span>{item.icon}</span>
              {item.name}
            </button>
          ))}
        </nav>

        <button className="nav-link" onClick={onLogout}>
          <span>↪</span>
          Logout
        </button>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <h1>
              {activePage === 'Today'
                ? "Today's Sessions"
                : activePage}
            </h1>

            <p>
              Welcome, {user.name || 'Student'}! Plan your learning.
              Track your progress.
            </p>
          </div>

          <button
            className="add-session-btn"
            onClick={() => {
              setEditingSessionId(null);
              setFormData({
                subject: '',
                topic: '',
                date: '',
                duration: '',
                reminder: '',
              });
              setShowForm(true);
            }}
          >
            + Add Study Session
          </button>
        </header>

        {error && (
          <p className="error-message">{error}</p>
        )}

        {loading ? (
          <section className="panel">
            <p>Loading your study sessions...</p>
          </section>
        ) : (
          renderPage()
        )}
      </main>

      {showForm && (
        <div className="modal-overlay">
          <div className="session-modal">
            <div className="modal-heading">
              <h2>
                {editingSessionId
                  ? 'Edit Study Session'
                  : 'Add Study Session'}
              </h2>

              <button
                className="close-btn"
                onClick={() => {
                  setShowForm(false);
                  setEditingSessionId(null);
                  setFormData({
                    subject: '',
                    topic: '',
                    date: '',
                    duration: '',
                    reminder: '',
                  });
                }}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <label>Subject</label>
              <input
                name="subject"
                value={formData.subject}
                onChange={handleChange}
                placeholder="Enter subject"
                required
              />

              <label>Topic</label>
              <input
                name="topic"
                value={formData.topic}
                onChange={handleChange}
                placeholder="Enter topic"
                required
              />

              <label>Study Date</label>
              <input
                type="date"
                name="date"
                value={formData.date}
                min={today}
                onChange={handleChange}
                required
              />

              <label>Duration (minutes)</label>
              <input
                type="number"
                name="duration"
                value={formData.duration}
                onChange={handleChange}
                min="1"
                placeholder="Enter duration"
                required
              />

              <label>Reminder Time</label>
              <input
                type="time"
                name="reminder"
                value={formData.reminder}
                onChange={handleChange}
                required
              />

              <div className="modal-buttons">
                <button
                  type="button"
                  className="cancel-btn"
                  onClick={() => {
                    setShowForm(false);
                    setEditingSessionId(null);
                    setFormData({
                      subject: '',
                      topic: '',
                      date: '',
                      duration: '',
                      reminder: '',
                    });
                  }}
                >
                  Cancel
                </button>

                <button type="submit" className="save-btn">
                  {editingSessionId
                    ? 'Save Changes'
                    : 'Save Session'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;

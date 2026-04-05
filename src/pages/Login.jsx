import { Link } from 'react-router-dom';
import { useState } from 'react';
import { apiFetch } from '../lib/api';

const Login = () => {
  const [form, setForm] = useState({ email: '', password: '' });
  const [submitted, setSubmitted] = useState(false);
  const [userName, setUserName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const update = (field, value) => setForm((p) => ({ ...p, [field]: value }));

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await apiFetch('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: form.email, password: form.password })
      });
      setUserName(data.user?.name || '');
      setSubmitted(true);
    } catch (err) {
      setError(err.message || 'Login failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="section auth">
      <div className="auth-shell">
        <div className="card auth-card">
          <p className="badge">Welcome back</p>
          <h2>Log in to DocStep</h2>
          <p className="muted">Access your appointments, prescriptions, and reports.</p>

          <form onSubmit={onSubmit} className="auth-form">
            <label>
              Email
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => update('email', e.target.value)}
                placeholder="you@example.com"
              />
            </label>
            <label>
              Password
              <input
                type="password"
                required
                value={form.password}
                onChange={(e) => update('password', e.target.value)}
                placeholder="••••••••"
              />
            </label>

            <button className="solid full" type="submit" disabled={loading}>
              {loading ? 'Signing in…' : 'Log in'}
            </button>
          </form>

          {error && (
            <div className="form-error" role="alert">
              <p>{error}</p>
            </div>
          )}

          {submitted && (
            <div className="success">
              <p>Welcome back{userName ? `, ${userName}` : ''}. You are signed in.</p>
            </div>
          )}

          <p className="muted auth-foot">
            Don’t have an account? <Link to="/signup">Create one</Link>
          </p>
        </div>
      </div>
    </section>
  );
};

export default Login;


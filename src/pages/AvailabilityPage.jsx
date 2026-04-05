import { Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { apiFetch } from '../lib/api';

const AvailabilityPage = () => {
  const [slots, setSlots] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await apiFetch('/slots');
        if (!cancelled) setSlots(Array.isArray(data) ? data : []);
      } catch (e) {
        if (!cancelled) setError(e.message || 'Could not load slots. Is the API running?');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section className="section">
      <div className="breadcrumbs">
        <Link className="text-btn" to="/">
          ← Back to home
        </Link>
      </div>
      <div className="section-header">
        <p className="badge">Live availability</p>
        <h2>Upcoming slots across DocStep</h2>
        <p className="muted">
          Browse near-term openings by doctor and quickly jump to booking on the home page.
        </p>
      </div>

      {loading && <p className="muted">Loading availability…</p>}
      {error && (
        <div className="form-error" role="alert">
          <p>{error}</p>
        </div>
      )}

      <div className="grid">
        {!loading && !error && slots.map((slot) => (
          <article key={slot.id} className="card">
            <div className="doctor-head">
              <div>
                <h3>{slot.doctor}</h3>
                <p className="muted">
                  {slot.specialty} · {slot.type}
                </p>
              </div>
              <span className="pill">
                {slot.day} · {slot.time}
              </span>
            </div>
            <div className="doctor-actions">
              <Link className="ghost" to="/#booking">
                Go to booking
              </Link>
              <Link className="solid" to="/#doctors">
                View doctors
              </Link>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
};

export default AvailabilityPage;


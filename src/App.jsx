import { useEffect, useMemo, useState } from 'react';
import {
  onValue,
  orderByChild,
  push,
  query,
  ref,
  serverTimestamp,
  set,
} from 'firebase/database';
import {
  CalendarHeart,
  CheckCircle2,
  Clapperboard,
  Download,
  Eye,
  Film,
  Loader2,
  LockKeyhole,
  MessageSquareHeart,
  Music2,
  Send,
  Sparkles,
  Star,
  UsersRound,
} from 'lucide-react';
import { db, isFirebaseConfigured, missingFirebaseKeys } from './firebase';

const initialForm = {
  name: '',
  email: '',
  department: '',
  favoriteMoment: '',
  juniorsMessage: '',
  suggestions: '',
  arrangementsRating: '5',
  performancesRating: '5',
  foodRating: '5',
  overallRating: '5',
};

const ratingFields = [
  ['arrangementsRating', 'Arrangements'],
  ['performancesRating', 'Performances'],
  ['foodRating', 'Food'],
  ['overallRating', 'Overall vibe'],
];

function App() {
  const [view, setView] = useState('feedback');
  const [form, setForm] = useState(initialForm);
  const [status, setStatus] = useState({ type: 'idle', message: '' });
  const [submitting, setSubmitting] = useState(false);
  const [responses, setResponses] = useState([]);
  const [loadingResponses, setLoadingResponses] = useState(false);
  const [adminPasscode, setAdminPasscode] = useState('');
  const [isAdminUnlocked, setIsAdminUnlocked] = useState(false);

  const configured = isFirebaseConfigured;
  const configuredPasscode = import.meta.env.VITE_ADMIN_PASSCODE;

  const stats = useMemo(() => {
    if (!responses.length) {
      return { average: '0.0', total: 0, topRated: 'No responses yet' };
    }

    const total = responses.reduce(
      (sum, item) => sum + Number(item.overallRating || 0),
      0,
    );
    const top = responses.reduce((best, item) => {
      return Number(item.overallRating || 0) > Number(best.overallRating || 0)
        ? item
        : best;
    }, responses[0]);

    return {
      average: (total / responses.length).toFixed(1),
      total: responses.length,
      topRated: `${top.name || 'Anonymous'} gave ${top.overallRating || 0}/5`,
    };
  }, [responses]);

  useEffect(() => {
    if (!configured || view !== 'admin' || !isAdminUnlocked) {
      return undefined;
    }

    setLoadingResponses(true);
    const responsesQuery = query(
      ref(db, 'feedbackResponses'),
      orderByChild('createdAtMillis'),
    );

    const unsubscribe = onValue(
      responsesQuery,
      (snapshot) => {
        const rows = [];
        snapshot.forEach((childSnapshot) => {
          rows.push({
            id: childSnapshot.key,
            ...childSnapshot.val(),
          });
        });
        setResponses(rows.reverse());
        setLoadingResponses(false);
      },
      (error) => {
        console.error('Feedback sync failed:', error);
        setStatus({
          type: 'error',
          message: getFirebaseErrorMessage(
            error,
            'Could not load feedback responses.',
          ),
        });
        setLoadingResponses(false);
      },
    );

    return unsubscribe;
  }, [configured, isAdminUnlocked, view]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setStatus({ type: 'idle', message: '' });

    if (!configured) {
      setStatus({
        type: 'error',
        message: `Firebase env values are missing: ${missingFirebaseKeys.join(
          ', ',
        )}. Add them to .env and restart Vite.`,
      });
      return;
    }

    setSubmitting(true);
    try {
      const responseRef = push(ref(db, 'feedbackResponses'));
      await set(responseRef, {
        ...form,
        arrangementsRating: Number(form.arrangementsRating),
        performancesRating: Number(form.performancesRating),
        foodRating: Number(form.foodRating),
        overallRating: Number(form.overallRating),
        createdAt: serverTimestamp(),
        createdAtMillis: Date.now(),
      });
      setForm(initialForm);
      setStatus({
        type: 'success',
        message: 'Thank you. Your farewell feedback has been saved.',
      });
    } catch (error) {
      console.error('Feedback submit failed:', error);
      setStatus({
        type: 'error',
        message: getFirebaseErrorMessage(error, 'Could not save your feedback.'),
      });
    } finally {
      setSubmitting(false);
    }
  };

  const unlockAdmin = (event) => {
    event.preventDefault();

    if (!configuredPasscode) {
      setStatus({
        type: 'error',
        message: 'Set VITE_ADMIN_PASSCODE in .env to open the demo admin panel.',
      });
      return;
    }

    if (adminPasscode === configuredPasscode) {
      setIsAdminUnlocked(true);
      setStatus({ type: 'idle', message: '' });
    } else {
      setStatus({ type: 'error', message: 'Incorrect admin passcode.' });
    }
  };

  const downloadCsv = () => {
    const headers = [
      'Name',
      'Email',
      'Department',
      'Favorite Moment',
      'Message to Juniors',
      'Suggestions',
      'Arrangements',
      'Performances',
      'Food',
      'Overall',
      'Submitted At',
    ];
    const rows = responses.map((item) => [
      item.name,
      item.email,
      item.department,
      item.favoriteMoment,
      item.juniorsMessage,
      item.suggestions,
      item.arrangementsRating,
      item.performancesRating,
      item.foodRating,
      item.overallRating,
      formatDate(item.createdAt || item.createdAtMillis),
    ]);
    const csv = [headers, ...rows]
      .map((row) =>
        row
          .map((value) => `"${String(value ?? '').replaceAll('"', '""')}"`)
          .join(','),
      )
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'farewell-feedback.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <main className="app-shell">
      <BollywoodBackdrop />

      <section className="hero">
        <div className="hero-copy">
          <span className="eyebrow">
            <Clapperboard size={18} />
            Senior farewell feedback
          </span>
          <h1>Farewell Reactions</h1>
          <p>
            A cheerful little stage for seniors to share memories, ratings, and
            blessings after the farewell party.
          </p>
        </div>

        <nav className="view-switch" aria-label="Choose view">
          <button
            className={view === 'feedback' ? 'active' : ''}
            type="button"
            onClick={() => setView('feedback')}
          >
            <MessageSquareHeart size={18} />
            Feedback
          </button>
          <button
            className={view === 'admin' ? 'active' : ''}
            type="button"
            onClick={() => setView('admin')}
          >
            <Eye size={18} />
            Admin
          </button>
        </nav>
      </section>

      {status.message ? (
        <div className={`status-banner ${status.type}`} role="status">
          {status.type === 'success' ? (
            <CheckCircle2 size={18} />
          ) : (
            <Sparkles size={18} />
          )}
          {status.message}
        </div>
      ) : null}

      {view === 'feedback' ? (
        <FeedbackForm
          form={form}
          submitting={submitting}
          configured={configured}
          onChange={handleChange}
          onSubmit={handleSubmit}
        />
      ) : (
        <AdminPanel
          adminPasscode={adminPasscode}
          isAdminUnlocked={isAdminUnlocked}
          loadingResponses={loadingResponses}
          responses={responses}
          stats={stats}
          onDownloadCsv={downloadCsv}
          onPasscodeChange={setAdminPasscode}
          onUnlock={unlockAdmin}
        />
      )}
    </main>
  );
}

function BollywoodBackdrop() {
  return (
    <div className="backdrop" aria-hidden="true">
      <div className="spotlight left" />
      <div className="spotlight right" />
      <div className="film-strip top" />
      <div className="film-strip bottom" />
      <div className="marquee">
        {Array.from({ length: 14 }).map((_, index) => (
          <span key={index} />
        ))}
      </div>
    </div>
  );
}

function FeedbackForm({ form, submitting, configured, onChange, onSubmit }) {
  return (
    <section className="content-grid">
      <form className="feedback-panel" onSubmit={onSubmit}>
        <div className="panel-heading">
          <div>
            <span className="section-kicker">
              <Music2 size={16} />
              From the seniors
            </span>
            <h2>Share your party review</h2>
          </div>
          <Star className="heading-star" size={34} />
        </div>

        {!configured ? (
          <div className="inline-warning">
            Firebase is not configured yet. Missing:{' '}
            {missingFirebaseKeys.join(', ')}.
          </div>
        ) : null}

        <div className="form-grid">
          <label>
            Name
            <input
              name="name"
              value={form.name}
              onChange={onChange}
              placeholder="Your name"
              required
            />
          </label>
          <label>
            Email
            <input
              name="email"
              type="email"
              value={form.email}
              onChange={onChange}
              placeholder="name@example.com"
            />
          </label>
          <label>
            Department / Class
            <input
              name="department"
              value={form.department}
              onChange={onChange}
              placeholder="CSE-AI, CSE-AIML "
              required
            />
          </label>
          <label>
            Favorite moment
            <textarea
              name="favoriteMoment"
              value={form.favoriteMoment}
              onChange={onChange}
              placeholder="The performance, speech, dance, entry..."
              required
            />
          </label>
          <label>
            Message for juniors
            <textarea
              name="juniorsMessage"
              value={form.juniorsMessage}
              onChange={onChange}
              placeholder="A blessing, memory, or thank-you note"
              required
            />
          </label>
          <label>
            Suggestions
            <textarea
              name="suggestions"
              value={form.suggestions}
              onChange={onChange}
              placeholder="Anything to improve for the next celebration"
            />
          </label>
        </div>

        <div className="ratings-grid">
          {ratingFields.map(([name, label]) => (
            <label className="rating-control" key={name}>
              <span>{label}</span>
              <output>{form[name]}/5</output>
              <input
                name={name}
                type="range"
                min="1"
                max="5"
                value={form[name]}
                onChange={onChange}
              />
            </label>
          ))}
        </div>

        <button className="submit-button" type="submit" disabled={submitting}>
          {submitting ? (
            <Loader2 className="spin" size={18} />
          ) : (
            <Send size={18} />
          )}
          {submitting ? 'Saving' : 'Submit feedback'}
        </button>
      </form>

      <aside className="poster-panel">
        <div className="poster-card">
          <span>Tonight's Feature</span>
          <h2>Yaadon Ki Baarat</h2>
          <p>Lights, laughter, dosti, and one last standing ovation.</p>
        </div>
        <div className="mini-stats">
          <div>
            <CalendarHeart size={20} />
            Farewell Night
          </div>
          <div>
            <Film size={20} />
            Memories Roll
          </div>
          <div>
            <UsersRound size={20} />
            Seniors Speak
          </div>
        </div>
      </aside>
    </section>
  );
}

function AdminPanel({
  adminPasscode,
  isAdminUnlocked,
  loadingResponses,
  responses,
  stats,
  onDownloadCsv,
  onPasscodeChange,
  onUnlock,
}) {
  if (!isAdminUnlocked) {
    return (
      <section className="admin-lock">
        <form className="lock-card" onSubmit={onUnlock}>
          <LockKeyhole size={34} />
          <h2>Admin Panel</h2>
          <label>
            Passcode
            <input
              type="password"
              value={adminPasscode}
              onChange={(event) => onPasscodeChange(event.target.value)}
              placeholder="Enter admin passcode"
              required
            />
          </label>
          <button className="submit-button" type="submit">
            <Eye size={18} />
            View responses
          </button>
        </form>
      </section>
    );
  }

  return (
    <section className="admin-panel">
      <div className="admin-heading">
        <div>
          <span className="section-kicker">
            <Sparkles size={16} />
            Live response board
          </span>
          <h2>Senior feedback responses</h2>
        </div>
        <button
          className="ghost-button"
          type="button"
          disabled={!responses.length}
          onClick={onDownloadCsv}
        >
          <Download size={18} />
          CSV
        </button>
      </div>

      <div className="stats-row">
        <Metric label="Total responses" value={stats.total} />
        <Metric label="Average vibe" value={`${stats.average}/5`} />
        <Metric label="Top rating" value={stats.topRated} />
      </div>

      {loadingResponses ? (
        <div className="loading-state">
          <Loader2 className="spin" size={22} />
          Loading responses
        </div>
      ) : responses.length ? (
        <div className="responses-list">
          {responses.map((response) => (
            <article className="response-card" key={response.id}>
              <div className="response-head">
                <div>
                  <h3>{response.name || 'Anonymous senior'}</h3>
                  <p>{response.department || 'Department not added'}</p>
                </div>
                <span>{response.overallRating || 0}/5</span>
              </div>
              <div className="rating-pills">
                <span>Arrangements {response.arrangementsRating || 0}/5</span>
                <span>Performances {response.performancesRating || 0}/5</span>
                <span>Food {response.foodRating || 0}/5</span>
              </div>
              <ResponseText label="Favorite moment" value={response.favoriteMoment} />
              <ResponseText label="Message" value={response.juniorsMessage} />
              <ResponseText label="Suggestions" value={response.suggestions} />
              <footer>
                {formatDate(response.createdAt || response.createdAtMillis)}
              </footer>
            </article>
          ))}
        </div>
      ) : (
        <div className="empty-state">No responses have arrived yet.</div>
      )}
    </section>
  );
}

function Metric({ label, value }) {
  return (
    <div className="metric">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function ResponseText({ label, value }) {
  if (!value) {
    return null;
  }

  return (
    <div className="response-text">
      <span>{label}</span>
      <p>{value}</p>
    </div>
  );
}

function formatDate(timestamp) {
  if (typeof timestamp === 'number') {
    return new Intl.DateTimeFormat('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(timestamp));
  }

  return 'Just now';
}

function getFirebaseErrorMessage(error, fallback) {
  const message = error?.message || '';
  const code = String(error?.code || '').toLowerCase();

  if (
    message.toLowerCase().includes('database') &&
    message.toLowerCase().includes('disabled')
  ) {
    return 'Firebase Realtime Database is disabled for this project. Enable Realtime Database in the Firebase Console, wait a few minutes, then submit again.';
  }

  if (code.includes('permission')) {
    return 'Firebase permission denied. Update your Realtime Database rules to allow creating feedback and reading responses for your admin setup.';
  }

  if (
    message.toLowerCase().includes('databaseurl') ||
    message.toLowerCase().includes('database url')
  ) {
    return 'Missing Realtime Database URL. Add VITE_FIREBASE_DATABASE_URL to .env and restart the Vite dev server.';
  }

  return error?.message || fallback;
}

export default App;

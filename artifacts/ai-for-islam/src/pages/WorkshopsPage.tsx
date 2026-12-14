import { useState } from 'react';
import { useUser } from '@clerk/react';
import {
  Calendar,
  ExternalLink,
  GraduationCap,
  LoaderCircle,
  MapPin,
  Plus,
  Search,
  Video,
  X,
} from 'lucide-react';
import { useCreateWorkshop, useMyProfile, useWorkshops } from '@/lib/platform-api';
import { useToast } from '@/hooks/use-toast';

export function WorkshopsPage() {
  const { isSignedIn } = useUser();
  const { toast } = useToast();
  const profile = useMyProfile(Boolean(isSignedIn));
  const workshops = useWorkshops();
  const createWorkshop = useCreateWorkshop();

  const [filter, setFilter] = useState<'all' | 'courses' | 'events'>('all');
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);

  const [title, setTitle] = useState('');
  const [provider, setProvider] = useState('');
  const [format, setFormat] = useState<'online' | 'in_person'>('online');
  const [city, setCity] = useState('');
  const [startsAt, setStartsAt] = useState('');
  const [selfPaced, setSelfPaced] = useState(false);
  const [url, setUrl] = useState('');
  const [description, setDescription] = useState('');

  const canPost =
    profile.data?.isJudge ||
    profile.data?.role === 'organization' ||
    profile.data?.role === 'expert';

  const items = (workshops.data ?? []).filter((w) => {
    if (filter === 'courses' && !w.selfPaced) return false;
    if (filter === 'events' && w.selfPaced) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return `${w.title} ${w.provider} ${w.description} ${w.city ?? ''}`.toLowerCase().includes(q);
  });

  return (
    <div className="platform-page">
      <div className="page-heading">
        <div>
          <span className="eyebrow">Learn AI · Free Courses &amp; Local Events</span>
          <h1>Workshops &amp; Free AI Courses</h1>
          <p>
            Verified free, self-paced AI courses from leading universities and labs, plus local community workshops.
          </p>
        </div>
        {canPost && (
          <button type="button" className="button button-primary" onClick={() => setShowModal(true)}>
            <Plus size={15} /> Post workshop or event
          </button>
        )}
      </div>

      <div className="toolbar">
        <label className="search-field">
          <Search size={16} />
          <input
            aria-label="Search workshops and courses"
            placeholder="Search Python, Harvard, Google, Anthropic, Toronto…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
        <div className="filter-pills">
          <button className={`filter-pill ${filter === 'all' ? 'filter-selected' : ''}`} onClick={() => setFilter('all')}>
            All ({(workshops.data ?? []).length})
          </button>
          <button className={`filter-pill ${filter === 'courses' ? 'filter-selected' : ''}`} onClick={() => setFilter('courses')}>
            Free self-paced courses
          </button>
          <button className={`filter-pill ${filter === 'events' ? 'filter-selected' : ''}`} onClick={() => setFilter('events')}>
            Local in-person events
          </button>
        </div>
      </div>

      {workshops.isLoading ? (
        <div className="loading-block">Loading workshops…</div>
      ) : (
        <div className="case-studies-grid">
          {items.map((w) => (
            <article className="panel case-study-card" key={w.id}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span className="category-label">
                  {w.selfPaced ? 'Free · Self-paced · Online' : w.format === 'in_person' ? 'In person' : 'Live online'}
                </span>
                {w.isDemo && <span className="demo-pill">Demo event</span>}
              </div>

              <h3 style={{ marginTop: 4 }}>{w.title}</h3>
              <small style={{ color: '#7FEFF2', fontWeight: 500 }}>{w.provider}</small>
              <p className="case-study-excerpt">{w.description}</p>

              <div className="case-study-meta" style={{ marginTop: 'auto', paddingTop: 10 }}>
                <span>
                  {w.format === 'in_person' ? <MapPin size={13} /> : <Video size={13} />}
                  {w.city ? `${w.city}` : 'Online'}
                </span>
                {w.startsAt && (
                  <span>
                    <Calendar size={13} />
                    {new Date(w.startsAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                  </span>
                )}
              </div>

              <a
                href={w.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-link"
                style={{ fontSize: 13, marginTop: 8, display: 'inline-flex', alignItems: 'center', gap: 6 }}
              >
                <GraduationCap size={14} /> Open course / details <ExternalLink size={12} />
              </a>
            </article>
          ))}
        </div>
      )}

      {showModal && (
        <div className="modal-scrim" onMouseDown={(e) => { if (e.target === e.currentTarget) setShowModal(false); }}>
          <section className="modal modal-wide" role="dialog" aria-modal="true">
            <div className="modal-heading">
              <div>
                <span className="eyebrow">Share learning</span>
                <h2>Post a workshop or event</h2>
              </div>
              <button className="icon-button" aria-label="Close" onClick={() => setShowModal(false)}>
                <X size={18} />
              </button>
            </div>
            <form
              className="form-stack"
              onSubmit={(e) => {
                e.preventDefault();
                createWorkshop.mutate(
                  {
                    title: title.trim(),
                    provider: provider.trim(),
                    format,
                    city: city.trim() || null,
                    startsAt: startsAt ? new Date(startsAt).toISOString() : null,
                    selfPaced,
                    url: url.trim(),
                    description: description.trim(),
                  },
                  {
                    onSuccess: () => {
                      setShowModal(false);
                      setTitle('');
                      setProvider('');
                      setCity('');
                      setStartsAt('');
                      setUrl('');
                      setDescription('');
                      toast({ title: 'Workshop posted' });
                    },
                    onError: (err) => {
                      toast({ title: 'Could not post workshop', description: err.message, variant: 'destructive' });
                    },
                  },
                );
              }}
            >
              <div className="form-grid">
                <label className="form-label">
                  Title
                  <input required className="field" value={title} onChange={(e) => setTitle(e.target.value)} />
                </label>
                <label className="form-label">
                  Provider / host
                  <input required className="field" value={provider} onChange={(e) => setProvider(e.target.value)} />
                </label>
              </div>
              <div className="form-grid">
                <label className="form-label">
                  Format
                  <select className="field" value={format} onChange={(e) => setFormat(e.target.value as 'online' | 'in_person')}>
                    <option value="online">Online</option>
                    <option value="in_person">In person</option>
                  </select>
                </label>
                <label className="form-label">
                  City (optional)
                  <input className="field" placeholder="Toronto" value={city} onChange={(e) => setCity(e.target.value)} />
                </label>
              </div>
              <div className="form-grid">
                <label className="form-label">
                  URL
                  <input required type="url" className="field" placeholder="https://…" value={url} onChange={(e) => setUrl(e.target.value)} />
                </label>
                <label className="form-label">
                  Date &amp; time (optional)
                  <input type="datetime-local" className="field" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} />
                </label>
              </div>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
                <input type="checkbox" checked={selfPaced} onChange={(e) => setSelfPaced(e.target.checked)} />
                Self-paced online course
              </label>
              <label className="form-label">
                Description
                <textarea required minLength={10} rows={3} className="field" value={description} onChange={(e) => setDescription(e.target.value)} />
              </label>
              <div className="modal-actions">
                <button type="button" className="button button-quiet" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="button button-primary" disabled={createWorkshop.isPending}>
                  {createWorkshop.isPending && <LoaderCircle className="spin" size={14} />}
                  Publish workshop
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}

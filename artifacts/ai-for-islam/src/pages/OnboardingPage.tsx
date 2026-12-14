import { useState } from 'react';
import { useLocation } from 'wouter';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  GraduationCap,
  LoaderCircle,
  Plus,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { useCompleteOnboarding, useMyProfile } from '@/lib/platform-api';
import { useToast } from '@/hooks/use-toast';

type RoleChoice = 'organization' | 'expert' | 'student';

const SKILL_OPTIONS = [
  'Tenancy law',
  'Contract review',
  'Legal research',
  'Prompt design',
  'React',
  'Node.js',
  'LLM apps',
  'Python',
  'UX design',
  'AI literacy',
  'Nonprofit finance',
  'Mental health',
  'Education',
  'Operations',
  'Communications',
];

const INTEREST_OPTIONS = [
  'AI & LLMs',
  'Community tech',
  'Web development',
  'Product design',
  'Data & research',
  'Youth education',
  'Legal & civic tech',
  'Nonprofit operations',
];

export function OnboardingPage() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const profile = useMyProfile(true);
  const submit = useCompleteOnboarding();

  const [step, setStep] = useState<1 | 2>(1);
  const [role, setRole] = useState<RoleChoice | null>(null);

  // Organization fields
  const [orgName, setOrgName] = useState('');
  const [orgType, setOrgType] = useState<'community_centre' | 'masjid' | 'nonprofit' | 'msa' | 'other'>('community_centre');
  const [orgCity, setOrgCity] = useState('');
  const [orgCountry, setOrgCountry] = useState('Canada');
  const [orgWebsite, setOrgWebsite] = useState('');
  const [leadName, setLeadName] = useState(profile.data?.name ?? '');
  const [leadRole, setLeadRole] = useState('');
  const [orgDescription, setOrgDescription] = useState('');
  const [teamRows, setTeamRows] = useState<Array<{ name: string; role: string; email: string }>>([
    { name: '', role: '', email: '' },
  ]);

  // Expert fields
  const [expName, setExpName] = useState(profile.data?.name ?? '');
  const [profession, setProfession] = useState('');
  const [expOrg, setExpOrg] = useState('');
  const [selectedSkills, setSelectedSkills] = useState<string[]>(['Prompt design']);
  const [yearsExp, setYearsExp] = useState('4');
  const [expCity, setExpCity] = useState('');
  const [expCountry, setExpCountry] = useState('Canada');
  const [hoursPerWeek, setHoursPerWeek] = useState('4');
  const [meetingPref, setMeetingPref] = useState<'online' | 'in_person' | 'either'>('either');
  const [bio, setBio] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');

  // Student fields
  const [stuName, setStuName] = useState(profile.data?.name ?? '');
  const [schoolOrMsa, setSchoolOrMsa] = useState('');
  const [fieldOfStudy, setFieldOfStudy] = useState('');
  const [selectedInterests, setSelectedInterests] = useState<string[]>(['AI & LLMs', 'Community tech']);
  const [stuCity, setStuCity] = useState('');

  const toggleItem = (list: string[], setList: (v: string[]) => void, item: string) => {
    setList(list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);
  };

  const handleComplete = (e: React.FormEvent) => {
    e.preventDefault();
    if (!role) return;

    let payload: Record<string, unknown>;
    if (role === 'organization') {
      payload = {
        role: 'organization',
        orgName: orgName.trim(),
        orgType,
        city: orgCity.trim(),
        country: orgCountry.trim(),
        website: orgWebsite.trim() || null,
        leadName: leadName.trim() || profile.data?.name || 'Program Lead',
        leadRole: leadRole.trim() || 'Programs Lead',
        description: orgDescription.trim(),
        teamMembers: teamRows.filter((r) => r.name.trim().length > 0),
      };
    } else if (role === 'expert') {
      payload = {
        role: 'expert',
        name: expName.trim() || profile.data?.name || 'Community Expert',
        profession: profession.trim(),
        organization: expOrg.trim() || null,
        skills: selectedSkills.length > 0 ? selectedSkills : ['AI literacy'],
        yearsExperience: Number(yearsExp) || 0,
        city: expCity.trim(),
        country: expCountry.trim(),
        hoursPerWeek: Number(hoursPerWeek) || 3,
        meetingPreference: meetingPref,
        bio: bio.trim(),
        linkedinUrl: linkedinUrl.trim() || null,
      };
    } else {
      payload = {
        role: 'student',
        name: stuName.trim() || profile.data?.name || 'Student Builder',
        schoolOrMsa: schoolOrMsa.trim() || null,
        fieldOfStudy: fieldOfStudy.trim(),
        interests: selectedInterests.length > 0 ? selectedInterests : ['AI & LLMs'],
        city: stuCity.trim(),
      };
    }

    submit.mutate(payload, {
      onSuccess: (res) => {
        toast({ title: 'Welcome to AI for Islam', description: 'Your workspace is ready.' });
        setLocation(res.landingPath || '/dashboard');
      },
      onError: (err) => {
        toast({ title: 'Could not save profile', description: err.message, variant: 'destructive' });
      },
    });
  };

  return (
    <div className="platform-page" style={{ maxWidth: 820, margin: '0 auto' }}>
      <div className="page-heading">
        <div>
          <span className="eyebrow">Welcome · Step {step} of 2</span>
          <h1>{step === 1 ? 'How are you joining AI for Islam?' : 'Set up your profile'}</h1>
          <p>
            {step === 1
              ? 'Choose the role that fits you best so we can tailor your home workspace and matches.'
              : 'Takes under a minute—you can update these details anytime.'}
          </p>
        </div>
      </div>

      {step === 1 ? (
        <div className="panel" style={{ padding: 28 }}>
          <div className="role-cards-grid" style={{ display: 'grid', gap: 14 }}>
            <button
              type="button"
              className={`wizard-choice-card ${role === 'organization' ? 'is-selected' : ''}`}
              style={{ padding: 20, flexDirection: 'row', alignItems: 'center', gap: 16 }}
              onClick={() => setRole('organization')}
            >
              <span className="public-activity-icon">
                <Building2 size={20} />
              </span>
              <div style={{ flex: 1 }}>
                <b style={{ fontSize: 16, display: 'block' }}>Organizations &amp; community centres</b>
                <small style={{ fontSize: 13 }}>
                  Masjids, community centres, nonprofits, and MSAs posting real needs and matching with Muslim experts.
                </small>
              </div>
              {role === 'organization' && <Check size={18} style={{ color: '#00D9F5' }} />}
            </button>

            <button
              type="button"
              className={`wizard-choice-card ${role === 'expert' ? 'is-selected' : ''}`}
              style={{ padding: 20, flexDirection: 'row', alignItems: 'center', gap: 16 }}
              onClick={() => setRole('expert')}
            >
              <span className="public-activity-icon">
                <UserCheck size={20} />
              </span>
              <div style={{ flex: 1 }}>
                <b style={{ fontSize: 16, display: 'block' }}>Expert or professional</b>
                <small style={{ fontSize: 13 }}>
                  Lawyers, engineers, doctors, educators, and designers offering skills, leading projects, and building teams.
                </small>
              </div>
              {role === 'expert' && <Check size={18} style={{ color: '#00D9F5' }} />}
            </button>

            <button
              type="button"
              className={`wizard-choice-card ${role === 'student' ? 'is-selected' : ''}`}
              style={{ padding: 20, flexDirection: 'row', alignItems: 'center', gap: 16 }}
              onClick={() => setRole('student')}
            >
              <span className="public-activity-icon">
                <GraduationCap size={20} />
              </span>
              <div style={{ flex: 1 }}>
                <b style={{ fontSize: 16, display: 'block' }}>Student or volunteer</b>
                <small style={{ fontSize: 13 }}>
                  MSA members, university students, and volunteers joining the community feed, free AI workshops, and real project roles.
                </small>
              </div>
              {role === 'student' && <Check size={18} style={{ color: '#00D9F5' }} />}
            </button>
          </div>

          <div className="modal-actions" style={{ marginTop: 22 }}>
            <button
              type="button"
              className="button button-primary"
              disabled={!role}
              onClick={() => setStep(2)}
            >
              Continue <ArrowRight size={15} />
            </button>
          </div>
        </div>
      ) : (
        <form className="panel form-stack" style={{ padding: 28 }} onSubmit={handleComplete}>
          {role === 'organization' && (
            <>
              <div className="form-grid">
                <label className="form-label">
                  Organization or centre name
                  <input required className="field" placeholder="e.g. Noor Community Centre" value={orgName} onChange={(e) => setOrgName(e.target.value)} />
                </label>
                <label className="form-label">
                  Type
                  <select className="field" value={orgType} onChange={(e) => setOrgType(e.target.value as typeof orgType)}>
                    <option value="community_centre">Community centre</option>
                    <option value="masjid">Masjid</option>
                    <option value="nonprofit">Nonprofit / charity</option>
                    <option value="msa">MSA / student org</option>
                    <option value="other">Other</option>
                  </select>
                </label>
              </div>
              <div className="form-grid">
                <label className="form-label">
                  City
                  <input required className="field" placeholder="Toronto" value={orgCity} onChange={(e) => setOrgCity(e.target.value)} />
                </label>
                <label className="form-label">
                  Country
                  <input required className="field" placeholder="Canada" value={orgCountry} onChange={(e) => setOrgCountry(e.target.value)} />
                </label>
              </div>
              <div className="form-grid">
                <label className="form-label">
                  Your name (lead contact)
                  <input required className="field" placeholder="Omar Siddiqui" value={leadName} onChange={(e) => setLeadName(e.target.value)} />
                </label>
                <label className="form-label">
                  Your role
                  <input required className="field" placeholder="Community Programs Lead" value={leadRole} onChange={(e) => setLeadRole(e.target.value)} />
                </label>
              </div>
              <label className="form-label">
                Website (optional)
                <input type="url" className="field" placeholder="https://example.org" value={orgWebsite} onChange={(e) => setOrgWebsite(e.target.value)} />
              </label>
              <label className="form-label">
                Short description
                <textarea required minLength={10} rows={3} className="field" placeholder="Who do you serve and what programs do you run?" value={orgDescription} onChange={(e) => setOrgDescription(e.target.value)} />
              </label>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <span className="overline overline-cyan">Team members (optional)</span>
                  <button
                    type="button"
                    className="button button-outline button-compact"
                    onClick={() => setTeamRows([...teamRows, { name: '', role: '', email: '' }])}
                  >
                    <Plus size={13} /> Add person
                  </button>
                </div>
                <div style={{ display: 'grid', gap: 8 }}>
                  {teamRows.map((row, idx) => (
                    <div key={idx} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr auto', gap: 8 }}>
                      <input
                        className="field"
                        placeholder="Name"
                        value={row.name}
                        onChange={(e) => {
                          const next = [...teamRows];
                          next[idx].name = e.target.value;
                          setTeamRows(next);
                        }}
                      />
                      <input
                        className="field"
                        placeholder="Role"
                        value={row.role}
                        onChange={(e) => {
                          const next = [...teamRows];
                          next[idx].role = e.target.value;
                          setTeamRows(next);
                        }}
                      />
                      <input
                        className="field"
                        placeholder="Email (optional)"
                        value={row.email}
                        onChange={(e) => {
                          const next = [...teamRows];
                          next[idx].email = e.target.value;
                          setTeamRows(next);
                        }}
                      />
                      <button
                        type="button"
                        className="icon-button"
                        aria-label="Remove row"
                        onClick={() => setTeamRows(teamRows.filter((_, i) => i !== idx))}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {role === 'expert' && (
            <>
              <div className="form-grid">
                <label className="form-label">
                  Full name
                  <input required className="field" placeholder="Sarah Mohammed" value={expName} onChange={(e) => setExpName(e.target.value)} />
                </label>
                <label className="form-label">
                  Profession
                  <input required className="field" placeholder="Legal assistant / Software engineer" value={profession} onChange={(e) => setProfession(e.target.value)} />
                </label>
              </div>
              <div className="form-grid">
                <label className="form-label">
                  Organization (optional)
                  <input className="field" placeholder="Company, clinic, or independent" value={expOrg} onChange={(e) => setExpOrg(e.target.value)} />
                </label>
                <label className="form-label">
                  Years of experience
                  <input type="number" min="0" max="60" className="field" value={yearsExp} onChange={(e) => setYearsExp(e.target.value)} />
                </label>
              </div>
              <div>
                <span className="overline overline-cyan">Skills (pick all that apply)</span>
                <div className="wizard-skill-pills">
                  {SKILL_OPTIONS.map((sk) => (
                    <button
                      type="button"
                      key={sk}
                      className={`filter-pill ${selectedSkills.includes(sk) ? 'filter-selected' : ''}`}
                      onClick={() => toggleItem(selectedSkills, setSelectedSkills, sk)}
                    >
                      {sk}
                    </button>
                  ))}
                </div>
              </div>
              <div className="form-grid">
                <label className="form-label">
                  City
                  <input required className="field" placeholder="Toronto" value={expCity} onChange={(e) => setExpCity(e.target.value)} />
                </label>
                <label className="form-label">
                  Country
                  <input required className="field" placeholder="Canada" value={expCountry} onChange={(e) => setExpCountry(e.target.value)} />
                </label>
              </div>
              <div className="form-grid">
                <label className="form-label">
                  Availability (hours/week)
                  <input type="number" min="1" max="40" required className="field" value={hoursPerWeek} onChange={(e) => setHoursPerWeek(e.target.value)} />
                </label>
                <label className="form-label">
                  Meeting format
                  <select className="field" value={meetingPref} onChange={(e) => setMeetingPref(e.target.value as typeof meetingPref)}>
                    <option value="either">Online or in person</option>
                    <option value="online">Online only</option>
                    <option value="in_person">In person preferred</option>
                  </select>
                </label>
              </div>
              <label className="form-label">
                LinkedIn URL (optional)
                <input type="url" className="field" placeholder="https://www.linkedin.com/in/..." value={linkedinUrl} onChange={(e) => setLinkedinUrl(e.target.value)} />
              </label>
              <label className="form-label">
                Short bio
                <textarea required minLength={10} rows={3} className="field" placeholder="How do you like to help community teams?" value={bio} onChange={(e) => setBio(e.target.value)} />
              </label>
            </>
          )}

          {role === 'student' && (
            <>
              <div className="form-grid">
                <label className="form-label">
                  Full name
                  <input required className="field" placeholder="Yusuf Ali" value={stuName} onChange={(e) => setStuName(e.target.value)} />
                </label>
                <label className="form-label">
                  School or MSA (optional)
                  <input className="field" placeholder="e.g. University MSA" value={schoolOrMsa} onChange={(e) => setSchoolOrMsa(e.target.value)} />
                </label>
              </div>
              <div className="form-grid">
                <label className="form-label">
                  Field of study
                  <input required className="field" placeholder="Computer Science" value={fieldOfStudy} onChange={(e) => setFieldOfStudy(e.target.value)} />
                </label>
                <label className="form-label">
                  City
                  <input required className="field" placeholder="Toronto" value={stuCity} onChange={(e) => setStuCity(e.target.value)} />
                </label>
              </div>
              <div>
                <span className="overline overline-cyan">Interests</span>
                <div className="wizard-skill-pills">
                  {INTEREST_OPTIONS.map((item) => (
                    <button
                      type="button"
                      key={item}
                      className={`filter-pill ${selectedInterests.includes(item) ? 'filter-selected' : ''}`}
                      onClick={() => toggleItem(selectedInterests, setSelectedInterests, item)}
                    >
                      {item}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          <div className="modal-actions" style={{ marginTop: 14 }}>
            <button type="button" className="button button-quiet" onClick={() => setStep(1)}>
              <ArrowLeft size={14} /> Back
            </button>
            <button type="submit" className="button button-primary" disabled={submit.isPending}>
              {submit.isPending ? <LoaderCircle className="spin" size={15} /> : <Check size={15} />}
              Complete setup
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

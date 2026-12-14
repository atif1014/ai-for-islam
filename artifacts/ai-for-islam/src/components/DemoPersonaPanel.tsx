import { useState } from 'react';
import { useClerk, useUser } from '@clerk/react';
import { useSignIn } from '@clerk/react/legacy';
import { useLocation } from 'wouter';
import {
  Building2,
  Code2,
  GraduationCap,
  LoaderCircle,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { useResetDemoData } from '@/lib/platform-api';
import { useToast } from '@/hooks/use-toast';

type PersonaKey = 'org' | 'expert' | 'developer' | 'student' | 'judge';

interface PersonaCard {
  key: PersonaKey;
  buttonLabel: string;
  name: string;
  role: string;
  email: string;
  whatToTry: string;
  icon: typeof Building2;
  primary?: boolean;
}

const PERSONAS: PersonaCard[] = [
  {
    key: 'org',
    buttonLabel: 'Organization (TMO)',
    name: 'Toronto Muslim Organization (TMO)',
    role: 'Demo data · Omar Siddiqui, Community Programs Lead',
    email: 'org.demo@aiforislam.com',
    whatToTry: 'View TMO’s 2 needs (Newcomer Tenancy Help & AI FAQ Assistant + Youth AI Skills Saturdays), see Sarah Mohammed as #1 match, and manage invites & meetings.',
    icon: Building2,
  },
  {
    key: 'expert',
    buttonLabel: 'Expert (Sarah Mohammed)',
    name: 'Sarah Mohammed',
    role: 'Legal assistant & paralegal with AI skills · Toronto',
    email: 'expert.demo@aiforislam.com',
    whatToTry: 'Accept TMO’s invite, propose a meeting, invite Ahmed Hassan to the team, post a volunteer role, and track progress.',
    icon: UserCheck,
  },
  {
    key: 'developer',
    buttonLabel: 'Developer (Ahmed Hassan)',
    name: 'Ahmed Hassan',
    role: 'Full-stack developer (React, Node, LLM apps) · Mississauga',
    email: 'developer.demo@aiforislam.com',
    whatToTry: 'Accept team invites from project leads and help ship AI assistants and web tools.',
    icon: Code2,
  },
  {
    key: 'student',
    buttonLabel: 'Student (Yusuf Ali)',
    name: 'Yusuf Ali',
    role: 'University MSA · Computer Science · Toronto',
    email: 'student.demo@aiforislam.com',
    whatToTry: 'Browse the community feed and free AI workshops, and apply to open volunteer roles.',
    icon: GraduationCap,
  },
];

export function DemoPersonaPanel({ compact = false }: { compact?: boolean }) {
  const { isLoaded, signIn, setActive } = useSignIn();
  const { isSignedIn } = useUser();
  const { signOut } = useClerk();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const resetMutation = useResetDemoData();

  const [loadingKey, setLoadingKey] = useState<PersonaKey | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const handlePersonaSignIn = async (key: PersonaKey) => {
    if (!isLoaded || !signIn || !setActive || loadingKey) return;
    setLoadingKey(key);
    setError(null);
    try {
      if (isSignedIn) {
        await signOut({ redirectUrl: undefined });
      }
      const endpoint =
        key === 'judge'
          ? `${import.meta.env.BASE_URL}api/demo/judge-sign-in`
          : `${import.meta.env.BASE_URL}api/demo/sign-in?persona=${encodeURIComponent(key)}`;

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok || !payload?.ticket) {
        throw new Error(payload?.error || 'Could not issue sign-in ticket');
      }
      const res = await signIn.create({ strategy: 'ticket', ticket: payload.ticket });
      if (res.status === 'complete' && res.createdSessionId) {
        await setActive({ session: res.createdSessionId });
        toast({
          title: `Signed in as ${payload.name ?? key}`,
          description: 'You are now in the live demo workspace.',
        });
        setLocation(payload.landingPath || '/dashboard');
        return;
      }
      throw new Error('Sign-in did not complete');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'One-click demo sign-in failed. Please try again.',
      );
    } finally {
      setLoadingKey(null);
    }
  };

  const handleReset = () => {
    resetMutation.mutate(undefined, {
      onSuccess: () => {
        setConfirmReset(false);
        toast({
          title: 'Demo data reset',
          description: 'All demo offers, team rows, and notifications have been restored.',
        });
      },
      onError: (err) => {
        toast({
          title: 'Reset failed',
          description: err.message,
          variant: 'destructive',
        });
      },
    });
  };

  return (
    <div className={`demo-persona-panel ${compact ? 'demo-persona-panel-compact' : ''}`}>
      <div className="demo-walkthrough-box">
        <span className="overline overline-cyan">Guided proof-of-concept walkthrough</span>
        <ol className="demo-walkthrough-steps">
          <li>
            <b>Sign in as Organization (TMO)</b> → open the Newcomer Tenancy need → see <b>Sarah Mohammed</b> as the top match (invite already sent).
          </li>
          <li>
            <b>Switch to Sarah Mohammed</b> → Accept the invite → propose a meeting (online link or in person).
          </li>
          <li>
            <b>As Sarah</b> → open the project or <b>My team</b> → invite <b>Ahmed Hassan</b> to the team and post a volunteer role.
          </li>
          <li>
            <b>Switch to Yusuf Ali</b> → browse the community feed and workshops → apply to the volunteer role.
          </li>
          <li>
            <b>Back as Sarah</b> → accept Yusuf → mark the meeting held, add an update, and view the <b>Tracker</b>.
          </li>
          <li>
            <b>View a finished Case Study</b> on <b>/case-studies</b>.
          </li>
        </ol>
      </div>

      <div className="demo-persona-grid">
        {PERSONAS.map((persona) => {
          const Icon = persona.icon;
          const isBusy = loadingKey === persona.key;
          return (
            <div className="demo-persona-card" key={persona.key}>
              <div className="demo-persona-head">
                <span className="demo-persona-icon">
                  <Icon size={17} />
                </span>
                <div>
                  <div className="demo-persona-name-row">
                    <b>{persona.name}</b>
                    <span className="demo-pill">DEMO</span>
                  </div>
                  <small>{persona.role} · <code>{persona.email}</code></small>
                </div>
              </div>
              <p className="demo-persona-try">{persona.whatToTry}</p>
              <button
                type="button"
                className={`button ${persona.primary ? 'button-primary' : 'button-outline'} demo-persona-btn`}
                disabled={!isLoaded || loadingKey !== null}
                onClick={() => handlePersonaSignIn(persona.key)}
              >
                {isBusy ? (
                  <LoaderCircle className="spin" size={15} />
                ) : (
                  <Sparkles size={15} />
                )}
                {isBusy ? 'Signing in…' : persona.buttonLabel}
              </button>
            </div>
          );
        })}
      </div>

      {error && (
        <div className="form-error" role="alert" style={{ marginTop: 12 }}>
          {error}
        </div>
      )}

      <div
        className="demo-judge-bar"
        style={{
          marginTop: 16,
          padding: '12px 16px',
          borderRadius: 12,
          border: '1px solid rgba(127, 239, 242, 0.2)',
          background: 'rgba(11, 20, 51, 0.72)',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <ShieldCheck size={16} style={{ color: '#7FEFF2', flexShrink: 0 }} />
          <span style={{ fontSize: 13, color: '#F2F7FF', fontWeight: 600 }}>
            For buildathon judges: full-access account
          </span>
          <small style={{ fontSize: 12, color: '#9FB0D0' }}>
            Backup login: <code>judge@aiforislam.com</code> / <code>RamadanJudge2026!</code>
          </small>
        </div>
        <button
          type="button"
          className="button button-outline button-compact"
          disabled={!isLoaded || loadingKey !== null}
          onClick={() => handlePersonaSignIn('judge')}
        >
          {loadingKey === 'judge' ? <LoaderCircle className="spin" size={14} /> : <ShieldCheck size={14} />}
          Sign in as judge (one click)
        </button>
      </div>

      <div className="demo-reset-row">
        <small>Shared evaluation accounts — please do not enter personal information.</small>
        {confirmReset ? (
          <div className="demo-reset-confirm">
            <span>Restore starting demo state?</span>
            <button
              type="button"
              className="button button-primary button-compact"
              disabled={resetMutation.isPending}
              onClick={handleReset}
            >
              {resetMutation.isPending ? <LoaderCircle className="spin" size={13} /> : 'Confirm reset'}
            </button>
            <button
              type="button"
              className="button button-quiet button-compact"
              onClick={() => setConfirmReset(false)}
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="text-link demo-reset-link"
            onClick={() => setConfirmReset(true)}
          >
            <RotateCcw size={13} /> Reset demo data
          </button>
        )}
      </div>
    </div>
  );
}

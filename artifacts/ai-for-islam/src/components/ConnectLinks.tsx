import { Globe, Mail, MessageCircle, Share2, Youtube, Instagram, Linkedin, Facebook } from 'lucide-react';
import { SITE_LINKS } from '@/data/links';

function XBrandIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

function TikTokBrandIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.33 6.33 0 0 0-.79-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.33-6.34V8.69a8.18 8.18 0 0 0 4.78 1.52V6.76a4.85 4.85 0 0 1-1.01-.07z" />
    </svg>
  );
}

export function ConnectLinks({ compact = false }: { compact?: boolean }) {
  const socials = [
    { key: 'linkedin', href: SITE_LINKS.linkedin, label: 'AI for Islam on LinkedIn', icon: <Linkedin size={15} /> },
    { key: 'x', href: SITE_LINKS.x, label: 'AI for Islam on X', icon: <XBrandIcon /> },
    { key: 'instagram', href: SITE_LINKS.instagram, label: 'AI for Islam on Instagram', icon: <Instagram size={15} /> },
    { key: 'youtube', href: SITE_LINKS.youtube, label: 'AI for Islam on YouTube', icon: <Youtube size={15} /> },
    { key: 'facebook', href: SITE_LINKS.facebook, label: 'AI for Islam on Facebook', icon: <Facebook size={15} /> },
    { key: 'tiktok', href: SITE_LINKS.tiktok, label: 'AI for Islam on TikTok', icon: <TikTokBrandIcon /> },
    { key: 'whatsapp', href: SITE_LINKS.whatsapp, label: 'AI for Islam on WhatsApp', icon: <MessageCircle size={15} /> },
  ].filter((item) => item.href.trim().length > 0);

  const hasEmail = SITE_LINKS.contactEmail.trim().length > 0;
  const hasAnyExtra = socials.length > 0 || hasEmail;

  return (
    <div className={`connect-links ${compact ? 'connect-links-compact' : ''}`}>
      <div className="connect-links-row">
        <a
          href={SITE_LINKS.website}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Visit aiforislam.com"
          className="connect-pill"
        >
          <Globe size={15} />
          <span>aiforislam.com</span>
        </a>

        {hasEmail && (
          <a
            href={`mailto:${SITE_LINKS.contactEmail.trim()}`}
            aria-label={`Email ${SITE_LINKS.contactEmail.trim()}`}
            className="connect-pill"
          >
            <Mail size={15} />
            <span>Email</span>
          </a>
        )}

        {socials.map((s) => (
          <a
            key={s.key}
            href={s.href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={s.label}
            className="connect-icon-btn"
            title={s.label}
          >
            {s.icon}
          </a>
        ))}
      </div>

      {!hasAnyExtra && (
        <p className="connect-coming-soon">
          <Share2 size={12} /> More ways to connect are coming soon.
        </p>
      )}
    </div>
  );
}

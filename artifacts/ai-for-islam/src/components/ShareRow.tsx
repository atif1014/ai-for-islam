import { useState } from 'react';
import { Check, Copy, Linkedin, Mail, MessageCircle, Share2 } from 'lucide-react';

function XIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

export function ShareRow({ title, url }: { title: string; url?: string }) {
  const [copied, setCopied] = useState(false);
  const shareUrl = url || (typeof window !== 'undefined' ? window.location.href : 'https://app.aiforislam.com/');
  const encodedUrl = encodeURIComponent(shareUrl);
  const shareText = `${title} — AI for Islam`;
  const encodedText = encodeURIComponent(shareText);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="share-row" aria-label={`Share ${title}`}>
      <span className="share-row-label">
        <Share2 size={12} /> Share
      </span>
      <a
        href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Share on LinkedIn"
        className="share-btn"
        title="Share on LinkedIn"
      >
        <Linkedin size={13} />
      </a>
      <a
        href={`https://twitter.com/intent/tweet?text=${encodedText}&url=${encodedUrl}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Share on X"
        className="share-btn"
        title="Share on X"
      >
        <XIcon />
      </a>
      <a
        href={`https://wa.me/?text=${encodeURIComponent(`${shareText} ${shareUrl}`)}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Share on WhatsApp"
        className="share-btn"
        title="Share on WhatsApp"
      >
        <MessageCircle size={13} />
      </a>
      <a
        href={`mailto:?subject=${encodedText}&body=${encodeURIComponent(`${shareText}\n\n${shareUrl}`)}`}
        aria-label="Share via Email"
        className="share-btn"
        title="Share via Email"
      >
        <Mail size={13} />
      </a>
      <button
        type="button"
        className={`share-btn share-btn-copy ${copied ? 'is-copied' : ''}`}
        onClick={handleCopy}
        aria-label="Copy link"
      >
        {copied ? <Check size={13} /> : <Copy size={13} />}
        <span>{copied ? 'Copied' : 'Copy link'}</span>
      </button>
    </div>
  );
}

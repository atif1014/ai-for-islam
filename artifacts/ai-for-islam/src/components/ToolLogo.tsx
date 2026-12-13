import {
  siClaude,
  siCursor,
  siElevenlabs,
  siFigma,
  siGithubcopilot,
  siGoogle,
  siGooglegemini,
  siHuggingface,
  siNotebooklm,
  siNotion,
  siPerplexity,
  siReplit,
  siSuno,
  siV0,
  type SimpleIcon,
} from 'simple-icons';

const VERIFIED_ICONS: Record<string, SimpleIcon> = {
  claude: siClaude,
  cursor: siCursor,
  elevenlabs: siElevenlabs,
  figma: siFigma,
  githubcopilot: siGithubcopilot,
  google: siGoogle,
  googlegemini: siGooglegemini,
  huggingface: siHuggingface,
  notebooklm: siNotebooklm,
  notion: siNotion,
  perplexity: siPerplexity,
  replit: siReplit,
  suno: siSuno,
  v0: siV0,
};

function getMonogram(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

export function ToolLogo({ name, logoSlug }: { name: string; logoSlug: string | null }) {
  const icon = logoSlug ? VERIFIED_ICONS[logoSlug] : undefined;
  if (icon) {
    return (
      <span className="tool-logo-tile" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" role="img">
          <path d={icon.path} />
        </svg>
      </span>
    );
  }
  return (
    <span className="tool-logo-tile tool-logo-monogram" aria-hidden="true">
      {getMonogram(name)}
    </span>
  );
}

import { Link } from 'wouter';
import { ArrowLeft, AlertCircle } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-[#050A1F] px-4 text-[#F2F7FF]">
      <div className="w-full max-w-md rounded-2xl border border-[#00D9F5]/30 bg-[#0B1433]/85 p-8 shadow-2xl backdrop-blur-md">
        <div className="flex items-center gap-3 mb-3">
          <AlertCircle className="h-7 w-7 text-[#00D9F5]" />
          <h1 className="text-2xl font-bold text-[#F2F7FF]">Page not found</h1>
        </div>
        <p className="text-sm text-[#9FB0D0] mb-6">
          The page you are looking for doesn’t exist or may have moved.
        </p>
        <Link href="/" className="button button-primary">
          <ArrowLeft size={16} /> Back to AI for Islam
        </Link>
      </div>
    </div>
  );
}

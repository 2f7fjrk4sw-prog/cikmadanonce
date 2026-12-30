import React, { useState } from 'react';

interface CopyButtonProps {
  text: string;
  label: string;
  className?: string;
}

export const CopyButton: React.FC<CopyButtonProps> = ({ text, label, className = 'btn' }) => {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle');

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setState('copied');
    } catch {
      setState('failed');
    }
    setTimeout(() => setState('idle'), 2000);
  };

  return (
    <button type="button" className={className} onClick={() => void copy()}>
      {state === 'copied' ? 'Kopyalandı' : state === 'failed' ? 'Kopyalanamadı' : label}
    </button>
  );
};

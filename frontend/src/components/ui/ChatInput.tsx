'use client';

import { useState } from 'react';

/** 상황극 입력칸 */
export function ChatInput({ onSend, disabled, placeholder = '사장님 답을 써 보세요' }: { onSend: (text: string) => void; disabled?: boolean; placeholder?: string }) {
  const [text, setText] = useState('');
  const send = () => {
    const t = text.trim();
    if (!t) return;
    onSend(t);
    setText('');
  };
  return (
    <div className="flex items-end gap-2 border-t border-line bg-bg p-3">
      <textarea value={text} onChange={(e) => setText(e.target.value)} rows={2} maxLength={500} disabled={disabled} placeholder={placeholder}
        aria-label="답 쓰기" className="flex-1 resize-none rounded-input border border-line bg-soft px-3 py-2 text-[15px] outline-none focus:border-accent focus:bg-bg" />
      <button type="button" onClick={send} disabled={disabled || !text.trim()} aria-label="보내기" className="flex size-11 shrink-0 items-center justify-center rounded-full bg-accent text-bg transition active:scale-95 disabled:bg-off">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 19V5" /><path d="m5 12 7-7 7 7" /></svg>
      </button>
    </div>
  );
}

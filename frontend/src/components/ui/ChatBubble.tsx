/** 상황극 말풍선: customer(손님) 왼쪽, owner(사장님) 오른쪽 */
export function ChatBubble({ role, text }: { role: 'customer' | 'owner'; text: string }) {
  const mine = role === 'owner';
  return (
    <div className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
      <p className={`max-w-[80%] whitespace-pre-line rounded-[18px] px-4 py-2.5 text-[15px] leading-relaxed ${mine ? 'rounded-br-[6px] bg-accent text-bg' : 'rounded-bl-[6px] bg-soft text-ink'}`}>{text}</p>
    </div>
  );
}

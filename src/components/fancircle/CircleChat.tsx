import { useEffect, useRef, useState } from "react";
import { Lock, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useFanCirclePreview } from "./PreviewContext";
import { JoinButton } from "./SocialControls";

type Msg = { id: string; who: string; text: string; mine?: boolean; time: string };
/** Session-only preview chat. Nothing is sent or stored; real group chat awaits the company backend. */
const threads = new Map<string, Msg[]>();
const seed = (name: string): Msg[] => [
  { id: "s1", who: "Jordan (sample)", text: `Who's watching with ${name} this weekend? 🙌`, time: "7:02 PM" },
  { id: "s2", who: "Maya (sample)", text: "I'm in! Saving seats near the big screen.", time: "7:05 PM" },
  { id: "s3", who: "Chris (sample)", text: "Last watch party was unreal. Let's do it again 🔥", time: "7:09 PM" },
];
export function CircleChat({ id, name }: { id: string; name: string }) {
  const p = useFanCirclePreview(); const joined = p.joined.includes(id);
  const [msgs, setMsgs] = useState<Msg[]>(() => threads.get(id) ?? seed(name));
  const [text, setText] = useState(""); const end = useRef<HTMLDivElement>(null);
  useEffect(() => { threads.set(id, msgs); end.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, [id, msgs]);
  if (!joined) return <section className="fc-chat-locked"><Lock size={22} /><strong>Join to chat</strong><p>Members of {name} can chat with each other here.</p><JoinButton id={id} /></section>;
  const send = (e: React.FormEvent) => { e.preventDefault(); const t = text.trim(); if (!t) return; setMsgs(m => [...m, { id: crypto.randomUUID(), who: p.profile.name, text: t.slice(0, 500), mine: true, time: new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) }]); setText(""); };
  return <section className="fc-chat" aria-label={`${name} group chat`}>
    <div className="fc-chat-list" role="log" aria-live="polite">{msgs.map(m => <div key={m.id} className={`fc-chat-msg${m.mine ? " fc-chat-mine" : ""}`}>{!m.mine && <span className="fc-chat-avatar">{m.who.charAt(0)}</span>}<div><small>{m.mine ? "You" : m.who} · {m.time}</small><p>{m.text}</p></div></div>)}<div ref={end} /></div>
    <form className="fc-chat-input" onSubmit={send}><input aria-label="Message the group" placeholder="Message the group…" value={text} maxLength={500} onChange={e => setText(e.target.value)} /><Button type="submit" size="icon" aria-label="Send message" disabled={!text.trim()}><Send size={16} /></Button></form>
    <p className="fc-demo-note">Preview chat · messages stay on this device for this session and are not sent to other fans yet</p>
  </section>;
}

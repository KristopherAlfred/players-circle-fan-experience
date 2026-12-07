// Where a fan can send a FanCircle link. Each app is opened through its own public share link with the page's address and title;
// nothing is posted on the fan's behalf. Apps without a share link (Instagram, TikTok) get the link copied to paste in.
export type ShareTargetId = "messages" | "whatsapp" | "instagram" | "x" | "facebook" | "snapchat" | "telegram" | "threads" | "tiktok" | "reddit" | "email";
export type ShareTarget = { id: ShareTargetId; label: string; href?: string; newTab: boolean };

export function shareTargets(title: string, url: string): ShareTarget[] {
  const u = encodeURIComponent(url), t = encodeURIComponent(title), both = encodeURIComponent(`${title} ${url}`);
  return [
    { id: "messages", label: "Messages", href: `sms:?&body=${both}`, newTab: false },
    { id: "whatsapp", label: "WhatsApp", href: `https://wa.me/?text=${both}`, newTab: true },
    { id: "instagram", label: "Instagram", newTab: false },
    { id: "x", label: "X", href: `https://x.com/intent/post?text=${t}&url=${u}`, newTab: true },
    { id: "facebook", label: "Facebook", href: `https://www.facebook.com/sharer/sharer.php?u=${u}`, newTab: true },
    { id: "snapchat", label: "Snapchat", href: `https://www.snapchat.com/share?link=${u}`, newTab: true },
    { id: "telegram", label: "Telegram", href: `https://t.me/share/url?url=${u}&text=${t}`, newTab: true },
    { id: "threads", label: "Threads", href: `https://www.threads.net/intent/post?text=${both}`, newTab: true },
    { id: "tiktok", label: "TikTok", newTab: false },
    { id: "reddit", label: "Reddit", href: `https://www.reddit.com/submit?url=${u}&title=${t}`, newTab: true },
    { id: "email", label: "Email", href: `mailto:?subject=${t}&body=${both}`, newTab: false },
  ];
}

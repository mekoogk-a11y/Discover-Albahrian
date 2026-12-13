import { auth } from '../firebase';

export interface RealtimeMessage {
  event: string;
  room?: string;
  [key: string]: unknown;
}

type Listener = (msg: RealtimeMessage) => void;

class DiscoverRealtimeClient {
  private ws: WebSocket | null = null;
  private listeners = new Set<Listener>();
  private subscriptions = new Map<string, string | undefined>(); // room -> optional visitorToken
  private reconnectTimer: number | null = null;
  private keepAliveTimer: number | null = null;
  private lastToken: string | null = null;
  private isConnecting = false;

  private getWsUrl(): string {
    if (typeof window === 'undefined') return '';
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${proto}//${window.location.host}/ws`;
  }

  connect() {
    if (typeof window === 'undefined') return;
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }
    if (this.isConnecting) return;

    const url = this.getWsUrl();
    if (!url) return;

    this.isConnecting = true;
    try {
      const socket = new WebSocket(url);
      this.ws = socket;

      socket.onopen = async () => {
        this.isConnecting = false;
        await this.sendAuthIfAvailable();
        for (const [room, visitorToken] of this.subscriptions.entries()) {
          this.sendFrame({ type: 'subscribe', room, visitorToken });
        }
        if (this.keepAliveTimer) window.clearInterval(this.keepAliveTimer);
        this.keepAliveTimer = window.setInterval(() => {
          this.sendFrame({ type: 'ping' });
        }, 25000);
      };

      socket.onmessage = (evt) => {
        try {
          const parsed = JSON.parse(String(evt.data)) as RealtimeMessage;
          for (const cb of this.listeners) {
            cb(parsed);
          }
        } catch {
          // Ignore invalid JSON frames
        }
      };

      socket.onclose = () => {
        this.isConnecting = false;
        this.ws = null;
        if (this.keepAliveTimer) {
          window.clearInterval(this.keepAliveTimer);
          this.keepAliveTimer = null;
        }
        if (this.listeners.size > 0 && !this.reconnectTimer) {
          this.reconnectTimer = window.setTimeout(() => {
            this.reconnectTimer = null;
            this.connect();
          }, 3000);
        }
      };

      socket.onerror = () => {
        this.isConnecting = false;
      };
    } catch {
      this.isConnecting = false;
    }
  }

  private sendFrame(payload: Record<string, unknown>) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(payload));
    }
  }

  async sendAuthIfAvailable() {
    const user = auth.currentUser;
    if (!user) {
      this.lastToken = null;
      return;
    }
    try {
      const token = await user.getIdToken();
      if (token && token !== this.lastToken) {
        this.lastToken = token;
      }
      if (token) {
        this.sendFrame({ type: 'auth', idToken: token });
      }
    } catch {
      // Ignore auth refresh errors silently
    }
  }

  subscribeRoom(room: string, visitorToken?: string) {
    this.subscriptions.set(room, visitorToken);
    this.connect();
    this.sendFrame({ type: 'subscribe', room, visitorToken });
  }

  addListener(cb: Listener): () => void {
    this.listeners.add(cb);
    this.connect();
    return () => {
      this.listeners.delete(cb);
    };
  }
}

export const realtimeClient = new DiscoverRealtimeClient();

export async function pingRealtimeServer(params: {
  targetType: 'comments' | 'mailbox' | 'notification';
  targetId?: string;
  commentScope?: 'post' | 'news' | 'ad';
  recipientUid?: string;
}) {
  try {
    const user = auth.currentUser;
    if (!user) return;
    const token = await user.getIdToken();
    await fetch('/api/realtime/broadcast', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(params)
    });
  } catch {
    // Non-blocking real-time signal
  }
}

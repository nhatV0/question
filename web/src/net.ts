import type { ClientMsg, ServerMsg } from "../../src/protocol";

/** Kết nối tự nối lại. hello() được gọi mỗi lần nối, nên rớt mạng xong là về đúng chỗ cũ. */
export class Net {
  private ws: WebSocket | null = null;
  private tries = 0;
  private closed = false;
  private beat = 0;
  private waiting = 0;
  private again = 0;

  constructor(private pin: string, private hello: () => ClientMsg, private on: (m: ServerMsg) => void, private status: (online: boolean) => void) {
    this.open();
    addEventListener("online", this.wake);
    document.addEventListener("visibilitychange", this.wake);
  }
  send(m: ClientMsg) { if (this.ws?.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(m)); }
  close() {
    this.closed = true;
    clearInterval(this.beat); clearTimeout(this.again); clearTimeout(this.waiting);
    removeEventListener("online", this.wake);
    document.removeEventListener("visibilitychange", this.wake);
    this.ws?.close();
  }

  private wake = () => { if (!document.hidden && !this.closed && (!this.ws || this.ws.readyState >= WebSocket.CLOSING)) { this.tries = 0; this.open(); } };

  private open() {
    if (this.closed) return;
    clearTimeout(this.again);
    const ws = (this.ws = new WebSocket(`${location.protocol === "https:" ? "wss" : "ws"}://${location.host}/api/rooms/${this.pin}/ws`));
    ws.onopen = () => { this.tries = 0; this.status(true); this.send(this.hello()); };
    ws.onmessage = (e) => {
      clearTimeout(this.waiting);
      if (e.data === "pong") return;
      const m = JSON.parse(e.data) as ServerMsg;
      if (m.t === "bye" && !m.retry) this.close();
      this.on(m);
    };
    ws.onclose = () => {
      if (ws !== this.ws || this.closed) return;
      clearInterval(this.beat);
      this.status(false);
      // Giãn nhịp và lệch ngẫu nhiên, để cả lớp không nối lại cùng một lúc.
      this.again = window.setTimeout(() => this.open(), Math.min(8000, 400 * 2 ** this.tries++) * (0.6 + Math.random() * 0.8));
    };
    clearInterval(this.beat);
    this.beat = window.setInterval(() => {
      if (ws.readyState !== WebSocket.OPEN) return;
      ws.send("ping");
      clearTimeout(this.waiting);
      this.waiting = window.setTimeout(() => { ws.onclose = null; ws.close(); this.status(false); this.open(); }, 6000);
    }, 12000);
  }
}

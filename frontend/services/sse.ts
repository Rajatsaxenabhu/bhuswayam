import { useEffect, useRef, useState, useCallback } from 'react';
import { toast } from "sonner";
import { refreshAccessToken } from "@/services/api";

const BACKEND_BASE_URL = process.env.NEXT_PUBLIC_API_URL ;

function resolveSSEUrl(url: string): string {
  if (!url || /^https?:\/\//i.test(url)) return url;
  if (url.startsWith("/api")) return `${BACKEND_BASE_URL}${url}`;
  return url;
}

export function useSSE(url: string, options?: { reconnect?: boolean; withCredentials?: boolean }) {
  const sourceRef = useRef<AbortController | null>(null);
  const [messages, setMessages] = useState<string[]>([]);
  const [lastMessage, setLastMessage] = useState<string | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const reconnectInterval = useRef<NodeJS.Timeout | null>(null);
  const reconnectEnabled = useRef(options?.reconnect ?? false);
  const withCredentials = options?.withCredentials ?? true;

  useEffect(() => {
    reconnectEnabled.current = options?.reconnect ?? false;
  }, [options?.reconnect]);

  useEffect(() => {
    setMessages([]);
    setLastMessage(null);
    setIsConnected(false);

    if (!url) return;

    if (sourceRef.current) {
      sourceRef.current.abort();
      sourceRef.current = null;
    }

    if (reconnectInterval.current) {
      clearTimeout(reconnectInterval.current);
      reconnectInterval.current = null;
    }

    // EventSource cannot send an Authorization header, so stream with fetch.
    const controller = new AbortController();
    sourceRef.current = controller;

    const connect = async (retry = true, token?: string): Promise<void> => {
      const res = await fetch(resolveSSEUrl(url), {
        headers: {
          Accept: 'text/event-stream',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        credentials: withCredentials ? 'include' : 'same-origin',
        signal: controller.signal,
      });

      if (res.status === 401 && retry) {
        const newToken = await refreshAccessToken();
        return connect(false, newToken);
      }
      if (!res.ok || !res.body) throw new Error(`SSE failed: ${res.status}`);

      setIsConnected(true);
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split(/\r?\n\r?\n/);
        buffer = events.pop() ?? '';
        for (const evt of events) {
          const data = evt
            .split(/\r?\n/)
            .filter((l) => l.startsWith('data:'))
            .map((l) => l.slice(5).replace(/^ /, ''))
            .join('\n');
          if (data) {
            setMessages((prev) => [...prev, data]);
            setLastMessage(data);
          }
        }
      }
      setIsConnected(false);
    };

    connect().catch(() => {
      if (controller.signal.aborted) return;
      setIsConnected(false);
      sourceRef.current = null;
      if (!reconnectEnabled.current) toast.error('SSE connection error');
    });

    return () => {
      if (reconnectInterval.current) {
        clearTimeout(reconnectInterval.current);
        reconnectInterval.current = null;
      }
      controller.abort();
      sourceRef.current = null;
    };
  }, [url]);

  const disconnect = useCallback(() => {
    reconnectEnabled.current = false;
    if (reconnectInterval.current) {
      clearTimeout(reconnectInterval.current);
      reconnectInterval.current = null;
    }
    if (sourceRef.current) {
      sourceRef.current.abort();
      sourceRef.current = null;
    }
    setIsConnected(false);
    setMessages([]);
    setLastMessage(null);
  }, []);

  return {
    messages,
    lastMessage,
    isConnected,
    disconnect,
  };
}

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { AgentSnapshot } from "./agents/types";

export function useAgentLive(handle?: string) {
  const suffix = handle ? `?x=${encodeURIComponent(handle)}` : "";
  const [snapshot, setSnapshot] = useState<AgentSnapshot | null>(null);
  const [connected, setConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const sourceRef = useRef<EventSource | null>(null);
  const pollRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stopped = useRef(false);
  const suffixRef = useRef(suffix);
  suffixRef.current = suffix;

  const apply = useCallback((next: AgentSnapshot) => {
    setSnapshot(next);
    setLoading(false);
    setError(null);
  }, []);

  const fetchState = useCallback(async () => {
    const requestSuffix = suffix;
    try {
      const response = await fetch(`/api/agents/state${requestSuffix}`, { cache: "no-store" });
      if (!response.ok) throw new Error("The agent state could not be read.");
      const next = (await response.json()) as AgentSnapshot;
      if (suffixRef.current !== requestSuffix) return;
      apply(next);
    } catch (reason) {
      if (suffixRef.current !== requestSuffix) return;
      setLoading(false);
      setError(reason instanceof Error ? reason.message : "The agent stream is offline.");
    }
  }, [apply, suffix]);

  useEffect(() => {
    stopped.current = false;
    setSnapshot(null);
    setLoading(true);
    setConnected(false);
    setError(null);

    const startPolling = () => {
      if (pollRef.current || stopped.current) return;
      const poll = async () => {
        await fetchState();
        if (!stopped.current) {
          pollRef.current = setTimeout(() => void poll(), 15_000);
        }
      };
      pollRef.current = setTimeout(() => void poll(), 8_000);
    };

    void fetchState();

    try {
      const source = new EventSource(`/api/agents/stream${suffix}`);
      sourceRef.current = source;
      source.onopen = () => setConnected(true);
      source.onmessage = (event) => {
        try {
          const next = JSON.parse(event.data) as AgentSnapshot;
          if (suffixRef.current !== suffix) return;
          apply(next);
          setConnected(true);
          if (pollRef.current) {
            clearTimeout(pollRef.current);
            pollRef.current = null;
          }
        } catch {
          // Ignore a malformed frame and wait for the next one.
        }
      };
      source.onerror = () => {
        setConnected(false);
        startPolling();
      };
    } catch {
      setConnected(false);
      startPolling();
    }

    return () => {
      stopped.current = true;
      sourceRef.current?.close();
      sourceRef.current = null;
      if (pollRef.current) clearTimeout(pollRef.current);
      pollRef.current = null;
    };
  }, [apply, fetchState, suffix]);

  const refresh = useCallback(async () => {
    setChecking(true);
    try {
      const response = await fetch(`/api/agents/tick${suffix}`, { method: "POST", cache: "no-store" });
      if (!response.ok) throw new Error("The agents could not complete a check.");
      const payload = (await response.json()) as { ok?: boolean; observedAt?: number };
      if (payload.ok) await fetchState();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The agents could not complete a check.");
    } finally {
      setChecking(false);
    }
  }, [fetchState, suffix]);

  return { snapshot, connected, loading, checking, error, refresh };
}

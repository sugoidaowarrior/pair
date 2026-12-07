"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type Challenge = {
  handle: string;
  code: string;
  text: string;
};

function cleanHandle(value: string) {
  return value.trim().replace(/^@+/, "");
}

export function XVerify({
  handle,
  verified,
  onVerified
}: {
  handle: string;
  verified: boolean;
  onVerified: (handle: string) => void;
}) {
  const router = useRouter();
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [postUrl, setPostUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const normalized = cleanHandle(handle);
  const validHandle = /^[A-Za-z0-9_]{1,15}$/.test(normalized);

  useEffect(() => {
    if (challenge && challenge.handle.toLowerCase() !== normalized.toLowerCase()) {
      setChallenge(null);
      setPostUrl("");
      setError(null);
    }
  }, [challenge, normalized]);

  async function startChallenge() {
    if (!validHandle) {
      setError("Add the founder X handle first.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/x/challenge", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ handle: normalized })
      });
      const data = (await response.json()) as Partial<Challenge> & { ok?: boolean; error?: string };
      if (!response.ok || !data.ok || !data.code || !data.text || !data.handle) {
        throw new Error(data.error ?? "The X challenge could not be created.");
      }
      setChallenge({ handle: data.handle, code: data.code, text: data.text });
      setCopied(false);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The X challenge could not be created.");
    } finally {
      setBusy(false);
    }
  }

  async function copyChallenge() {
    if (!challenge) return;
    try {
      await navigator.clipboard.writeText(challenge.text);
      setCopied(true);
    } catch {
      setError("Copy the line by hand from the box.");
    }
  }

  async function verifyPost() {
    if (!challenge || !postUrl.trim()) {
      setError("Paste the link to the post that contains the code.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/x/verify", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          handle: challenge.handle,
          code: challenge.code,
          postUrl: postUrl.trim()
        })
      });
      const data = (await response.json()) as { ok?: boolean; error?: string; handle?: string };
      if (!response.ok || !data.ok || !data.handle) {
        throw new Error(data.error ?? "The X post could not be verified.");
      }
      setChallenge(null);
      setPostUrl("");
      setCopied(false);
      onVerified(data.handle);
      router.refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The X post could not be verified.");
    } finally {
      setBusy(false);
    }
  }

  if (verified) {
    return (
      <div className="x-verify is-verified">
        <div className="x-verify-head">
          <span className="x-verify-status">
            <i />
            X verified
          </span>
          <span className="x-verify-handle">@{normalized}</span>
        </div>
        <p className="x-verify-note">
          The proof agent reads this handle. The binding is stored as a signed cookie.
        </p>
      </div>
    );
  }

  return (
    <div className="x-verify">
      <div className="x-verify-head">
        <span className="x-verify-status">
          <i />
          X not verified
        </span>
        {!challenge && (
          <button className="x-verify-button" type="button" onClick={() => void startChallenge()} disabled={busy || !validHandle}>
            {busy ? "Opening..." : "Verify X"}
          </button>
        )}
      </div>

      {!challenge && (
        <p className="x-verify-note">
          Prove you control the X account. The agent gives you a code, you post it, and it reads the public post. No
          X password and no paid API.
        </p>
      )}

      {challenge && (
        <div className="x-verify-steps">
          <div className="x-verify-step">
            <span>1</span>
            <div>
              <b>Post this line on X.</b>
              <div className="x-verify-code">
                <code>{challenge.text}</code>
                <button type="button" onClick={() => void copyChallenge()}>
                  {copied ? "Copied" : "Copy"}
                </button>
              </div>
            </div>
          </div>
          <div className="x-verify-step">
            <span>2</span>
            <div>
              <b>Paste the link to the post.</b>
              <input
                value={postUrl}
                onChange={(event) => setPostUrl(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    void verifyPost();
                  }
                }}
                placeholder="https://x.com/yourhandle/status/..."
                autoComplete="off"
                spellCheck={false}
              />
            </div>
          </div>
          <button className="x-verify-button is-solid" type="button" onClick={() => void verifyPost()} disabled={busy}>
            {busy ? "Checking the post..." : "Verify post"}
          </button>
        </div>
      )}

      {error && <p className="x-verify-error">{error}</p>}
    </div>
  );
}

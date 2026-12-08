/**
 * Step 5 placeholder streamer.
 *
 * TODO (Step 6): Replace the simulated word-by-word stream below with a real
 * fetch() POST request to your FastAPI backend ("http://127.0.0.1:8000/chat")
 * and read the response stream using response.body.getReader() + TextDecoder.
 */

const API_BASE = "http://127.0.0.1:8000";

export async function streamChatResponse(messages, { onChunk, signal }) {
  const response = await fetch(`${API_BASE}/chat`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ messages }),
    signal,
  });

  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}`);
  }

  if (!response.body) {
    throw new Error("Streaming is not supported by this browser.");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder("utf-8");

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    const chunk = decoder.decode(value, { stream: true });
    if (chunk) {
      onChunk(chunk);
    }
  }

  const remaining = decoder.decode();
  if (remaining) {
    onChunk(remaining);
  }
}

export async function matchJobDescription(jobDescription) {
  const response = await fetch(`${API_BASE}/match`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ job_description: jobDescription }),
  });

  if (!response.ok) {
    let message = `Request failed with status ${response.status}`;
    try {
      const errorData = await response.json();
      if (errorData?.detail) {
        message =
          typeof errorData.detail === "string"
            ? errorData.detail
            : JSON.stringify(errorData.detail);
      }
    } catch {
      // Ignore non-JSON error body
    }
    throw new Error(message);
  }

  return response.json();
}

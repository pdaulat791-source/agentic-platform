export async function runAgentNetwork(prompt) {
  const res = await fetch("https://agentic-worker.pdaulat791.workers.dev", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Agent run failed");
  return data;
}

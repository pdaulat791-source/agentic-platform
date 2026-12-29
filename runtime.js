export class AgenticRuntime {
  constructor(manifestUrl = "./agent-network.json") {
    this.manifestUrl = manifestUrl;
    this.manifest = null;
  }

  async loadManifest() {
    const res = await fetch(this.manifestUrl, { cache: "no-store" });
    if (!res.ok) throw new Error("agent-network.json load nahi ho saki");
    this.manifest = await res.json();
    return this.manifest;
  }

  async callLLM({ baseUrl, apiKey, model, system, prompt }) {
    if (!apiKey) {
      return `[Demo Mode] ${system}: "${prompt.slice(0, 120)}" par structured output taiyar.`;
    }

    const endpoint = `${baseUrl.replace(/\/+$/, "")}/chat/completions`;
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: system },
          { role: "user", content: prompt }
        ],
        temperature: 0.3
      })
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`LLM API error (${res.status}): ${errText}`);
    }
    const data = await res.json();
    return data.choices?.[0]?.message?.content ?? "";
  }

  async runPipeline(goal, config, onStep) {
    if (!this.manifest) await this.loadManifest();

    const prompts = {
      planner: "Goal ko 3 clear steps aur subtasks me todo.",
      researcher: "In steps ke liye key facts, risks aur API/data needs nikalo.",
      reviewer: "Final actionable answer banao aur missing cheezein highlight karo."
    };

    let context = goal;
    const trace = [];

    for (const agent of this.manifest.agents) {
      onStep?.({ agent, status: "running", input: context });
      const output = await this.callLLM({
        ...config,
        system: `${agent.role}. ${prompts[agent.id] || "Task complete karo."}`,
        prompt: `Goal: ${goal}\nPrevious Context:\n${context}`
      });
      const entry = { agentId: agent.id, role: agent.role, output };
      trace.push(entry);
      context = output;
      onStep?.({ agent, status: "done", output });
    }

    return { finalOutput: context, trace };
  }
}

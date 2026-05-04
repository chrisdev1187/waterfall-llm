export interface Provider {
  name: string;
  key: string | undefined;
  url: string;
  model: (requestedModel: string) => string;
  extraHeaders?: Record<string, string>;
}

export interface ProviderResult {
  text: string;
  provider: string;
  inputTokens: number;
  outputTokens: number;
}

export class WaterfallOrchestrator {
  private providers: Provider[];

  constructor(providers: Provider[]) {
    this.providers = providers;
  }

  async tryProviders(
    messages: Array<{ role: string; content: string }>,
    system: string | undefined,
    maxTokens: number,
    requestedModel: string
  ): Promise<ProviderResult> {
    const oaiMessages: Array<{ role: string; content: string }> = [];
    if (system) oaiMessages.push({ role: "system", content: system });
    oaiMessages.push(...messages);

    const errors: string[] = [];

    for (const provider of this.orderedProviders(requestedModel)) {
      if (!provider.key) continue;

      try {
        const res = await fetch(provider.url, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${provider.key}`,
            ...provider.extraHeaders,
          },
          body: JSON.stringify({
            model: provider.model(requestedModel),
            max_tokens: maxTokens,
            messages: oaiMessages,
          }),
        });

        if (!res.ok) {
          const errText = await res.text();
          errors.push(`${provider.name}: ${res.status} — ${errText.slice(0, 200)}`);
          continue;
        }

        const data = await res.json() as any;
        const text = data.choices?.[0]?.message?.content ?? "";
        if (!text.trim()) continue;

        return {
          text,
          provider: provider.name,
          inputTokens: data.usage?.prompt_tokens ?? 0,
          outputTokens: data.usage?.completion_tokens ?? 0,
        };
      } catch (err) {
        errors.push(`${provider.name}: ${err}`);
      }
    }

    throw new Error(`All providers exhausted:\n${errors.join("\n")}`);
  }

  private orderedProviders(requestedModel: string): Provider[] {
    const pref = this.providers.find(p => requestedModel.startsWith(p.name + "/"))?.name;
    if (!pref) return this.providers;
    return [...this.providers].sort((a, b) => a.name === pref ? -1 : b.name === pref ? 1 : 0);
  }
}

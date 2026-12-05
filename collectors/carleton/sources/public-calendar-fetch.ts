import type { CalendarDependencies } from "./wordpress-calendar";

export async function fetchPublicText(url: string, dependencies?: CalendarDependencies): Promise<string> {
  const request = dependencies?.fetch ?? fetch;
  const sleep = dependencies?.sleep ?? ((ms: number) => new Promise((resolve) => setTimeout(resolve, ms)));
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await request(url, {
        signal: AbortSignal.timeout(15_000),
        headers: { "User-Agent": "CF3-Carleton-Free-Food-Finder/1.0" },
      });
      if (!response.ok) throw new Error(`Calendar returned HTTP ${response.status}`);
      return await response.text();
    } catch (error) {
      if (attempt === 3) throw error;
      await sleep(1000 * attempt);
    }
  }
}

const cityCache = new Map<string, string[]>();

interface IbgeMunicipio {
  id: number;
  nome: string;
}

export async function fetchCitiesByUf(uf: string): Promise<string[]> {
  const code = uf.trim().toUpperCase();
  if (!code || code === "ALL") return [];

  const cached = cityCache.get(code);
  if (cached) return cached;

  try {
    const res = await fetch(
      `https://servicodados.ibge.gov.br/api/v1/localidades/estados/${encodeURIComponent(code)}/municipios?orderBy=nome`,
      { headers: { Accept: "application/json" } },
    );
    if (!res.ok) return [];
    const data = (await res.json()) as IbgeMunicipio[];
    const names = data
      .map((item) => item.nome?.trim())
      .filter((n): n is string => Boolean(n));
    cityCache.set(code, names);
    return names;
  } catch {
    return [];
  }
}

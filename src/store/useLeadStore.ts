import { create } from "zustand";
import { toast } from "sonner";
import type { Lead } from "@/lib/leads";
import { searchRealLeads } from "@/lib/osmSearch";

export type SavedList = {
  id: string;
  name: string;
  niche: string;
  tags: string[];
  createdAt: string;
};

const STORAGE_KEY = "tlc.saved-lists";

type SortKey = "nome" | "endereco" | "instagram" | "site" | "telefone" | "nota" | "categoria";

type State = {
  leads: Lead[];
  loading: boolean;
  searching: boolean;
  isDemo: boolean;
  sourceLabel: string;
  keyword: string;
  niche: string;
  region: string;
  city: string;
  igEnabled: boolean;
  localQuery: string;
  minRating: number;
  fInstagram: boolean;
  fSite: boolean;
  fPhone: boolean;
  fCategory: string;
  sortKey: SortKey;
  sortAsc: boolean;
  selected: string[];
  savedLists: SavedList[];
  setLeads: (l: Lead[]) => void;
  setSearchResults: (leads: Lead[], meta: { isDemo: boolean; sourceLabel: string }) => void;
  setLoading: (v: boolean) => void;
  set: <K extends keyof State>(key: K, value: State[K]) => void;
  clearFilters: () => void;
  runSearch: (options?: { onlyInstagram?: boolean }) => Promise<void>;
  toggleSort: (key: SortKey) => void;
  toggleSelect: (id: string) => void;
  setSelection: (ids: string[]) => void;
  loadLists: () => void;
  addList: (l: Omit<SavedList, "id" | "createdAt">) => void;
  removeList: (id: string) => void;
};

export const useLeadStore = create<State>((set, get) => ({
  leads: [],
  loading: true,
  searching: false,
  isDemo: false,
  sourceLabel: "",
  keyword: "",
  niche: "all",
  region: "all",
  city: "",
  igEnabled: false,
  localQuery: "",
  minRating: 0,
  fInstagram: false,
  fSite: false,
  fPhone: false,
  fCategory: "all",
  sortKey: "nome",
  sortAsc: true,
  selected: [],
  savedLists: [],
  setLeads: (leads) => set({ leads }),
  setSearchResults: (leads, meta) =>
    set({
      leads,
      isDemo: meta.isDemo,
      sourceLabel: meta.sourceLabel,
      selected: [],
      localQuery: "",
      minRating: 0,
      fInstagram: false,
      fSite: false,
      fPhone: false,
      fCategory: "all",
    }),
  setLoading: (loading) => set({ loading }),
  set: (key, value) => set({ [key]: value } as never),
  clearFilters: () =>
    set({
      localQuery: "",
      minRating: 0,
      fInstagram: false,
      fSite: false,
      fPhone: false,
      fCategory: "all",
    }),
  runSearch: async (options) => {
    const { keyword, niche, region, city, searching } = get();
    if (searching) return;

    const onlyInstagram = options?.onlyInstagram ?? false;
    set({ searching: true });

    try {
      const result = await searchRealLeads({
        keyword,
        niche,
        region,
        city,
        onlyInstagram,
      });

      if (result.leads.length > 0) {
        get().setSearchResults(result.leads, {
          isDemo: false,
          sourceLabel: result.sourceLabel,
        });
        toast.success(
          `${result.leads.length} leads reais encontrados em ${result.locationLabel}.`,
        );
      } else {
        get().setSearchResults([], {
          isDemo: false,
          sourceLabel: result.sourceLabel,
        });
        toast.info(
          onlyInstagram
            ? `Nenhum negócio com tag de Instagram encontrado em ${result.locationLabel}. Tente buscar sem o filtro exclusivo de Instagram ou em uma capital.`
            : `Nenhum lead encontrado em ${result.locationLabel}. Tente um termo mais amplo ou informe outra cidade/estado.`,
        );
      }
    } catch {
      toast.error("Não foi possível consultar o OpenStreetMap agora. Tente novamente em instantes.");
    } finally {
      set({ searching: false });
    }
  },
  toggleSort: (key) =>
    set((s) => (s.sortKey === key ? { sortAsc: !s.sortAsc } : { sortKey: key, sortAsc: true })),
  toggleSelect: (id) =>
    set((s) => ({
      selected: s.selected.includes(id)
        ? s.selected.filter((x) => x !== id)
        : [...s.selected, id],
    })),
  setSelection: (selected) => set({ selected }),
  loadLists: () => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      set({ savedLists: raw ? (JSON.parse(raw) as SavedList[]) : [] });
    } catch {
      set({ savedLists: [] });
    }
  },
  addList: (l) => {
    const next = [
      ...get().savedLists,
      { ...l, id: crypto.randomUUID(), createdAt: new Date().toISOString() },
    ];
    set({ savedLists: next });
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  },
  removeList: (id) => {
    const next = get().savedLists.filter((l) => l.id !== id);
    set({ savedLists: next });
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  },
}));

export function filterLeads(s: State): Lead[] {
  const q = s.localQuery.trim().toLowerCase();
  const out = s.leads.filter((l) => {
    if (
      q &&
      !`${l.nome} ${l.endereco} ${l.telefone ?? ""} ${l.categoria}`.toLowerCase().includes(q)
    ) {
      return false;
    }
    if (s.fCategory !== "all" && l.categoria !== s.fCategory) return false;
    if (s.fInstagram && !l.instagram) return false;
    if (s.fSite && !l.site) return false;
    if (s.fPhone && !l.telefone) return false;
    if (s.minRating > 0 && (l.nota ?? -1) < s.minRating) return false;
    return true;
  });
  const dir = s.sortAsc ? 1 : -1;
  return out.sort((a, b) => {
    const av = a[s.sortKey];
    const bv = b[s.sortKey];
    if (av === null) return 1;
    if (bv === null) return -1;
    if (typeof av === "number" && typeof bv === "number") return (av - bv) * dir;
    return String(av).localeCompare(String(bv), "pt-BR") * dir;
  });
}

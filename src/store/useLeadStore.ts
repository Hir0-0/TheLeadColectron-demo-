import { create } from "zustand";
import { toast } from "sonner";
import {
  computeLeadScore,
  normalizeLeads,
  type Lead,
  type LeadAuditSummary,
  type LeadStatus,
  type ScoreProfile,
} from "@/lib/leads";
import type { RadiusLevel } from "@/lib/osmSearch";
import {
  loadApiSettings,
  saveApiSettings,
  type ApiSettings,
} from "@/lib/googlePlaces";
import {
  loadAiSettings,
  saveAiSettings,
  type AiSettings,
  type LeadPitchDraft,
} from "@/lib/aiProviders";
import type { AiVisibilityResult } from "@/lib/aiVisibility";
import { loadPageSpeedKey, savePageSpeedKey } from "@/lib/siteAudit";
import {
  loadDataForSeoSettings,
  saveDataForSeoSettings,
  type DataForSeoSettings,
} from "@/lib/keywordResearch";
import { runUnifiedLeadSearch } from "@/lib/searchEngine";

export type SavedList = {
  id: string;
  name: string;
  niche: string;
  tags: string[];
  createdAt: string;
};

const STORAGE_KEY = "tlc.saved-lists";
const STATUS_STORAGE_KEY = "tlc.lead-statuses";

type SortKey =
  | "nome"
  | "endereco"
  | "instagram"
  | "site"
  | "telefone"
  | "nota"
  | "categoria"
  | "score";

function loadStatuses(): Record<string, LeadStatus> {
  try {
    const raw = localStorage.getItem(STATUS_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, LeadStatus>) : {};
  } catch {
    return {};
  }
}

function persistStatuses(statuses: Record<string, LeadStatus>): void {
  try {
    localStorage.setItem(STATUS_STORAGE_KEY, JSON.stringify(statuses));
  } catch {
    // ignore storage quota errors
  }
}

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
  radiusLevel: RadiusLevel;
  appendMode: boolean;
  igEnabled: boolean;
  scoreProfile: ScoreProfile;
  localQuery: string;
  minRating: number;
  minScore: number;
  fInstagram: boolean;
  fNoInstagram: boolean;
  fSite: boolean;
  fNoSite: boolean;
  fPhone: boolean;
  fWhatsapp: boolean;
  fCategory: string;
  fStatus: "all" | LeadStatus;
  sortKey: SortKey;
  sortAsc: boolean;
  selected: string[];
  savedLists: SavedList[];
  leadStatuses: Record<string, LeadStatus>;
  apiSettings: ApiSettings;
  aiSettings: AiSettings;
  pageSpeedKey: string;
  dataForSeoSettings: DataForSeoSettings;
  leadAudits: Record<string, LeadAuditSummary>;
  aiVisibilityMap: Record<string, AiVisibilityResult>;
  leadPitches: Record<string, LeadPitchDraft>;
  setLeads: (l: Lead[]) => void;
  setSearchResults: (leads: Lead[], meta: { isDemo: boolean; sourceLabel: string }) => void;
  setLoading: (v: boolean) => void;
  set: <K extends keyof State>(key: K, value: State[K]) => void;
  clearFilters: () => void;
  runSearch: (options?: { onlyInstagram?: boolean }) => Promise<void>;
  toggleSort: (key: SortKey) => void;
  toggleSelect: (id: string) => void;
  setSelection: (ids: string[]) => void;
  removeLeads: (ids: string[]) => void;
  setLeadStatus: (id: string, status: LeadStatus) => void;
  updateApiSettings: (patch: Partial<ApiSettings>) => void;
  updateAiSettings: (patch: Partial<AiSettings>) => void;
  setPageSpeedKey: (key: string) => void;
  updateDataForSeoSettings: (patch: Partial<DataForSeoSettings>) => void;
  setLeadAudit: (leadId: string, audit: LeadAuditSummary) => void;
  setAiVisibility: (leadId: string, result: AiVisibilityResult) => void;
  setLeadPitch: (leadId: string, pitch: LeadPitchDraft) => void;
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
  radiusLevel: "city",
  appendMode: false,
  igEnabled: false,
  scoreProfile: "opportunity",
  localQuery: "",
  minRating: 0,
  minScore: 0,
  fInstagram: false,
  fNoInstagram: false,
  fSite: false,
  fNoSite: false,
  fPhone: false,
  fWhatsapp: false,
  fCategory: "all",
  fStatus: "all",
  sortKey: "score",
  sortAsc: false,
  selected: [],
  savedLists: [],
  leadStatuses: loadStatuses(),
  apiSettings: loadApiSettings(),
  aiSettings: loadAiSettings(),
  pageSpeedKey: loadPageSpeedKey(),
  dataForSeoSettings: loadDataForSeoSettings(),
  leadAudits: {},
  aiVisibilityMap: {},
  leadPitches: {},
  setLeads: (leads) => set({ leads }),
  setSearchResults: (leads, meta) =>
    set({
      leads,
      isDemo: meta.isDemo,
      sourceLabel: meta.sourceLabel,
      selected: [],
      localQuery: "",
      minRating: 0,
      minScore: 0,
      fInstagram: false,
      fNoInstagram: false,
      fSite: false,
      fNoSite: false,
      fPhone: false,
      fWhatsapp: false,
      fCategory: "all",
      fStatus: "all",
    }),
  setLoading: (loading) => set({ loading }),
  set: (key, value) => set({ [key]: value } as never),
  clearFilters: () =>
    set({
      localQuery: "",
      minRating: 0,
      minScore: 0,
      fInstagram: false,
      fNoInstagram: false,
      fSite: false,
      fNoSite: false,
      fPhone: false,
      fWhatsapp: false,
      fCategory: "all",
      fStatus: "all",
    }),
  runSearch: async (options) => {
    const {
      keyword,
      niche,
      region,
      city,
      radiusLevel,
      appendMode,
      apiSettings,
      leads: currentLeads,
      searching,
    } = get();
    if (searching) return;

    const onlyInstagram = options?.onlyInstagram ?? false;
    set({ searching: true });

    try {
      const result = await runUnifiedLeadSearch({
        keyword,
        niche,
        region,
        city,
        radiusLevel,
        onlyInstagram,
        apiSettings,
      });

      for (const warn of result.warnings) {
        toast.warning(warn);
      }

      if (result.leads.length > 0) {
        if (appendMode && currentLeads.length > 0) {
          const merged = normalizeLeads([...currentLeads, ...result.leads]);
          const addedCount = merged.length - currentLeads.length;
          set({
            leads: merged,
            isDemo: false,
            sourceLabel: result.sourceLabel,
          });
          toast.success(
            addedCount > 0
              ? `+${addedCount} novos leads adicionados (${merged.length} no total) de ${result.locationLabel}.`
              : `Busca concluída em ${result.locationLabel} (${result.leads.length} encontrados, todos já estavam na lista).`,
          );
        } else {
          get().setSearchResults(result.leads, {
            isDemo: false,
            sourceLabel: result.sourceLabel,
          });
          toast.success(
            `${result.leads.length} leads reais encontrados em ${result.locationLabel}.`,
          );
        }
      } else {
        if (!appendMode) {
          get().setSearchResults([], {
            isDemo: false,
            sourceLabel: result.sourceLabel,
          });
        }
        toast.info(
          onlyInstagram
            ? `Nenhum negócio com tag de Instagram encontrado em ${result.locationLabel}. Tente buscar sem o filtro exclusivo de Instagram ou em uma capital.`
            : `Nenhum lead encontrado em ${result.locationLabel}. Tente ampliar o raio ou usar outro termo.`,
        );
      }
    } catch {
      toast.error("Não foi possível concluir a busca agora. Tente novamente em instantes.");
    } finally {
      set({ searching: false });
    }
  },
  toggleSort: (key) =>
    set((s) =>
      s.sortKey === key
        ? { sortAsc: !s.sortAsc }
        : { sortKey: key, sortAsc: key !== "score" && key !== "nota" },
    ),
  toggleSelect: (id) =>
    set((s) => ({
      selected: s.selected.includes(id)
        ? s.selected.filter((x) => x !== id)
        : [...s.selected, id],
    })),
  setSelection: (selected) => set({ selected }),
  removeLeads: (ids) => {
    const idSet = new Set(ids);
    set((s) => ({
      leads: s.leads.filter((l) => !idSet.has(l.id)),
      selected: s.selected.filter((id) => !idSet.has(id)),
    }));
  },
  setLeadStatus: (id, status) => {
    const next = { ...get().leadStatuses, [id]: status };
    set({ leadStatuses: next });
    persistStatuses(next);
  },
  updateApiSettings: (patch) => {
    const next: ApiSettings = { ...get().apiSettings, ...patch };
    set({ apiSettings: next });
    saveApiSettings(next);
  },
  updateAiSettings: (patch) => {
    const next: AiSettings = { ...get().aiSettings, ...patch };
    set({ aiSettings: next });
    saveAiSettings(next);
  },
  setPageSpeedKey: (key) => {
    const trimmed = key.trim();
    set({ pageSpeedKey: trimmed });
    savePageSpeedKey(trimmed);
  },
  updateDataForSeoSettings: (patch) => {
    const next: DataForSeoSettings = { ...get().dataForSeoSettings, ...patch };
    set({ dataForSeoSettings: next });
    saveDataForSeoSettings(next);
  },
  setLeadAudit: (leadId, audit) => {
    set((s) => ({
      leadAudits: { ...s.leadAudits, [leadId]: audit },
      leads: s.leads.map((l) => (l.id === leadId ? { ...l, audit } : l)),
    }));
  },
  setAiVisibility: (leadId, result) => {
    set((s) => ({
      aiVisibilityMap: { ...s.aiVisibilityMap, [leadId]: result },
    }));
  },
  setLeadPitch: (leadId, pitch) => {
    set((s) => ({
      leadPitches: { ...s.leadPitches, [leadId]: pitch },
    }));
  },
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
      !`${l.nome} ${l.endereco} ${l.telefone ?? ""} ${l.email ?? ""} ${l.categoria}`
        .toLowerCase()
        .includes(q)
    ) {
      return false;
    }
    if (s.fCategory !== "all" && l.categoria !== s.fCategory) return false;
    if (s.fInstagram && !l.instagram) return false;
    if (s.fNoInstagram && l.instagram) return false;
    if (s.fSite && !l.site) return false;
    if (s.fNoSite && l.site) return false;
    if (s.fPhone && !l.telefone) return false;
    if (s.fWhatsapp && !l.whatsapp) return false;
    if (s.minRating > 0 && (l.nota ?? -1) < s.minRating) return false;
    if (s.minScore > 0 && computeLeadScore(l, s.scoreProfile).score < s.minScore) {
      return false;
    }
    if (s.fStatus !== "all") {
      const st = s.leadStatuses[l.id] ?? "novo";
      if (st !== s.fStatus) return false;
    }
    return true;
  });

  const dir = s.sortAsc ? 1 : -1;
  return out.sort((a, b) => {
    if (s.sortKey === "score") {
      const sa = computeLeadScore(a, s.scoreProfile).score;
      const sb = computeLeadScore(b, s.scoreProfile).score;
      if (sa !== sb) return (sa - sb) * dir;
      return a.nome.localeCompare(b.nome, "pt-BR");
    }
    const av = a[s.sortKey];
    const bv = b[s.sortKey];
    if (av === null) return 1;
    if (bv === null) return -1;
    if (typeof av === "number" && typeof bv === "number") return (av - bv) * dir;
    return String(av).localeCompare(String(bv), "pt-BR") * dir;
  });
}

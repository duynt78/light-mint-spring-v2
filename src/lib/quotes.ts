import { create } from "zustand";
import type { Quote } from "@/lib/market-api";

type Book = {
  quotes: Quote[];
  error: string;
  loading: boolean;
  setQuotes: (quotes: Quote[]) => void;
  setError: (error: string) => void;
  setLoading: (loading: boolean) => void;
};

export const useQuotes = create<Book>((set) => ({
  quotes: [],
  error: "",
  loading: true,
  setQuotes: (quotes) => set({ quotes, error: "", loading: false }),
  setError: (error) => set({ error, loading: false }),
  setLoading: (loading) => set({ loading }),
}));

export function priceOf(quotes: Quote[], symbol: string): number | undefined {
  return quotes.find((q) => q.symbol === symbol)?.price;
}

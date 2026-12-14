import { useEffect, useState } from "react";
import {
  CalendarIcon,
  Check,
  ChevronsUpDown,
  RotateCcw,
  Search,
  X,
} from "lucide-react";
import type { DateRange } from "react-day-picker";
import type {
  ListActivitiesQuery,
  Segment,
  UserDto,
  VisitStatus,
} from "@visit-flow/shared";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  formatDisplayDate,
  formatLocalIsoDate,
  parseLocalIsoDate,
} from "@/lib/date";
import { cn } from "@/lib/utils";

import { useSalesUsersQuery } from "./use-activities";

interface ActivityFiltersProps {
  filters: ListActivitiesQuery;
  currentUser: UserDto;
  onChange: (next: Partial<ListActivitiesQuery>) => void;
  onReset: () => void;
  hasActiveFilters: boolean;
}

export function ActivityFilters({
  filters,
  currentUser,
  onChange,
  onReset,
  hasActiveFilters,
}: ActivityFiltersProps) {
  const [searchText, setSearchText] = useState(filters.search ?? "");
  const [dateOpen, setDateOpen] = useState(false);
  const [salesOpen, setSalesOpen] = useState(false);
  const [salesSearch, setSalesSearch] = useState("");
  const [debouncedSalesSearch, setDebouncedSalesSearch] = useState("");
  const [selectedSalesName, setSelectedSalesName] = useState<string | null>(
    null,
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSalesSearch(salesSearch);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [salesSearch]);

  const isAdmin = currentUser.role === "ADMIN";
  const salesQuery = useSalesUsersQuery(
    isAdmin && (salesOpen || Boolean(filters.salesId)),
    debouncedSalesSearch,
  );
  const salesOptions = salesQuery.data ?? [];

  useEffect(() => {
    if (!filters.salesId) {
      setSelectedSalesName(null);
      return;
    }
    const matched = salesOptions.find((s) => s.id === filters.salesId);
    if (matched) {
      setSelectedSalesName(matched.name);
    }
  }, [filters.salesId, salesOptions]);

  useEffect(() => {
    setSearchText(filters.search ?? "");
  }, [filters.search]);

  useEffect(() => {
    const trimmed = searchText.trim();
    const current = (filters.search ?? "").trim();
    if (trimmed === current) return;

    const timer = window.setTimeout(() => {
      onChange({ search: trimmed || undefined });
    }, 300);

    return () => window.clearTimeout(timer);
  }, [searchText, filters.search, onChange]);

  const selectedRange: DateRange | undefined =
    filters.from || filters.to
      ? {
          from: parseLocalIsoDate(filters.from),
          to: parseLocalIsoDate(filters.to),
        }
      : undefined;

  const dateLabel = (() => {
    if (filters.from && filters.to) {
      if (filters.from === filters.to) {
        return formatDisplayDate(filters.from);
      }
      return `${formatDisplayDate(filters.from)} - ${formatDisplayDate(filters.to)}`;
    }
    if (filters.from) {
      return `Mulai ${formatDisplayDate(filters.from)}`;
    }
    return "Pilih rentang tanggal";
  })();

  const handleReset = () => {
    setSearchText("");
    onReset();
  };

  return (
    <search aria-label="Filter daftar kunjungan">
      <div className="rounded-lg border bg-card p-4">
        <div
          className={cn(
            "grid gap-3 grid-cols-1",
            currentUser.role === "ADMIN"
              ? "lg:grid-cols-[minmax(200px,1.5fr)_140px_170px_180px_230px_auto]"
              : "lg:grid-cols-[minmax(220px,1.6fr)_150px_180px_240px_auto]",
          )}
        >
          <div className="space-y-1.5">
            <Label htmlFor="filter-search">Cari entitas</Label>
            <div className="relative">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                id="filter-search"
                type="search"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Cari nama instansi atau perusahaan..."
                className="pl-9"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="filter-segment">Segmen</Label>
            <Select
              value={filters.segment ?? "ALL"}
              onValueChange={(value) =>
                onChange({
                  segment: value === "ALL" ? undefined : (value as Segment),
                })
              }
            >
              <SelectTrigger id="filter-segment" className="w-full">
                <SelectValue placeholder="Semua segmen" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Semua segmen</SelectItem>
                <SelectItem value="B2G">B2G</SelectItem>
                <SelectItem value="B2B">B2B</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="filter-status">Status</Label>
            <Select
              value={filters.status ?? "ALL"}
              onValueChange={(value) =>
                onChange({
                  status: value === "ALL" ? undefined : (value as VisitStatus),
                })
              }
            >
              <SelectTrigger id="filter-status" className="w-full">
                <SelectValue placeholder="Semua status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Semua status</SelectItem>
                <SelectItem value="NOT_VISITED">Belum Dikunjungi</SelectItem>
                <SelectItem value="VISITED">Sudah Dikunjungi</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {isAdmin && (
            <div className="space-y-1.5">
              <Label htmlFor="filter-sales">Sales</Label>
              <Popover open={salesOpen} onOpenChange={setSalesOpen}>
                <PopoverTrigger asChild>
                  <Button
                    id="filter-sales"
                    type="button"
                    variant="outline"
                    role="combobox"
                    aria-expanded={salesOpen}
                    className="w-full justify-between font-normal"
                  >
                    <span className="truncate">
                      {filters.salesId
                        ? (selectedSalesName ?? "Sales terpilih")
                        : "Semua sales"}
                    </span>
                    <ChevronsUpDown
                      aria-hidden="true"
                      className="size-4 shrink-0 opacity-50"
                    />
                  </Button>
                </PopoverTrigger>
                <PopoverContent
                  className="w-[var(--radix-popover-trigger-width)] p-0"
                  align="start"
                >
                  <Command shouldFilter={false}>
                    <CommandInput
                      value={salesSearch}
                      onValueChange={setSalesSearch}
                      placeholder="Cari nama sales..."
                    />
                    <CommandList>
                      {salesQuery.isLoading ? (
                        <div className="py-4 text-center text-sm text-muted-foreground">
                          Mencari sales...
                        </div>
                      ) : (
                        <>
                          <CommandGroup>
                            <CommandItem
                              value="ALL"
                              onSelect={() => {
                                setSelectedSalesName(null);
                                onChange({ salesId: undefined });
                                setSalesOpen(false);
                              }}
                              className="flex items-center justify-between"
                            >
                              <span>Semua sales</span>
                              <Check
                                aria-hidden="true"
                                className={cn(
                                  "size-4",
                                  !filters.salesId ? "opacity-100" : "opacity-0",
                                )}
                              />
                            </CommandItem>
                            {salesOptions.map((sales) => (
                              <CommandItem
                                key={sales.id}
                                value={sales.id}
                                onSelect={() => {
                                  setSelectedSalesName(sales.name);
                                  onChange({ salesId: sales.id });
                                  setSalesOpen(false);
                                }}
                                className="flex items-center justify-between"
                              >
                                <span className="truncate">{sales.name}</span>
                                <Check
                                  aria-hidden="true"
                                  className={cn(
                                    "size-4",
                                    filters.salesId === sales.id
                                      ? "opacity-100"
                                      : "opacity-0",
                                  )}
                                />
                              </CommandItem>
                            ))}
                          </CommandGroup>
                          {salesOptions.length === 0 && (
                            <CommandEmpty>Sales tidak ditemukan.</CommandEmpty>
                          )}
                        </>
                      )}
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="filter-date-range">Tanggal kunjungan</Label>
            <Popover open={dateOpen} onOpenChange={setDateOpen}>
              <PopoverTrigger asChild>
                <Button
                  id="filter-date-range"
                  type="button"
                  variant="outline"
                  className={cn(
                    "w-full justify-start text-left font-normal",
                    !filters.from && !filters.to && "text-muted-foreground",
                  )}
                >
                  <CalendarIcon
                    aria-hidden="true"
                    className="size-4 shrink-0"
                  />
                  <span className="truncate">{dateLabel}</span>
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="range"
                  selected={selectedRange}
                  onSelect={(range) => {
                    const nextFrom = range?.from
                      ? formatLocalIsoDate(range.from)
                      : undefined;
                    const nextTo = range?.to
                      ? formatLocalIsoDate(range.to)
                      : undefined;
                    onChange({ from: nextFrom, to: nextTo });
                  }}
                  numberOfMonths={1}
                />
                {(filters.from || filters.to) && (
                  <div className="flex items-center justify-between border-t px-3 py-2">
                    <span className="text-xs text-muted-foreground">
                      Rentang bersifat inklusif
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        onChange({ from: undefined, to: undefined });
                        setDateOpen(false);
                      }}
                    >
                      <X aria-hidden="true" className="size-3.5" />
                      Hapus tanggal
                    </Button>
                  </div>
                )}
              </PopoverContent>
            </Popover>
          </div>

          <div className="flex items-end">
            <Button
              type="button"
              variant="outline"
              onClick={handleReset}
              disabled={!hasActiveFilters}
              className="w-full lg:w-auto"
            >
              <RotateCcw aria-hidden="true" className="size-4" />
              Reset
            </Button>
          </div>
        </div>
      </div>
    </search>
  );
}

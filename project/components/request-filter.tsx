"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Search, CalendarIcon } from "lucide-react"
import { format } from "date-fns"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils"

interface RequestFilterProps {
  onFilter: (filters: any) => void
}

export default function RequestFilter({ onFilter }: RequestFilterProps) {
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined)
  const [dateFilter, setDateFilter] = useState<"alles" | "vandaag" | "morgen" | "aangepast">("alles")

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    applyFilters()
  }

  const handleDateSelect = (date: Date | undefined) => {
    setSelectedDate(date)
    setDateFilter("aangepast")

    onFilter({
      searchTerm,
      date,
      dateFilter: "aangepast",
    })
  }

  const handleDateFilterClick = (filter: "alles" | "vandaag" | "morgen") => {
    setDateFilter(filter)
    setSelectedDate(undefined)

    onFilter({
      searchTerm,
      dateFilter: filter,
      date:
          filter === "vandaag"
              ? new Date()
              : filter === "morgen"
                  ? new Date(new Date().setDate(new Date().getDate() + 1))
                  : undefined,
    })
  }

  const applyFilters = () => {
    onFilter({
      searchTerm,
      dateFilter,
      date: selectedDate,
    })
  }

  const resetFilters = () => {
    setSearchTerm("")
    setSelectedDate(undefined)
    setDateFilter("alles")
    onFilter({})
  }

  return (
      <div className="mb-6">
        <div className="flex flex-col sm:flex-row gap-4">
          <form onSubmit={handleSearch} className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={18} />
            <Input
                placeholder="Search requests..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
            />
          </form>
          <div className="flex flex-wrap gap-2">
            <Button variant={dateFilter === "alles" ? "default" : "outline"} onClick={() => handleDateFilterClick("alles")}>
              Alles
            </Button>
            <Button
                variant={dateFilter === "vandaag" ? "default" : "outline"}
                onClick={() => handleDateFilterClick("vandaag")}
            >
              Vandaag
            </Button>
            <Button
                variant={dateFilter === "morgen" ? "default" : "outline"}
                onClick={() => handleDateFilterClick("morgen")}
            >
              Morgen
            </Button>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                    variant={dateFilter === "aangepast" ? "default" : "outline"}
                    className={cn("justify-start text-left font-normal", !selectedDate && "text-muted-foreground")}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {selectedDate ? format(selectedDate, "PPP") : "Pick a date"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="end">
                <Calendar mode="single" selected={selectedDate} onSelect={handleDateSelect} initialFocus />
              </PopoverContent>
            </Popover>
            {(dateFilter !== "alles" || searchTerm) && (
                <Button variant="ghost" onClick={resetFilters}>
                  Clear
                </Button>
            )}
          </div>
        </div>
      </div>
  )
}

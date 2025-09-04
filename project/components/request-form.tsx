"use client"

import type React from "react"
import { useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { format } from "date-fns"
import { CalendarIcon, Loader2 } from "lucide-react"
import { cn } from "@/lib/utils"
import { Input } from "@/components/ui/input"
import { useAuth } from "@/context/auth-context"
import { API_BASE_URL } from "../../Projects/ai-voice-agent-frontend/lib/api-config"
import {RequestStatus} from "@/enums/RequestStatus";

export default function RequestForm({ professionalId, professionalName }: { professionalId: number; professionalName: string }) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const categoryParam = searchParams.get("category")
  const locationParam = searchParams.get("location")
  const categoryId = categoryParam ? Number(categoryParam) : null
  const locationId = locationParam ? Number(locationParam) : null
  const { token } = useAuth()

  const [date, setDate] = useState<Date | undefined>(undefined)
  const [product, setProduct] = useState<string>("")
  const [description, setDescription] = useState<string>("")
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!token || !date || !product || !description || !categoryId || !locationId) return

    setIsSubmitting(true)

    try {
      const res = await fetch(`${API_BASE_URL}/request/add`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          professionalId,
          categories: [categoryId],
          item: product,
          description,
          location: locationId,
          date: date.toISOString().slice(0, 10),
          status: RequestStatus.pending,
        }),
      })
      if (!res.ok) throw new Error("Failed to submit request")
      router.push(`/`)
    } catch (error) {
      console.error(error)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="date">Voorkeursdatum</Label>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                  id="date"
                  variant="outline"
                  className={cn(
                      "w-full justify-start text-left font-normal",
                      !date && "text-muted-foreground"
                  )}
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {date ? format(date, "PPP") : "Selecteer datum"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0">
              <Calendar mode="single" selected={date} onSelect={setDate} initialFocus />
            </PopoverContent>
          </Popover>
        </div>

        <div className="space-y-2">
          <Label htmlFor="product">Product</Label>
          <Input
              id="product"
              value={product}
              onChange={(e) => setProduct(e.target.value)}
              placeholder="Bijv. iPhone 12"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="description">Beschrijf waar je hulp bij nodig hebt</Label>
          <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Vertel ons over het item dat je overweegt en wat voor hulp je nodig hebt..."
              rows={4}
          />
        </div>

        <Button
            type="submit"
            className="w-full"
            disabled={!date || !product || !description || isSubmitting}
        >
          {isSubmitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Verwerken...
              </>
          ) : (
              `Vraag ${professionalName} om hulp`
          )}
        </Button>
      </form>
  )
}

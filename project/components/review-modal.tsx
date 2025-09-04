'use client'

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { Star } from "lucide-react"
import { useAuth } from "@/context/auth-context"
import {API_BASE_URL} from "../../Projects/ai-voice-agent-frontend/lib/api-config";

interface ReviewModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  professionalId: string
  requestId: string
  professionalName: string
  onReviewSubmit: (review: { rating: number; comment: string }) => void
  onSkip: () => void
}

export default function ReviewModal({
                                      open,
                                      onOpenChange,
                                      professionalId,
                                      requestId,
                                      professionalName,
                                      onReviewSubmit,
                                      onSkip,
                                    }: ReviewModalProps) {
  const { token } = useAuth()
  const [rating, setRating] = useState<number>(0)
  const [hoveredRating, setHoveredRating] = useState<number>(0)
  const [comment, setComment] = useState<string>("")
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async () => {
    if (rating === 0) return

    setIsSubmitting(true)
    setError(null)

    try {
      const res = await fetch(
          `${API_BASE_URL}/review/add`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
            body: JSON.stringify({ requestId, professionalId, rating, comment }),
          }
      )

      if (!res.ok) {
        const msg = await res.text()
        throw new Error(msg || 'Failed to submit review')
      }

      onReviewSubmit({ rating, comment })
      onOpenChange(false)
    } catch (err: any) {
      console.error("Review submission error:", err)
      setError(err.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Rate your experience with {professionalName}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 my-2">
            <div className="flex justify-center">
              {[1, 2, 3, 4, 5].map((star) => (
                  <button
                      key={star}
                      type="button"
                      className="focus:outline-none p-1"
                      onClick={() => setRating(star)}
                      onMouseEnter={() => setHoveredRating(star)}
                      onMouseLeave={() => setHoveredRating(0)}
                  >
                    <Star
                        className={`h-8 w-8 ${
                            star <= (hoveredRating || rating)
                                ? "text-yellow-500 fill-yellow-500 transition-colors duration-150"
                                : "text-slate-300"
                        }`}
                    />
                  </button>
              ))}
            </div>

            <Textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share your experience with this professional (optional)"
                rows={4}
            />

            {error && <p className="text-red-600 text-sm">{error}</p>}
          </div>
          <DialogFooter className="flex-col gap-3 sm:flex-row sm:justify-between">
            <Button
                variant="outline"
                onClick={() => {
                  setRating(0)
                  setComment("")
                  onSkip()
                }}
            >
              Maybe Later
            </Button>
            <Button
                type="button"
                onClick={handleSubmit}
                disabled={rating === 0 || isSubmitting}
            >
              {isSubmitting ? "Submitting..." : "Submit Review"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
  )
}

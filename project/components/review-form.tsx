"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Star } from "lucide-react"

interface ReviewFormProps {
  professionalId: string
  professionalName: string
  onReviewSubmit?: (review: { rating: number; comment: string }) => void
}

export default function ReviewForm({ professionalId, professionalName, onReviewSubmit }: ReviewFormProps) {
  const [rating, setRating] = useState<number>(0)
  const [hoveredRating, setHoveredRating] = useState<number>(0)
  const [comment, setComment] = useState<string>("")
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false)
  const [isSubmitted, setIsSubmitted] = useState<boolean>(false)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (rating === 0 || !comment.trim()) return

    setIsSubmitting(true)

    // Simulate API call
    setTimeout(() => {
      if (onReviewSubmit) {
        onReviewSubmit({ rating, comment })
      }
      setIsSubmitted(true)
      setIsSubmitting(false)
    }, 1000)
  }

  if (isSubmitted) {
    return (
      <Card>
        <CardContent className="pt-6">
          <div className="text-center">
            <div className="flex justify-center mb-2">
              <div className="flex">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className={`h-6 w-6 ${star <= rating ? "text-yellow-500 fill-yellow-500" : "text-slate-300"}`}
                  />
                ))}
              </div>
            </div>
            <h3 className="text-lg font-semibold mb-2">Thanks for your review!</h3>
            <p className="text-slate-600">Your feedback helps other users make better decisions.</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Leave a Review for {professionalName}</CardTitle>
      </CardHeader>
      <form onSubmit={handleSubmit}>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <div className="text-sm font-medium">Rating</div>
            <div className="flex">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  className="focus:outline-none"
                  onClick={() => setRating(star)}
                  onMouseEnter={() => setHoveredRating(star)}
                  onMouseLeave={() => setHoveredRating(0)}
                >
                  <Star
                    className={`h-6 w-6 ${
                      star <= (hoveredRating || rating)
                        ? "text-yellow-500 fill-yellow-500 transition-colors duration-150"
                        : "text-slate-300"
                    }`}
                  />
                </button>
              ))}
            </div>
            {rating === 0 && <p className="text-sm text-slate-500">Please select a rating to continue</p>}
          </div>

          <div className="space-y-2">
            <label htmlFor="comment" className="text-sm font-medium">
              Your Review
            </label>
            <Textarea
              id="comment"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Share your experience with this professional..."
              rows={4}
            />
            {comment.trim() === "" && <p className="text-sm text-slate-500">Please provide some feedback</p>}
          </div>
        </CardContent>
        <CardFooter>
          <Button type="submit" disabled={rating === 0 || comment.trim() === "" || isSubmitting}>
            {isSubmitting ? "Submitting..." : "Submit Review"}
          </Button>
        </CardFooter>
      </form>
    </Card>
  )
}

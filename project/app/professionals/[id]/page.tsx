'use client'

import type { Metadata } from "next"
import React from 'react'
import Image from "next/image"
import {notFound, useRouter} from "next/navigation"
import { Card, CardContent } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Calendar, Clock, MapPin, Star, CheckCircle } from "lucide-react"
import RequestForm from "@/components/request-form"
import { useEffect, useState } from "react"
import {useAuth} from "@/context/auth-context";
import {API_BASE_URL} from "../../../../Projects/ai-voice-agent-frontend/lib/api-config";

type ProfessionalDTO = {
  profileId: number
  user: {
    userId: number
    email: string
    userType: string
    firstName: string
    lastName: string
    phoneNumber: string
    profileImageUrl: string | null
    locationId: {
      id: number
      city: string
      province: string
      country: string
    }
    createdAt: string
    updatedAt: string
    lastLoginAt: string
  }
  category: {
    categoryId: number
    name: string
    iconUrl: string | null
  }
  bio: string
  experience: string
  hourlyRate: number
  availability: string
  isVerified: boolean
  specialties: { specialtyId: number; profileId: number; specialtyName: string }[]
  languages: { languageId: number; profileId: number; languageName: string }[]
}

export type ReviewDTO = {
  reviewId: number
  requestId: number
  customer: {
    userId: number
    email: string
    userType: string
    firstName: string
    lastName: string
    phoneNumber: string
    profileImageUrl: string | null
    locationId: number        
    createdAt: string
    updatedAt: string
    lastLoginAt: string | null
  }
  professionalId: number
  rating: number
  comment: string
  createdAt: string
}


export default function ProfessionalProfile({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter()
  const { isAuthenticated, token } = useAuth()
  const [professional, setProfessional] = useState<ProfessionalDTO | null>(null)
  const [reviews, setReviews] = useState<ReviewDTO[]>([])
  const [averageRating, setAverageRating] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const { id } = React.use(params)

  useEffect(() => {
    // If not logged in, kick them to login (or show notFound)
    if (!isAuthenticated) {
      router.push("/login")
      return
    }

    const fetchData = async () => {
      try {
        setLoading(true)

        // All three calls now include the Bearer token
        const headers = { Authorization: `Bearer ${token}` }

        // 1) full professional
        const profRes = await fetch(
            `${API_BASE_URL}/user/professional/${id}`,
            { headers }
        )
        if (!profRes.ok) throw new Error('Failed to fetch professional')
        const profData: ProfessionalDTO = await profRes.json()

        // 2) reviews (limit 3)
        const revRes = await fetch(
            `${API_BASE_URL}/review/professional/${id}?limit=3`,
            { headers }
        )
        if (!revRes.ok) throw new Error('Failed to fetch reviews')
        const revData: ReviewDTO[] = await revRes.json()

        // 3) average
        const avgRes = await fetch(
            `${API_BASE_URL}/review/professional/${id}/average`,
            { headers }
        )
        if (!avgRes.ok) throw new Error('Failed to fetch average rating')
        const { averageRating } = await avgRes.json()

        setProfessional(profData)
        setReviews(revData)
        setAverageRating(averageRating)
      } catch (err: any) {
        console.error(err)
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [id, isAuthenticated, token, router])

  if (loading) {
    return (
        <div className="container mx-auto px-4 py-12">
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500" />
          </div>
        </div>
    )
  }

  if (error || !professional) {
    return (
        <div className="container mx-auto px-4 py-12">
          <div className="flex flex-col items-center justify-center h-64">
            <h2 className="text-xl font-semibold mb-2">{error ?? "Professional niet gevonden"}</h2>
            <p className="text-slate-600">We konden de professional waar je naar zocht niet vinden</p>
          </div>
        </div>
    )
  }

  // Destructure the real JSON shape
  const {
    profileId,
    user: {
      userId,
      firstName,
      lastName,
      profileImageUrl,
      locationId: { city, province, country },
    },
    category: { name: categoryName },
    bio,
    experience,
    hourlyRate,
    availability,
    isVerified,
    specialties,
    languages: profLanguages,
  } = professional

  const fullName = `${firstName} ${lastName}`
  const formattedLocation = `${city}, ${province}, ${country}`

  return (
      <div className="container mx-auto px-4 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main column */}
          <div className="lg:col-span-2">
            <div className="flex flex-col md:flex-row gap-6 mb-8">
              <div className="relative w-40 h-40 rounded-full overflow-hidden">
                <Image
                    src={profileImageUrl!}
                    alt={fullName}
                    fill
                    unoptimized   // ← skips all domain checks AND optimization
                    className="object-cover"
                />
              </div>
              <div>
                <div className="flex items-center mb-1">
                  <h1 className="text-3xl font-bold">{fullName}</h1>
                  {isVerified && (
                      <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded bg-green-100 text-green-800 text-sm">
                    <CheckCircle className="h-4 w-4 mr-1" /> Verified
                  </span>
                  )}
                </div>
                <p className="text-sm text-slate-500 mb-2">{categoryName}</p>

                <div className="flex items-center mb-3">
                  <div className="flex text-yellow-500 mr-1">
                    <Star className="h-5 w-5 fill-current" />
                  </div>
                  <span className="text-lg">{averageRating.toFixed(1)}</span>
                  <span className="text-slate-500 ml-2">({reviews.length} reviews)</span>
                </div>

                <div className="flex flex-wrap gap-4 text-slate-600">
                  <div className="flex items-center">
                    <MapPin className="h-4 w-4 mr-1" />
                    <span>{formattedLocation}</span>
                  </div>
                  <div className="flex items-center">
                    <Clock className="h-4 w-4 mr-1" />
                    <span>${hourlyRate}/hr</span>
                  </div>
                  <div className="flex items-center">
                    <Calendar className="h-4 w-4 mr-1" />
                    <span>{experience}</span>
                  </div>
                </div>
              </div>
            </div>

            <Tabs defaultValue="about">
              <TabsList className="mb-6">
                <TabsTrigger value="about">Over</TabsTrigger>
                <TabsTrigger value="reviews">Reviews</TabsTrigger>
              </TabsList>

              <TabsContent value="about" className="space-y-6">
                <Card>
                  <CardContent className="p-6">
                    <h2 className="text-xl font-semibold mb-3">Bio</h2>
                    <p className="text-slate-600">{bio}</p>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-6">
                    <h2 className="text-xl font-semibold mb-3">Specialiteiten</h2>
                    <div className="flex flex-wrap gap-2">
                      {specialties.map((s) => (
                          <span
                              key={s.specialtyId}
                              className="bg-slate-100 px-3 py-1 rounded-md text-slate-700"
                          >
                        {s.specialtyName}
                      </span>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-6">
                    <h2 className="text-xl font-semibold mb-3">Beschikbaarheid</h2>
                    <p className="text-slate-600">{availability}</p>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-6">
                    <h2 className="text-xl font-semibold mb-3">Talen</h2>
                    <div className="flex flex-wrap gap-2">
                      {profLanguages.map((l) => (
                          <span
                              key={l.languageId}
                              className="bg-slate-100 px-3 py-1 rounded-md text-slate-700"
                          >
                        {l.languageName}
                      </span>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="reviews" className="space-y-6">
                {reviews.length === 0 ? (
                    <Card>
                      <CardContent className="p-6">
                        <p className="text-slate-600">Nog geen reviews.</p>
                      </CardContent>
                    </Card>
                ) : (
                    reviews.map((review) => (
                        <Card key={review.reviewId}>
                          <CardContent className="p-6">
                            <div className="flex justify-between mb-2">
                              <h3 className="font-semibold">
                                {review.customer.firstName}
                              </h3>
                              <div className="flex items-center">
                                <div className="flex text-yellow-500 mr-1">
                                  <Star className="h-4 w-4 fill-current" />
                                </div>
                                <span>{review.rating}</span>
                              </div>
                            </div>
                            <p className="text-slate-600">{review.comment}</p>
                            <p className="text-xs text-slate-400 mt-2">
                              {new Date(review.createdAt).toLocaleDateString()}
                            </p>
                          </CardContent>
                        </Card>
                    ))
                )}
              </TabsContent>
            </Tabs>
          </div>

          {/* Sidebar */}
          <div>
            <Card className="sticky top-6">
              <CardContent className="p-6">
                <h2 className="text-xl font-semibold mb-4">Vraag om hulp</h2>
                {/* pass the profileId here */}
                <RequestForm professionalId={profileId} professionalName={fullName} />
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
  )
}
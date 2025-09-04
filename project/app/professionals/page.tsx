"use client"

import React, { useState, useEffect } from "react"
import { useSearchParams } from "next/navigation"
import Link from "next/link"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { useAuth } from "@/context/auth-context"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Star } from "lucide-react"
import { API_BASE_URL } from "../../../Projects/ai-voice-agent-frontend/lib/api-config"

export default function ProfessionalsPage() {
  const searchParams = useSearchParams()
  const categoryParam = searchParams.get("category")
  const locationParam = searchParams.get("location")
  const dateParam = searchParams.get("date")

  const { isAuthenticated, token } = useAuth()

  const [categoryDetail, setCategoryDetail] = useState<CategoryDTO | null>(null)
  const [locationDetail, setLocationDetail] = useState<LocationDTO | null>(null)
  const [professionals, setProfessionals] = useState<ProfessionalWithRating[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!isAuthenticated || !token) return
    const headers = { Authorization: `Bearer ${token}` }

    const fetchData = async () => {
      setLoading(true)
      try {
        // fetch filter details by id
        const detailFetches: Promise<any>[] = []
        detailFetches.push(
            categoryParam
                ? fetch(`${API_BASE_URL}/category/${categoryParam}`, { headers }).then(res => res.json())
                : Promise.resolve(null)
        )
        detailFetches.push(
            locationParam
                ? fetch(`${API_BASE_URL}/location/${locationParam}`, { headers }).then(res => res.json())
                : Promise.resolve(null)
        )
        // fetch professionals list with filters
        detailFetches.push(
            fetch(
                `${API_BASE_URL}/user/professionals?${categoryParam ? `category=${categoryParam}&` : ""}${locationParam ? `location=${locationParam}&` : ""}`,
                { headers }
            ).then(res => res.json())
        )

        const [catDetail, locDetail, pros] = await Promise.all(detailFetches)
        setCategoryDetail(catDetail)
        setLocationDetail(locDetail)

        const prosWithRatings = await Promise.all(
            (pros as ProfessionalListDTO[]).map(async (pro) => {
              try {
                const avgRes = await fetch(
                    `${API_BASE_URL}/review/professional/${pro.profileId}/average`,
                    { headers }
                )
                const avgRating = await avgRes.json()
                return { ...pro, rating: Number(avgRating.averageRating.toFixed(1)) }
              } catch {
                return { ...pro, rating: 0 }
              }
            })
        )
        setProfessionals(prosWithRatings)
      } catch (err) {
        console.error("Failed to fetch data", err)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [isAuthenticated, token, categoryParam, locationParam])

  if (!isAuthenticated) {
    return (
        <p className="p-8 text-center">
          Please <Link href="/login">Inloggen</Link>.
        </p>
    )
  }

  if (loading) {
    return (
        <div className="container mx-auto px-4 py-12 text-center">
          <p>Loading professionals...</p>
        </div>
    )
  }

  return (
      <div className="container mx-auto px-4 py-12">
        <h1 className="text-3xl font-bold mb-4">Beschikbare Professionals</h1>
        <div className="flex flex-wrap gap-2 mb-6">
          {categoryDetail && <Badge className="text-sm">Categorie: {categoryDetail.name}</Badge>}
          {locationDetail && <Badge className="text-sm">Locatie: {locationDetail.city}</Badge>}
          {dateParam && <Badge className="text-sm">Date: {dateParam}</Badge>}
        </div>

        {professionals.length === 0 ? (
            <div className="text-center py-12">
              <h2 className="text-2xl font-semibold mb-4">No professionals found</h2>
              <p className="text-slate-600 mb-6">Probeer je zoek opdracht aan te passen</p>
              <Link href="/">
                <Button>Terug naar zoeken</Button>
              </Link>
            </div>
        ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {professionals.map((pro) => {
                const fullName = `${pro.user.firstName} ${pro.user.lastName}`
                // Build detail URL with current filters
                const query = new URLSearchParams()
                if (categoryParam) query.set("category", categoryParam)
                if (locationParam) query.set("location", locationParam)
                const detailHref = `/professionals/${pro.profileId}?${query.toString()}`

                return (
                    <Card key={pro.profileId} className="overflow-hidden">
                      <CardContent className="flex items-start space-x-4 p-6">
                        <Avatar className="h-20 w-20 flex-shrink-0">
                          {pro.user.profileImageUrl ? (
                              <AvatarImage src={pro.user.profileImageUrl} alt={fullName} className="object-cover" />
                          ) : (
                              <AvatarFallback>{fullName.charAt(0)}</AvatarFallback>
                          )}
                        </Avatar>
                        <div className="flex-1">
                          <h2 className="text-xl font-semibold mb-1">{fullName}</h2>
                          <div className="flex items-center mb-2">
                            <Star className="h-4 w-4 text-yellow-500 fill-current mr-1" />
                            <span>{pro.rating}</span>
                          </div>
                          <p className="text-slate-600 mb-3">${pro.hourlyRate}/uur</p>

                          <div className="flex flex-wrap gap-1 mb-2">
                            {pro.category.map((cat) => (
                                <Badge key={cat.categoryId} variant="secondary" className="text-xs">
                                  {cat.name}
                                </Badge>
                            ))}
                          </div>

                          <div className="flex flex-wrap gap-1">
                            {pro.specialties.map((s) => (
                                <Badge key={s.specialtyId} variant="outline" className="text-xs">
                                  {s.specialtyName}
                                </Badge>
                            ))}
                          </div>
                        </div>
                      </CardContent>
                      <CardFooter className="bg-slate-50 px-6 py-4">
                        <Link href={detailHref} className="w-full">
                          <Button variant="outline" className="w-full">
                            Bekijk Profiel
                          </Button>
                        </Link>
                      </CardFooter>
                    </Card>
                )
              })}
            </div>
        )}
      </div>
  )
}

// DTO Types
interface CategoryDTO {
  categoryId: number
  name: string
  description?: string
  iconUrl: string | null
}

interface LocationDTO {
  locationId: number
  city: string
  province: string
  country: string
}

interface ProfessionalListDTO {
  profileId: number
  user: {
    firstName: string
    lastName: string
    profileImageUrl: string | null
    locationId: {
      id: number
      city: string
      province: string
      country: string
    }
  }
  category: CategoryDTO[]
  hourlyRate: number
  specialties: { specialtyId: number; profileId: number; specialtyName: string }[]
}

interface ProfessionalWithRating extends ProfessionalListDTO {
  rating: number
}
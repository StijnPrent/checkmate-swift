"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { useAuth } from "@/context/auth-context"
import { useUser } from "@/context/user-context"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Loader2, Upload, X } from "lucide-react"
import Link from "next/link"
import * as LucideIcons from "lucide-react"
import {API_BASE_URL} from "../../../Projects/ai-voice-agent-frontend/lib/api-config";

export interface LocationDto {
    locationId: number;
    city: string;
    province?: string;
    country?: string;
}

export interface CategoryDto {
    categoryId: number
    name: string
    iconUrl: string
}

export default function ProfilePage() {
    const { isAuthenticated, token } = useAuth()
    const { user } = useUser()

    const [loadingProfile, setLoadingProfile] = useState(true)
    const [saveLoading, setSaveLoading] = useState(false)
    const [saveSuccess, setSaveSuccess] = useState(false)
    const [categories, setCategories] = useState<CategoryDto[]>([])
    const [selectedCategories, setSelectedCategories] = useState<number[]>([])
    const [locations, setLocations] = useState<LocationDto[]>([]);
    const [selectedLocations, setSelectedLocations] = useState<number[]>([]);

    const [formData, setFormData] = useState<any>({
        name: "",
        email: "",
        phone: "",
        location: "",
        category: "",
        bio: "",
        experience: "",
        languages: "",
        specialties: "",
        availability: "",
        hourlyRate: "",
    })

    const DynamicIcon = ({ name }: { name: string }) => {
        const IconComponent = (LucideIcons as any)[name] || LucideIcons.HelpCircle
        return <IconComponent className="h-4 w-4" />
    }

    // Load profile + categories + locations for professional
    useEffect(() => {
        if (!isAuthenticated || !token || !user) return
        const loadProfile = async () => {
            setLoadingProfile(true)
            try {
                const headers = { Authorization: `Bearer ${token}` }
                let res, data
                if (user.userType === "professional") {
                    // fetch profile
                    res = await fetch(`${API_BASE_URL}/user/professional/${user.userId}`, { headers })
                    data = await res.json()

                    // fetch categories
                    try {
                        const categoryResponse = await fetch(`${API_BASE_URL}/category`, { headers });
                        const categoryData = await categoryResponse.json();
                        setCategories(categoryData);
                    } catch (error) {
                        console.error("Failed to fetch categories:", error);
                    }

                    // fetch locations
                    try {
                        const locationResponse = await fetch(`${API_BASE_URL}/location`, { headers });
                        const locationData = await locationResponse.json();
                        setLocations(locationData);
                    } catch (error) {
                        console.error("Failed to fetch locations:", error);
                    }

                    const u = data.user
                    const slug = (s: string) => s.toLowerCase().replace(/\s+/g, "-")

                    // Process selected categories
                    let categoryIds: number[] = []
                    if (data.categories && Array.isArray(data.categories)) {
                        categoryIds = data.categories.map((cat: any) => cat.categoryId)
                    } else if (data.category && data.category.categoryId) {
                        categoryIds = [data.category.categoryId]
                    }
                    setSelectedCategories(categoryIds)

                    // set form
                    setFormData({
                        name: `${u.firstName} ${u.lastName}`,
                        email: u.email,
                        phone: u.phoneNumber,
                        location: slug(u.locationId.city),
                        category: slug(data.category?.name || ""),
                        bio: data.bio,
                        experience: data.experience,
                        languages: data.languages.map((l: any) => l.languageName).join(", "),
                        specialties: data.specialties.map((s: any) => s.specialtyName).join(", "),
                        availability: data.availability,
                        hourlyRate: String(data.hourlyRate),
                        categories: categoryIds,
                    })
                } else {
                    // fetch basic user
                    res = await fetch(`${API_BASE_URL}/user`, { headers })
                    data = await res.json()
                    const u = data
                    const slug = (s: string) => s.toLowerCase().replace(/\s+/g, "-")
                    setFormData({
                        name: `${u.firstName} ${u.lastName}`,
                        email: u.email,
                        phone: u.phoneNumber,
                        location: slug(u.locationId.city),
                    })
                    // fetch locations for basic user
                    try {
                        const locationResponse = await fetch(`${API_BASE_URL}/location`, { headers });
                        const locationData = await locationResponse.json();
                        setLocations(locationData);
                    } catch (error) {
                        console.error("Failed to fetch locations:", error);
                    }
                }
            } catch (err) {
                console.error("Failed to load profile:", err)
            } finally {
                setLoadingProfile(false)
            }
        }
        loadProfile()
    }, [isAuthenticated, token, user])

    // fetch categories for non-professional (if needed)
    useEffect(() => {
        if (!isAuthenticated || !token || user?.userType === "professional") return
        const fetchCategories = async () => {
            try {
                const headers = { Authorization: `Bearer ${token}` }
                const res = await fetch(`${API_BASE_URL}/category`, { headers })
                const data = await res.json()
                setCategories(data)
            } catch (error) {
                console.error("Failed to fetch categories:", error)
            }
        }
        fetchCategories()
    }, [isAuthenticated, token, user?.userType])

    // handle changes
    const handleChange = (e: React.ChangeEvent<any>) => {
        const { name, value } = e.target
        setFormData((prev: any) => ({ ...prev, [name]: value }))
    }

    const handleCategoryChange = (categoryId: number) => {
        const updated = selectedCategories.includes(categoryId)
            ? selectedCategories.filter(id => id !== categoryId)
            : [...selectedCategories, categoryId]
        setSelectedCategories(updated)
        setFormData((prev: any) => ({ ...prev, categories: updated }))
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setSaveLoading(true)
        setSaveSuccess(false)
        try {
            const headers = { "Content-Type": "application/json", Authorization: `Bearer ${token}` }
            const dataToSend = { ...formData, categories: selectedCategories }
            const url = user?.userType === "professional"
                ? `${API_BASE_URL}/user/professional/${user.userId}`
                : `${API_BASE_URL}/user`
            await fetch(url, { method: "PUT", headers, body: JSON.stringify(dataToSend) })
            setSaveSuccess(true)
            setTimeout(() => setSaveSuccess(false), 3000)
        } catch (err) {
            console.error("Save failed:", err)
        } finally {
            setSaveLoading(false)
        }
    }

    if (!isAuthenticated) {
        return <p className="p-8 text-center">Please <Link href="/login">Inloggen</Link>.</p>
    }

    return (
        <div className="container mx-auto px-4 py-12">
            <h1 className="text-3xl font-bold mb-8">Profiel aanpassen</h1>

            {loadingProfile ? (
                <div className="flex justify-center"><Loader2 className="animate-spin h-8 w-8" /></div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    {/* Avatar Block */}
                    <div className="md:col-span-1">
                        <Card>
                            <CardContent className="pt-6 flex flex-col items-center">
                                <div className="relative mb-4">
                                    <Avatar className="h-32 w-32">
                                        <AvatarImage src={formData.image || "/placeholder.svg"} alt={formData.name} />
                                        <AvatarFallback>{formData.name[0]}</AvatarFallback>
                                    </Avatar>
                                    <Button size="icon" variant="outline" className="absolute bottom-0 right-0 rounded-full h-8 w-8 bg-white">
                                        <Upload className="h-4 w-4" />
                                    </Button>
                                </div>
                                <h2 className="text-xl font-semibold">{formData.name}</h2>
                                <p className="text-slate-500">{user?.userType}</p>
                            </CardContent>
                        </Card>
                    </div>

                    {/* Form */}
                    <div className="md:col-span-2">
                        <Card>
                            <form onSubmit={handleSubmit}>
                                <CardHeader>
                                    <CardTitle>Profiel informatie</CardTitle>
                                    <CardDescription>Vernieuw uw profiel</CardDescription>
                                </CardHeader>

                                <CardContent className="space-y-4">
                                    {/* Name & Email */}
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div className="space-y-2">
                                            <Label htmlFor="name">Volledige naam</Label>
                                            <Input id="name" name="name" value={formData.name} onChange={handleChange} required />
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor="email">Email</Label>
                                            <Input id="email" name="email" type="email" value={formData.email} onChange={handleChange} required />
                                        </div>
                                    </div>

                                    {/* Phone & Location */}
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div className="space-y-2">
                                            <Label htmlFor="phone">Telefoonnummer</Label>
                                            <Input id="phone" name="phone" value={formData.phone} onChange={handleChange} />
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor="location">Locatie</Label>
                                            <Select
                                                value={formData.location}
                                                onValueChange={(v) => handleChange({ target: { name: 'location', value: v } } as unknown as React.ChangeEvent<HTMLInputElement>)}
                                            >
                                                <SelectTrigger id="location">
                                                    <SelectValue placeholder="Select location" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {locations.map(loc => (
                                                        <SelectItem key={loc.locationId} value={loc.locationId?.toString()}>
                                                            {loc.city}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                    </div>

                                    {/* Professional Tabs */}
                                    {user?.userType === "professional" && (
                                        <Tabs defaultValue="basic" className="pt-4">
                                            <TabsList className="mb-4">
                                                <TabsTrigger value="basic">Basis informatie</TabsTrigger>
                                                <TabsTrigger value="expertise">Expertise</TabsTrigger>
                                                <TabsTrigger value="availability">Beschikbaarheid</TabsTrigger>
                                            </TabsList>

                                            {/* Basic Tab */}
                                            <TabsContent value="basic" className="space-y-4">
                                                {/* Categories UI */}
                                                <div className="space-y-2">
                                                    <Label>Categorieën</Label>
                                                    <div className="flex flex-wrap gap-2 mb-4">
                                                        {selectedCategories.map(id => {
                                                            const cat = categories.find(c => c.categoryId === id)
                                                            if (!cat) return null
                                                            return (
                                                                <Badge key={id} variant="secondary" className="px-3 py-1 flex items-center gap-2 text-sm">
                                                                    {cat.iconUrl && <DynamicIcon name={cat.iconUrl} />}
                                                                    {cat.name}
                                                                    <button type="button" onClick={() => handleCategoryChange(id)} className="ml-1 hover:bg-slate-200 rounded-full p-1">
                                                                        <X className="h-3 w-3" />
                                                                    </button>
                                                                </Badge>
                                                            )
                                                        })}
                                                    </div>
                                                    {/* Add Category */}
                                                    {categories.some(cat => !selectedCategories.includes(cat.categoryId)) && (
                                                        <Select onValueChange={(v) => handleCategoryChange(Number(v))} value="">
                                                            <SelectTrigger className="w-full">
                                                                <SelectValue placeholder="Voeg categorieën toe" />
                                                            </SelectTrigger>
                                                            <SelectContent>
                                                                {categories.filter(cat => !selectedCategories.includes(cat.categoryId)).map(cat => (
                                                                    <SelectItem key={cat.categoryId} value={cat.categoryId.toString()}>
                                                                        <div className="flex items-center gap-2">
                                                                            {cat.iconUrl && <DynamicIcon name={cat.iconUrl} />}
                                                                            <span>{cat.name}</span>
                                                                        </div>
                                                                    </SelectItem>
                                                                ))}
                                                            </SelectContent>
                                                        </Select>
                                                    )}
                                                </div>

                                                {/* Bio & Rate */}
                                                <div className="space-y-2">
                                                    <Label htmlFor="bio">Bio</Label>
                                                    <Textarea id="bio" name="bio" value={formData.bio} onChange={handleChange} rows={4} />
                                                </div>
                                                <div className="space-y-2">
                                                    <Label htmlFor="hourlyRate">Uurtarief (€)</Label>
                                                    <Input id="hourlyRate" name="hourlyRate" type="number" value={formData.hourlyRate} onChange={handleChange} />
                                                </div>
                                            </TabsContent>

                                            {/* Expertise Tab */}
                                            <TabsContent value="expertise" className="space-y-4">
                                                <div className="space-y-2">
                                                    <Label htmlFor="experience">Jaren ervaring</Label>
                                                    <Input id="experience" name="experience" value={formData.experience} onChange={handleChange} />
                                                </div>
                                                <div className="space-y-2">
                                                    <Label htmlFor="specialties">Specialiteiten</Label>
                                                    <Textarea id="specialties" name="specialties" value={formData.specialties} onChange={handleChange} />
                                                </div>
                                                <div className="space-y-2">
                                                    <Label htmlFor="languages">Talen</Label>
                                                    <Input id="languages" name="languages" value={formData.languages} onChange={handleChange} />
                                                </div>
                                            </TabsContent>

                                            {/* Availability Tab */}
                                            <TabsContent value="availability" className="space-y-4">
                                                <div className="space-y-2">
                                                    <Label htmlFor="availability">Beschikbaarheid</Label>
                                                    <Textarea id="availability" name="availability" value={formData.availability} onChange={handleChange} rows={3} />
                                                </div>
                                            </TabsContent>
                                        </Tabs>
                                    )}
                                </CardContent>

                                <CardFooter className="flex justify-between items-center">
                                    <Button type="button" variant="outline">Annuleren</Button>
                                    <div className="flex items-center gap-4">
                                        {saveSuccess && <p className="text-green-600">Opgeslagen!</p>}
                                        <Button type="submit" disabled={saveLoading}>
                                            {saveLoading ? (<><Loader2 className="mr-2 h-4 w-4 animate-spin" />Opslaan...</>) : "Opslaan"}
                                        </Button>
                                    </div>
                                </CardFooter>
                            </form>
                        </Card>
                    </div>
                </div>
            )}
        </div>
    )
}

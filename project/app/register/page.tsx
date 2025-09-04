"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Loader2, Upload, ArrowLeft, ArrowRight } from "lucide-react"
import Link from "next/link"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { X } from "lucide-react"
import * as LucideIcons from "lucide-react"
import { API_BASE_URL } from "../../../Projects/ai-voice-agent-frontend/lib/api-config"

interface LocationDto {
    id: number
    city: string
    province?: string
    country?: string
}

interface CategoryDto {
    categoryId: number
    name: string
    iconUrl: string
}

export default function RegisterPage() {
    const [currentStep, setCurrentStep] = useState(1)
    const [formData, setFormData] = useState({
        // Step 1: Basic Info
        firstName: "",
        lastName: "",
        email: "",
        password: "",
        confirmPassword: "",
        userType: "customer",
        profileImage: null as File | null,
        location: "",
        phoneNumber: "",

        // Step 2: Professional Info (only for professionals)
        bio: "",
        experience: "",
        hourlyRate: "",
        availability: "",
        specialties: [] as string[],
        languages: [] as string[],
        selectedCategories: [] as number[],
    })

    const [locations, setLocations] = useState<LocationDto[]>([])
    const [categories, setCategories] = useState<CategoryDto[]>([])
    const [error, setError] = useState<string | null>(null)
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [profileImagePreview, setProfileImagePreview] = useState<string | null>(null)
    const router = useRouter()

    // Load categories when component mounts
    useEffect(() => {
        const fetchData = async () => {
            try {
                // Fetch categories
                const categoryResponse = await fetch(`${API_BASE_URL}/category`)
                const categoryData = await categoryResponse.json()
                setCategories(categoryData)

                // Fetch locations
                const locationResponse = await fetch(`${API_BASE_URL}/location`)
                const locationData = await locationResponse.json()
                setLocations(locationData)
            } catch (error) {
                console.error("Failed to fetch data:", error)
            }
        }
        fetchData()
    }, [])

    // Dynamic icon component renderer
    const DynamicIcon = ({ name }: { name: string }) => {
        // @ts-ignore - LucideIcons has dynamic keys
        const IconComponent = LucideIcons[name] || LucideIcons.HelpCircle
        return <IconComponent className="h-4 w-4" />
    }

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target
        setFormData((prev) => ({ ...prev, [name]: value }))
    }

    const handleSelectChange = (name: string, value: string) => {
        setFormData((prev) => ({ ...prev, [name]: value }))
    }

    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (file) {
            setFormData((prev) => ({ ...prev, profileImage: file }))
            const reader = new FileReader()
            reader.onloadend = () => {
                setProfileImagePreview(reader.result as string)
            }
            reader.readAsDataURL(file)
        }
    }

    const handleCategoryChange = (categoryId: number) => {
        setFormData((prev) => ({
            ...prev,
            selectedCategories: prev.selectedCategories.includes(categoryId)
                ? prev.selectedCategories.filter((id) => id !== categoryId)
                : [...prev.selectedCategories, categoryId],
        }))
    }

    const addSpecialty = (specialty: string) => {
        if (specialty.trim() && !formData.specialties.includes(specialty.trim())) {
            setFormData((prev) => ({
                ...prev,
                specialties: [...prev.specialties, specialty.trim()],
            }))
        }
    }

    const removeSpecialty = (specialty: string) => {
        setFormData((prev) => ({
            ...prev,
            specialties: prev.specialties.filter((s) => s !== specialty),
        }))
    }

    const addLanguage = (language: string) => {
        if (language.trim() && !formData.languages.includes(language.trim())) {
            setFormData((prev) => ({
                ...prev,
                languages: [...prev.languages, language.trim()],
            }))
        }
    }

    const removeLanguage = (language: string) => {
        setFormData((prev) => ({
            ...prev,
            languages: prev.languages.filter((l) => l !== language),
        }))
    }

    const validateStep1 = () => {
        if (!formData.email || !formData.password || !formData.firstName || !formData.lastName) {
            setError("Vul alsjeblieft alle verplichte velden in")
            return false
        }

        if (formData.password !== formData.confirmPassword) {
            setError("Wachtwoorden komen niet overeen")
            return false
        }

        return true
    }

    const validateStep2 = () => {
        if (!formData.bio || !formData.experience || !formData.hourlyRate) {
            setError("Vul alsjeblieft alle verplichte velden in")
            return false
        }

        if (formData.selectedCategories.length === 0) {
            setError("Selecteer ten minste één categorie")
            return false
        }

        return true
    }

    const handleNext = () => {
        setError(null)

        if (currentStep === 1) {
            if (!validateStep1()) return
            if (formData.userType === "professional") {
                setCurrentStep(2)
            } else {
                handleSubmit()
            }
        }
    }

    const handleBack = () => {
        setCurrentStep(1)
        setError(null)
    }

    const handleSubmit = async (e?: React.FormEvent) => {
        if (e) e.preventDefault()

        setError(null)
        setIsSubmitting(true)

        // Validate current step
        if (currentStep === 1 && !validateStep1()) {
            setIsSubmitting(false)
            return
        }

        if (currentStep === 2 && !validateStep2()) {
            setIsSubmitting(false)
            return
        }

        try {
            // Create FormData for file upload
            const submitData = new FormData()

            // Add basic user data
            submitData.append("firstName", formData.firstName)
            submitData.append("lastName", formData.lastName)
            submitData.append("email", formData.email)
            submitData.append("password", formData.password)
            submitData.append("userType", formData.userType)
            submitData.append("location", formData.location)
            submitData.append("phoneNumber", formData.phoneNumber)

            // Add profile image if provided
            if (formData.profileImage) {
                submitData.append("profileImage", formData.profileImage)
            }

            // Add professional data if user is professional
            if (formData.userType === "professional") {
                submitData.append("bio", formData.bio)
                submitData.append("experience", formData.experience)
                submitData.append("hourlyRate", formData.hourlyRate)
                submitData.append("availability", formData.availability)
                submitData.append("categories", JSON.stringify(formData.selectedCategories))
                submitData.append("specialties", JSON.stringify(formData.specialties))
                submitData.append("languages", JSON.stringify(formData.languages))
            }

            const response = await fetch(`${API_BASE_URL}/auth/register`, {
                method: "POST",
                body: submitData,
            })

            if (!response.ok) {
                const errorData = await response.json()
                throw new Error(errorData.message || "Registratie mislukt")
            }

            // Redirect to login page on successful registration
            router.push("/auth/login?registered=true")
        } catch (error: any) {
            setError(error.message || "Registratie mislukt")
        } finally {
            setIsSubmitting(false)
        }
    }

    return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4 py-12">
            <Card className="w-full max-w-2xl">
                <CardHeader className="space-y-1">
                    <CardTitle className="text-2xl font-bold text-center">
                        {currentStep === 1 ? "Account aanmaken" : "Professionele informatie"}
                    </CardTitle>
                    <CardDescription className="text-center">
                        {currentStep === 1
                            ? "Vul je gegevens in om een account aan te maken"
                            : "Vul je professionele informatie in om je profiel te voltooien"}
                    </CardDescription>
                    {formData.userType === "professional" && (
                        <div className="flex justify-center mt-4">
                            <div className="flex items-center space-x-2">
                                <div
                                    className={`w-8 h-8 rounded-full flex items-center justify-center text-sm ${
                                        currentStep >= 1 ? "bg-blue-500 text-white" : "bg-gray-200"
                                    }`}
                                >
                                    1
                                </div>
                                <div className="w-8 h-1 bg-gray-200">
                                    <div
                                        className={`h-full transition-all duration-300 ${
                                            currentStep >= 2 ? "bg-blue-500 w-full" : "bg-gray-200 w-0"
                                        }`}
                                    />
                                </div>
                                <div
                                    className={`w-8 h-8 rounded-full flex items-center justify-center text-sm ${
                                        currentStep >= 2 ? "bg-blue-500 text-white" : "bg-gray-200"
                                    }`}
                                >
                                    2
                                </div>
                            </div>
                        </div>
                    )}
                </CardHeader>

                <CardContent>
                    {error && (
                        <Alert variant="destructive" className="mb-4">
                            <AlertDescription>{error}</AlertDescription>
                        </Alert>
                    )}

                    {currentStep === 1 && (
                        <div className="space-y-4">
                            {/* Profile Image Upload */}
                            <div className="flex flex-col items-center space-y-4">
                                <div className="relative">
                                    <Avatar className="h-24 w-24">
                                        <AvatarImage src={profileImagePreview || "/placeholder.svg"} alt="Profile" />
                                        <AvatarFallback>{formData.firstName ? formData.firstName[0] : "U"}</AvatarFallback>
                                    </Avatar>
                                    <label htmlFor="profileImage" className="absolute bottom-0 right-0 cursor-pointer">
                                        <div className="bg-blue-500 hover:bg-blue-600 text-white rounded-full p-2">
                                            <Upload className="h-4 w-4" />
                                        </div>
                                        <input
                                            id="profileImage"
                                            type="file"
                                            accept="image/*"
                                            onChange={handleImageChange}
                                            className="hidden"
                                        />
                                    </label>
                                </div>
                                <p className="text-sm text-gray-500">Voeg een profiel foto toe</p>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label htmlFor="firstName">Voornaam</Label>
                                    <Input id="firstName" name="firstName" value={formData.firstName} onChange={handleChange} required />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="lastName">Achternaam</Label>
                                    <Input id="lastName" name="lastName" value={formData.lastName} onChange={handleChange} required />
                                </div>
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="email">Email</Label>
                                <Input
                                    id="email"
                                    name="email"
                                    type="email"
                                    placeholder="name@example.com"
                                    value={formData.email}
                                    onChange={handleChange}
                                    required
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label htmlFor="password">Wachtwoord</Label>
                                    <Input
                                        id="password"
                                        name="password"
                                        type="password"
                                        value={formData.password}
                                        onChange={handleChange}
                                        required
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="confirmPassword">Wachtwoord bevestigen</Label>
                                    <Input
                                        id="confirmPassword"
                                        name="confirmPassword"
                                        type="password"
                                        value={formData.confirmPassword}
                                        onChange={handleChange}
                                        required
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label htmlFor="phoneNumber">Telefoonnummer</Label>
                                    <Input id="phoneNumber" name="phoneNumber" value={formData.phoneNumber} onChange={handleChange} />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="location">Locatie</Label>
                                    <Select value={formData.location} onValueChange={(value) => handleSelectChange("location", value)}>
                                        <SelectTrigger id="location">
                                            <SelectValue placeholder="Select location" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {locations.map((location) => (
                                                <SelectItem key={location.id} value={location.id.toString()}>
                                                    {location.city}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="userType">Ik ben een</Label>
                                <Select value={formData.userType} onValueChange={(value) => handleSelectChange("userType", value)}>
                                    <SelectTrigger id="userType">
                                        <SelectValue placeholder="Select account type" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="customer">Klant opzoek naar hulp</SelectItem>
                                        <SelectItem value="professional">Expert dat wil helpen</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                    )}

                    {currentStep === 2 && formData.userType === "professional" && (
                        <div className="space-y-6">
                            {/* Categories */}
                            <div className="space-y-2">
                                <Label>Categorieën</Label>
                                <div className="flex flex-wrap gap-2 mb-4">
                                    {formData.selectedCategories.map((id) => {
                                        const category = categories.find((cat) => cat.categoryId === id)
                                        if (!category) return null

                                        return (
                                            <Badge key={id} variant="secondary" className="px-3 py-1 flex items-center gap-2 text-sm">
                                                {category.iconUrl && <DynamicIcon name={category.iconUrl} />}
                                                {category.name}
                                                <button
                                                    type="button"
                                                    onClick={() => handleCategoryChange(id)}
                                                    className="ml-1 hover:bg-slate-200 rounded-full p-1"
                                                    aria-label={`Remove ${category.name}`}
                                                >
                                                    <X className="h-3 w-3" />
                                                </button>
                                            </Badge>
                                        )
                                    })}
                                </div>

                                {/* Only show dropdown if there are unselected categories */}
                                {categories.some((cat) => !formData.selectedCategories.includes(cat.categoryId)) && (
                                    <Select onValueChange={(value) => handleCategoryChange(Number(value))} value="">
                                        <SelectTrigger>
                                            <SelectValue placeholder="Voeg categorie toe" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {categories
                                                .filter((cat) => !formData.selectedCategories.includes(cat.categoryId))
                                                .map((cat) => (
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

                            {/* Bio */}
                            <div className="space-y-2">
                                <Label htmlFor="bio">Bio</Label>
                                <Textarea
                                    id="bio"
                                    name="bio"
                                    value={formData.bio}
                                    onChange={handleChange}
                                    rows={4}
                                    placeholder="Vertel iets over jezelf en je expertise..."
                                    required
                                />
                            </div>

                            {/* Experience and Hourly Rate */}
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label htmlFor="experience">Jaren ervaring</Label>
                                    <Input
                                        id="experience"
                                        name="experience"
                                        value={formData.experience}
                                        onChange={handleChange}
                                        placeholder="Bijv. 5 jaar"
                                        required
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="hourlyRate">Uurloon (€)</Label>
                                    <Input
                                        id="hourlyRate"
                                        name="hourlyRate"
                                        type="number"
                                        value={formData.hourlyRate}
                                        onChange={handleChange}
                                        placeholder="45"
                                        required
                                    />
                                </div>
                            </div>

                            {/* Availability */}
                            <div className="space-y-2">
                                <Label htmlFor="availability">Beschikbaarheid</Label>
                                <Textarea
                                    id="availability"
                                    name="availability"
                                    value={formData.availability}
                                    onChange={handleChange}
                                    rows={3}
                                    placeholder="Bijv. Maandag tot Vrijdag 9:00 - 17:00"
                                />
                            </div>

                            {/* Specialties */}
                            <div className="space-y-2">
                                <Label>Specialties</Label>
                                <div className="flex flex-wrap gap-2 mb-2">
                                    {formData.specialties.map((specialty) => (
                                        <Badge key={specialty} variant="outline" className="flex items-center gap-2">
                                            {specialty}
                                            <button
                                                type="button"
                                                onClick={() => removeSpecialty(specialty)}
                                                className="ml-1 hover:bg-slate-200 rounded-full p-1"
                                            >
                                                <X className="h-3 w-3" />
                                            </button>
                                        </Badge>
                                    ))}
                                </div>
                                <div className="flex gap-2">
                                    <Input
                                        placeholder="Voeg een specialiteit toe"
                                        onKeyPress={(e) => {
                                            if (e.key === "Enter") {
                                                e.preventDefault()
                                                addSpecialty(e.currentTarget.value)
                                                e.currentTarget.value = ""
                                            }
                                        }}
                                    />
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={(e) => {
                                            const input = e.currentTarget.previousElementSibling as HTMLInputElement
                                            addSpecialty(input.value)
                                            input.value = ""
                                        }}
                                    >
                                        Toevoegen
                                    </Button>
                                </div>
                            </div>

                            {/* Languages */}
                            <div className="space-y-2">
                                <Label>Languages</Label>
                                <div className="flex flex-wrap gap-2 mb-2">
                                    {formData.languages.map((language) => (
                                        <Badge key={language} variant="outline" className="flex items-center gap-2">
                                            {language}
                                            <button
                                                type="button"
                                                onClick={() => removeLanguage(language)}
                                                className="ml-1 hover:bg-slate-200 rounded-full p-1"
                                            >
                                                <X className="h-3 w-3" />
                                            </button>
                                        </Badge>
                                    ))}
                                </div>
                                <div className="flex gap-2">
                                    <Input
                                        placeholder="Voeg een taal toe"
                                        onKeyPress={(e) => {
                                            if (e.key === "Enter") {
                                                e.preventDefault()
                                                addLanguage(e.currentTarget.value)
                                                e.currentTarget.value = ""
                                            }
                                        }}
                                    />
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={(e) => {
                                            const input = e.currentTarget.previousElementSibling as HTMLInputElement
                                            addLanguage(input.value)
                                            input.value = ""
                                        }}
                                    >
                                        Toevoegen
                                    </Button>
                                </div>
                            </div>
                        </div>
                    )}
                </CardContent>

                <CardFooter className="flex justify-between">
                    {currentStep === 2 ? (
                        <Button variant="outline" onClick={handleBack} disabled={isSubmitting}>
                            <ArrowLeft className="mr-2 h-4 w-4" />
                            Back
                        </Button>
                    ) : (
                        <div />
                    )}

                    {currentStep === 1 ? (
                        <Button onClick={handleNext} disabled={isSubmitting}>
                            {formData.userType === "professional" ? (
                                <>
                                    Volgende stap
                                    <ArrowRight className="ml-2 h-4 w-4" />
                                </>
                            ) : isSubmitting ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Account aanmaken...
                                </>
                            ) : (
                                "Account aanmaken"
                            )}
                        </Button>
                    ) : (
                        <Button onClick={handleSubmit} disabled={isSubmitting}>
                            {isSubmitting ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Account aanmaken...
                                </>
                            ) : (
                                "Registration Voltooien"
                            )}
                        </Button>
                    )}
                </CardFooter>

                <div className="px-6 pb-6">
                    <div className="text-center text-sm">
                        Already have an account?{" "}
                        <Link href="/login" className="text-blue-600 hover:text-blue-800 font-medium">
                            Sign in
                        </Link>
                    </div>
                </div>
            </Card>
        </div>
    )
}

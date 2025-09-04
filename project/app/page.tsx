'use client'

import React, {useState, useEffect} from "react"
import {useAuth} from "@/context/auth-context"
import {useUser} from "@/context/user-context"
import SearchForm from "@/components/search-form"
import RecentChats from "@/components/recent-chats"
import RequestFilter from "@/components/request-filter"
import Link from "next/link"
import {format} from "date-fns"

import {Button} from "@/components/ui/button"
import {
    Card,
    CardHeader,
    CardTitle,
    CardContent,
    CardDescription,
} from "@/components/ui/card"
import {Tabs, TabsList, TabsTrigger, TabsContent} from "@/components/ui/tabs"
import {Badge} from "@/components/ui/badge"
import {Avatar, AvatarImage, AvatarFallback} from "@/components/ui/avatar"
import {MapPin, Calendar, CheckCircle, XCircle, Star} from "lucide-react"
import {API_BASE_URL} from "../../Projects/ai-voice-agent-frontend/lib/api-config";
import {RequestStatus} from "@/enums/RequestStatus";
import {useRouter} from "next/navigation";

export type RequestDTO = {
    requestId: number
    customer: {
        userId: number
        email: string
        userType: "customer" | "professional"
        firstName: string
        lastName: string
        phoneNumber: string
        profileImageUrl: string | null
        locationId: number
        createdAt: string
        updatedAt: string
        lastLoginAt: string | null
    }
    professional: {
        userId: number
        email: string
        userType: "customer" | "professional"
        firstName: string
        lastName: string
        phoneNumber: string
        profileImageUrl: string | null
        locationId: number
        createdAt: string
        updatedAt: string
        lastLoginAt: string | null
    }
    category: {
        categoryId: number
        name: string
        iconUrl: string | null
    }
    itemName: string
    description: string
    location: {
        locationId: number
        city: string
        province: string
        country: string
    }
    scheduledDate: string  // e.g. "00:58:09"
    status: "pending" | "accepted" | "declined" | "completed"
    createdAt: string
    updatedAt: string
    completedAt: string | null
}

export default function Home() {
    const {isAuthenticated, token} = useAuth()
    const {user} = useUser()
    const router = useRouter();

    const [averageRating, setAverageRating] = useState<number>(0)
    const [pending, setPending] = useState<RequestDTO[]>([])
    const [completed, setCompleted] = useState<RequestDTO[]>([])
    const [filteredPending, setFilteredPending] = useState<RequestDTO[]>([])
    const [filteredCompleted, setFilteredCompleted] = useState<RequestDTO[]>([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        if (!isAuthenticated || !token || user?.userType !== 'professional') return
        load()
    }, [isAuthenticated, token, user?.userType, user?.userId])

    const load = async () => {
        setLoading(true)
        try {
            const headers = {Authorization: `Bearer ${token}`}
            const [pRes, cRes, avgRes] = await Promise.all([
                fetch(
                    `${API_BASE_URL}/request/professional/pending`,
                    {headers}
                ),
                fetch(
                    `${API_BASE_URL}/request/professional/completed`,
                    {headers}
                ),
                fetch(
                    `${API_BASE_URL}/review/professional/${user?.userId}/average`,
                    {headers}
                ),
            ])

            const [pData, cData, avgData] = await Promise.all([
                pRes.json() as Promise<RequestDTO[]>,
                cRes.json() as Promise<RequestDTO[]>,
                avgRes.json() as Promise<{ averageRating: number }>,
            ])
            3
            setPending(pData)
            setCompleted(cData)
            setFilteredPending(pData)
            setFilteredCompleted(cData)
            setAverageRating(avgData.averageRating)
        } catch (err) {
            console.error("Error loading requests:", err)
        } finally {
            setLoading(false)
        }
    }

    const handleFilter = (filters: { searchTerm?: string; dateFilter?: string; date?: string }) => {
        let fp = [...pending]
        let fc = [...completed]

        if (filters.searchTerm) {
            const term = filters.searchTerm.toLowerCase()
            fp = fp.filter(r =>
                `${r.customer.firstName} ${r.customer.lastName}`.toLowerCase().includes(term) ||
                r.itemName.toLowerCase().includes(term) ||
                r.description.toLowerCase().includes(term)
            )
            fc = fc.filter(r =>
                `${r.customer.firstName} ${r.customer.lastName}`.toLowerCase().includes(term) ||
                r.itemName.toLowerCase().includes(term) ||
                r.description.toLowerCase().includes(term)
            )
        }

        if (filters.dateFilter && filters.dateFilter !== 'all') {
            const isToday = filters.dateFilter === 'today'
            const isTomorrow = filters.dateFilter === 'tomorrow'
            const isCustom = filters.dateFilter === 'custom' && filters.date

            const matches = (dateStr: string) => {
                const d = new Date(`${dateStr}`)
                if (isToday) {
                    return format(d, 'MMMM d, yyyy') === format(new Date(), 'MMMM d, yyyy')
                }
                if (isTomorrow) {
                    const t = new Date();
                    t.setDate(t.getDate() + 1)
                    return format(d, 'MMMM d, yyyy') === format(t, 'MMMM d, yyyy')
                }
                if (isCustom) {
                    return format(d, 'MMMM d, yyyy') === format(new Date(filters.date!), 'MMMM d, yyyy')
                }
                return true
            }

            fp = fp.filter(r => matches(r.scheduledDate))
            fc = fc.filter(r => matches(r.scheduledDate))
        }

        setFilteredPending(fp)
        setFilteredCompleted(fc)
    }

    // Update status
    const updateStatus = async (requestId: number, status: string) => {
        try {
            const response = await fetch(`${API_BASE_URL}/request/status`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({ requestId, status }),
            });

            if (response.status === 200) {
                const res = await response.json();

                if (res.chatId) {
                    router.push(`/chat/${res.chatId}`);
                }
            } else if (response.status === 204) {
                await load();
            } else {
                console.error("Failed to update status", response.statusText);
            }
        } catch (err) {
            console.error("Failed to update status", err);
        }
    };


    const handleAccept = (id: number) => updateStatus(id, RequestStatus.accepted)
    const handleDecline = (id: number) => updateStatus(id, RequestStatus.declined)

    if (!isAuthenticated) {
        return <p className="p-8 text-center">Please <Link href="/login">log in</Link>.</p>
    }

    if (user?.userType === 'customer') {
        return (
            <div className="container mx-auto px-4 py-12">
                <div className="max-w-3xl mx-auto text-center mb-12">
                    <h1 className="text-4xl font-bold mb-4">
                        Deskundige begeleiding voor je tweedehands aankopen
                    </h1>
                    <p className="text-xl text-slate-600">
                        Verbind met professionals die je kunnen helpen weloverwogen beslissingen te nemen
                    </p>
                </div>
                <div className="grid lg:grid-cols-3 gap-8">
                    <div className="lg:col-span-2">
                        <Card className="p-6 mb-8">
                            <SearchForm/>
                        </Card>
                    </div>
                    <div><RecentChats/></div>
                </div>
            </div>
        )
    }

    return (
        <div className="container mx-auto px-4 py-12">
            <div className="flex justify-between items-center mb-8">
                <h1 className="text-3xl font-bold">Welkom terug, {user?.firstName}</h1>
                <Link href="/profile"><Button>Bewerk Profiel</Button></Link>
            </div>
            <div className="grid lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2">
                    <RequestFilter onFilter={handleFilter}/>

                    <Tabs defaultValue="pending">
                        <TabsList className="mb-6">
                            <TabsTrigger value="pending">Verzoeken</TabsTrigger>
                            <TabsTrigger value="completed">Afgerond</TabsTrigger>
                        </TabsList>

                        <TabsContent value="pending" className="space-y-6">
                            {loading ? (
                                <p>Loading…</p>
                            ) : filteredPending.length === 0 ? (
                                <Card>
                                    <CardContent className="py-8 text-center">
                                        <p className="text-slate-500">Geen verzoeken</p>
                                    </CardContent>
                                </Card>
                            ) : (
                                filteredPending.map(req => (
                                    <Card key={req.requestId}>
                                        <CardHeader className="flex justify-between items-start pb-3">
                                            <div className="flex items-center gap-3">
                                                <Avatar>
                                                    <AvatarImage
                                                        src={req.customer.profileImageUrl ?? "/placeholder.svg"}
                                                        alt={req.customer.firstName}
                                                    />
                                                    <AvatarFallback>{req.customer.firstName[0]}</AvatarFallback>
                                                </Avatar>
                                                <div>
                                                    <CardTitle>
                                                        {req.customer.firstName} {req.customer.lastName}
                                                    </CardTitle>
                                                    <CardDescription>
                                                        {req.category.name} – {req.itemName}
                                                    </CardDescription>
                                                </div>
                                            </div>
                                            <Badge variant="outline" className="bg-yellow-50 text-yellow-700">
                                                In afwachting
                                            </Badge>
                                        </CardHeader>
                                        <CardContent>
                                            <div className="space-y-4">
                                                <div className="flex gap-4 text-sm text-slate-600">
                                                    <div className="flex items-center">
                                                        <MapPin className="h-4 w-4 mr-1"/>
                                                        <span>
                              {req.location.city}, {req.location.province}
                            </span>
                                                    </div>
                                                    <div className="flex items-center">
                                                        <Calendar className="h-4 w-4 mr-1"/>
                                                        <span>
                              {format(
                                  new Date(`${req.scheduledDate}`),
                                  "MMMM d, yyyy"
                              )}
                            </span>
                                                    </div>
                                                </div>
                                                <p className="text-slate-700">{req.description}</p>
                                                <div className="flex gap-3 pt-2">
                                                    <Button onClick={() => handleAccept(req.requestId)}
                                                            className="flex-1">
                                                        <CheckCircle className="mr-2 h-4 w-4"/> Accepteren
                                                    </Button>
                                                    <Button variant="outline" onClick={() => handleDecline(req.requestId)}

                                                            className="flex-1">
                                                        <XCircle className="mr-2 h-4 w-4"/> Afwijzen
                                                    </Button>
                                                </div>
                                            </div>
                                        </CardContent>
                                    </Card>
                                ))
                            )}
                        </TabsContent>

                        <TabsContent value="completed" className="space-y-6">
                            {loading ? (
                                <p>Laden…</p>
                            ) : filteredCompleted.length === 0 ? (
                                <Card>
                                    <CardContent className="py-8 text-center">
                                        <p className="text-slate-500">Niks afgerond</p>
                                    </CardContent>
                                </Card>
                            ) : (
                                filteredCompleted.map(job => (
                                    <Card key={job.requestId}>
                                        <CardHeader className="flex justify-between items-start pb-3">
                                            <div className="flex items-center gap-3">
                                                <Avatar>
                                                    <AvatarImage
                                                        src={job.customer.profileImageUrl ?? "/placeholder.svg"}
                                                        alt={job.customer.firstName}
                                                    />
                                                    <AvatarFallback>{job.customer.firstName[0]}</AvatarFallback>
                                                </Avatar>
                                                <div>
                                                    <CardTitle>
                                                        {job.customer.firstName} {job.customer.lastName}
                                                    </CardTitle>
                                                    <CardDescription>
                                                        {job.category.name} – {job.itemName}
                                                    </CardDescription>
                                                </div>
                                            </div>
                                            <Badge variant="outline" className="bg-green-50 text-green-700">
                                                Completed
                                            </Badge>
                                        </CardHeader>
                                        <CardContent>
                                            <div className="space-y-4">
                                                <div className="flex gap-4 text-sm text-slate-600">
                                                    <div className="flex items-center">
                                                        <MapPin className="h-4 w-4 mr-1"/>
                                                        <span>
                              {job.location.city}, {job.location.province}
                            </span>
                                                    </div>
                                                </div>
                                                <p className="text-slate-700">{job.description}</p>
                                            </div>
                                        </CardContent>
                                    </Card>
                                ))
                            )}
                        </TabsContent>
                    </Tabs>
                </div>

                <div className="space-y-6">
                    <RecentChats/>

                    <Card>
                        <CardHeader>
                            <CardTitle>Jouw statestieken</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-4">
                                <div className="flex justify-between">
                                    <span className="text-slate-600">Afgerond</span>
                                    <span className="font-semibold">{completed.length}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-slate-600">Beoordeling</span>
                                    <div className="flex items-center mb-2">
                                        <Star className="h-4 w-4 text-yellow-500 fill-current mr-1"/>
                                        <span className="font-semibold">{averageRating}</span>
                                    </div>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    )
}

import { useEffect, useState } from "react";
import { supabase } from '../lib/supabase'
import Panel from './ui/Panel'
import Button from './ui/Button'
import EditListing from './EditListing'
import type { Listing } from '../data/sampleListings'

type MyListing = {
    id: string
    title: string
    price: number
    category: string
    condition: string
    description: string | null
    pickup_location: string
    seasonal_tag: string | null
    photos: string[] | null
    seller_id: string
    status: string
    created_at: string
}
type MyListingsProps = {
    userId: string
    onListingsChanged: () => void
}
function ListingCard({ listing, onStatusChange, onEdit, onDelete, updating }: {
    listing: MyListing
    onStatusChange: () => void
    onEdit?: () => void
    onDelete?: () => void
    updating: boolean
}) {
    return (
        <div className="relative w-48 shrink-0 overflow-hidden rounded-xl border border-white/10 bg-bg/70">
            {listing.photos?.[0] ? (
                <img
                    src={listing.photos[0]}
                    alt={listing.title}
                    className="h-28 w-full object-cover"
                />
            ) : (
                <div className="flex h-28 items-center justify-center text-4xl">
                    📦
                </div>
            )}
            <p className="truncate px-3 pt-2 text-sm">
                {listing.title}
            </p>
            <p className="px-3 pb-3 font-display text-sm font-bold text-lsu-gold">
                ${listing.price}
            </p>
            <div className="space-y-2 border-t border-white/10 p-3">
                {listing.status === 'available' && onEdit && (
                    <Button
                        variant="ghost"
                        className="w-full"
                        onClick={onEdit}
                        disabled={updating}
                    >
                        Edit Listing
                    </Button>
                )}
                <Button
                    variant="ghost"
                    className="w-full"
                    onClick={onStatusChange}
                    disabled={updating}
                    >
                    {updating
                        ? 'Updating...'
                        : listing.status === 'available'
                            ? 'Mark as Sold'
                            : 'Mark as Available'}
                </Button>
                {listing.status === 'available' && onDelete && (
                    <Button
                        variant="ghost"
                        className="w-full text-red-400 hover:text-red-300"
                        onClick={onDelete}
                        disabled={updating}
                    >
                        Delete Listing
                    </Button>
                )}
            </div>
        </div>
    )
}
function MyListings({ userId, onListingsChanged }: MyListingsProps) {
    const [listings, setListings] = useState<MyListing[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [updatingId, setUpdatingId] = useState<string | null>(null)
    const [editingListing, setEditingListing] = useState<Listing | null>(null)
    const [refreshKey, setRefreshKey] = useState(0)
    useEffect(() => {
        let active = true
        async function loadListings() {
            setLoading(true)
            setError('')
            const { data,error } = await supabase
                .from('listings')
                .select('*')
                .eq('seller_id', userId)
                .order('created_at', { ascending: false })
            if (!active) return
            if (error) {
                setError('Could not load listings')
            }
            else {
                setListings((data ?? []) as MyListing[])
            }
            setLoading(false)
        }
        loadListings()
        return () => {
            active = false
        }
    }, [userId, refreshKey])
    const activeListings = listings.filter(
        (listing) => listing.status === 'available'
    )
    const soldListings = listings.filter(
        (listing) => listing.status === 'sold'
    )
    async function handleStatusChange(listingId: string, status: 'available' | 'sold'){
        setUpdatingId(listingId)
        setError('')
        const { data, error } = await supabase
            .from('listings')
            .update({ status })
            .eq('id', listingId)
            .eq('seller_id', userId)
            .select('id')
            .single()
        setUpdatingId(null)
        if (error || !data) {
            setError('Could not update listing status')
            return
        }
        setListings((current) =>
            current.map((listing) =>
                listing.id === listingId
                    ? { ...listing,status }
                    : listing
            )
        )
        onListingsChanged()
    }
    async function handleDeleteListing(listingId: string) {
        if (!window.confirm('Permanently delete this listing and its associated messages? This cannot be undone.')) {
            return
        }
        setUpdatingId(listingId)
        setError('')
        const { data, error } = await supabase
            .from('listings')
            .delete()
            .eq('id', listingId)
            .eq('seller_id', userId)
            .eq('status', 'available')
            .select('id')
            .single()
        setUpdatingId(null)
        if (error || !data) {
            setError('Could not delete listing')
            return
        }
        setListings((current) =>
            current.filter((listing) => listing.id !== listingId)
        )
        onListingsChanged()
    }
    function handleEditListing(listing: MyListing) {
        setEditingListing({
            id: listing.id,
            title: listing.title,
            price: Number(listing.price),
            pickup: listing.pickup_location,
            tag: listing.seasonal_tag ?? 'General Trading',
            icon: '📦',
            photo: listing.photos?.[0] ?? null,
            sellerId: listing.seller_id,
            createdAt: listing.created_at,
            category: listing.category,
            condition: listing.condition,
            description: listing.description,
            seller: {
                name: '',
                initials: '',
                rating: 0,
                trades: 0,
                verified: true,
            },
        })
    }
    if (editingListing) {
        return (
            <EditListing
                key={editingListing.id}
                listing={editingListing}
                onCancel={() => setEditingListing(null)}
                onPosted={() => {
                    setEditingListing(null)
                    setRefreshKey((current) => current + 1)
                    onListingsChanged()
                }}
            />
        )
    }
    return (
        <main className="relative space-y-6 px-8 pt-6 pb-24">
            <Panel className="mx-auto max-w-5xl">
                <p className="font-display text-xs font-semibold uppercase tracking-[0.25em] text-glow">
                    My Account
                </p>
                <h1 className="mt-2 font-display text-3xl font-bold">
                    My Listings
                </h1>
                <p className="mt-2 text-sm text-muted">
                    View and manage your listed items.
                </p>
                <p className="mt-6 font-display text-xs font-semibold uppercase tracking-[0.2em] text-muted">
                    Active Listings ({activeListings.length})
                </p>
                <div className="mt-4 flex gap-4 overflow-x-auto pb-2">
                    {loading ? (
                        <p className="text-sm text-muted">
                            Loading listings...
                        </p>
                    ) : activeListings.length === 0 ? (
                        <p className="text-sm text-muted">
                            No active listings.
                        </p>
                    ) : (
                        activeListings.map((listing) => (
                            <ListingCard
                                key={listing.id}
                                listing={listing}
                                onEdit={() => handleEditListing(listing)}
                                onDelete={() => handleDeleteListing(listing.id)}
                                onStatusChange={() => {
                                    if (window.confirm('Mark this item as sold?')) {
                                        handleStatusChange(listing.id, 'sold')
                                    }
                                }}
                                updating={updatingId !== null}
                            />
                        ))
                    )}
                </div>
                {error && (
                    <p className="mt-4 text-sm text-red-400">{error}</p>
                )}
            </Panel>
            <Panel className="mx-auto max-w-5xl">
                <p className="font-display text-xs font-semibold uppercase tracking-[0.25em] text-glow">
                    Listing History
                </p>
                <h2 className="mt-2 font-display text-3xl font-bold">
                    Sold Items
                </h2>
                <p className="mt-2 text-sm text-muted">
                    Items you've previously marked as sold.
                </p>
                <div className="mt-6 flex gap-4 overflow-x-auto pb-2">
                    {loading ? (
                        <p className="text-sm text-muted">
                            Loading listings...
                        </p>
                    ) : soldListings.length === 0 ? (
                        <p className="text-sm text-muted">
                            No items sold yet.
                        </p>
                    ) : (
                        soldListings.map((listing) => (
                            <ListingCard
                                key={listing.id}
                                listing={listing}
                                onStatusChange={() => {
                                    handleStatusChange(listing.id, 'available')
                                }}
                                updating={updatingId !== null}
                            />
                        ))
                    )}
                </div>
            </Panel>
        </main>
    )
}
export default MyListings
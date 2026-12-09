import { useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
import Panel from './ui/Panel'
import Button from './ui/Button'
import { campusZones } from '../data/campusZones'

// Page Author: Trevor Ceaser

type ProfileData = {
    full_name: string | null
    avatar_url: string | null
    campus_area: string | null
}
type ProfileProps = {
    user: User
    savedCount: number
}
const labelClass = 'font-display text-xs font-semibold uppercase tracking-[0.2em] text-muted'
const rowClass = 'flex items-center justify-between gap-4 border-b border-white/10 py-4'
const statClass = 'rounded-xl border border-white/10 bg-bg/60 p-5 text-center'
const inputClass = 'w-full max-w-xs rounded-xl border border-white/10 bg-bg/60 px-4 py-2 text-ink placeholder:text-muted focus:border-glow focus:outline-none focus:ring-2 focus:ring-glow/40'
function formatDate(date: string) {
    return new Date(date).toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
    })
}
function Profile({ user, savedCount }: ProfileProps) {
    const [profile, setProfile] = useState<ProfileData | null>(null)
    const [activeListings, setActiveListings] = useState<number | null>(null)
    const [soldListings, setSoldListings] = useState<number | null>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [isEditing, setIsEditing] = useState(false)
    const [fullName, setFullName] = useState('')
    const [campusArea, setCampusArea] = useState('')
    const [saving, setSaving] = useState(false)
    const email = user.email ?? ''
    const username = email.split('@')[0]
    const parts = username.split(/[._]/).filter(Boolean)
    const initials = (
        parts.length > 1
            ? parts[0][0] + parts[1][0]
            : username.slice(0, 2)
    ).toUpperCase()
    useEffect(() => {
        let active = true
        async function loadProfile() {
            setLoading(true)
            setError('')
            setProfile(null)
            setActiveListings(null)
            setSoldListings(null)
            const [profileResult, listingResult, soldResult] = await Promise.all([
                supabase
                    .from('profiles')
                    .select('full_name, avatar_url, campus_area')
                    .eq('id', user.id)
                    .maybeSingle(),
                supabase
                    .from('listings')
                    .select('id', { count: 'exact', head: true })
                    .eq('seller_id', user.id)
                    .eq('status', 'available'),
                supabase
                    .from('listings')
                    .select('id', { count: 'exact', head: true })
                    .eq('seller_id', user.id)
                    .eq('status', 'sold')
            ])
            if (!active) return
            if (profileResult.error) {
                setError('Could not load profile')
            }
            else {
                setProfile(profileResult.data)
            }
            if (listingResult.error) {
                setError('Some account information could not be loaded')
            }
            else {
                setActiveListings(listingResult.count ?? 0)
            }
            if (soldResult.error) {
                setError('Could not load sold listings')
            }
            else {
                setSoldListings(soldResult.count ?? 0)
            }
            setLoading(false)
        }
        loadProfile()
        return () => {
            active = false
        }
    }, [user.id])
    function handleEditProfile() {
        setFullName(profile?.full_name ?? '')
        setCampusArea(profile?.campus_area ?? '')
        setError('')
        setIsEditing(true)
    }
    function handleCancelEdit() {
        setIsEditing(false)
        setError('')
    }
    async function handleSaveProfile() {
        setSaving(true)
        setError('')
        const {data, error: updateError} = await supabase
            .from('profiles')
            .update({
                full_name: fullName.trim() || null,
                campus_area: campusArea.trim() || null,
            })
            .eq('id', user.id)
            .select('full_name, avatar_url, campus_area')
            .single()
        setSaving(false)
        if (updateError) {
            setError('Error updating profile')
            return
        }
        setProfile(data)
        setIsEditing(false)
    }
    return (
        <main className="relative px-8 pt-6 pb-24">
            <Panel className="mx-auto max-w-3xl">
                <p className="font-display text-xs font-semibold uppercase tracking-[0.25em] text-glow">
                    My Account
                </p>
                <div className="mt-2 flex items-center justify-between gap-4">
                    <h1 className="font-display text-4xl font-bold">
                        My Profile
                    </h1>
                    {!isEditing && (
                        <Button
                            variant="ghost"
                            onClick={handleEditProfile}
                            disabled={loading || saving}
                        >
                            Edit Profile
                        </Button>
                    )}
                </div>
                <p className="mt-2 text-sm text-muted">
                    View your ShopFlow account information.
                </p>
                <div className="mt-8 flex items-center gap-5">
                    {profile?.avatar_url ? (
                        <img
                            src={profile.avatar_url}
                            alt="Profile avatar"
                            className="h-20 w-20 rounded-full border-2 border-neon object-cover"
                        />
                    ) : (
                        <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full border-2 border-neon bg-surface font-display text-2xl font-bold shadow-[0_0_14px_rgb(47_107_255/0.7)]">
                            {initials}
                        </div>
                    )}
                    <div>
                        <h2 className="font-display text-2xl font-bold">
                            {profile?.full_name || username}
                        </h2>
                        <p className="mt-1 text-sm text-muted">
                            @{username}
                        </p>
                    </div>
                </div>
                <div className="mt-10">
                    <p className={labelClass}>
                        Account Information
                    </p>
                    <div className="mt-4">
                        <div className={rowClass}>
                            <p className="font-medium">Full Name</p>
                            {isEditing ? (
                                <input
                                    type="text"
                                    aria-label="Full Name"
                                    value={fullName}
                                    onChange={(event) => setFullName(event.target.value)}
                                    placeholder="Enter Full Name"
                                    disabled={saving}
                                    className={inputClass}
                                />
                            ) : (
                                <p className="break-all text-right text-muted">
                                    {loading ? 'Loading...' : profile?.full_name || 'Not specified'}
                                </p>
                            )}
                        </div>
                        <div className={rowClass}>
                            <p className="font-medium">Email Address</p>
                            <p className="break-all text-right text-muted">
                                {email}
                            </p>
                        </div>
                        <div className={rowClass}>
                            <p className="font-medium">Campus Area</p>
                            {isEditing ? (
                                <select
                                    aria-label="Campus Area"
                                    value={campusArea}
                                    onChange={(event) => setCampusArea(event.target.value)}
                                    disabled={saving}
                                    className={inputClass}
                                >
                                    <option value="">Select Campus Area</option>
                                    {campusZones.map((zone) => (
                                        <option key={zone} value={zone}>
                                            {zone}
                                        </option>
                                    ))}
                                </select>
                            ) : (
                                <p className="break-words text-right text-muted">
                                    {loading ? 'Loading...' : profile?.campus_area || 'Not specified'}
                                </p>
                            )}
                        </div>
                        <div className={rowClass}>
                            <p className="font-medium">Member Since</p>
                            <p className="text-right text-muted">
                                {formatDate(user.created_at)}
                            </p>
                        </div>
                    </div>
                </div>
                {isEditing && (
                    <div className="mt-6 flex justify-end gap-3">
                        <Button
                            variant="ghost"
                            onClick={handleCancelEdit}
                            disabled={saving}
                            >
                            Cancel
                        </Button>
                        <Button
                            onClick={handleSaveProfile}
                            disabled={saving}
                            >
                            {saving ? 'Saving...' : 'Save Changes'}
                        </Button>
                    </div>
                )}
                <div className="mt-8">
                    <p className={labelClass}>
                        Marketplace Activity
                    </p>
                    <div className="mt-4 grid gap-4 sm:grid-cols-3">
                        <div className={statClass}>
                            <p className="font-display text-3xl font-bold text-glow">
                                {loading ? '...' : activeListings ?? '—'}
                            </p>
                            <p className="mt-2 text-sm text-muted">
                                Active Listings
                            </p>
                        </div>
                        <div className={statClass}>
                            <p className="font-display text-3xl font-bold text-glow">
                                {loading ? '...' : soldListings ?? '-'}
                            </p>
                            <p className="mt-2 text-sm text-muted">
                                Items Sold
                            </p>
                        </div>
                        <div className={statClass}>
                            <p className="font-display text-3xl font-bold text-glow">
                                {savedCount}
                            </p>
                            <p className="mt-2 text-sm text-muted">
                                Saved Items
                            </p>
                        </div>
                    </div>
                </div>
                {error && (
                    <p className="mt-4 text-sm text-red-400">{error}</p>
                )}
            </Panel>
        </main>
    )
}
export default Profile

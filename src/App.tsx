import { useEffect, useRef, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './lib/supabase'
import { fetchListings } from './lib/listings'
import { fetchName, fetchUnreadCount } from './lib/messages'
import type { ChatTarget, Message } from './lib/messages'
import { addAlert, fetchAlerts, fetchSavedIds, isNewer, matchesAlert, removeAlert, saveListing, unsaveListing } from './lib/wishlist'
import type { WishlistAlert } from './lib/wishlist'
import AddListing from './components/AddListing'
import Background from './components/Background'
import CampusMap from './components/CampusMap'
import ChatPanel from './components/ChatPanel'
import FeaturedCard from './components/FeaturedCard'
import Login from './components/Login'
import MessagesPage from './components/MessagesPage'
import NotificationBell from './components/NotificationBell'
import type { Notification } from './components/NotificationBell'
import Profile from './components/Profile'
import MyListings from './components/MyListings'
import TopBar from './components/TopBar'
import WishlistPage from './components/WishlistPage'
import Button from './components/ui/Button'
import Tag from './components/ui/Tag'
import Tile from './components/ui/Tile'
import { sampleListings, seasonalTags, tagAccents } from './data/sampleListings'
import { campusZones } from './data/campusZones'
import type { Listing } from './data/sampleListings'
 
function App() {
  const pageRef = useRef<HTMLDivElement>(null)
  const [session, setSession] = useState<Session | null>(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('Explore')
  const [focusedIndex, setFocusedIndex] = useState(0)
  const [selectedTag, setSelectedTag] = useState<string | null>(null)
  const [selectedZone, setSelectedZone] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [sortOrder, setSortOrder] = useState('default')
  const [minPrice, setMinPrice] = useState('')
  const [maxPrice, setMaxPrice] = useState('')
  const [realListings, setRealListings] = useState<Listing[]>([])
  const [chat, setChat] = useState<ChatTarget | null>(null)
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set())
  const [alerts, setAlerts] = useState<WishlistAlert[]>([])
  const [toast, setToast] = useState<{ keyword: string; listingId: string; title: string } | null>(null)
  const [unreadMessages, setUnreadMessages] = useState(0)
  const [messageToast, setMessageToast] = useState<(ChatTarget & { body: string }) | null>(null)
 
  const allListings = realListings.length > 0 ? realListings : sampleListings
  const visibleListings = allListings.filter((listing) => {
    const matchesTag =
    !selectedTag || listing.tag === selectedTag
    
    const matchesZone =
    !selectedZone || listing.pickup === selectedZone

    const query = searchQuery.toLowerCase().trim()

    const matchesSearch =
      !query ||
      listing.title.toLowerCase().includes(query) ||
      listing.category.toLowerCase().includes(query) ||
      listing.pickup.toLowerCase().includes(query)

    const matchesMinPrice = minPrice === '' || listing.price >= Number(minPrice)
    const matchesMaxPrice = maxPrice === '' || listing.price <= Number(maxPrice)

    return matchesTag && matchesZone && matchesSearch && matchesMinPrice && matchesMaxPrice
  })
  const sortedListings = [...visibleListings]
  if (sortOrder === 'low-high') {
    sortedListings.sort((a, b) => a.price - b.price)
  } else if (sortOrder === 'high-low') {
    sortedListings.sort((a, b) => b.price - a.price)
  }
  const focused = sortedListings[focusedIndex] ?? sortedListings[0]
  const accent = focused ? (tagAccents[focused.tag] ?? '#2f6bff') : '#2f6bff'
 
  const clearFilters = () => {
    setSearchQuery('')
    setSortOrder('default')
    setMinPrice('')
    setMaxPrice('')
    setSelectedTag('')
    setSelectedZone('')
    setFocusedIndex(0)
  }

  const getListingAge = (createdAt?: string) => {
    if (!createdAt) return 'recently'

    const minutes = Math.floor((Date.now() - new Date(createdAt).getTime()) / 60000)

    if (minutes < 60) return `${minutes}m ago`
    const hours = Math.floor(minutes / 60)
    if (hours < 24) return `${hours}h ago`
    const days = Math.floor(hours / 24)

    return `${days}d ago`
}

  function handleTagClick(tag: string) {
    setSelectedTag((current) => (current === tag ? null : tag))
    setFocusedIndex(0)
  }
 
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'ArrowRight') {
        setFocusedIndex((i) => Math.min(i + 1, visibleListings.length - 1))
      } else if (event.key === 'ArrowLeft') {
        setFocusedIndex((i) => Math.max(i - 1, 0))
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [visibleListings.length])
 
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setAuthLoading(false)
    })
    const { data } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession)
    })
    return () => data.subscription.unsubscribe()
  }, [])
 
  const userId = session?.user.id
 
  useEffect(() => {
    if (!userId) return
    let active = true
    fetchListings().then((listings) => {
      if (active) setRealListings(listings)
    })
    return () => {
      active = false
    }
  }, [userId])
 
  useEffect(() => {
    if (!userId) return
    let active = true
    Promise.all([fetchSavedIds(), fetchAlerts()]).then(([ids, myAlerts]) => {
      if (!active) return
      setSavedIds(ids)
      setAlerts(myAlerts)
    })
    return () => {
      active = false
    }
  }, [userId])
 
  const alertsRef = useRef<WishlistAlert[]>([])
  useEffect(() => {
    alertsRef.current = alerts
  }, [alerts])
 
  useEffect(() => {
    if (!userId) return
    const channel = supabase
      .channel('new-listings')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'listings' }, (payload) => {
        const row = payload.new as { id: string; title: string; seller_id: string; seasonal_tag: string | null; category: string }
        fetchListings().then(setRealListings)
        if (row.seller_id === userId) return
        const listing = { title: row.title, tag: row.seasonal_tag ?? 'General Trading', category: row.category }
        const hit = alertsRef.current.find((alert) => matchesAlert(listing, alert.keyword))
        if (hit) setToast({ keyword: hit.keyword, listingId: row.id, title: row.title })
      })
      .subscribe()
    return () => {
      supabase.removeChannel(channel)
    }
  }, [userId])
 
  const chatRef = useRef<ChatTarget | null>(null)
  useEffect(() => {
    chatRef.current = chat
  }, [chat])
 
  const listingsRef = useRef<Listing[]>([])
  useEffect(() => {
    listingsRef.current = allListings
  })
 
  useEffect(() => {
    if (!userId) return
    const me = userId
    fetchUnreadCount(me).then(setUnreadMessages)
    const channel = supabase
      .channel('my-messages')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages', filter: `receiver_id=eq.${me}` },
        async (payload) => {
          const message = payload.new as Message
          fetchUnreadCount(me).then(setUnreadMessages)
          const open = chatRef.current
          if (open && open.listingId === message.listing_id && open.otherUserId === message.sender_id) return
          const listing = listingsRef.current.find((l) => String(l.id) === message.listing_id)
          const otherName = await fetchName(message.sender_id)
          setMessageToast({
            listingId: message.listing_id,
            listingTitle: listing?.title ?? 'your listing',
            otherUserId: message.sender_id,
            otherName,
            body: message.body,
          })
        },
      )
      .subscribe()
    return () => {
      supabase.removeChannel(channel)
    }
  }, [userId])
 
  function refreshUnread() {
    if (userId) fetchUnreadCount(userId).then(setUnreadMessages)
  }
 
  useEffect(() => {
    if (!messageToast) return
    const timer = setTimeout(() => setMessageToast(null), 8000)
    return () => clearTimeout(timer)
  }, [messageToast])
 
  const notifications: Notification[] = []
  const seenIds = new Set<string>()
  for (const listing of allListings) {
    if (!listing.sellerId || listing.sellerId === userId || !listing.createdAt) continue
    const createdAt = listing.createdAt
    const hit = alerts.find((alert) => isNewer(createdAt, alert.created_at) && matchesAlert(listing, alert.keyword))
    if (!hit || seenIds.has(String(listing.id))) continue
    seenIds.add(String(listing.id))
    notifications.push({
      listingId: String(listing.id),
      keyword: hit.keyword,
      title: listing.title,
      price: listing.price,
      photo: listing.photo,
      icon: listing.icon,
      createdAt,
    })
  }
  notifications.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
 
  const seenKey = 'shopflow-notifications-seen'
  const [lastSeen, setLastSeen] = useState(() => {
    try {
      return localStorage.getItem(seenKey) ?? ''
    } catch {
      return ''
    }
  })
 
  function markNotificationsSeen() {
    const now = new Date().toISOString()
    setLastSeen(now)
    try {
      localStorage.setItem(seenKey, now)
    } catch {
      // storage can be blocked in private mode
    }
  }
 
  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 7000)
    return () => clearTimeout(timer)
  }, [toast])
 
  async function handleToggleSave(listing: Listing) {
    const id = String(listing.id)
    const isSaved = savedIds.has(id)
    setSavedIds((current) => {
      const next = new Set(current)
      if (isSaved) next.delete(id)
      else next.add(id)
      return next
    })
    const { error } = isSaved ? await unsaveListing(id) : await saveListing(id)
    if (error) {
      console.error('Could not update wishlist:', error.message)
      setSavedIds(await fetchSavedIds())
    }
  }
 
  async function handleAddAlert(keyword: string) {
    const { data, error } = await addAlert(keyword)
    if (error || !data) return error?.message ?? 'Could not add that alert.'
    setAlerts((current) => [...current, data as WishlistAlert])
    return null
  }
 
  async function handleRemoveAlert(id: string) {
    setAlerts((current) => current.filter((alert) => alert.id !== id))
    await removeAlert(id)
  }
 
  function handleViewListing(listingId: string) {
    const index = allListings.findIndex((listing) => String(listing.id) === listingId)
    setSelectedTag(null)
    setSelectedZone(null)
    setFocusedIndex(Math.max(index, 0))
    setActiveTab('Explore')
    setToast(null)
  }
 
  function handlePosted() {
    setActiveTab('Explore')
    setSelectedTag(null)
    setSelectedZone(null)
    setFocusedIndex(0)
    fetchListings().then(setRealListings)
  }
 
  function handlePickZone(zone: string) {
    setSelectedZone(zone)
    setSelectedTag(null)
    setFocusedIndex(0)
    setActiveTab('Explore')
  }
 
  function handleMouseMove(event: React.MouseEvent<HTMLDivElement>) {
    const page = pageRef.current
    if (!page) return
    page.style.setProperty('--x', `${event.clientX}px`)
    page.style.setProperty('--y', `${event.clientY}px`)
  }
 
  if (authLoading) return null
 
  if (!session) {
    return (
      <div className="relative min-h-screen overflow-hidden">
        <Background accent="#2f6bff" />
        <div className="relative">
          <Login />
        </div>
      </div>
    )
  }
 
  return (
    <div ref={pageRef} onMouseMove={handleMouseMove} className="relative min-h-screen overflow-hidden">
      <Background accent={accent} />
      <div className="grid-glow pointer-events-none fixed inset-0" />
      <TopBar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        email={session.user.email ?? ''}
        onSignOut={() => supabase.auth.signOut()}
        badges={{ Messages: unreadMessages }}
        actions={
          <NotificationBell
            items={notifications}
            lastSeen={lastSeen}
            onOpen={markNotificationsSeen}
            onView={handleViewListing}
          />
        }
      />
      {activeTab === 'Profile' ? (
          <Profile user={session.user} savedCount={savedIds.size} />
      ) : activeTab === 'MyListings' ? (
          <MyListings
            userId={session.user.id}
            onListingsChanged={() => fetchListings().then(setRealListings)}
          />
      ) : activeTab === 'Sell' ? (
        <AddListing onPosted={handlePosted} />
      ) : activeTab === 'Map' ? (
        <CampusMap listings={allListings} onPickZone={handlePickZone} />
      ) : activeTab === 'Wishlist' ? (
        <WishlistPage
          listings={allListings}
          savedIds={savedIds}
          alerts={alerts}
          myId={session.user.id}
          onToggleSave={handleToggleSave}
          onAddAlert={handleAddAlert}
          onRemoveAlert={handleRemoveAlert}
          onView={(listing) => handleViewListing(String(listing.id))}
        />
      ) : activeTab === 'Messages' ? (
        <MessagesPage key={chat ? 'chat-open' : 'chat-closed'} myId={session.user.id} onOpen={setChat} />
      ) : (
        <main className="relative px-8 pt-10">
          {focused && (
            <div className="flex items-start justify-between gap-10">
              <section key={focused.id} className="min-h-56 max-w-3xl animate-[fadeIn_0.4s_ease-out]">
                <p
                  className="font-display text-xs font-semibold uppercase tracking-[0.25em] transition-colors duration-700"
                  style={{ color: accent }}
                >
                  {focused.tag}
                </p>
                <h1 className="mt-3 font-display text-5xl font-bold leading-tight">{focused.title}</h1>
                <p className="text-xs text-muted">
  Posted {getListingAge(focused.createdAt)}
</p>
                <p className="mt-3 text-muted">
                  Pickup at <span className="text-ink">{focused.pickup}</span>
                </p>
                <div className="mt-6 flex items-center gap-4">
                  <span className="font-display text-3xl font-bold text-lsu-gold">${focused.price}</span>
                  <Button
                    disabled={!focused.sellerId || focused.sellerId === session.user.id}
                    onClick={() =>
                      focused.sellerId &&
                      setChat({
                        listingId: String(focused.id),
                        listingTitle: focused.title,
                        otherUserId: focused.sellerId,
                        otherName: focused.seller.name,
                      })
                    }
                    className="disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {focused.sellerId === session.user.id ? 'Your listing' : 'Message Seller'}
                  </Button>
                  {focused.sellerId && focused.sellerId !== session.user.id && (
                    <Button variant="ghost" onClick={() => handleToggleSave(focused)}>
                      {savedIds.has(String(focused.id)) ? (
                        <span className="text-lsu-gold">♥ Saved</span>
                      ) : (
                        '♡ Wishlist'
                      )}
                    </Button>
                  )}
                </div>
              </section>
              <div className="hidden lg:block">
                <FeaturedCard listing={focused} accent={accent} />
              </div>
            </div>
          )}
          
          <div className="mt-8 mb-6 flex flex-wrap items-center gap-4">
            <input
              type="text"
              placeholder="Search listings..."
              value={searchQuery}
              onChange={(event) => {
                setSearchQuery(event.target.value)
                setFocusedIndex(0)
              }}
              className="w-72 rounded-full border border-white/15 bg-bg/60 px-5 py-3 text-sm text-ink outline-none focus:border-glow"
            />
            
            <select
              value={sortOrder}
              onChange={(event) => {
                setSortOrder(event.target.value)
                setFocusedIndex(0)
              }}
              className="rounded-full border border-white/15 bg-bg/60 px-4 py-3 text-sm text-muted outline-none focus:border-glow [&>option]:bg-surface"
            >
              <option value="default">Default Sorting</option>
              <option value="low-high">Price: Low to High</option>
              <option value="high-low">Price: High to Low</option>
            </select>

            <input
              type="number"
              placeholder="Min Price"
              value={minPrice}
              min="0"
              onChange={(event) => {
                setMinPrice(event.target.value)
                setFocusedIndex(0)
              }}
              className="w-32 rounded-full border border-white/15 bg-bg/60 px-4 py-3 text-sm text-muted outline-none focus:border-glow"
            />
            <input
              type="number"
              placeholder="Max Price"
              value={maxPrice}
              min="0"
              onChange={(event) => {
                setMaxPrice(event.target.value)
                setFocusedIndex(0)
              }}
              className="w-32 rounded-full border border-white/15 bg-bg/60 px-4 py-3 text-sm text-muted outline-none focus:border-glow"
            />

            <button
            onClick={clearFilters}
            className="rounded-full border border-white/15 bg-bg/60 px-4 py-3 text-sm text-muted hover:border-glow hover:text-ink transition"
            >Clear Filters
            </button>
          </div>

          <div className="mt-12 flex flex-wrap items-center gap-3">
            {seasonalTags.map((tag) => (
              <Tag key={tag} label={tag} active={selectedTag === tag} onClick={() => handleTagClick(tag)} />
            ))}
            <select
              value={selectedZone ?? ''}
              onChange={(event) => {
                setSelectedZone(event.target.value || null)
                setFocusedIndex(0)
              }}
              aria-label="Filter by campus spot"
              className={`rounded-full border bg-bg/60 px-4 py-2 font-display text-xs font-semibold uppercase tracking-wider transition focus:outline-none [&>option]:bg-surface [&>option]:text-ink ${
                selectedZone ? 'border-glow text-ink shadow-[0_0_16px_rgb(56_214_255/0.45)]' : 'border-white/15 text-muted'
              }`}
            >
              <option value="">📍 All of campus</option>
              {campusZones.map((zone) => (
                <option key={zone} value={zone}>{zone}</option>
              ))}
            </select>
          </div>
          <div className="mt-8 flex items-center gap-3">
            <p className="font-display text-sm font-semibold text-muted">
              {selectedZone
                ? `${selectedTag ?? 'Listings'} at ${selectedZone}`
                : selectedTag
                  ? `${selectedTag} near you`
                  : 'Trending near you'}
            </p>
            <span className="rounded border border-white/15 px-1.5 font-display text-[10px] text-muted">◀ ▶</span>
              <p className="font-display text-xs font-semibold text-muted">
                  Showing {sortedListings.length} of {allListings.length} listings
              </p>
          </div>
          <div className="mt-4 flex min-h-40 items-end gap-5 pb-24">
            {visibleListings.length === 0 && <p className="text-muted">Nothing listed here yet.</p>}
            {sortedListings.map((listing, index) => (
              <Tile
                key={listing.id}
                listing={listing}
                focused={index === focusedIndex}
                onFocus={() => setFocusedIndex(index)}
              />
            ))}
          </div>
        </main>
      )}
      {toast && (
        <div className="fixed right-6 bottom-6 z-[60] w-80 animate-[fadeIn_0.4s_ease-out] rounded-2xl border border-lsu-gold/50 bg-surface/95 p-4 shadow-[0_0_30px_rgb(253_208_35/0.35)] backdrop-blur">
          <p className="font-display text-xs font-semibold uppercase tracking-[0.2em] text-lsu-gold">🔔 Wishlist alert</p>
          <p className="mt-2 text-sm">
            New match for <span className="font-semibold">"{toast.keyword}"</span>: {toast.title}
          </p>
          <div className="mt-3 flex gap-2">
            <Button onClick={() => handleViewListing(toast.listingId)}>View</Button>
            <Button variant="ghost" onClick={() => setToast(null)}>
              Dismiss
            </Button>
          </div>
        </div>
      )}
      {messageToast && (
        <div className="fixed top-24 right-6 z-[60] w-80 animate-[fadeIn_0.4s_ease-out] rounded-2xl border border-glow/50 bg-surface/95 p-4 shadow-[0_0_30px_rgb(56_214_255/0.35)] backdrop-blur">
          <p className="font-display text-xs font-semibold uppercase tracking-[0.2em] text-glow">💬 New message</p>
          <p className="mt-2 text-sm">
            <span className="font-semibold">{messageToast.otherName}</span> about {messageToast.listingTitle}:
          </p>
          <p className="mt-1 truncate text-sm text-muted">"{messageToast.body}"</p>
          <div className="mt-3 flex gap-2">
            <Button
              onClick={() => {
                setChat(messageToast)
                setMessageToast(null)
              }}
            >
              Reply
            </Button>
            <Button variant="ghost" onClick={() => setMessageToast(null)}>
              Dismiss
            </Button>
          </div>
        </div>
      )}
      {chat && (
        <ChatPanel
          key={`${chat.listingId}:${chat.otherUserId}`}
          chat={chat}
          myId={session.user.id}
          onClose={() => {
            setChat(null)
            refreshUnread()
          }}
          onRead={refreshUnread}
        />
      )}
    </div>
  )
}
 
export default App

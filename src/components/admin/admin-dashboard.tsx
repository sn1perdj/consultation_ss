'use client';

import Image from 'next/image';
import Link from 'next/link';
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from 'react';
import {
  ArrowLeft,
  Calendar,
  Check,
  CheckCircle2,
  ClipboardList,
  Clock,
  Database,
  Download,
  ExternalLink,
  Laptop,
  Lock,
  LogOut,
  Mail,
  MapPin,
  Menu,
  MessageSquareHeart,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Star,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  ARTWORK_PRESETS,
  CONSULTATION_SLOTS,
  CONSULTATION_TYPES,
  formatEventDates,
  type BookingRecord,
  type BookingStatus,
  type ConsultationRecord,
  type ConsultationStatus,
  type ConsultationType,
  type EnquiryRecord,
  type EnquiryStatus,
  type EventCategory,
  type EventMode,
  type EventRecord,
  type EventStatus,
} from '@/lib/events-types';
import '@/styles/admin.css';

type AdminSection = 'consultations' | 'enquiries' | 'events' | 'bookings';

const ADMIN_SECTION_STORAGE_KEY = 'shiva_admin_section';
const VALID_ADMIN_SECTIONS: AdminSection[] = ['consultations', 'enquiries', 'events', 'bookings'];
const EVENT_BOOKINGS_DISABLED = true;

function readSavedSection(): AdminSection {
  if (typeof window === 'undefined') return 'consultations';
  const hash = window.location.hash.replace(/^#/, '') as AdminSection;
  if (VALID_ADMIN_SECTIONS.includes(hash)) {
    return EVENT_BOOKINGS_DISABLED && hash === 'bookings' ? 'events' : hash;
  }
  try {
    const stored = window.localStorage.getItem(ADMIN_SECTION_STORAGE_KEY) as AdminSection | null;
    if (stored && VALID_ADMIN_SECTIONS.includes(stored)) {
      return EVENT_BOOKINGS_DISABLED && stored === 'bookings' ? 'events' : stored;
    }
  } catch {
    // Ignore storage access errors
  }
  return 'consultations';
}

interface EventFormState {
  id?: string;
  title: string;
  category: EventCategory;
  categoryLabel: string;
  startDate: string;
  endDate: string;
  timeLabel: string;
  description: string;
  image: string;
  modes: EventMode[];
  ctaLayout: 'dual' | 'single';
  capacity: number;
  priceLabel: string;
  externalUrl: string;
  registerUrl: string;
  status: EventStatus;
  featured: boolean;
  highlightsText: string;
  guidanceNote: string;
}

const EMPTY_EVENT_FORM: EventFormState = {
  title: '',
  category: 'healing',
  categoryLabel: 'Healing',
  startDate: '2027-03-28',
  endDate: '2027-03-31',
  timeLabel: '10:00 AM – 3:00 PM',
  description: '',
  image: '/resources/journey-meditation.jpg',
  modes: [{ label: 'Online', icon: 'online' }],
  ctaLayout: 'dual',
  capacity: 50,
  priceLabel: 'On Request',
  externalUrl: '',
  registerUrl: '',
  status: 'published',
  featured: false,
  highlightsText: '',
  guidanceNote: '',
};

const QUICK_MODES: EventMode[] = [
  { label: 'Online', icon: 'online' },
  { label: 'Goa Ashram', icon: 'location' },
  { label: 'Mumbai', icon: 'location' },
];

export default function AdminDashboard() {
  const [authChecked, setAuthChecked] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [adminUsername, setAdminUsername] = useState('');
  const [usingDefaultCredentials, setUsingDefaultCredentials] = useState(false);
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  const [activeSection, setActiveSection] = useState<AdminSection>('consultations');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [storage, setStorage] = useState<'postgres' | 'local'>('local');
  const [consultations, setConsultations] = useState<ConsultationRecord[]>([]);
  const [enquiries, setEnquiries] = useState<EnquiryRecord[]>([]);
  const [events, setEvents] = useState<EventRecord[]>([]);
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [enquirySearch, setEnquirySearch] = useState('');
  const [enquiryStatusFilter, setEnquiryStatusFilter] = useState('all');
  const [loadingData, setLoadingData] = useState(false);

  // Filters
  const [consultSearch, setConsultSearch] = useState('');
  const [consultTypeFilter, setConsultTypeFilter] = useState('all');
  const [consultStatusFilter, setConsultStatusFilter] = useState('all');

  const [eventSearch, setEventSearch] = useState('');
  const [eventCatFilter, setEventCatFilter] = useState('all');
  const [eventStatusFilter, setEventStatusFilter] = useState('published');

  const [bookingSearch, setBookingSearch] = useState('');
  const [bookingEventFilter, setBookingEventFilter] = useState('all');
  const [bookingStatusFilter, setBookingStatusFilter] = useState('all');

  // Consultation modal
  const [consultModalOpen, setConsultModalOpen] = useState(false);
  const [editingConsultId, setEditingConsultId] = useState<string | null>(null);
  const [consultForm, setConsultForm] = useState({
    consultationType: 'Divine Session' as ConsultationType,
    fullName: '',
    phone: '',
    email: '',
    preferredDate: '',
    preferredSlot: 'Flexible',
    mode: 'Online',
    concern: '',
    adminNotes: '',
    status: 'pending' as ConsultationStatus,
  });
  const [consultSaving, setConsultSaving] = useState(false);
  const [consultError, setConsultError] = useState('');

  // Event modal
  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [eventForm, setEventForm] = useState<EventFormState>(EMPTY_EVENT_FORM);
  const [customModeLabel, setCustomModeLabel] = useState('');
  const [eventSaving, setEventSaving] = useState(false);
  const [eventError, setEventError] = useState('');

  // Manual / Edit event booking modal
  const [bookingModalOpen, setBookingModalOpen] = useState(false);
  const [editingBookingId, setEditingBookingId] = useState<string | null>(null);
  const [editingBookingMeta, setEditingBookingMeta] = useState<{
    refCode: string;
    eventTitle: string;
    fullName: string;
    phone: string;
  } | null>(null);
  const [manualBooking, setManualBooking] = useState({
    eventId: '',
    fullName: '',
    phone: '',
    email: '',
    mode: 'Online',
    seats: 1,
    notes: '',
    status: 'confirmed' as BookingStatus,
  });
  const [bookingSaving, setBookingSaving] = useState(false);
  const [bookingError, setBookingError] = useState('');

  // Toast
  const [toast, setToast] = useState<{ message: string; isError?: boolean } | null>(null);

  const showToast = useCallback((message: string, isError = false) => {
    setToast({ message, isError });
    window.setTimeout(() => {
      setToast(prev => (prev?.message === message ? null : prev));
    }, 3200);
  }, []);

  const requestAdminData = useCallback(async () => {
    const [csRes, enqRes, evRes, bkRes] = await Promise.all([
      fetch('/api/consultations', { cache: 'no-store' }),
      fetch('/api/enquiries', { cache: 'no-store' }),
      fetch('/api/events?includeAll=1', { cache: 'no-store' }),
      fetch('/api/bookings', { cache: 'no-store' }),
    ]);
    if (csRes.status === 401 || enqRes.status === 401 || evRes.status === 401 || bkRes.status === 401) {
      return { unauthorized: true as const };
    }
    const [csData, enqData, evData, bkData] = await Promise.all([
      csRes.ok
        ? (csRes.json() as Promise<{ consultations: ConsultationRecord[]; storage: 'postgres' | 'local' }>)
        : Promise.resolve(null),
      enqRes.ok
        ? (enqRes.json() as Promise<{ enquiries: EnquiryRecord[]; storage: 'postgres' | 'local' }>)
        : Promise.resolve(null),
      evRes.ok
        ? (evRes.json() as Promise<{ events: EventRecord[]; storage: 'postgres' | 'local' }>)
        : Promise.resolve(null),
      bkRes.ok
        ? (bkRes.json() as Promise<{ bookings: BookingRecord[]; storage: 'postgres' | 'local' }>)
        : Promise.resolve(null),
    ]);
    return { unauthorized: false as const, csData, enqData, evData, bkData };
  }, []);

  const fetchAll = useCallback(async () => {
    setLoadingData(true);
    try {
      const result = await requestAdminData();
      if (result.unauthorized) {
        setAuthenticated(false);
        return;
      }
      if (result.csData) {
        setConsultations(result.csData.consultations);
        setStorage(result.csData.storage);
      }
      if (result.enqData) {
        setEnquiries(result.enqData.enquiries);
        setStorage(result.enqData.storage);
      }
      if (result.evData) {
        setEvents(result.evData.events);
        setStorage(result.evData.storage);
      }
      if (result.bkData) {
        setBookings(result.bkData.bookings);
        setStorage(result.bkData.storage);
      }
    } catch {
      showToast('Failed to refresh data from server.', true);
    } finally {
      setLoadingData(false);
    }
  }, [requestAdminData, showToast]);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/admin/session', { cache: 'no-store' });
        const data = (await res.json()) as {
          authenticated: boolean;
          username?: string;
          usingDefaultCredentials: boolean;
        };
        const saved = readSavedSection();
        setActiveSection(saved);
        if (data.authenticated && window.location.hash !== `#${saved}`) {
          window.history.replaceState(null, '', `#${saved}`);
        }
        setAuthenticated(data.authenticated);
        setAdminUsername(data.username ?? '');
        setUsingDefaultCredentials(data.usingDefaultCredentials);
      } finally {
        setAuthChecked(true);
      }
    })();
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      const raw = window.location.hash.replace(/^#/, '') as AdminSection;
      if (VALID_ADMIN_SECTIONS.includes(raw)) {
        const next: AdminSection = EVENT_BOOKINGS_DISABLED && raw === 'bookings' ? 'events' : raw;
        setActiveSection(next);
        try {
          window.localStorage.setItem(ADMIN_SECTION_STORAGE_KEY, next);
        } catch {
          // Ignore storage access errors
        }
        if (next !== raw && window.location.hash !== `#${next}`) {
          window.history.replaceState(null, '', `#${next}`);
        }
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    if (!authenticated) return;
    let cancelled = false;
    (async () => {
      try {
        const result = await requestAdminData();
        if (cancelled) return;
        if (result.unauthorized) {
          setAuthenticated(false);
          return;
        }
        if (result.csData) {
          setConsultations(result.csData.consultations);
          setStorage(result.csData.storage);
        }
        if (result.enqData) {
          setEnquiries(result.enqData.enquiries);
          setStorage(result.enqData.storage);
        }
        if (result.evData) {
          setEvents(result.evData.events);
          setStorage(result.evData.storage);
        }
        if (result.bkData) {
          setBookings(result.bkData.bookings);
          setStorage(result.bkData.storage);
        }
      } catch {
        if (!cancelled) {
          showToast('Failed to refresh data from server.', true);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [authenticated, requestAdminData, showToast]);

  useEffect(() => {
    if (!consultModalOpen && !eventModalOpen && !bookingModalOpen && !sidebarOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (consultModalOpen) setConsultModalOpen(false);
      else if (eventModalOpen) setEventModalOpen(false);
      else if (bookingModalOpen) setBookingModalOpen(false);
      else if (sidebarOpen) setSidebarOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [consultModalOpen, eventModalOpen, bookingModalOpen, sidebarOpen]);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setLoginLoading(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: loginUsername, password: loginPassword }),
      });
      const data = (await res.json()) as {
        authenticated?: boolean;
        username?: string;
        usingDefaultCredentials?: boolean;
        error?: string;
      };
      if (!res.ok || !data.authenticated) {
        setLoginError(data.error || 'Invalid username/email or password.');
        return;
      }
      setLoginPassword('');
      setAdminUsername(data.username ?? loginUsername);
      setUsingDefaultCredentials(Boolean(data.usingDefaultCredentials));
      setAuthenticated(true);
    } catch {
      setLoginError('Unable to reach server.');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/admin/logout', { method: 'POST' });
    setAuthenticated(false);
    setSidebarOpen(false);
    setConsultModalOpen(false);
    setEventModalOpen(false);
    setBookingModalOpen(false);
    setConsultSearch('');
    setConsultTypeFilter('all');
    setConsultStatusFilter('all');
    setEventSearch('');
    setEventCatFilter('all');
    setEventStatusFilter('published');
    setBookingSearch('');
    setBookingEventFilter('all');
    setBookingStatusFilter('all');
    setConsultations([]);
    setEvents([]);
    setBookings([]);
  };

  // Metrics
  const consultStats = useMemo(() => ({
    total: consultations.length,
    pending: consultations.filter(c => c.status === 'pending').length,
    scheduled: consultations.filter(c => c.status === 'scheduled').length,
    completed: consultations.filter(c => c.status === 'completed').length,
  }), [consultations]);

  const eventStats = useMemo(() => ({
    publishedCount: events.filter(e => e.status === 'published').length,
    totalBookings: bookings.filter(b => b.status !== 'cancelled').length,
    confirmedSeats: bookings
      .filter(b => b.status === 'confirmed')
      .reduce((sum, b) => sum + b.seats, 0),
    pendingCount: bookings.filter(b => b.status === 'pending').length,
  }), [events, bookings]);

  const bookingStats = useMemo(() => ({
    total: bookings.length,
    pending: bookings.filter(b => b.status === 'pending').length,
    confirmed: bookings.filter(b => b.status === 'confirmed').length,
    cancelled: bookings.filter(b => b.status === 'cancelled').length,
  }), [bookings]);

  const hasConsultFilters =
    Boolean(consultSearch.trim()) || consultTypeFilter !== 'all' || consultStatusFilter !== 'all';
  const hasEventFilters =
    Boolean(eventSearch.trim()) || eventCatFilter !== 'all' || eventStatusFilter !== 'published';
  const hasBookingFilters =
    Boolean(bookingSearch.trim()) || bookingEventFilter !== 'all' || bookingStatusFilter !== 'all';

  const filteredConsultations = useMemo(() => {
    const q = consultSearch.trim().toLowerCase();
    return consultations.filter(c => {
      if (consultTypeFilter !== 'all' && c.consultationType !== consultTypeFilter) return false;
      if (consultStatusFilter !== 'all' && c.status !== consultStatusFilter) return false;
      if (q) {
        const hay = `${c.refCode} ${c.fullName} ${c.phone} ${c.email} ${c.consultationType} ${c.concern}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [consultations, consultSearch, consultTypeFilter, consultStatusFilter]);

  const filteredEvents = useMemo(() => {
    const q = eventSearch.trim().toLowerCase();
    return events.filter(ev => {
      if (eventCatFilter !== 'all' && ev.category !== eventCatFilter) return false;
      if (eventStatusFilter !== 'all' && ev.status !== eventStatusFilter) return false;
      if (q) {
        const hay = `${ev.title} ${ev.categoryLabel} ${ev.modes.map(m => m.label).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [events, eventSearch, eventCatFilter, eventStatusFilter]);

  const filteredBookings = useMemo(() => {
    const q = bookingSearch.trim().toLowerCase();
    return bookings.filter(b => {
      if (bookingEventFilter !== 'all' && b.eventId !== bookingEventFilter) return false;
      if (bookingStatusFilter !== 'all' && b.status !== bookingStatusFilter) return false;
      if (q) {
        const hay = `${b.refCode} ${b.fullName} ${b.phone} ${b.email} ${b.eventTitle}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [bookings, bookingSearch, bookingEventFilter, bookingStatusFilter]);

  // Consultation actions
  const openAddConsultation = () => {
    setEditingConsultId(null);
    setConsultForm({
      consultationType: 'Divine Session',
      fullName: '',
      phone: '',
      email: '',
      preferredDate: '',
      preferredSlot: 'Flexible',
      mode: 'Online',
      concern: '',
      adminNotes: '',
      status: 'pending',
    });
    setConsultError('');
    setConsultModalOpen(true);
  };

  const openEditConsultation = (c: ConsultationRecord) => {
    setEditingConsultId(c.id);
    setConsultForm({
      consultationType: c.consultationType,
      fullName: c.fullName,
      phone: c.phone,
      email: c.email,
      preferredDate: c.preferredDate,
      preferredSlot: c.preferredSlot,
      mode: c.mode,
      concern: c.concern,
      adminNotes: c.adminNotes,
      status: c.status,
    });
    setConsultError('');
    setConsultModalOpen(true);
  };

  const handleSaveConsultation = async (e: FormEvent) => {
    e.preventDefault();
    setConsultError('');
    setConsultSaving(true);
    try {
      const url = editingConsultId
        ? `/api/consultations/${editingConsultId}`
        : '/api/consultations';
      const method = editingConsultId ? 'PATCH' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(consultForm),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setConsultError(data.error || 'Could not save consultation.');
        return;
      }
      setConsultModalOpen(false);
      showToast(editingConsultId ? 'Consultation updated.' : 'Consultation booking saved.');
      await fetchAll();
    } catch {
      setConsultError('Network error saving consultation.');
    } finally {
      setConsultSaving(false);
    }
  };

  const handleConsultStatus = async (id: string, status: ConsultationStatus) => {
    try {
      const res = await fetch(`/api/consultations/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) {
        showToast('Could not update consultation status.', true);
        return;
      }
      showToast(`Consultation marked ${status}.`);
      await fetchAll();
    } catch {
      showToast('Network error updating consultation.', true);
    }
  };

  const handleDeleteConsultation = async (c: ConsultationRecord) => {
    if (!window.confirm(`Delete consultation ${c.refCode} for ${c.fullName}?`)) return;
    try {
      const res = await fetch(`/api/consultations/${c.id}`, { method: 'DELETE' });
      if (!res.ok) {
        showToast('Could not delete consultation.', true);
        return;
      }
      showToast(`Deleted consultation ${c.refCode}.`);
      await fetchAll();
    } catch {
      showToast('Network error deleting consultation.', true);
    }
  };

  const handleExportConsultationsCsv = () => {
    if (filteredConsultations.length === 0) {
      showToast('No consultations to export.', true);
      return;
    }
    const headers = ['Ref', 'Type', 'Name', 'Phone', 'Email', 'Mode', 'Preferred Date', 'Slot', 'Status', 'Concern', 'Admin Notes', 'Created At'];
    const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const rows = filteredConsultations.map(c =>
      [c.refCode, c.consultationType, c.fullName, c.phone, c.email, c.mode, c.preferredDate, c.preferredSlot, c.status, c.concern, c.adminNotes, c.createdAt]
        .map(esc)
        .join(','),
    );
    const blob = new Blob([[headers.join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `shiva-science-consultations-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Exported ${filteredConsultations.length} consultation(s) to CSV.`);
  };

  // Event actions
  const openCreateEvent = () => {
    setEditingEventId(null);
    setEventForm(EMPTY_EVENT_FORM);
    setCustomModeLabel('');
    setEventError('');
    setEventModalOpen(true);
  };

  const openEditEvent = (ev: EventRecord) => {
    setEditingEventId(ev.id);
    setEventForm({
      id: ev.id,
      title: ev.title,
      category: ev.category,
      categoryLabel: ev.categoryLabel,
      startDate: ev.startDate,
      endDate: ev.endDate,
      timeLabel: ev.timeLabel,
      description: ev.description,
      image: ev.image,
      modes: ev.modes,
      ctaLayout: ev.ctaLayout,
      capacity: ev.capacity,
      priceLabel: ev.priceLabel,
      externalUrl: ev.externalUrl ?? '',
      registerUrl: ev.registerUrl ?? '',
      status: ev.status,
      featured: ev.featured,
      highlightsText: ev.highlights.join('\n'),
      guidanceNote: ev.guidanceNote,
    });
    setCustomModeLabel('');
    setEventError('');
    setEventModalOpen(true);
  };

  const toggleQuickMode = (mode: EventMode) => {
    setEventForm(prev => {
      const exists = prev.modes.some(m => m.label.toLowerCase() === mode.label.toLowerCase());
      return {
        ...prev,
        modes: exists
          ? prev.modes.filter(m => m.label.toLowerCase() !== mode.label.toLowerCase())
          : [...prev.modes, mode],
      };
    });
  };

  const addCustomMode = () => {
    const label = customModeLabel.trim();
    if (!label) return;
    setEventForm(prev => {
      if (prev.modes.some(m => m.label.toLowerCase() === label.toLowerCase())) return prev;
      return {
        ...prev,
        modes: [
          ...prev.modes,
          { label, icon: label.toLowerCase() === 'online' ? 'online' : 'location' },
        ],
      };
    });
    setCustomModeLabel('');
  };

  const handleSaveEvent = async (e: FormEvent) => {
    e.preventDefault();
    setEventError('');
    if (eventForm.endDate < eventForm.startDate) {
      setEventError('End date cannot be before start date.');
      return;
    }
    setEventSaving(true);
    try {
      const payload = {
        title: eventForm.title,
        category: eventForm.category,
        categoryLabel: eventForm.categoryLabel,
        startDate: eventForm.startDate,
        endDate: eventForm.endDate,
        timeLabel: eventForm.timeLabel,
        description: eventForm.description,
        image: eventForm.image,
        modes: eventForm.modes,
        ctaLayout: eventForm.ctaLayout,
        capacity: Number(eventForm.capacity) || 0,
        priceLabel: eventForm.priceLabel,
        externalUrl: eventForm.externalUrl,
        registerUrl: eventForm.registerUrl,
        status: eventForm.status,
        featured: eventForm.featured,
        highlights: eventForm.highlightsText
          .split('\n')
          .map(s => s.trim())
          .filter(Boolean),
        guidanceNote: eventForm.guidanceNote,
      };

      const url = editingEventId ? `/api/events/${editingEventId}` : '/api/events';
      const method = editingEventId ? 'PATCH' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setEventError(data.error || 'Could not save event.');
        return;
      }

      setEventModalOpen(false);
      showToast(editingEventId ? 'Event updated successfully.' : 'New event created.');
      await fetchAll();
    } catch {
      setEventError('Network error while saving event.');
    } finally {
      setEventSaving(false);
    }
  };

  const handleQuickEventPatch = async (
    id: string,
    patch: Partial<{ status: EventStatus; featured: boolean }>,
    msg: string,
  ) => {
    try {
      const res = await fetch(`/api/events/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      if (!res.ok) {
        showToast('Failed to update event.', true);
        return;
      }
      showToast(msg);
      await fetchAll();
    } catch {
      showToast('Network error updating event.', true);
    }
  };

  const handleDeleteEvent = async (ev: EventRecord) => {
    const ok = window.confirm(
      `Delete "${ev.title}"? This will also remove any bookings attached to this event.`,
    );
    if (!ok) return;
    try {
      const res = await fetch(`/api/events/${ev.id}`, { method: 'DELETE' });
      if (!res.ok) {
        showToast('Failed to delete event.', true);
        return;
      }
      if (bookingEventFilter === ev.id) {
        setBookingEventFilter('all');
      }
      showToast(`Deleted "${ev.title}".`);
      await fetchAll();
    } catch {
      showToast('Network error deleting event.', true);
    }
  };

  const handleExportEventsCsv = () => {
    if (filteredEvents.length === 0) {
      showToast('No events to export.', true);
      return;
    }
    const headers = ['ID', 'Title', 'Category', 'Start Date', 'End Date', 'Time', 'Modes', 'Capacity', 'Booked Seats', 'Price', 'Status', 'Featured'];
    const esc = (v: string | number | boolean) => `"${String(v).replace(/"/g, '""')}"`;
    const rows = filteredEvents.map(ev =>
      [
        ev.id,
        ev.title,
        ev.categoryLabel,
        ev.startDate,
        ev.endDate,
        ev.timeLabel,
        ev.modes.map(m => m.label).join(' / '),
        ev.capacity,
        ev.bookedSeats ?? 0,
        ev.priceLabel,
        ev.status,
        ev.featured ? 'Yes' : 'No',
      ]
        .map(esc)
        .join(','),
    );
    const blob = new Blob([[headers.join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `shiva-science-events-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Exported ${filteredEvents.length} event(s) to CSV.`);
  };

  // Event Bookings actions
  const openManualBooking = () => {
    if (events.length === 0) {
      showToast('Create an event first before adding a booking.', true);
      return;
    }
    const defaultEvent = events[0];
    setEditingBookingId(null);
    setEditingBookingMeta(null);
    setManualBooking({
      eventId: defaultEvent.id,
      fullName: '',
      phone: '',
      email: '',
      mode: defaultEvent.modes[0]?.label || 'Online',
      seats: 1,
      notes: '',
      status: 'confirmed',
    });
    setBookingError('');
    setBookingModalOpen(true);
  };

  const openEditBooking = (b: BookingRecord) => {
    setEditingBookingId(b.id);
    setEditingBookingMeta({
      refCode: b.refCode,
      eventTitle: b.eventTitle,
      fullName: b.fullName,
      phone: b.phone,
    });
    setManualBooking({
      eventId: b.eventId,
      fullName: b.fullName,
      phone: b.phone,
      email: b.email,
      mode: b.mode,
      seats: b.seats,
      notes: b.notes,
      status: b.status,
    });
    setBookingError('');
    setBookingModalOpen(true);
  };

  const handleSaveManualBooking = async (e: FormEvent) => {
    e.preventDefault();
    setBookingError('');
    setBookingSaving(true);
    try {
      const url = editingBookingId
        ? `/api/bookings/${editingBookingId}`
        : '/api/bookings';
      const method = editingBookingId ? 'PATCH' : 'POST';
      const body = editingBookingId
        ? {
            mode: manualBooking.mode,
            seats: manualBooking.seats,
            notes: manualBooking.notes,
            status: manualBooking.status,
          }
        : manualBooking;
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setBookingError(data.error || 'Could not save booking.');
        return;
      }
      setBookingModalOpen(false);
      showToast(editingBookingId ? 'Booking updated.' : 'Booking recorded.');
      await fetchAll();
    } catch {
      setBookingError('Network error saving booking.');
    } finally {
      setBookingSaving(false);
    }
  };

  const handleBookingStatus = async (id: string, status: BookingStatus) => {
    try {
      const res = await fetch(`/api/bookings/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) {
        showToast('Could not update booking status.', true);
        return;
      }
      showToast(`Booking marked ${status}.`);
      await fetchAll();
    } catch {
      showToast('Network error updating booking.', true);
    }
  };

  const handleDeleteBooking = async (booking: BookingRecord) => {
    if (!window.confirm(`Delete booking ${booking.refCode} for ${booking.fullName}?`)) return;
    try {
      const res = await fetch(`/api/bookings/${booking.id}`, { method: 'DELETE' });
      if (!res.ok) {
        showToast('Could not delete booking.', true);
        return;
      }
      showToast(`Deleted booking ${booking.refCode}.`);
      await fetchAll();
    } catch {
      showToast('Network error deleting booking.', true);
    }
  };

  const handleExportBookingsCsv = () => {
    if (filteredBookings.length === 0) {
      showToast('No bookings to export.', true);
      return;
    }
    const headers = ['Ref', 'Event', 'Name', 'Phone', 'Email', 'Mode', 'Seats', 'Status', 'Notes', 'Created At'];
    const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const rows = filteredBookings.map(b =>
      [b.refCode, b.eventTitle, b.fullName, b.phone, b.email, b.mode, b.seats, b.status, b.notes, b.createdAt]
        .map(esc)
        .join(','),
    );
    const blob = new Blob([[headers.join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `shiva-science-event-bookings-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Exported ${filteredBookings.length} booking(s) to CSV.`);
  };

  const selectSection = (section: AdminSection) => {
    if (EVENT_BOOKINGS_DISABLED && section === 'bookings') return;
    setActiveSection(section);
    setSidebarOpen(false);
    try {
      window.localStorage.setItem(ADMIN_SECTION_STORAGE_KEY, section);
    } catch {
      // Ignore storage access errors
    }
    if (window.location.hash !== `#${section}`) {
      window.history.replaceState(null, '', `#${section}`);
    }
  };

  const sectionMeta: Record<AdminSection, { title: string; subtitle: string }> = {
    consultations: {
      title: 'Consultations',
      subtitle: 'Manage booked consultations, schedules & follow-ups',
    },
    enquiries: {
      title: 'Enquiries',
      subtitle: 'Review website enquiries, messages & follow-up status',
    },
    events: {
      title: 'Events',
      subtitle: 'Create, edit and publish upcoming programs',
    },
    bookings: {
      title: 'Event Bookings',
      subtitle: 'Track and confirm registrations for upcoming events',
    },
  };

  const enquiryStats = useMemo(() => ({
    total: enquiries.length,
    fresh: enquiries.filter(e => e.status === 'new').length,
    contacted: enquiries.filter(e => e.status === 'contacted').length,
    resolved: enquiries.filter(e => e.status === 'resolved').length,
  }), [enquiries]);

  const filteredEnquiries = useMemo(() => {
    const q = enquirySearch.trim().toLowerCase();
    return enquiries.filter(e => {
      if (enquiryStatusFilter !== 'all' && e.status !== enquiryStatusFilter) return false;
      if (!q) return true;
      return (
        e.fullName.toLowerCase().includes(q) ||
        e.email.toLowerCase().includes(q) ||
        e.phone.toLowerCase().includes(q) ||
        e.refCode.toLowerCase().includes(q) ||
        e.topic.toLowerCase().includes(q) ||
        e.message.toLowerCase().includes(q)
      );
    });
  }, [enquiries, enquirySearch, enquiryStatusFilter]);

  const handleEnquiryStatus = async (enquiry: EnquiryRecord, status: EnquiryStatus) => {
    try {
      const res = await fetch(`/api/enquiries/${encodeURIComponent(enquiry.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) {
        showToast('Failed to update enquiry status.', true);
        return;
      }
      setEnquiries(prev => prev.map(item => (item.id === enquiry.id ? { ...item, status } : item)));
      showToast(`Enquiry ${enquiry.refCode} marked ${status}.`);
    } catch {
      showToast('Network error updating enquiry.', true);
    }
  };

  const handleDeleteEnquiry = async (enquiry: EnquiryRecord) => {
    if (!window.confirm(`Delete enquiry ${enquiry.refCode} from ${enquiry.fullName}?`)) return;
    try {
      const res = await fetch(`/api/enquiries/${encodeURIComponent(enquiry.id)}`, {
        method: 'DELETE',
      });
      if (!res.ok) {
        showToast('Failed to delete enquiry.', true);
        return;
      }
      setEnquiries(prev => prev.filter(item => item.id !== enquiry.id));
      showToast(`Enquiry ${enquiry.refCode} deleted.`);
    } catch {
      showToast('Network error deleting enquiry.', true);
    }
  };

  if (!authChecked) {
    return (
      <div className="admin-login-wrap">
        <p style={{ color: '#6b5338', fontSize: 14 }}>Loading admin console...</p>
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="admin-login-wrap">
        <div className="admin-login-card">
          <Image
            src="/resources/logo.png"
            alt="Shiva Science"
            width={68}
            height={68}
            className="admin-login-logo"
          />
          <p className="admin-login-eyebrow">Shiva Science</p>
          <h1 className="admin-login-title">Admin Panel</h1>
          <p className="admin-login-sub">
            Sign in with your username/email and password to manage consultations, events, and bookings.
          </p>

          <form className="admin-login-form" onSubmit={handleLogin}>
            <label className="admin-field">
              <span>Username / Email</span>
              <input
                type="text"
                name="username"
                autoComplete="username"
                required
                autoFocus
                placeholder="admin"
                value={loginUsername}
                onChange={e => setLoginUsername(e.target.value)}
              />
            </label>
            <label className="admin-field">
              <span>Password</span>
              <input
                type="password"
                name="password"
                autoComplete="current-password"
                required
                placeholder="Enter password"
                value={loginPassword}
                onChange={e => setLoginPassword(e.target.value)}
              />
            </label>
            {loginError && <p className="admin-error">{loginError}</p>}
            <button type="submit" className="admin-btn is-primary" disabled={loginLoading}>
              <Lock size={14} aria-hidden="true" />
              <span>{loginLoading ? 'Signing in...' : 'Sign In'}</span>
            </button>
          </form>

          {usingDefaultCredentials && (
            <p className="admin-login-hint">
              Default login: <code>admin</code> / <code>admin</code>. Change{' '}
              <code>ADMIN_USERNAME</code> and <code>ADMIN_PASSWORD</code> in{' '}
              <code>.env.local</code> anytime.
            </p>
          )}

          <Link href="/" className="admin-back-link">
            <ArrowLeft size={14} aria-hidden="true" />
            <span>Back to Website</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-shell">
      {sidebarOpen && (
        <div
          className="admin-sidebar-backdrop"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Left Menu Sidebar */}
      <aside
        className={`admin-sidebar${sidebarOpen ? ' is-open' : ''}`}
        aria-label="Admin menu"
      >
        <div className="admin-sidebar-brand">
          <div className="admin-sidebar-brand-inner">
            <Image
              src="/resources/logo.png"
              alt="Shiva Science"
              width={38}
              height={38}
              className="admin-brand-logo"
            />
            <div>
              <div className="admin-brand-title">Shiva Science</div>
              <div className="admin-brand-sub">Admin Console</div>
            </div>
          </div>
          <button
            type="button"
            className="admin-icon-btn admin-sidebar-close"
            aria-label="Close sidebar"
            onClick={() => setSidebarOpen(false)}
          >
            <X size={16} />
          </button>
        </div>

        <p className="admin-sidebar-section-label">Menu</p>
        <nav className="admin-nav" aria-label="Dashboard sections">
          <button
            type="button"
            className={`admin-nav-item${activeSection === 'consultations' ? ' is-active' : ''}`}
            aria-current={activeSection === 'consultations' ? 'page' : undefined}
            onClick={() => selectSection('consultations')}
          >
            <MessageSquareHeart size={18} aria-hidden="true" />
            <span>Consultations</span>
            <span className="admin-nav-badge">{consultations.length}</span>
          </button>

          <button
            type="button"
            className={`admin-nav-item${activeSection === 'enquiries' ? ' is-active' : ''}`}
            aria-current={activeSection === 'enquiries' ? 'page' : undefined}
            onClick={() => selectSection('enquiries')}
          >
            <Mail size={18} aria-hidden="true" />
            <span>Enquiries</span>
            <span className="admin-nav-badge">{enquiries.length}</span>
          </button>

          <button
            type="button"
            className={`admin-nav-item${activeSection === 'events' ? ' is-active' : ''}`}
            aria-current={activeSection === 'events' ? 'page' : undefined}
            onClick={() => selectSection('events')}
          >
            <Calendar size={18} aria-hidden="true" />
            <span>Events</span>
            <span className="admin-nav-badge">{events.length}</span>
          </button>

          <button
            type="button"
            disabled={EVENT_BOOKINGS_DISABLED}
            aria-disabled={EVENT_BOOKINGS_DISABLED || undefined}
            title={EVENT_BOOKINGS_DISABLED ? 'Event bookings are currently disabled' : undefined}
            className={`admin-nav-item${activeSection === 'bookings' ? ' is-active' : ''}${EVENT_BOOKINGS_DISABLED ? ' is-disabled' : ''}`}
            aria-current={activeSection === 'bookings' ? 'page' : undefined}
            onClick={() => selectSection('bookings')}
          >
            <Users size={18} aria-hidden="true" />
            <span>Event Bookings</span>
            {EVENT_BOOKINGS_DISABLED ? (
              <span className="admin-nav-disabled-tag">Off</span>
            ) : (
              <span className="admin-nav-badge">{bookings.length}</span>
            )}
          </button>
        </nav>

        <div className="admin-sidebar-footer">
          <div className="admin-sidebar-meta">
            <span>{adminUsername ? `User: ${adminUsername}` : 'Admin'}</span>
            <span className={`admin-storage-pill${storage === 'postgres' ? ' is-pg' : ''}`}>
              <Database size={11} aria-hidden="true" />
              {storage === 'postgres' ? 'Postgres' : 'Local'}
            </span>
          </div>
          <Link href={activeSection === 'consultations' ? '/' : '/#events'} className="admin-btn">
            <ExternalLink size={14} aria-hidden="true" />
            <span>View Live Site</span>
          </Link>
          <button type="button" className="admin-btn" onClick={handleLogout}>
            <LogOut size={14} aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="admin-main">
        <header className="admin-topbar">
          <div className="admin-topbar-inner">
            <div className="admin-brand">
              <button
                type="button"
                className="admin-icon-btn admin-menu-btn"
                aria-label="Open menu"
                aria-expanded={sidebarOpen}
                onClick={() => setSidebarOpen(true)}
              >
                <Menu size={17} />
              </button>
              <div className="admin-brand-text">
                <h1 className="admin-brand-title">{sectionMeta[activeSection].title}</h1>
                <div className="admin-brand-sub">{sectionMeta[activeSection].subtitle}</div>
              </div>
            </div>

            <div className="admin-topbar-actions">
              <button
                type="button"
                className="admin-btn admin-refresh-btn"
                aria-label="Refresh data"
                title="Refresh data"
                onClick={() => void fetchAll()}
                disabled={loadingData}
              >
                <RefreshCw size={13} aria-hidden="true" className={loadingData ? 'is-spinning' : undefined} />
                <span className="admin-refresh-label">{loadingData ? 'Refreshing...' : 'Refresh'}</span>
              </button>
              {activeSection === 'consultations' && (
                <button type="button" className="admin-btn is-primary" onClick={openAddConsultation}>
                  <Plus size={14} />
                  <span>Add Consultation</span>
                </button>
              )}
              {activeSection === 'events' && (
                <button type="button" className="admin-btn is-primary" onClick={openCreateEvent}>
                  <Plus size={14} />
                  <span>Create Event</span>
                </button>
              )}
              {activeSection === 'bookings' && (
                <button type="button" className="admin-btn is-primary" onClick={openManualBooking}>
                  <Plus size={14} />
                  <span>Add Booking</span>
                </button>
              )}
            </div>
          </div>
        </header>

        <main className="admin-container">
          {/* ENQUIRIES SECTION */}
          {activeSection === 'enquiries' && (
            <>
              <section className="admin-stats" aria-label="Enquiry summary">
                <div className="admin-stat-card">
                  <div className="admin-stat-icon"><Mail size={20} /></div>
                  <div>
                    <div className="admin-stat-label">Total Enquiries</div>
                    <div className="admin-stat-value">{enquiryStats.total}</div>
                  </div>
                </div>
                <div className="admin-stat-card">
                  <div className="admin-stat-icon"><Clock size={20} /></div>
                  <div>
                    <div className="admin-stat-label">New</div>
                    <div className="admin-stat-value">{enquiryStats.fresh}</div>
                  </div>
                </div>
                <div className="admin-stat-card">
                  <div className="admin-stat-icon"><RefreshCw size={20} /></div>
                  <div>
                    <div className="admin-stat-label">Contacted</div>
                    <div className="admin-stat-value">{enquiryStats.contacted}</div>
                  </div>
                </div>
                <div className="admin-stat-card">
                  <div className="admin-stat-icon"><CheckCircle2 size={20} /></div>
                  <div>
                    <div className="admin-stat-label">Resolved</div>
                    <div className="admin-stat-value">{enquiryStats.resolved}</div>
                  </div>
                </div>
              </section>

              <section className="admin-panel" aria-label="Enquiries list">
                <div className="admin-panel-toolbar">
                  <div className="admin-search-box">
                    <Search size={15} aria-hidden="true" />
                    <input
                      type="search"
                      placeholder="Search by name, phone, email, topic or ref..."
                      value={enquirySearch}
                      onChange={e => setEnquirySearch(e.target.value)}
                    />
                  </div>
                  <div className="admin-filter-group">
                    {(['all', 'new', 'contacted', 'resolved'] as const).map(status => (
                      <button
                        key={status}
                        type="button"
                        className={`admin-pill-btn${enquiryStatusFilter === status ? ' is-active' : ''}`}
                        onClick={() => setEnquiryStatusFilter(status)}
                      >
                        {status === 'all' ? 'All' : status.charAt(0).toUpperCase() + status.slice(1)}
                      </button>
                    ))}
                  </div>
                </div>

                {filteredEnquiries.length === 0 ? (
                  <div className="admin-empty">
                    <Mail size={26} aria-hidden="true" />
                    <p>No enquiries match your current filter.</p>
                  </div>
                ) : (
                  <div className="admin-table-wrap">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Ref</th>
                          <th>Seeker</th>
                          <th>Topic</th>
                          <th>Message</th>
                          <th>Status</th>
                          <th>Date</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredEnquiries.map(enq => (
                          <tr key={enq.id}>
                            <td>
                              <span className="admin-ref">{enq.refCode}</span>
                            </td>
                            <td>
                              <div className="admin-cell-primary">{enq.fullName}</div>
                              <div className="admin-cell-sub">{enq.phone}</div>
                              {enq.email && <div className="admin-cell-sub">{enq.email}</div>}
                            </td>
                            <td>
                              <span className="admin-badge is-neutral">{enq.topic}</span>
                            </td>
                            <td style={{ maxWidth: 320, whiteSpace: 'normal', lineHeight: 1.4 }}>
                              {enq.message}
                            </td>
                            <td>
                              <select
                                className="admin-status-select"
                                value={enq.status}
                                aria-label={`Status for enquiry ${enq.refCode}`}
                                onChange={e =>
                                  void handleEnquiryStatus(enq, e.target.value as EnquiryStatus)
                                }
                              >
                                <option value="new">New</option>
                                <option value="contacted">Contacted</option>
                                <option value="resolved">Resolved</option>
                              </select>
                            </td>
                            <td>
                              <div className="admin-cell-sub">
                                {new Date(enq.createdAt).toLocaleDateString('en-IN', {
                                  day: '2-digit',
                                  month: 'short',
                                  year: 'numeric',
                                })}
                              </div>
                            </td>
                            <td>
                              <div className="admin-row-actions">
                                <button
                                  type="button"
                                  className="admin-icon-btn is-danger"
                                  aria-label={`Delete enquiry ${enq.refCode}`}
                                  onClick={() => void handleDeleteEnquiry(enq)}
                                >
                                  <Trash2 size={13} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </>
          )}

          {/* CONSULTATIONS SECTION */}
          {activeSection === 'consultations' && (
            <>
              <section className="admin-stats" aria-label="Consultation summary">
                <div className="admin-stat-card">
                  <div className="admin-stat-icon"><MessageSquareHeart size={20} /></div>
                  <div>
                    <div className="admin-stat-label">Total Consultations</div>
                    <div className="admin-stat-value">{consultStats.total}</div>
                  </div>
                </div>
                <div className="admin-stat-card">
                  <div className="admin-stat-icon"><Clock size={20} /></div>
                  <div>
                    <div className="admin-stat-label">Pending Review</div>
                    <div className="admin-stat-value">{consultStats.pending}</div>
                  </div>
                </div>
                <div className="admin-stat-card">
                  <div className="admin-stat-icon"><Calendar size={20} /></div>
                  <div>
                    <div className="admin-stat-label">Scheduled</div>
                    <div className="admin-stat-value">{consultStats.scheduled}</div>
                  </div>
                </div>
                <div className="admin-stat-card">
                  <div className="admin-stat-icon"><CheckCircle2 size={20} /></div>
                  <div>
                    <div className="admin-stat-label">Completed</div>
                    <div className="admin-stat-value">{consultStats.completed}</div>
                  </div>
                </div>
              </section>

              <section className="admin-panel" aria-label="Booked consultations">
                <div className="admin-toolbar">
                  <div className="admin-toolbar-filters">
                    <div className="admin-search">
                      <Search size={15} aria-hidden="true" />
                      <input
                        type="search"
                        placeholder="Search name, phone, ref..."
                        value={consultSearch}
                        onChange={e => setConsultSearch(e.target.value)}
                      />
                    </div>
                    <select
                      className="admin-select"
                      value={consultTypeFilter}
                      onChange={e => setConsultTypeFilter(e.target.value)}
                      aria-label="Filter by consultation type"
                    >
                      <option value="all">All Types</option>
                      {CONSULTATION_TYPES.map(t => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                    <select
                      className="admin-select"
                      value={consultStatusFilter}
                      onChange={e => setConsultStatusFilter(e.target.value)}
                      aria-label="Filter by status"
                    >
                      <option value="all">All Statuses</option>
                      <option value="pending">Pending</option>
                      <option value="scheduled">Scheduled</option>
                      <option value="completed">Completed</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </div>
                  <div className="admin-toolbar-actions">
                    {hasConsultFilters && (
                      <button
                        type="button"
                        className="admin-btn admin-clear-btn"
                        onClick={() => {
                          setConsultSearch('');
                          setConsultTypeFilter('all');
                          setConsultStatusFilter('all');
                        }}
                      >
                        <X size={13} />
                        <span>Clear</span>
                      </button>
                    )}
                    <button type="button" className="admin-btn" onClick={handleExportConsultationsCsv}>
                      <Download size={14} />
                      <span>Export CSV</span>
                    </button>
                  </div>
                </div>

                {filteredConsultations.length === 0 ? (
                  <div className="admin-empty">
                    <p>
                      {hasConsultFilters
                        ? 'No consultations match your current filters.'
                        : 'No booked consultations yet. New consultation requests will appear here automatically.'}
                    </p>
                    {hasConsultFilters ? (
                      <button
                        type="button"
                        className="admin-btn"
                        onClick={() => {
                          setConsultSearch('');
                          setConsultTypeFilter('all');
                          setConsultStatusFilter('all');
                        }}
                      >
                        Clear Filters
                      </button>
                    ) : (
                      <button type="button" className="admin-btn is-primary" onClick={openAddConsultation}>
                        <Plus size={14} /> Add Consultation
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="admin-table-wrap">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Ref</th>
                          <th>Client</th>
                          <th>Type &amp; Mode</th>
                          <th>Preferred Slot</th>
                          <th>Concern</th>
                          <th>Status</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredConsultations.map(c => (
                          <tr key={c.id}>
                            <td data-label="Ref" className="is-nowrap">
                              <span className="admin-ref">{c.refCode}</span>
                            </td>
                            <td data-label="Client" className="is-card-head">
                              <div className="admin-cell-stack">
                                <div className="admin-event-name">{c.fullName}</div>
                                <div className="admin-event-meta">
                                  {c.phone}
                                  {c.email ? ` · ${c.email}` : ''}
                                </div>
                              </div>
                            </td>
                            <td data-label="Type & Mode">
                              <div className="admin-cell-stack">
                                <span className="admin-chip">{c.consultationType}</span>
                                <div className="admin-event-meta">{c.mode}</div>
                              </div>
                            </td>
                            <td data-label="Slot">
                              <div className="admin-cell-stack">
                                <div className="admin-cell-strong">{c.preferredDate || 'Flexible'}</div>
                                <div className="admin-event-meta">{c.preferredSlot}</div>
                              </div>
                            </td>
                            <td data-label="Concern">
                              <div className="admin-cell-stack">
                                <div className="admin-cell-note">
                                  {c.concern || <span className="admin-event-meta">—</span>}
                                </div>
                                {c.adminNotes && (
                                  <div className="admin-event-meta is-italic">
                                    Note: {c.adminNotes}
                                  </div>
                                )}
                              </div>
                            </td>
                            <td data-label="Status" className="is-nowrap">
                              <select
                                className={`admin-status-select is-${c.status}`}
                                value={c.status}
                                aria-label={`Status for ${c.refCode}`}
                                onChange={e =>
                                  void handleConsultStatus(c.id, e.target.value as ConsultationStatus)
                                }
                              >
                                <option value="pending">Pending</option>
                                <option value="scheduled">Scheduled</option>
                                <option value="completed">Completed</option>
                                <option value="cancelled">Cancelled</option>
                              </select>
                            </td>
                            <td data-label="Actions" className="is-actions is-nowrap">
                              <div className="admin-row-actions">
                                <button
                                  type="button"
                                  className="admin-icon-btn"
                                  title="Edit consultation"
                                  aria-label={`Edit consultation ${c.refCode}`}
                                  onClick={() => openEditConsultation(c)}
                                >
                                  <Pencil size={13} />
                                </button>
                                <button
                                  type="button"
                                  className="admin-icon-btn is-danger"
                                  title="Delete consultation"
                                  aria-label={`Delete consultation ${c.refCode}`}
                                  onClick={() => void handleDeleteConsultation(c)}
                                >
                                  <Trash2 size={13} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </>
          )}

          {/* EVENTS SECTION */}
          {activeSection === 'events' && (
            <>
              <section className="admin-stats" aria-label="Events summary">
                <div className="admin-stat-card">
                  <div className="admin-stat-icon"><Calendar size={20} /></div>
                  <div>
                    <div className="admin-stat-label">Published Events</div>
                    <div className="admin-stat-value">{eventStats.publishedCount}</div>
                  </div>
                </div>
                <div className="admin-stat-card">
                  <div className="admin-stat-icon"><ClipboardList size={20} /></div>
                  <div>
                    <div className="admin-stat-label">Active Bookings</div>
                    <div className="admin-stat-value">{eventStats.totalBookings}</div>
                  </div>
                </div>
                <div className="admin-stat-card">
                  <div className="admin-stat-icon"><CheckCircle2 size={20} /></div>
                  <div>
                    <div className="admin-stat-label">Confirmed Seats</div>
                    <div className="admin-stat-value">{eventStats.confirmedSeats}</div>
                  </div>
                </div>
                <div className="admin-stat-card">
                  <div className="admin-stat-icon"><Clock size={20} /></div>
                  <div>
                    <div className="admin-stat-label">Pending Requests</div>
                    <div className="admin-stat-value">{eventStats.pendingCount}</div>
                  </div>
                </div>
              </section>

              <section className="admin-panel" aria-label="Manage events">
                <div className="admin-toolbar">
                  <div className="admin-toolbar-filters">
                    <div className="admin-search">
                      <Search size={15} aria-hidden="true" />
                      <input
                        type="search"
                        placeholder="Search events or venues..."
                        value={eventSearch}
                        onChange={e => setEventSearch(e.target.value)}
                      />
                    </div>
                    <select
                      className="admin-select"
                      value={eventCatFilter}
                      onChange={e => setEventCatFilter(e.target.value)}
                      aria-label="Filter by category"
                    >
                      <option value="all">All Categories</option>
                      <option value="meditation">Chakra Meditation</option>
                      <option value="healing">Healing</option>
                      <option value="divine">Divine Sessions</option>
                    </select>
                    <select
                      className="admin-select"
                      value={eventStatusFilter}
                      onChange={e => setEventStatusFilter(e.target.value)}
                      aria-label="Filter by status"
                    >
                      <option value="all">All Statuses</option>
                      <option value="published">Published</option>
                      <option value="draft">Draft</option>
                      <option value="archived">Archived</option>
                    </select>
                  </div>
                  <div className="admin-toolbar-actions">
                    <span className="admin-count-note">
                      {filteredEvents.length} of {events.length} events
                    </span>
                    {hasEventFilters && (
                      <button
                        type="button"
                        className="admin-btn admin-clear-btn"
                        onClick={() => {
                          setEventSearch('');
                          setEventCatFilter('all');
                          setEventStatusFilter('published');
                        }}
                      >
                        <X size={13} />
                        <span>Clear</span>
                      </button>
                    )}
                    <button type="button" className="admin-btn" onClick={handleExportEventsCsv}>
                      <Download size={14} />
                      <span>Export CSV</span>
                    </button>
                  </div>
                </div>

                {filteredEvents.length === 0 ? (
                  <div className="admin-empty">
                    <p>
                      {hasEventFilters
                        ? 'No events match your current filters.'
                        : 'No events created yet. Click Create Event to publish your first program.'}
                    </p>
                    {hasEventFilters ? (
                      <button
                        type="button"
                        className="admin-btn"
                        onClick={() => {
                          setEventSearch('');
                          setEventCatFilter('all');
                          setEventStatusFilter('published');
                        }}
                      >
                        Clear Filters
                      </button>
                    ) : (
                      <button type="button" className="admin-btn is-primary" onClick={openCreateEvent}>
                        <Plus size={14} /> Create Event
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="admin-events-list-wrap">
                    <div className="admin-events-list" role="table" aria-label="Events listing">
                      <div className="admin-events-list-head" role="row">
                        <span role="columnheader">Event</span>
                        <span role="columnheader">Dates</span>
                        <span role="columnheader">Category</span>
                        <span role="columnheader">Seats</span>
                        <span role="columnheader">Status</span>
                        <span role="columnheader" className="is-right">Actions</span>
                      </div>

                      <div className="admin-events-list-body" role="rowgroup">
                        {filteredEvents.map(ev => {
                          const dates = formatEventDates(ev.startDate, ev.endDate);
                          const booked = ev.bookedSeats ?? 0;
                          const bookingCount = ev.bookingCount ?? 0;
                          const pct = ev.capacity > 0 ? Math.min(100, (booked / ev.capacity) * 100) : 0;
                          const isFull = ev.capacity > 0 && booked >= ev.capacity;

                          return (
                            <article key={ev.id} className="admin-event-row" role="row">
                              <div className="admin-ev-col is-event" role="cell">
                                <div className="admin-ev-thumb">
                                  <Image src={ev.image} alt="" fill sizes="64px" />
                                </div>
                                <div className="admin-ev-info">
                                  <div className="admin-ev-title-line">
                                    <h3 className="admin-ev-title">{ev.title}</h3>
                                    {ev.featured && (
                                      <span className="admin-ev-featured" title="Pinned to front of carousel">
                                        <Star size={10} fill="currentColor" aria-hidden="true" />
                                        Featured
                                      </span>
                                    )}
                                  </div>
                                  <div className="admin-ev-meta-line">
                                    {ev.modes.length > 0 ? (
                                      ev.modes.map((m, idx) => (
                                        <span key={`${m.label}-${idx}`} className="admin-ev-meta-item">
                                          {m.icon === 'online' ? (
                                            <Laptop size={11} aria-hidden="true" />
                                          ) : (
                                            <MapPin size={11} aria-hidden="true" />
                                          )}
                                          {m.label}
                                        </span>
                                      ))
                                    ) : (
                                      <span className="admin-ev-meta-item">No format set</span>
                                    )}
                                    {ev.timeLabel && (
                                      <span className="admin-ev-meta-item">
                                        <Clock size={11} aria-hidden="true" />
                                        {ev.timeLabel}
                                      </span>
                                    )}
                                    {ev.registerUrl?.trim() && (
                                      <span className="admin-ev-meta-item is-redirect" title={ev.registerUrl}>
                                        <ExternalLink size={10} aria-hidden="true" />
                                        External Link
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>

                              <div className="admin-ev-meta-grid">
                                <div className="admin-ev-col is-dates" role="cell">
                                  <span className="admin-ev-col-label">Dates</span>
                                  <div className="admin-ev-date-range">{dates.dateRange}</div>
                                  {dates.monthYear && (
                                    <div className="admin-ev-date-sub">{dates.monthYear}</div>
                                  )}
                                </div>

                                <div className="admin-ev-col is-category" role="cell">
                                  <span className="admin-ev-col-label">Category</span>
                                  <span className="admin-chip admin-ev-cat-chip">{ev.categoryLabel}</span>
                                </div>

                                <div className="admin-ev-col is-seats" role="cell">
                                  <span className="admin-ev-col-label">Seats</span>
                                  <div className="admin-ev-seats-wrap">
                                    <div className="admin-ev-seats-text">
                                      <span>{ev.capacity > 0 ? `${booked} / ${ev.capacity}` : `${booked} booked`}</span>
                                      {isFull && <span className="admin-ev-full-pill">Full</span>}
                                    </div>
                                    {ev.capacity > 0 ? (
                                      <div className="admin-capacity-bar">
                                        <span className={isFull ? 'is-full' : ''} style={{ width: `${pct}%` }} />
                                      </div>
                                    ) : (
                                      <span className="admin-ev-date-sub">Unlimited</span>
                                    )}
                                  </div>
                                </div>
                              </div>

                              <div className="admin-ev-footer">
                                <div className="admin-ev-col is-status" role="cell">
                                  <select
                                    className={`admin-status-select is-${ev.status} admin-ev-status`}
                                    value={ev.status}
                                    aria-label={`Status for ${ev.title}`}
                                    onChange={e =>
                                      void handleQuickEventPatch(
                                        ev.id,
                                        { status: e.target.value as EventStatus },
                                        `Marked "${ev.title}" as ${e.target.value}.`,
                                      )
                                    }
                                  >
                                    <option value="published">Published</option>
                                    <option value="draft">Draft</option>
                                    <option value="archived">Archived</option>
                                  </select>
                                </div>

                                <div className="admin-ev-col is-actions" role="cell">
                                  <div className="admin-row-actions">
                                    <button
                                      type="button"
                                      className={`admin-icon-btn${ev.featured ? ' is-active' : ''}`}
                                      title={ev.featured ? 'Featured on homepage (click to unpin)' : 'Pin to top of carousel'}
                                      aria-label={`Toggle featured for ${ev.title}`}
                                      onClick={() =>
                                        void handleQuickEventPatch(
                                          ev.id,
                                          { featured: !ev.featured },
                                          ev.featured ? 'Removed from featured.' : 'Pinned to featured.',
                                        )
                                      }
                                    >
                                      <Star size={13} fill={ev.featured ? 'currentColor' : 'none'} />
                                    </button>
                                    <button
                                      type="button"
                                      className="admin-icon-btn"
                                      title="Edit event"
                                      aria-label={`Edit ${ev.title}`}
                                      onClick={() => openEditEvent(ev)}
                                    >
                                      <Pencil size={13} />
                                    </button>
                                    <button
                                      type="button"
                                      disabled={EVENT_BOOKINGS_DISABLED}
                                      className="admin-icon-btn admin-ev-bookings-btn"
                                      title={EVENT_BOOKINGS_DISABLED ? 'Event bookings disabled' : `View bookings (${bookingCount})`}
                                      aria-label={`View bookings for ${ev.title}`}
                                      onClick={() => {
                                        if (EVENT_BOOKINGS_DISABLED) return;
                                        setBookingSearch('');
                                        setBookingStatusFilter('all');
                                        setBookingEventFilter(ev.id);
                                        selectSection('bookings');
                                      }}
                                    >
                                      <Users size={13} />
                                      {!EVENT_BOOKINGS_DISABLED && bookingCount > 0 && (
                                        <span className="admin-ev-btn-count">{bookingCount}</span>
                                      )}
                                    </button>
                                    <button
                                      type="button"
                                      className="admin-icon-btn is-danger"
                                      title="Delete event"
                                      aria-label={`Delete ${ev.title}`}
                                      onClick={() => void handleDeleteEvent(ev)}
                                    >
                                      <Trash2 size={13} />
                                    </button>
                                  </div>
                                </div>
                              </div>
                            </article>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </section>
            </>
          )}

          {/* EVENT BOOKINGS SECTION */}
          {activeSection === 'bookings' && (
            <>
              <section className="admin-stats" aria-label="Event bookings summary">
                <div className="admin-stat-card">
                  <div className="admin-stat-icon"><Users size={20} /></div>
                  <div>
                    <div className="admin-stat-label">Total Bookings</div>
                    <div className="admin-stat-value">{bookingStats.total}</div>
                  </div>
                </div>
                <div className="admin-stat-card">
                  <div className="admin-stat-icon"><Clock size={20} /></div>
                  <div>
                    <div className="admin-stat-label">Pending</div>
                    <div className="admin-stat-value">{bookingStats.pending}</div>
                  </div>
                </div>
                <div className="admin-stat-card">
                  <div className="admin-stat-icon"><CheckCircle2 size={20} /></div>
                  <div>
                    <div className="admin-stat-label">Confirmed</div>
                    <div className="admin-stat-value">{bookingStats.confirmed}</div>
                  </div>
                </div>
                <div className="admin-stat-card">
                  <div className="admin-stat-icon"><X size={20} /></div>
                  <div>
                    <div className="admin-stat-label">Cancelled</div>
                    <div className="admin-stat-value">{bookingStats.cancelled}</div>
                  </div>
                </div>
              </section>

              <section className="admin-panel" aria-label="Manage event bookings">
                <div className="admin-toolbar">
                  <div className="admin-toolbar-filters">
                    <div className="admin-search">
                      <Search size={15} aria-hidden="true" />
                      <input
                        type="search"
                        placeholder="Search name, phone, ref..."
                        value={bookingSearch}
                        onChange={e => setBookingSearch(e.target.value)}
                      />
                    </div>
                    <select
                      className="admin-select"
                      value={bookingEventFilter}
                      onChange={e => setBookingEventFilter(e.target.value)}
                      aria-label="Filter bookings by event"
                    >
                      <option value="all">All Events</option>
                      {events.map(ev => (
                        <option key={ev.id} value={ev.id}>{ev.title}</option>
                      ))}
                    </select>
                    <select
                      className="admin-select"
                      value={bookingStatusFilter}
                      onChange={e => setBookingStatusFilter(e.target.value)}
                      aria-label="Filter bookings by status"
                    >
                      <option value="all">All Statuses</option>
                      <option value="pending">Pending</option>
                      <option value="confirmed">Confirmed</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </div>
                  <div className="admin-toolbar-actions">
                    {hasBookingFilters && (
                      <button
                        type="button"
                        className="admin-btn admin-clear-btn"
                        onClick={() => {
                          setBookingSearch('');
                          setBookingEventFilter('all');
                          setBookingStatusFilter('all');
                        }}
                      >
                        <X size={13} />
                        <span>Clear</span>
                      </button>
                    )}
                    <button type="button" className="admin-btn" onClick={handleExportBookingsCsv}>
                      <Download size={14} />
                      <span>Export CSV</span>
                    </button>
                  </div>
                </div>

                {filteredBookings.length === 0 ? (
                  <div className="admin-empty">
                    <p>
                      {hasBookingFilters
                        ? 'No bookings match your current filters.'
                        : 'No event bookings found yet. Registrations submitted on the website appear here automatically.'}
                    </p>
                    {hasBookingFilters ? (
                      <button
                        type="button"
                        className="admin-btn"
                        onClick={() => {
                          setBookingSearch('');
                          setBookingEventFilter('all');
                          setBookingStatusFilter('all');
                        }}
                      >
                        Clear Filters
                      </button>
                    ) : (
                      <button type="button" className="admin-btn is-primary" onClick={openManualBooking}>
                        <Plus size={14} /> Add Manual Booking
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="admin-table-wrap">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Ref</th>
                          <th>Attendee</th>
                          <th>Event</th>
                          <th>Mode &amp; Seats</th>
                          <th>Status</th>
                          <th>Submitted</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredBookings.map(b => (
                          <tr key={b.id}>
                            <td data-label="Ref" className="is-nowrap">
                              <span className="admin-ref">{b.refCode}</span>
                            </td>
                            <td data-label="Attendee" className="is-card-head">
                              <div className="admin-cell-stack">
                                <div className="admin-event-name">{b.fullName}</div>
                                <div className="admin-event-meta">
                                  {b.phone}
                                  {b.email ? ` · ${b.email}` : ''}
                                </div>
                                {b.notes && (
                                  <div className="admin-event-meta is-italic">
                                    &ldquo;{b.notes}&rdquo;
                                  </div>
                                )}
                              </div>
                            </td>
                            <td data-label="Event">
                              <div className="admin-cell-note">{b.eventTitle}</div>
                            </td>
                            <td data-label="Mode & Seats">
                              <div className="admin-cell-stack">
                                <span className="admin-chip">{b.mode}</span>
                                <div className="admin-event-meta">
                                  {b.seats} seat{b.seats === 1 ? '' : 's'}
                                </div>
                              </div>
                            </td>
                            <td data-label="Status" className="is-nowrap">
                              <select
                                className={`admin-status-select is-${b.status}`}
                                value={b.status}
                                aria-label={`Status for ${b.refCode}`}
                                onChange={e =>
                                  void handleBookingStatus(b.id, e.target.value as BookingStatus)
                                }
                              >
                                <option value="pending">Pending</option>
                                <option value="confirmed">Confirmed</option>
                                <option value="cancelled">Cancelled</option>
                              </select>
                            </td>
                            <td data-label="Submitted" className="is-nowrap">
                              <div className="admin-event-meta">
                                {new Date(b.createdAt).toLocaleDateString('en-IN', {
                                  day: '2-digit',
                                  month: 'short',
                                  year: 'numeric',
                                })}
                              </div>
                            </td>
                            <td data-label="Actions" className="is-actions is-nowrap">
                              <div className="admin-row-actions">
                                <button
                                  type="button"
                                  className="admin-icon-btn"
                                  title="Edit booking"
                                  aria-label={`Edit booking ${b.refCode}`}
                                  onClick={() => openEditBooking(b)}
                                >
                                  <Pencil size={13} />
                                </button>
                                <button
                                  type="button"
                                  className="admin-icon-btn is-danger"
                                  title="Delete booking"
                                  aria-label={`Delete booking ${b.refCode}`}
                                  onClick={() => void handleDeleteBooking(b)}
                                >
                                  <Trash2 size={13} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </>
          )}
        </main>
      </div>

      {/* ADD / EDIT CONSULTATION MODAL */}
      {consultModalOpen && (
        <div
          className="admin-modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => setConsultModalOpen(false)}
        >
          <div className="admin-modal is-sm" onClick={e => e.stopPropagation()}>
            <div className="admin-modal-header">
              <h2>{editingConsultId ? 'Edit Consultation' : 'Add Consultation Booking'}</h2>
              <button
                type="button"
                className="admin-icon-btn"
                aria-label="Close modal"
                onClick={() => setConsultModalOpen(false)}
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveConsultation} className="admin-modal-form">
              <div className="admin-modal-body">
                <label className="admin-field">
                  <span>Consultation Type</span>
                  <select
                    value={consultForm.consultationType}
                    onChange={e =>
                      setConsultForm(f => ({
                        ...f,
                        consultationType: e.target.value as ConsultationType,
                      }))
                    }
                  >
                    {CONSULTATION_TYPES.map(t => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </label>

                <label className="admin-field">
                  <span>Client Full Name *</span>
                  <input
                    type="text"
                    required
                    value={consultForm.fullName}
                    onChange={e => setConsultForm(f => ({ ...f, fullName: e.target.value }))}
                  />
                </label>

                <div className="admin-form-grid">
                  <label className="admin-field">
                    <span>Phone / WhatsApp *</span>
                    <input
                      type="tel"
                      required
                      value={consultForm.phone}
                      onChange={e => setConsultForm(f => ({ ...f, phone: e.target.value }))}
                    />
                  </label>
                  <label className="admin-field">
                    <span>Email</span>
                    <input
                      type="email"
                      value={consultForm.email}
                      onChange={e => setConsultForm(f => ({ ...f, email: e.target.value }))}
                    />
                  </label>
                </div>

                <div className="admin-form-grid is-3">
                  <label className="admin-field">
                    <span>Preferred Date</span>
                    <input
                      type="date"
                      value={consultForm.preferredDate}
                      onChange={e => setConsultForm(f => ({ ...f, preferredDate: e.target.value }))}
                    />
                  </label>
                  <label className="admin-field">
                    <span>Time Slot</span>
                    <select
                      value={consultForm.preferredSlot}
                      onChange={e => setConsultForm(f => ({ ...f, preferredSlot: e.target.value }))}
                    >
                      {CONSULTATION_SLOTS.map(s => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </label>
                  <label className="admin-field">
                    <span>Mode</span>
                    <select
                      value={consultForm.mode}
                      onChange={e => setConsultForm(f => ({ ...f, mode: e.target.value }))}
                    >
                      <option value="Online">Online</option>
                      <option value="Goa Ashram">Goa Ashram</option>
                      <option value="Phone">Phone</option>
                    </select>
                  </label>
                </div>

                <label className="admin-field">
                  <span>Status</span>
                  <select
                    value={consultForm.status}
                    onChange={e =>
                      setConsultForm(f => ({ ...f, status: e.target.value as ConsultationStatus }))
                    }
                  >
                    <option value="pending">Pending</option>
                    <option value="scheduled">Scheduled</option>
                    <option value="completed">Completed</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </label>

                <label className="admin-field">
                  <span>Concern / Topic</span>
                  <textarea
                    rows={2}
                    placeholder="Reason for consultation..."
                    value={consultForm.concern}
                    onChange={e => setConsultForm(f => ({ ...f, concern: e.target.value }))}
                  />
                </label>

                <label className="admin-field">
                  <span>Admin Notes</span>
                  <input
                    type="text"
                    placeholder="Internal coordinator note..."
                    value={consultForm.adminNotes}
                    onChange={e => setConsultForm(f => ({ ...f, adminNotes: e.target.value }))}
                  />
                </label>

                {consultError && <p className="admin-error">{consultError}</p>}
              </div>

              <div className="admin-modal-footer">
                <button
                  type="button"
                  className="admin-btn"
                  onClick={() => setConsultModalOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="admin-btn is-primary" disabled={consultSaving}>
                  <Check size={15} />
                  <span>
                    {consultSaving
                      ? 'Saving...'
                      : editingConsultId
                        ? 'Save Changes'
                        : 'Save Consultation'}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CREATE / EDIT EVENT MODAL */}
      {eventModalOpen && (() => {
        const previewDates = formatEventDates(eventForm.startDate, eventForm.endDate);
        return (
          <div
            className="admin-modal-backdrop"
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-event-modal-title"
            onClick={() => setEventModalOpen(false)}
          >
            <div className="admin-modal is-event-editor" onClick={e => e.stopPropagation()}>
              <div className="admin-modal-header is-editor-head">
                <div className="admin-modal-head-copy">
                  <div className="admin-modal-head-title-row">
                    <h2 id="admin-event-modal-title">
                      {editingEventId ? 'Edit Event' : 'Create New Event'}
                    </h2>
                    <span className={`admin-status-pill is-${eventForm.status}`}>
                      {eventForm.status}
                    </span>
                  </div>
                  <p className="admin-modal-head-sub">
                    Update event details, schedule, artwork, and publishing options.
                  </p>
                </div>
                <button
                  type="button"
                  className="admin-icon-btn"
                  aria-label="Close modal"
                  onClick={() => setEventModalOpen(false)}
                >
                  <X size={16} />
                </button>
              </div>

              <form onSubmit={handleSaveEvent} className="admin-modal-form">
                <div className="admin-modal-body is-editor-body">
                  <div className="admin-editor-layout">
                    {/* Left Column: Structured Form Sections */}
                    <div className="admin-editor-main">
                      <section className="admin-editor-card">
                        <h3 className="admin-editor-card-title">Basic Details</h3>

                        <label className="admin-field">
                          <span>Event Title *</span>
                          <input
                            type="text"
                            required
                            placeholder="Event title"
                            value={eventForm.title}
                            onChange={e => setEventForm(f => ({ ...f, title: e.target.value }))}
                          />
                        </label>

                        <div className="admin-form-grid">
                          <label className="admin-field">
                            <span>Category</span>
                            <select
                              value={eventForm.category}
                              onChange={e => {
                                const cat = e.target.value as EventCategory;
                                const labelMap: Record<EventCategory, string> = {
                                  meditation: 'Chakra Meditation',
                                  healing: 'Healing',
                                  divine: 'Divine Session',
                                };
                                setEventForm(f => ({ ...f, category: cat, categoryLabel: labelMap[cat] }));
                              }}
                            >
                              <option value="meditation">Chakra Meditation</option>
                              <option value="healing">Healing</option>
                              <option value="divine">Divine Sessions</option>
                            </select>
                          </label>
                          <label className="admin-field">
                            <span>Badge Label</span>
                            <input
                              type="text"
                              placeholder="e.g. Healing"
                              value={eventForm.categoryLabel}
                              onChange={e => setEventForm(f => ({ ...f, categoryLabel: e.target.value }))}
                            />
                          </label>
                        </div>

                        <label className="admin-field">
                          <span>Short Description</span>
                          <textarea
                            rows={2}
                            placeholder="Short summary for the event card"
                            value={eventForm.description}
                            onChange={e => setEventForm(f => ({ ...f, description: e.target.value }))}
                          />
                        </label>
                      </section>

                      <section className="admin-editor-card">
                        <h3 className="admin-editor-card-title">Schedule &amp; Location</h3>

                        <div className="admin-form-grid is-3">
                          <label className="admin-field">
                            <span>Start Date *</span>
                            <input
                              type="date"
                              required
                              value={eventForm.startDate}
                              onChange={e => {
                                const nextStart = e.target.value;
                                setEventForm(f => ({
                                  ...f,
                                  startDate: nextStart,
                                  endDate: f.endDate < nextStart ? nextStart : f.endDate,
                                }));
                              }}
                            />
                          </label>
                          <label className="admin-field">
                            <span>End Date *</span>
                            <input
                              type="date"
                              required
                              value={eventForm.endDate}
                              onChange={e => setEventForm(f => ({ ...f, endDate: e.target.value }))}
                            />
                          </label>
                          <label className="admin-field">
                            <span>Time</span>
                            <input
                              type="text"
                              placeholder="10:00 AM – 3:00 PM"
                              value={eventForm.timeLabel}
                              onChange={e => setEventForm(f => ({ ...f, timeLabel: e.target.value }))}
                            />
                          </label>
                        </div>

                        <div className="admin-field">
                          <span>Modes / Venues</span>
                          <div className="admin-mode-chips">
                            {QUICK_MODES.map(mode => {
                              const active = eventForm.modes.some(
                                m => m.label.toLowerCase() === mode.label.toLowerCase(),
                              );
                              return (
                                <button
                                  key={mode.label}
                                  type="button"
                                  className={`admin-mode-chip${active ? ' is-active' : ''}`}
                                  onClick={() => toggleQuickMode(mode)}
                                >
                                  {mode.icon === 'online' ? <Laptop size={12} /> : <MapPin size={12} />}
                                  <span>{mode.label}</span>
                                </button>
                              );
                            })}
                            {eventForm.modes
                              .filter(m => !QUICK_MODES.some(q => q.label.toLowerCase() === m.label.toLowerCase()))
                              .map(m => (
                                <button
                                  key={m.label}
                                  type="button"
                                  className="admin-mode-chip is-active"
                                  onClick={() => toggleQuickMode(m)}
                                >
                                  <MapPin size={12} />
                                  <span>{m.label}</span>
                                  <X size={11} />
                                </button>
                              ))}
                          </div>
                          <div className="admin-custom-mode">
                            <input
                              type="text"
                              placeholder="City or venue (e.g. Pune)"
                              value={customModeLabel}
                              onChange={e => setCustomModeLabel(e.target.value)}
                              onKeyDown={e => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  addCustomMode();
                                }
                              }}
                            />
                            <button type="button" className="admin-btn" onClick={addCustomMode}>
                              <Plus size={13} />
                              <span>Add</span>
                            </button>
                          </div>
                        </div>
                      </section>

                      <section className="admin-editor-card">
                        <h3 className="admin-editor-card-title">Registration &amp; Publishing</h3>

                        <div className="admin-form-grid is-3">
                          <label className="admin-field">
                            <span>Seat Capacity</span>
                            <input
                              type="number"
                              min={0}
                              value={eventForm.capacity}
                              onChange={e =>
                                setEventForm(f => ({ ...f, capacity: Math.max(0, Number(e.target.value) || 0) }))
                              }
                            />
                            <small className="admin-field-hint">0 = unlimited</small>
                          </label>
                          <label className="admin-field">
                            <span>Fee Label</span>
                            <input
                              type="text"
                              placeholder="e.g. On Request"
                              value={eventForm.priceLabel}
                              onChange={e => setEventForm(f => ({ ...f, priceLabel: e.target.value }))}
                            />
                          </label>
                          <label className="admin-field">
                            <span>Status</span>
                            <select
                              value={eventForm.status}
                              onChange={e => setEventForm(f => ({ ...f, status: e.target.value as EventStatus }))}
                            >
                              <option value="published">Published</option>
                              <option value="draft">Draft</option>
                              <option value="archived">Archived</option>
                            </select>
                          </label>
                        </div>

                        <div className="admin-redirect-box">
                          <div className="admin-redirect-head">
                            <span className="admin-redirect-label">
                              <ExternalLink size={12} aria-hidden="true" />
                              Booking Redirect Link
                            </span>
                            <span className="admin-redirect-pill">External website</span>
                          </div>
                          <div className="admin-custom-mode">
                            <input
                              type="url"
                              placeholder="https://example.com/book-event"
                              value={eventForm.registerUrl}
                              onChange={e => setEventForm(f => ({ ...f, registerUrl: e.target.value }))}
                            />
                            <button
                              type="button"
                              className="admin-btn"
                              disabled={!eventForm.registerUrl.trim()}
                              title="Open redirect link in new tab"
                              onClick={() => {
                                const raw = eventForm.registerUrl.trim();
                                if (!raw) return;
                                const href = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
                                window.open(href, '_blank', 'noopener,noreferrer');
                              }}
                            >
                              <ExternalLink size={12} />
                              <span>Test</span>
                            </button>
                          </div>
                          <small className="admin-field-hint">
                            Clicking &ldquo;Register Now&rdquo; redirects users to this website in a new tab. Leave empty to disable booking for this event.
                          </small>
                        </div>

                        <div className="admin-form-grid">
                          <label className="admin-field">
                            <span>Card Button Style</span>
                            <select
                              value={eventForm.ctaLayout}
                              onChange={e =>
                                setEventForm(f => ({ ...f, ctaLayout: e.target.value as 'dual' | 'single' }))
                              }
                            >
                              <option value="dual">Dual: Register + Details</option>
                              <option value="single">Single: View Details</option>
                            </select>
                          </label>
                          <label className="admin-field">
                            <span>Info Page URL (optional)</span>
                            <input
                              type="url"
                              placeholder="https://..."
                              value={eventForm.externalUrl}
                              onChange={e => setEventForm(f => ({ ...f, externalUrl: e.target.value }))}
                            />
                          </label>
                        </div>

                        <label className={`admin-featured-toggle${eventForm.featured ? ' is-active' : ''}`}>
                          <input
                            type="checkbox"
                            checked={eventForm.featured}
                            onChange={e => setEventForm(f => ({ ...f, featured: e.target.checked }))}
                          />
                          <Star
                            size={15}
                            fill={eventForm.featured ? 'currentColor' : 'none'}
                            aria-hidden="true"
                          />
                          <div>
                            <strong>Pin as Featured</strong>
                            <span>Shows first in the Upcoming Events carousel</span>
                          </div>
                        </label>
                      </section>

                      <section className="admin-editor-card">
                        <h3 className="admin-editor-card-title">Highlights &amp; Guidance</h3>

                        <label className="admin-field">
                          <span>Highlights (one bullet per line)</span>
                          <textarea
                            rows={3}
                            placeholder={'Guided meditation sessions\nBreathwork and energy balancing'}
                            value={eventForm.highlightsText}
                            onChange={e => setEventForm(f => ({ ...f, highlightsText: e.target.value }))}
                          />
                        </label>

                        <label className="admin-field">
                          <span>Guidance Note</span>
                          <input
                            type="text"
                            placeholder="Optional note shown in details"
                            value={eventForm.guidanceNote}
                            onChange={e => setEventForm(f => ({ ...f, guidanceNote: e.target.value }))}
                          />
                        </label>
                      </section>
                    </div>

                    {/* Right Column: Live Card Preview & Artwork Picker */}
                    <aside className="admin-editor-side" aria-label="Event preview and artwork">
                      <section className="admin-editor-card">
                        <div className="admin-editor-card-head">
                          <h3 className="admin-editor-card-title">Card Preview</h3>
                          {eventForm.featured && (
                            <span className="admin-ev-featured">
                              <Star size={9} fill="currentColor" aria-hidden="true" />
                              Featured
                            </span>
                          )}
                        </div>

                        <div className="admin-preview-card">
                          <div className="admin-preview-media">
                            <Image
                              src={eventForm.image || '/resources/journey-meditation.jpg'}
                              alt={eventForm.title || 'Event preview'}
                              fill
                              sizes="320px"
                            />
                            <div className="admin-preview-date">
                              <Calendar size={11} aria-hidden="true" />
                              <div>
                                <strong>{previewDates.dateRange || 'Dates'}</strong>
                                {previewDates.monthYear && <span>{previewDates.monthYear}</span>}
                              </div>
                            </div>
                          </div>
                          <div className="admin-preview-body">
                            <span className="admin-preview-cat">
                              {eventForm.categoryLabel || 'Category'}
                            </span>
                            <h4>{eventForm.title || 'Untitled Event'}</h4>
                            <p>
                              {eventForm.description || 'Add a short summary to preview how this card will appear on your website.'}
                            </p>
                            <div className="admin-preview-modes">
                              {(eventForm.modes.length > 0
                                ? eventForm.modes
                                : [{ label: 'Online', icon: 'online' as const }]
                              ).slice(0, 3).map((m, idx) => (
                                <span key={`${m.label}-${idx}`}>
                                  {m.icon === 'online' ? <Laptop size={10} /> : <MapPin size={10} />}
                                  {m.label}
                                </span>
                              ))}
                            </div>
                            <div className={`admin-preview-btns${eventForm.ctaLayout === 'single' ? ' is-single' : ''}`}>
                              {eventForm.ctaLayout === 'dual' ? (
                                <>
                                  <span className="is-primary">Register Now</span>
                                  <span>View Details</span>
                                </>
                              ) : (
                                <span>View Details</span>
                              )}
                            </div>
                          </div>
                        </div>
                      </section>

                      <section className="admin-editor-card">
                        <h3 className="admin-editor-card-title">Card Artwork</h3>
                        <div className="admin-artwork-grid is-editor">
                          {ARTWORK_PRESETS.map(preset => {
                            const selected = eventForm.image === preset.path;
                            return (
                              <button
                                key={preset.path}
                                type="button"
                                className={`admin-artwork-opt${selected ? ' is-selected' : ''}`}
                                title={preset.label}
                                aria-label={preset.label}
                                onClick={() => setEventForm(f => ({ ...f, image: preset.path }))}
                              >
                                <Image src={preset.path} alt={preset.label} fill sizes="120px" />
                                {selected && (
                                  <span className="admin-artwork-check" aria-hidden="true">
                                    <Check size={11} strokeWidth={3} />
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                        <label className="admin-field" style={{ marginTop: 2 }}>
                          <span>Custom Image URL</span>
                          <input
                            type="text"
                            placeholder="/resources/... or https://..."
                            value={eventForm.image}
                            onChange={e => setEventForm(f => ({ ...f, image: e.target.value }))}
                          />
                        </label>
                      </section>
                    </aside>
                  </div>

                  {eventError && <p className="admin-error">{eventError}</p>}
                </div>

                <div className="admin-modal-footer">
                  <button
                    type="button"
                    className="admin-btn"
                    onClick={() => setEventModalOpen(false)}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="admin-btn is-primary" disabled={eventSaving}>
                    <Check size={14} />
                    <span>{eventSaving ? 'Saving...' : editingEventId ? 'Save Changes' : 'Create Event'}</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        );
      })()}

      {/* MANUAL / EDIT EVENT BOOKING MODAL */}
      {bookingModalOpen && (
        <div
          className="admin-modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => setBookingModalOpen(false)}
        >
          <div className="admin-modal is-sm" onClick={e => e.stopPropagation()}>
            <div className="admin-modal-header">
              <h2>{editingBookingId ? 'Edit Event Booking' : 'Add Manual Booking'}</h2>
              <button
                type="button"
                className="admin-icon-btn"
                aria-label="Close modal"
                onClick={() => setBookingModalOpen(false)}
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveManualBooking} className="admin-modal-form">
              <div className="admin-modal-body">
                {editingBookingId && editingBookingMeta ? (
                  <div className="admin-readonly-summary">
                    <strong>{editingBookingMeta.fullName}</strong>
                    <span>
                      {editingBookingMeta.refCode} · {editingBookingMeta.phone} · {editingBookingMeta.eventTitle}
                    </span>
                  </div>
                ) : (
                  <>
                    <label className="admin-field">
                      <span>Event *</span>
                      <select
                        required
                        value={manualBooking.eventId}
                        onChange={e => {
                          const ev = events.find(x => x.id === e.target.value);
                          setManualBooking(b => ({
                            ...b,
                            eventId: e.target.value,
                            mode: ev?.modes[0]?.label || 'Online',
                          }));
                        }}
                      >
                        {events.map(ev => (
                          <option key={ev.id} value={ev.id}>{ev.title}</option>
                        ))}
                      </select>
                    </label>

                    <label className="admin-field">
                      <span>Full Name *</span>
                      <input
                        type="text"
                        required
                        value={manualBooking.fullName}
                        onChange={e => setManualBooking(b => ({ ...b, fullName: e.target.value }))}
                      />
                    </label>

                    <div className="admin-form-grid">
                      <label className="admin-field">
                        <span>Phone / WhatsApp *</span>
                        <input
                          type="tel"
                          required
                          value={manualBooking.phone}
                          onChange={e => setManualBooking(b => ({ ...b, phone: e.target.value }))}
                        />
                      </label>
                      <label className="admin-field">
                        <span>Email</span>
                        <input
                          type="email"
                          value={manualBooking.email}
                          onChange={e => setManualBooking(b => ({ ...b, email: e.target.value }))}
                        />
                      </label>
                    </div>
                  </>
                )}

                <div className="admin-form-grid is-3">
                  <label className="admin-field">
                    <span>Mode</span>
                    <input
                      type="text"
                      list="admin-booking-mode-options"
                      value={manualBooking.mode}
                      onChange={e => setManualBooking(b => ({ ...b, mode: e.target.value }))}
                    />
                    <datalist id="admin-booking-mode-options">
                      {(events.find(ev => ev.id === manualBooking.eventId)?.modes ?? QUICK_MODES).map(m => (
                        <option key={m.label} value={m.label} />
                      ))}
                    </datalist>
                  </label>
                  <label className="admin-field">
                    <span>Seats</span>
                    <input
                      type="number"
                      min={1}
                      max={20}
                      value={manualBooking.seats}
                      onChange={e =>
                        setManualBooking(b => ({ ...b, seats: Math.max(1, Number(e.target.value) || 1) }))
                      }
                    />
                  </label>
                  <label className="admin-field">
                    <span>Status</span>
                    <select
                      value={manualBooking.status}
                      onChange={e =>
                        setManualBooking(b => ({ ...b, status: e.target.value as BookingStatus }))
                      }
                    >
                      <option value="confirmed">Confirmed</option>
                      <option value="pending">Pending</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </label>
                </div>

                <label className="admin-field">
                  <span>Notes</span>
                  <textarea
                    rows={2}
                    placeholder="Walk-in / WhatsApp / payment reference..."
                    value={manualBooking.notes}
                    onChange={e => setManualBooking(b => ({ ...b, notes: e.target.value }))}
                  />
                </label>

                {bookingError && <p className="admin-error">{bookingError}</p>}
              </div>

              <div className="admin-modal-footer">
                <button
                  type="button"
                  className="admin-btn"
                  onClick={() => setBookingModalOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="admin-btn is-primary" disabled={bookingSaving}>
                  <Check size={15} />
                  <span>
                    {bookingSaving
                      ? 'Saving...'
                      : editingBookingId
                        ? 'Save Changes'
                        : 'Save Booking'}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toast && (
        <div className={`admin-toast${toast.isError ? ' is-error' : ''}`} role="status">
          {toast.message}
        </div>
      )}
    </div>
  );
}

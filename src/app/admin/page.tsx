import type { Metadata } from 'next';
import AdminDashboard from '@/components/admin/admin-dashboard';

export const metadata: Metadata = {
  title: 'Admin Console — Shiva Science Events & Bookings',
  description: 'Manage upcoming events, registrations, seat capacity, and bookings.',
};

export default function AdminPage() {
  return <AdminDashboard />;
}

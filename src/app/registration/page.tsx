import type { Metadata } from 'next';
import RegistrationForm from '@/components/registration-form';
import '@/styles/registration-form.css';

export const metadata: Metadata = {
  title: 'Programme Registration | Shiva Science',
  description: 'Register for Shiva Science programmes or apply to volunteer.',
};

export default function RegistrationPage() {
  return <RegistrationForm />;
}

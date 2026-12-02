import { cookies } from 'next/headers';
import Schedule from '@/components/Schedule';
import Login from '@/components/Login';
import { COOKIE, authConfigured, isCoordinatorToken } from '@/lib/auth';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Coordinator · Sunday School Volunteer Schedule' };

export default function CoordinatorPage() {
  const signedIn = isCoordinatorToken(cookies().get(COOKIE)?.value);
  if (!signedIn) return <Login configured={authConfigured()} />;
  return <Schedule coordinator />;
}

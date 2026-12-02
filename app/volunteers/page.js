import Schedule from '@/components/Schedule';

export const metadata = { title: 'Sunday School Volunteer Schedule' };

export default function VolunteersPage() {
  return <Schedule coordinator={false} />;
}

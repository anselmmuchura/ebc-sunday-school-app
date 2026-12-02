import { redirect } from 'next/navigation';

// The volunteers' link is the main link. The coordinator uses /coordinator.
export default function Home() {
  redirect('/volunteers');
}

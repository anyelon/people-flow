import { redirect } from 'next/navigation';
import { getProfileServerSide } from '@/lib/server/profile-actions';
import { ProfileContent } from './profile-content';

/**
 * User profile page (Server Component)
 *
 * Fetches user profile data server-side and passes to Client Component.
 * No loading spinner needed - data loads instantly on the server.
 */
export default async function ProfilePage() {
  // Fetch profile data server-side
  const result = await getProfileServerSide();

  // Handle authentication errors
  if (!result.success || !result.user) {
    redirect('/login');
  }

  // Pass data to Client Component for rendering
  return <ProfileContent initialUser={result.user} />;
}

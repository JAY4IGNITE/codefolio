import HomeClient from '../../components/home-client';

export const dynamic = 'force-dynamic';

export default function DashboardPage() {
  return <HomeClient initialView="workspace" />;
}

import { isAuthenticated } from '../utils/auth';
import HeroSection from './components/HeroSection';
import UserDashboard from './components/UserDashboard';

export default function Home() {
  const authenticated = isAuthenticated();
  
  return (
    <div className="min-h-screen overflow-x-hidden">
      {authenticated ? <UserDashboard /> : <HeroSection />}
    </div>
  );
}

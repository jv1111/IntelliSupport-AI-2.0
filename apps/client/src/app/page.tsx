import { HomePage } from '@/components/home/home-page';
import { searchStores } from '@/services/store/store-actions';

export default function Home() {
  return <HomePage onSearchStores={searchStores} />;
}

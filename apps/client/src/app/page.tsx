import { HomePage } from '@/components/home/home-page';
import { searchStores } from '@/services/store/get-store-products';

export default function Home() {
  async function searchStoresAction(query: string) {
    'use server';

    return searchStores(query);
  }

  return <HomePage onSearchStores={searchStoresAction} />;
}

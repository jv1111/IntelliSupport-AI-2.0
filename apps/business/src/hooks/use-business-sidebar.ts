import { usePathname } from 'next/navigation';

export type BusinessSidebarNavKey =
  | 'dashboard'
  | 'conversations'
  | 'support-tickets'
  | 'products'
  | 'knowledge'
  | 'bot-manager'
  | 'playground'
  | 'samples';

const ROUTE_TO_KEY: Record<string, BusinessSidebarNavKey> = {
  '/': 'dashboard',
  '/conversations': 'conversations',
  '/support-tickets': 'support-tickets',
  '/products': 'products',
  '/knowledge': 'knowledge',
  '/bot-manager': 'bot-manager',
  '/playground': 'playground',
  '/samples': 'samples',
};

export function useBusinessSidebar(): BusinessSidebarNavKey | null {
  const pathname = usePathname();

  return (
    Object.entries(ROUTE_TO_KEY).find(
      ([route]) =>
        pathname === route ||
        (route !== '/' && pathname.startsWith(`${route}/`)),
    )?.[1] ?? null
  );
}

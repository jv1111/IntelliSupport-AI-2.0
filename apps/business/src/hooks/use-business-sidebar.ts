import { usePathname } from 'next/navigation';

export type BusinessSidebarNavKey =
  | 'dashboard'
  | 'conversations'
  | 'support-tickets'
  | 'products'
  | 'knowledge'
  | 'bot-manager'
  | 'playground'
  | 'sample';

const ROUTE_TO_KEY: Record<string, BusinessSidebarNavKey> = {
  '/': 'dashboard',
  '/conversations': 'conversations',
  '/support-tickets': 'support-tickets',
  '/products': 'products',
  '/knowledge': 'knowledge',
  '/bot-manager': 'bot-manager',
  '/playground': 'playground',
  '/sample': 'sample',
};

export function useBusinessSidebar(): BusinessSidebarNavKey {
  const pathname = usePathname();

  return ROUTE_TO_KEY[pathname] ?? 'dashboard';
}

import { notFound, redirect } from 'next/navigation';

import { InstantChatReplyEditorPage } from '@/components/bot-manager/instant-chat-reply-editor-page';
import {
  createBusinessBotReplyConfiguration,
  updateBusinessBotReplyConfiguration,
} from '@/services/bot-manager/bot-manager-actions';
import {
  getBusinessBotReplyConfiguration,
  getBusinessBotReplyConfigurations,
} from '@/services/bot-manager/get-bot-manager';
import { getBusinessBotManagerSettings } from '@/services/bot-manager/get-bot-manager';
import { getBusinessProducts } from '@/services/products/get-business-products';

interface CreateInstantChatReplyEditorPageProps {
  searchParams: Promise<{
    configurationId?: string | string[];
  }>;
}

export default async function CreateInstantChatReplyEditorPage({
  searchParams,
}: CreateInstantChatReplyEditorPageProps) {
  const params = await searchParams;
  const configurationId = Array.isArray(params.configurationId)
    ? params.configurationId[0]
    : params.configurationId;

  const settings = await getBusinessBotManagerSettings();
  const instantChatReplyEnabled = settings.some(
    (setting) => setting.key === 'INSTANT_CHAT_REPLY' && setting.enabled,
  );

  if (!instantChatReplyEnabled) {
    redirect('/bot-manager');
  }

  const [products, configurations, configuration] = await Promise.all([
    getBusinessProducts(),
    getBusinessBotReplyConfigurations(),
    configurationId
      ? getBusinessBotReplyConfiguration(configurationId)
      : Promise.resolve(null),
  ]);

  if (configurationId && !configuration) {
    notFound();
  }

  return (
    <InstantChatReplyEditorPage
      products={products}
      configurations={configurations}
      configuration={configuration}
      onCreateConfiguration={createBusinessBotReplyConfiguration}
      onUpdateConfiguration={updateBusinessBotReplyConfiguration}
    />
  );
}

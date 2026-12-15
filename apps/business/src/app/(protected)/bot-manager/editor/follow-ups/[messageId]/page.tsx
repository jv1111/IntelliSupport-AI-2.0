import { notFound, redirect } from 'next/navigation';

import { InstantChatReplyFollowUpEditorPage } from '@/components/bot-manager/instant-chat-reply-follow-up-editor-page';
import { updateBusinessBotReplyConfiguration } from '@/services/bot-manager/bot-manager-actions';
import {
  getBusinessBotManagerSettings,
  getBusinessBotReplyConfiguration,
  getBusinessBotReplyMessage,
} from '@/services/bot-manager/get-bot-manager';

export default async function EditInstantChatReplyFollowUpsPage({
  params,
}: {
  params: Promise<{ messageId: string }>;
}) {
  const { messageId } = await params;
  const settings = await getBusinessBotManagerSettings();
  const instantChatReplyEnabled = settings.some(
    (setting) => setting.key === 'INSTANT_CHAT_REPLY' && setting.enabled,
  );

  if (!instantChatReplyEnabled) {
    redirect('/bot-manager');
  }

  const message = await getBusinessBotReplyMessage(messageId);

  if (!message) {
    notFound();
  }

  const configuration = await getBusinessBotReplyConfiguration(
    message.configurationId,
  );

  if (!configuration) {
    notFound();
  }

  const updateConfiguration = updateBusinessBotReplyConfiguration.bind(
    null,
    configuration.id,
  );

  return (
    <InstantChatReplyFollowUpEditorPage
      configuration={configuration}
      message={message}
      onUpdateConfiguration={updateConfiguration}
    />
  );
}

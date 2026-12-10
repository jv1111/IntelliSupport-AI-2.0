import { Card, SmallBadge } from '@intellisupport/ui';

interface InstantChatReplyParentMessageProps {
  question: string;
  answer: string;
}

export function InstantChatReplyParentMessage({
  question,
  answer,
}: InstantChatReplyParentMessageProps) {
  return (
    <Card variant="info" className="p-4">
      <SmallBadge variant="info">PARENT MESSAGE (LEVEL 0)</SmallBadge>

      <p className="mt-3 text-sm font-medium text-text-primary">{question}</p>
      <p className="mt-2 text-sm text-text-secondary">{answer}</p>
    </Card>
  );
}

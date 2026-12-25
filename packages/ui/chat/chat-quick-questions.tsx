'use client';

import { MessageCircle, RotateCcw } from 'lucide-react';

import { Button } from '../actions/button';

export interface ChatQuickQuestion {
  id: string;
  label: string;
}

export interface ChatQuickQuestionsProps {
  questions?: ChatQuickQuestion[];
  onSelect?: (id: string) => void;
  onRestart?: () => void;
  isRestarting?: boolean;
}

export function ChatQuickQuestions({
  questions = [],
  onSelect,
  onRestart,
  isRestarting = false,
}: ChatQuickQuestionsProps) {
  if (questions.length === 0 && !onRestart) {
    return null;
  }

  return (
    <div className="flex flex-wrap items-center gap-2 pt-1">
      {questions.length > 0 && (
        <div
          role="group"
          aria-label="Quick questions"
          className="flex flex-wrap gap-2"
        >
          {questions.map((question) => (
            <Button
              key={question.id}
              variant="soft"
              size="sm"
              leftIcon={<MessageCircle size={14} />}
              onClick={() => onSelect?.(question.id)}
            >
              {question.label}
            </Button>
          ))}
        </div>
      )}

      {onRestart && (
        <Button
          variant="outline"
          size="sm"
          className="ml-auto"
          leftIcon={<RotateCcw size={14} />}
          disabled={isRestarting}
          onClick={onRestart}
        >
          {isRestarting ? 'Restarting...' : 'Restart Auto-reply'}
        </Button>
      )}
    </div>
  );
}

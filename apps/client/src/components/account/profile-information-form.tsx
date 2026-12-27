import { UserRound } from 'lucide-react';

import { Card, Input } from '@intellisupport/ui';

interface ProfileInformationFormProps {
  username: string;
}

export function ProfileInformationForm({
  username,
}: ProfileInformationFormProps) {
  return (
    <Card
      variant="panel"
      className="h-full p-5 md:p-6"
      aria-labelledby="profile-information-heading"
    >
      <div className="mb-5 flex items-center gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
          <UserRound size={19} aria-hidden="true" />
        </span>

        <div>
          <h2
            id="profile-information-heading"
            className="text-base font-semibold text-text-primary"
          >
            Personal Information
          </h2>

          <p className="mt-0.5 text-sm text-text-muted">
            Your client account information.
          </p>
        </div>
      </div>

      <Input
        id="client-account-username"
        name="username"
        label="Username"
        value={username}
        readOnly
        autoComplete="username"
        leadingIcon={<UserRound size={16} aria-hidden="true" />}
      />
    </Card>
  );
}

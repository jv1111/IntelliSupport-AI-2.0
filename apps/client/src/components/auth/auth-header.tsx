interface AuthHeaderProps {
  title: string;
  description: string;
}

export function AuthHeader({ title, description }: AuthHeaderProps) {
  return (
    <div className="mb-7 text-center">
      <h1 className="mb-2 bg-linear-to-r from-text-primary via-brand-800 to-brand-600 bg-clip-text text-auth-title leading-tight font-bold tracking-tight text-transparent">
        {title}
      </h1>

      <p className="text-sm leading-relaxed text-text-muted">{description}</p>
    </div>
  );
}

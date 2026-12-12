import { Button, Divider } from '@intellisupport/ui';

export function RequiredFieldLabel() {
  return (
    <span className="text-xs font-medium text-feedback-danger-strong">
      * Required
    </span>
  );
}

export function OptionalFieldLabel() {
  return <span className="text-xs font-medium text-text-muted">Optional</span>;
}

interface FormActionsProps {
  onCancel: () => void;
  submitLabel: string;
  isSubmitting?: boolean;
}

export function FormActions({
  onCancel,
  submitLabel,
  isSubmitting = false,
}: FormActionsProps) {
  return (
    <>
      <Divider className="my-5" />

      <div className="flex justify-end gap-3">
        <Button variant="outline" size="sm" onClick={onCancel}>
          Cancel
        </Button>

        <Button size="sm" type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Saving...' : submitLabel}
        </Button>
      </div>
    </>
  );
}

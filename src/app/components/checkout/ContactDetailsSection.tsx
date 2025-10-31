"use client";

import Input from "../reuseableUI/input";

interface ContactDetailsSectionProps {
  isLoggedIn: boolean;
  userEmail?: string;
  guestEmail: string;
  onEmailChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  emailError?: string | null;
}

export default function ContactDetailsSection({
  isLoggedIn,
  userEmail,
  guestEmail,
  onEmailChange,
  emailError,
}: ContactDetailsSectionProps) {
  if (isLoggedIn) {
    return (
      <div className="space-y-5">
        <p className="text-base font-semibold font-secondary text-[var(--color-secondary-800)] mb-3 md:mb-5">
          CONTACT DETAILS
        </p>
        <Input
          disabled
          readOnly
          label="EMAIL"
          name="email"
          type="email"
          value={userEmail || ""}
        />
      </div>
    );
  }

  return (
    <div>
      <p className="text-base font-semibold font-secondary text-[var(--color-secondary-800)] mb-3 md:mb-5">
        CONTACT DETAILS
      </p>
      <Input
        label="EMAIL"
        name="email"
        type="email"
        value={guestEmail}
        onChange={onEmailChange}
        required
        hasError={!!emailError}
        errorMessage={emailError || undefined}
      />
    </div>
  );
}
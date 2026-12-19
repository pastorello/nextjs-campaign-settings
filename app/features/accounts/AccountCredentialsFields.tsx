"use client";

import type MetaValue from "@/app/lib/definitions/types/MetaValue";
import TextInput from "@/app/features/records/forms/inputs/TextInput";

export interface AccountCredentials {
  name: string;
  email: string;
  password: string;
}

export const EMPTY_CREDENTIALS: AccountCredentials = {
  name: "",
  email: "",
  password: "",
};

interface AccountCredentialsFieldsProps {
  value: AccountCredentials;
  onChange: (value: AccountCredentials) => void;
  labels: AccountCredentials;
  /** "off" where a DM types someone else's address. */
  emailAutoComplete: "email" | "off";
  nameAutoComplete?: "name" | undefined;
}

/** Name, email and a new password: what both account forms ask for. */
export default function AccountCredentialsFields({
  value,
  onChange,
  labels,
  emailAutoComplete,
  nameAutoComplete,
}: AccountCredentialsFieldsProps) {
  const set = (key: keyof AccountCredentials) => (next: MetaValue) =>
    onChange({ ...value, [key]: String(next ?? "") });
  return (
    <>
      <TextInput
        label={labels.name}
        value={value.name}
        autoComplete={nameAutoComplete}
        onChange={set("name")}
      />
      <TextInput
        label={labels.email}
        inputType="email"
        autoComplete={emailAutoComplete}
        value={value.email}
        onChange={set("email")}
      />
      <TextInput
        label={labels.password}
        inputType="password"
        autoComplete="new-password"
        value={value.password}
        onChange={set("password")}
      />
    </>
  );
}

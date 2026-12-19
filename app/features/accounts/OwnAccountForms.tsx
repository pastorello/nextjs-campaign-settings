import OwnNameForm from "./OwnNameForm";
import OwnPasswordForm from "./OwnPasswordForm";

/**
 * The signed-in DM's own account (SPEC-022 T2): their name, and their
 * password behind the current one. Side by side from `lg`, stacked below
 * (SPEC-038 T5).
 */
export default function OwnAccountForms({
  name,
  email,
}: {
  name: string;
  email: string;
}) {
  return (
    <div className="grid max-w-lg grid-cols-1 items-start gap-8 lg:max-w-5xl lg:grid-cols-2">
      <OwnNameForm name={name} email={email} />
      <OwnPasswordForm />
    </div>
  );
}

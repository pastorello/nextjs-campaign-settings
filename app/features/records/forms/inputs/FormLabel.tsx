import { Label } from "@headlessui/react";

interface FormLabelProps {
  label: string;
}

const FormLabel = ({ label }: FormLabelProps) => (
  <Label className="mb-1.5 block text-sm font-semibold text-ink">{label}</Label>
);

export default FormLabel;
